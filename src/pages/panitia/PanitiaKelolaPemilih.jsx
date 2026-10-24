// src/pages/panitia/PanitiaKelolaPemilih.js
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, collection, query, where, onSnapshot, deleteField, arrayUnion, arrayRemove } from 'firebase/firestore';
import { eventHasStarted } from '../../utils/evotingV2';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout'; 
import { logActivity } from '../../utils/logActivity';
import { UserPlus, UserX, Search, ListFilter, Users, Inbox, ChevronLeft, ChevronRight, Loader2, UserCheck, ShieldAlert, AlertTriangle, X } from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import useEventDoc from '../../hooks/useEventDoc';
import EventLoadState from '../../components/panitia/EventLoadState';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './PanitiaKelolaPemilih.styles';
import { Toast } from '../../components/common/Toast';

const prodiOptions = ["Semua", "Teknokimia Nuklir", "Elektronika Instrumentasi", "Elektro Mekanika"];
const ITEMS_PER_PAGE = 10;


const EmptyState = ({ message }) => (
    <div className="empty-state">
        <Inbox size={48} />
        <p>{message}</p>
    </div>
);

const SkeletonLoader = () => (
    <div className="skeleton-item">
        <div className="skeleton-line title"></div>
        <div className="skeleton-line subtitle"></div>
    </div>
);

// KOMPONEN MODAL PROFESIONAL
const ConfirmationModal = ({ modalState, setModalState }) => {
    if (!modalState.isOpen) return null;
    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px'}}>
                    <h3 className={`modal-title ${modalState.isDanger ? 'text-danger' : ''}`} style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                        {modalState.isDanger && <AlertTriangle size={24} />}
                        {modalState.title}
                    </h3>
                    <button aria-label="Tutup" onClick={() => setModalState({ isOpen: false })} className="button-icon-close"><X size={20}/></button>
                </div>
                <p className="modal-message">{modalState.message}</p>
                <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={() => setModalState({ isOpen: false })}>Batalkan</button>
                    <button 
                        className={`btn ${modalState.isDanger ? 'btn-danger' : 'btn-primary'}`} 
                        onClick={() => { modalState.onConfirm(); setModalState({ isOpen: false }); }}
                    >
                        {modalState.confirmText || 'Konfirmasi'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    return (
        <div className="pagination">
            <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="btn-page">
                <ChevronLeft size={16}/> Sebelumnya
            </button>
            <span className="page-info">Halaman {currentPage} dari {totalPages}</span>
            <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="btn-page">
                Berikutnya <ChevronRight size={16}/>
            </button>
        </div>
    );
};

const PanitiaKelolaPemilih = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin(); 

    // STATE MODAL
    const [modalState, setModalState] = useState({ isOpen: false });

    // 🔒 SISTEM KEAMANAN
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;
    const { event, status: eventStatus } = useEventDoc(eventId, isAuthorized, 'pages/panitia/PanitiaKelolaPemilih');


    // --- Injeksi CSS Resmi ---
    useEffect(() => {
        if (!document.getElementById("panitia-pemilih-styles-v2")) {
            const styleElement = createStyleElement();
            styleElement.id = "panitia-pemilih-styles-v2"; 
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
    }, []); 

    const [allVerifiedVoters, setAllVerifiedVoters] = useState([]);
    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState({});
    
    // States Filter Kolom Kiri
    const [searchTermTersedia, setSearchTermTersedia] = useState('');
    const [prodiFilterTersedia, setProdiFilterTersedia] = useState('Semua');
    const [angkatanFilterTersedia, setAngkatanFilterTersedia] = useState('Semua');
    const [currentPageTersedia, setCurrentPageTersedia] = useState(1);
    
    // States Filter Kolom Kanan
    const [searchTermEvent, setSearchTermEvent] = useState('');
    const [prodiFilterEvent, setProdiFilterEvent] = useState('Semua');
    const [angkatanFilterEvent, setAngkatanFilterEvent] = useState('Semua');
    const [currentPageEvent, setCurrentPageEvent] = useState(1);
    
    const [toastMessage, setToastMessage] = useState('');

    useEffect(() => {
        const q = query(collection(db, 'users'), where("isVerifiedStudent", "==", true));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const usersList = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    uid: doc.id,
                    namaLengkap: data.namaTampilan || 'Tanpa Nama',
                    email: data.email,
                    nim: data.nim || '',
                    prodi: data.prodi || '-'
                };
            });
            setAllVerifiedVoters(usersList);
            setInitialLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/panitia/PanitiaKelolaPemilih'); setInitialLoading(false); });
        return () => unsubscribe();
    }, []);

    const availableAngkatan = useMemo(() => {
        const angkatanSet = new Set(allVerifiedVoters.map(v => v.nim?.substring(2, 4)).filter(Boolean));
        return ['Semua', ...Array.from(angkatanSet).map(ang => `20${ang}`).sort((a, b) => b.localeCompare(a))];
    }, [allVerifiedVoters]);

    const { pemilihDiEvent, pemilihTersedia } = useMemo(() => {
        if (!event) return { pemilihDiEvent: [], pemilihTersedia: [] };
        const pemilihDiEventIds = event.pemilih?.map(p => p.uid) || [];
        
        const pemilihDiEvent = (event.pemilih || []).filter(p => {
            const angkatanTahun = p.nim ? `20${p.nim.substring(2, 4)}` : null;
            return (angkatanFilterEvent === 'Semua' || angkatanTahun === angkatanFilterEvent) && 
                   (prodiFilterEvent === 'Semua' || p.prodi === prodiFilterEvent) && 
                   (p.nama?.toLowerCase().includes(searchTermEvent.toLowerCase()) || '');
        });
        
        const pemilihTersedia = allVerifiedVoters.filter(voter => {
            const angkatanTahun = voter.nim ? `20${voter.nim.substring(2, 4)}` : null;
            return (angkatanFilterTersedia === 'Semua' || angkatanTahun === angkatanFilterTersedia) && 
                   (prodiFilterTersedia === 'Semua' || voter.prodi === prodiFilterTersedia) && 
                   (voter.namaLengkap.toLowerCase().includes(searchTermTersedia.toLowerCase()) || voter.email.toLowerCase().includes(searchTermTersedia.toLowerCase())) && 
                   !pemilihDiEventIds.includes(voter.uid);
        });
        return { pemilihDiEvent, pemilihTersedia };
    }, [event, allVerifiedVoters, searchTermTersedia, prodiFilterTersedia, searchTermEvent, prodiFilterEvent, angkatanFilterTersedia, angkatanFilterEvent]);
    
    const paginatedTersedia = useMemo(() => { const startIndex = (currentPageTersedia - 1) * ITEMS_PER_PAGE; return pemilihTersedia.slice(startIndex, startIndex + ITEMS_PER_PAGE); }, [pemilihTersedia, currentPageTersedia]);
    const paginatedEvent = useMemo(() => { const startIndex = (currentPageEvent - 1) * ITEMS_PER_PAGE; return pemilihDiEvent.slice(startIndex, startIndex + ITEMS_PER_PAGE); }, [pemilihDiEvent, currentPageEvent]);
    const totalPagesTersedia = Math.ceil(pemilihTersedia.length / ITEMS_PER_PAGE);
    const totalPagesEvent = Math.ceil(pemilihDiEvent.length / ITEMS_PER_PAGE);
    
    const showToast = (message) => setToastMessage(message);
    const handleSalinEmail = () => {
        // Mengambil semua email dari DPT event ini dan memisahkannya dengan koma
        const semuaEmail = pemilihDiEvent.map(p => p.email).join(', ');
        
        // Menyalin ke clipboard laptop/komputer Anda
        navigator.clipboard.writeText(semuaEmail);
        showToast(`Berhasil menyalin ${pemilihDiEvent.length} email! Silakan Paste di BCC Gmail.`);
    };

    const handleTambahPemilihKeEvent = async (voter) => {
        setLoading(prev => ({...prev, [voter.uid]: true}));
        const newPemilih = { uid: voter.uid, nama: voter.namaLengkap, email: voter.email, prodi: voter.prodi, nim: voter.nim };
        const updatedPemilihList = [...(event.pemilih || []), newPemilih];
        try {
            // pemilihUids = daftar UID polos yang dipakai firestore.rules untuk memeriksa keanggotaan DPT (rules tidak bisa
            // membaca isi array of map `pemilih`). WAJIB selalu sinkron dengan `pemilih`.
            await updateDoc(doc(db, 'pemilihan_events', eventId), { pemilih: updatedPemilihList, pemilihUids: arrayUnion(voter.uid), [`pemilihInfo.${voter.uid}`]: { telahMemilih: false } });
            await logActivity(`Menambahkan pemilih ${voter.namaLengkap} ke DPT`);
            showToast(`${voter.namaLengkap} masuk ke DPT.`);
        } catch (error) { showToast("Gagal memasukkan pemilih."); } 
        finally { setLoading(prev => ({...prev, [voter.uid]: false})); }
    };

    const handleTambahSemua = () => {
        setModalState({
            isOpen: true,
            title: 'Penambahan Massal DPT',
            message: `Sistem akan memindahkan ${pemilihTersedia.length} pemilih (sesuai filter yang aktif saat ini) ke dalam Daftar Pemilih Tetap (DPT) event ini. Lanjutkan?`,
            confirmText: 'Ya, Masukkan Semua',
            isDanger: false,
            onConfirm: async () => {
                setLoading(prev => ({...prev, all: true}));
                const pemilihBaru = pemilihTersedia.map(v => ({ uid: v.uid, nama: v.namaLengkap, email: v.email, prodi: v.prodi, nim: v.nim }));
                const pemilihInfoUpdates = {};
                pemilihTersedia.forEach(v => { pemilihInfoUpdates[`pemilihInfo.${v.uid}`] = { telahMemilih: false }; });
                
                try {
                    await updateDoc(doc(db, 'pemilihan_events', eventId), { pemilih: [...(event.pemilih || []), ...pemilihBaru], pemilihUids: arrayUnion(...pemilihBaru.map(p => p.uid)), ...pemilihInfoUpdates });
                    await logActivity(`Menambahkan ${pemilihTersedia.length} pemilih secara massal ke DPT`);
                    showToast(`${pemilihTersedia.length} pemilih berhasil diinput ke DPT.`);
                } catch (error) { showToast("Gagal memproses penambahan massal."); } 
                finally { setLoading(prev => ({...prev, all: false})); }
            }
        });
    };

    const handleHapusPemilihDariEvent = (voterId, voterName) => {
        setModalState({
            isOpen: true,
            title: 'Pencabutan Hak Pilih',
            message: `Anda akan menghapus "${voterName}" dari DPT event ini. Suara yang sudah masuk (jika ada) mungkin akan terpengaruh. Lanjutkan pencabutan?`,
            confirmText: 'Ya, Cabut Hak Pilih',
            isDanger: true,
            onConfirm: async () => {
                // Setelah bilik dibuka, status memilih terkunci di firestore.rules (anti manipulasi hasil):
                // hanya Master yang boleh mencabut hak pilih pada event yang sudah berjalan.
                if (eventHasStarted(event) && !isMaster) { showToast("Bilik sudah dibuka: pencabutan hak pilih hanya bisa dilakukan Master."); return; }
                const pemilihBaru = event.pemilih.filter(p => p.uid !== voterId);
                try {
                    await updateDoc(doc(db, 'pemilihan_events', eventId), { pemilih: pemilihBaru, pemilihUids: arrayRemove(voterId), [`pemilihInfo.${voterId}`]: deleteField() });
                    await logActivity(`Mencabut hak pilih DPT untuk ${voterName}`);
                    showToast(`Hak pilih ${voterName} dicabut.`);
                } catch (error) { showToast("Sistem gagal menghapus pemilih."); }
            }
        });
    };

    const handleHapusSemuaFiltered = () => {
        setModalState({
            isOpen: true,
            title: 'Penghapusan Massal DPT',
            message: `PERINGATAN: Sistem akan menghapus ${pemilihDiEvent.length} pemilih yang ada di daftar saat ini dari DPT. Pastikan filter pencarian Anda sudah benar. Lanjutkan?`,
            confirmText: 'Ya, Hapus Terfilter',
            isDanger: true,
            onConfirm: async () => {
                if (eventHasStarted(event) && !isMaster) { showToast("Bilik sudah dibuka: pencabutan hak pilih hanya bisa dilakukan Master."); return; }
                setLoading(prev => ({...prev, removeFiltered: true}));
                const uidsToRemove = new Set(pemilihDiEvent.map(p => p.uid));
                const pemilihBaru = event.pemilih.filter(p => !uidsToRemove.has(p.uid));
                const pemilihInfoUpdates = {};
                uidsToRemove.forEach(uid => { pemilihInfoUpdates[`pemilihInfo.${uid}`] = deleteField(); });

                try {
                    await updateDoc(doc(db, 'pemilihan_events', eventId), { pemilih: pemilihBaru, pemilihUids: arrayRemove(...uidsToRemove), ...pemilihInfoUpdates });
                    await logActivity(`Menghapus ${pemilihDiEvent.length} pemilih terfilter dari DPT`);
                    showToast(`${pemilihDiEvent.length} pemilih dihapus dari DPT.`);
                    setCurrentPageEvent(1); 
                } catch (error) { showToast("Sistem gagal memproses penghapusan massal."); } 
                finally { setLoading(prev => ({...prev, removeFiltered: false})); }
            }
        });
    };

    // --- RENDERS ---
    if (!isAuthorized) {
        return (
            <div className="manage-voters-wrapper">
                <div className="guard-container">
                    <ShieldAlert size={64} color="#ef4444" style={{marginBottom: 16}}/>
                    <h2>Akses Tertutup</h2>
                    <p>Wewenang operasional Anda tidak mencakup pengaturan DPT event ini.</p>
                    <Link to="/admin" className="btn btn-primary" style={{marginTop: 20}}>Kembali ke Dasbor Utama</Link>
                </div>
            </div>
        );
    }

    if (!isMaster && hasPanitiaRights && !isRoleActive) {
        return (
            <div className="manage-voters-wrapper">
                <div className="guard-container warning">
                    <AlertTriangle size={64} color="#d97706" />
                    <h2>Sesi Panitia Tidak Aktif</h2>
                    <p>Ubah peran (Role) Anda menjadi <strong>"Panitia E-Voting"</strong> melalui menu navigasi untuk mengelola DPT.</p>
                </div>
            </div>
        );
    }

    if (!event) return <EventLoadState status={eventStatus} loadingText="Inisialisasi Data Pemilih..." />;

    return (
        <div className="manage-voters-wrapper">
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
            <ConfirmationModal modalState={modalState} setModalState={setModalState} />

            <header className="page-header">
                <div>
                    <h1 className="page-title">Manajemen DPT (Daftar Pemilih Tetap)</h1>
                    <p className="page-subtitle">Saring dan tetapkan mahasiswa yang memiliki hak suara pada pemilihan ini.</p>
                </div>
            </header>

            <div className="main-grid">
                
                {/* --- KARTU KIRI: MAHASISWA TERSEDIA (BELUM MASUK DPT) --- */}
                <div className="card split-card">
                    <div className="card-header-sticky">
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
                            <h3 className="card-title"><Users size={18} /> Pemilih Tersedia ({pemilihTersedia.length})</h3>
                        </div>
                        
                        <div className="filter-container">
                            <div className="input-with-icon">
                                <Search size={16} className="icon-input" />
                                <input maxLength={300} className="input form-input" value={searchTermTersedia} onChange={(e) => {setSearchTermTersedia(e.target.value); setCurrentPageTersedia(1);}} placeholder="Cari nama atau email..." />
                            </div>
                            <div className="filter-row-small">
                                <div className="input-with-icon" style={{flex: 1}}>
                                    <ListFilter size={16} className="icon-input" />
                                    <select className="input form-input" value={prodiFilterTersedia} onChange={(e) => {setProdiFilterTersedia(e.target.value); setCurrentPageTersedia(1);}}>
                                        {prodiOptions.map(p => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                </div>
                                <div className="input-with-icon" style={{flex: 1}}>
                                    <ListFilter size={16} className="icon-input" />
                                    <select className="input form-input" value={angkatanFilterTersedia} onChange={(e) => {setAngkatanFilterTersedia(e.target.value); setCurrentPageTersedia(1);}}>
                                        {availableAngkatan.map(y => <option key={y} value={y}>{y === 'Semua' ? 'Angkatan' : y}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <button onClick={handleTambahSemua} className="btn btn-outline-primary" style={{width: '100%'}} disabled={loading.all || pemilihTersedia.length === 0}>
                            {loading.all ? 'Memproses Massal...' : <><UserPlus size={16} /> Input Semua Hasil Filter ke DPT</>}
                        </button>
                    </div>

                    <div className="voter-list">
                        {initialLoading ? [...Array(5)].map((_, i) => <SkeletonLoader key={i} />)
                         : paginatedTersedia.length > 0 ? paginatedTersedia.map(voter => (
                            <div key={voter.uid} className="voter-item">
                                <div className="voter-info-block">
                                    <p className="voter-name">{voter.namaLengkap}</p>
                                    <p className="voter-detail">{voter.nim} • <span className="prodi-tag">{voter.prodi}</span></p>
                                </div>
                                <button onClick={() => handleTambahPemilihKeEvent(voter)} className="btn-action-icon success" disabled={loading[voter.uid]} title="Input ke DPT">
                                    {loading[voter.uid] ? <Loader2 size={16} className="animate-spin"/> : <UserPlus size={16} />}
                                </button>
                            </div>
                         ))
                         : <EmptyState message="Tidak ada pemilih tersedia atau filter tidak cocok." />}
                    </div>
                    <PaginationControls currentPage={currentPageTersedia} totalPages={totalPagesTersedia} onPageChange={setCurrentPageTersedia} />
                </div>

                {/* --- KARTU KANAN: DPT EVENT INI --- */}
                <div className="card split-card highlight-card">
                    <div className="card-header-sticky highlight-header">
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
                            <h3 className="card-title text-primary"><UserCheck size={18} /> Validasi DPT ({pemilihDiEvent.length})</h3>
                            <button onClick={handleSalinEmail} className="btn btn-primary" style={{padding: '6px 12px', fontSize: '0.8rem'}}>
                                Salin Semua Email
                            </button>
                        </div>
                        
                        <div className="filter-container">
                            <div className="input-with-icon">
                                <Search size={16} className="icon-input" />
                                <input maxLength={300} className="input form-input" value={searchTermEvent} onChange={(e) => {setSearchTermEvent(e.target.value); setCurrentPageEvent(1);}} placeholder="Cari nama pemilih DPT..." />
                            </div>
                            <div className="filter-row-small">
                                <div className="input-with-icon" style={{flex: 1}}>
                                    <ListFilter size={16} className="icon-input" />
                                    <select className="input form-input" value={prodiFilterEvent} onChange={(e) => {setProdiFilterEvent(e.target.value); setCurrentPageEvent(1);}}>
                                        {prodiOptions.map(p => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                </div>
                                <div className="input-with-icon" style={{flex: 1}}>
                                    <ListFilter size={16} className="icon-input" />
                                    <select className="input form-input" value={angkatanFilterEvent} onChange={(e) => {setAngkatanFilterEvent(e.target.value); setCurrentPageEvent(1);}}>
                                        {availableAngkatan.map(y => <option key={y} value={y}>{y === 'Semua' ? 'Angkatan' : y}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <button onClick={handleHapusSemuaFiltered} className="btn btn-outline-danger" style={{width: '100%'}} disabled={loading.removeFiltered || pemilihDiEvent.length === 0}>
                            {loading.removeFiltered ? 'Mencabut Massal...' : <><UserX size={16} /> Cabut Massal Hasil Filter</>}
                        </button>
                    </div>

                    <div className="voter-list">
                        {event.pemilih?.length > 0 ? (
                            paginatedEvent.length > 0 ? paginatedEvent.map(p => (
                                <div key={p.uid} className="voter-item in-dpt">
                                    <div className="voter-info-block">
                                        <p className="voter-name">{p.nama}</p>
                                        <p className="voter-detail">{p.nim} • <span className="prodi-tag">{p.prodi}</span></p>
                                    </div>
                                    <button onClick={() => handleHapusPemilihDariEvent(p.uid, p.nama)} className="btn-action-icon danger" title="Cabut dari DPT">
                                        <UserX size={16} />
                                    </button>
                                </div>
                            )) : <EmptyState message="Tidak ada pemilih DPT yang cocok dengan filter." />
                        ) : (
                            <EmptyState message="Daftar Pemilih Tetap (DPT) masih kosong." />
                        )}
                    </div>
                    <PaginationControls currentPage={currentPageEvent} totalPages={totalPagesEvent} onPageChange={setCurrentPageEvent} />
                </div>

            </div>
            <div style={{height: '40px'}}></div>
        </div>
    );
};

// --- CSS INJECTION (Tema Resmi & Clean Split View) ---

export default PanitiaKelolaPemilih;