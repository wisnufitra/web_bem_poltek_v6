import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db, auth } from "../../firebase/firebaseConfig";
import { QRCodeSVG } from 'qrcode.react';
import { collection, query, where, onSnapshot, writeBatch, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { Link } from "react-router-dom";
import { useAdmin } from '../../layouts/AdminLayout'; 
import {
  BookOpen,
  GraduationCap,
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
import { useI18n } from '../../i18n/I18nProvider';
import { rich } from '../../utils/richText';
import InlineCss from '../../components/common/InlineCss';
import { styleSheet } from './KaryaSaya.styles';
import ScholarClaimModal, { canClaimScholar } from '../../components/publikasi/ScholarClaim';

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
  const { t, formatDate } = useI18n();
  // Pemuat data (efek di bawah) tidak boleh dipasang ulang ketika bahasa berganti, jadi galatnya memakai `t` terbaru lewat ref.
  const tRef = useRef(t);
  useEffect(() => { tRef.current = t; }, [t]);
  const { profil } = useAdmin();
  // Dokumen profil lama bisa tidak punya kolom `uid` (sama seperti lonceng notifikasi di AdminLayout): jatuh ke akun yang sedang masuk.
  // Tanpa ini halaman terjebak di spinner selamanya. Dependensi efek memakai nilai primitif ini (bukan objek `profil`, yang
  // berganti identitas tiap dokumen profil berubah) supaya listener tidak dipasang ulang terus-menerus.
  const uid = profil?.uid || auth.currentUser?.uid;
  const emailAkun = auth.currentUser?.email || profil?.email;

  const [myDocs, setMyDocs] = useState([]);
  const [claimableDocs, setClaimableDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);

  const [activeTab, setActiveTab] = useState('all'); 
  const [scholarDoc, setScholarDoc] = useState(null);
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

  const tahunDokumen = (v) => { const d = v?.toDate ? v.toDate() : (typeof v?.seconds === 'number' ? new Date(v.seconds * 1000) : new Date(v)); return isNaN(d) ? new Date().getFullYear() : d.getFullYear(); };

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
      
      // Tanggal lengkap tanpa jam (dokumen resmi: LoA & tanda terima)
      if (formatType === 'long-date') {
        return dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      }

      // Format Pendek untuk List UI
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
    if (!uid) { setLoading(false); return undefined; }
    const qMine = query(collection(db, "repository"), where("uploader_uid", "==", uid));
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
      notify(tRef.current('karya.my.loadFail'), 'error');
    });

    // Kueri klaim harus "terbukti" lolos firestore.rules: aturan baca karya tanpa pemilik mensyaratkan uploader_uid ==
    // 'anonymous_guest' DAN email_kontak == email terverifikasi di token, jadi kedua kondisi itu dipasang sebagai filter kueri.
    // (Kueri lama hanya memfilter email, selalu ditolak aturan untuk non-admin, sehingga fitur klaim tidak pernah jalan.)
    const qClaim = query(collection(db, "repository"), where("uploader_uid", "==", "anonymous_guest"), where("email_kontak", "==", emailAkun || ''));
    const unsubClaim = onSnapshot(qClaim, (snap) => {
      const dismissed = getDismissedClaimIds();
      const claimable = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(d => d.uploader_uid !== uid &&(d.uploader_uid === "anonymous_guest" || !d.uploader_uid))
        .filter(d => !dismissed.includes(d.id));
      setClaimableDocs(claimable);
      // Jika ditemukan dan belum pernah ditolak/diklaim secara permanen
      if (claimable.length > 0) setShowClaimModal(true);
    }, (error) => {
      // Bukan error fatal (fitur klaim bersifat pelengkap), cukup log ke console
      console.error("Gagal memeriksa karya yang bisa diklaim:", error);
    });

    return () => { unsubMine(); unsubClaim(); };
  }, [uid, emailAkun]);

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

    // `gelar` berisi KUNCI kamus (diterjemahkan saat render), bukan teks.
    let gelar = "karya.my.rankNovice"; let iconGelar = <Shield size={16}/>; let colorGelar = "#64748b";
    if (approved >= 5) { gelar = "karya.my.rankTop"; iconGelar = <Award size={16}/>; colorGelar = "#f59e0b"; }
    else if (approved >= 1) { gelar = "karya.my.rankActive"; iconGelar = <BookOpen size={16}/>; colorGelar = "#2563eb"; }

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
      claimableDocs.forEach(docItem => { batch.update(doc(db, "repository", docItem.id), { uploader_uid: uid }); });
      await batch.commit();
      notify(t('karya.my.claimOk', { n: claimableDocs.length }), 'success');
    } catch (err) { notify(t('karya.my.claimFail', { msg: err.message ?? '' }), 'error'); }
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
      notify(t('karya.my.actionFail', { msg: error.message ?? '' }), 'error');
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
      if (!editForm.judul || !editForm.abstrak) return notify(t('karya.my.titleAbstractRequired'), 'info');

      // Karya yang sudah 'approved' sudah tampil di halaman publik. Mengedit judul/abstrak/dll
      // tanpa verifikasi ulang berarti konten publik berubah diam-diam. Jadi edit pada dokumen
      // approved WAJIB dikembalikan ke status 'pending' agar direview ulang oleh admin, dan
      // mahasiswa harus mengonfirmasi dulu supaya tidak kaget karyanya balik ke antrean.
      const wasApproved = editModalData.status === 'approved';
      if (wasApproved) {
          // `danger` dinyatakan eksplisit (dulu dideteksi dari kata Indonesia pada teks) karena teks bisa berbahasa Inggris.
          const confirmed = await confirmAsync(t('karya.my.confirmReapprove'), {
              danger: false, title: t('karya.common.confirmTitle'), confirmLabel: t('karya.common.yes'), cancelLabel: t('karya.common.cancel'),
          });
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
              ? t('karya.my.updatedResubmitted')
              : t('karya.my.updated'), 'success');
          setEditModalData(null);
      } catch (err) { notify(t('karya.my.saveFail', { msg: err.message ?? '' }), 'error'); }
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
                  <h1 className="page-title">{profil?.namaTampilan || t('karya.my.portfolioFallback')}</h1>
                  <div className="gelar-badge" style={{color: stats.colorGelar, background: `${stats.colorGelar}15`, border: `1px solid ${stats.colorGelar}30`}}>
                      {stats.iconGelar} {t(stats.gelar)}
                  </div>
              </div>
          </div>
          <Link to="/admin/publikasi/submit" className="btn-upload-new">
            <FileText size={18}/> {t('karya.my.uploadNew')}
          </Link>
        </div>

        {/* STATS */}
        <div className="stats-grid">
          <div className="stat-card"><div className="icon-wrap blue"><BookOpen size={24}/></div><div><div className="stat-val">{stats.total}</div><div className="stat-lbl">{t('karya.my.statTotal')}</div></div></div>
          <div className="stat-card"><div className="icon-wrap green"><CheckCircle2 size={24}/></div><div><div className="stat-val">{stats.approved}</div><div className="stat-lbl">{t('karya.my.statPublished')}</div></div></div>
          <div className="stat-card"><div className="icon-wrap purple"><Eye size={24}/></div><div><div className="stat-val">{stats.views}</div><div className="stat-lbl">{t('karya.my.statReaders')}</div></div></div>
          <div className="stat-card"><div className="icon-wrap orange"><TrendingUp size={24}/></div><div><div className="stat-val">{stats.successRate}%</div><div className="stat-lbl">{t('karya.my.statSuccess')}</div></div></div>
        </div>

        {/* AUTO CLAIM BANNER */}
        {showClaimModal && claimableDocs.length > 0 && (
          <div className="claim-modal-backdrop">
              <div className="claim-modal-card">
                  <div className="claim-modal-shimmer"></div>
                  <button className="claim-close-x" onClick={dismissClaimModalPermanently} title={t('karya.my.claimDismissTitle')}><X size={20}/></button>

                  <div className="claim-modal-body">
                      <div className="claim-icon-pulse">
                          <Sparkles size={40} />
                      </div>

                      <h2>{t('karya.my.claimTitle')}</h2>
                      <p>
                          {/* Penanda kosong [[nama]][[/nama]]: nama pengguna tidak ikut diurai sebagai penanda; isi elemen tetap dipakai. */}
                          {rich(t('karya.my.claimBody', { n: claimableDocs.length }), {
                              nama: <strong>{profil.namaTampilan}</strong>,
                              hl: <span className="claim-highlight" />,
                          })}
                      </p>

                      <div className="claim-preview-list">
                          {claimableDocs.slice(0, 2).map(doc => (
                              <div key={doc.id} className="claim-mini-card">
                                  <FileText size={14} />
                                  <span>{doc.judul}</span>
                              </div>
                          ))}
                          {claimableDocs.length > 2 && <div className="claim-more">{t('karya.my.claimMore', { n: claimableDocs.length - 2 })}</div>}
                      </div>

                      <div className="claim-modal-actions">
                          <button className="btn-ignore" onClick={dismissClaimModalPermanently}>{t('karya.my.claimLater')}</button>
                          <button className="btn-claim-now" onClick={handleClaimDocs} disabled={claiming}>
                              {claiming ? <Loader2 className="spin" size={18}/> : <CheckCircle2 size={18}/>}
                              {claiming ? t('karya.my.processing') : t('karya.my.claimNow')}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

        {/* TABS & SEARCH */}
        <div className="control-bar">
            <div className="custom-tabs">
                <button className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>{t('karya.my.tabAll')}</button>
                <button className={`tab-btn ${activeTab === 'draft' ? 'active' : ''}`} onClick={() => setActiveTab('draft')}>{t('karya.my.tabDraft')}</button>
                <button className={`tab-btn ${activeTab === 'proses' ? 'active' : ''}`} onClick={() => setActiveTab('proses')}>{t('karya.my.tabProcess')}</button>
                <button className={`tab-btn ${activeTab === 'selesai' ? 'active' : ''}`} onClick={() => setActiveTab('selesai')}>{t('karya.my.tabPublished')}</button>
            </div>
            <div className="search-box">
                <Search size={18} className="icon-search"/>
                <input maxLength={300} type="text" placeholder={t('karya.my.searchPlaceholder')} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
        </div>

        {/* DOCS LIST */}
        <div className="docs-container">
          {filteredDocs.length === 0 ? (
            <div className="empty-state">
              <BookOpen size={48} color="#cbd5e1"/>
              <h4>{t('karya.my.emptyTitle')}</h4>
              <p>{t('karya.my.emptyDesc')}</p>
            </div>
          ) : (
            <div className="docs-list">
              {filteredDocs.map((docItem) => (
                <div key={docItem.id} className="doc-item-card">
                  
                  <div className={`doc-strip ${docItem.status}`}></div>
                  
                  <div className="doc-main-content">
                    <div className="doc-meta-top">
                      <span className="doc-type">{docItem.jenis_karya}</span>
                      <span className="doc-id">{t('karya.my.docId', { id: docItem.submission_id ?? '' })}</span>
                    </div>

                    <h4 className="doc-title">{docItem.judul || t('karya.my.untitledDraft')}</h4>
                    
                    <div className="doc-metrics">
                      <span className={`status-badge ${docItem.status}`}>
                        {docItem.status === 'approved' ? <CheckCircle2 size={14}/> : docItem.status === 'rejected' ? <AlertCircle size={14}/> : docItem.status === 'draft' ? <FileText size={14}/> : <Clock size={14}/>}
                        {docItem.status === 'pending' ? t('karya.my.statusVerifying') : docItem.status === 'rejected' ? t('karya.my.statusRejected') : docItem.status === 'approved' ? t('karya.my.statusPublished') : docItem.status === 'draft' ? t('karya.my.statusDraft') : docItem.status}
                      </span>

                      <span className="doc-date">{t('karya.my.submitDate', { date: formatDate(docItem.created_at, { day: 'numeric', month: 'short', year: 'numeric' }) || '-' })}</span>
                      {docItem.status === 'approved' && (docItem.approved_at || docItem.updated_at) && <span className="doc-date">{t('karya.my.approvedDate', { date: formatDate(docItem.approved_at || docItem.updated_at, { day: 'numeric', month: 'short', year: 'numeric' }) || '-' })}</span>}

                      {(docItem.status === 'approved' || docItem.views > 0) && (
                        <div className="metrics-counts">
                          <span title={t('karya.my.views')}><Eye size={14}/> {docItem.views || 0}</span>
                          <span title={t('karya.my.downloads')}><Download size={14}/> {docItem.downloads || 0}</span>
                        </div>
                      )}
                    </div>
                    {docItem.status === 'rejected' && docItem.rejection_reason && (
                        <div className="rejection-note">
                            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <strong>{t('karya.my.revisionNote')}</strong>
                                <p>{docItem.rejection_reason}</p>
                            </div>
                        </div>
                    )}
                  </div>

                  <div className="doc-actions">
                    {/* BUTTONS JIKA DRAFT/REJECTED */}
                    {(docItem.status === 'draft' || docItem.status === 'rejected') && (
                      <>
                          <Link to="/admin/publikasi/submit" state={{ editData: docItem }} className="btn-action edit"><FileText size={16}/> {t('karya.my.continueEdit')}</Link>
                          <button aria-label={t('karya.common.delete')} onClick={() => triggerDelete(docItem.id, docItem.judul)} className="btn-action danger"><Trash2 size={16}/></button>
                      </>
                    )}

                    {/* BUTTONS JIKA PENDING */}
                    {docItem.status === 'pending' && (
                      <>
                          <button onClick={() => handlePrint(docItem, 'receipt')} className="btn-action outline"><Printer size={16}/> {t('karya.my.printReceipt')}</button>
                          <button onClick={() => openEditModal(docItem)} className="btn-action edit"><Edit3 size={16}/> {t('karya.my.editMinor')}</button>
                          <button onClick={() => triggerRetract(docItem.id, docItem.judul)} className="btn-action warning">
                             <RotateCcw size={16}/> {t('karya.my.retract')}
                          </button>
                      </>
                    )}

                    {/* BUTTONS JIKA APPROVED (SEKARANG ADA 2 TOMBOL PRINT BERBEDA) */}
                    {docItem.status === 'approved' && (
                      <div className="action-stack-approved">
                        <button onClick={() => handlePrint(docItem, 'certificate')} className="btn-action loa full"><Award size={16}/> {t('karya.my.downloadLoa')}</button>
                        <button onClick={() => handlePrint(docItem, 'receipt')} className="btn-action outline full"><Printer size={16}/> {t('karya.my.downloadReceipt')}</button>
                        {canClaimScholar(docItem) && (
                          <button onClick={() => setScholarDoc(docItem)} className="btn-action outline full"><GraduationCap size={16}/> {t('karya.my.scholarBtn')}</button>
                        )}

                        <div className="action-row-split">
                            <Link to="/publikasi/kontak" className="btn-action outline split" title={t('karya.my.requestCorrection')} aria-label={t('karya.my.requestCorrection')}><Edit3 size={16}/></Link>
                            <Link to={`/publikasi/${encodeURIComponent(docItem.submission_id)}`} className="btn-action view split" title={t('karya.my.viewPublic')} aria-label={t('karya.my.viewPublicAria')}><ChevronRight size={18}/></Link>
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
                          <h3 style={{margin:0, color:'#0f172a'}}>{t('karya.my.editTitle')}</h3>
                          <p style={{margin:0, fontSize:'0.8rem', color:'#64748b'}}>{t('karya.my.editNote')}</p>
                      </div>
                      <button aria-label={t('karya.my.close')} onClick={() => setEditModalData(null)} className="btn-close-modal"><X size={20}/></button>
                  </div>
                  <div className="modal-body-edit">
                      <div className="form-group">
                          <label>{t('karya.my.fTitle')}</label>
                          <textarea className="input-text area-sm" value={editForm.judul} onChange={e => setEditForm({...editForm, judul: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>{t('karya.my.fAbstract')}</label>
                          <textarea className="input-text area-lg" value={editForm.abstrak} onChange={e => setEditForm({...editForm, abstrak: e.target.value})} />
                      </div>
                      <div className="form-group">
                          <label>{t('karya.my.fKeywords')}</label>
                          <input maxLength={300} type="text" className="input-text" value={editForm.kata_kunci_str} onChange={e => setEditForm({...editForm, kata_kunci_str: e.target.value})} />
                      </div>
                      <div className="form-row-edit">
                          <div className="form-group">
                              <label>{t('karya.my.fDoi')}</label>
                              <input maxLength={500} type="url" className="input-text" value={editForm.doi} onChange={e => setEditForm({...editForm, doi: e.target.value})} />
                          </div>
                          <div className="form-group">
                              <label>{t('karya.my.fDataset')}</label>
                              <input maxLength={500} type="url" className="input-text" value={editForm.dataset_link} onChange={e => setEditForm({...editForm, dataset_link: e.target.value})} />
                          </div>
                      </div>

                      <hr className="modal-divider" />
                      
                      <div className="form-group">
                          <label style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                              {t('karya.my.fAuthors')}
                              <button type="button" onClick={() => addEditArrayItem('penulis', {nama:'', nim:'', peran:'Anggota', linkedin:''})} className="btn-add-mini">
                                  <Plus size={14}/> {t('karya.my.add')}
                              </button>
                          </label>
                          {editForm.penulis.map((p, idx) => (
                              <div key={`penulis-${idx}`} className="dynamic-row-edit">
                                  <input maxLength={300} type="text" className={`input-text ${idx === 0 ? 'readonly-modal' : ''}`} placeholder={t('karya.my.phName')} value={p.nama} disabled={idx===0} onChange={e => handleEditArrayChange('penulis', idx, 'nama', e.target.value)} />
                                  <input maxLength={300} type="text" placeholder={t('karya.my.phNim')} aria-label={t('karya.my.phNim')} className="input-text input-w-nim" value={p.nim} onChange={e => handleEditArrayChange('penulis', idx, 'nim', e.target.value)} />
                                  <select className="input-text input-w-role" aria-label={t('karya.my.roleAria')} value={p.peran} onChange={e => handleEditArrayChange('penulis', idx, 'peran', e.target.value)}>
                                      <option value="Penulis Utama">{t('karya.my.roleMain')}</option>
                                      <option value="Anggota">{t('karya.my.roleMember')}</option>
                                      <option value="Co-Author">{t('karya.my.roleCoAuthor')}</option>
                                  </select>
                                  {idx > 0 && <button aria-label={t('karya.common.delete')} type="button" onClick={() => removeEditArrayItem('penulis', idx)} className="btn-del-mini"><X size={16}/></button>}
                              </div>
                          ))}
                      </div>

                      <div className="form-group">
                          <label style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                              {t('karya.my.fSupervisors')}
                              <button type="button" onClick={() => addEditArrayItem('kontributor', {nama:'', peran:'Pembimbing'})} className="btn-add-mini">
                                  <Plus size={14}/> {t('karya.my.add')}
                              </button>
                          </label>
                          {editForm.kontributor.map((k, idx) => (
                              <div key={`dosen-${idx}`} className="dynamic-row-edit">
                                  <input maxLength={300} type="text" className="input-text" placeholder={t('karya.my.phSupervisorName')} value={k.nama} onChange={e => handleEditArrayChange('kontributor', idx, 'nama', e.target.value)} />
                                  <select className="input-text input-w-role" aria-label={t('karya.my.supRoleAria')} value={k.peran} onChange={e => handleEditArrayChange('kontributor', idx, 'peran', e.target.value)}>
                                      <option value="Pembimbing 1">{t('karya.my.sup1')}</option><option value="Pembimbing 2">{t('karya.my.sup2')}</option><option value="Reviewer">{t('karya.my.reviewer')}</option>
                                  </select>
                                  <button aria-label={t('karya.common.delete')} type="button" onClick={() => removeEditArrayItem('kontributor', idx)} className="btn-del-mini"><X size={16}/></button>
                              </div>
                          ))}
                      </div>
                  </div>
                  <div className="modal-footer-edit">
                      <button onClick={() => setEditModalData(null)} className="btn-sec">{t('karya.common.cancel')}</button>
                      <button onClick={handleSaveEdit} disabled={savingEdit} className="btn-pri">
                          {savingEdit ? <Loader2 className="spin" size={16}/> : <Save size={16}/>} {t('karya.my.saveChanges')}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* ============================================================== */}
      {/* ================== AREA KHUSUS PRINT ========================= */}
      {/* ============================================================== */}
      {/* Modal Scholar HARUS di luar .print-only-area (display:none di layar) agar terlihat */}
      {scholarDoc && <ScholarClaimModal doc={scholarDoc} onClose={() => setScholarDoc(null)} />}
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
                    <p>Sistem Repositori Ilmiah Digital (Open Access)<br/>Jl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281</p>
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
                      {printData.prodi && <tr><td className="lbl">Program Studi</td><td className="val">{printData.prodi}</td></tr>}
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
                      <QRCodeSVG value={window.location.origin + "/publikasi/" + encodeURIComponent(printData.submission_id || '')} size={120} level="M" />
                      <span>Scan untuk Cek Status</span>
                      <span className="verify-url">{window.location.host}/publikasi/{printData.submission_id}</span>
                    </div>
                    <div className="sign-wrap">
                      <p>Sistem Otomatis Repositori<br/>{formatTanggalSafe(printData.created_at, 'long-date')}</p>
                      <div className="stamp-box receipt">SUBMITTED & RECORDED</div>
                      <p className="signer-name">BEM KM Poltek Nuklir</p>
                    </div>
                  </div>
                <p className="doc-note">Dokumen ini adalah bukti penyerahan naskah, bukan surat penerimaan. Keaslian dapat diperiksa dengan memindai kode QR atau membuka alamat di samping.</p>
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
                    <p>Sistem Repositori Ilmiah Digital (Open Access)<br/>Jl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281</p>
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
                    Nomor: {String(printData.submission_id || '').replace('repo.bem/', `BEM-PUB/${tahunDokumen(printData.approved_at || printData.updated_at)}/`)}
                  </p>
                </div>

                {/* 3. ISI SURAT & TABEL */}
                <div className="doc-body-content">
                  <p style={{marginBottom: '20px'}}>Tim Redaksi Repository Ilmiah BEM KM Poltek Nuklir, setelah melalui proses peninjauan kelengkapan administrasi dan akademik, dengan ini menyatakan bahwa naskah:</p>
                  
                  {/* Tabel dibuat persis sama gayanya dengan Receipt agar konsisten */}
                  <table className="doc-data-table">
                    <tbody>
                      <tr><td className="lbl">Judul Naskah</td><td className="val bold">{printData.judul}</td></tr>
                      <tr><td className="lbl">Nama Penulis</td><td className="val">{printData.penulis?.map(p => p.nim ? `${p.nama} (${p.nim})` : p.nama).join(', ')}</td></tr>
                      {printData.prodi && <tr><td className="lbl">Program Studi</td><td className="val">{printData.prodi}</td></tr>}
                      <tr><td className="lbl">Jenis Publikasi</td><td className="val">{printData.jenis_karya}</td></tr>
                      <tr><td className="lbl">Bidang Ilmu</td><td className="val">{printData.bidang}</td></tr>
                      <tr><td className="lbl">Tanggal Submit</td><td className="val">{formatTanggalSafe(printData.created_at, 'long-date')}</td></tr>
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
                <div className="doc-footer-grid" style={{ marginTop: '36px' }}>
                  <div className="qr-wrap">
                    <QRCodeSVG value={window.location.origin + "/publikasi/" + encodeURIComponent(printData.submission_id || '')} size={120} level="M" />
                    <span>Validasi Keaslian Dokumen</span>
                    <span className="verify-url">{window.location.host}/publikasi/{printData.submission_id}</span>
                  </div>
                  <div className="sign-wrap">
                    {/* TANGGAL PENGESAHAN asli (approved_at); karya lama tanpa field ini memakai updated_at */}
                    <p>Ditetapkan di Sleman<br/>Pada tanggal: {formatTanggalSafe(printData.approved_at || printData.updated_at, 'long-date')}</p>
                    
                    {/* Stempel Hijau Khas LoA */}
                    <div className="stamp-box verified">
                      <FileSignature size={28} style={{marginBottom:'5px'}}/>
                      <span>VERIFIED & PUBLISHED</span>
                    </div>
                    
                    <p className="signer-name"><strong>Admin Redaksi Repository</strong></p>
                  </div>
                </div>
                <p className="doc-note">Dokumen ini diterbitkan secara elektronik oleh sistem Repository BEM KM Poltek Nuklir dan sah tanpa tanda tangan basah. Keaslian dapat diperiksa dengan memindai kode QR atau membuka alamat tautan di bawahnya.</p>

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
                      <h3>{confirmModal.type === 'delete' ? t('karya.my.confirmDeleteTitle') : t('karya.my.confirmRetractTitle')}</h3>
                      <p>
                          {rich(
                            confirmModal.type === 'delete' ? t('karya.my.confirmDeleteBody') : t('karya.my.confirmRetractBody'),
                            { judul: <strong>"{confirmModal.title || t('karya.my.untitled')}"</strong> }
                          )}
                      </p>
                  </div>

                  <div className="confirm-actions">
                      <button className="btn-cancel" onClick={() => setConfirmModal({...confirmModal, show: false})}>{t('karya.common.cancel')}</button>
                      <button className={`btn-confirm-exec ${confirmModal.type}`} onClick={executeAction} disabled={savingEdit}>
                          {savingEdit ? <Loader2 className="spin" size={18}/> : (confirmModal.type === 'delete' ? t('karya.my.yesDelete') : t('karya.my.yesRetract'))}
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