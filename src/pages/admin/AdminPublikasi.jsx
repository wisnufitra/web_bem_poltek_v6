import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { db } from "../../firebase/firebaseConfig";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDoc, getDocs, Timestamp } from "firebase/firestore";
import { buildPublicMirror, planMirrorSync } from "../../utils/publikasiMirror";
import emailjs from '@emailjs/browser';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import {
  CheckCircle2,
  XCircle,
  Trash2,
  ImageIcon,
  Search,
  BookOpen,
  Clock,
  Edit,
  Save,
  X,
  ShieldCheck,
  Users,
  Phone,
  Globe,
  Plus,
  Printer,
  RotateCcw,
  Eye,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Send,
} from 'lucide-react';
import logo from "../../assets/logo-bempoltek.png"; // Pastikan path logo sesuai
import { reportSnapshotError } from '../../utils/snapshotError';
import { notify, confirmAsync } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { INLINE_CSS_1 } from './AdminPublikasi.styles';
import { SendModal, SkeletonList, UniversalPreviewModal } from './AdminPublikasi.parts';
import { canonicalProdiName, dedupeProdiList } from '../../utils/prodi';

// --- KONFIGURASI GOOGLE APPS SCRIPT (kirim bukti PDF via email) ---
const PUBLIKASI_GAS_URL = "https://script.google.com/macros/s/AKfycbx7xnEpjOUlVjQZ-kGYaaT52XrO_yy4FhzNVJ0LGj8d28d6ITK95s-L3xipjYC3LIxJPA/exec";
const PUBLIKASI_GAS_API_KEY = "BEM_POLTEK_170126_2026";

// --- KOMPONEN TAMBAHAN (DITARUH DI LUAR AGAR RAPI) ---

// --- HELPER: ALGORITMA SIMILARITY (LEVENSHTEIN) ---
// Mengembalikan nilai 0.0 s/d 1.0 (1.0 = persis sama)
const getSimilarity = (s1, s2) => {
  let longer = s1;
  let shorter = s2;
  if (s1.length < s2.length) {
    longer = s2;
    shorter = s1;
  }
  const longerLength = longer.length;
  if (longerLength === 0) {
    return 1.0;
  }
  return (longerLength - editDistance(longer, shorter)) / parseFloat(longerLength);
};

const editDistance = (s1, s2) => {
  s1 = s1.toLowerCase();
  s2 = s2.toLowerCase();
  const costs = [];
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) costs[j] = j;
      else {
        if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
};

const formatTanggalSafe = (dateData, formatType = 'short') => {
  if (!dateData) return '-';
  let dateObj;
  try {
    if (typeof dateData.toDate === 'function') {
      dateObj = dateData.toDate();
    } else if (dateData && typeof dateData.seconds === 'number') {
      dateObj = new Date(dateData.seconds * 1000);
    } else {
      dateObj = new Date(dateData);
    }
    if (isNaN(dateObj.getTime())) return '-';

    if (formatType === 'long') {
      return dateObj.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    if (formatType === 'long-date') {
      return dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    return dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (error) {
    return '-';
  }
};

// --- CERMIN PUBLIK (repository_public) ---
// repository/{docId} menyimpan data pribadi uploader (email_kontak, no_wa) yang TIDAK BOLEH terbaca publik. Halaman
// publik membaca cermin repository_public/{docId} yang hanya berisi field non-PII. Daftar field dan aturan bentuk cermin
// ada di src/utils/publikasiMirror.ts (HARUS sama dengan `hasOnly([...])` rule repository_public di firestore.rules).
//
// Sinkronkan cermin setiap kali dokumen repository/{id} berubah status (approve/reject/unpublish/edit). `mergedData`
// harus berupa state dokumen FINAL setelah perubahan (bukan cuma delta).
// - status akhir "approved": tulis ulang cermin (tanpa tautan berkas bila visibilitas bukan Open Access; hitungan
//   views/downloads dari cermin yang ada tidak diturunkan).
// - status akhir lainnya: hapus cermin (idempotent).
const syncPublicMirror = async (id, mergedData) => {
  if (mergedData?.status === 'approved') {
    let existing = null;
    try {
      const snap = await getDoc(doc(db, "repository_public", id));
      existing = snap.exists() ? snap.data() : null;
    } catch (e) { /* tanpa cermin lama: pakai angka dari repository */ }
    await setDoc(doc(db, "repository_public", id), buildPublicMirror(mergedData, existing, Timestamp.now()));
  } else {
    await deleteDoc(doc(db, "repository_public", id)).catch(() => {});
  }
};

// Samakan cermin publik dengan isi `repository`. Karya yang disetujui SEBELUM cermin ada (atau yang salinannya rusak,
// tanpa updated_at, atau membocorkan tautan karya Embargo/Internal) diperbaiki; salinan karya yang tidak lagi
// disetujui dibuang. Idempotent.
// PENGAMAN: membaca ulang SELURUH `repository` (bukan daftar tampilan panel yang bisa kosong karena galat atau
// kehilangan karya tanpa created_at). Bila pembacaan gagal, lempar galat TANPA menghapus apa pun.
const reconcilePublicMirror = async () => {
  const [repoSnap, mirrorSnap] = await Promise.all([
    getDocs(collection(db, "repository")),
    getDocs(collection(db, "repository_public")),
  ]);
  const repoDocs = repoSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const mirrorById = new Map(mirrorSnap.docs.map((d) => [d.id, d.data()]));
  const plan = planMirrorSync(repoDocs, mirrorById);
  for (const d of plan.toWrite) await syncPublicMirror(d.id, d);
  for (const id of plan.toDelete) await deleteDoc(doc(db, "repository_public", id));
  return { added: plan.toWrite.length, removed: plan.toDelete.length, skipped: plan.deleteSkipped };
};

// Toast aplikasi (NotifyHost) menggantikan react-hot-toast: pustaka itu menyuntik <style> teks yang diblokir CSP ketat.
// Satu toast aktif pada satu waktu: toast 'memproses' otomatis tergantikan oleh hasilnya.
const toast = {
  success: (message) => notify.success(message),
  error: (message) => notify.error(message),
  loading: (message) => { notify.info(message); return 'loading'; },
};

// --- FUNGSI BERSAMA: KIRIM EMAIL NOTIFIKASI PERUBAHAN STATUS ---
// Dipakai oleh tombol quick-action (Setujui/Tolak) MAUPUN oleh form Edit (dropdown "Status
// Verifikasi") agar kedua jalur perubahan status SELALU konsisten mengirim notifikasi/alasan
// ke penulis, bukan hanya salah satu jalur saja.
const sendStatusChangeEmail = (newStatus, docData, rejectionReason, loadingToastId) => {
  const statusLabel = newStatus === 'approved' ? 'DISETUJUI / TERBIT' : 'DITOLAK / REVISI';
  const linkPublikasi = `${window.location.origin}/publikasi/${encodeURIComponent(docData.submission_id)}`;

  const emailParams = {
    to_name: docData.penulis?.[0]?.nama || 'Penulis',
    to_email: docData.email_kontak,
    judul_karya: docData.judul,
    submission_id: docData.submission_id,
    status_verifikasi: statusLabel,
    status_besar: statusLabel,
    pesan_tambahan: newStatus === 'rejected' ? `Catatan Admin: ${rejectionReason}` : 'Karya Anda kini dapat diakses oleh publik.',
    link_publikasi: linkPublikasi
  };

  return emailjs.send('service_957o6ud', 'template_7v71409', emailParams, 'mR4WC1z6KwUPQI5hc')
    .then(() => toast.success('Email notifikasi terkirim ke penulis', { id: loadingToastId }))
    .catch((err) => { console.error(err); toast.error('Status oke, tapi gagal kirim email', { id: loadingToastId }); });
};

// --- SUB-COMPONENT: DETAIL MODAL (FULL EDIT & VIEW LENGKAP) ---
// Sengaja di LUAR AdminPublikasi: dulu didefinisikan di dalamnya, sehingga setiap render induk (mis. snapshot baru dari
// listener repository) membuat tipe komponen baru dan modal dipasang ulang: isian yang sedang diedit hilang tanpa peringatan.
const DetailModal = ({ docData, onClose, metaOptions, onSendProof, onQuickStatus, onPrint, onPreview, onAskReason }) => {
  const [isEditing, setIsEditing] = useState(false);
  
  // State Form Utama
  const [formData, setFormData] = useState({
    judul: docData.judul || "",
    abstrak: docData.abstrak || "",
    jenis_karya: docData.jenis_karya || "",
    prodi: canonicalProdiName(docData.prodi),
    tanggal_publikasi: docData.tanggal_publikasi || "",
    bahasa: docData.bahasa || "Bahasa Indonesia",
    email_kontak: docData.email_kontak || "",
    no_wa: docData.no_wa || "", 
    nama_konferensi: docData.nama_konferensi || "", 
    penerbit: docData.penerbit || "", 
    referensi: docData.referensi || "", 
    status: docData.status || "pending",
    kata_kunci_str: docData.kata_kunci ? docData.kata_kunci.join(", ") : ""
  });

  const [penulisList, setPenulisList] = useState(docData.penulis || []);
  const [kontributorList, setKontributorList] = useState(docData.kontributor || []);

  // Esc menutup modal detail. Dialog lain (alasan penolakan 5000, pratinjau 3000, konfirmasi) punya Esc sendiri atau
  // menutup lewat tombolnya; di sini Esc diabaikan bila ada dialog di atas modal ini.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.cd-overlay') || document.querySelector('.modal-backdrop[style*="3000"]')) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePenulisChange = (idx, field, val) => { const list = [...penulisList]; list[idx][field] = val; setPenulisList(list); };
  const addPenulis = () => setPenulisList([...penulisList, { nama: "", nim: "", peran: "Anggota" }]);
  const removePenulis = (idx) => { const list = [...penulisList]; list.splice(idx, 1); setPenulisList(list); };

  const handleKontributorChange = (idx, field, val) => { const list = [...kontributorList]; list[idx][field] = val; setKontributorList(list); };
  const addKontributor = () => setKontributorList([...kontributorList, { nama: "", peran: "Pembimbing 2" }]);
  const removeKontributor = (idx) => { const list = [...kontributorList]; list.splice(idx, 1); setKontributorList(list); };

  const handleSave = async () => {
    // Form edit ini juga punya dropdown "Status Verifikasi" yang bisa mengubah status
    // approved/rejected. Supaya konsisten dengan tombol quick-action Setujui/Tolak (yang
    // WAJIB minta alasan revisi & mengirim email notifikasi), jalur ini harus melakukan hal
    // yang sama ketika status benar-benar berubah lewat form edit.
    const statusChanged = formData.status !== docData.status;
    let rejectionReason = docData.rejection_reason || "";

    if (statusChanged && formData.status === 'rejected') {
        const reason = await onAskReason(docData.rejection_reason || "");
        if (reason === null) return; // Admin batal
        rejectionReason = reason;
    }

    const loadingToast = toast.loading('Menyimpan perubahan...');
    try {
      const keywordString = formData.kata_kunci_str || "";
      const dataToSave = {
          ...formData,
          penulis: penulisList,
          kontributor: kontributorList,
          updated_at: new Date()
      };
      dataToSave.kata_kunci = keywordString.split(',').map(k => k.trim()).filter(k => k !== "");
      delete dataToSave.kata_kunci_str;

      // Samakan efek samping status dengan jalur quick-action: approved membersihkan
      // alasan revisi lama, rejected menyimpan alasan revisi yang baru saja diminta.
      if (statusChanged && formData.status === 'approved') dataToSave.rejection_reason = "";
      if (statusChanged && formData.status === 'rejected') dataToSave.rejection_reason = rejectionReason;

      await updateDoc(doc(db, "repository", docData.id), dataToSave);
      // PERBAIKAN KEAMANAN KRITIS (2026-07-30): sinkronkan mirror publik non-PII setelah edit tersimpan.
      await syncPublicMirror(docData.id, { ...docData, ...dataToSave });
      await logActivity(`Mengedit data publikasi karya ilmiah: "${dataToSave.judul}"${statusChanged ? ` (status diubah menjadi ${formData.status})` : ''}`);
      setIsEditing(false);
      toast.success("Data berhasil diperbarui!", { id: loadingToast });

      // Kirim notifikasi email jika status berubah menjadi approved/rejected — menyamakan
      // perilaku dengan tombol quick-action agar penulis selalu diberi tahu.
      if (statusChanged && (formData.status === 'approved' || formData.status === 'rejected')) {
          sendStatusChangeEmail(formData.status, { ...docData, ...dataToSave }, rejectionReason);
      }
    } catch (error) {
      toast.error("Gagal menyimpan: " + error.message, { id: loadingToast });
    }
  };

  const handleDelete = async () => {
    if(!await confirmAsync("PERINGATAN KERAS: Data akan dihapus permanen. Lanjutkan?")) return;
    
    const loadingToast = toast.loading('Menghapus data...');
    try {
       await deleteDoc(doc(db, "repository", docData.id));
       // PERBAIKAN KEAMANAN KRITIS (2026-07-30): hapus juga mirror publiknya jika ada.
       await deleteDoc(doc(db, "repository_public", docData.id)).catch(() => {});
       await logActivity(`Menghapus publikasi karya ilmiah: "${docData.judul}"`);
       onClose();
       toast.success("Dokumen berhasil dihapus", { id: loadingToast });
    } catch (err) { 
       toast.error("Gagal menghapus: " + err.message, { id: loadingToast });
    }
 };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={e => e.stopPropagation()}>
        
        {/* HEAD */}
        <div className="modal-head">
          <div className="head-left">
             {isEditing ? <span className="badge-mode">Mode Edit</span> : <span className={`status-badge-lg ${docData.status}`}>{STATUS_LABEL[docData.status] || docData.status}</span>}
             <div>
                 <h3 className="trunc-title">Detail Dokumen</h3>
                 <div style={{fontSize:'0.8rem', color:'#64748b', fontFamily:'monospace'}}>ID: {docData.submission_id}</div>
             </div>
          </div>
          <div className="head-actions">
             {!isEditing && docData.status === 'approved' && (
               <button onClick={() => onPrint(docData)} className="btn-icon-head print" title="Cetak Bukti" aria-label="Cetak bukti">
                  <Printer size={18}/>
               </button>
             )}
             <button onClick={() => setIsEditing(!isEditing)} className={`btn-icon-head ${isEditing ? 'cancel' : ''}`} title={isEditing ? "Batal" : "Edit"} aria-label={isEditing ? "Batalkan penyuntingan" : "Sunting karya"}>
                {isEditing ? <X size={20}/> : <Edit size={20}/>}
             </button>
             <button aria-label="Tutup" onClick={onClose} className="btn-close-modal"><X size={24}/></button>
          </div>
        </div>
        
        {/* BODY */}
        <div className="modal-scroll">
          {isEditing ? (
            // MODE EDIT
            <div className="edit-form-wrapper">
               <div className="edit-section">
                  <h4>Informasi Dasar</h4>
                  <div className="form-group">
                     <label>Judul Karya</label>
                     <textarea className="input-text area-sm" value={formData.judul} onChange={e => setFormData({...formData, judul: e.target.value})} />
                  </div>
                  <div className="form-row">
                     <div className="form-group">
                      <label>Jenis Karya</label>
                      <select 
                         className="input-select" 
                         value={formData.jenis_karya} 
                         onChange={e => setFormData({...formData, jenis_karya: e.target.value})}
                      >
                         <option value="" disabled>-- Pilih Jenis Karya --</option>
                         
                         {/* Logika: Jika data lama tidak ada di list */}
                         {formData.jenis_karya && !metaOptions.jenis_karya_list?.includes(formData.jenis_karya) && (
                            <option value={formData.jenis_karya}>{formData.jenis_karya} (Data Lama/Custom)</option>
                         )}

                         {/* Mapping dari Database */}
                         {metaOptions.jenis_karya_list?.map((item, idx) => (
                            <option key={idx} value={item}>{item}</option>
                         ))}
                      </select>
                     </div>
                     <div className="form-group">
                      <label>Prodi</label>
                      <select 
                         className="input-select" 
                         value={formData.prodi} 
                         onChange={e => setFormData({...formData, prodi: e.target.value})}
                      >
                         <option value="" disabled>-- Pilih Prodi --</option>

                         {formData.prodi && !dedupeProdiList(metaOptions.prodi_list).includes(formData.prodi) && (
                            <option value={formData.prodi}>{formData.prodi} (Data Lama)</option>
                         )}

                         {dedupeProdiList(metaOptions.prodi_list).map((item, idx) => (
                            <option key={idx} value={item}>{item}</option>
                         ))}
                      </select>
                     </div>
                  </div>
                  <div className="form-row">
                      <div className="form-group"><label>Tanggal Publikasi</label><input type="date" className="input-text" value={formData.tanggal_publikasi} onChange={e => setFormData({...formData, tanggal_publikasi: e.target.value})}/></div>
                      <div className="form-group"><label>Status Verifikasi</label><select className="input-select" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}><option value="pending">Menunggu</option><option value="approved">Diterima</option><option value="rejected">Ditolak</option></select></div>
                  </div>
               </div>
               
               <div className="edit-section">
                  <h4>Detail Publikasi & Kontak</h4>
                  <div className="form-row">
                      <div className="form-group">
                          <label>Nama Konferensi / Jurnal</label>
                          <input maxLength={300} type="text" className="input-text" placeholder="Misal: Prosiding Seminar Nasional..." value={formData.nama_konferensi} onChange={e => setFormData({...formData, nama_konferensi: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>Penerbit / Penyelenggara</label>
                          <input maxLength={300} type="text" className="input-text" placeholder="Misal: Poltek Nuklir" value={formData.penerbit} onChange={e => setFormData({...formData, penerbit: e.target.value})} />
                      </div>
                  </div>
                  <div className="form-row">
                      <div className="form-group">
                          <label>Email Kontak</label>
                          <input maxLength={254} type="email" className="input-text" value={formData.email_kontak} onChange={e => setFormData({...formData, email_kontak: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>No. WhatsApp</label>
                          <input maxLength={300} type="text" className="input-text" value={formData.no_wa} onChange={e => setFormData({...formData, no_wa: e.target.value})} />
                      </div>
                  </div>
               </div>

               <div className="edit-section">
                  <div className="sec-head"><h4>Tim Penulis (Mahasiswa)</h4> <button onClick={addPenulis} className="btn-mini-add"><Plus size={14}/> Tambah</button></div>
                  {penulisList.map((p, i) => (
                      <div key={i} className="dynamic-row">
                          <input maxLength={300} className="input-text grow" value={p.nama} onChange={e => handlePenulisChange(i, 'nama', e.target.value)} placeholder="Nama"/>
                          <input maxLength={300} className="input-text w-sm" value={p.nim} onChange={e => handlePenulisChange(i, 'nim', e.target.value)} placeholder="NIM"/>
                          <input maxLength={300} className="input-text w-md" value={p.peran} onChange={e => handlePenulisChange(i, 'peran', e.target.value)} placeholder="Peran"/>
                          <button aria-label="Hapus" onClick={() => removePenulis(i)} className="btn-mini-del"><X size={16}/></button>
                      </div>
                  ))}
               </div>

               <div className="edit-section">
                  <div className="sec-head"><h4>Kontributor / Pembimbing</h4> <button onClick={addKontributor} className="btn-mini-add"><Plus size={14}/> Tambah</button></div>
                  {kontributorList.map((p, i) => (
                      <div key={i} className="dynamic-row">
                          <input maxLength={300} className="input-text grow" value={p.nama} onChange={e => handleKontributorChange(i, 'nama', e.target.value)} placeholder="Nama Dosen"/>
                          <select className="input-select w-md" value={p.peran} onChange={e => handleKontributorChange(i, 'peran', e.target.value)}>
                              <option>Pembimbing 1</option><option>Pembimbing 2</option>
                          </select>
                          <button aria-label="Hapus" onClick={() => removeKontributor(i)} className="btn-mini-del"><X size={16}/></button>
                      </div>
                  ))}
               </div>

               <div className="edit-section">
                  <h4>Isi Naskah</h4>
                  <div className="form-group"><label>Abstrak</label><textarea className="input-text area-lg" value={formData.abstrak} onChange={e => setFormData({...formData, abstrak: e.target.value})} /></div>
                  <div className="form-group"><label>Kata Kunci</label><input maxLength={300} type="text" className="input-text" value={formData.kata_kunci_str} onChange={e => setFormData({...formData, kata_kunci_str: e.target.value})} /></div>
                  <div className="form-group"><label>Referensi / Pustaka</label><textarea className="input-text area-sm" value={formData.referensi} onChange={e => setFormData({...formData, referensi: e.target.value})} placeholder="Daftar pustaka..." /></div>
               </div>
               
               <div className="modal-footer-edit">
                  <button onClick={handleSave} className="btn-act save full"><Save size={18}/> Simpan Perubahan</button>
               </div>
            </div>
          ) : (
            // MODE VIEW
            <>
              <h2 className="modal-title">{docData.judul}</h2>
              {docData.judul_en && <p style={{marginTop: '-15px', color: '#64748b', fontStyle: 'italic'}}>{docData.judul_en}</p>}
              
              <div className="view-grid">
                 <div className="view-box full">
                    <label><Users size={14}/> Penulis & Tim</label>
                    <div className="list-stack">
                        {docData.penulis?.map((p, i) => (
                           <div key={i}>
                             {p.nama} <span className="sub-txt">({p.nim}) — <span style={{color:'#3b82f6'}}>{p.peran}</span></span>
                           </div>
                        ))}
                        {docData.kontributor?.map((k, i) => (
                           <div key={`dosen-${i}`} style={{marginTop:'4px', borderTop:'1px dashed #e2e8f0', paddingTop:'4px'}}>
                              {k.nama} <span className="sub-txt">({k.peran})</span>
                           </div>
                        ))}
                    </div>
                 </div>

                 <div className="view-box"><label>Bidang Keilmuan</label><p>{docData.bidang}</p></div>
                 <div className="view-box"><label>Jenis Karya</label><p>{docData.jenis_karya}</p></div>
                 <div className="view-box"><label>Visibilitas Akses</label><p>{docData.visibilitas || 'Open Access'}</p></div>
                 <div className="view-box"><label>Bahasa</label><p>{docData.bahasa}</p></div>
                 
                 <div className="view-box full" style={{background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius:'6px', padding:'10px'}}>
                    <label style={{color:'#1e40af'}}><Phone size={14}/> Informasi Kontak Uploader</label>
                    <div style={{display:'flex', gap:'20px', flexWrap:'wrap'}}>
                        <div>
                           <span className="sub-txt">Email:</span> <br/>
                           <strong style={{color:'#1e293b'}}>{docData.email_kontak || '-'}</strong>
                        </div>
                        <div>
                           <span className="sub-txt">WhatsApp:</span> <br/>
                           <strong style={{color:'#1e293b'}}>{docData.no_wa || '-'}</strong>
                        </div>
                    </div>
                 </div>

                 {(docData.doi || docData.dataset_link || docData.pendanaan) && (
                     <div className="view-box full">
                        <label><Globe size={14}/> Meta Tambahan (Eksternal)</label>
                        {docData.doi && <div><span className="sub-txt">Link Asli / DOI:</span> <a href={safeHref(docData.doi)} target="_blank" rel="noreferrer">{docData.doi}</a></div>}
                        {docData.dataset_link && <div><span className="sub-txt">Dataset / Source Code:</span> <a href={safeHref(docData.dataset_link)} target="_blank" rel="noreferrer">Buka Link</a></div>}
                        {docData.pendanaan && <div><span className="sub-txt">Pendanaan:</span> {docData.pendanaan}</div>}
                     </div>
                 )}
              </div>

              <div className="view-section">
                 <label>Abstrak</label>
                 <div className="abstract-view">{docData.abstrak}</div>
                 {docData.abstrak_en && (
                    <div className="abstract-view" style={{marginTop: '10px', fontStyle: 'italic'}}>{docData.abstrak_en}</div>
                 )}
                 {docData.kata_kunci && docData.kata_kunci.length > 0 && (
                     <div style={{marginTop:'10px', fontSize:'0.85rem', color:'#64748b'}}>
                         <strong>Kata Kunci:</strong> {docData.kata_kunci.join(", ")}
                     </div>
                 )}
              </div>

              {docData.referensi && (
                  <div className="view-section">
                     <label>Referensi / Daftar Pustaka</label>
                     <div className="abstract-view" style={{fontSize:'0.85rem', whiteSpace: 'pre-line'}}>
                         {docData.referensi}
                     </div>
                  </div>
              )}

              <div className="view-section">
                 <label>File & Lampiran</label>
                 <div className="file-actions-row" style={{flexWrap: 'wrap'}}>
                     {/* NASKAH UTAMA */}
                     {docData.file_view_url && (
                         <button onClick={() => onPreview({url: docData.file_view_url, title: "Pratinjau Naskah Utama"})} className="btn-file-view primary">
                             <Eye size={18}/> Cek Naskah (PDF)
                         </button>
                     )}
                     
                     {/* BUKTI PLAGIASI */}
                     {docData.plagiasi_url ? (
                         <button onClick={() => onPreview({url: docData.plagiasi_url, title: "Pratinjau Bukti Plagiasi"})} className="btn-file-view" style={{background:'#fffbeb', color:'#d97706', border:'1px solid #fcd34d'}}>
                             <ShieldCheck size={18}/> Cek Plagiasi
                         </button>
                     ) : (
                         <span style={{fontSize: '0.8rem', color: '#ef4444', display: 'flex', alignItems: 'center'}}>*Tidak ada plagiasi</span>
                     )}

                     {/* COVER GAMBAR */}
                     {docData.cover_url && (
                         <button onClick={() => onPreview({url: docData.cover_url, title: "Pratinjau Cover Publikasi"})} className="btn-file-view secondary">
                             <ImageIcon size={18}/> Lihat Cover
                         </button>
                     )}
                 </div>
              </div>
            </>
          )}
        </div>

        {/* FOOTER ACTIONS (VIEW MODE) */}
        {!isEditing && (
            <div className="modal-footer">
               {docData.status === 'pending' && (
                  <>
                     <button 
                         onClick={() => onQuickStatus(docData.id, 'rejected', docData)} 
                         className="btn-act reject"
                      >
                         <XCircle size={18}/> Tolak
                      </button>
                     <button onClick={() => onQuickStatus(docData.id, 'approved', docData)} className="btn-act approve"><CheckCircle2 size={18}/> Setujui</button>
                  </>
               )}
               {docData.status === 'approved' && (
                   <>
                      {/* Tombol Kirim Bukti Baru (FIXED) */}
                      <button onClick={() => onSendProof(docData)} className="btn-act" style={{background:'#0f172a', color:'white'}}>
                         <Send size={18}/> Kirim Bukti (PDF)
                      </button>

                      {/* PERBAIKAN (audit menyeluruh 2026-07-30): sertakan docData spt tombol Setujui/Tolak agar konsisten (sebelumnya hilang) */}
                      <button onClick={() => onQuickStatus(docData.id, 'pending', docData)} className="btn-act warning"><RotateCcw size={18}/> Tarik (Unpublish)</button>
                   </>
               )}
               {docData.status === 'rejected' && (
                  <button onClick={() => onQuickStatus(docData.id, 'pending', docData)} className="btn-act neutral"><RotateCcw size={18}/> Pulihkan</button>
               )}
               <button onClick={handleDelete} className="btn-act delete"><Trash2 size={18}/> Hapus</button>
            </div>
        )}
      </div>
    </div>
  );
};

// Label status berbahasa Indonesia (nilai di basis data tetap pending/approved/rejected).
const STATUS_LABEL = { pending: 'Menunggu', approved: 'Diterima', rejected: 'Ditolak' };

// --- KOMPONEN UTAMA ---
const AdminPublikasi = () => {
  const navigate = useNavigate();
  const { profil } = useAdmin();
  const isMaster = profil?.role_global === 'master';

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");
  
  // State untuk Modal & Aksi
  const [selectedDoc, setSelectedDoc] = useState(null); // Untuk Edit/Detail
  const [previewData, setPreviewData] = useState({ url: null, title: "" }); // Untuk Popup Universal
  const [printingDoc, setPrintingDoc] = useState(null); // Untuk Cetak Bukti
  const [metaOptions, setMetaOptions] = useState({ 
     prodi_list: [], 
     jenis_karya_list: [] 
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [sendingDoc, setSendingDoc] = useState(null); // Data dokumen yang mau dikirim
  const [isSendingProcess, setIsSendingProcess] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, searchTerm]);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "repository_settings", "metadata_options"), (docSnap) => {
      if (docSnap.exists()) {
        setMetaOptions(docSnap.data());
      }
    }, (error) => { reportSnapshotError(error, 'pages/admin/AdminPublikasi'); });
    return () => unsub();
  }, []);

  // 1. Fetch Data
  useEffect(() => {
    const q = query(collection(db, "repository"), orderBy("created_at", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDocs(data);
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/admin/AdminPublikasi'); setLoading(false); });
    return () => unsub();
  }, []);

  // 1b. Penyembuhan cermin publik (sekali per kunjungan panel, hanya Master): lihat reconcilePublicMirror.
  // Membaca data sendiri, tidak bergantung pada daftar tampilan di atas.
  const mirrorChecked = useRef(false);
  const [mirrorNote, setMirrorNote] = useState('');
  useEffect(() => {
    if (!isMaster || mirrorChecked.current) return;
    mirrorChecked.current = true;
    reconcilePublicMirror()
      .then(({ added, removed, skipped }) => {
        if (skipped) setMirrorNote('Sinkronisasi dilewati: daftar karya terbaca kosong, tidak ada salinan publik yang dihapus. Muat ulang halaman ini.');
        if (!added && !removed) return;
        const note = `Halaman publik disinkronkan: ${added} karya diperbarui${removed ? `, ${removed} salinan usang dihapus` : ''}.`;
        setMirrorNote(note);
        toast.success(note);
      })
      .catch((err) => {
        console.error('Sinkronisasi cermin publik gagal:', err);
        setMirrorNote('Sinkronisasi ke halaman publik gagal (tidak ada yang dihapus). Muat ulang halaman ini untuk mencoba lagi.');
      });
  }, [isMaster]);

  // 2. Stats & Filter
  const stats = useMemo(() => ({
    total: docs.length,
    pending: docs.filter(d => d.status === 'pending').length,
    approved: docs.filter(d => d.status === 'approved').length,
    rejected: docs.filter(d => d.status === 'rejected').length
  }), [docs]);

  const duplicateIds = useMemo(() => {
    const ids = new Set(); // Set untuk menyimpan ID dokumen yang duplikat
    const threshold = 0.85; // 85% kemiripan dianggap duplikat

    // Loop nested (O(N^2)) - Hati-hati jika data > 2000, tapi untuk ratusan masih kilat
    for (let i = 0; i < docs.length; i++) {
        for (let j = i + 1; j < docs.length; j++) {
            const docA = docs[i];
            const docB = docs[j];

            // Jangan bandingkan jika salah satu sudah ditandai (opsional, tapi biar akurat kita cek semua)
            
            // Cek Kemiripan Judul
            // Judul kosong/hilang tidak boleh membuat halaman galat (.length pada undefined) maupun dianggap kembar.
            const judulA = (docA.judul || "").trim();
            const judulB = (docB.judul || "").trim();
            if (!judulA || !judulB) continue;
            const similarity = getSimilarity(judulA, judulB);
            
            if (similarity >= threshold) {
                ids.add(docA.id);
                ids.add(docB.id);
            }
        }
    }
    return Array.from(ids);
  }, [docs]);

  const filteredDocs = docs.filter(doc => {
    // A. Filter Status
    let matchesStatus = true;
    if (filterStatus === 'duplicates') {
        matchesStatus = duplicateIds.includes(doc.id);
    } else {
        matchesStatus = filterStatus === 'all' ? true : doc.status === filterStatus;
    }
    
    // B. Filter Pencarian (Advanced)
    if (!searchTerm) return matchesStatus; 

    const lowerTerm = searchTerm.toLowerCase();

    // 1. Cek Field Teks Utama
    const matchTextUtama = 
        (doc.judul || "").toLowerCase().includes(lowerTerm) ||
        (doc.submission_id || "").toLowerCase().includes(lowerTerm) ||
        (doc.abstrak || "").toLowerCase().includes(lowerTerm) ||
        (doc.prodi || "").toLowerCase().includes(lowerTerm) ||
        (doc.bidang || "").toLowerCase().includes(lowerTerm) ||
        (doc.jenis_karya || "").toLowerCase().includes(lowerTerm);

    // 2. Cek Daftar Penulis
    const matchPenulis = doc.penulis?.some(p => 
        (p.nama || "").toLowerCase().includes(lowerTerm) || 
        (p.nim || "").toLowerCase().includes(lowerTerm)
    );

    // 3. Cek Daftar Kata Kunci
    const matchKeyword = doc.kata_kunci?.some(tag => 
        tag.toLowerCase().includes(lowerTerm)
    );

    // 4. Cek Dosen Pembimbing
    const matchDosen = doc.kontributor?.some(k => 
        (k.nama || "").toLowerCase().includes(lowerTerm)
    );

    return matchesStatus && (matchTextUtama || matchPenulis || matchKeyword || matchDosen);
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredDocs.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredDocs.length / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    document.querySelector('.content-list')?.scrollTo(0, 0); 
  };

  // Dialog alasan penolakan (pengganti window.prompt, yang tidak sesuai kebijakan CSP/UI aplikasi).
  // askReason(awal) -> Promise<string | null>: teks alasan (tidak kosong) atau null bila dibatalkan.
  const [reasonAsk, setReasonAsk] = useState(null); // { text, error, resolve }
  const askReason = (initialText) => new Promise((resolve) => {
    setReasonAsk({ text: initialText || "", error: "", resolve });
  });
  const closeReasonAsk = (value) => {
    if (reasonAsk) reasonAsk.resolve(value);
    setReasonAsk(null);
  };
  const confirmReasonAsk = () => {
    const text = (reasonAsk?.text || "").trim();
    if (!text) { setReasonAsk((prev) => ({ ...prev, error: "Alasan penolakan tidak boleh kosong." })); return; }
    closeReasonAsk(text);
  };

  // 3. Actions Global
  const handleQuickStatus = async (id, newStatus, docData) => {
    let confirmMsg = `Ubah status menjadi "${newStatus}"?`;
    let rejectionReason = "";

    // JIKA ADMIN MENOLAK, MINTA ALASAN REVISI
    if (newStatus === 'rejected') {
        const reason = await askReason("");
        if (reason === null) return; // Admin membatalkan dialog
        rejectionReason = reason;
    } else {
        if (!await confirmAsync(confirmMsg)) return;
    }

    const loadingToast = toast.loading('Memproses status...');

    try {
      const updateData = { status: newStatus };
      if (newStatus === 'rejected') updateData.rejection_reason = rejectionReason;
      // Jika disetujui, bersihkan alasan revisi dan set tanggal approve
      if (newStatus === 'approved') {
          updateData.rejection_reason = "";
          updateData.updated_at = new Date(); 
          updateData.approved_at = new Date(); // tanggal pengesahan asli (dipakai di LoA); updated_at berubah tiap edit
      }

      await updateDoc(doc(db, "repository", id), updateData);
      // PERBAIKAN KEAMANAN KRITIS (2026-07-30): sinkronkan mirror publik non-PII setelah status berubah.
      await syncPublicMirror(id, { ...docData, ...updateData });
      await logActivity(`Mengubah status publikasi "${docData?.judul || id}" menjadi ${newStatus}${newStatus === 'rejected' ? ` (Alasan: ${rejectionReason})` : ''}`);

      if (newStatus === 'approved' || newStatus === 'rejected') {
          sendStatusChangeEmail(newStatus, docData, rejectionReason, loadingToast);
      } else {
            toast.success(`Status berhasil diubah ke ${newStatus}`, { id: loadingToast });
      }
      setSelectedDoc(null);
    } catch (err) {
      toast.error(`Gagal: ${err.message}`, { id: loadingToast });
    }
  };

   // --- FUNGSI KIRIM BUKTI PDF KE EMAIL ---
   const openSendModal = (docData) => {
      setSendingDoc(docData);
   };

   const executeSend = async () => {
    if (!sendingDoc) return;
    if (!sendingDoc.email_kontak) {
       toast.error("Karya ini tidak memiliki email kontak, bukti tidak dapat dikirim. Isi email lewat tombol Edit terlebih dulu.");
       return;
    }

    setIsSendingProcess(true);
    const loadingToast = toast.loading('Sedang generate PDF & kirim email...');

    try {
    // Dibangun di dalam try: created_at yang bukan Timestamp Firestore (mis. data lama) dulu melempar galat di luar try,
    // sehingga tombol kirim terkunci "memproses" selamanya.
    const createdAtDate = typeof sendingDoc.created_at?.toDate === 'function'
       ? sendingDoc.created_at.toDate()
       : (sendingDoc.created_at ? new Date(sendingDoc.created_at) : null);
    const payload = {
       secret_key: PUBLIKASI_GAS_API_KEY,
       submission_id: sendingDoc.submission_id,
       judul: sendingDoc.judul,
       jenis_karya: sendingDoc.jenis_karya,
       prodi: sendingDoc.prodi,
       penulis_nama: sendingDoc.penulis?.[0]?.nama || '-',
       penulis_nim: sendingDoc.penulis?.[0]?.nim || '-',
       tanggal_publikasi: createdAtDate && !isNaN(createdAtDate.getTime()) ? createdAtDate.toLocaleDateString('id-ID') : '-',
       email_tujuan: sendingDoc.email_kontak,
       link_publikasi: `${window.location.origin}/publikasi/${encodeURIComponent(sendingDoc.submission_id)}`
    };

       const res = await fetch(PUBLIKASI_GAS_URL, {
          method: "POST",
          body: JSON.stringify(payload)
       });

       // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya respons GAS tidak pernah
       // dibaca/divalidasi, jadi kalau script-nya gagal di dalam (tapi tetap balas HTTP 200
       // dengan payload error), admin tetap dikira sukses. Samakan dengan validasi di
       // uploadToGAS milik PublikasiSubmit.jsx.
       const data = await res.json();
       if (data.status !== 'success') throw new Error(data.message || 'Gagal generate/kirim PDF');

       toast.success("Email berhasil dikirim!", { id: loadingToast });
       setSendingDoc(null); // Tutup modal otomatis

    } catch (error) {
       console.error(error);
       toast.error("Gagal kirim: " + error.message, { id: loadingToast });
    } finally {
       setIsSendingProcess(false);
    }
  };

  // 4. Handle Print Bukti
  const handlePrintBukti = (docData) => {
    setPrintingDoc(docData);
    setTimeout(() => {
        window.print();
    }, 800);
  };

  if (!isMaster) return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
        <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
        <p style={{color:'#64748b'}}>Hanya Master yang dapat mengelola verifikasi publikasi karya ilmiah.</p>
        <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
    </div>
  );

  return (
    <div className="page-container">
      {/* 1. LAYAR UTAMA */}
      <div className="screen-content">
          <div className="page-header">
            <div>
               <h1>Verifikasi Publikasi</h1>
               <p>Kelola, edit, verifikasi, dan cetak bukti publikasi mahasiswa.</p>
            </div>
            <div className="header-stats">
               <div className="stat-item pending"><Clock size={16}/> <span>Menunggu: <strong>{stats.pending}</strong></span></div>
               <div className="stat-item approved"><CheckCircle2 size={16}/> <span>Diterbitkan: <strong>{stats.approved}</strong></span></div>
            </div>
          </div>

          {mirrorNote && (
             <div role="status" style={{ margin: '0 0 16px', padding: '12px 16px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontWeight: 600, fontSize: '0.9rem' }}>
                {mirrorNote}
             </div>
          )}

          {duplicateIds.length > 0 && filterStatus !== 'duplicates' && (
             <div className="alert-duplicate" onClick={() => setFilterStatus('duplicates')}>
                <div className="alert-content">
                   <AlertTriangle size={20} className="blink"/>
                   <div>
                      <strong>Terdeteksi {duplicateIds.length} Dokumen Berpotensi Duplikat!</strong>
                      <p>Ada beberapa judul karya yang sangat mirip atau sama persis. Klik di sini untuk meninjau.</p>
                   </div>
                </div>
                <button className="btn-check-dup">Tinjau Data</button>
             </div>
          )}
          
          {/* Jika sedang mode duplikat, beri tombol kembali */}
          {filterStatus === 'duplicates' && (
             <div className="alert-duplicate info-mode">
                <div className="alert-content">
                   <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                      <span className="badge-dup-count">{duplicateIds.length} Item</span>
                      <p style={{margin:0}}>Menampilkan data yang memiliki kemiripan judul.</p>
                   </div>
                </div>
                <button className="btn-check-dup outline" onClick={() => setFilterStatus('all')}>
                   <X size={16}/> Tutup Mode Review
                </button>
             </div>
          )}

          <div className="filter-bar">
             <div className="tabs">
                {['pending', 'approved', 'rejected', 'all'].map(status => (
                   <button key={status} onClick={() => setFilterStatus(status)} className={`tab-btn ${filterStatus === status ? 'active' : ''}`}>
                      {status === 'pending' ? 'Menunggu' : status === 'approved' ? 'Diterima' : status === 'rejected' ? 'Ditolak' : 'Semua'}
                   </button>
                ))}
             </div>
             <div className="search-wrap">
                <Search size={18}/>
                <input maxLength={300} 
                  type="text" 
                  placeholder="Cari Judul / Penulis..." 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && <button aria-label="Tutup" onClick={() => setSearchTerm("")} className="btn-clear-search"><X size={14}/></button>}
             </div>
          </div>

          <div className="content-list">
            {loading ? (
               <SkeletonList /> 
            ) : filteredDocs.length === 0 ? (
               <div className="state-msg empty">
                     <BookOpen size={48} className="icon-empty"/>
                     <h3>Tidak ada dokumen{searchTerm ? " yang cocok dengan pencarian" : ""}</h3>
               </div> 
            ) : (
               <>
                     <div className="cards-wrapper">
                        {currentItems.map((doc) => (
                           <div key={doc.id} className="admin-list-item" onClick={() => setSelectedDoc(doc)}>
                                 <div className={`status-indicator ${doc.status}`}></div>
                                 <div className="list-content">
                                    <div className="list-header">
                                       <div style={{display:'flex', flexDirection:'column', gap:'2px'}}>
                                             <span className="list-title">{doc.judul}</span>
                                             <span className="badge-id">ID: {doc.submission_id}</span>
                                       </div>
                                       <span className={`status-pill-sm ${doc.status}`}>{STATUS_LABEL[doc.status] || doc.status}</span>
                                    </div>
                                    <div className="list-meta">
                                       <span className="author">{doc.penulis?.[0]?.nama || "Tanpa nama"}</span> &bull;
                                       <span className="type">{doc.jenis_karya}</span> &bull; 
                                       <span className="date">{formatTanggalSafe(doc.created_at)}</span>
                                    </div>
                                    <div className="list-snippet">
                                       {doc.abstrak ? doc.abstrak.substring(0, 140) + (doc.abstrak.length > 140 ? "..." : "") : "Tidak ada abstrak."}
                                    </div>
                                 </div>
                                 <div className="list-actions">
                                    {/* Jika status approved, munculkan tombol kirim bukti */}
                                    {doc.status === 'approved' && (
                                       <button 
                                       onClick={(e) => { e.stopPropagation(); openSendModal(doc); }}
                                       className="btn-mini" 
                                       style={{marginRight:'8px', color:'#16a34a', borderColor:'#16a34a'}}
                                       title="Kirim Bukti PDF ke Email" aria-label="Kirim bukti PDF ke email penulis"
                                       >
                                       <Send size={14}/> Bukti
                                       </button>
                                    )}
                                    <button className="btn-mini" aria-label={`Kelola karya ${doc.judul || doc.submission_id || ''}`}>Kelola</button>
                                 </div>
                           </div>
                        ))}
                     </div>

                     {/* AREA PAGINATION */}
                     {filteredDocs.length > itemsPerPage && (
                        <div className="pagination-container">
                           <div className="pagination-info">
                                 Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong> 
                                 <span className="text-muted">(Total {filteredDocs.length} data)</span>
                           </div>
                           
                           <div className="pagination-buttons">
                                 <button 
                                    onClick={() => handlePageChange(1)} 
                                    disabled={currentPage === 1}
                                    className="btn-page icon"
                                    title="Awal" aria-label="Halaman pertama"
                                 >
                                    <ChevronsLeft size={18}/>
                                 </button>
                                 <button 
                                    onClick={() => handlePageChange(currentPage - 1)} 
                                    disabled={currentPage === 1}
                                    className="btn-page icon"
                                    title="Sebelumnya" aria-label="Halaman sebelumnya"
                                 >
                                    <ChevronLeft size={18}/>
                                 </button>

                                 {/* Tombol Angka */}
                                 {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum = i + 1;
                                    if (totalPages > 5 && currentPage > 3) {
                                       pageNum = currentPage - 3 + i;
                                       if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                                    }
                                    
                                    if (pageNum < 1) pageNum = 1;

                                    return (
                                       <button 
                                             key={i} 
                                             onClick={() => handlePageChange(pageNum)}
                                             className={`btn-page ${currentPage === pageNum ? 'active' : ''}`}
                                       >
                                             {pageNum}
                                       </button>
                                    );
                                 })}

                                 <button 
                                    onClick={() => handlePageChange(currentPage + 1)} 
                                    disabled={currentPage === totalPages}
                                    className="btn-page icon"
                                    title="Selanjutnya" aria-label="Halaman berikutnya"
                                 >
                                    <ChevronRight size={18}/>
                                 </button>
                                 <button 
                                    onClick={() => handlePageChange(totalPages)} 
                                    disabled={currentPage === totalPages}
                                    className="btn-page icon"
                                    title="Akhir" aria-label="Halaman terakhir"
                                 >
                                    <ChevronsRight size={18}/>
                                 </button>
                           </div>
                        </div>
                     )}
               </>
            )}
          </div>
      </div>

      {/* 2. MODAL & POPUP */}
      {selectedDoc && (
         <DetailModal 
            docData={selectedDoc} 
            metaOptions={metaOptions} 
            onClose={() => setSelectedDoc(null)} 
            onSendProof={openSendModal}
            onQuickStatus={handleQuickStatus}
            onPrint={handlePrintBukti}
            onPreview={setPreviewData}
            onAskReason={askReason}
         />
      )}

      {/* Dialog alasan penolakan (pengganti window.prompt) */}
      <ConfirmDialog
         open={!!reasonAsk}
         title="Alasan Penolakan"
         danger
         confirmLabel="Tolak Karya"
         cancelLabel="Batal"
         onCancel={() => closeReasonAsk(null)}
         onConfirm={confirmReasonAsk}
         message={
            <span style={{ display: 'block', textAlign: 'left' }}>
               <span style={{ display: 'block', marginBottom: 8, fontSize: '0.9rem', fontWeight: 600 }}>
                  Tuliskan catatan revisi untuk penulis (wajib). Catatan ini ikut dikirim lewat email.
               </span>
               <textarea
                  rows={4}
                  maxLength={1000}
                  autoFocus
                  value={reasonAsk?.text || ""}
                  onChange={(e) => setReasonAsk((prev) => ({ ...prev, text: e.target.value, error: "" }))}
                  placeholder="Contoh: Format abstrak belum sesuai pedoman dan bukti plagiasi belum dilampirkan."
                  aria-label="Alasan penolakan"
                  style={{ width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 8, border: `1px solid ${reasonAsk?.error ? '#ef4444' : '#cbd5e1'}`, fontFamily: 'inherit', fontSize: '0.9rem' }}
               />
               {reasonAsk?.error && <span role="alert" style={{ display: 'block', marginTop: 6, color: '#dc2626', fontSize: '0.8rem', fontWeight: 600 }}>{reasonAsk.error}</span>}
            </span>
         }
      />
      {previewData.url && (
          <UniversalPreviewModal 
              url={previewData.url} 
              title={previewData.title} 
              onClose={() => setPreviewData({ url: null, title: "" })} 
          />
      )}
      
      {/* 3. SEND MODAL (Sekarang ada di sini dan visible) */}
      {sendingDoc && (
        <SendModal 
           docData={sendingDoc} 
           onClose={() => setSendingDoc(null)} 
           onConfirm={executeSend}
           isLoading={isSendingProcess}
        />
      )}


      {/* 3. AREA CETAK BUKTI */}
      <div className="printable-area">
        {printingDoc && (
           <>
              <div className="print-header">
                <img loading="lazy" decoding="async" src={logo} alt="Logo" className="print-logo" />
                <div className="print-header-text">
                  <h2>BADAN EKSEKUTIF MAHASISWA</h2>
                  <h3>POLITEKNIK TEKNOLOGI NUKLIR INDONESIA</h3>
                  <p>Sistem Repositori Ilmiah Digital (Open Access)<br/>Jl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281</p>
                </div>
              </div>
              <div className="print-divider-thick"></div>

              <div className="print-doc-title">
                <h1>TANDA TERIMA PENYERAHAN DOKUMEN</h1>
                <p>Submission Receipt (Cetak Ulang)</p>
              </div>

              <div className="print-body">
                <p>Menerangkan bahwa karya tulis ilmiah dengan rincian berikut telah diterima oleh sistem database:</p>
                
                <table className="print-table">
                  <tbody>
                    <tr><td className="td-label">ID Submission</td><td className="td-val bold">{printingDoc.submission_id || printingDoc.id}</td></tr>
                    <tr><td className="td-label">Judul Karya</td><td className="td-val">{printingDoc.judul}</td></tr>
                    <tr><td className="td-label">Jenis Karya</td><td className="td-val">{printingDoc.jenis_karya}</td></tr>
                    <tr><td className="td-label">Penulis Utama</td><td className="td-val">{printingDoc.penulis && printingDoc.penulis[0] ? `${printingDoc.penulis[0].nama} (${printingDoc.penulis[0].nim})` : '-'}</td></tr>
                    <tr><td className="td-label">Bidang / Kategori</td><td className="td-val">{printingDoc.bidang}</td></tr>
                    <tr><td className="td-label">Tanggal Submit</td><td className="td-val">{formatTanggalSafe(printingDoc.created_at, 'long')}</td></tr>
                    <tr><td className="td-label">Status Terkini</td><td className="td-val" style={{textTransform: 'uppercase', fontWeight:'bold'}}>{printingDoc.status}</td></tr>
                  </tbody>
                </table>

                <div className="print-footer-grid">
                  <div className="qr-section">
                    <QRCodeSVG value={window.location.origin + "/publikasi/" + encodeURIComponent(printingDoc.submission_id || printingDoc.id)} size={110} level="M" className="qr-img" />
                    <span>Scan untuk Validasi</span>
                  </div>
                  <div className="signature-section">
                    <p>Sleman, {formatTanggalSafe(printingDoc.status === 'approved' ? (printingDoc.approved_at || printingDoc.updated_at) : printingDoc.created_at, 'long-date')}</p>
                    <div className="digital-stamp"><span>TERVERIFIKASI SISTEM</span><small>REPOSITORY BEM</small></div>
                    <p className="signer-name">Admin Repository</p>
                  </div>
                </div>
              </div>
              <div className="print-bottom-footer"><p>Dokumen ini diterbitkan secara elektronik oleh sistem Repository BEM KM Poltek Nuklir dan sah tanpa tanda tangan basah. Keaslian dapat diperiksa dengan memindai kode QR.</p></div>
           </>
        )}
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default AdminPublikasi;