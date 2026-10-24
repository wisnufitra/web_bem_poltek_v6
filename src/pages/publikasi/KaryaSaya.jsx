import React, { useState, useEffect, useMemo } from 'react';
import { db } from "../../firebase/firebaseConfig"; 
import { collection, query, where, onSnapshot, writeBatch, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { Link } from "react-router-dom";
import { useAdmin } from '../../layouts/AdminLayout'; 
import {
  BookOpen,
  Eye,
  Download,
  FileText,
  CheckCircle2,
  Clock,
  Printer,
  Award,
  AlertCircle,
  Plus,
  ChevronRight,
  Loader2,
  Sparkles,
  FileSignature,
  Search,
  Trash2,
  Shield,
  TrendingUp,
  Edit3,
  Save,
  X,
  RotateCcw,
} from 'lucide-react';
import logo from "../../assets/logo-bempoltek.png";

// --- HELPER: DISMISS PERMANEN MODAL AUTO-CLAIM ---
// Menyimpan ID dokumen yang sudah pernah ditawarkan ke user tapi diabaikan,
// agar modal tidak muncul berulang setiap kali halaman dibuka/snapshot refresh.
const CLAIM_DISMISS_KEY = "publikasi_claim_dismissed_ids";
const getDismissedClaimIds = () => {
  try {
    const raw = localStorage.getItem(CLAIM_DISMISS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};
const addDismissedClaimIds = (ids) => {
  try {
    const existing = getDismissedClaimIds();
    const merged = [...new Set([...existing, ...ids])];
    localStorage.setItem(CLAIM_DISMISS_KEY, JSON.stringify(merged));
  } catch {
    // localStorage tidak tersedia (mis. private mode) — abaikan, bukan fatal
  }
};

const KaryaSaya = () => {
  const { profil } = useAdmin();

  const [myDocs, setMyDocs] = useState([]);
  const [claimableDocs, setClaimableDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);

  const [activeTab, setActiveTab] = useState('all'); 
  const [searchTerm, setSearchTerm] = useState('');

  // State Cetak Bukti/Sertifikat
  const [printData, setPrintData] = useState(null);
  const [printType, setPrintType] = useState('receipt'); 

  // State Edit Modal
  const [editModalData, setEditModalData] = useState(null);
  const [editForm, setEditForm] = useState({ 
      judul: "", abstrak: "", kata_kunci_str: "", doi: "", dataset_link: "",
      penulis: [], kontributor: [] 
  });

  const [confirmModal, setConfirmModal] = useState({ 
    show: false, 
    type: 'delete', // 'delete' | 'retract'
    docId: null,
    title: "" 
  });

  const [showClaimModal, setShowClaimModal] = useState(false);

  const [savingEdit, setSavingEdit] = useState(false);

  const formatTanggalSafe = (dateData, formatType = 'short') => {
    // Jika data kosong atau masih null (bisa terjadi saat delay update serverTimestamp)
    if (!dateData) return '-';

    let dateObj;
    
    try {
      // 1. Cek apakah ini objek Timestamp Firebase murni (punya fungsi toDate)
      if (typeof dateData.toDate === 'function') {
        dateObj = dateData.toDate();
      } 
      // 2. Cek apakah Timestamp berubah jadi objek JSON/Plain { seconds: ... }
      else if (dateData && typeof dateData.seconds === 'number') {
        dateObj = new Date(dateData.seconds * 1000); // Firebase pakai detik, JS pakai milidetik
      } 
      // 3. Jika formatnya tipe Date biasa, string ISO ("2026-02..."), atau milidetik
      else {
        dateObj = new Date(dateData);
      }

      // Cek ulang apakah objek Date yang terbentuk valid
      if (isNaN(dateObj.getTime())) return '-';

      // Format Panjang untuk Cetak Resi
      if (formatType === 'long') {
        return dateObj.toLocaleDateString('id-ID', { 
          weekday: 'long', year: 'numeric', month: 'long', 
          day: 'numeric', hour: '2-digit', minute: '2-digit' 
        });
      }
      
      // Format Pendek untuk List UI & LoA
      return dateObj.toLocaleDateString('id-ID', { 
        day: 'numeric', month: 'short', year: 'numeric' 
      });

    } catch (error) {
      // Menghindari error layar putih (crash) jika format hancur
      console.error("Error format tanggal:", error);
      return '-';
    }
  };

  // --- FETCH DATA & AUTO CLAIM ---
  useEffect(() => {
    if (!profil?.uid) return;
    const qMine = query(collection(db, "repository"), where("uploader_uid", "==", profil.uid));
    const unsubMine = onSnapshot(qMine, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Logika sorting yang lebih aman (mendukung Timestamp maupun Date biasa)
      docs.sort((a, b) => {
        const timeA = a.created_at?.toMillis ? a.created_at.toMillis() : new Date(a.created_at).getTime() || 0;
        const timeB = b.created_at?.toMillis ? b.created_at.toMillis() : new Date(b.created_at).getTime() || 0;
        return timeB - timeA;
      });

      setMyDocs(docs);
      setLoading(false);
    }, (error) => {
      console.error("Gagal memuat karya saya:", error);
      setLoading(false);
      alert("Gagal memuat daftar karya Anda: " + error.message + ". Coba muat ulang halaman.");
    });

    const qClaim = query(collection(db, "repository"), where("email_kontak", "==", profil.email));
    const unsubClaim = onSnapshot(qClaim, (snap) => {
      const dismissed = getDismissedClaimIds();
      const claimable = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(d => d.uploader_uid !== profil.uid && (d.uploader_uid === "anonymous_guest" || !d.uploader_uid))
        .filter(d => !dismissed.includes(d.id));
      setClaimableDocs(claimable);
      // Jika ditemukan dan belum pernah ditolak/diklaim secara permanen
      if (claimable.length > 0) setShowClaimModal(true);
    }, (error) => {
      // Bukan error fatal (fitur klaim bersifat pelengkap), cukup log ke console
      console.error("Gagal memeriksa karya yang bisa diklaim:", error);
    });

    return () => { unsubMine(); unsubClaim(); };
  }, [profil]);

  // --- STATISTIK ---
  const stats = useMemo(() => {
    let views = 0; let downloads = 0; let approved = 0; let pending = 0; let rejected = 0;
    myDocs.forEach(d => {
      views += (d.views || 0); downloads += (d.downloads || 0);
      if (d.status === 'approved') approved++;
      if (d.status === 'pending') pending++;
      if (d.status === 'rejected') rejected++;
    });
    
    const totalSubmitted = approved + pending + rejected;
    const successRate = totalSubmitted > 0 ? Math.round((approved / totalSubmitted) * 100) : 0;

    let gelar = "Peneliti Pemula"; let iconGelar = <Shield size={16}/>; let colorGelar = "#64748b";
    if (approved >= 5) { gelar = "Top Contributor"; iconGelar = <Award size={16}/>; colorGelar = "#f59e0b"; }
    else if (approved >= 1) { gelar = "Scholar Aktif"; iconGelar = <BookOpen size={16}/>; colorGelar = "#2563eb"; }

    return { total: myDocs.length, views, downloads, approved, successRate, gelar, iconGelar, colorGelar };
  }, [myDocs]);

  // --- FILTERING ---
  const filteredDocs = useMemo(() => {
    return myDocs.filter(doc => {
      const matchTab = activeTab === 'all' ? true : activeTab === 'selesai' ? doc.status === 'approved' : activeTab === 'draft' ? doc.status === 'draft' : (doc.status === 'pending' || doc.status === 'rejected'); 
      const matchSearch = doc.judul?.toLowerCase().includes(searchTerm.toLowerCase()) || doc.submission_id?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchTab && matchSearch;
    });
  }, [myDocs, activeTab, searchTerm]);

  // --- HANDLERS ---
  const handleClaimDocs = async () => {
    if (claimableDocs.length === 0) return;
    setClaiming(true);
    try {
      const batch = writeBatch(db);
      claimableDocs.forEach(docItem => { batch.update(doc(db, "repository", docItem.id), { uploader_uid: profil.uid }); });
      await batch.commit();
      alert(`Berhasil mengklaim ${claimableDocs.length} karya tulis!`);
    } catch (err) { alert("Gagal mengklaim: " + err.message); }
    finally { setClaiming(false); }
  };

  // Tutup modal klaim secara PERMANEN (tidak akan ditawarkan lagi untuk dokumen yang sama)
  const dismissClaimModalPermanently = () => {
    addDismissedClaimIds(claimableDocs.map(d => d.id));
    setShowClaimModal(false);
  };

  // Trigger Buka Modal Hapus
  const triggerDelete = (id, title) => {
    setConfirmModal({ show: true, type: 'delete', docId: id, title: title });
  };

  // Trigger Buka Modal Tarik
  const triggerRetract = (id, title) => {
    setConfirmModal({ show: true, type: 'retract', docId: id, title: title });
  };

  // Fungsi Eksekusi Final (Dijalankan dari dalam Modal)
  const executeAction = async () => {
    const { type, docId } = confirmModal;
    setSavingEdit(true); // Pakai loading state yang sudah ada
    try {
      if (type === 'delete') {
        await deleteDoc(doc(db, "repository", docId));
      } else {
        await updateDoc(doc(db, "repository", docId), { status: 'draft' });
      }
      setConfirmModal({ ...confirmModal, show: false });
    } catch (error) {
      alert("Gagal memproses: " + error.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePrint = (docData, type) => {
    setPrintType(type);
    setPrintData(docData);
    setTimeout(() => { window.print(); }, 800); 
  };

  // --- HANDLER EDIT METADATA ---
  const openEditModal = (docData) => {
      setEditForm({
          judul: docData.judul || "", abstrak: docData.abstrak || "",
          kata_kunci_str: docData.kata_kunci ? docData.kata_kunci.join(", ") : "",
          doi: docData.doi || "", dataset_link: docData.dataset_link || "",
          penulis: docData.penulis ? [...docData.penulis] : [], 
          kontributor: docData.kontributor ? [...docData.kontributor] : []
      });
      setEditModalData(docData);
  };

  const handleEditArrayChange = (arrayName, idx, field, val) => {
      setEditForm(prev => {
          const newArray = [...prev[arrayName]];
          newArray[idx] = { ...newArray[idx], [field]: val };
          return { ...prev, [arrayName]: newArray };
      });
  };
  const addEditArrayItem = (arrayName, defaultObj) => { setEditForm(prev => ({ ...prev, [arrayName]: [...prev[arrayName], defaultObj] })); };
  const removeEditArrayItem = (arrayName, idx) => {
      setEditForm(prev => { const newArray = [...prev[arrayName]]; newArray.splice(idx, 1); return { ...prev, [arrayName]: newArray }; });
  };

  const handleSaveEdit = async () => {
      if (!editForm.judul || !editForm.abstrak) return alert("Judul dan Abstrak tidak boleh kosong!");

      // Karya yang sudah 'approved' sudah tampil di halaman publik. Mengedit judul/abstrak/dll
      // tanpa verifikasi ulang berarti konten publik berubah diam-diam. Jadi edit pada dokumen
      // approved WAJIB dikembalikan ke status 'pending' agar direview ulang oleh admin, dan
      // mahasiswa harus mengonfirmasi dulu supaya tidak kaget karyanya balik ke antrean.
      const wasApproved = editModalData.status === 'approved';
      if (wasApproved) {
          const confirmed = window.confirm(
              "Naskah ini berstatus Approved (sudah publik). Menyimpan perubahan akan mengembalikan status naskah menjadi Pending dan perlu diverifikasi ulang oleh admin sebelum tampil kembali sebagai Approved. Lanjutkan simpan perubahan?"
          );
          if (!confirmed) return;
      }

      setSavingEdit(true);
      try {
          const kataKunciArray = editForm.kata_kunci_str.split(',').map(k => k.trim()).filter(k => k !== "");
          await updateDoc(doc(db, "repository", editModalData.id), {
              judul: editForm.judul, abstrak: editForm.abstrak, kata_kunci: kataKunciArray,
              doi: editForm.doi, dataset_link: editForm.dataset_link,
              penulis: editForm.penulis, kontributor: editForm.kontributor,
              updated_at: new Date(),
              ...(wasApproved ? { status: 'pending' } : {})
          });
          alert(wasApproved
              ? "Detail karya berhasil diperbarui dan dikirim ulang untuk verifikasi admin (status: Pending)."
              : "Detail karya berhasil diperbarui!");
          setEditModalData(null);
      } catch (err) { alert("Gagal menyimpan perubahan: " + err.message); }
      finally { setSavingEdit(false); }
  };

  if (loading) return <div className="loader-container"><Loader2 className="spin" size={40}/></div>;

  return (
    <div className="karya-wrapper">
      
      {/* ============================================================== */}
      {/* ================= AREA UTAMA (TIDAK IKUT DIPRINT) ============== */}
      {/* ============================================================== */}
      <div className="no-print-area">
        {/* HEADER */}
        <div className="karya-header">
          <div style={{display:'flex', gap: 20, alignItems:'center'}}>
              <div className="avatar-placeholder">{profil?.namaTampilan?.charAt(0) || 'U'}</div>
              <div>
                  <h1 className="page-title">{profil?.namaTampilan || "Portofolio Saya"}</h1>
                  <div className="gelar-badge" style={{color: stats.colorGelar, background: `${stats.colorGelar}15`, border: `1px solid ${stats.colorGelar}30`}}>
                      {stats.iconGelar} {stats.gelar}
                  </div>
              </div>
          </div>
          <Link to="/admin/publikasi/submit" className="btn-upload-new">
            <FileText size={18}/> Upload Karya Baru
          </Link>
        </div>

        {/* STATS */}
        <div className="stats-grid">
          <div className="stat-card"><div className="icon-wrap blue"><BookOpen size={24}/></div><div><div className="stat-val">{stats.total}</div><div className="stat-lbl">Total Naskah</div></div></div>
          <div className="stat-card"><div className="icon-wrap green"><CheckCircle2 size={24}/></div><div><div className="stat-val">{stats.approved}</div><div className="stat-lbl">Telah Terbit</div></div></div>
          <div className="stat-card"><div className="icon-wrap purple"><Eye size={24}/></div><div><div className="stat-val">{stats.views}</div><div className="stat-lbl">Total Pembaca</div></div></div>
          <div className="stat-card"><div className="icon-wrap orange"><TrendingUp size={24}/></div><div><div className="stat-val">{stats.successRate}%</div><div className="stat-lbl">Success Rate</div></div></div>
        </div>

        {/* AUTO CLAIM BANNER */}
        {showClaimModal && claimableDocs.length > 0 && (
          <div className="claim-modal-backdrop">
              <div className="claim-modal-card">
                  <div className="claim-modal-shimmer"></div>
                  <button className="claim-close-x" onClick={dismissClaimModalPermanently} title="Jangan tampilkan lagi untuk karya ini"><X size={20}/></button>
                  
                  <div className="claim-modal-body">
                      <div className="claim-icon-pulse">
                          <Sparkles size={40} />
                      </div>
                      
                      <h2>Karya Anda Ditemukan!</h2>
                      <p>
                          Halo <strong>{profil.namaTampilan}</strong>, sistem kami mendeteksi 
                          <span className="claim-highlight"> {claimableDocs.length} publikasi ilmiah </span> 
                          lama yang terdaftar dengan email Anda namun belum terhubung ke portofolio ini.
                      </p>

                      <div className="claim-preview-list">
                          {claimableDocs.slice(0, 2).map(doc => (
                              <div key={doc.id} className="claim-mini-card">
                                  <FileText size={14} />
                                  <span>{doc.judul}</span>
                              </div>
                          ))}
                          {claimableDocs.length > 2 && <div className="claim-more">+{claimableDocs.length - 2} karya lainnya...</div>}
                      </div>

                      <div className="claim-modal-actions">
                          <button className="btn-ignore" onClick={dismissClaimModalPermanently}>Nanti Saja</button>
                          <button className="btn-claim-now" onClick={handleClaimDocs} disabled={claiming}>
                              {claiming ? <Loader2 className="spin" size={18}/> : <CheckCircle2 size={18}/>}
                              {claiming ? 'Memproses...' : 'Klaim Sekarang'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

        {/* TABS & SEARCH */}
        <div className="control-bar">
            <div className="custom-tabs">
                <button className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>Semua</button>
                <button className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`} onClick={() => setActiveTab('draft')}>Draft</button>
                <button className={`tab-btn ${activeTab === 'proses' ? 'active' : ''}`} onClick={() => setActiveTab('proses')}>Diproses</button>
                <button className={`tab-btn ${activeTab === 'selesai' ? 'active' : ''}`} onClick={() => setActiveTab('selesai')}>Terbit</button>
            </div>
            <div className="search-box">
                <Search size={18} className="icon-search"/>
                <input type="text" placeholder="Cari judul..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
        </div>

        {/* DOCS LIST */}
        <div className="docs-container">
          {filteredDocs.length === 0 ? (
            <div className="empty-state">
              <BookOpen size={48} color="#cbd5e1"/>
              <h4>Tidak ada karya yang sesuai</h4>
              <p>Mulai bangun portofolio akademik Anda atau ubah filter pencarian.</p>
            </div>
          ) : (
            <div className="docs-list">
              {filteredDocs.map((docItem) => (
                <div key={docItem.id} className="doc-item-card">
                  
                  <div className={`doc-strip ${docItem.status}`}></div>
                  
                  <div className="doc-main-content">
                    <div className="doc-meta-top">
                      <span className="doc-type">{docItem.jenis_karya}</span>
                      <span className="doc-id">ID: {docItem.submission_id}</span>
                    </div>
                    
                    <h4 className="doc-title">{docItem.judul || "Draft Tanpa Judul"}</h4>
                    
                    <div className="doc-metrics">
                      <span className={`status-badge ${docItem.status}`}>
                        {docItem.status === 'approved' ? <CheckCircle2 size={14}/> : docItem.status === 'rejected' ? <AlertCircle size={14}/> : docItem.status === 'draft' ? <FileText size={14}/> : <Clock size={14}/>}
                        {docItem.status === 'pending' ? 'Verifikasi' : docItem.status === 'rejected' ? 'Ditolak' : docItem.status}
                      </span>
                      
                      <span className="doc-date">Tanggal Submit: {formatTanggalSafe(docItem.created_at, 'short')}</span>

                      {(docItem.status === 'approved' || docItem.views > 0) && (
                        <div className="metrics-counts">
                          <span title="Dilihat"><Eye size={14}/> {docItem.views || 0}</span>
                          <span title="Diunduh"><Download size={14}/> {docItem.downloads || 0}</span>
                        </div>
                      )}
                    </div>
                    {docItem.status === 'rejected' && docItem.rejection_reason && (
                        <div className="rejection-note">
                            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <strong>Catatan Revisi dari Admin:</strong>
                                <p>{docItem.rejection_reason}</p>
                            </div>
                        </div>
                    )}
                  </div>

                  <div className="doc-actions">
                    {/* BUTTONS JIKA DRAFT/REJECTED */}
                    {(docItem.status === 'draft' || docItem.status === 'rejected') && (
                      <>
                          <Link to="/admin/publikasi/submit" state={{ editData: docItem }} className="btn-action edit"><FileText size={16}/> Lanjut Edit Form</Link>
                          <button onClick={() => triggerDelete(docItem.id, docItem.judul)} className="btn-action danger"><Trash2 size={16}/></button>
                      </>
                    )}

                    {/* BUTTONS JIKA PENDING */}
                    {docItem.status === 'pending' && (
                      <>
                          <button onClick={() => handlePrint(docItem, 'receipt')} className="btn-action outline"><Printer size={16}/> Cetak Resi Submit</button>
                          <button onClick={() => openEditModal(docItem)} className="btn-action edit"><Edit3 size={16}/> Edit Minor</button>
                          <button onClick={() => triggerRetract(docItem.id, docItem.judul)} className="btn-action warning">
                             <RotateCcw size={16}/> Tarik Draf
                          </button>
                      </>
                    )}

                    {/* BUTTONS JIKA APPROVED (SEKARANG ADA 2 TOMBOL PRINT BERBEDA) */}
                    {docItem.status === 'approved' && (
                      <div className="action-stack-approved">
                        <button onClick={() => handlePrint(docItem, 'certificate')} className="btn-action loa full"><Award size={16}/> Unduh LoA (Diterima)</button>
                        <button onClick={() => handlePrint(docItem, 'receipt')} className="btn-action outline full"><Printer size={16}/> Unduh Bukti Submit</button>
                        
                        <div className="action-row-split">
                            <button onClick={() => openEditModal(docItem)} className="btn-action outline split" title="Edit Detail Kecil"><Edit3 size={16}/></button>
                            <Link to={`/publikasi/${encodeURIComponent(docItem.submission_id)}`} className="btn-action view split" title="Lihat Publik"><ChevronRight size={18}/></Link>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* =================== MODAL EDIT METADATA ====================== */}
      {/* ============================================================== */}
      {editModalData && (
          <div className="modal-backdrop-edit" onClick={() => setEditModalData(null)}>
              <div className="modal-panel-edit" onClick={e => e.stopPropagation()}>
                  <div className="modal-head-edit">
                      <div>
                          <h3 style={{margin:0, color:'#0f172a'}}>Edit Detail Karya</h3>
                          <p style={{margin:0, fontSize:'0.8rem', color:'#64748b'}}>Hanya edit detail teks. File PDF tetap terkunci.</p>
                      </div>
                      <button onClick={() => setEditModalData(null)} className="btn-close-modal"><X size={20}/></button>
                  </div>
                  <div className="modal-body-edit">
                      <div className="form-group">
                          <label>Judul Karya</label>
                          <textarea className="input-text area-sm" value={editForm.judul} onChange={e => setEditForm({...editForm, judul: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>Abstrak</label>
                          <textarea className="input-text area-lg" value={editForm.abstrak} onChange={e => setEditForm({...editForm, abstrak: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>Kata Kunci (Pisahkan dengan koma)</label>
                          <input type="text" className="input-text" value={editForm.kata_kunci_str} onChange={e => setEditForm({...editForm, kata_kunci_str: e.target.value})} />
                      </div>
                      <div className="form-row-edit">
                          <div className="form-group">
                              <label>DOI / Link Jurnal Asli</label>
                              <input type="url" className="input-text" value={editForm.doi} onChange={e => setEditForm({...editForm, doi: e.target.value})} />
                          </div>
                          <div className="form-group">
                              <label>Link Dataset / Source Code</label>
                              <input type="url" className="input-text" value={editForm.dataset_link} onChange={e => setEditForm({...editForm, dataset_link: e.target.value})} />
                          </div>
                      </div>

                      <hr className="modal-divider" />
                      
                      <div className="form-group">
                          <label style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                              Tim Penulis (Mahasiswa)
                              <button type="button" onClick={() => addEditArrayItem('penulis', {nama:'', nim:'', peran:'Anggota', linkedin:''})} className="btn-add-mini">
                                  <Plus size={14}/> Tambah
                              </button>
                          </label>
                          {editForm.penulis.map((p, idx) => (
                              <div key={`penulis-${idx}`} className="dynamic-row-edit">
                                  <input type="text" className={`input-text ${idx === 0 ? 'readonly-modal' : ''}`} placeholder="Nama" value={p.nama} disabled={idx===0} onChange={e => handleEditArrayChange('penulis', idx, 'nama', e.target.value)} />
                                  <input type="text" className="input-text" placeholder="NIM" style={{width:'100px'}} value={p.nim} onChange={e => handleEditArrayChange('penulis', idx, 'nim', e.target.value)} />
                                  <select className="input-text" style={{width:'130px'}} value={p.peran} onChange={e => handleEditArrayChange('penulis', idx, 'peran', e.target.value)}>
                                      <option value="Penulis Utama">Utama</option>
                                      <option value="Anggota">Anggota</option>
                                      <option value="Co-Author">Co-Author</option>
                                  </select>
                                  {idx > 0 && <button type="button" onClick={() => removeEditArrayItem('penulis', idx)} className="btn-del-mini"><X size={16}/></button>}
                              </div>
                          ))}
                      </div>

                      <div className="form-group">
                          <label style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                              Dosen Pembimbing / Kontributor
                              <button type="button" onClick={() => addEditArrayItem('kontributor', {nama:'', peran:'Pembimbing'})} className="btn-add-mini">
                                  <Plus size={14}/> Tambah
                              </button>
                          </label>
                          {editForm.kontributor.map((k, idx) => (
                              <div key={`dosen-${idx}`} className="dynamic-row-edit">
                                  <input type="text" className="input-text" placeholder="Nama Lengkap & Gelar Dosen" value={k.nama} onChange={e => handleEditArrayChange('kontributor', idx, 'nama', e.target.value)} />
                                  <select className="input-text" style={{width:'130px'}} value={k.peran} onChange={e => handleEditArrayChange('kontributor', idx, 'peran', e.target.value)}>
                                      <option>Pembimbing 1</option><option>Pembimbing 2</option><option>Reviewer</option>
                                  </select>
                                  <button type="button" onClick={() => removeEditArrayItem('kontributor', idx)} className="btn-del-mini"><X size={16}/></button>
                              </div>
                          ))}
                      </div>
                  </div>
                  <div className="modal-footer-edit">
                      <button onClick={() => setEditModalData(null)} className="btn-sec">Batal</button>
                      <button onClick={handleSaveEdit} disabled={savingEdit} className="btn-pri">
                          {savingEdit ? <Loader2 className="spin" size={16}/> : <Save size={16}/>} Simpan Perubahan
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* ============================================================== */}
      {/* ================== AREA KHUSUS PRINT ========================= */}
      {/* ============================================================== */}
      <div className="print-only-area">
        {printData && (
          <div className="print-container">
            
            {/* TIPE 1: RECEIPT (TANDA TERIMA SUBMIT) */}
            {printType === 'receipt' && (
              <div className="receipt-paper">
                <div className="kop-surat">
                  <img src={logo} alt="Logo" className="kop-logo" />
                  <div className="kop-text">
                    <h1>BADAN EKSEKUTIF MAHASISWA</h1>
                    <h3>POLITEKNIK TEKNOLOGI NUKLIR INDONESIA</h3>
                    <p>Sistem Repositori Ilmiah Digital (Open Access)</p>
                  </div>
                </div>
                <div className="kop-garis"></div>

                <div className="doc-title-box">
                  <h1>TANDA TERIMA PENYERAHAN DOKUMEN</h1>
                  <p>Submission Receipt</p>
                </div>

                <div className="doc-body-content">
                  <p style={{marginBottom: '20px'}}>Menerangkan bahwa karya tulis ilmiah dengan rincian di bawah ini telah berhasil diserahkan ke dalam antrean sistem untuk dilakukan proses verifikasi:</p>
                  
                  <table className="doc-data-table">
                    <tbody>
                      <tr><td className="lbl">No. Submission</td><td className="val bold">{printData.submission_id}</td></tr>
                      <tr><td className="lbl">Judul Karya</td><td className="val">{printData.judul}</td></tr>
                      <tr><td className="lbl">Kategori</td><td className="val">{printData.jenis_karya} - {printData.bidang}</td></tr>
                      <tr><td className="lbl">Penulis Utama</td><td className="val">{printData.penulis?.[0]?.nama || '-'} ({printData.penulis?.[0]?.nim || '-'})</td></tr>
                      <tr><td className="lbl">Tanggal Penyerahan</td><td className="val">
                          {/* Menggunakan TANGGAL SUBMIT (created_at) */}
                          {formatTanggalSafe(printData.created_at, 'long')}
                      </td></tr>
                      <tr><td className="lbl">Status Saat Dicetak</td><td className="val status-val">{(printData.status || '-').toUpperCase()}</td></tr>
                    </tbody>
                  </table>

                  <div className="doc-footer-grid">
                    <div className="qr-wrap">
                      <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + "/publikasi/" + printData.submission_id)}`} alt="QR" />
                      <span>Scan untuk Cek Status</span>
                    </div>
                    <div className="sign-wrap">
                      <p>Sistem Otomatis Repositori<br/>{new Date().toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'})}</p>
                      <div className="stamp-box receipt">SUBMITTED & RECORDED</div>
                      <p className="signer-name">BEM KM Poltek Nuklir</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TIPE 2: CERTIFICATE (LETTER OF ACCEPTANCE / LoA) */}
            {printType === 'certificate' && (
              <div className="certificate-paper">
                
                {/* 1. KOP SURAT (Dibuat persis sama dengan Receipt) */}
                <div className="kop-surat">
                  <img src={logo} alt="Logo" className="kop-logo" />
                  <div className="kop-text">
                    <h1>BADAN EKSEKUTIF MAHASISWA</h1>
                    <h3>POLITEKNIK TEKNOLOGI NUKLIR INDONESIA</h3>
                    <p>Sistem Repositori Ilmiah Digital (Open Access)</p>
                  </div>
                </div>
                <div className="kop-garis"></div>

                {/* 2. JUDUL DOKUMEN */}
                <div className="doc-title-box">
                  <h1>LETTER OF ACCEPTANCE (LoA)</h1>
                  <p style={{ letterSpacing: '1px', fontWeight: 'bold', marginTop: '5px' }}>
                    SURAT KETERANGAN PUBLIKASI ILMIAH
                  </p>
                  <p style={{ marginTop: '10px', fontSize: '11pt' }}>
                    Nomor: {printData.submission_id.replace('repo.bem/', 'BEM-PUB/2026/')}
                  </p>
                </div>

                {/* 3. ISI SURAT & TABEL */}
                <div className="doc-body-content">
                  <p style={{marginBottom: '20px'}}>Tim Redaksi Repository Ilmiah BEM KM Poltek Nuklir, setelah melalui proses peninjauan kelengkapan administrasi dan akademik, dengan ini menyatakan bahwa naskah:</p>
                  
                  {/* Tabel dibuat persis sama gayanya dengan Receipt agar konsisten */}
                  <table className="doc-data-table">
                    <tbody>
                      <tr><td className="lbl">Judul Naskah</td><td className="val bold">{printData.judul}</td></tr>
                      <tr><td className="lbl">Nama Penulis</td><td className="val">{printData.penulis?.map(p=>p.nama).join(', ')}</td></tr>
                      <tr><td className="lbl">Jenis Publikasi</td><td className="val">{printData.jenis_karya}</td></tr>
                      <tr><td className="lbl">Bidang Ilmu</td><td className="val">{printData.bidang}</td></tr>
                    </tbody>
                  </table>

                  <p style={{textAlign: 'justify', lineHeight: '1.6'}}>
                      Telah dinyatakan <strong style={{fontSize:'13pt'}}>DITERIMA (ACCEPTED)</strong> dan telah disahkan publikasinya di dalam pangkalan data Repository Digital BEM KM Poltek Nuklir secara <em>Open Access</em>.
                  </p>
                  <p style={{textAlign: 'justify', marginTop: '15px', lineHeight: '1.6'}}>
                      Surat keterangan ini diberikan kepada penulis yang bersangkutan sebagai bukti sah publikasi akademik dan dapat dipergunakan untuk keperluan administrasi sebagaimana mestinya.
                  </p>
                </div>

                {/* 4. FOOTER & TANDA TANGAN */}
                <div className="doc-footer-grid" style={{ marginTop: '60px' }}>
                  <div className="qr-wrap">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + "/publikasi/" + printData.submission_id)}`} alt="QR" />
                    <span>Validasi Keaslian Dokumen</span>
                  </div>
                  <div className="sign-wrap">
                    {/* Menggunakan TANGGAL APPROVE (updated_at) */}
                    <p>Ditetapkan di Sleman<br/>Pada tanggal: {formatTanggalSafe(printData.updated_at, 'short')}</p>
                    
                    {/* Stempel Hijau Khas LoA */}
                    <div className="stamp-box verified">
                      <FileSignature size={28} style={{marginBottom:'5px'}}/>
                      <span>VERIFIED & PUBLISHED</span>
                    </div>
                    
                    <p className="signer-name"><strong>Admin Redaksi Repository</strong></p>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* ================= CUSTOM CONFIRMATION MODAL ================== */}
      {/* ============================================================== */}
      {confirmModal.show && (
          <div className="confirm-modal-backdrop" onClick={() => setConfirmModal({...confirmModal, show: false})}>
              <div className="confirm-modal-card" onClick={e => e.stopPropagation()}>
                  <div className={`confirm-icon-area ${confirmModal.type}`}>
                      {confirmModal.type === 'delete' ? <Trash2 size={32} /> : <RotateCcw size={32} />}
                  </div>
                  
                  <div className="confirm-content">
                      <h3>{confirmModal.type === 'delete' ? 'Hapus Naskah?' : 'Tarik Kembali?'}</h3>
                      <p>
                          {confirmModal.type === 'delete' 
                            ? 'Tindakan ini permanen. Naskah ' 
                            : 'Naskah akan dikembalikan ke status Draft. '}
                          <strong>"{confirmModal.title || 'Tanpa Judul'}"</strong> 
                          {confirmModal.type === 'delete' ? ' akan dihapus selamanya dari sistem.' : ' akan ditarik dari antrean verifikasi.'}
                      </p>
                  </div>

                  <div className="confirm-actions">
                      <button className="btn-cancel" onClick={() => setConfirmModal({...confirmModal, show: false})}>Batal</button>
                      <button className={`btn-confirm-exec ${confirmModal.type}`} onClick={executeAction} disabled={savingEdit}>
                          {savingEdit ? <Loader2 className="spin" size={18}/> : (confirmModal.type === 'delete' ? 'Ya, Hapus' : 'Ya, Tarik')}
                      </button>
                  </div>
              </div>
          </div>
      )}

      <style>{styleSheet}</style>
    </div>
  );
};

// --- CSS STYLESHEET ---
const styleSheet = `
  /* === NORMAL VIEW STYLES === */
  .karya-wrapper { font-family: 'Plus Jakarta Sans', sans-serif; max-width: 1000px; margin: 0 auto; padding: 20px; padding-bottom: 60px; }
  
  .loader-container { height: 70vh; display: flex; align-items: center; justify-content: center; }
  .spin { animation: spin 1s linear infinite; color: #2563eb; }

  /* HEADER & GAMIFIKASI */
  .karya-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
  .avatar-placeholder { width: 64px; height: 64px; background: #0f172a; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; }
  .page-title { margin: 0 0 6px; font-size: 1.6rem; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; line-height: 1.2; }
  .gelar-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; }
  
  .btn-upload-new { display: inline-flex; align-items: center; gap: 8px; background: #2563eb; color: white; padding: 10px 20px; border-radius: 30px; text-decoration: none; font-weight: 700; font-size: 0.9rem; transition: 0.2s; box-shadow: 0 4px 10px rgba(37,99,235,0.2); }
  .btn-upload-new:hover { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 15px rgba(37,99,235,0.3); }

  /* DASHBOARD STATS */
  .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 32px; }
  .stat-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: 0.2s; }
  .stat-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
  .icon-wrap { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
  .icon-wrap.blue { background: #eff6ff; color: #2563eb; }
  .icon-wrap.green { background: #f0fdf4; color: #16a34a; }
  .icon-wrap.purple { background: #f3e8ff; color: #9333ea; }
  .icon-wrap.orange { background: #fff7ed; color: #ea580c; }
  .stat-val { font-size: 1.5rem; font-weight: 800; color: #0f172a; line-height: 1.2; }
  .stat-lbl { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }

  /* CLAIM BANNER */
  .claim-banner { background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); border-radius: 16px; padding: 24px; display: flex; align-items: center; gap: 20px; margin-bottom: 32px; color: white; box-shadow: 0 10px 20px -5px rgba(59,130,246,0.3); }
  .claim-icon { background: rgba(255,255,255,0.2); width: 60px; height: 60px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .claim-text { flex: 1; }
  .claim-text h3 { margin: 0 0 4px; font-size: 1.2rem; font-weight: 800; }
  .claim-text p { margin: 0; font-size: 0.9rem; opacity: 0.9; line-height: 1.5; }
  .btn-claim { background: white; color: #3b82f6; border: none; padding: 12px 24px; border-radius: 30px; font-weight: 800; cursor: pointer; transition: 0.2s; white-space: nowrap; flex-shrink: 0; }
  .btn-claim:hover { transform: scale(1.05); }

  /* CONTROL BAR */
  .control-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 16px; }
  .custom-tabs { display: flex; background: #f1f5f9; padding: 4px; border-radius: 10px; gap: 4px; }
  .tab-btn { background: none; border: none; padding: 10px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #64748b; cursor: pointer; transition: 0.2s; }
  .tab-btn:hover { color: #0f172a; }
  .tab-btn.active { background: white; color: #2563eb; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
  .search-box { position: relative; width: 250px; }
  .icon-search { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .search-box input { width: 100%; padding: 10px 10px 10px 36px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; outline: none; transition: 0.2s; box-sizing: border-box; }
  .search-box input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

  /* DOCS LIST */
  .docs-list { display: flex; flex-direction: column; gap: 16px; }
  .doc-item-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; display: flex; overflow: hidden; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
  .doc-item-card:hover { border-color: #cbd5e1; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
  
  .doc-strip { width: 6px; flex-shrink: 0; }
  .doc-strip.approved { background: #10b981; }
  .doc-strip.pending { background: #f59e0b; }
  .doc-strip.rejected { background: #ef4444; }
  .doc-strip.draft { background: #94a3b8; }

  .doc-main-content { padding: 20px; flex: 1; }
  .doc-meta-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .doc-type { font-size: 0.75rem; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.5px; background: #eff6ff; padding: 2px 8px; border-radius: 4px; }
  .doc-id { font-size: 0.75rem; color: #94a3b8; font-family: monospace; }
  .doc-title { margin: 0 0 12px; font-size: 1.15rem; font-weight: 700; color: #0f172a; line-height: 1.4; }
  
  .doc-metrics { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
  .status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; border: 1px solid transparent; }
  .status-badge.approved { background: #dcfce7; color: #16a34a; border-color: #bbf7d0; }
  .status-badge.pending { background: #fef3c7; color: #d97706; border-color: #fde68a; }
  .status-badge.rejected { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
  .status-badge.draft { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; }
  
  .doc-date { font-size: 0.8rem; color: #64748b; }
  .metrics-counts { display: flex; gap: 12px; font-size: 0.85rem; color: #64748b; font-weight: 600; border-left: 1px solid #e2e8f0; padding-left: 16px; }
  .metrics-counts span { display: flex; align-items: center; gap: 4px; }

  /* BUTTON ACTIONS */
  .doc-actions { background: #f8fafc; border-left: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 10px; min-width: 170px; }
  .action-stack-approved { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .action-row-split { display: flex; gap: 6px; width: 100%; }

  .btn-action { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; text-decoration: none; cursor: pointer; transition: 0.2s; border: none; font-family: inherit; }
  .btn-action.full { width: 100%; box-sizing: border-box; }
  .btn-action.split { flex: 1; }
  
  .btn-action.loa { background: #16a34a; color: white; box-shadow: 0 2px 4px rgba(22,163,74,0.2); }
  .btn-action.loa:hover { background: #15803d; transform: translateY(-1px); }
  .btn-action.edit { background: #2563eb; color: white; box-shadow: 0 2px 4px rgba(37,99,235,0.2); }
  .btn-action.edit:hover { background: #1d4ed8; transform: translateY(-1px); }
  .btn-action.outline { background: white; color: #475569; border: 1px solid #cbd5e1; }
  .btn-action.outline:hover { background: #f1f5f9; color: #0f172a; }
  .btn-action.danger { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; }
  .btn-action.danger:hover { background: #fee2e2; }
  /* Tombol Tarik Kembali (Warning) */
  .btn-action.warning { background: #fffbeb; color: #d97706; border: 1px solid #fcd34d; }
  .btn-action.warning:hover { background: #fef3c7; border-color: #f59e0b; }

  /* Kotak Catatan Penolakan */
  .rejection-note { margin-top: 16px; background: #fef2f2; border: 1px dashed #fecaca; border-radius: 8px; padding: 12px 16px; display: flex; gap: 12px; align-items: flex-start; color: #991b1b; }
  .rejection-note strong { display: block; font-size: 0.85rem; margin-bottom: 4px; color: #7f1d1d; }
  .rejection-note p { margin: 0; font-size: 0.85rem; line-height: 1.5; color: #991b1b; }
  .btn-action.view { background: #e2e8f0; color: #475569; }
  .btn-action.view:hover { background: #cbd5e1; color: #0f172a; }
  
  .lock-info { font-size: 0.75rem; color: #94a3b8; display: flex; align-items: center; justify-content: center; gap: 4px; font-weight: 600; margin-top: 4px; }
  .empty-state { text-align: center; padding: 60px 20px; background: white; border: 1px dashed #cbd5e1; border-radius: 16px; }

  /* ========================================================= */
  /* ================== MODAL EDIT METADATA ================== */
  /* ========================================================= */
  .modal-backdrop-edit { position: fixed; inset: 0; background: rgba(15,23,42,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 2000; }
  .modal-panel-edit { background: white; width: 600px; max-width: 90%; border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.3s; }
  .modal-head-edit { padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
  .btn-close-modal { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; padding: 4px; }
  .btn-close-modal:hover { color: #ef4444; }
  
  .modal-body-edit { padding: 20px; max-height: 60vh; overflow-y: auto; }
  .form-group { margin-bottom: 16px; }
  .form-group label { display: block; font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 6px; }
  .input-text { width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #cbd5e0; font-family: inherit; font-size: 0.95rem; box-sizing: border-box; transition: 0.2s; }
  .input-text:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .area-sm { height: 60px; resize: vertical; }
  .area-lg { height: 120px; resize: vertical; }
  .form-row-edit { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

  .modal-divider { border: none; border-top: 2px dashed #e2e8f0; margin: 24px 0 16px; }
  .dynamic-row-edit { display: flex; gap: 8px; margin-bottom: 8px; align-items: center; }
  .readonly-modal { background-color: #f8fafc; color: #94a3b8; border-style: dashed; }
  .btn-add-mini { background: #eff6ff; color: #2563eb; border: 1px dashed #bfdbfe; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; }
  .btn-del-mini { background: #fef2f2; border: 1px solid #fecaca; color: #ef4444; height: 38px; width: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }

  .modal-footer-edit { padding: 16px 20px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 12px; background: #f8fafc; }
  .btn-pri { background: #2563eb; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; display:flex; align-items:center; gap:8px; font-family: inherit; }
  .btn-sec { background: white; color: #475569; border: 1px solid #cbd5e1; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-family: inherit; }

  /* ========================================================= */
  /* ====================== PRINT CSS ======================== */
  /* ========================================================= */
  
  .print-only-area { display: none; }

  @media print {
    /* 1. SAPU BERSIH: Sembunyikan semua elemen UI Website Global */
    nav, header, footer, aside, .navbar, .admin-sidebar, .no-print-area, .modal-backdrop-edit { 
        display: none !important; 
    }
    
    /* Alternatif Sapu Bersih (Jika Navbar masih bandel muncul): */
    body * { visibility: hidden; }
    
    /* 2. Pengaturan Kertas A4 */
    @page { size: A4 portrait; margin: 0; }
    html, body { 
        height: 100%; 
        overflow: hidden !important; 
        background: white !important; 
        margin: 0; 
        padding: 0; 
    }

    /* 3. Tampilkan HANYA Area Print & Tarik ke Paling Atas Kertas */
    .print-only-area, .print-only-area * { 
        visibility: visible; 
    }
    .print-only-area { 
        display: block !important; 
        position: absolute; 
        left: 0; 
        top: 0; 
        width: 100%; 
        min-height: 100vh; 
        background: white; 
        z-index: 9999; 
    }
    
    .print-container { 
        /* Urutan padding: ATAS KANAN BAWAH KIRI */
        padding: 0.5cm 2cm 2cm 2cm; /* Atas kita kecilkan jadi 0.5cm */
        max-width: 21cm; 
        margin: 0 auto; 
        box-sizing: border-box; 
        font-family: 'Times New Roman', Times, serif; 
        color: #000; 
    }
    
    /* --- KOP SURAT BERSAMA --- */
    /* Align-items center memastikan logo dan teks lurus secara vertikal */
    .kop-surat { display: flex; align-items: center; gap: 15px; margin-bottom: 5px; }
    
    /* 1. Logo dikecilkan jadi 60px (bisa diubah angka ini sesuai selera) */
    .kop-logo { height: 60px; width: auto; }
    
    /* 2. Padding kanan dihapus (jadi 0) agar teks lurus di tengah secara alami */
    .kop-text { text-align: center; flex: 1; padding-right: 0; }
    .kop-text h2 { margin: 0; font-size: 14pt; font-weight: normal; font-family: Arial, sans-serif; }
    .kop-text h1 { margin: 2px 0; font-size: 18pt; font-weight: bold; font-family: Arial, sans-serif; letter-spacing: 1px; color: #0f172a; }
    .kop-text h3 { margin: 0; font-size: 12pt; font-family: Arial, sans-serif; font-weight: bold; color: #1e3a8a; }
    .kop-text p { margin: 5px 0 0; font-size: 10pt; font-family: Arial, sans-serif; color: #333; }
    
    .kop-garis { border-bottom: 3px solid #000; margin-bottom: 30px; position: relative; }
    .kop-garis::after { content: ''; position: absolute; bottom: 2px; left: 0; width: 100%; border-bottom: 1px solid #000; }
    .kop-garis.thick { border-bottom: 4px solid #000; margin-bottom: 10px; }

    /* --- LAYOUT UMUM DOKUMEN --- */
    .doc-title-box { text-align: center; margin-bottom: 40px; }
    .doc-title-box h1 { margin: 0; font-size: 16pt; text-decoration: underline; font-family: Arial, sans-serif; font-weight: bold; }
    .doc-title-box p { margin: 5px 0 0; font-size: 11pt; font-style: italic; }
    .doc-title-box.mt-30 { margin-top: 40px; }

    .doc-body-content { font-size: 12pt; line-height: 1.6; text-align: justify; }
    
    /* --- TABLE (TANDA TERIMA) --- */
    .doc-data-table { width: 100%; border-collapse: collapse; margin-bottom: 40px; font-size: 11.5pt; font-family: Arial, sans-serif; }
    .doc-data-table td { padding: 12px; border-bottom: 1px solid #ddd; vertical-align: top; }
    .doc-data-table .lbl { width: 35%; font-weight: bold; color: #444; }
    .doc-data-table .val { color: #000; }
    .doc-data-table .val.bold { font-weight: bold; font-family: monospace; font-size: 12pt; }
    .doc-data-table .status-val { font-weight: bold; text-decoration: underline; }

    .doc-footer-grid { display: flex; justify-content: space-between; margin-top: 60px; font-family: Arial, sans-serif; }

    /* --- STYLE BOX DETAIL (LoA) --- */
    .loa-paper-detail { margin: 25px 0; padding: 20px; border: 1px solid #000; border-left: 5px solid #1e3a8a; background: #fafafa; }
    .loa-paper-detail .row { display: flex; margin-bottom: 10px; }
    .loa-paper-detail span { width: 140px; flex-shrink: 0; }
    .loa-paper-detail span.colon { width: 20px; font-weight: bold; text-align: center; }
    .loa-paper-detail .val-text { flex: 1; }

    /* --- FOOTER & TTD --- */
    .loa-footer-grid { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 60px; font-family: Arial, sans-serif; }
    .qr-wrap { text-align: center; }
    .qr-wrap img { width: 120px; height: 120px; margin-bottom: 5px; }
    .qr-wrap span { font-size: 9pt; color: #555; display: block; }
    
    .sign-wrap { text-align: center; width: 320px; }
    .sign-wrap p { margin: 0 0 10px 0; font-size: 11pt; }
    .stamp-box { display: inline-flex; flex-direction: column; align-items: center; border: 3px solid #000; padding: 10px 20px; transform: rotate(-3deg); margin: 15px 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .stamp-box.verified { border-color: #16a34a; color: #16a34a; }
    .stamp-box.verified span { font-weight: bold; font-size: 11pt; margin-top: 5px; }
    .stamp-box.verified small { font-size: 8pt; letter-spacing: 1px; }
    .stamp-box.receipt { border-color: #0f172a; color: #0f172a; font-weight: bold; letter-spacing: 2px; }
    .signer-name { margin-top: 10px; padding-top: 10px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; }

    /* BORDER KHUSUS LoA */
    .loa-paper { padding: 1cm; height: 100vh; box-sizing: border-box; }
    .loa-border-inner { border: 4px double #1e3a8a; padding: 1.5cm; height: calc(100vh - 2cm); box-sizing: border-box; position: relative; }
  }

  /* === AUTO-CLAIM MODAL STYLES === */
  .claim-modal-backdrop {
    position: fixed; inset: 0; background: rgba(15, 23, 42, 0.8);
    backdrop-filter: blur(8px); display: flex; align-items: center;
    justify-content: center; z-index: 3000; animation: fadeIn 0.3s ease;
  }
  .claim-modal-card {
    background: white; width: 450px; border-radius: 24px; position: relative;
    overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .claim-modal-shimmer {
    height: 6px; width: 100%;
    background: linear-gradient(90deg, #6366f1, #a855f7, #6366f1);
    background-size: 200% 100%; animation: shimmer 2s linear infinite;
  }
  .claim-modal-body { padding: 40px 32px; text-align: center; }
  .claim-close-x {
    position: absolute; top: 20px; right: 20px; background: #f1f5f9;
    border: none; border-radius: 50%; padding: 6px; color: #64748b;
    cursor: pointer; transition: 0.2s;
  }
  .claim-close-x:hover { background: #fee2e2; color: #ef4444; }

  .claim-icon-pulse {
    width: 80px; height: 80px; background: #f5f3ff; color: #7c3aed;
    border-radius: 50%; display: flex; align-items: center; justify-content: center;
    margin: 0 auto 24px; position: relative;
  }
  .claim-icon-pulse::after {
    content: ''; position: absolute; inset: 0; border-radius: 50%;
    border: 2px solid #7c3aed; animation: pulse 2s infinite;
  }

  .claim-modal-body h2 { font-size: 1.5rem; color: #0f172a; margin-bottom: 12px; font-weight: 800; }
  .claim-modal-body p { color: #475569; font-size: 0.95rem; line-height: 1.6; }
  .claim-highlight { color: #7c3aed; font-weight: 800; }

  .claim-preview-list {
    background: #f8fafc; border-radius: 12px; padding: 12px;
    margin: 20px 0; text-align: left; border: 1px solid #e2e8f0;
  }
  .claim-mini-card {
    display: flex; align-items: center; gap: 8px; font-size: 0.8rem;
    color: #64748b; margin-bottom: 6px; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis;
  }
  .claim-more { font-size: 0.75rem; color: #94a3b8; font-style: italic; padding-left: 22px; }

  .claim-modal-actions { display: grid; grid-template-columns: 1fr 1.5fr; gap: 12px; margin-top: 32px; }
  .btn-ignore { 
    background: white; border: 1px solid #e2e8f0; color: #64748b;
    padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer;
  }
  .btn-claim-now {
    background: #0f172a; color: white; border: none; padding: 12px;
    border-radius: 12px; font-weight: 700; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;
  }
  .btn-claim-now:hover { background: #1e293b; transform: scale(1.02); }

  @keyframes pulse {
    0% { transform: scale(1); opacity: 0.5; }
    100% { transform: scale(1.5); opacity: 0; }
  }
  @keyframes shimmer {
    0% { background-position: 100% 0%; }
    100% { background-position: -100% 0%; }
  }
  @keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* === CONFIRMATION MODAL STYLES === */
  .confirm-modal-backdrop {
    position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7);
    backdrop-filter: blur(4px); display: flex; align-items: center;
    justify-content: center; z-index: 4000; animation: fadeIn 0.2s ease;
  }
  .confirm-modal-card {
    background: white; width: 400px; border-radius: 20px; padding: 32px;
    text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
    animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .confirm-icon-area {
    width: 64px; height: 64px; border-radius: 50%; display: flex;
    align-items: center; justify-content: center; margin: 0 auto 20px;
  }
  .confirm-icon-area.delete { background: #fef2f2; color: #ef4444; }
  .confirm-icon-area.retract { background: #fffbeb; color: #d97706; }

  .confirm-content h3 { font-size: 1.3rem; color: #0f172a; margin: 0 0 8px; font-weight: 800; }
  .confirm-content p { font-size: 0.9rem; color: #64748b; line-height: 1.5; margin: 0; }
  .confirm-content strong { color: #1e293b; font-weight: 700; }

  .confirm-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 28px; }
  .btn-cancel { 
    background: #f1f5f9; border: none; color: #475569; 
    padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer; transition: 0.2s;
  }
  .btn-cancel:hover { background: #e2e8f0; }

  .btn-confirm-exec { 
    border: none; color: white; padding: 12px; border-radius: 12px; 
    font-weight: 700; cursor: pointer; transition: 0.2s; 
  }
  .btn-confirm-exec.delete { background: #ef4444; }
  .btn-confirm-exec.delete:hover { background: #dc2626; transform: scale(1.02); }
  .btn-confirm-exec.retract { background: #d97706; }
  .btn-confirm-exec.retract:hover { background: #b45309; transform: scale(1.02); }

  /* RESPONSIVE */
  @media (max-width: 768px) {
    .karya-header { flex-direction: column; align-items: flex-start; gap: 16px; }
    .control-bar { flex-direction: column; align-items: stretch; }
    .search-box { width: 100%; }
    .custom-tabs { overflow-x: auto; white-space: nowrap; }
    .doc-item-card { flex-direction: column; }
    .doc-strip { width: 100%; height: 6px; }
    .doc-actions { border-left: none; border-top: 1px solid #e2e8f0; flex-direction: row; flex-wrap: wrap; }
    .action-row-split { flex-direction: column; }
    .btn-action { flex: 1; }
    .form-row-edit { grid-template-columns: 1fr; }
  }
`;

export default KaryaSaya;