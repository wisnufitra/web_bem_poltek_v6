import React, { useState, useEffect, useMemo } from 'react';
import { getWIBDateString } from '../../utils/wibTime';
import { safeHref } from '../../utils/safeUrl';
import { db } from "../../firebase/firebaseConfig";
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

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzXF8YW1VlS6u8pHoVFFYs-mJCliMvFyH4UDVK0zfkYosn_GrjfN9xYCvmp_QtlaPzG/exec"; 

const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = error => reject(error);
});

const PublikasiSubmit = () => {
  const { profil } = useAdmin(); 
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
      if(!penulis[0]?.nama) return "Penulis belum diisi...";
      const authors = penulis.map(p => {
          const names = p.nama.trim().split(' ');
          const last = names.pop();
          const initials = names.map(n => n.charAt(0) + '.').join(' ');
          return initials ? `${last}, ${initials}` : last;
      }).join('., & ');
      
      const year = formData.tanggal_publikasi.split('-')[0] || new Date().getFullYear();
      const title = formData.judul || "Judul Publikasi Belum Diisi";
      return `${authors}. (${year}). ${title}. Repository BEM KM Poltek Nuklir.`;
  }, [penulis, formData.tanggal_publikasi, formData.judul]);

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
            setFormData(prev => ({
                ...prev, ...editData,
                jenis_karya: jenisKaryaListFresh.includes(editData.jenis_karya) ? editData.jenis_karya : "Lainnya",
                jenis_karya_lainnya: !jenisKaryaListFresh.includes(editData.jenis_karya) ? editData.jenis_karya : "",
                bidang: bidangListFresh.includes(editData.bidang) ? editData.bidang : "Lainnya",
                bidang_lainnya: !bidangListFresh.includes(editData.bidang) ? editData.bidang : "",
                tanggal_publikasi: editData.tanggal_publikasi || getWIBDateString()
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
                setFormData(prev => ({...prev, ...(parsed.formData || {}), email_kontak: profil?.email || parsed.formData?.email_kontak || ""}));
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
      if (!formData.abstrak) return alert("Silakan ketik Abstrak Utama (Bahasa Indonesia) terlebih dahulu!");
      setIsGenerating(prev => ({ ...prev, translate: true }));
      try {
          const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(formData.abstrak)}&langpair=id|en`);
          const data = await res.json();
          if (data && data.responseData && data.responseData.translatedText) {
              setFormData(prev => ({ ...prev, abstrak_en: data.responseData.translatedText }));
          } else { throw new Error("Gagal menerjemahkan."); }
      } catch (err) { alert("Layanan penerjemah sedang sibuk."); } 
      finally { setIsGenerating(prev => ({ ...prev, translate: false })); }
  };

  const handleAITranslateJudul = async () => {
      if (!formData.judul) return alert("Silakan isi Judul Publikasi (Bahasa Indonesia) terlebih dahulu!");
      setIsGenerating(prev => ({ ...prev, judul_en: true }));
      try {
          const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(formData.judul)}&langpair=id|en`);
          const data = await res.json();
          if (data && data.responseData && data.responseData.translatedText) {
              // Gunakan fungsi capitalize sederhana agar judul bahasa Inggris terlihat profesional
              const translated = data.responseData.translatedText;
              setFormData(prev => ({ ...prev, judul_en: translated }));
          } else {
              throw new Error("Gagal.");
          }
      } catch (err) {
          alert("Gagal menerjemahkan judul secara otomatis.");
      } finally {
          setIsGenerating(prev => ({ ...prev, judul_en: false }));
      }
  };

  const handleAIGenerateTags = () => {
      if (!formData.judul && !formData.abstrak) return alert("Isi Judul dan Abstrak terlebih dahulu!");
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
      if (!formData.abstrak && !formData.judul) return alert("Ketik Judul atau Abstrak terlebih dahulu!");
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
              alert("AI tidak menemukan kata kunci spesifik di abstrak Anda. Silakan pilih manual.");
          }
          setIsGenerating(prev => ({ ...prev, bidang: false }));
      }, 800); // Simulasi proses AI (0.8 detik)
  };

  // 4. AI CITATION FIXER (Perapih Daftar Pustaka)
  const handleAICitationFix = () => {
      if (!formData.referensi) return alert("Masukkan daftar pustaka yang masih berantakan terlebih dahulu!");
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
      if (type === 'coverImage' && !file.type.startsWith('image/')) return alert("Cover harus berupa gambar (JPG/PNG)");
      if ((type === 'mainPdf' || type === 'plagiasiPdf') && file.type !== 'application/pdf') return alert("Harus berformat PDF");
      if (file.size > 10 * 1024 * 1024) return alert("Maksimal ukuran file 10MB");
      setFiles(prev => ({...prev, [type]: file}));
  };

  // --- NAVIGATION WIZARD ---
  const nextStep = () => {
      if (step === 1) {
          if (!formData.judul || !formData.jenis_karya || !formData.bidang) return alert("Judul, Jenis Publikasi, dan Bidang wajib diisi.");
          if (formData.jenis_karya === 'Lainnya' && !formData.jenis_karya_lainnya) return alert("Harap ketikkan spesifikasi Jenis Publikasi Lainnya.");
          if (formData.bidang === 'Lainnya' && !formData.bidang_lainnya) return alert("Harap ketikkan spesifikasi Bidang Keilmuan Lainnya.");
      }
      if (step === 2 && (!formData.abstrak || tags.length === 0)) return alert("Abstrak dan minimal 1 Kata Kunci wajib diisi.");
      if (step === 3) {
          if (penulis.some(p => !p.nama || !p.nim)) return alert("Nama dan NIM penulis utama/anggota wajib dilengkapi.");
          if (!formData.email_kontak || !formData.no_wa) return alert("Email dan Nomor WhatsApp wajib diisi untuk keperluan pengiriman LoA/Notifikasi Admin.");
      }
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
        return alert("File Naskah Utama (PDF) Wajib Diupload!");
    }
    if (!isDraft && !agreement) return alert("Anda harus menyetujui pernyataan integritas dan lisensi.");

    // PERBAIKAN (audit menyeluruh 2026-07-30): sebelum submit final, cek apakah mahasiswa
    // ini SENDIRI sudah punya naskah lain berjudul sangat mirip/sama (warn, bukan block,
    // karena kemiripan judul antar karya yang benar-benar berbeda tetap mungkin terjadi).
    if (!isDraft) {
        try {
            const currentTitle = (formData.judul || "").trim().toLowerCase();
            if (currentTitle && profil?.uid) {
                const dupQ = query(collection(db, "repository"), where("uploader_uid", "==", profil.uid));
                const dupSnap = await getDocs(dupQ);
                const dupDoc = dupSnap.docs.find(d => {
                    if (d.id === docId) return false; // jangan bandingkan dengan dirinya sendiri saat edit draft
                    const otherTitle = (d.data().judul || "").trim().toLowerCase();
                    return otherTitle && (otherTitle === currentTitle || otherTitle.includes(currentTitle) || currentTitle.includes(otherTitle));
                });
                if (dupDoc) {
                    const dd = dupDoc.data();
                    const lanjutkan = window.confirm(`Anda sudah memiliki naskah serupa berjudul "${dd.judul}" berstatus ${dd.status} — lanjutkan tetap submit?`);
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

      if (files.mainPdf) { setLoadingMsg("Mengunggah Naskah Utama..."); mainPdfUrls = await uploadToGAS(files.mainPdf, 'NASKAH', submissionID); }
      if (files.coverImage) { setLoadingMsg("Mengunggah Cover Image..."); coverUrls = await uploadToGAS(files.coverImage, 'COVER', submissionID); }
      if (files.plagiasiPdf) { setLoadingMsg("Mengunggah Hasil Plagiasi..."); plagiasiUrls = await uploadToGAS(files.plagiasiPdf, 'PLAGIASI', submissionID); }

      setLoadingMsg("Menyimpan Data ke Database...");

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

        uploader_uid: profil.uid, 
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
          setLoadingMsg("Mengirim Email Tanda Terima...");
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
      
    } catch (err) { alert("Gagal upload: " + err.message); } 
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
               <h2 className="success-title">{isDraft ? 'Draft Berhasil Disimpan!' : 'Submission Berhasil!'}</h2>
               <p className="success-subtitle">
                   {isDraft
                       ? 'Karya Anda telah tersimpan dengan aman sebagai draft. Anda dapat melanjutkan pengisian form kapan saja melalui menu "Karya Tulis Saya".'
                       : 'Luar biasa! Karya ilmiah Anda telah berhasil diunggah dan masuk ke dalam antrean sistem untuk proses verifikasi oleh Admin.'}
               </p>
               {/* PERBAIKAN (audit menyeluruh 2026-07-30): catatan halus jika email tanda terima gagal terkirim */}
               {!isDraft && emailSendFailed && (
                   <p className="email-fail-note"><AlertTriangle size={14}/> Konfirmasi email mungkin tertunda (gagal terkirim). Data Anda tetap tersimpan dengan aman.</p>
               )}
           </div>
           <div className="success-details-grid">
               <div className="card info-box">
                   <h3 className="info-head">Detail Dokumen</h3>
                   <div className="info-row"><span className="lbl">ID Submission</span><span className="val code">{submissionReceipt.submission_id}</span></div>
                   <div className="info-row"><span className="lbl">Judul Karya</span><span className="val title-trunc">{submissionReceipt.judul}</span></div>
                   <div className="info-row"><span className="lbl">Status Saat Ini</span><span className={`val badge ${isDraft ? 'draft' : 'pending'}`}>{isDraft ? 'DRAFT' : 'MENUNGGU VERIFIKASI'}</span></div>
               </div>
               <div className="card next-steps-box">
                   <h3 className="info-head">Langkah Selanjutnya</h3>
                   <ul className="steps-list">
                       {isDraft ? (
                           <><li>Buka menu <strong>"Karya Tulis Saya"</strong>.</li><li>Temukan dokumen ini dan klik <strong>"Lanjut Edit Form"</strong>.</li><li>Lengkapi data dan upload file PDF untuk mengajukan verifikasi.</li></>
                       ) : (
                           <><li>Admin BEM akan meninjau kelengkapan dokumen Anda.</li><li>Anda dapat mencetak <strong>Tanda Terima</strong> di menu "Karya Tulis Saya".</li><li>Pemberitahuan hasil verifikasi akan dikirim via Email.</li></>
                       )}
                   </ul>
               </div>
           </div>
           <div className="success-actions">
               <Link to="/admin/publikasi/riwayat" className="btn-pri-large"><BookOpen size={20}/> Buka Portofolio Karya Saya</Link>
           </div>
         </div>
         <style>{styleSheet}</style>
       </div>
     );
  }

  return (
    <div className="dash-pub-wrapper">
      
      {loadingMsg && (
        <div className="loading-overlay">
           <div className="loading-box">
              <Loader2 className="spinner-lg" />
              <h3 style={{fontSize:'1.2rem'}}>Memproses Data</h3>
              <p>{loadingMsg}</p>
           </div>
        </div>
      )}

      <header className="dash-header">
          <div>
              <h1 className="dash-title">{editData ? 'Edit Naskah Publikasi' : 'Upload Publikasi Ilmiah'}</h1>
              <div style={{display:'flex', alignItems:'center', gap:10, marginTop:6}}>
                 <p className="dash-subtitle" style={{margin:0}}>Membangun ekosistem riset yang terbuka dan terintegrasi.</p>
                 {lastSaved && !editData && <span className="auto-save-badge"><Check size={12}/> Tersimpan {lastSaved}</span>}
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
                      <h3 className="section-title"><ImageIcon size={20}/> Identitas & Visual</h3>
                      
                      <div className="form-group mb-4">
                          <label>Cover Jurnal / Ilustrasi (Opsional)</label>
                          <div className="cover-upload-box">
                              <input type="file" id="coverUpload" accept="image/jpeg, image/png" onChange={(e) => handleFileChange('coverImage', e)} hidden />
                              <label htmlFor="coverUpload" className="cover-label">
                                  {files.coverImage ? (
                                      <div className="cover-selected"><CheckCircle2 size={24} color="#10b981"/> <span>{files.coverImage.name} terpilih</span></div>
                                  ) : (
                                      <div className="cover-placeholder"><UploadCloud size={24}/> Upload Gambar Cover (JPG/PNG)</div>
                                  )}
                              </label>
                          </div>
                          {/* LINK FILE LAMA JIKA ADA */}
                          {existingFiles.cover_url && !files.coverImage && (
                              <div className="existing-file-alert">
                                  <ImageIcon size={14}/> File cover lama sudah tersimpan di server. 
                                  <a href={safeHref(existingFiles.cover_url)} target="_blank" rel="noreferrer">Lihat Cover</a>
                              </div>
                          )}
                      </div>

                      <div className="form-group mb-4">
                        <label>Judul Publikasi <span className="req">*</span></label>
                        <textarea name="judul" rows="2" className="input" placeholder="Masukkan judul lengkap..." value={formData.judul} onChange={handleInputChange}></textarea>
                      </div>

                      <div className="form-group mb-4">
                        <div className="label-with-ai">
                           <label>Judul Terjemahan (Bahasa Inggris) - Opsional</label>
                           <button type="button" onClick={handleAITranslateJudul} disabled={isGenerating.judul_en} className="btn-ai-magic" style={{padding: '4px 8px', fontSize: '0.7rem'}}>
                               {isGenerating.judul_en ? <Loader2 size={12} className="spin"/> : <Sparkles size={12}/>} 
                               {isGenerating.judul_en ? 'Menerjemahkan...' : 'Translate Judul (AI)'}
                           </button>
                        </div>
                        <textarea name="judul_en" rows="2" className="input" placeholder="Title in English..." value={formData.judul_en} onChange={handleInputChange}></textarea>
                      </div>

                      <div className="form-grid">
                        <div className="form-group">
                          <label>Jenis Publikasi <span className="req">*</span></label>
                          <select name="jenis_karya" className="input" onChange={handleInputChange} value={formData.jenis_karya}>
                            {optionLists.jenis_karya.map((item, idx) => (<option key={idx} value={item}>{item}</option>))}
                            {!optionLists.jenis_karya.includes("Lainnya") && <option value="Lainnya">Lainnya</option>}
                          </select>
                          {formData.jenis_karya === 'Lainnya' && (<input type="text" name="jenis_karya_lainnya" className="input" style={{marginTop: 8}} placeholder="Ketik jenis publikasi spesifik..." value={formData.jenis_karya_lainnya} onChange={handleInputChange} />)}
                        </div>
                        <div className="form-group">
                           <div className="label-with-ai">
                               <label>Bidang Keilmuan <span className="req">*</span></label>
                               {/* PERBAIKAN (audit menyeluruh 2026-07-30): handleAIPredictBidang sudah lengkap
                                   sejak lama tapi belum pernah disambungkan ke tombol apapun di UI. */}
                               <button type="button" onClick={handleAIPredictBidang} disabled={isGenerating.bidang} className="btn-ai-magic" style={{padding: '4px 8px', fontSize: '0.7rem'}}>
                                   {isGenerating.bidang ? <Loader2 size={12} className="spin"/> : <Sparkles size={12}/>}
                                   {isGenerating.bidang ? 'Menganalisis...' : 'Prediksi Bidang (AI)'}
                               </button>
                           </div>
                           <select name="bidang" className="input" onChange={handleInputChange} value={formData.bidang}>
                             {optionLists.bidang.map((item, idx) => (<option key={idx} value={item}>{item}</option>))}
                             {!optionLists.bidang.includes("Lainnya") && <option value="Lainnya">Lainnya</option>}
                           </select>
                           {formData.bidang === 'Lainnya' && (<input type="text" name="bidang_lainnya" className="input" style={{marginTop: 8}} placeholder="Ketik bidang ilmu spesifik..." value={formData.bidang_lainnya} onChange={handleInputChange} />)}
                        </div>
                        <div className="form-group">
                           <label>Bahasa Naskah Utama</label>
                           <select name="bahasa" className="input" onChange={handleInputChange} value={formData.bahasa}>
                             {optionLists.bahasa.map((item, idx) => (<option key={idx} value={item}>{item}</option>))}
                           </select>
                        </div>
                        <div className="form-group">
                          <label>Tgl. Publikasi Asli</label>
                          <input type="date" name="tanggal_publikasi" className="input" value={formData.tanggal_publikasi} onChange={handleInputChange}/>
                        </div>
                      </div>
                      
                      <div className="form-group mt-4">
                         <label>Tautan Publikasi Asli / DOI (Jika sudah pernah terbit di luar)</label>
                         <div className="input-with-icon"><LinkIcon size={16}/><input type="url" name="doi" className="input" placeholder="https://doi.org/10.xxxx atau Link Sinta" value={formData.doi} onChange={handleInputChange}/></div>
                      </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><BookOpen size={20}/> Substansi Akademik</h3>
                    
                    <div className="form-group mb-4">
                       <label>Abstrak Utama (Bahasa Indonesia) <span className="req">*</span></label>
                       <textarea name="abstrak" rows="6" className="input textarea" placeholder="Ringkasan isi penelitian..." value={formData.abstrak} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>Abstrak Tambahan (Bahasa Inggris) - Opsional</label>
                           <button type="button" onClick={handleAITranslate} disabled={isGenerating.translate} className="btn-ai-magic">
                               {isGenerating.translate ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.translate ? 'Menerjemahkan...' : 'Auto-Translate (AI)'}
                           </button>
                       </div>
                       <textarea name="abstrak_en" rows="5" className="input textarea" placeholder="English Abstract..." value={formData.abstrak_en} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>Kata Kunci (Keywords) <span className="req">*</span></label>
                           <button type="button" onClick={handleAIGenerateTags} disabled={isGenerating.tags} className="btn-ai-magic">
                               {isGenerating.tags ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.tags ? 'Menganalisis...' : 'Generate Keywords (AI)'}
                           </button>
                       </div>
                       <div className="tags-input-container">
                           <div className="tags-wrapper">
                               {tags.map((tag, idx) => (<span key={idx} className="tag-chip">{tag} <X size={12} className="tag-close" onClick={() => removeTag(idx)}/></span>))}
                               <input type="text" className="tag-input" placeholder="Ketik kata kunci lalu tekan Enter..." value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={handleTagKeyDown}/>
                           </div>
                       </div>
                       <small className="hint-text">Gunakan Enter atau Koma (,) untuk memisahkan.</small>
                    </div>

                    <div className="form-group mb-4">
                       <div className="label-with-ai">
                           <label>Daftar Pustaka (Referensi Utama)</label>
                           <button type="button" onClick={handleAICitationFix} disabled={isGenerating.citation} className="btn-ai-magic">
                               {isGenerating.citation ? <Loader2 size={14} className="spin"/> : <Sparkles size={14}/>} 
                               {isGenerating.citation ? 'Merapihkan...' : 'Rapihkan Format APA (AI)'}
                           </button>
                       </div>
                       <textarea name="referensi" rows="4" className="input textarea" placeholder="Format APA disarankan. Ketik secara acak, AI akan merapihkannya..." value={formData.referensi} onChange={handleInputChange}></textarea>
                    </div>

                    <div className="form-group">
                       <label>Sumber Pendanaan / Sponsor (Opsional)</label>
                       <input type="text" name="pendanaan" className="input" placeholder="Misal: DIPA Poltek Nuklir Tahun 2025" value={formData.pendanaan} onChange={handleInputChange}/>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><Users size={20}/> Tim Penulis</h3>
                    
                    <div className="author-card primary">
                       <div className="author-header"><span>Penulis Utama (Sesuai Akun)</span><CheckCircle2 size={16}/></div>
                       <div className="author-grid">
                           <input type="text" className="input" placeholder="Nama Lengkap *" value={penulis[0].nama} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'nama', e.target.value)} />
                           <input type="text" className="input" placeholder="NIM *" value={penulis[0].nim} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'nim', e.target.value)} />
                           <input type="url" className="input" placeholder="URL LinkedIn / ORCID (Opsional)" value={penulis[0].linkedin} onChange={(e) => handleArrayChange(setPenulis, penulis, 0, 'linkedin', e.target.value)} />
                       </div>
                    </div>

                    {penulis.slice(1).map((p, idx) => {
                      const realIndex = idx + 1;
                      return (
                      <div key={realIndex} className="author-card">
                         <div className="author-header"><span>Anggota Tim {realIndex}</span><button type="button" onClick={() => removeArrayItem(setPenulis, penulis, realIndex)} className="btn-del-mini"><X size={14}/> Hapus</button></div>
                         <div className="author-grid">
                             <input type="text" className="input" placeholder="Nama Lengkap *" value={p.nama} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'nama', e.target.value)} />
                             <input type="text" className="input" placeholder="NIM / Afiliasi *" value={p.nim} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'nim', e.target.value)} />
                             <input type="url" className="input full-row" placeholder="URL LinkedIn / ORCID (Opsional)" value={p.linkedin} onChange={(e) => handleArrayChange(setPenulis, penulis, realIndex, 'linkedin', e.target.value)} />
                         </div>
                      </div>
                    )})}
                    <button type="button" onClick={() => addArrayItem(setPenulis, penulis, {nama:'', nim:'', peran:'Anggota', linkedin:''})} className="btn-add-dashed"><Plus size={16}/> Tambah Anggota (Co-Author)</button>

                    <h3 className="section-title" style={{marginTop:40}}><GraduationCap size={20}/> Dosen Pembimbing</h3>
                    {kontributor.map((k, idx) => (
                      <div key={idx} className="author-card">
                         <div className="author-header"><span>Pembimbing {idx+1}</span><button type="button" onClick={() => removeArrayItem(setKontributor, kontributor, idx)} className="btn-del-mini"><X size={14}/> Hapus</button></div>
                         <div className="author-grid">
                             <input type="text" className="input full-row" placeholder="Nama Dosen beserta Gelar *" value={k.nama} onChange={(e) => handleArrayChange(setKontributor, kontributor, idx, 'nama', e.target.value)} />
                         </div>
                      </div>
                    ))}
                    <button type="button" onClick={() => addArrayItem(setKontributor, kontributor, {nama:'', peran:'Pembimbing'})} className="btn-add-dashed"><Plus size={16}/> Tambah Dosen Pembimbing</button>
                    <h3 className="section-title" style={{marginTop:40}}><Phone size={20}/> Kontak Uploader (Internal)</h3>
                    <div className="author-card" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
                        <p style={{fontSize: '0.85rem', color: '#b45309', marginBottom: '16px', lineHeight: '1.5'}}>
                            Email dan No. WhatsApp ini <strong>tidak akan dipublikasikan</strong> secara umum. Hanya digunakan oleh Admin BEM untuk mengirimkan status verifikasi, catatan revisi, dan file <i>Letter of Acceptance (LoA)</i>.
                        </p>
                        <div className="form-grid">
                            <div className="form-group mb-0">
                                <label>Email Aktif <span className="req">*</span></label>
                                <div className="input-with-icon">
                                    <Mail size={16}/>
                                    <input type="email" name="email_kontak" className="input" placeholder="contoh@gmail.com" value={formData.email_kontak} onChange={handleInputChange} />
                                </div>
                            </div>
                            <div className="form-group mb-0">
                                <label>No. WhatsApp <span className="req">*</span></label>
                                <div className="input-with-icon">
                                    <Phone size={16}/>
                                    <input type="text" name="no_wa" className="input" placeholder="08123456xxxx" value={formData.no_wa} onChange={handleInputChange} />
                                </div>
                            </div>
                        </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="wizard-step animate-fade">
                    <h3 className="section-title"><FileCheck size={20}/> Kelengkapan Berkas & Hak Akses</h3>
                    
                    <div className="file-upload-group">
                        <label>1. Naskah Utama / Full Text (PDF) <span className="req">*</span></label>
                        <input type="file" id="mainPdf" accept=".pdf" onChange={(e) => handleFileChange('mainPdf', e)} hidden />
                        <label htmlFor="mainPdf" className={`upload-zone ${files.mainPdf ? 'filled' : ''}`}>
                            <FileText size={32}/>
                            <div className="zone-text">
                                {files.mainPdf ? <strong>{files.mainPdf.name} ({(files.mainPdf.size/1024/1024).toFixed(2)}MB)</strong> : <span>Klik untuk upload PDF Karya (Max 10MB)</span>}
                            </div>
                        </label>
                        {/* LINK FILE LAMA JIKA ADA */}
                        {existingFiles.file_view_url && !files.mainPdf && (
                            <div className="existing-file-alert">
                                <CheckCircle2 size={14} color="#16a34a"/> Naskah utama lama sudah tersimpan di server. Anda tidak perlu upload ulang jika tidak ada revisi file. 
                                <br/><a href={safeHref(existingFiles.file_view_url)} target="_blank" rel="noreferrer" style={{marginLeft:'18px'}}>📄 Lihat PDF Saat Ini</a>
                            </div>
                        )}
                    </div>

                    <div className="file-upload-group">
                        <label>2. Hasil Cek Plagiasi / Turnitin (PDF) - Opsional</label>
                        <input type="file" id="plagiasiPdf" accept=".pdf" onChange={(e) => handleFileChange('plagiasiPdf', e)} hidden />
                        <label htmlFor="plagiasiPdf" className={`upload-zone ${files.plagiasiPdf ? 'filled' : ''}`}>
                            <ShieldCheck size={32}/>
                            <div className="zone-text">
                                {files.plagiasiPdf ? <strong>{files.plagiasiPdf.name}</strong> : <span>Lampirkan bukti similarity (Meningkatkan kekuatan publikasi)</span>}
                            </div>
                        </label>
                        {/* LINK FILE LAMA JIKA ADA */}
                        {existingFiles.plagiasi_url && !files.plagiasiPdf && (
                            <div className="existing-file-alert">
                                <ShieldCheck size={14}/> Bukti plagiasi lama sudah tersimpan di server. 
                                <a href={safeHref(existingFiles.plagiasi_url)} target="_blank" rel="noreferrer">Lihat File</a>
                            </div>
                        )}
                    </div>

                    <div className="form-group mb-4">
                       <label>3. Tautan Dataset / Source Code Eksternal (Opsional)</label>
                       <div className="input-with-icon"><Globe size={16}/><input type="url" name="dataset_link" className="input" placeholder="Misal: Link GitHub, Google Drive, Mendeley Data..." value={formData.dataset_link} onChange={handleInputChange}/></div>
                       <small className="hint-text">Mendukung gerakan Open Science agar riset Anda bisa direplikasi.</small>
                    </div>

                    <div className="form-group mb-4">
                       <label>4. Visibilitas Hak Akses Publik <span className="req">*</span></label>
                       <select name="visibilitas" className="input" onChange={handleInputChange} value={formData.visibilitas}>
                           <option value="Open Access">🔓 Open Access (PDF bisa diunduh publik)</option>
                           <option value="Internal Campus">🔒 Internal Campus (PDF hanya untuk mahasiswa login)</option>
                           <option value="Embargoed">⏳ Embargo (PDF dikunci sementara untuk paten/HAKI)</option>
                       </select>
                    </div>

                    <div className="agreement-box-modern">
                      <label className="checkbox-container">
                        <input type="checkbox" checked={agreement} onChange={(e) => setAgreement(e.target.checked)} />
                        <span className="checkmark-modern"></span>
                        <div className="agreement-text">
                          <strong>Pernyataan Integritas Akademik</strong>
                          <p>Saya menyatakan dengan sadar bahwa karya ini adalah asli, bukan hasil plagiarisme, tidak melanggar hak cipta pihak ketiga, dan saya menyetujui lisensi distribusi kepada sistem Repository ini.</p>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                <div className="wizard-actions">
                    {step > 1 ? (<button type="button" onClick={prevStep} className="btn-sec"><ChevronLeft size={16}/> Kembali</button>) : <div/>}
                    
                    {step < 4 ? (
                        <button type="button" onClick={nextStep} className="btn-pri">Lanjut <ChevronRight size={16}/></button>
                    ) : (
                        <div style={{display:'flex', gap:10}}>
                            <button type="button" onClick={() => handleSubmit(true)} className="btn-sec"><Save size={16}/> Simpan Draft</button>
                            <button type="button" onClick={() => handleSubmit(false)} className="btn-pri final" disabled={!agreement || (!files.mainPdf && !existingFiles.file_view_url)}>
                                <UploadCloud size={16}/> Ajukan Verifikasi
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
                        <Award size={18} color="#f59e0b"/> <strong>Kekuatan Publikasi</strong>
                        <span className="meter-score">{strength}%</span>
                    </div>
                    <div className="meter-bar-bg">
                        <div className="meter-bar-fill" style={{width: `${strength}%`, background: strength >= 80 ? '#10b981' : strength >= 50 ? '#3b82f6' : '#f59e0b'}}></div>
                    </div>
                    <p className="meter-desc">
                        {strength === 100 ? "🌟 Sempurna! Karya Anda memiliki metadata sangat lengkap." : "Lengkapi Abstrak EN, Cover, Plagiasi, atau ORCID untuk skor 100%."}
                    </p>
                </div>

                <div className="card live-preview-card">
                    <div className="preview-label"><Eye size={14}/> Simulasi Tampilan Publik</div>
                    
                    <div className="preview-content">
                        <div className="preview-cover" style={{background: files.coverImage ? `url(${URL.createObjectURL(files.coverImage)}) center/cover` : existingFiles.cover_url ? `url(${existingFiles.cover_url}) center/cover` : '#f1f5f9'}}>
                            {!files.coverImage && !existingFiles.cover_url && <ImageIcon size={32} color="#cbd5e1"/>}
                        </div>
                        
                        <div className="preview-type">{(formData.jenis_karya === 'Lainnya' ? formData.jenis_karya_lainnya : formData.jenis_karya) || "Jenis Publikasi"}</div>
                        <div className="preview-title">{formData.judul || "Judul Publikasi Akan Tampil Di Sini..."}</div>
                        
                        <div className="preview-authors">{penulis[0]?.nama || "Nama Penulis"} {penulis.length > 1 && <span> et al.</span>}</div>
                        
                        <div className="preview-abstract">{formData.abstrak ? (formData.abstrak.length > 120 ? formData.abstrak.substring(0, 120) + '...' : formData.abstrak) : "Abstrak belum diisi. Pembaca akan melihat cuplikan abstrak di area ini untuk memahami konteks karya Anda."}</div>

                        {tags.length > 0 && (
                            <div className="preview-tags">
                                {tags.slice(0,3).map((t,i) => <span key={i}>{t}</span>)}
                                {tags.length > 3 && <span>+{tags.length - 3}</span>}
                            </div>
                        )}
                    </div>
                </div>

                <div className="card citation-preview">
                    <div className="preview-label"><Quote size={14}/> Auto-Citation (APA Format)</div>
                    <p>{autoCitation}</p>
                </div>

            </div>
        </div>

      </main>
      <style>{styleSheet}</style>
    </div>
  );
};

const styleSheet = `
  .dash-pub-wrapper { font-family: 'Plus Jakarta Sans', sans-serif; background-color: transparent; padding-bottom: 50px; }
  
  .dash-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
  .dash-title { margin: 0; font-size: 1.8rem; color: #0f172a; font-weight: 800; letter-spacing: -0.5px; }
  .dash-subtitle { color: #64748b; font-size: 0.95rem; }
  .auto-save-badge { background: #dcfce7; color: #16a34a; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 4px; border: 1px solid #bbf7d0; }

  /* WIZARD LAYOUT */
  .wizard-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 30px; align-items: start; }
  .card { background-color: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
  .form-card { padding: 32px; overflow: hidden; }
  
  .stepper-modern { display: flex; gap: 10px; margin-bottom: 24px; }
  .step-dot { flex: 1; height: 6px; background: #e2e8f0; border-radius: 4px; transition: 0.3s; position: relative; display:flex; align-items:center; justify-content:center; color:transparent; font-size:0; }
  .step-dot.active { background: #93c5fd; }
  .step-dot.current { background: #2563eb; }
  
  .animate-fade { animation: fadeIn 0.3s ease-out; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

  .section-title { font-size: 1.1rem; font-weight: 800; color: #1e293b; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
  
  /* FORMS */
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .full-width { grid-column: span 2; }
  .mb-4 { margin-bottom: 16px; }
  .mt-4 { margin-top: 16px; }
  .form-group label { display: block; font-weight: 700; font-size: 0.85rem; color: #475569; margin-bottom: 6px; }
  .req { color: #ef4444; }
  .hint-text { color: #94a3b8; font-size: 0.75rem; margin-top: 4px; display: block; }
  
  .input { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #cbd5e0; font-size: 0.9rem; transition: 0.2s; box-sizing: border-box; font-family: inherit; background: #fff; }
  .input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .readonly-input { background-color: #f8fafc; color: #64748b; cursor: not-allowed; border-color: #e2e8f0; }
  
  .textarea { resize: vertical; min-height: 80px; }
  .input-with-icon { position: relative; display: flex; align-items: center; }
  .input-with-icon svg { position: absolute; left: 12px; color: #94a3b8; }
  .input-with-icon input { padding-left: 38px; }

  /* TAGS & AI */
  .tags-input-container { background: #fff; border: 1px solid #cbd5e0; border-radius: 8px; padding: 6px; min-height: 44px; transition: 0.2s; }
  .tags-input-container:focus-within { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .tags-wrapper { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .tag-chip { background: #eff6ff; color: #1d4ed8; font-size: 0.75rem; font-weight: 700; padding: 4px 10px; border-radius: 20px; display: flex; align-items: center; gap: 4px; border: 1px solid #bfdbfe; }
  .tag-close { cursor: pointer; opacity: 0.6; } .tag-close:hover { opacity: 1; color: #ef4444; }
  .tag-input { border: none; background: transparent; outline: none; font-size: 0.85rem; padding: 4px; flex-grow: 1; min-width: 120px; font-family: inherit; }

  .label-with-ai { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 6px; }
  .label-with-ai label { margin-bottom: 0 !important; }
  .btn-ai-magic { background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); color: white; border: none; padding: 6px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.3s; box-shadow: 0 4px 10px rgba(168, 85, 247, 0.3); }
  .btn-ai-magic:hover:not(:disabled) { transform: translateY(-2px) scale(1.02); box-shadow: 0 6px 15px rgba(168, 85, 247, 0.4); }
  .btn-ai-magic:disabled { opacity: 0.7; cursor: not-allowed; }

  /* COVER & FILES */
  .cover-upload-box { border: 1px dashed #cbd5e1; border-radius: 8px; background: #f8fafc; transition: 0.2s; }
  .cover-upload-box:hover { border-color: #3b82f6; background: #eff6ff; }
  .cover-label { display: block; padding: 16px; cursor: pointer; text-align: center; }
  .cover-placeholder { color: #64748b; font-size: 0.85rem; display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 600; }
  .cover-selected { color: #10b981; font-size: 0.85rem; display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 700; }

  .file-upload-group { margin-bottom: 20px; }
  .file-upload-group label { display: block; font-weight: 700; font-size: 0.85rem; color: #1e293b; margin-bottom: 8px; }
  .upload-zone { border: 2px dashed #cbd5e1; border-radius: 12px; background: #f8fafc; padding: 20px; display: flex; align-items: center; gap: 16px; cursor: pointer; transition: 0.2s; color: #64748b; }
  .upload-zone:hover { border-color: #3b82f6; background: #eff6ff; color: #2563eb; }
  .upload-zone.filled { border-color: #10b981; background: #f0fdf4; color: #10b981; border-style: solid; }
  .zone-text { display: flex; flex-direction: column; font-size: 0.9rem; }

  /* NEW: Link to existing file */
  .existing-file-alert { margin-top: 8px; font-size: 0.8rem; color: #64748b; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border-left: 3px solid #2563eb; display: flex; align-items: center; gap: 6px; }
  .existing-file-alert a { color: #2563eb; font-weight: 700; text-decoration: none; margin-left: auto; }
  .existing-file-alert a:hover { text-decoration: underline; }

  /* AUTHOR CARDS */
  .author-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
  .author-card.primary { background: #eff6ff; border-color: #bfdbfe; }
  .author-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 0.8rem; font-weight: 700; color: #475569; text-transform: uppercase; }
  .author-card.primary .author-header { color: #1e40af; display:flex; gap:6px; justify-content:flex-start; }
  .author-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 10px; }
  .full-row { grid-column: span 2; }
  .btn-del-mini { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px; }
  .btn-add-dashed { width: 100%; border: 1px dashed #cbd5e1; background: white; color: #3b82f6; padding: 12px; border-radius: 10px; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-add-dashed:hover { border-color: #3b82f6; background: #eff6ff; }

  /* AGREEMENT */
  .agreement-box-modern { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; display: flex; gap: 12px; align-items: flex-start; margin-top: 24px; }
  .agreement-box-modern input[type="checkbox"] { width: 18px; height: 18px; margin-top: 2px; accent-color: #16a34a; cursor: pointer; }
  .agreement-text strong { display: block; color: #166534; font-size: 0.9rem; margin-bottom: 4px; }
  .agreement-text p { margin: 0; color: #14532d; font-size: 0.8rem; line-height: 1.5; }

  /* ACTIONS */
  .wizard-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 32px; padding-top: 20px; border-top: 1px solid #f1f5f9; }
  .btn-pri { background: #0f172a; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-pri:hover { background: #1e293b; transform: translateY(-1px); }
  .btn-pri.final { background: #2563eb; }
  .btn-pri.final:hover:not(:disabled) { background: #1d4ed8; }
  .btn-pri:disabled { background: #94a3b8; cursor: not-allowed; transform: none; }
  .btn-sec { background: white; color: #475569; border: 1px solid #cbd5e1; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-sec:hover { background: #f8fafc; }

  /* --- RIGHT COLUMN: PREVIEW STYLES --- */
  .preview-sticky { position: sticky; top: 100px; display: flex; flex-direction: column; gap: 20px; }
  .meter-card { padding: 16px; }
  .meter-head { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; margin-bottom: 12px; color: #0f172a; }
  .meter-score { font-weight: 800; color: #f59e0b; }
  .meter-bar-bg { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; margin-bottom: 10px; }
  .meter-bar-fill { height: 100%; transition: width 0.5s ease-out, background 0.3s; }
  .meter-desc { font-size: 0.75rem; color: #64748b; margin: 0; line-height: 1.4; }

  .live-preview-card { padding: 0; overflow: hidden; }
  .preview-label { background: #f8fafc; padding: 10px 16px; font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 6px; }
  .preview-content { padding: 20px; }
  .preview-cover { height: 120px; border-radius: 8px; margin-bottom: 16px; display: flex; align-items: center; justify-content: center; }
  .preview-type { font-size: 0.7rem; color: #2563eb; font-weight: 800; text-transform: uppercase; margin-bottom: 6px; }
  .preview-title { font-size: 1.1rem; font-weight: 800; color: #0f172a; margin-bottom: 8px; line-height: 1.3; }
  .preview-authors { font-size: 0.85rem; color: #10b981; font-weight: 600; margin-bottom: 12px; }
  .preview-abstract { font-size: 0.8rem; color: #475569; line-height: 1.6; margin-bottom: 16px; }
  .preview-tags { display: flex; gap: 6px; flex-wrap: wrap; }
  .preview-tags span { font-size: 0.65rem; background: #f1f5f9; color: #64748b; padding: 2px 8px; border-radius: 4px; font-weight: 600; }

  .citation-preview { padding: 16px; background: #fffbeb; border-color: #fde68a; }
  .citation-preview .preview-label { background: transparent; border: none; padding: 0; margin-bottom: 8px; color: #d97706; }
  .citation-preview p { margin: 0; font-family: 'Times New Roman', serif; font-size: 0.85rem; color: #92400e; font-style: italic; line-height: 1.5; }

  /* OVERLAY LOADING */
  .loading-overlay { position: fixed; inset: 0; background: rgba(255,255,255,0.85); backdrop-filter: blur(4px); z-index: 9999; display: flex; align-items: center; justify-content: center; }
  .loading-box { text-align: center; background: white; padding: 40px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; }
  .spinner-lg { width: 40px; height: 40px; color: #2563eb; animation: spin 1s linear infinite; margin-bottom: 16px; }
  .loading-box p { color: #64748b; font-size: 0.85rem; margin-top: 8px; }
  @keyframes spin { 100% { transform: rotate(360deg); } }

  /* --- SUCCESS SCREEN MODERN STYLES --- */
  .success-container { max-width: 800px; margin: 0 auto; padding-top: 20px; animation: fadeIn 0.5s ease-out; }
  .success-hero-card { padding: 50px 20px; text-align: center; margin-bottom: 24px; border-top: 4px solid #10b981; }
  .success-icon-wrap { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
  .success-icon-wrap.success { background: #dcfce7; color: #16a34a; }
  .success-icon-wrap.draft { background: #f1f5f9; color: #475569; border-top-color: #64748b; }
  .success-hero-card:has(.draft) { border-top-color: #64748b; }
  .success-title { font-size: 2rem; color: #0f172a; margin: 0 0 12px 0; font-weight: 800; }
  .success-subtitle { color: #475569; font-size: 1.05rem; line-height: 1.6; max-width: 600px; margin: 0 auto; }
  .email-fail-note { display: flex; align-items: center; justify-content: center; gap: 6px; color: #b45309; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 14px; font-size: 0.85rem; max-width: 460px; margin: 14px auto 0; }
  .success-details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 30px; }
  .info-box, .next-steps-box { padding: 24px; }
  .info-head { margin: 0 0 16px 0; font-size: 1.1rem; color: #1e293b; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
  .info-row { display: flex; flex-direction: column; margin-bottom: 16px; }
  .info-row:last-child { margin-bottom: 0; }
  .info-row .lbl { font-size: 0.8rem; color: #64748b; text-transform: uppercase; font-weight: 700; margin-bottom: 4px; }
  .info-row .val { font-size: 1rem; color: #0f172a; font-weight: 600; }
  .info-row .code { font-family: monospace; color: #2563eb; background: #eff6ff; padding: 4px 8px; border-radius: 6px; display: inline-block; width: fit-content; font-size: 1.1rem; }
  .info-row .title-trunc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.4; }
  .info-row .badge { display: inline-block; width: fit-content; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; }
  .info-row .badge.pending { background: #fef3c7; color: #d97706; }
  .info-row .badge.draft { background: #f1f5f9; color: #64748b; }
  .steps-list { margin: 0; padding-left: 20px; color: #475569; font-size: 0.95rem; }
  .steps-list li { margin-bottom: 12px; line-height: 1.5; }
  .steps-list li:last-child { margin-bottom: 0; }
  .steps-list strong { color: #1e293b; }
  .success-actions { display: flex; justify-content: center; }
  .btn-pri-large { display: inline-flex; align-items: center; gap: 10px; background: #2563eb; color: white; padding: 16px 32px; border-radius: 30px; font-size: 1.1rem; font-weight: 800; text-decoration: none; box-shadow: 0 10px 25px -5px rgba(37,99,235,0.4); transition: 0.3s; }
  .btn-pri-large:hover { background: #1d4ed8; transform: translateY(-3px); box-shadow: 0 15px 30px -5px rgba(37,99,235,0.5); }

  /* RESPONSIVE */
  @media (max-width: 900px) {
    .wizard-layout { grid-template-columns: 1fr; }
    .wizard-preview-col { display: none; }
    .form-grid { grid-template-columns: 1fr; }
    .full-width { grid-column: span 1; }
    .author-grid { grid-template-columns: 1fr; }
    .full-row { grid-column: span 1; }
    .success-details-grid { grid-template-columns: 1fr; }
  }
`;

export default PublikasiSubmit;