import React, { useState, useEffect, useMemo } from 'react';
import { getWIBDateString } from '../../utils/wibTime';
import { safeHref } from '../../utils/safeUrl';
import { db, auth } from "../../firebase/firebaseConfig";
import { isSafeUrl } from '../../utils/isSafeUrl';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc, query, where, getDocs } from "firebase/firestore";
import { Link, useLocation } from "react-router-dom";
import emailjs from '@emailjs/browser';
import { useAdmin } from '../../layouts/AdminLayout';
import {
  UploadCloud,
  FileText,
  Users,
  CheckCircle2,
  Quote,
  BookOpen,
  Save,
  X,
  Plus,
  GraduationCap,
  Eye,
  Phone,
  Mail,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Check,
  Image as ImageIcon,
  Link as LinkIcon,
  ShieldCheck,
  Award,
  AlertTriangle,
  FileCheck,
  Globe,
  Sparkles,
} from 'lucide-react';
import { notify, confirmAsync } from '../../utils/notify';
import { useI18n } from '../../i18n/I18nProvider';
import { rich } from '../../utils/richText';
import InlineCss from '../../components/common/InlineCss';
import { styleSheet } from './PublikasiSubmit.styles';

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzXF8YW1VlS6u8pHoVFFYs-mJCliMvFyH4UDVK0zfkYosn_GrjfN9xYCvmp_QtlaPzG/exec"; 

const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = error => reject(error);
});

// MyMemory (API terjemahan gratis) menolak teks > 500 karakter dengan balasan HTTP 200 berisi PESAN GALAT di `translatedText`
// ("QUERY LENGTH LIMIT EXCEEDED..."); dulu pesan itu ikut tersimpan sebagai abstrak bahasa Inggris. Sekarang teks dipecah per kalimat
// (<= 450 karakter per permintaan) dan hanya balasan berstatus 200 yang dipakai.
const translateIdToEn = async (text) => {
    const potongan = [];
    let buf = '';
    // pemecahan per kalimat tanpa lookbehind (belum didukung Safari lama; satu regex tak didukung dapat menggagalkan seluruh bundel)
    (String(text).match(/[^.!?]+[.!?]*\s*/g) || [String(text)]).forEach((kalimat) => {
        let sisa = kalimat;
        while (sisa.length > 450) { // kalimat tunggal yang kepanjangan: potong paksa
            if (buf) { potongan.push(buf); buf = ''; }
            potongan.push(sisa.slice(0, 450));
            sisa = sisa.slice(450);
        }
        if ((buf + ' ' + sisa).trim().length > 450) { potongan.push(buf); buf = sisa; }
        else buf = (buf + ' ' + sisa).trim();
    });
    if (buf) potongan.push(buf);

    const hasil = [];
    for (const bagian of potongan) {
        const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(bagian)}&langpair=id|en`);
        const data = await res.json();
        const ok = data && data.responseData && data.responseData.translatedText && Number(data.responseStatus) === 200;
        if (!ok || /QUERY LENGTH LIMIT|MYMEMORY WARNING/i.test(data.responseData.translatedText)) throw new Error('translate-failed');
        hasil.push(data.responseData.translatedText);
    }
    return hasil.join(' ');
};

const PublikasiSubmit = () => {
  const { t } = useI18n();
  const { profil } = useAdmin();
  // Dokumen profil lama bisa tidak punya kolom `uid`; tanpa fallback ini `uploader_uid` menjadi undefined (ditolak Firestore).
  const uid = profil?.uid || auth.currentUser?.uid;
  const location = useLocation(); 
  
  // Tangkap data dari halaman KaryaSaya (Jika ada)
  const editData = location.state?.editData;

  // Key localStorage di-scope PER DOKUMEN agar draft karya A tidak "bocor" tampil
  // saat user mengedit/membuat karya B yang berbeda.
  const draftStorageKey = editData?.id ? `publikasi_draft_edit_${editData.id}` : "publikasi_draft_new";

  const [step, setStep] = useState(1); 
  const [loadingMsg, setLoadingMsg] = useState(null); 
  const [submissionReceipt, setSubmissionReceipt] = useState(null);
  const [lastSaved, setLastSaved] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const [optionLists, setOptionLists] = useState({
    bidang: ["Instrumentasi Medik", "Keselamatan Nuklir", "Proteksi Radiasi", "Radiokimia", "Mekatronika", "Lainnya"], 
    jenis_karya: ["Jurnal Ilmiah / Paper", "Laporan Magang (PKL)", "Tugas Akhir / Skripsi", "Program Kreativitas Mahasiswa (PKM)"], 
    bahasa: ["Bahasa Indonesia", "English"] 
  });

  const [docId, setDocId] = useState(null); // ID Database untuk update

  const [formData, setFormData] = useState({
    judul: "", judul_en: "", abstrak: "", abstrak_en: "", 
    jenis_karya: "", jenis_karya_lainnya: "", 
    bidang: "", bidang_lainnya: "", 
    bahasa: "Bahasa Indonesia", 
    pendanaan: "", doi: "", dataset_link: "", visibilitas: "Open Access",
    tanggal_publikasi: getWIBDateString(),
    email_kontak: profil?.email || "", no_wa: profil?.no_wa || "", 
    referensi: ""        
  });

  const [tags, setTags] = useState([]); 
  const [tagInput, setTagInput] = useState("");

  const [penulis, setPenulis] = useState([{ nama: profil?.namaTampilan || "", nim: profil?.nim || "", peran: "Penulis Utama", linkedin: "" }]);
  const [kontributor, setKontributor] = useState([]);
  
  const [files, setFiles] = useState({ mainPdf: null, coverImage: null, plagiasiPdf: null });
  
  // STATE BARU: Menyimpan link file yang lama agar tidak hilang
  const [existingFiles, setExistingFiles] = useState({ file_view_url: null, file_url: null, cover_url: null, plagiasi_url: null });

  const [agreement, setAgreement] = useState(false);
  const [isGenerating, setIsGenerating] = useState({ translate: false, tags: false, bidang: false, citation: false, judul_en: false });
  // PERBAIKAN (audit menyeluruh 2026-07-30): tandai jika email tanda terima gagal terkirim
  // (kuota/jaringan EmailJS) supaya bisa ditampilkan sebagai catatan halus di layar sukses,
  // tanpa memblokir status "Submission Berhasil!" karena data submission tetap tersimpan.
  const [emailSendFailed, setEmailSendFailed] = useState(false);

  // --- 1. MENGHITUNG SUBMISSION STRENGTH ---
  const strength = useMemo(() => {
      let score = 0;
      if (formData.judul?.length > 5) score += 10;
      if (formData.abstrak?.length > 50) score += 15;
      if (files.mainPdf || existingFiles.file_view_url) score += 20; // Hitung file lama juga
      if (tags.length >= 3) score += 10;
      if (formData.abstrak_en?.length > 20) score += 10; 
      if (files.coverImage || existingFiles.cover_url) score += 10; 
      if (files.plagiasiPdf || existingFiles.plagiasi_url) score += 10; 
      if (formData.pendanaan || formData.doi || formData.dataset_link) score += 5; 
      if (penulis.some(p => p.linkedin)) score += 10; 

      return Math.min(score, 100);
  }, [formData, files, existingFiles, tags, penulis]);

  // --- 2. AUTO-CITATION GENERATOR ---
  const autoCitation = useMemo(() => {
      if(!penulis[0]?.nama) return t('karya.sub.citationNoAuthor');
      const authors = penulis.map(p => {
          const names = p.nama.trim().split(' ');
          const last = names.pop();
          const initials = names.map(n => n.charAt(0) + '.').join(' ');
          return initials ? `${last}, ${initials}` : last;
      }).join('., & ');
      
      const year = formData.tanggal_publikasi.split('-')[0] || new Date().getFullYear();
      const title = formData.judul || t('karya.sub.citationNoTitle');
      return `${authors}. (${year}). ${title}. Repository BEM Poltek Nuklir.`;
  }, [penulis, formData.tanggal_publikasi, formData.judul, t]);

  // --- 3. AUTO SAVE LOCALSTORAGE ---
  useEffect(() => {
    if (!isInitialized) return;
    const draft = { formData, penulis, kontributor, tags };
    localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    const now = new Date();
    setLastSaved(`${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`);
  }, [formData, penulis, kontributor, tags, isInitialized, draftStorageKey]);

  // --- 4. INITIAL LOAD DRAFT & DB OPTIONS ---
  useEffect(() => {
    const initializeData = async () => {
      try {
        const docRef = doc(db, "repository_settings", "metadata_options");
        const docSnap = await getDoc(docRef);
        let dbData = {};
        if (docSnap.exists()) {
          dbData = docSnap.data();
          if(dbData.bidang_list) setOptionLists(prev => ({...prev, bidang: dbData.bidang_list}));
          if(dbData.jenis_karya_list) setOptionLists(prev => ({...prev, jenis_karya: dbData.jenis_karya_list}));
        }

        // JIKA ADA DATA DARI KARYA SAYA (EDIT DRAF)
        if (editData) {
            setDocId(editData.id);
            // PERBAIKAN (audit menyeluruh 2026-07-30): jangan cek ke state `optionLists`
            // di sini karena setOptionLists() di atas belum ter-render ulang (masih nilai
            // default hardcode saat closure ini dibuat). Pakai `dbData` yang baru saja
            // difetch dari Firestore agar opsi jenis_karya/bidang terbaru (yang ditambah
            // admin lewat AdminSettings.jsx) terdeteksi dengan benar saat "Lanjut Edit Form".
            const jenisKaryaListFresh = dbData.jenis_karya_list || optionLists.jenis_karya;
            const bidangListFresh = dbData.bidang_list || optionLists.bidang;
            // `id` (ID dokumen dari KaryaSaya), created_at, views, downloads BUKAN isian formulir: bila ikut tersalin ke formData
            // lalu dikirim lewat updateDoc, kolom baru `id` melanggar daftar kolom yang boleh diubah pemilik di firestore.rules
            // sehingga "Lanjut Edit Form" selalu ditolak.
            const { id: _idDok, created_at: _dibuat, views: _dilihat, downloads: _diunduh, ...editFormFields } = editData;
            setFormData(prev => ({
                ...prev, ...editFormFields,
                jenis_karya: jenisKaryaListFresh.includes(editData.jenis_karya) ? editData.jenis_karya : "Lainnya",
                jenis_karya_lainnya: !jenisKaryaListFresh.includes(editData.jenis_karya) ? editData.jenis_karya : "",
                bidang: bidangListFresh.includes(editData.bidang) ? editData.bidang : "Lainnya",
                bidang_lainnya: !bidangListFresh.includes(editData.bidang) ? editData.bidang : "",
                tanggal_publikasi: editData.tanggal_publikasi || getWIBDateString(),
                // "Internal Campus" (lama) kini sama dengan Open Access: hanya yang mengunggah dibatasi mahasiswa, pembaca bebas
                visibilitas: editData.visibilitas === 'Embargoed' ? 'Embargoed' : 'Open Access'
            }));
            if (editData.penulis) setPenulis(editData.penulis);
            if (editData.kontributor) setKontributor(editData.kontributor);
            if (editData.kata_kunci) setTags(editData.kata_kunci);
            
            // SIMPAN LINK LAMA AGAR BISA DILIHAT!
            setExistingFiles({
                file_view_url: editData.file_view_url || null,
                file_url: editData.file_url || null,
                cover_url: editData.cover_url || null,
                plagiasi_url: editData.plagiasi_url || null
            });
            
        } 
        // JIKA BIKIN BARU, BACA LOCAL STORAGE (khusus draft submission baru)
        else {
            const savedDraft = localStorage.getItem(draftStorageKey);
            if (savedDraft) {
                const parsed = JSON.parse(savedDraft);
                setFormData(prev => ({...prev, ...(parsed.formData || {}), email_kontak: profil?.email || parsed.formData?.email_kontak || "", visibilitas: parsed.formData?.visibilitas === 'Embargoed' ? 'Embargoed' : 'Open Access'}));
                if (parsed.penulis && parsed.penulis.length > 0) {
                    parsed.penulis[0].nama = parsed.penulis[0].nama || profil?.namaTampilan || "";
                    parsed.penulis[0].nim = parsed.penulis[0].nim || profil?.nim || "";
                    setPenulis(parsed.penulis);
                }
                if (parsed.kontributor) setKontributor(parsed.kontributor);
                if (parsed.tags) setTags(parsed.tags);
            } else {
                setFormData(prev => ({...prev, jenis_karya: optionLists.jenis_karya[0], bidang: optionLists.bidang[0]}));
            }
        }
      } catch (error) { console.error(error); } 
      finally { setIsInitialized(true); }
    };
    initializeData();
  // Inisialisasi form hanya saat profil/editData berubah; draftStorageKey & optionLists sengaja tidak jadi pemicu (akan menimpa isian pengguna)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil, editData]);

  // --- HANDLERS ---
  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  
  const handleTagKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          const newTag = tagInput.trim().replace(/,/g, '');
          if (newTag && !tags.includes(newTag)) setTags([...tags, newTag]);
          setTagInput("");
      }
  };
  const removeTag = (indexToRemove) => setTags(tags.filter((_, index) => index !== indexToRemove));

  // --- MESIN AI ASSISTANT ---
  const handleAITranslate = async () => {
      if (!formData.abstrak) return notify(t('karya.sub.needAbstractFirst'), 'warning');
      setIsGenerating(prev => ({ ...prev, translate: true }));
      try {
          const translated = await translateIdToEn(formData.abstrak);
          setFormData(prev => ({ ...prev, abstrak_en: translated }));
      } catch (err) { notify(t('karya.sub.translatorBusy'), 'warning'); }
      finally { setIsGenerating(prev => ({ ...prev, translate: false })); }
  };

  const handleAITranslateJudul = async () => {
      if (!formData.judul) return notify(t('karya.sub.needTitleFirst'), 'warning');
      setIsGenerating(prev => ({ ...prev, judul_en: true }));
      try {
          const translated = await translateIdToEn(formData.judul);
          setFormData(prev => ({ ...prev, judul_en: translated }));
      } catch (err) {
          notify(t('karya.sub.titleTranslateFail'), 'error');
      } finally {
          setIsGenerating(prev => ({ ...prev, judul_en: false }));
      }
  };

  const handleAIGenerateTags = () => {
      if (!formData.judul && !formData.abstrak) return notify(t('karya.sub.needTitleAbstract'), 'warning');
      setIsGenerating(prev => ({ ...prev, tags: true }));
      setTimeout(() => {
          const text = (formData.judul + " " + formData.abstrak).toLowerCase();
          const words = text.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/);
          const stopWords = ['dan', 'yang', 'untuk', 'di', 'ke', 'dari', 'pada', 'dengan', 'ini', 'adalah', 'sebagai', 'dalam', 'bahwa', 'oleh', 'karena', 'sebuah', 'tersebut', 'akan', 'kita', 'bisa', 'juga', 'tidak', 'ada', 'itu', 'serta', 'suatu'];
          const counts = {};
          words.forEach(w => { if (w.length > 3 && !stopWords.includes(w)) counts[w] = (counts[w] || 0) + 1; });
          const topWords = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0]);
          const generatedTags = topWords.map(w => w.charAt(0).toUpperCase() + w.slice(1));
          setTags([...new Set([...tags, ...generatedTags])]);
          setIsGenerating(prev => ({ ...prev, tags: false }));
      }, 1200); 
  };

  // 3. AI PREDIKSI BIDANG ILMU (Auto-Categorization)
  const handleAIPredictBidang = () => {
      if (!formData.abstrak && !formData.judul) return notify(t('karya.sub.needTitleOrAbstract'), 'info');
      setIsGenerating(prev => ({ ...prev, bidang: true }));

      setTimeout(() => {
          const text = (formData.judul + " " + formData.abstrak).toLowerCase();
          
          // Kamus pintar AI (Pemetaan kata kunci ke Bidang Ilmu)
          const keywordMap = {
              "Instrumentasi Medik": ['medis', 'kanker', 'x-ray', 'rontgen', 'mri', 'ct scan', 'klinis', 'pasien', 'terapi', 'dosimetri', 'detektor medis'],
              "Keselamatan Nuklir": ['reaktor', 'limbah', 'kecelakaan', 'pltn', 'keamanan', 'bencana', 'radioaktif', 'kontaminasi'],
              "Proteksi Radiasi": ['dosis', 'paparan', 'shielding', 'perisai', 'tld', 'surveymeter', 'pekerja', 'apd', 'radiasi'],
              "Radiokimia": ['isotop', 'pelabelan', 'senyawa', 'ekstraksi', 'kromatografi', 'uranium', 'sintesis', 'peluruhan'],
              "Mekatronika": ['arduino', 'mikrokontroler', 'iot', 'sensor', 'robot', 'otomasi', 'aktuator', 'sistem', 'kendali', 'prototipe']
          };

          let bestMatch = "Lainnya";
          let highestScore = 0;

          // Hitung kecocokan kata
          for (const [bidang, keywords] of Object.entries(keywordMap)) {
              let score = 0;
              keywords.forEach(kw => { if (text.includes(kw)) score++; });
              if (score > highestScore) {
                  highestScore = score;
                  bestMatch = bidang;
              }
          }

          if (highestScore > 0) {
              setFormData(prev => ({ ...prev, bidang: bestMatch }));
          } else {
              notify(t('karya.sub.fieldNotFound'), 'warning');
          }
          setIsGenerating(prev => ({ ...prev, bidang: false }));
      }, 800); // Simulasi proses AI (0.8 detik)
  };

  // 4. AI CITATION FIXER (Perapih Daftar Pustaka)
  const handleAICitationFix = () => {
      if (!formData.referensi) return notify(t('karya.sub.needReferences'), 'info');
      setIsGenerating(prev => ({ ...prev, citation: true }));

      setTimeout(() => {
          const lines = formData.referensi.split('\n').filter(line => line.trim() !== '');
          const fixedLines = lines.map(line => {
              let fixed = line.trim();
              
              // A. Bersihkan spasi ganda ("  " menjadi " ")
              fixed = fixed.replace(/\s+/g, ' ');

              // B. Jika ada Tahun (4 angka) yang belum dikurung, ubah jadi (Tahun).
              // Misal: "Budi, 2024. Judul..." menjadi "Budi (2024). Judul..."
              if (!/\(\d{4}\)/.test(fixed)) {
                   fixed = fixed.replace(/,?\s*([12]\d{3})\s*[.,]?/, ' ($1). ');
              }
              
              // C. Pastikan huruf setelah tahun kapital
              fixed = fixed.replace(/\)\.\s+([a-z])/g, (match, p1) => `). ${p1.toUpperCase()}`);

              // D. Pastikan kalimat diakhiri dengan titik
              if (!fixed.endsWith('.')) fixed += '.';
              
              // E. Bersihkan titik ganda (..)
              fixed = fixed.replace(/\s+\./g, '.').replace(/\.\./g, '.');

              return fixed;
          });

          // Gabungkan kembali dengan jarak antar baris yang rapi
          setFormData(prev => ({ ...prev, referensi: fixedLines.join('\n\n') }));
          setIsGenerating(prev => ({ ...prev, citation: false }));
      }, 1000); // Simulasi proses AI (1 detik)
  };

  const handleArrayChange = (setter, list, idx, field, val) => { const arr = [...list]; arr[idx][field] = val; setter(arr); };
  const addArrayItem = (setter, list, defaultObj) => setter([...list, defaultObj]);
  const removeArrayItem = (setter, list, idx) => { const arr = [...list]; arr.splice(idx, 1); setter(arr); };
  
  const handleFileChange = (type, e) => {
      const file = e.target.files[0];
      if(!file) return;
      if (type === 'coverImage' && !file.type.startsWith('image/')) return notify(t('karya.sub.coverMustBeImage'), 'warning');
      if ((type === 'mainPdf' || type === 'plagiasiPdf') && file.type !== 'application/pdf') return notify(t('karya.sub.mustBePdf'), 'warning');
      if (file.size > 10 * 1024 * 1024) return notify(t('karya.sub.maxFileSize'), 'warning');
      setFiles(prev => ({...prev, [type]: file}));
  };

  // --- NAVIGATION WIZARD ---
  const nextStep = () => {
      if (step === 1) {
          if (!formData.judul || !formData.jenis_karya || !formData.bidang) return notify(t('karya.sub.step1Required'), 'warning');
          if (formData.jenis_karya === 'Lainnya' && !formData.jenis_karya_lainnya) return notify(t('karya.sub.typeOtherRequired'), 'warning');
          if (formData.bidang === 'Lainnya' && !formData.bidang_lainnya) return notify(t('karya.sub.fieldOtherRequired'), 'warning');
          if (formData.doi && !isSafeUrl(formData.doi)) return notify(t('karya.sub.doiInvalid'), 'warning');
      }
      if (step === 2 && (!formData.abstrak || tags.length === 0)) return notify(t('karya.sub.step2Required'), 'warning');
      if (step === 3) {
          if (penulis.some(p => !p.nama || !p.nim)) return notify(t('karya.sub.authorRequired'), 'warning');
          if (!formData.email_kontak || !formData.no_wa) return notify(t('karya.sub.contactRequired'), 'warning');
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email_kontak.trim())) return notify(t('karya.sub.emailInvalid'), 'error');
          const digitWa = String(formData.no_wa).replace(/\D/g, '');
          if (digitWa.length < 9 || digitWa.length > 15) return notify(t('karya.sub.waInvalid'), 'error');
          if (penulis.some(p => p.linkedin && !isSafeUrl(p.linkedin))) return notify(t('karya.sub.linkedinInvalid'), 'warning');
      }
      if (step === 4 && formData.dataset_link && !isSafeUrl(formData.dataset_link)) return notify(t('karya.sub.datasetInvalid'), 'warning');
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const prevStep = () => { setStep(step - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // --- UPLOAD TO GAS HELPER ---
  const uploadToGAS = async (fileObj, prefix, submissionID) => {
      const base64 = await fileToBase64(fileObj);
      const ext = fileObj.name.split('.').pop();
      const payloadGAS = { filename: `[${prefix}] ${submissionID}.${ext}`, type: fileObj.type, file: base64 };
      const res = await fetch(GOOGLE_SCRIPT_URL, { method: "POST", body: JSON.stringify(payloadGAS) });
      const data = await res.json();
      if (data.status !== 'success') throw new Error(data.message);
      return data; 
  };

  // --- SUBMIT FINAL / DRAFT ---
  const handleSubmit = async (isDraft = false) => {
    // Validasi: Wajib ada file PDF BARU *ATAU* File PDF LAMA dari server
    if (!isDraft && !files.mainPdf && !existingFiles.file_view_url) {
        return notify(t('karya.sub.mainPdfRequired'), 'warning');
    }
    if (!isDraft && !agreement) return notify(t('karya.sub.agreementRequired'), 'warning');
    if (formData.dataset_link && !isSafeUrl(formData.dataset_link)) return notify(t('karya.sub.datasetInvalid'), 'warning');
    if (!uid) return notify(t('karya.sub.sessionLost'), 'warning');

    // PERBAIKAN (audit menyeluruh 2026-07-30): sebelum submit final, cek apakah mahasiswa
    // ini SENDIRI sudah punya naskah lain berjudul sangat mirip/sama (warn, bukan block,
    // karena kemiripan judul antar karya yang benar-benar berbeda tetap mungkin terjadi).
    if (!isDraft) {
        try {
            const currentTitle = (formData.judul || "").trim().toLowerCase();
            if (currentTitle && uid) {
                const dupQ = query(collection(db, "repository"), where("uploader_uid", "==", uid));
                const dupSnap = await getDocs(dupQ);
                const dupDoc = dupSnap.docs.find(d => {
                    if (d.id === docId) return false; // jangan bandingkan dengan dirinya sendiri saat edit draft
                    const otherTitle = (d.data().judul || "").trim().toLowerCase();
                    return otherTitle && (otherTitle === currentTitle || otherTitle.includes(currentTitle) || currentTitle.includes(otherTitle));
                });
                if (dupDoc) {
                    const dd = dupDoc.data();
                    // `danger` dinyatakan eksplisit (dulu dideteksi dari kata Indonesia pada teks, yang bisa ikut terpicu oleh judul naskah).
                    const lanjutkan = await confirmAsync(t('karya.sub.duplicateConfirm', { title: dd.judul ?? '', status: dd.status ?? '' }), {
                        danger: false, title: t('karya.common.confirmTitle'), confirmLabel: t('karya.common.yes'), cancelLabel: t('karya.common.cancel'),
                    });
                    if (!lanjutkan) return;
                }
            }
        } catch (dupErr) {
            console.error("Gagal memeriksa duplikasi submission:", dupErr);
            // Non-blocking: lanjutkan submit meski pengecekan duplikasi gagal (mis. offline)
        }
    }

    try {
      const dateCode = getWIBDateString().replace(/-/g,"");
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const submissionID = editData?.submission_id || `repo.bem/${dateCode}.${randomCode}`; 

      let mainPdfUrls = null; let coverUrls = null; let plagiasiUrls = null;

      // `loadingMsg` menyimpan KUNCI kamus (diterjemahkan saat render), supaya ganti bahasa saat mengunggah ikut mengganti teksnya.
      if (files.mainPdf) { setLoadingMsg("karya.sub.loadingMain"); mainPdfUrls = await uploadToGAS(files.mainPdf, 'NASKAH', submissionID); }
      if (files.coverImage) { setLoadingMsg("karya.sub.loadingCover"); coverUrls = await uploadToGAS(files.coverImage, 'COVER', submissionID); }
      if (files.plagiasiPdf) { setLoadingMsg("karya.sub.loadingPlagiasi"); plagiasiUrls = await uploadToGAS(files.plagiasiPdf, 'PLAGIASI', submissionID); }

      setLoadingMsg("karya.sub.loadingSaving");

      const finalJenisKarya = formData.jenis_karya === 'Lainnya' ? formData.jenis_karya_lainnya : formData.jenis_karya;
      const finalBidang = formData.bidang === 'Lainnya' ? formData.bidang_lainnya : formData.bidang;

      const finalData = {
        submission_id: submissionID,
        ...formData,
        // "prodi" (Program Studi) diambil dari profil akun pengunggah, agar konsisten dengan
        // field "prodi" yang dipakai di filter PublikasiHome, dokumen terkait di PublikasiDetail,
        // form edit AdminPublikasi, dan cetak bukti PublikasiStatus (sebelumnya field ini tidak
        // pernah diisi sama sekali saat submit sehingga semua fitur tsb tidak pernah match).
        prodi: profil?.prodi || editData?.prodi || "",
        jenis_karya: finalJenisKarya, bidang: finalBidang, kata_kunci: tags, penulis, kontributor,
        
        // Gunakan file BARU jika diupload. Jika tidak, tetap gunakan file LAMA (agar tidak terhapus)
        file_url: mainPdfUrls?.fileUrl || existingFiles.file_url || null,
        file_view_url: mainPdfUrls?.viewUrl || existingFiles.file_view_url || null,
        file_type: files.mainPdf?.type || editData?.file_type || null,
        file_size: files.mainPdf?.size || editData?.file_size || null,
        
        cover_url: coverUrls?.fileUrl || existingFiles.cover_url || null,
        plagiasi_url: plagiasiUrls?.fileUrl || existingFiles.plagiasi_url || null,

        uploader_uid: uid,
        status: isDraft ? "draft" : "pending", 
        submission_strength: strength,
        updated_at: serverTimestamp(),
      };

      // JIKA INI EDIT DATA, UPDATE. JIKA BIKIN BARU, ADD.
      if (docId) {
          await updateDoc(doc(db, "repository", docId), finalData);
      } else {
          finalData.created_at = serverTimestamp();
          finalData.views = 0; finalData.downloads = 0;
          await addDoc(collection(db, "repository"), finalData);
      }

      if (!isDraft && !editData) { // Kirim email hanya jika ini submission beneran baru (bukan sekadar edit/tarik draft)
          setLoadingMsg("karya.sub.loadingEmail");
          const linkBukti = `${window.location.origin}/publikasi/${encodeURIComponent(submissionID)}`;
          const emailParams = { to_name: penulis[0].nama, to_email: formData.email_kontak, judul_karya: formData.judul, submission_id: submissionID, tanggal: new Date().toLocaleDateString('id-ID'), link_bukti: linkBukti };
          // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya fire-and-forget (tanpa
          // await/.catch()) sehingga kegagalan EmailJS (kuota/jaringan) sama sekali tidak
          // terdeteksi. Sekarang di-await dalam try/catch: kegagalan TIDAK menghentikan alur
          // sukses (data submission sudah tersimpan), tapi dicatat & ditandai untuk ditampilkan.
          try {
              await emailjs.send('service_957o6ud', 'template_mba7bnd', emailParams, 'mR4WC1z6KwUPQI5hc');
          } catch (emailErr) {
              console.error("Gagal mengirim email tanda terima:", emailErr);
              setEmailSendFailed(true);
          }
      }

      setSubmissionReceipt({ ...finalData, created_at_date: new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'}) });
      localStorage.removeItem(draftStorageKey);
      setStep(5);
      
    } catch (err) { notify(t('karya.sub.uploadFail', { msg: err.message ?? '' }), 'error'); }
    finally { setLoadingMsg(null); }
  };

  // --- RENDER SUCCESS (STEP 5) ---
  if (step === 5 && submissionReceipt) {
     const isDraft = submissionReceipt.status === 'draft';
     return (
       <div className="dash-pub-wrapper">
         <div className="success-container">
           <div className="card success-hero-card">
               <div className={`success-icon-wrap ${isDraft ? 'draft' : 'success'}`}>
                   {isDraft ? <Save size={40} /> : <CheckCircle2 size={48} />}
               </div>
               <h2 className="success-title">{isDraft ? t('karya.sub.doneDraftTitle') : t('karya.sub.doneTitle')}</h2>
               <p className="success-subtitle">
                   {isDraft
                       ? t('karya.sub.doneDraftSubtitle')
                       : t('karya.sub.doneSubtitle')}
               </p>
               {/* PERBAIKAN (audit menyeluruh 2026-07-30): catatan halus jika email tanda terima gagal terkirim */}
               {!isDraft && emailSendFailed && (
                   <p className="email-fail-note"><AlertTriangle size={14}/> {t('karya.sub.emailFailNote')}</p>
               )}
           </div>
           <div className="success-details-grid">
               <div className="card info-box">
                   <h3 className="info-head">{t('karya.sub.docDetails')}</h3>
                   <div className="info-row"><span className="lbl">{t('karya.sub.lblSubmissionId')}</span><span className="val code">{submissionReceipt.submission_id}</span></div>
                   <div className="info-row"><span className="lbl">{t('karya.sub.lblWorkTitle')}</span><span className="val title-trunc">{submissionReceipt.judul}</span></div>
                   <div className="info-row"><span className="lbl">{t('karya.sub.lblStatus')}</span><span className={`val badge ${isDraft ? 'draft' : 'pending'}`}>{isDraft ? t('karya.sub.badgeDraft') : t('karya.sub.badgePending')}</span></div>
               </div>
               <div className="card next-steps-box">
                   <h3 className="info-head">{t('karya.sub.nextSteps')}</h3>
                   <ul className="steps-list">
                       {isDraft ? (
                           <><li>{rich(t('karya.sub.draftStep1'), { b: <strong /> })}</li><li>{rich(t('karya.sub.draftStep2'), { b: <strong /> })}</li><li>{t('karya.sub.draftStep3')}</li></>
                       ) : (
                           <><li>{t('karya.sub.pendingStep1')}</li><li>{rich(t('karya.sub.pendingStep2'), { b: <strong /> })}</li><li>{t('karya.sub.pendingStep3')}</li></>
                       )}
                   </ul>
               </div>
           </div>
           <div className="success-actions">
               <Link to="/admin/publikasi/riwayat" className="btn-pri-large"><BookOpen size={20}/> {t('karya.sub.openPortfolio')}</Link>
           </div>
         </div>
         <InlineCss css={styleSheet} />
       </div>
     );
  }

  return (
    <div className="dash-pub-wrapper">
      
      {loadingMsg && (
        <div className="loading-overlay">
           <div className="loading-box">
              <Loader2 className="spinner-lg" />
              <h3 style={{fontSize:'1.2rem'}}>{t('karya.sub.loadingTitle')}</h3>
              <p>{t(loadingMsg)}</p>
           </div>
        </div>
      )}

      <header className="dash-header">
          <div>
              <h1 className="dash-title">{editData ? t('karya.sub.pageTitleEdit') : t('karya.sub.pageTitleNew')}</h1>
              <div style={{display:'flex', alignItems:'center', gap:10, marginTop:6, flexWrap:'wrap'}}>
                 <p className="dash-subtitle" style={{margin:0}}>{t('karya.sub.pageSubtitle')}</p>
                 {lastSaved && !editData && <span className="auto-save-badge"><Check size={12}/> {t('karya.sub.savedAt', { time: lastSaved })}</span>}
              </div>
          </div>
      </header>

      <main className="wizard-layout">
        
        <div className="wizard-form-col">
            <div className="stepper-modern">
                {[1,2,3,4].map((num) => (
                    <div key={num} className={`step-dot ${step >= num ? 'active' : ''} ${step === num ? 'current' : ''}`}>
                        {step > num ? <Check size={14}/> : num}
                    </div>
                ))}
            </div>

            <div className="card form-card">
                
                {step === 1 && (
                  <div className="wizard-step animate-fade">
                      <h3 className="section-title"><ImageIcon size={20}/> {t('karya.sub.step1Title')}</h3>

                      <div className="form-group mb-4">
                          <label>{t('karya.sub.coverLabel')}</label>
                          <div className="cover-upload-box">
                              <input type="file" id="coverUpload" accept="image/jpeg, image/png" onChange={(e) => handleFileChange('coverImage', e)} hidden />
                              <label htmlFor="coverUpload" className="cover-label">
                                  {files.coverImage ? (
                                      <div className="cover-selected"><CheckCircle2 size={24} color="#10b981"/> <span>{t('karya.sub.coverSelected', { name: files.coverImage.name })}</span></div>
                                  ) : (
                                      <div className="cover-placeholder"><UploadCloud size={24}/> {t('karya.sub.coverUpload')}</div>
                                  )}
                              </label>
                          </div>
                          {/* LINK FILE LAMA JIKA ADA */}
                          {existingFiles.cover_url && !files.coverImage && (
                              <div className="existing-file-alert">
                                  <ImageIcon size={14}/> {t('karya.sub.coverExisting')}
                                  <a href={safeHref(existingFiles.cover_url)} target="_blank" rel="noreferrer">{t('karya.sub.coverView')}</a>
                              </div>
                          )}
                      </div>

                      <div className="form-group mb-4">
                        <label>{t('karya.sub.fTitle')} <span className="req">*</span></label>
                        <textarea name="judul" rows="2" className="input" placeholder={t('karya.sub.phTitle')} value={formData.judul} onChange={handleInputChange}></textarea>
                      </div>

                      <div className="form-group mb-4">
                        <div className="label-with-ai">
                           <label>{t('karya.sub.fTitleEn')}</label>
                           <button type="button" onClick={handleAITranslateJudul} disabled={isGenerating.judul_en} className="btn-ai-magic" style={{padding: '4px 8px', fontSize: '0.7rem'}}>
                               {isGenerating.judul_en ? <Loader2 size={12} className="spin"/> : <Sparkles size={12}/>} 
                               {isGenerating.judul_en ? t('karya.sub.translating') : t('karya.sub.aiTranslateTitle')}
                           </button>
                        </div>
                        <textarea name="judul_en" rows="2" className="input" placeholder={t('karya.sub.phTitleEn')} value={formData.judul_en} onChange={handleInputChange}></textarea>
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>{t('karya.sub.fType')} <span className="req">*</span></label>
                          <select name="jenis_karya" className="input" onChange={handleInputChange} value={formData.jenis_karya}>
                            {/* Nilai opsi yang disimpan tetap persis; hanya label sentinel "Lainnya" yang diterjemahkan (daftar lain berasal dari basis data). */}
                            {optionLists.jenis_karya.map((item, idx) => (<option key={idx} value={item}>{item === 'Lainnya' ? t('karya.sub.other') : item}</option>))}
                            {!optionLists.jenis_karya.includes("Lainnya") && <option value="Lainnya">{t('karya.sub.other')}</option>}
                          </select>
                          {formData.jenis_karya === 'Lainnya' && (<input maxLength={300} type="text" name="jenis_karya_lainnya" className="input" style={{marginTop: 8}} placeholder={t('karya.sub.phTypeOther')} value={formData.jenis_karya_lainnya} onChange={handleInputChange} />)}
                        </div>
                        <div className="form-group">
                           <div className="label-with-ai">
                               <label>{t('karya.sub.fField')} <span className="req">*</span></label>
                               {/* PERBAIKAN (audit menyeluruh 2026-07-30): handleAIPredictBidang sudah lengkap
                                   sejak lama tapi belum pernah disambungkan ke tombol apapun di UI. */}
                               <button type="button" onClick={handleAIPredictBidang} disabled={isGenerating.bidang} className="btn-ai-magic" style={{padding: '4px 8px', fontSize: '0.7rem'}}>
                                   {isGenerating.bidang ? <Loader2 size={12} className="spin"/> : <Sparkles size={12}/>}
                                   {isGenerating.bidang ? t('karya.sub.analyzing') : t('karya.sub.aiPredictField')}
                               </button>
                           </div>
                           <select name="bidang" className="input" onChange={handleInputChange} value={formData.bidang}>
                             {optionLists.bidang.map((item, idx) => (<option key={idx} value={item}>{item === 'Lainnya' ? t('karya.sub.other') : item}</option>))}
                             {!optionLists.bidang.includes("Lainnya") && <option value="Lainnya">{t('karya.sub.other')}</option>}
                           </select>
                           {formData.bidang === 'Lainnya' && (<input maxLength={300} type="text" name="bidang_lainnya" className="input" style={{marginTop: 8}} placeholder={t('karya.sub.phFieldOther')} value={formData.bidang_lainnya} onChange={handleInputChange} />)}
                        </div>
                        <div className="form-group">
                           <label>{t('karya.sub.fLanguage')}</label>
                           <select name="bahasa" className="input" onChange={handleInputChange} value={formData.bahasa}>
                             {optionLists.bahasa.map((item, idx) => (<option key={idx} value={item}>{item}</option>))}
                           </select>
                        </div>
                        <div className="form-group">
                          <label>{t('karya.sub.fPubDate')}</label>
                          <input type="date" name="tanggal_publikasi" className="input" value={formData.tanggal_publikasi} onChange={handleInputChange}/>
                        </div>
                      </div>
                      
                      <div className="form-group mt-4">
                         <label>{t('karya.sub.fDoi')}</label>
                         <div className="input-with-icon"><LinkIcon size={16}/><input maxLength={500} type="url" name="doi" className="input" placeholder={t('karya.sub.phDoi')} value={formData.doi} onChange={handleInputChange}/></div>
                      </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><BookOpen size={20}/> {t('karya.sub.step2Title')}</h3>

                    <div className="form-group mb-4">
                       <label>{t('karya.sub.fAbstract')} <span className="req">*</span></label>
                       <textarea name="abstrak" rows="6" className="input textarea" placeholder={t('karya.sub.phAbstract')} value={formData.abstrak} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>{t('karya.sub.fAbstractEn')}</label>
                           <button type="button" onClick={handleAITranslate} disabled={isGenerating.translate} className="btn-ai-magic">
                               {isGenerating.translate ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.translate ? t('karya.sub.translating') : t('karya.sub.aiAutoTranslate')}
                           </button>
                       </div>
                       <textarea name="abstrak_en" rows="5" className="input textarea" placeholder={t('karya.sub.phAbstractEn')} value={formData.abstrak_en} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>{t('karya.sub.fKeywords')} <span className="req">*</span></label>
                           <button type="button" onClick={handleAIGenerateTags} disabled={isGenerating.tags} className="btn-ai-magic">
                               {isGenerating.tags ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.tags ? t('karya.sub.analyzing') : t('karya.sub.aiKeywords')}
                           </button>
                       </div>
                       <div className="tags-input-container">
                           <div className="tags-wrapper">
                               {tags.map((tag, idx) => (<span key={idx} className="tag-chip">{tag} <X size={12} className="tag-close" onClick={() => removeTag(idx)}/></span>))}
                               <input maxLength={300} type="text" className="tag-input" placeholder={t('karya.sub.phKeyword')} value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown}/>
                           </div>
                       </div>
                       <small className="hint-text">{t('karya.sub.keywordHint')}</small>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>{t('karya.sub.fReferences')}</label>
                           <button type="button" onClick={handleAICitationFix} disabled={isGenerating.citation} className="btn-ai-magic">
                               {isGenerating.citation ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.citation ? t('karya.sub.tidying') : t('karya.sub.aiTidyRefs')}
                           </button>
                       </div>
                       <textarea name="referensi" rows="4" className="input textarea" placeholder={t('karya.sub.phReferences')} value={formData.referensi} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group">
                       <label>{t('karya.sub.fFunding')}</label>
                       <input maxLength={300} type="text" name="pendanaan" className="input" placeholder={t('karya.sub.phFunding')} value={formData.pendanaan} onChange={handleInputChange}/>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><Users size={20}/> {t('karya.sub.step3Title')}</h3>

                    <div className="author-card primary">
                       <div className="author-header"><span>{t('karya.sub.primaryAuthor')}</span><CheckCircle2 size={16}/></div>
                       <div className="author-grid">
                           <input maxLength={300} type="text" className="input" placeholder={t('karya.sub.phFullName')} value={penulis[0].nama} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'nama', e.target.value)} />
                           <input maxLength={300} type="text" className="input" placeholder={t('karya.sub.phNim')} value={penulis[0].nim} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'nim', e.target.value)} />
                           <input maxLength={500} type="url" className="input" placeholder={t('karya.sub.phLinkedin')} value={penulis[0].linkedin} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'linkedin', e.target.value)} />
                       </div>
                    </div>

                    {penulis.slice(1).map((p, idx) => {
                      const realIndex = idx + 1;
                      return (
                      <div key={realIndex} className="author-card">
                         <div className="author-header"><span>{t('karya.sub.teamMember', { n: realIndex })}</span><button type="button" onClick={() => removeArrayItem(setPenulis, penulis, realIndex)} className="btn-del-mini"><X size={14}/> {t('karya.common.delete')}</button></div>
                         <div className="author-grid">
                             <input maxLength={300} type="text" className="input" placeholder={t('karya.sub.phFullName')} value={p.nama} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'nama', e.target.value)} />
                             <input maxLength={300} type="text" className="input" placeholder={t('karya.sub.phNimAffiliation')} value={p.nim} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'nim', e.target.value)} />
                             <input maxLength={500} type="url" className="input full-row" placeholder={t('karya.sub.phLinkedin')} value={p.linkedin} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'linkedin', e.target.value)} />
                         </div>
                      </div>
                    )})}
                    <button type="button" onClick={() => addArrayItem(setPenulis, penulis, {nama:'', nim:'', peran:'Anggota', linkedin:''})} className="btn-add-dashed"><Plus size={16}/> {t('karya.sub.addMember')}</button>

                    <h3 className="section-title" style={{marginTop:40}}><GraduationCap size={20}/> {t('karya.sub.supervisorsTitle')}</h3>
                    {kontributor.map((k, idx) => (
                      <div key={idx} className="author-card">
                         <div className="author-header"><span>{t('karya.sub.supervisorN', { n: idx + 1 })}</span><button type="button" onClick={() => removeArrayItem(setKontributor, kontributor, idx)} className="btn-del-mini"><X size={14}/> {t('karya.common.delete')}</button></div>
                         <div className="author-grid">
                             <input maxLength={300} type="text" className="input full-row" placeholder={t('karya.sub.phSupervisorName')} value={k.nama} onChange={(e) => handleArrayChange(setKontributor, kontributor, idx, 'nama', e.target.value)} />
                         </div>
                      </div>
                    ))}
                    <button type="button" onClick={() => addArrayItem(setKontributor, kontributor, {nama:'', peran:'Pembimbing'})} className="btn-add-dashed"><Plus size={16}/> {t('karya.sub.addSupervisor')}</button>
                    <h3 className="section-title" style={{marginTop:40}}><Phone size={20}/> {t('karya.sub.contactTitle')}</h3>
                    <div className="author-card" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
                        <p style={{fontSize: '0.85rem', color: '#b45309', marginBottom: '16px', lineHeight: '1.5'}}>
                            {rich(t('karya.sub.contactNote'), { b: <strong />, i: <i /> })}
                        </p>
                        <div className="form-grid">
                            <div className="form-group mb-0">
                                <label>{t('karya.sub.fEmail')} <span className="req">*</span></label>
                                <div className="input-with-icon">
                                    <Mail size={16}/>
                                    <input maxLength={254} type="email" name="email_kontak" className="input" placeholder={t('karya.sub.phEmail')} value={formData.email_kontak} onChange={handleInputChange} />
                                </div>
                            </div>
                            <div className="form-group mb-0">
                                <label>{t('karya.sub.fWhatsapp')} <span className="req">*</span></label>
                                <div className="input-with-icon">
                                    <Phone size={16}/>
                                    <input maxLength={300} type="text" name="no_wa" className="input" placeholder={t('karya.sub.phWhatsapp')} value={formData.no_wa} onChange={handleInputChange} />
                                </div>
                            </div>
                        </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><FileCheck size={20}/> {t('karya.sub.step4Title')}</h3>

                    <div className="file-upload-group">
                        <label>{t('karya.sub.fMainPdf')} <span className="req">*</span></label>
                        <input type="file" id="mainPdf" accept=".pdf" onChange={(e) => handleFileChange('mainPdf', e)} hidden />
                        <label htmlFor="mainPdf" className={`upload-zone ${files.mainPdf ? 'filled' : ''}`}>
                            <FileText size={32}/>
                            <div className="zone-text">
                                {files.mainPdf ? <strong>{files.mainPdf.name} ({(files.mainPdf.size/1024/1024).toFixed(2)}MB)</strong> : <span>{t('karya.sub.clickUploadPdf')}</span>}
                            </div>
                        </label>
                        {/* LINK FILE LAMA JIKA ADA */}
                        {existingFiles.file_view_url && !files.mainPdf && (
                            <div className="existing-file-alert">
                                <CheckCircle2 size={14} color="#16a34a"/> {t('karya.sub.mainExisting')}
                                <br/><a href={safeHref(existingFiles.file_view_url)} target="_blank" rel="noreferrer" style={{marginLeft:'18px'}}>{t('karya.sub.viewCurrentPdf')}</a>
                            </div>
                        )}
                    </div>

                    <div className="file-upload-group">
                        <label>{t('karya.sub.fPlagiasi')}</label>
                        <input type="file" id="plagiasiPdf" accept=".pdf" onChange={(e) => handleFileChange('plagiasiPdf', e)} hidden />
                        <label htmlFor="plagiasiPdf" className={`upload-zone ${files.plagiasiPdf ? 'filled' : ''}`}>
                            <ShieldCheck size={32}/>
                            <div className="zone-text">
                                {files.plagiasiPdf ? <strong>{files.plagiasiPdf.name}</strong> : <span>{t('karya.sub.plagiasiHint')}</span>}
                            </div>
                        </label>
                        {/* LINK FILE LAMA JIKA ADA */}
                        {existingFiles.plagiasi_url && !files.plagiasiPdf && (
                            <div className="existing-file-alert">
                                <ShieldCheck size={14}/> {t('karya.sub.plagiasiExisting')}
                                <a href={safeHref(existingFiles.plagiasi_url)} target="_blank" rel="noreferrer">{t('karya.sub.viewFile')}</a>
                            </div>
                        )}
                    </div>

                    <div className="form-group mb-4">
                       <label>{t('karya.sub.fDataset')}</label>
                       <div className="input-with-icon"><Globe size={16}/><input maxLength={500} type="url" name="dataset_link" className="input" placeholder={t('karya.sub.phDataset')} value={formData.dataset_link} onChange={handleInputChange}/></div>
                       <small className="hint-text">{t('karya.sub.datasetHint')}</small>
                    </div>

                    <div className="form-group mb-4">
                       <label>{t('karya.sub.fVisibility')} <span className="req">*</span></label>
                       <select name="visibilitas" className="input" onChange={handleInputChange} value={formData.visibilitas}>
                           <option value="Open Access">{t('karya.sub.visOpen')}</option>
                           <option value="Embargoed">{t('karya.sub.visEmbargo')}</option>
                       </select>
                    </div>

                    <div className="agreement-box-modern">
                      <label className="checkbox-container">
                        <input type="checkbox" checked={agreement} onChange={(e) => setAgreement(e.target.checked)} />
                        <span className="checkmark-modern"></span>
                        <div className="agreement-text">
                          <strong>{t('karya.sub.agreementTitle')}</strong>
                          <p>{t('karya.sub.agreementText')}</p>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                <div className="wizard-actions">
                    {step > 1 ? (<button type="button" onClick={prevStep} className="btn-sec"><ChevronLeft size={16}/> {t('karya.sub.back')}</button>) : <div/>}

                    {step < 4 ? (
                        <button type="button" onClick={nextStep} className="btn-pri">{t('karya.sub.next')} <ChevronRight size={16}/></button>
                    ) : (
                        <div className="wizard-actions-end">
                            <button type="button" onClick={() => handleSubmit(true)} className="btn-sec"><Save size={16}/> {t('karya.sub.saveDraft')}</button>
                            <button type="button" onClick={() => handleSubmit(false)} className="btn-pri final" disabled={!agreement || (!files.mainPdf && !existingFiles.file_view_url)}>
                                <UploadCloud size={16}/> {t('karya.sub.submitVerification')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>

        <div className="wizard-preview-col">
            <div className="preview-sticky">
                
                <div className="card meter-card">
                    <div className="meter-head">
                        <Award size={18} color="#f59e0b"/> <strong>{t('karya.sub.meterTitle')}</strong>
                        <span className="meter-score">{strength}%</span>
                    </div>
                    <div className="meter-bar-bg">
                        <div className="meter-bar-fill" style={{width: `${strength}%`, background: strength >= 80 ? '#10b981' : strength >= 50 ? '#3b82f6' : '#f59e0b'}}></div>
                    </div>
                    <p className="meter-desc">
                        {strength === 100 ? t('karya.sub.meterPerfect') : t('karya.sub.meterHint')}
                    </p>
                </div>

                <div className="card live-preview-card">
                    <div className="preview-label"><Eye size={14}/> {t('karya.sub.previewLabel')}</div>
                    
                    <div className="preview-content">
                        <div className="preview-cover" style={{background: files.coverImage ? `url(${URL.createObjectURL(files.coverImage)}) center/cover` : existingFiles.cover_url ? `url(${existingFiles.cover_url}) center/cover` : '#f1f5f9'}}>
                            {!files.coverImage && !existingFiles.cover_url && <ImageIcon size={32} color="#cbd5e1"/>}
                        </div>
                        
                        <div className="preview-type">{(formData.jenis_karya === 'Lainnya' ? formData.jenis_karya_lainnya : formData.jenis_karya) || t('karya.sub.previewType')}</div>
                        <div className="preview-title">{formData.judul || t('karya.sub.previewTitle')}</div>

                        <div className="preview-authors">{penulis[0]?.nama || t('karya.sub.previewAuthor')} {penulis.length > 1 && <span> et al.</span>}</div>

                        <div className="preview-abstract">{formData.abstrak ? (formData.abstrak.length > 120 ? formData.abstrak.substring(0, 120) + '...' : formData.abstrak) : t('karya.sub.previewAbstract')}</div>

                        {tags.length > 0 && (
                            <div className="preview-tags">
                                {tags.slice(0,3).map((tg,i) => <span key={i}>{tg}</span>)}
                                {tags.length > 3 && <span>+{tags.length - 3}</span>}
                            </div>
                        )}
                    </div>
                </div>

                <div className="card citation-preview">
                    <div className="preview-label"><Quote size={14}/> {t('karya.sub.citationLabel')}</div>
                    <p>{autoCitation}</p>
                </div>

            </div>
        </div>

      </main>
      <InlineCss css={styleSheet} />
    </div>
  );
};


export default PublikasiSubmit;