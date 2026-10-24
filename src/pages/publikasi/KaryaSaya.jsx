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
import { notify, confirmAsync } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { styleSheet } from './KaryaSaya.styles';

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
      notify("Gagal memuat daftar karya Anda: " + error.message + ". Coba muat ulang halaman.");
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
      notify(`Berhasil mengklaim ${claimableDocs.length} karya tulis!`);
    } catch (err) { notify("Gagal mengklaim: " + err.message); }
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
      notify("Gagal memproses: " + error.message);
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
      if (!editForm.judul || !editForm.abstrak) return notify("Judul dan Abstrak tidak boleh kosong!");

      // Karya yang sudah 'approved' sudah tampil di halaman publik. Mengedit judul/abstrak/dll
      // tanpa verifikasi ulang berarti konten publik berubah diam-diam. Jadi edit pada dokumen
      // approved WAJIB dikembalikan ke status 'pending' agar direview ulang oleh admin, dan
      // mahasiswa harus mengonfirmasi dulu supaya tidak kaget karyanya balik ke antrean.
      const wasApproved = editModalData.status === 'approved';
      if (wasApproved) {
          const confirmed = await confirmAsync(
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
          notify(wasApproved
              ? "Detail karya berhasil diperbarui dan dikirim ulang untuk verifikasi admin (status: Pending)."
              : "Detail karya berhasil diperbarui!");
          setEditModalData(null);
      } catch (err) { notify("Gagal menyimpan perubahan: " + err.message); }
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
                <input maxLength={300} type="text" placeholder="Cari judul..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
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
                          <button aria-label="Hapus" onClick={() => triggerDelete(docItem.id, docItem.judul)} className="btn-action danger"><Trash2 size={16}/></button>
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
                      <button aria-label="Tutup" onClick={() => setEditModalData(null)} className="btn-close-modal"><X size={20}/></button>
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
                          <input maxLength={300} type="text" className="input-text" value={editForm.kata_kunci_str} onChange={e => setEditForm({...editForm, kata_kunci_str: e.target.value})} />
                      </div>
                      <div className="form-row-edit">
                          <div className="form-group">
                              <label>DOI / Link Jurnal Asli</label>
                              <input maxLength={500} type="url" className="input-text" value={editForm.doi} onChange={e => setEditForm({...editForm, doi: e.target.value})} />
                          </div>
                          <div className="form-group">
                              <label>Link Dataset / Source Code</label>
                              <input maxLength={500} type="url" className="input-text" value={editForm.dataset_link} onChange={e => setEditForm({...editForm, dataset_link: e.target.value})} />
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
                                  <input maxLength={300} type="text" className={`input-text ${idx === 0 ? 'readonly-modal' : ''}`} placeholder="Nama" value={p.nama} disabled={idx===0} onChange={e => handleEditArrayChange('penulis', idx, 'nama', e.target.value)} />
                                  <input maxLength={300} type="text" className="input-text" placeholder="NIM" style={{width:'100px'}} value={p.nim} onChange={e => handleEditArrayChange('penulis', idx, 'nim', e.target.value)} />
                                  <select className="input-text" style={{width:'130px'}} value={p.peran} onChange={e => handleEditArrayChange('penulis', idx, 'peran', e.target.value)}>
                                      <option value="Penulis Utama">Utama</option>
                                      <option value="Anggota">Anggota</option>
                                      <option value="Co-Author">Co-Author</option>
                                  </select>
                                  {idx > 0 && <button aria-label="Hapus" type="button" onClick={() => removeEditArrayItem('penulis', idx)} className="btn-del-mini"><X size={16}/></button>}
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
                                  <input maxLength={300} type="text" className="input-text" placeholder="Nama Lengkap & Gelar Dosen" value={k.nama} onChange={e => handleEditArrayChange('kontributor', idx, 'nama', e.target.value)} />
                                  <select className="input-text" style={{width:'130px'}} value={k.peran} onChange={e => handleEditArrayChange('kontributor', idx, 'peran', e.target.value)}>
                                      <option>Pembimbing 1</option><option>Pembimbing 2</option><option>Reviewer</option>
                                  </select>
                                  <button aria-label="Hapus" type="button" onClick={() => removeEditArrayItem('kontributor', idx)} className="btn-del-mini"><X size={16}/></button>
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
                  <img loading="lazy" decoding="async" src={logo} alt="Logo" className="kop-logo" />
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
                      <img loading="lazy" decoding="async" src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + "/publikasi/" + printData.submission_id)}`} alt="QR" />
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
                  <img loading="lazy" decoding="async" src={logo} alt="Logo" className="kop-logo" />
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
                    <img loading="lazy" decoding="async" src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + "/publikasi/" + printData.submission_id)}`} alt="QR" />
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

      <InlineCss css={styleSheet} />
    </div>
  );
};

// --- CSS STYLESHEET ---

export default KaryaSaya;