// src/pages/panitia/PanitiaKelolaPemilih.js
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, collection, query, where, onSnapshot, deleteField, arrayUnion, arrayRemove } from 'firebase/firestore';
import { eventHasStarted } from '../../utils/evotingV2';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout'; 
import { logActivity } from '../../utils/logActivity';
import { UserPlus, UserX, Search, ListFilter, Users, Inbox, ChevronLeft, ChevronRight, Loader2, UserCheck, ShieldAlert, AlertTriangle, X, CheckCircle2 } from 'lucide-react';

const prodiOptions = ["Semua", "Teknokimia Nuklir", "Elektronika Instrumentasi", "Elektro Mekanika"];
const ITEMS_PER_PAGE = 10;

const Toast = ({ message, clear }) => { 
    useEffect(() => { const timer = setTimeout(clear, 3000); return () => clearTimeout(timer); }, [clear]); 
    return <div className="toast-notification"><CheckCircle2 size={16}/> {message}</div>; 
};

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
                    <button onClick={() => setModalState({ isOpen: false })} className="button-icon-close"><X size={20}/></button>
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
    const [event, setEvent] = useState(null);

    // STATE MODAL
    const [modalState, setModalState] = useState({ isOpen: false });

    // 🔒 SISTEM KEAMANAN
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;

    useEffect(() => {
        if (!eventId || !isAuthorized) return;
        const eventDocRef = doc(db, 'pemilihan_events', eventId);
        const unsubscribe = onSnapshot(eventDocRef, (docSnap) => {
            if (docSnap.exists()) setEvent({ id: docSnap.id, ...docSnap.data() });
        });
        return () => unsubscribe();
    }, [eventId, isAuthorized]);

    // --- Injeksi CSS Resmi ---
    useEffect(() => {
        if (!document.getElementById("panitia-pemilih-styles-v2")) {
            const styleElement = document.createElement("style");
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
        });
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

    if (!event) return <div style={{padding: '40px', textAlign: 'center'}}>Inisialisasi Data Pemilih...</div>;

    return (
        <div className="manage-voters-wrapper">
            {toastMessage && <Toast message={toastMessage} clear={() => setToastMessage('')} />}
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
                                <input className="input form-input" value={searchTermTersedia} onChange={(e) => {setSearchTermTersedia(e.target.value); setCurrentPageTersedia(1);}} placeholder="Cari nama atau email..." />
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
                                <input className="input form-input" value={searchTermEvent} onChange={(e) => {setSearchTermEvent(e.target.value); setCurrentPageEvent(1);}} placeholder="Cari nama pemilih DPT..." />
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
const cssStyles = `
    :root {
        --color-primary: #1e3a8a;
        --color-primary-dark: #172554;
        --color-accent: #d97706;
        --color-text-dark: #0f172a;
        --color-text-medium: #334155;
        --color-text-light: #64748b;
        --color-bg-body: #f1f5f9;
        --color-border: #e2e8f0;
        --radius-md: 8px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .manage-voters-wrapper { font-family: 'Inter', sans-serif; padding: 24px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark);}
    .manage-voters-wrapper * { box-sizing: border-box; }

    /* Security Guards */
    .manage-voters-wrapper .guard-container { background: white; padding: 60px 24px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .manage-voters-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800;}
    .manage-voters-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .manage-voters-wrapper .guard-container.warning { border-color: #fde047; }

    /* Headers */
    .page-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 4px 0 0 0; }
    
    .main-grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
    
    /* Split Cards */
    .card.split-card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; overflow: hidden; height: calc(100vh - 200px); min-height: 600px;}
    .card.highlight-card { border-left: 4px solid var(--color-primary); }
    
    .card-header-sticky { padding: 24px; border-bottom: 1px solid var(--color-border); background: #ffffff; z-index: 10; flex-shrink: 0;}
    .highlight-header { background: #f8fafc; }
    .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 8px; text-transform: uppercase;}
    .text-primary { color: var(--color-primary); }
    
    /* Filters */
    .filter-container { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
    .filter-row-small { display: flex; gap: 12px; }
    .input-with-icon { position: relative; width: 100%; }
    .icon-input { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); }
    .form-input { width: 100%; padding: 10px 12px 10px 38px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.9rem; font-family: inherit; color: var(--color-text-dark); transition: 0.2s; background: #ffffff;}
    .form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.1); }
    
    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; border: 1px solid transparent; transition: all 0.2s; font-family: inherit;}
    .btn-primary { background-color: var(--color-primary); color: white; } .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); }
    .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .btn-secondary:hover { background-color: var(--color-bg-body); }
    .btn-danger { background-color: #dc2626; color: white; } .btn-danger:hover:not(:disabled) { background-color: #b91c1c; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    .btn-outline-primary { background-color: #eff6ff; color: var(--color-primary); border: 1px solid #bfdbfe; font-weight: 700; } .btn-outline-primary:hover:not(:disabled) { background-color: #dbeafe; border-color: #93c5fd; }
    .btn-outline-danger { background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; } .btn-outline-danger:hover:not(:disabled) { background-color: #fee2e2; border-color: #fca5a5; }

    .btn-action-icon { padding: 8px; border-radius: 6px; cursor: pointer; border: 1px solid; display: flex; align-items: center; justify-content: center; background: white; transition: 0.2s; flex-shrink: 0;}
    .btn-action-icon.success { color: #16a34a; border-color: #86efac; } .btn-action-icon.success:hover:not(:disabled) { background-color: #dcfce7; }
    .btn-action-icon.danger { color: #dc2626; border-color: #fca5a5; } .btn-action-icon.danger:hover:not(:disabled) { background-color: #fef2f2; }
    .btn-action-icon:disabled { background-color: var(--color-bg-body); color: var(--color-text-light); border-color: var(--color-border); cursor: not-allowed;}
    .button-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;} .button-icon-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}

    /* Voter List Area */
    .voter-list { padding: 12px 24px; flex-grow: 1; overflow-y: auto; background-color: #ffffff; }
    .voter-item { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px dashed var(--color-border); transition: all 0.2s ease; border-radius: 6px;}
    .voter-item:hover { background-color: #f8fafc; }
    .voter-item.in-dpt { border-bottom-color: #e2e8f0; background-color: #f8fafc; margin-bottom: 4px; border: 1px solid var(--color-border);}
    .voter-item.in-dpt:hover { border-color: #cbd5e1; background-color: #ffffff;}
    
    .voter-info-block { flex-grow: 1; padding-right: 16px; overflow: hidden;}
    .voter-name { margin: 0 0 4px; font-weight: 700; color: var(--color-text-dark); font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .voter-detail { margin: 0; font-size: 0.8rem; color: var(--color-text-light); display: flex; align-items: center; gap: 6px;}
    .prodi-tag { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #475569; font-weight: 600;}
    
    .empty-state { text-align: center; color: var(--color-text-light); padding: 60px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; height:100%; }
    .empty-state svg { color: var(--color-border); margin-bottom: 16px; }
    .empty-state p { font-size: 0.95rem; font-weight: 600; margin: 0; }

    /* Pagination */
    .pagination { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #f8fafc; border-top: 1px solid var(--color-border); flex-shrink: 0;}
    .btn-page { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; background-color: white; color: var(--color-text-dark); border: 1px solid var(--color-border); border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem; transition: 0.2s;}
    .btn-page:hover:not(:disabled) { background-color: var(--color-bg-body); }
    .btn-page:disabled { background-color: transparent; color: var(--color-text-light); border-color: transparent; cursor: not-allowed; }
    .page-info { font-size: 0.85rem; color: var(--color-text-medium); font-weight: 600;}

    /* Modals & Utils */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 3000; padding: 20px; animation: fadeIn 0.2s ease-out; }
    .modal-content { background-color: white; padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 450px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
    .modal-title { margin: 0; color: var(--color-text-dark); font-size: 1.3rem; font-weight: 800; }
    .text-danger { color: #dc2626 !important; }
    .modal-message { margin: 0 0 24px 0; color: var(--color-text-medium); line-height: 1.6; font-size: 0.95rem; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
    
    .toast-notification { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: var(--color-primary); color: white; padding: 14px 24px; border-radius: var(--radius-md); z-index: 4000; font-weight: 600; box-shadow: var(--shadow-lg); animation: slideUp 0.3s ease; display: flex; align-items: center; gap: 10px;}
    
    .skeleton-item { padding: 16px; border-bottom: 1px dashed var(--color-border);}
    .skeleton-line { background-color: var(--color-border); border-radius: 4px; animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .skeleton-line.title { height: 16px; width: 50%; margin-bottom: 10px; }
    .skeleton-line.subtitle { height: 12px; width: 30%; }
    
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95);} to { opacity: 1; transform: scale(1);} }
    @keyframes slideUp { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    /* Scrollbars */
    .voter-list::-webkit-scrollbar { width: 6px; }
    .voter-list::-webkit-scrollbar-track { background: transparent; }
    .voter-list::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
    .voter-list::-webkit-scrollbar-thumb:hover { background-color: #94a3b8; }

    @media (min-width: 1024px) {
        .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .main-grid { grid-template-columns: 1fr 1fr; }
    }
`;

export default PanitiaKelolaPemilih;