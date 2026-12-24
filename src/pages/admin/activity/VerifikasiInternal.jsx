// src/pages/admin/activity/VerifikasiInternal.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react';

import { db } from '../../../firebase/firebaseConfig';
import { 
    collection, query, where, onSnapshot, doc, updateDoc, arrayUnion 
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { useAdmin } from '../../../layouts/AdminLayout';
import { useNavigate } from 'react-router-dom';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import {
  FileText,
  Search,
  Eye,
  DollarSign,
  PenTool,
  History,
  Calendar,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
  LayoutList,
  UploadCloud,
  MapPin,
  Lock,
  Send,
  X,
  ExternalLink,
  Briefcase,
  Filter,
  ArrowLeft,
  LockKeyhole,
} from 'lucide-react';
import { reportSnapshotError } from '../../../utils/snapshotError';
import InlineCss from '../../../components/common/InlineCss';
import { INLINE_CSS_1, INLINE_CSS_2, styles } from './VerifikasiInternal.styles';
import { Toast } from '../../../components/common/Toast';
import { ChatBubble, CommitteeInfo, DateSeparator, DispositionCard, DocumentViewer, ExternalFeedbackAlert, InternalFeedbackBoard, LpjAuditWidget, NextStepGuide, RevisionHistoryWidget, TimelineItem } from './VerifikasiInternal.parts';
import { periodeAktifDari } from '../../../utils/periode';
import { slotInternal, isPimpinan } from '../../../utils/jabatan';

const KUNCI_DATA = { ketua: 'ketua', sekretaris: 'sekjen', bendahara: 'bendahara' };

const VerifikasiInternal = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const navigate = useNavigate();
    const myAssignment = useMemo(() => activeRole || {}, [activeRole]);
    const periodeAktif = periodeAktifDari(sysConfig);
    
    // --- STATE ---
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDivisi, setFilterDivisi] = useState('ALL'); 
    const [activeTab, setActiveTab] = useState('WAITING'); 
    const [toast, setToast] = useState(null);
    
    // Modal & Action
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [modalTab, setModalTab] = useState('REVIEW'); 

    const [reviewNote, setReviewNote] = useState('');
    const [revisionFile, setRevisionFile] = useState(null); 
    const [isProcessing, setIsProcessing] = useState(false);
    
    // Chat State
    const [chatMsg, setChatMsg] = useState('');
    const chatEndRef = useRef(null);

    // --- METADATA ---
    const myOrgId = myAssignment.entity_id;
    const myOrgName = myAssignment.entity_name;

    // Peran dari utils/jabatan.js: hanya pemegang posisi Ketua/Sekretaris/Bendahara organisasi (bukan anggota divisi Keuangan atau
    // "Ketua Divisi"). Ketua/Wakil (pimpinan) boleh mengisi semua slot sekaligus untuk mempercepat keputusan. Kunci data tetap
    // ketua/sekjen/bendahara agar dokumen lama tetap terbaca.
    const slotSaya = useMemo(() => slotInternal(myAssignment), [myAssignment]);
    const sayaPimpinan = useMemo(() => isPimpinan(myAssignment), [myAssignment]);
    const myInternalRole = useMemo(() => {
        if (sayaPimpinan) return 'ketua';
        const [satu] = [...slotSaya];
        return satu ? KUNCI_DATA[satu] : null;
    }, [slotSaya, sayaPimpinan]);
    // Esc menutup modal detail (kecuali saat sedang menyimpan)
    useEffect(() => {
        if (!isModalOpen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !isProcessing) setIsModalOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isModalOpen, isProcessing]);

    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);
    const showToast = (message, type = 'success') => setToast({ message, type });

    useEffect(() => {
        // Akun tanpa organisasi: tidak ada yang dimuat. Dulu 'loading' dibiarkan true sehingga halaman macet di spinner selamanya
        // dan layar 'Akses Ditolak' di bawah tidak pernah tampil.
        if (!myOrgId) { setLoading(false); return; }
        const q = query(collection(db, 'activity_proposals'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif));
        const unsub = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => {
                const data = doc.data();
                return { id: doc.id, ...data, taskType: (data.status === 'COMPLETED' || data.reporting?.status === 'WAITING_REVIEW') ? 'LPJ' : 'PROPOSAL' };
            });
            list.sort((a, b) => new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0));
            setProposals(list);
            
            // Realtime update modal tanpa memasang ulang listener (dulu tiap buka/tutup modal = berlangganan ulang)
            setSelectedItem(prev => (prev ? (list.find(p => p.id === prev.id) || prev) : prev));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/admin/activity/VerifikasiInternal'); setLoading(false); });
        return () => unsub();
    }, [myOrgId, periodeAktif]);

    const filteredList = useMemo(() => {
        return proposals.filter(p => {
            const matchSearch = (p.activityName || "").toLowerCase().includes(searchTerm.toLowerCase());
            const matchDiv = filterDivisi === 'ALL' || p.divisionName === filterDivisi;
            
            const isWaitingInternal = p.status?.includes('WAITING_INTERNAL');
            const isRevisionInternal = p.status?.includes('REVISION_INTERNAL');
            const isWaitingLPJ = p.reporting?.status?.includes('WAITING');
            
            if (activeTab === 'WAITING') {
                return matchSearch && matchDiv && (isWaitingInternal || isRevisionInternal || isWaitingLPJ);
            }
            if (activeTab === 'HISTORY') {
                const isPassedInternal = !isWaitingInternal && !isRevisionInternal && !isWaitingLPJ;
                return matchSearch && matchDiv && isPassedInternal;
            }
            return false;
        });
    }, [proposals, searchTerm, filterDivisi, activeTab]);

    const uniqueDivisions = useMemo(() => [...new Set(proposals.map(p => p.divisionName))], [proposals]);

    const handleOpenReview = (item) => {
        setSelectedItem(item);
        setReviewNote('');
        setRevisionFile(null);
        setModalTab('REVIEW'); 
        setIsModalOpen(true);
    };

    // --- LOGIC REVIEW ---
    const submitReviewAction = async (decision) => {
        if (!myInternalRole) return showToast('Akses ditolak: jabatan Anda tidak dikenali sebagai Ketua, Sekretaris, atau Bendahara.', 'error');
        if (decision === 'REJECTED' && !reviewNote.trim()) return showToast('Wajib memberikan catatan revisi.', 'error');
        
        setIsProcessing(true);
        try {
            const docRef = doc(db, 'activity_proposals', selectedItem.id);
            const now = new Date().toISOString();
            let updates = {};
            let actionLabel = "";
            let attachmentUrl = null;

            if (revisionFile && decision === 'REJECTED') {
                const folder = [periodeAktif.replace('/','-'), myOrgName, "Admin_Review", selectedItem.activityName];
                attachmentUrl = await uploadToGoogleDrive(revisionFile, folder);
            }

            // Ketua/Wakil menyetujui = mengisi semua slot yang belum disetujui (atas nama bawahan, tercatat sebagai keputusan pimpinan);
            // menolak = hanya slot Ketua. Peran lain hanya slotnya sendiri.
            const olehPimpinan = sayaPimpinan;
            const pimpinanCatatan = olehPimpinan ? `[Keputusan pimpinan: ${profil.namaTampilan || 'Ketua/Wakil'}] ` : '';
            const catatanSimpan = pimpinanCatatan + reviewNote;
            const kunciDitulis = olehPimpinan ? (decision === 'APPROVED' ? ['ketua', 'sekjen', 'bendahara'] : ['ketua']) : [myInternalRole];

            if (selectedItem.taskType === 'PROPOSAL') {
                const latestApprovals = { ...selectedItem.approvals?.internal };
                kunciDitulis.forEach((k) => {
                    updates[`approvals.internal.${k}.status`] = decision;
                    updates[`approvals.internal.${k}.date`] = now;
                    updates[`approvals.internal.${k}.note`] = catatanSimpan;
                    if (olehPimpinan) updates[`approvals.internal.${k}.byPimpinan`] = profil.namaTampilan || true;
                    latestApprovals[k] = { status: decision };
                });

                const rolesToCheck = ['ketua', 'sekjen', 'bendahara'];
                const hasAnyRejection = rolesToCheck.some(r => latestApprovals[r]?.status === 'REJECTED');
                const isAllApproved = rolesToCheck.every(r => latestApprovals[r]?.status === 'APPROVED');

                if (hasAnyRejection) {
                    updates.status = 'REVISION_INTERNAL';
                    actionLabel = decision === 'REJECTED' ? "REJECT_PROPOSAL" : "APPROVE_PARTIAL_STILL_REVISION";
                } else if (isAllApproved) {
                    updates.status = 'WAITING_KM'; 
                    actionLabel = "INTERNAL_APPROVED_WAITING_KM";
                } else {
                    updates.status = 'WAITING_INTERNAL';
                    actionLabel = "APPROVE_PROPOSAL_PARTIAL";
                }
            } else {
                // --- LOGIKA BARU: LPJ KOLEKTIF (3 ORANG) ---
                
                // 1. Simpan keputusan individu ke dalam object 'reporting.approvals'
                // Kita pakai struktur data baru di dalam reporting agar tidak menimpa approval proposal
                // 2. Ambil data approval LPJ saat ini untuk pengecekan
                const currentLpjApprovals = selectedItem.reporting?.approvals || {};
                const latestLpjApprovals = { ...currentLpjApprovals };
                kunciDitulis.forEach((k) => {
                    updates[`reporting.approvals.${k}.status`] = decision;
                    updates[`reporting.approvals.${k}.date`] = now;
                    updates[`reporting.approvals.${k}.note`] = catatanSimpan;
                    if (olehPimpinan) updates[`reporting.approvals.${k}.byPimpinan`] = profil.namaTampilan || true;
                    latestLpjApprovals[k] = { status: decision };
                });

                const rolesToCheck = ['ketua', 'sekjen', 'bendahara'];
                const hasAnyRejection = rolesToCheck.some(r => latestLpjApprovals[r]?.status === 'REJECTED');
                const isAllApproved = rolesToCheck.every(r => latestLpjApprovals[r]?.status === 'APPROVED');

                // 3. Tentukan Status Akhir LPJ
                if (hasAnyRejection) {
                    updates['reporting.status'] = 'REVISION_LPJ'; // Ada yang nolak -> Revisi
                    actionLabel = "REJECT_LPJ";
                } else if (isAllApproved) {
                    updates['reporting.status'] = 'APPROVED_INTERNAL'; 
                    updates.status = 'WAITING_KM_LPJ'; // Semua setuju -> Lanjut Eksternal
                    actionLabel = "APPROVE_LPJ_INTERNAL_FINAL";
                } else {
                    updates['reporting.status'] = 'WAITING_REVIEW'; // Masih ada yang belum vote -> Menunggu
                    actionLabel = "APPROVE_LPJ_PARTIAL";
                }
                
                updates['reporting.notesFromAdmin'] = reviewNote; // Catatan umum terakhir
            }

            await updateDoc(docRef, {
                ...updates, 
                lastUpdated: now,
                history: arrayUnion({
                    action: actionLabel, 
                    actor: profil.namaTampilan, 
                    role: myInternalRole.toUpperCase(), 
                    timestamp: now, 
                    note: reviewNote, 
                    attachmentUrl: attachmentUrl
                })
            });

            if (updates.status === 'WAITING_KM' || updates.status === 'WAITING_KM_LPJ') {
                const payloadData = {
                    nama_org: myOrgName,
                    nama_proker: selectedItem.activityName,
                    wa_pj_kegiatan: selectedItem.wa_pj_kegiatan || null, // Diambil jika form proker sdh diset
                    link_portal: window.location.origin
                };
                
                // Panggil fungsi API secara asynchronous (tidak memblokir UI)
                sendWaNotification('MASUK_EKSTERNAL', myOrgId, payloadData)
                    .then(res => console.log("Notif Masuk Eksternal WA status:", res))
                    .catch(err => console.error("Gagal kirim WA:", err));
            }
            // 👆 AKHIR BLOK KODE NOTIFIKASI WA 👆

            showToast('Keputusan berhasil disimpan.');
            setIsModalOpen(false);
        } catch (e) { console.error(e); showToast(e?.code === 'permission-denied' ? 'Akun Anda tidak berwenang menyimpan keputusan ini (ditolak aturan basis data).' : 'Gagal menyimpan keputusan. Periksa koneksi lalu coba lagi.', 'error'); } 
        finally { setIsProcessing(false); }
    };

    const sendComment = async () => {
        if (!chatMsg.trim() || !selectedItem) return;

        // [LOGIC BARU] Tentukan Label Jabatan yang Bagus
        let positionLabel = isMaster ? 'MASTER' : 'Verifikator';
        if (myInternalRole === 'ketua') positionLabel = 'KETUA BEM/DPM';
        if (myInternalRole === 'sekjen') positionLabel = 'SEKRETARIS JENDERAL';
        if (myInternalRole === 'bendahara') positionLabel = 'BENDAHARA UMUM';

        const newComment = {
            id: Date.now().toString(),
            text: chatMsg,
            sender: profil.namaTampilan,
            role: (myInternalRole || 'master').toUpperCase(), // Role system (untuk logic warna)
            position: positionLabel, // [BARU] Role Display (untuk ditampilkan di UI)
            timestamp: new Date().toISOString()
        };
        
        // Optimistic Update
        setSelectedItem(prev => ({...prev, comments: [...(prev.comments||[]), newComment]}));
        setChatMsg('');

        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), { 
                comments: arrayUnion(newComment) 
            });
        } catch (e) { showToast('Gagal mengirim pesan.', 'error'); }
    };

    const comments = useMemo(() => selectedItem?.comments || [], [selectedItem?.comments]);
    useEffect(() => { if (modalTab === 'DISKUSI') chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [comments, modalTab]);

    // Helpers
    const groupedComments = useMemo(() => {
        const groups = [];
        let lastDate = '';
        comments.forEach(c => {
            const dateStr = new Date(c.timestamp).toDateString();
            if (dateStr !== lastDate) { groups.push({ type: 'separator', date: c.timestamp }); lastDate = dateStr; }
            groups.push({ type: 'msg', data: c });
        });
        return groups;
    }, [comments]);

    const renderStatusDot = (status) => {
        const color = status === 'APPROVED' ? '#16A34A' : (status === 'REJECTED' ? '#DC2626' : '#E2E8F0');
        return <div style={{width:8, height:8, borderRadius:'50%', background:color, display:'inline-block', marginRight:6}} title={status === 'APPROVED' ? 'Disetujui' : status === 'REJECTED' ? 'Ditolak / revisi' : 'Menunggu'}></div>;
    };

    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    // --- GATE AKSES HALAMAN ---
    // Hanya Ketua, Sekjen, atau Bendahara organisasi ini (atau Master) yang boleh melihat
    // konten halaman ini. Anggota biasa TIDAK boleh melihat data proposal/LPJ divisi lain
    // di organisasi yang sama walau hanya lewat URL langsung.
    const isMaster = profil?.role_global === 'master';
    if (!myInternalRole && !isMaster) {
        return (
            <div className="access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="denied-card">
                    <div className="icon-wrap-denied"><LockKeyhole size={40} color="#ef4444" /></div>
                    <h2>Akses Ditolak</h2>
                    <p style={{color: '#64748b', lineHeight: 1.6}}>Hanya Ketua, Sekretaris/Sekjen, atau Bendahara organisasi ini yang dapat mengakses verifikasi internal.</p>
                    <button className="ab-btn" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali ke Dashboard</button>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <InlineCss css={INLINE_CSS_2} />

            <header style={styles.header}>
                <div>
                    <h1 style={styles.title}>Verifikasi Internal</h1>
                    <p style={styles.subtitle}>Portal Persetujuan Pengurus Inti • <strong>{myOrgName}</strong></p>
                </div>
                <div style={styles.roleBadge}>
                    <ShieldCheck size={18}/> <span>{sayaPimpinan ? 'PIMPINAN' : (myInternalRole?.toUpperCase() || 'OBSERVER')}</span>
                </div>
            </header>

            <div style={styles.controlBar}>
                <div style={styles.tabs}>
                    <button onClick={()=>setActiveTab('WAITING')} style={activeTab === 'WAITING' ? styles.tabActive : styles.tab}>
                        <LayoutList size={16}/> Tugas Masuk
                        {filteredList.length > 0 && activeTab === 'WAITING' && <span style={styles.badgeCount}>{filteredList.length}</span>}
                    </button>
                    <button onClick={()=>setActiveTab('HISTORY')} style={activeTab === 'HISTORY' ? styles.tabActive : styles.tab}>
                        <History size={16}/> Riwayat Arsip
                    </button>
                </div>
                <div style={styles.filters}>
                    <div style={styles.searchWrap}>
                        <Search size={16} color="#94A3B8"/>
                        <input maxLength={300} aria-label="Cari nama kegiatan" placeholder="Cari nama kegiatan..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} style={styles.searchInput}/>
                    </div>
                    <div style={styles.filterWrap}>
                        <Filter size={16} color="#64748B"/>
                        <select aria-label="Saring menurut divisi" value={filterDivisi} onChange={e=>setFilterDivisi(e.target.value)} style={styles.select}>
                            <option value="ALL">Semua Divisi</option>
                            {uniqueDivisions.map(d=><option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            <div style={styles.tableCard}>
                <div style={{overflowX: 'auto'}}>
                <table className="modern-table">
                    <thead>
                        <tr>
                            <th style={{width:'35%'}}>Kegiatan & Divisi</th>
                            <th style={{width:'20%'}}>Jadwal & Anggaran</th>
                            <th style={{width:'25%'}}>Status Persetujuan</th>
                            <th style={{textAlign:'center'}}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredList.length === 0 ? (
                            <tr><td colSpan={4} style={styles.emptyRow}>Tidak ada data yang sesuai filter.</td></tr>
                        ) : filteredList.map(item => (
                            <tr key={item.id}>
                                <td>
                                    <div style={{display:'flex', gap:8, marginBottom:6}}>
                                        <span style={item.taskType === 'LPJ' ? styles.tagLPJ : styles.tagProp}>{item.taskType}</span>
                                        <span style={styles.tagDiv}><Briefcase size={10}/> {item.divisionName}</span>
                                    </div>
                                    <div style={styles.rowTitle}>{item.activityName}</div>
                                </td>
                                <td>
                                    <div style={styles.metaInfo}>
                                        <Calendar size={14}/> 
                                        {item.dateDisplay || (item.lastUpdated ? new Date(item.lastUpdated).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-')}
                                    </div>
                                    <div style={styles.metaInfo}><DollarSign size={14}/> {formatRp(item.budgetRequested)}</div>
                                </td>
                                <td>
                                    <div style={styles.trackerGrid}>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.ketua?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.ketua?.status)} Ketua</div>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.sekjen?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.sekjen?.status)} Sekretaris</div>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.bendahara?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.bendahara?.status)} Bendahara</div>
                                    </div>
                                    {item.status === 'WAITING_KM' && (
                                        <div style={styles.statusExternal}><ExternalLink size={12}/> Menunggu Eksternal</div>
                                    )}
                                </td>
                                <td style={{textAlign:'center'}}>
                                    <button onClick={() => handleOpenReview(item)} style={styles.btnAction}>
                                        {activeTab === 'WAITING' ? <PenTool size={14}/> : <Eye size={14}/>}
                                        {activeTab === 'WAITING' ? 'Periksa' : 'Detail'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </div>
            </div>

            {/* --- MODAL DETAIL --- */}
            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent} className="vi-modal" role="dialog" aria-modal="true" aria-label={selectedItem.activityName}>
                        <div style={styles.modalHeader}>
                            <div>
                                <h2 style={styles.modalTitle}>{selectedItem.activityName}</h2>
                                <p style={styles.modalSub}>
                                    <span style={{color: selectedItem.taskType === 'LPJ' ? '#DB2777' : '#2563EB', fontWeight: 600}}>{selectedItem.taskType}</span> • {selectedItem.divisionName}
                                </p>
                            </div>
                            <button aria-label="Tutup" onClick={()=>setIsModalOpen(false)} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>

                        <div style={styles.tabContainer} className="vi-tabs">
                            <button onClick={()=>setModalTab('INFO')} style={modalTab === 'INFO' ? styles.tabActive : styles.tab}>Info & RAB</button>
                            <button onClick={()=>setModalTab('REVIEW')} style={modalTab === 'REVIEW' ? styles.tabActive : styles.tab}>Review Dokumen</button>
                            <button onClick={()=>setModalTab('DISKUSI')} style={modalTab === 'DISKUSI' ? styles.tabActive : styles.tab}>
                                Diskusi {comments.length > 0 && <span style={styles.badge}>{comments.length}</span>}
                            </button>
                            
                            {/* [BARU] Tab Disposisi */}
                            <button 
                                onClick={()=>setModalTab('DISPOSISI')} 
                                disabled={!selectedItem.dispositionDocuments?.length} // Disable jika belum ada file
                                style={modalTab === 'DISPOSISI' ? styles.tabActive : (!selectedItem.dispositionDocuments?.length ? styles.tabDisabled : styles.tab)}
                            >
                                Disposisi {selectedItem.dispositionDocuments?.length > 0 && <Lock size={12} style={{display:'none'}}/>} 
                                {!selectedItem.dispositionDocuments?.length && <Lock size={12} color="#94A3B8"/>}
                            </button>

                            <button onClick={()=>setModalTab('HISTORY')} style={modalTab === 'HISTORY' ? styles.tabActive : styles.tab}>Audit Trail</button>
                        </div>

                        <div style={styles.modalBody} className="vi-modal-body">
                            
                            {/* TAB: REVIEW & DECISION (DEFAULT) */}
                            {modalTab === 'REVIEW' && (
                                <div style={{display:'flex', flexDirection:'column', gap: 24}}>

                                    <ExternalFeedbackAlert history={selectedItem.history} status={selectedItem.status} />
                                    
                                    {/* 1. KHUSUS LPJ: WIDGET AUDIT KEUANGAN */}
                                    {selectedItem.taskType === 'LPJ' && (
                                        <LpjAuditWidget 
                                            budgetPlan={selectedItem.budgetRequested} 
                                            budgetReal={selectedItem.reporting?.realizedBudget} 
                                        />
                                    )}

                                    {/* 2. DASHBOARD STATUS KOLEKTIF */}
                                    <div>
                                        <h4 style={styles.sectionTitle}>Status Persetujuan Rekan Kerja</h4>
                                        <InternalFeedbackBoard 
                                            approvals={selectedItem.approvals} 
                                            reportingApprovals={selectedItem.reporting?.approvals} // Kirim data approval LPJ
                                            taskType={selectedItem.taskType} // Kirim jenis tugas (PROPOSAL / LPJ)
                                        />
                                    </div>

                                    <div className="vi-review-grid" style={{display:'grid', gridTemplateColumns:'1.2fr 1fr', gap:24}}>
                                        
                                        {/* KOLOM KIRI: DOKUMEN */}
                                        <div>
                                            <h4 style={styles.sectionTitle}>
                                                <FileText size={18} color="#2563EB"/> 
                                                {selectedItem.taskType === 'LPJ' ? 'Kelengkapan Laporan' : 'Dokumen Proposal'}
                                            </h4>
                                            <div style={styles.docList}>
                                                {/* Referensi Proposal (Khusus LPJ) */}
                                                {selectedItem.taskType === 'LPJ' && (
                                                    <div style={{marginBottom: 16}}>
                                                        <div style={{fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8, textTransform:'uppercase'}}>Referensi (Proposal Disetujui)</div>
                                                        {selectedItem.documents?.map((d, i) => (
                                                            d.currentFile && <DocumentViewer key={`ref-${i}`} doc={{...d, type: 'REFERENSI'}} />
                                                        ))}
                                                    </div>
                                                )}
                                                
                                                {/* List Dokumen Utama */}
                                                <div style={{fontSize:'0.75rem', fontWeight:700, color:'#64748B', marginBottom:8, textTransform:'uppercase'}}>
                                                    {selectedItem.taskType === 'LPJ' ? 'Dokumen LPJ Masuk' : 'File Proposal'}
                                                </div>

                                                {selectedItem.taskType === 'PROPOSAL' && selectedItem.documents?.map((d, i) => (
                                                    <DocumentViewer key={i} doc={d} />
                                                ))}

                                                {selectedItem.taskType === 'LPJ' && selectedItem.reporting?.documents?.map((d, i) => (
                                                    <DocumentViewer key={`lpj-doc-${i}`} doc={d} />
                                                ))}
                                            </div>
                                        </div>
                                        
                                        {/* KOLOM KANAN: FORM KEPUTUSAN SAYA */}
                                        <div>
                                            
                                            {/* [BARU] Widget Riwayat Revisi - Ditaruh disini agar terlihat saat mau review */}
                                            <RevisionHistoryWidget history={selectedItem.history} />

                                            <div style={styles.actionCard}>
                                                <h4 style={styles.sectionTitle}>Keputusan Saya</h4>
                                                
                                                {/* Status Badge */}
                                                <div style={{marginBottom:16, padding:12, borderRadius:8, background: (selectedItem.status || '').includes('REVISION') ? '#FEF2F2' : '#F0F9FF', border: `1px solid ${(selectedItem.status || '').includes('REVISION') ? '#FECACA' : '#BAE6FD'}`}}>
                                                    <div style={{fontSize:'0.7rem', fontWeight:700, color: (selectedItem.status || '').includes('REVISION') ? '#991B1B' : '#1E3A8A', textTransform:'uppercase'}}>STATUS DOKUMEN</div>
                                                    <div style={{fontWeight:700, fontSize:'1rem'}}>{(selectedItem.status || 'DRAFT').replace(/_/g, ' ')}</div>
                                                </div>

                                                {/* Form Keputusan */}
                                                {selectedItem.status === 'WAITING_KM' || selectedItem.status === 'WAITING_KM_LPJ' || selectedItem.status === 'APPROVED' || selectedItem.status === 'DONE' ? (
                                                    <div style={styles.infoBoxSuccess}>
                                                        <CheckCircle2 size={24}/>
                                                        <div>
                                                            <strong>Selesai Diproses Internal</strong>
                                                            <p style={{margin:0, fontSize:'0.85rem', opacity:0.8}}>Dokumen telah disetujui dan diteruskan.</p>
                                                        </div>
                                                    </div>
                                                ) : !myInternalRole ? (
                                                    <div style={styles.infoBoxSuccess}>
                                                        <Eye size={22}/>
                                                        <div>
                                                            <strong>Mode Pantau (Master)</strong>
                                                            <p style={{margin:0, fontSize:'0.85rem', opacity:0.8}}>Keputusan hanya dapat diberikan oleh Ketua, Sekretaris Jenderal, atau Bendahara organisasi ini.</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <label style={styles.label}>Catatan Verifikator:</label>
                                                        <textarea 
                                                            rows={4} style={styles.textarea} 
                                                            placeholder={selectedItem.taskType === 'LPJ' ? "Cek kelengkapan..." : "Berikan catatan revisi atau alasan..."}
                                                            value={reviewNote} onChange={e=>setReviewNote(e.target.value)}
                                                        />
                                                        
                                                        <div style={styles.uploadArea}>
                                                            <UploadCloud size={16} color="#64748B"/>
                                                            <label htmlFor="revFile" style={{cursor:'pointer', fontSize:'0.85rem', color:'#2563EB', fontWeight:600, flex:1, marginLeft:8}}>
                                                                {revisionFile ? revisionFile.name : 'Upload File Coretan (Opsional)'}
                                                            </label>
                                                            <input type="file" id="revFile" hidden onChange={e=>setRevisionFile(e.target.files[0])}/>
                                                            {revisionFile && <button type="button" aria-label="Hapus berkas coretan" onClick={()=>setRevisionFile(null)} style={{background:'none', border:'none', minWidth: 32, minHeight: 32, cursor: 'pointer'}}><X size={14}/></button>}
                                                        </div>

                                                        <div style={styles.btnGrid}>
                                                            <button onClick={()=>submitReviewAction('REJECTED')} disabled={isProcessing} style={styles.btnReject}>
                                                                {isProcessing ? 'Memproses...' : 'Tolak / Revisi'}
                                                            </button>
                                                            <button onClick={()=>submitReviewAction('APPROVED')} disabled={isProcessing} style={styles.btnApprove}>
                                                                {isProcessing ? 'Memproses...' : selectedItem.taskType === 'LPJ' ? 'Validasi LPJ' : 'Setujui Proposal'}
                                                            </button>
                                                        </div>
                                                        <div style={{fontSize:'0.75rem', color:'#64748B', marginTop:16, textAlign:'center', borderTop:'1px solid #F1F5F9', paddingTop:12}}>
                                                            Anda bertindak sebagai: <strong>{sayaPimpinan ? 'PIMPINAN' : myInternalRole?.toUpperCase()}</strong>{sayaPimpinan && <span style={{display:'block', fontWeight:400, marginTop:4}}>Menyetujui di sini mengisi semua peran (Ketua, Sekretaris, Bendahara) sekaligus dan tercatat sebagai keputusan pimpinan. Menolak mengembalikan ke revisi.</span>}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB: INFO & RAB */}
                            {modalTab === 'INFO' && (
                                <div style={styles.splitLayout} className="vi-split">
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Detail & Panitia</h4>
                                        <div style={styles.infoBox}>
                                            <p style={styles.descText}>{selectedItem.description}</p>
                                            
                                            {/* [UPDATE] Gunakan Component CommitteeInfo disini */}
                                            <CommitteeInfo committee={selectedItem.committee} />

                                            <div style={{display:'grid', gap:12}}>
                                                {/* Hapus baris Ketua Pelaksana lama karena sudah ada di CommitteeInfo */}
                                                <div style={styles.metaRow}><Calendar size={16}/> <strong>Tanggal:</strong> {selectedItem.dateDisplay}</div>
                                                <div style={styles.metaRow}><MapPin size={16}/> <strong>Lokasi:</strong> {selectedItem.lokasi || '-'}</div>
                                                <div style={styles.metaRow}><Briefcase size={16}/> <strong>Divisi:</strong> {selectedItem.divisionName}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Rincian Anggaran (RAB)</h4>
                                        <div style={styles.rabTableContainer}>
                                            {/* ... (Table RAB biarkan tetap sama) ... */}
                                            <table className="rab-table">
                                            {/* ... content table ... */}
                                                <thead><tr><th>Keperluan</th><th align="center">Jml</th><th align="right">Harga</th><th align="right">Total</th></tr></thead>
                                                <tbody>
                                                    {selectedItem.budgetDetails?.map((row, i) => (
                                                        <tr key={i}>
                                                            <td>{row.item}</td>
                                                            <td align="center">{row.qty}</td>
                                                            <td align="right">{new Intl.NumberFormat('id-ID').format(row.price)}</td>
                                                            <td align="right" style={{fontWeight:600}}>{new Intl.NumberFormat('id-ID').format(row.total)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                <tfoot>
                                                    <tr style={{background:'#F8FAFC'}}>
                                                        <td colSpan={3} align="right" style={{padding:'12px'}}><strong>TOTAL PENGAJUAN</strong></td>
                                                        <td align="right" style={{color:'#2563EB', fontSize:'1rem'}}><strong>{formatRp(selectedItem.budgetRequested)}</strong></td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB: DISPOSISI */}
                            {modalTab === 'DISPOSISI' && (
                                <div style={{animation: 'fadeIn 0.3s ease-out'}}>
                                    <div style={styles.infoBoxSuccess}>
                                        <CheckCircle2 size={32}/>
                                        <div>
                                            <h3 style={{margin:0, fontSize:'1.2rem', color:'#166534'}}>Dokumen Final & Legalitas</h3>
                                            <p style={{margin:'4px 0 0', fontSize:'0.9rem', opacity:0.9}}>
                                                Berikut adalah dokumen yang telah disahkan oleh BEM/DPM/Kemahasiswaan. 
                                                Dapat digunakan untuk pencairan dana atau pelaksanaan kegiatan.
                                            </p>
                                        </div>
                                    </div>

                                    <h4 style={{...styles.sectionTitle, marginTop: 24}}>File Siap Unduh</h4>
                                    <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(350px, 1fr))', gap:16}}>
                                        {selectedItem.dispositionDocuments?.map((doc, i) => (
                                            <DispositionCard key={i} doc={doc} /> 
                                        ))}
                                    </div>
                                    
                                    {/* [UPDATE] Tambahkan NextStepGuide disini agar tampil */}
                                    <div style={{marginTop: 24}}>
                                        <NextStepGuide />
                                    </div>
                                </div>
                            )}

                            {/* TAB: DISKUSI */}
                            {modalTab === 'DISKUSI' && (
                                <div style={styles.chatContainer}>
                                    <div style={styles.chatWindow}>
                                        {groupedComments.map((item, i) => (
                                            item.type === 'separator' 
                                                ? <DateSeparator key={`sep-${i}`} date={item.date} />
                                                : <ChatBubble key={item.data.id || i} comment={item.data} isMe={item.data.role !== 'DIVISI'} />
                                        ))}
                                        <div ref={chatEndRef} />
                                    </div>
                                    <div style={styles.chatInputArea}>
                                        <input maxLength={300} aria-label="Tulis pesan" style={styles.chatInput} placeholder="Tulis pesan..." value={chatMsg} onChange={e=>setChatMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendComment()}/>
                                        <button aria-label="Kirim" onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
                                    </div>
                                </div>
                            )}

                            {/* TAB: HISTORY */}
                            {modalTab === 'HISTORY' && (
                                <div style={styles.timeline}>
                                    {selectedItem.history?.slice().reverse().map((log, i, arr) => (
                                        <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STYLES ---

export default VerifikasiInternal;