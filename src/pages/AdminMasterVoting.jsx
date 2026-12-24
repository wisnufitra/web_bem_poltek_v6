// src/pages/AdminMasterVoting.js
import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, doc, serverTimestamp, deleteDoc, updateDoc, getDoc, writeBatch } from 'firebase/firestore';
import { hasilRef, emptyHasil, upgradeEventToV2 } from '../utils/evotingV2';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import { useAdmin } from '../layouts/AdminLayout'; 

import { Mail, CalendarCheck, BarChart2, Users, FileText, Check, X, Trash2, ExternalLink, Inbox, Clock, UserPlus, Archive, Search, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Toast } from '../components/common/Toast';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { reportSnapshotError } from '../utils/snapshotError';
import { confirmAsync } from '../utils/notify';
import { createStyleElement } from '../utils/cspSafeStyle';
import { cssStyles } from './AdminMasterVoting.styles';
import { periodeAktifDari } from '../utils/periode';

const StatCard = ({ icon, title, value, colorClass }) => ( 
    <div className={`stat-card ${colorClass}`}>
        <div className="stat-icon-wrapper">{icon}</div>
        <div>
            <p className="stat-title">{title}</p>
            <p className="stat-value">{value}</p>
        </div>
    </div> 
);

const EmptyState = ({ message, icon: Icon = Inbox }) => (
    <div className="empty-state">
        <div className="empty-icon-bg"><Icon size={48} /></div>
        <p>{message}</p>
    </div>
);

// Label peran untuk daftar pilihan KPU (dulu semua selain Master tampil "Mahasiswa", termasuk admin dan KPU yang sudah menjabat).
const ROLE_LABEL = { master: 'Master', admin: 'Admin', panitia: 'KPU (Panitia)', peserta_poster: 'Peserta Poster', mahasiswa: 'Mahasiswa' };

const AdminMasterVoting = () => {
    const navigate = useNavigate();
    const { sysConfig } = useAdmin(); 
    
    const [requests, setRequests] = useState([]);
    const [events, setEvents] = useState([]);
    const [allUsers, setAllUsers] = useState([]); 
    
    const [loading, setLoading] = useState({ requests: true, events: true, users: true });
    const [modalState, setModalState] = useState({ isOpen: false });
    const [toastMessage, setToastMessage] = useState('');
    const [activeTab, setActiveTab] = useState('active_events');
    const [searchTerm, setSearchTerm] = useState('');
    
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [rejectReason, setRejectReason] = useState('');
    const [selectedUserForPanitia, setSelectedUserForPanitia] = useState(null);
    
    useEffect(() => {
        // INJEKSI CSS TERISOLASI
        const styleId = "master-voting-styles";
        if (!document.getElementById(styleId)) {
            const styleElement = createStyleElement();
            styleElement.id = styleId;
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
        return () => { const style = document.getElementById(styleId); if (style) style.remove(); };
    }, []);

    // --- FETCH DATA ---
    useEffect(() => {
        const unsubAuth = onAuthStateChanged(auth, user => { if (!user) navigate('/login'); });
        
        const unsubRequests = onSnapshot(query(collection(db, 'pemilihan_requests'), orderBy('diajukanPada', 'desc')), snap => { 
            // Pengajuan yang sudah diproses TIDAK dihapus lagi (dulu deleteDoc -> pengaju tidak pernah tahu hasilnya);
            // antrean Master hanya menampilkan yang masih 'menunggu'.
            setRequests(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(r => !r.status || r.status === 'menunggu')); 
            setLoading(prev => ({...prev, requests: false})); 
        }, (error) => { reportSnapshotError(error, 'pages/AdminMasterVoting'); });
        
        const unsubEvents = onSnapshot(query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc')), snap => { 
            setEvents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); 
            setLoading(prev => ({...prev, events: false})); 
        }, (error) => { reportSnapshotError(error, 'pages/AdminMasterVoting'); });
        
        const unsubUsers = onSnapshot(collection(db, 'users'), snap => { 
            setAllUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))); 
            setLoading(prev => ({...prev, users: false})); 
        }, (error) => { reportSnapshotError(error, 'pages/AdminMasterVoting'); });

        return () => { unsubAuth(); unsubRequests(); unsubEvents(); unsubUsers(); };
    }, [navigate]);

    const showToast = (message) => setToastMessage(message);

    const getRealtimeStatus = (event) => {
        if (event.status === 'selesai') return 'selesai';
        const now = new Date();
        const start = event.tanggalMulai?.toDate ? event.tanggalMulai.toDate() : null;
        const end = event.tanggalSelesai?.toDate ? event.tanggalSelesai.toDate() : null;

        if (start && end) {
            if (now > end) return 'selesai';
            if (now >= start) return 'berlangsung'; 
        }
        if (event.status === 'berlangsung') return 'berlangsung';
        return 'akan datang';
    };

    const processedEvents = useMemo(() => events.map(e => ({ ...e, computedStatus: getRealtimeStatus(e) })), [events]);

    // PERBAIKAN (2026-07-30): akses langsung e.namaEvent/e.ormawa tanpa guard bikin
    // seluruh halaman Master blank-crash kalau ada satu saja dokumen pemilihan_events
    // yang field-nya belum lengkap (mis. dibuat manual/parsial). Fallback ke '' aman.
    const filteredActiveEvents = useMemo(() => {
        return processedEvents.filter(e =>
            (e.computedStatus === 'akan datang' || e.computedStatus === 'berlangsung') &&
            ((e.namaEvent || '').toLowerCase().includes(searchTerm.toLowerCase()) || (e.ormawa || '').toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [processedEvents, searchTerm]);

    const filteredArchivedEvents = useMemo(() => {
        return processedEvents.filter(e =>
            e.computedStatus === 'selesai' &&
            ((e.namaEvent || '').toLowerCase().includes(searchTerm.toLowerCase()) || (e.ormawa || '').toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [processedEvents, searchTerm]);

    const activePanitia = useMemo(() => allUsers.filter(u => u.assignments && u.assignments.some(a => a.entity_id === 'panitia_voting')), [allUsers]);

    // --- FUNGSI AKSI: PENUGASAN ---
    const assignRoleToUser = async (userId, eventId, eventName) => {
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const userData = userSnap.data();
            const currentAssignments = userData.assignments || [];
            const currentEventIds = userData.panitiaVotingEventIds || [];

            if (currentAssignments.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId)) return;

            const newRole = {
                assignedAt: new Date().toISOString(),
                division: "Kepanitiaan Independen",
                entity_id: "panitia_voting",
                entity_name: `KPU ${eventName}`,
                period: periodeAktifDari(sysConfig),
                position: "Panitia E-Voting",
                type: "kepanitiaan",
                eventId: eventId
            };

            // PERBAIKAN (2026-07-14): sebelumnya hanya menulis `assignments`, tidak pernah
            // `role_global`. Firestore rules isPanitia() mengecek role_global === 'panitia',
            // bukan assignments -- akibatnya panitia yang didelegasikan lewat halaman ini
            // gagal permission-denied saat menulis ke pemilihan_events/voters/kiosk_tokens.
            // Hanya naikkan dari 'mahasiswa', jangan turunkan admin/master yang kebetulan
            // juga ditugaskan jadi panitia event.
            // PERBAIKAN (2026-07-29): 'mahasiswa'/kosong saja terlalu sempit -- user dengan
            // role_global 'peserta_poster' (LMS POSTER) tidak pernah naik ke 'panitia', jadi
            // rules isPanitiaForEvent() tetap menolak walau assignment sudah ditulis. Naikkan
            // dari mana saja kecuali admin/master.
            // Juga sinkronkan panitiaVotingEventIds (array scalar) untuk rules isPanitiaForEvent().
            const updatePayload = { assignments: [...currentAssignments, newRole] };
            if (userData.role_global !== 'admin' && userData.role_global !== 'master') {
                updatePayload.role_global = 'panitia';
            }
            if (!currentEventIds.includes(eventId)) {
                updatePayload.panitiaVotingEventIds = [...currentEventIds, eventId];
            }
            await updateDoc(userRef, updatePayload);
        }
    };

    const revokeRoleFromUser = async (userId, targetEventId) => {
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const userData = userSnap.data();
            const newAssignments = (userData.assignments || []).filter(
                a => !(a.entity_id === 'panitia_voting' && a.eventId === targetEventId)
            );
            const updatePayload = {
                assignments: newAssignments,
                panitiaVotingEventIds: (userData.panitiaVotingEventIds || []).filter(id => id !== targetEventId)
            };
            // Kembalikan ke 'mahasiswa' HANYA jika role_global-nya memang 'panitia' (dari
            // assignRoleToUser di atas) DAN sudah tidak ada assignment panitia_voting lain
            // yang tersisa -- jangan sentuh admin/master.
            // PERBAIKAN (2026-07-29): juga jangan turunkan jika user masih punya assignment
            // panitia LMS POSTER (entity_id 'poster_2026', role selain 'peserta') -- akses
            // itu bergantung pada role_global 'panitia' yang sama di rules bersama.
            const hasOtherPanitiaVoting = newAssignments.some(a => a.entity_id === 'panitia_voting');
            const hasPosterPanitia = newAssignments.some(a => a.entity_id === 'poster_2026' && a.role !== 'peserta');
            if (userData.role_global === 'panitia' && !hasOtherPanitiaVoting && !hasPosterPanitia) {
                updatePayload.role_global = 'mahasiswa';
            }
            await updateDoc(userRef, updatePayload);
        }
    };

    const handleConfirmApprove = async (request, panitiaId) => {
        if (!request || !panitiaId) return showToast("Harap pilih Mahasiswa yang ditunjuk sebagai Panitia.");
        try {
            // E-Voting v2: event baru langsung memakai sistem suara aman (hasil/suara ber-slot tetap, pemilihUids,
            // slotAktif). Dibuat dalam satu batch bersama dokumen hasil nol.
            const newEventRef = doc(collection(db, 'pemilihan_events'));
            const createBatch = writeBatch(db);
            createBatch.set(newEventRef, { namaEvent: request.namaEvent, deskripsi: request.deskripsi || "", ormawa: request.ormawa, status: 'akan datang', dibuatPada: serverTimestamp(), kandidat: [], pemilih: [], pemilihUids: [], pemilihInfo: {}, slotAktif: [], votingModel: 'v2', publishResults: false, allowAbstain: true });
            createBatch.set(hasilRef(newEventRef.id), emptyHasil());
            await createBatch.commit();
            await assignRoleToUser(panitiaId, newEventRef.id, request.namaEvent);
            await updateDoc(doc(db, 'pemilihan_requests', request.id), { status: 'disetujui', eventId: newEventRef.id, diprosesPada: serverTimestamp() });
            await logActivity(`Menyetujui & membentuk KPU untuk event "${request.namaEvent}"`);
            showToast(`Sistem E-Voting "${request.namaEvent}" berhasil dibuka.`);
            setActiveTab('active_events'); 
        } catch (error) { showToast("Sistem gagal memproses pembukaan event."); }
    };

    const handleAssignPanitiaToExistingEvent = async (eventId, panitiaId, eventName) => {
        if (!eventId || !panitiaId) return showToast("Harap pilih kandidat Panitia.");
        try {
            await assignRoleToUser(panitiaId, eventId, eventName);
            showToast(`Delegasi wewenang panitia berhasil.`);
        } catch (error) { showToast("Gagal mendelegasikan wewenang."); }
    };

    const confirmRevokeAccess = (panitiaId, panitiaName, eventId) => {
        setModalState({
            isOpen: true, title: 'Cabut Wewenang KPU?',
            message: `Cabut wewenang operasional E-Voting dari ${panitiaName}? Ini tidak akan menghapus akun mahasiswanya.`,
            onConfirm: () => handleRevokeAccess(panitiaId, panitiaName, eventId),
            confirmText: 'Cabut Wewenang'
        });
    };

    const handleRevokeAccess = async (panitiaId, panitiaName, eventId) => {
        try {
            await revokeRoleFromUser(panitiaId, eventId);
            showToast(`Wewenang ${panitiaName} berhasil dicabut.`);
            await logActivity(`Mencabut wewenang panitia E-Voting dari: ${panitiaName}`);
        } catch (error) { showToast('Gagal mencabut wewenang.'); }
    };

    const confirmArchiveEvent = (eventData, assignedPanitiaArray) => {
        setModalState({
            isOpen: true, title: 'Arsipkan & Cabut Akses KPU',
            message: `Status "${eventData.namaEvent}" akan diubah menjadi Selesai. Seluruh wewenang KPU/Panitia yang bertugas (${assignedPanitiaArray.length} orang) akan otomatis dicabut.`,
            onConfirm: () => handleArchiveEvent(eventData.id, eventData.namaEvent, assignedPanitiaArray),
            confirmText: 'Ya, Arsipkan'
        });
    };

    const handleArchiveEvent = async (eventId, eventName, assignedPanitiaArray) => {
        try {
            await updateDoc(doc(db, 'pemilihan_events', eventId), { status: 'selesai' });
            for (const panitia of assignedPanitiaArray) { await revokeRoleFromUser(panitia.id, eventId); }
            showToast('Sistem diarsipkan. Wewenang panitia telah dilucuti.');
            await logActivity(`Mengarsipkan event "${eventName}" dan melucuti wewenang panitia.`);
        } catch (error) { showToast('Terjadi kesalahan saat mengarsipkan.'); }
    };

    // Tolak pengajuan: buka modal dengan kolom alasan (pengaju melihat alasan ini di halaman pengajuannya).
    const confirmRejectRequest = (req) => {
        setRejectReason('');
        setModalState({ isOpen: true, type: 'reject', title: 'Tolak Pengajuan', data: req, onConfirm: () => {} });
    };
    const handleRejectRequest = async (req, alasan) => {
        try {
            await updateDoc(doc(db, 'pemilihan_requests', req.id), { status: 'ditolak', alasanPenolakan: (alasan || '').trim().slice(0, 500), diprosesPada: serverTimestamp() });
            await logActivity(`Menolak permintaan e-voting "${req.ormawa}"`);
            showToast('Pengajuan ditolak.');
        } catch (e) { showToast('Sistem gagal menolak.'); }
    };
    
    const confirmHapusEvent = (eventId, eventName) => { setModalState({ isOpen: true, title: 'Penghapusan Permanen', message: `Data event "${eventName}", termasuk seluruh hasil suara dan kandidat akan dihapus dari database.`, requireConfirmationText: eventName, onConfirm: () => handleHapusEvent(eventId, eventName), confirmText: 'Hapus Permanen' }); };
    const handleUpgradeEventV2 = async (eventId, eventName) => {
        if (!await confirmAsync(`Aktifkan sistem suara aman (v2) untuk "${eventName}"? Hitungan suara lama (jika ada) dipindahkan otomatis, dan akun petugas TPS lama dicabut (buat ulang dari Pengaturan).`)) return;
        try { await upgradeEventToV2(eventId); await logActivity(`Mengaktifkan sistem suara aman (v2) untuk event "${eventName}"`); showToast('Event berhasil di-upgrade ke sistem suara aman.'); }
        catch (e) { console.error(e); showToast(e.message || 'Gagal meng-upgrade event.'); }
    };
    const handleHapusEvent = async (eventId, eventName) => { try { await deleteDoc(hasilRef(eventId)).catch(() => {}); await deleteDoc(doc(db, "pemilihan_events", eventId)); await logActivity(`Menghapus permanen event: "${eventName}"`); showToast('Event E-Voting musnah dari sistem.'); } catch (e) { showToast('Gagal menghapus event.'); } };

    // --- RENDER CARD ---
    const renderEventCard = (event) => {
        const assignedPanitia = activePanitia.filter(u => u.assignments && u.assignments.some(a => a.entity_id === 'panitia_voting' && a.eventId === event.id));
        let colorClass = event.computedStatus === 'akan datang' ? 'badge-warning' : event.computedStatus === 'berlangsung' ? 'badge-success' : 'badge-neutral';
        let labelStatus = event.computedStatus === 'akan datang' ? 'Menunggu Waktu' : event.computedStatus === 'berlangsung' ? 'Sedang Berlangsung' : 'Arsip Selesai';

        return (
            <div key={event.id} className={`list-card ${event.computedStatus === 'berlangsung' ? 'active-border' : ''}`}>
                <div className="list-info-block">
                    <div className="flex-row-between mb-8">
                        <h3 className="item-title">{event.namaEvent}</h3>
                        <span className={`status-pill ${colorClass}`}>{labelStatus}</span>
                    </div>
                    <p className="item-organizer"><ShieldCheck size={14}/> Penyelenggara: <strong>{event.ormawa}</strong></p>
                    
                    <div className="stats-mini-row">
                        <span className="stat-mini"><Users size={16}/> {event.pemilih?.length || 0} DPT</span>
                        <span className="stat-mini"><BarChart2 size={16}/> {Object.values(event.pemilihInfo || {}).filter(p => p.telahMemilih).length} Suara Masuk</span>
                        {event.votingModel !== 'v2' && (
                            <button className="btn-text" style={{fontSize: '0.75rem'}} onClick={() => handleUpgradeEventV2(event.id, event.namaEvent)} title="Aktifkan sistem suara aman (v2) untuk event ini">
                                Upgrade ke sistem suara aman (v2)
                            </button>
                        )}
                    </div>

                    <div className="panitia-section">
                        <div className="panitia-header"><Users size={14}/> Delegasi Wewenang KPU ({assignedPanitia.length})</div>
                        {assignedPanitia.length > 0 ? (
                            <div className="panitia-grid">
                                {assignedPanitia.map(p => (
                                    <div key={p.id} className="panitia-badge">
                                        <div className="panitia-info-mini">
                                            <span className="p-name">{p.namaTampilan}</span>
                                            <span className="p-email">{p.email}</span>
                                        </div>
                                        <button onClick={() => confirmRevokeAccess(p.id, p.namaTampilan, event.id)} className="btn-revoke-mini" title="Lucuti Wewenang KPU"><X size={14}/></button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="no-panitia">Sistem belum memiliki Panitia KPU yang ditugaskan.</div>
                        )}
                    </div>
                </div>

                <div className="list-action-block">
                    <button onClick={() => navigate(`/admin/evoting/${event.id}/ringkasan`)} className="btn btn-outline w-100 mb-12"><ExternalLink size={16}/> Masuk Pusat Kendali</button>
                    <button onClick={() => {
                        setUserSearchQuery(''); setSelectedUserForPanitia(null);
                        setModalState({ isOpen: true, type: 'assignExisting', title: 'Delegasi Wewenang Baru', onConfirm: (panitiaId) => handleAssignPanitiaToExistingEvent(event.id, panitiaId, event.namaEvent), data: event });
                    }} className="btn btn-primary w-100 mb-12"><UserPlus size={16}/> Tambah Panitia</button>
                    
                    {event.computedStatus !== 'selesai' ? (
                        <button onClick={() => confirmArchiveEvent(event, assignedPanitia)} className="btn btn-danger-ghost w-100"><Archive size={16}/> Tutup & Arsipkan</button>
                    ) : (
                        <button onClick={() => confirmHapusEvent(event.id, event.namaEvent)} className="btn btn-danger-ghost w-100"><Trash2 size={16}/> Hapus Permanen</button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="master-voting-wrapper">
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
            {/* BUG FIX (2026-10-21): modal "Delegasi KPU" (type assignNew/assignExisting, dirender di bawah) memakai
                modalState yang sama dengan ConfirmDialog ini. Dulu ConfirmDialog ikut terbuka (z-index 5000, judul
                kosong) DI ATAS modal delegasi, dan tombolnya memanggil onConfirm() TANPA ID panitia -> persetujuan
                pengajuan selalu gagal ("Harap pilih Mahasiswa...") dan modal delegasi tak bisa diklik. Sekarang
                ConfirmDialog hanya untuk konfirmasi biasa (tolak/hapus/arsip/cabut). */}
            <ConfirmDialog
                open={!!modalState.isOpen && modalState.type !== 'assignNew' && modalState.type !== 'assignExisting' && modalState.type !== 'reject'}
                title={modalState.title}
                message={modalState.message}
                confirmLabel={modalState.confirmText || 'Konfirmasi Tindakan'}
                cancelLabel="Batalkan"
                danger={/hapus|tolak|cabut/i.test(modalState.title || '')}
                requireConfirmationText={modalState.requireConfirmationText}
                onConfirm={() => { modalState.onConfirm(); setModalState({ isOpen: false }); }}
                onCancel={() => setModalState({ isOpen: false })}
            />

            <header className="master-header">
                <div>
                    <h1 className="master-title">Pusat Otoritas E-Voting</h1>
                    <p className="master-subtitle">Super Admin: Tinjau pengajuan, delegasi KPU, dan manajemen arsip event.</p>
                </div>
            </header>

            <div className="master-stats-grid">
                <StatCard icon={<CalendarCheck size={28} />} title="Pemilihan Berjalan" value={filteredActiveEvents.length} colorClass="stat-green" />
                <StatCard icon={<Archive size={28} />} title="Arsip Selesai" value={filteredArchivedEvents.length} colorClass="stat-slate" />
                <StatCard icon={<Mail size={28} />} title="Antrean Pengajuan" value={requests.length} colorClass="stat-blue" />
                <StatCard icon={<Users size={28} />} title="Panitia KPU Aktif" value={activePanitia.length} colorClass="stat-amber" />
            </div>

            <div className="master-main-card">
                <div className="master-tabs">
                    <button onClick={() => setActiveTab('active_events')} className={`tab-item ${activeTab === 'active_events' ? 'active' : ''}`}>
                        Sistem Aktif ({filteredActiveEvents.length})
                    </button>
                    <button onClick={() => setActiveTab('archived_events')} className={`tab-item ${activeTab === 'archived_events' ? 'active' : ''}`}>
                        Arsip Selesai ({filteredArchivedEvents.length})
                    </button>
                    <button onClick={() => setActiveTab('requests')} className={`tab-item ${activeTab === 'requests' ? 'active' : ''}`}>
                        Antrean Pengajuan {requests.length > 0 && <span className="tab-counter">{requests.length}</span>}
                    </button>
                </div>

                <div className="master-tab-content">
                    {/* TAB PENGAJUAN */}
                    {activeTab === 'requests' && (
                        <div className="content-stack">
                            {loading.requests ? <p className="loading-text"><Clock size={20} className="animate-spin"/> Sinkronisasi Antrean...</p> : requests.length > 0 ? requests.map(req => (
                                <div key={req.id} className="request-card">
                                    <div className="req-info">
                                        <div className="flex-row-between mb-8">
                                            <h3 className="req-title">{req.namaEvent}</h3>
                                            <span className="req-badge">{req.ormawa}</span>
                                        </div>
                                        <p className="req-date"><Clock size={14}/> Diajukan: {req.diajukanPada?.toDate().toLocaleDateString('id-ID', { dateStyle: 'full' })}</p>
                                        {req.deskripsi && <p className="req-desc">"{req.deskripsi}"</p>}
                                    </div>
                                    <div className="req-actions">
                                        <a href={safeHref(req.fileSuratUrl)} target="_blank" rel="noopener noreferrer" className="btn btn-outline mb-12 w-100"><FileText size={16}/> Tinjau Proposal</a>
                                        <button onClick={() => {
                                            setUserSearchQuery(''); setSelectedUserForPanitia(null);
                                            setModalState({ isOpen: true, type: 'assignNew', title: 'Persetujuan & Delegasi KPU', onConfirm: (panitiaId) => handleConfirmApprove(req, panitiaId), data: req });
                                        }} className="btn btn-primary mb-12 w-100"><Check size={16}/> Setujui & Buka Sistem</button>
                                        <button onClick={() => confirmRejectRequest(req)} className="btn btn-danger-ghost w-100"><X size={16}/> Tolak Pengajuan</button>
                                    </div>
                                </div>
                            )) : <EmptyState message="Tidak ada dokumen pengajuan baru yang masuk." />}
                        </div>
                    )}
                    
                    {/* TAB EVENT AKTIF & ARSIP */}
                    {(activeTab === 'active_events' || activeTab === 'archived_events') && (
                        <div className="content-stack">
                            <div className="search-box-master">
                                <Search size={20} className="search-icon" />
                                <input maxLength={300} placeholder="Cari berdasarkan nama agenda atau instansi penyelenggara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                            </div>

                            {loading.events || loading.users ? (
                                <p className="loading-text"><Clock size={20} className="animate-spin"/> Mengambil log server...</p>
                            ) : (
                                activeTab === 'active_events' ? (
                                    filteredActiveEvents.length > 0 ? filteredActiveEvents.map(renderEventCard) : <EmptyState message="Tidak ada sistem E-Voting yang sedang berjalan." icon={CalendarCheck} />
                                ) : (
                                    filteredArchivedEvents.length > 0 ? filteredArchivedEvents.map(renderEventCard) : <EmptyState message="Arsip sistem E-Voting kosong." icon={Archive} />
                                )
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* MODAL TOLAK PENGAJUAN (dengan alasan) */}
            {modalState.isOpen && modalState.type === 'reject' && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{maxWidth: '480px'}}>
                        <div className="modal-header-with-close">
                            <h3 className="modal-title">Tolak Pengajuan</h3>
                            <button aria-label="Tutup" onClick={() => setModalState({ isOpen: false })} className="btn-icon-close"><X size={20}/></button>
                        </div>
                        <p className="modal-message mb-16">Tolak pengajuan e-voting <strong>{modalState.data?.namaEvent}</strong> dari <strong>{modalState.data?.ormawa}</strong>? Pengaju akan melihat status penolakan beserta alasannya.</p>
                        <textarea
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            maxLength={500}
                            rows={4}
                            placeholder="Alasan penolakan (opsional, maks. 500 karakter) — mis. dokumen legalitas belum lengkap"
                            style={{width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '0.9rem', resize: 'vertical'}}
                        />
                        <div className="modal-actions" style={{marginTop: '20px'}}>
                            <button onClick={() => setModalState({ isOpen: false })} className="btn btn-secondary">Batalkan</button>
                            <button onClick={() => { handleRejectRequest(modalState.data, rejectReason); setModalState({ isOpen: false }); setRejectReason(''); }} className="btn btn-danger-ghost">
                                <X size={18}/> Ya, Tolak
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DELEGASI KPU (PENCARIAN USER) */}
            {modalState.isOpen && (modalState.type === 'assignNew' || modalState.type === 'assignExisting') && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{maxWidth: '550px'}}>
                        <div className="modal-header-with-close">
                            <h3 className="modal-title text-primary"><ShieldCheck size={24}/> Delegasi Wewenang KPU</h3>
                            <button aria-label="Tutup" onClick={() => { setModalState({ isOpen: false }); setSelectedUserForPanitia(null); setUserSearchQuery(''); }} className="btn-icon-close"><X size={20}/></button>
                        </div>
                        <p className="modal-message mb-16">Cari identitas mahasiswa yang akan diangkat sebagai ketua panitia (KPU) untuk mengatur event <strong>{modalState.data?.namaEvent}</strong>.</p>
                        
                        <div className="user-search-panel">
                            {!selectedUserForPanitia && (
                                <div className="search-box-master mb-16">
                                    <Search size={18} className="search-icon" />
                                    <input maxLength={300} placeholder="Ketik nama mahasiswa atau email..." value={userSearchQuery} onChange={e => setUserSearchQuery(e.target.value)} autoFocus />
                                </div>
                            )}

                            {!selectedUserForPanitia && userSearchQuery.trim().length > 1 && (
                                <div className="search-results-wrapper">
                                    {allUsers.filter(u => (u.namaTampilan || '').toLowerCase().includes(userSearchQuery.toLowerCase()) || (u.email || '').toLowerCase().includes(userSearchQuery.toLowerCase())
                                    ).slice(0, 5).map(u => (
                                        <div key={u.id} className="user-result-row" onClick={() => setSelectedUserForPanitia(u)}>
                                            <div className="u-avatar">{u.namaTampilan ? u.namaTampilan.charAt(0).toUpperCase() : '?'}</div>
                                            <div style={{flex: 1}}>
                                                <p className="u-name">{u.namaTampilan}</p>
                                                <p className="u-email">{u.email}</p>
                                            </div>
                                            <span className={`u-role ${u.role_global === 'master' ? 'bg-red' : 'bg-blue'}`}>
                                                {ROLE_LABEL[u.role_global] || 'Mahasiswa'}{u.role_global === 'mahasiswa' && !u.isVerifiedStudent ? ' · Belum disetujui' : ''}
                                            </span>
                                        </div>
                                    ))}
                                    {allUsers.filter(u => (u.namaTampilan || '').toLowerCase().includes(userSearchQuery.toLowerCase()) || (u.email || '').toLowerCase().includes(userSearchQuery.toLowerCase())).length === 0 && (
                                        <div style={{textAlign: 'center', padding: '20px', color: 'var(--color-text-light)'}}>Identitas tidak ditemukan dalam sistem.</div>
                                    )}
                                </div>
                            )}

                            {selectedUserForPanitia && (
                                <div className="selected-user-card">
                                    <div style={{display: 'flex', alignItems: 'center', gap: '16px'}}>
                                        <CheckCircle2 color="#10b981" size={32}/>
                                        <div>
                                            <p style={{margin: 0, fontSize: '0.8rem', color: 'var(--color-text-medium)', fontWeight: '700', textTransform: 'uppercase'}}>Target Delegasi:</p>
                                            <p className="u-name" style={{fontSize: '1.2rem'}}>{selectedUserForPanitia.namaTampilan}</p>
                                            <p className="u-email">{selectedUserForPanitia.email}</p>
                                        </div>
                                    </div>
                                    <button onClick={() => setSelectedUserForPanitia(null)} className="btn-cancel-selection" title="Batalkan Pilihan"><X size={20}/></button>
                                </div>
                            )}
                        </div>

                        <div className="modal-actions" style={{marginTop: '32px'}}>
                            <button onClick={() => { setModalState({ isOpen: false }); setSelectedUserForPanitia(null); setUserSearchQuery(''); }} className="btn btn-secondary">Batalkan</button>
                            <button onClick={() => {
                                modalState.onConfirm(selectedUserForPanitia.id); 
                                setModalState({ isOpen: false });
                                setSelectedUserForPanitia(null);
                                setUserSearchQuery('');
                            }} className="btn btn-primary" disabled={!selectedUserForPanitia}>
                                <Check size={18}/> Sahkan Penugasan
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- CSS INJECTION (Command Center Theme) ---

export default AdminMasterVoting;