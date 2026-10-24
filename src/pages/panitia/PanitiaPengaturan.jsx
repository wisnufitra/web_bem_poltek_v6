// src/pages/panitia/PanitiaPengaturan.js
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { createPetugasAccount, revokePetugasAccount } from '../../utils/petugasAuth';
import { resetSuara, upgradeEventToV2, isV2, eventHasStarted } from '../../utils/evotingV2';

import { Clock, FileText, Bell, BarChart, AlertTriangle, X, MonitorPlay, Send, Trash2, Play, StopCircle, RefreshCcw, Monitor, Users, Plus, Copy, ShieldAlert, AlertCircle, RotateCcw } from 'lucide-react';

// --- Helper Waktu ---
// Memastikan konversi waktu lokal ke format input YYYY-MM-DDThh:mm aman dari zona waktu
const formatDateTimeForInput = (date) => {
    if (!date || !(date instanceof Date) || isNaN(date)) return '';
    const d = new Date(date);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
};

const Toast = ({ message, clear }) => { 
    useEffect(() => { const timer = setTimeout(clear, 3000); return () => clearTimeout(timer); }, [clear]); 
    return <div className="toast">{message}</div>; 
};

const ConfirmationModal = ({ modalState, setModalState }) => {
    const [confirmText, setConfirmText] = useState('');
    useEffect(() => { if (modalState.isOpen) setConfirmText(''); }, [modalState.isOpen]);
    if (!modalState.isOpen) return null;
    
    const isConfirmationMatched = !modalState.requireConfirmationText || confirmText === modalState.requireConfirmationText;
    
    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                    <h3 className="modal-title">{modalState.title}</h3>
                    <button onClick={() => setModalState({ isOpen: false })} className="button-icon-close"><X size={20}/></button>
                </div>
                <p className="modal-message">{modalState.message}</p>
                
                {modalState.requireConfirmationText && (
                    <div style={{marginBottom: '20px', backgroundColor: '#fef2f2', padding: '16px', borderRadius: '8px', border: '1px solid #fecaca'}}>
                        <label className="label" style={{color: '#b91c1c'}}>Ketik persis nama event berikut untuk konfirmasi: <strong>{modalState.requireConfirmationText}</strong></label>
                        <input className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Ketik di sini..." style={{marginTop: '8px'}} />
                    </div>
                )}
                
                <div className="modal-actions">
                    <button className="button button-secondary" onClick={() => setModalState({ isOpen: false })}>Batal</button>
                    <button 
                        className={`button ${!isConfirmationMatched ? 'button-disabled' : 'button-danger-solid'}`} 
                        onClick={() => { if (isConfirmationMatched) { modalState.onConfirm(); setModalState({ isOpen: false }); } }} 
                        disabled={!isConfirmationMatched}
                    >
                        {modalState.confirmText || 'Konfirmasi'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const ToggleSwitch = ({ id, checked, onChange, label, disabled }) => (
    <div className="toggle-container">
        <label htmlFor={id} className="toggle-label">{label}</label>
        <label className="switch">
            <input type="checkbox" id={id} checked={checked} onChange={onChange} disabled={disabled} />
            <span className="slider round"></span>
        </label>
    </div>
);

const PanitiaPengaturan = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin(); 
    const [event, setEvent] = useState(null);

    // --- 🔒 SMART GUARD ---
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;

    // --- 🛠️ STRICT SCOPING CSS (Tema Resmi) ---
    useEffect(() => {
        const styleId = "panitia-pengaturan-styles-v3";
        if (!document.getElementById(styleId)) {
            const styleElement = document.createElement("style");
            styleElement.id = styleId;
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
        return () => {
            const style = document.getElementById(styleId);
            if (style) style.remove();
        };
    }, []); 

    // --- FETCH DATA ---
    useEffect(() => {
        if (!eventId || !isAuthorized) return;
        const eventDocRef = doc(db, 'pemilihan_events', eventId);
        const unsubscribe = onSnapshot(eventDocRef, (docSnap) => {
            if (docSnap.exists()) {
                setEvent({ id: docSnap.id, ...docSnap.data() });
            }
        });
        return () => unsubscribe();
    }, [eventId, isAuthorized]);
    
    // --- STATES ---
    const [namaEvent, setNamaEvent] = useState('');
    const [deskripsi, setDeskripsi] = useState('');
    const [allowAbstain, setAllowAbstain] = useState(false);
    const [publishResults, setPublishResults] = useState(false);
    
    // State Waktu
    const [jadwalMulai, setJadwalMulai] = useState('');
    const [jadwalSelesai, setJadwalSelesai] = useState('');
    const [pengumuman, setPengumuman] = useState('');
    
    const [loading, setLoading] = useState({});
    const [toastMessage, setToastMessage] = useState('');
    const [modalState, setModalState] = useState({ isOpen: false });
    const [now, setNow] = useState(new Date());

    const [isOfflineMode, setIsOfflineMode] = useState(false);
    const [jumlahBilik, setJumlahBilik] = useState(1);
    
    // State Petugas & UI Kiosk
    const [petugasList, setPetugasList] = useState([]);
    const [newPetugas, setNewPetugas] = useState({ username: '', role: 'registrasi', nama: '', penanggungJawab: '' });
    const [isUpgrading, setIsUpgrading] = useState(false);
    const [isCreatingPetugas, setIsCreatingPetugas] = useState(false);

    useEffect(() => {
        if (event) {
            setNamaEvent(event.namaEvent || '');
            setDeskripsi(event.deskripsi || '');
            setAllowAbstain(event.allowAbstain || false);
            setPublishResults(event.publishResults || false);
            
            // Konversi dari Firestore Timestamp ke input format
            setJadwalMulai(formatDateTimeForInput(event.tanggalMulai?.toDate()));
            setJadwalSelesai(formatDateTimeForInput(event.tanggalSelesai?.toDate()));
            
            setIsOfflineMode(event.isOfflineMode || false);
            setJumlahBilik(event.jumlahBilik || 1);
            setPetugasList(event.petugas || []);
        }
    }, [event]);

    // Sinkronisasi waktu berjalan setiap detik
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);
    
    // Kalkulasi Status Akurat Berdasarkan Waktu Server (Bukan Teks Manual)
    const computedStatus = useMemo(() => {
        if (!event) return 'loading';
        
        // Cek jika ada force override manual (opsional, tapi sebaiknya dihindari)
        if (event.status === 'berlangsung' || event.status === 'selesai') return event.status;
        
        const startTime = event.tanggalMulai?.toDate();
        const endTime = event.tanggalSelesai?.toDate();

        if (endTime && now > endTime) return 'selesai';
        if (startTime && now >= startTime) return 'berlangsung';
        return 'akan-datang';
    }, [event, now]);

    // 2026-07-29: firestore.rules sekarang menolak write ke pemilihan_events oleh panitia/petugas
    // begitu status == 'selesai' (hanya isMaster() yang masih boleh). Kunci UI ini juga supaya
    // panitia non-master tidak melihat kontrol edit yang ujungnya cuma gagal "permission-denied".
    // Master tetap boleh mengedit event yang sudah selesai (mis. untuk koreksi data pasca-penetapan).
    const isLockedFinished = computedStatus === 'selesai' && !isMaster;

    // Kalkulasi durasi pemilihan
    const durasiPemilihan = useMemo(() => {
        if(!jadwalMulai || !jadwalSelesai) return null;
        const diffMs = new Date(jadwalSelesai) - new Date(jadwalMulai);
        
        if(diffMs <= 0) return <span style={{color: '#ef4444', fontWeight: 'bold'}}>Waktu Selesai harus lebih besar dari Waktu Mulai!</span>;
        
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        let text = [];
        if (diffHrs > 24) text.push(`${Math.floor(diffHrs/24)} Hari`);
        if (diffHrs % 24 > 0) text.push(`${diffHrs % 24} Jam`);
        if (diffMins > 0) text.push(`${diffMins} Menit`);
        
        return <span style={{color: '#10b981', fontWeight: '600'}}>Durasi Terjadwal: {text.join(' ')}</span>;
    }, [jadwalMulai, jadwalSelesai]);

    const showToast = (message) => setToastMessage(message);
    const copyToClipboard = (text) => { navigator.clipboard.writeText(text); showToast('Berhasil disalin ke clipboard!'); };

    const handleUpdate = async (field, value, successMessage) => { 
        setLoading(prev => ({ ...prev, [field]: true })); 
        try { 
            await updateDoc(doc(db, 'pemilihan_events', eventId), { [field]: value }); 
            await logActivity(`Memperbarui "${field}" untuk event "${event.namaEvent}"`); 
            showToast(successMessage || 'Perubahan berhasil disimpan.'); 
        } catch (error) { showToast('Gagal menyimpan perubahan.'); } 
        finally { setLoading(prev => ({ ...prev, [field]: false })); } 
    };

    // LOGIKA PENYIMPANAN WAKTU UTAMA
    const doSimpanJadwal = async (mulai, selesai) => {
        setLoading(prev => ({...prev, jadwal: true}));
        try {
            // Kita menghapus penyimpanan "status" sebagai string, biarkan front-end lain menghitungnya
            // berdasarkan tanggalMulai dan tanggalSelesai agar presisi detiknya sama.
            await updateDoc(doc(db, 'pemilihan_events', eventId), {
                tanggalMulai: mulai,
                tanggalSelesai: selesai,
                status: 'otomatis' // Set status flag agar sistem tahu ini pakai timer
            });
            await logActivity(`Memperbarui jadwal untuk event "${event.namaEvent}"`);
            showToast("Jadwal berhasil diamankan ke dalam sistem.");
        } catch (error) { showToast("Gagal menyimpan jadwal."); }
        finally { setLoading(prev => ({...prev, jadwal: false})); }
    };

    const handleSimpanJadwal = () => {
        if (!jadwalMulai || !jadwalSelesai) return showToast("Jadwal mulai dan selesai harus diisi.");

        // Konversi string input kembali ke Object Date Javascript standar
        const mulai = new Date(jadwalMulai);
        const selesai = new Date(jadwalSelesai);

        if (selesai <= mulai) return showToast("Error: Jadwal selesai tidak boleh mendahului jadwal mulai.");

        // 2026-07-29 (audit "event-creation schedule validation missing"): sebelumnya jadwal dengan
        // Waktu Mulai yang sudah lewat, atau jarak Mulai-Selesai cuma beberapa detik, tersimpan
        // begitu saja tanpa peringatan -- panitia baru sadar setelah bilik langsung buka/tutup
        // seketika, bukan pada waktu yang mereka kira. Ini bukan hard-block, cuma konfirmasi.
        const nowCheck = new Date();
        if (mulai < nowCheck) {
            return setModalState({
                isOpen: true,
                title: 'Waktu Mulai Sudah Lewat',
                message: 'Waktu Mulai yang Anda atur sudah berada di masa lalu. Jika disimpan, bilik pencoblosan akan langsung berstatus "Berlangsung" seketika saat ini juga -- bukan menunggu jadwal tertentu di masa depan. Lanjutkan menyimpan?',
                onConfirm: () => doSimpanJadwal(mulai, selesai),
                confirmText: 'Ya, Simpan'
            });
        }
        const gapMs = selesai - mulai;
        if (gapMs < 60 * 1000) {
            return setModalState({
                isOpen: true,
                title: 'Durasi Pemilihan Sangat Singkat',
                message: `Jarak antara Waktu Mulai dan Waktu Selesai hanya sekitar ${Math.round(gapMs / 1000)} detik. Ini kemungkinan bukan yang Anda maksud. Lanjutkan menyimpan?`,
                onConfirm: () => doSimpanJadwal(mulai, selesai),
                confirmText: 'Ya, Simpan'
            });
        }

        doSimpanJadwal(mulai, selesai);
    };

    const handleKirimPengumuman = () => { 
        if (!pengumuman.trim()) return showToast("Teks pengumuman tidak boleh kosong."); 
        handleUpdate('pengumuman', { teks: pengumuman, timestamp: serverTimestamp() }, 'Pengumuman berhasil dikirim.'); 
        setPengumuman(''); 
    };

    const confirmHapusPengumuman = () => setModalState({ isOpen: true, title: 'Tarik Pengumuman', message: 'Anda yakin ingin menarik pengumuman yang sedang tayang di dasbor pemilih?', onConfirm: () => handleUpdate('pengumuman', null, 'Pengumuman berhasil ditarik.'), confirmText: 'Ya, Tarik' });
    const confirmManualStatusChange = (newStatus, statusText) => setModalState({ isOpen: true, title: `Paksa Status: "${statusText}"`, message: `PERINGATAN: Tindakan ini akan mengabaikan Timer otomatis dan memaksa status pemilihan menjadi "${statusText}". Lanjutkan?`, onConfirm: () => handleUpdate('status', newStatus, `Status berhasil di-override ke "${statusText}".`), confirmText: 'Ya, Ubah Paksa' });
    
    // E-Voting v2: reset memakai batch (pemilihInfo + hasil/suara). Firestore Rules hanya mengizinkan panitia
    // mereset SEBELUM bilik dibuka -- sesudahnya hitungan suara dikunci dan hanya Master yang bisa (koreksi
    // darurat). Pesannya dijelaskan di UI supaya panitia tidak bingung kenapa tombolnya ditolak.
    const confirmResetSuara = () => {
        if (!isV2(event)) return showToast('Aktifkan dulu sistem suara aman (banner di atas) sebelum mereset suara.');
        if (eventHasStarted(event) && !isMaster) {
            return showToast('Bilik sudah dibuka: hitungan suara dikunci dan tidak bisa direset oleh panitia. Hubungi Master jika benar-benar perlu.');
        }
        setModalState({
            isOpen: true, title: 'Hapus Seluruh Suara', message: 'Tindakan ini bersifat DESTRUKTIF. Semua suara masuk akan dihapus dan kembali ke angka 0. Status hak pilih mahasiswa juga akan di-reset.',
            requireConfirmationText: event.namaEvent, onConfirm: async () => {
                setLoading(prev => ({...prev, reset: true}));
                try {
                    await resetSuara(event);
                    await logActivity(`MERESET SEMUA SUARA di event "${event.namaEvent}"`);
                    showToast("Sistem berhasil dikosongkan.");
                } catch (error) { showToast("Gagal mereset data."); }
                finally { setLoading(prev => ({...prev, reset: false})); }
            }, confirmText: 'Ya, Reset Sistem'
        });
    };

    // Event lama (sebelum E-Voting v2) dinaikkan ke sistem suara aman: beri slot kandidat, isi pemilihUids,
    // pindahkan hitungan lama ke hasil/suara, buang data petugas lama (hash password).
    const handleUpgradeV2 = async () => {
        setIsUpgrading(true);
        try {
            await upgradeEventToV2(eventId);
            await logActivity(`Mengaktifkan sistem suara aman (v2) untuk event "${event.namaEvent}"`);
            showToast('Sistem suara aman berhasil diaktifkan.');
        } catch (error) {
            console.error(error);
            showToast(error?.code === 'permission-denied'
                ? 'Ditolak server: event yang sudah berjalan hanya bisa di-upgrade oleh Master.'
                : (error.message || 'Gagal mengaktifkan sistem suara aman.'));
        } finally { setIsUpgrading(false); }
    };

    // --- MANAJEMEN PETUGAS KIOSK ---
    // E-Voting v2: petugas = akun Firebase Auth sungguhan (src/utils/petugasAuth.js). Username & password
    // dibuat SISTEM (acak), ditampilkan SATU KALI. Password diverifikasi Firebase Auth; tidak ada hash di
    // Firestore. Firebase tidak mengizinkan mengganti password akun lain dari browser, jadi "reset" = cabut
    // akun lama lalu buat akun baru.
    const baseUrl = window.location.origin;
    const linkRegistrasi = `${baseUrl}/evoting/${eventId}/registrasi`;
    const linkBilik = `${baseUrl}/evoting/${eventId}/bilik-login`;

    const revealPasswordOnce = (petugasData, plainPassword) => {
        const link = petugasData.role === 'registrasi' ? linkRegistrasi : linkBilik;
        const roleName = petugasData.role === 'registrasi' ? 'Meja Registrasi' : 'Laptop Bilik';
        const waText = `*AKSES KIOSK E-VOTING*\n\nEvent: ${event.namaEvent}\nTugas: ${roleName}\n\n*Link Login:*\n${link}\n\n*Username:* ${petugasData.username}\n*Password:* ${plainPassword}\n\n_Mohon jaga kerahasiaan kredensial ini._`;
        navigator.clipboard.writeText(waText);
        setModalState({
            isOpen: true,
            title: 'Kredensial Akun Petugas',
            message: `Username: ${petugasData.username}  |  Password: ${plainPassword}  (${roleName}). Teks siap-kirim WA sudah otomatis tersalin ke clipboard. Ini SATU-SATUNYA kesempatan melihat password ini; sistem tidak menyimpannya.`,
            onConfirm: () => {},
            confirmText: 'Saya Sudah Menyalin'
        });
    };

    const handleAddPetugas = async () => {
        if (!newPetugas.username.trim()) { return showToast('Nama/ID petugas wajib diisi.'); }
        if (!isV2(event)) { return showToast('Aktifkan dulu sistem suara aman (banner di atas) sebelum membuat akun petugas.'); }
        setIsCreatingPetugas(true);
        try {
            const { password, entry } = await createPetugasAccount({
                eventId, baseName: newPetugas.username, petugasRole: newPetugas.role,
                nama: newPetugas.nama, penanggungJawab: newPetugas.penanggungJawab,
            });
            setPetugasList(prev => [...prev, entry]);
            setNewPetugas({ username: '', role: 'registrasi', nama: '', penanggungJawab: '' });
            showToast('Petugas berhasil ditambahkan!');
            revealPasswordOnce(entry, password);
        } catch (error) {
            console.error(error);
            showToast(error?.code === 'auth/operation-not-allowed'
                ? 'Login Email/Password belum diaktifkan di Firebase Authentication.'
                : 'Gagal menambah petugas.');
        }
        finally { setIsCreatingPetugas(false); }
    };

    const handleDeletePetugas = async (petugas) => {
        if(!window.confirm(`Cabut akses petugas Kiosk: ${petugas.username}?`)) return;
        try {
            await revokePetugasAccount(eventId, petugas);
            setPetugasList(prev => prev.filter(p => p.id !== petugas.id));
            showToast('Akses petugas dicabut.');
        } catch (error) { showToast('Gagal mencabut akses.'); }
    };

    const handleResetPassword = async (petugas) => {
        if (!window.confirm(`Buat kredensial baru untuk "${petugas.username}"? Akun lama akan langsung dicabut dan tidak bisa dipakai lagi.`)) return;
        try {
            const { password, entry } = await createPetugasAccount({
                eventId, baseName: petugas.username.split('-')[0], petugasRole: petugas.role,
                nama: petugas.nama, penanggungJawab: petugas.penanggungJawab,
            });
            await revokePetugasAccount(eventId, petugas);
            setPetugasList(prev => [...prev.filter(p => p.id !== petugas.id), entry]);
            showToast('Kredensial baru dibuat.');
            revealPasswordOnce(entry, password);
        } catch (error) { showToast('Gagal membuat kredensial baru.'); }
    };

    // --- RENDERS ---
    if (!isAuthorized) {
        return (
            <div className="pengaturan-page-wrapper">
                <div className="guard-container">
                    <ShieldAlert size={64} color="#ef4444" style={{marginBottom: 16}}/>
                    <h2>Akses Tertutup</h2>
                    <p>Sistem mendeteksi Anda tidak memiliki wewenang kepanitiaan untuk area ini.</p>
                    <Link to="/admin" className="button button-primary" style={{marginTop: 20}}>Kembali ke Dasbor</Link>
                </div>
            </div>
        );
    }

    if (!isMaster && hasPanitiaRights && !isRoleActive) {
        return (
            <div className="pengaturan-page-wrapper">
                <div className="guard-container warning">
                    <AlertCircle size={64} color="#d97706" />
                    <h2>Sesi Panitia Tidak Aktif</h2>
                    <p>Anda saat ini menggunakan Role <strong>{activeRole?.position || 'Lainnya'}</strong>.</p>
                    <div className="guard-instruction">Harap ubah Role Anda menjadi <strong>"Panitia E-Voting"</strong> di menu navigasi samping untuk membuka setelan ini.</div>
                </div>
            </div>
        );
    }

    if (!event) return <div style={{padding: '40px', textAlign: 'center'}}>Memuat konfigurasi...</div>;

    return (
        <div className="pengaturan-page-wrapper settings-page">
            {toastMessage && <Toast message={toastMessage} clear={() => setToastMessage('')} />}
            <ConfirmationModal modalState={modalState} setModalState={setModalState} />

            <header className="page-header">
                <div>
                    <h1 className="page-title">Konfigurasi Sistem Pemilihan</h1>
                    <p className="page-subtitle">Atur presisi jadwal, mode pencoblosan, dan delegasi petugas TPS.</p>
                </div>
            </header>

            {/* 2026-07-29: banner penutupan -- selaras dengan firestore.rules yang sekarang menolak
                write ke event berstatus 'selesai' kecuali oleh Master. */}
            {computedStatus === 'selesai' && (
                <div className="locked-banner">
                    <ShieldAlert size={20} />
                    <span>
                        Pemilihan ini sudah ditutup — hanya Master yang dapat mengubah data lagi.
                        {isMaster && ' Anda login sebagai Master sehingga kontrol edit tetap aktif.'}
                    </span>
                </div>
            )}

            {!isV2(event) && (
                <div className="locked-banner" style={{background: '#fffbeb', borderColor: '#fcd34d', color: '#92400e', flexWrap: 'wrap', gap: 12}}>
                    <AlertTriangle size={20} />
                    <span style={{flex: 1, minWidth: 220}}>
                        <strong>Event ini belum memakai sistem suara aman (v2).</strong> Tanpa ini, pemilih belum bisa mencoblos dan akun petugas TPS belum bisa dibuat.
                        {eventHasStarted(event) && !isMaster && ' Event sudah berjalan, jadi hanya Master yang dapat mengaktifkannya.'}
                    </span>
                    <button type="button" className="button button-primary" onClick={handleUpgradeV2} disabled={isUpgrading || (eventHasStarted(event) && !isMaster)}>
                        {isUpgrading ? 'Mengaktifkan...' : 'Aktifkan Sistem Suara Aman'}
                    </button>
                </div>
            )}

            <div className="settings-grid">
                {/* 1. KARTU JADWAL (Ditingkatkan) */}
                <div className="card">
                    <div className="card-header-flex">
                        <h3 className="card-title"><Clock size={18} /> Timer & Status Waktu</h3>
                    </div>
                    <p className="card-subtitle">Waktu akan menjadi acuan pembukaan dan penutupan bilik secara otomatis.</p>
                    
                    <div className="status-display">
                        <div style={{display: 'flex', flexDirection: 'column', gap: '6px'}}>
                            <span style={{fontSize: '0.75rem', color: '#64748b', fontWeight: '700', letterSpacing: '0.5px'}}>DETEKSI STATUS SAAT INI:</span> 
                            <span className={`status-badge status-${computedStatus}`} style={{width: 'fit-content'}}>
                                <span className="status-dot"></span>{computedStatus.replace(/[_-]/g, ' ')}
                            </span>
                        </div>
                        <div style={{textAlign: 'right', fontSize: '0.85rem'}}>
                            {durasiPemilihan}
                        </div>
                    </div>
                    
                    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'}}>
                        <div>
                            <label className="label">Buka Bilik (Mulai)</label>
                            <input type="datetime-local" className="input" value={jadwalMulai} onChange={(e) => setJadwalMulai(e.target.value)} disabled={isLockedFinished} />
                        </div>
                        <div>
                            <label className="label">Tutup Bilik (Selesai)</label>
                            <input type="datetime-local" className="input" value={jadwalSelesai} onChange={(e) => setJadwalSelesai(e.target.value)} disabled={isLockedFinished} />
                        </div>
                    </div>

                    <button onClick={handleSimpanJadwal} className="button button-primary mt-16" disabled={loading.jadwal || isLockedFinished}>
                        {loading.jadwal ? 'Mensinkronkan ke Server...' : 'Kunci Jadwal Sistem'}
                    </button>
                </div>

                {/* 2. KARTU DETAIL EVENT */}
                <div className="card">
                    <div className="card-header-flex">
                        <h3 className="card-title"><FileText size={18} /> Informasi Pemilihan</h3>
                    </div>
                    <p className="card-subtitle">Informasi ini akan tertera di Dasbor Mahasiswa.</p>
                    
                    <label className="label">Nama Agenda</label>
                    <input className="input" value={namaEvent} onChange={(e) => setNamaEvent(e.target.value)} onBlur={() => handleUpdate('namaEvent', namaEvent)} disabled={isLockedFinished} />

                    <label className="label mt-16">Instruksi Tambahan (Opsional)</label>
                    <textarea className="input textarea-normal" rows="3" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} onBlur={() => handleUpdate('deskripsi', deskripsi)} placeholder="Contoh: Pemilih offline harap membawa KTM..." disabled={isLockedFinished} />

                    <div className="mt-16">
                        <ToggleSwitch id="abstainToggle" checked={allowAbstain} onChange={(e) => { setAllowAbstain(e.target.checked); handleUpdate('allowAbstain', e.target.checked); }} label="Sediakan Opsi Kotak Kosong (Abstain)" disabled={isLockedFinished} />
                    </div>
                </div>

                {/* 3. KARTU MODE PEMILIHAN (KIOSK) */}
                <div className="card mb-24 card-highlight card-span-full">
                    <div className="card-header-flex mb-16">
                        <div>
                            <h3 className="card-title"><Monitor size={20}/> Mode Pemungutan Fisik (TPS Kiosk)</h3>
                            <p className="card-subtitle-dynamic" style={{margin: '6px 0 0'}}>
                                {isOfflineMode ? <span style={{color: '#16a34a', fontWeight: '700'}}>MODE AKTIF: Sistem diubah ke sistem loket. Login pemilih akan dimatikan.</span> : "MODE NONAKTIF: Pemilih dapat mencoblos bebas dari perangkat pribadi (Online)."}
                            </p>
                        </div>
                        <ToggleSwitch id="offlineToggle" checked={isOfflineMode} onChange={(e) => { setIsOfflineMode(e.target.checked); handleUpdate('isOfflineMode', e.target.checked); }} label="" disabled={isLockedFinished} />
                    </div>
                    
                    {isOfflineMode && (
                        <div className="offline-settings animate-fade-in">
                            <hr className="divider" />
                            
                            <div className="layout-2-col">
                                {/* KOLOM KIRI: INFO & LINK */}
                                <div>
                                    <div className="form-group mb-24">
                                        <label className="label">Banyaknya Laptop Pencoblosan (Bilik)</label>
                                        <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                                            <input type="number" value={jumlahBilik} onChange={(e) => setJumlahBilik(e.target.value)} onBlur={() => handleUpdate('jumlahBilik', Number(jumlahBilik))} className="input input-small m-0" min="1" disabled={isLockedFinished} />
                                            <span style={{color: '#64748b', fontSize: '0.85rem'}}>Perangkat. Token akan didistribusikan merata ke bilik-bilik ini.</span>
                                        </div>
                                    </div>
                                    
                                    <h4 className="sub-heading mb-16"><MonitorPlay size={16}/> Tautan Instalasi Kiosk</h4>
                                    <div className="quick-links">
                                        <div className="link-item">
                                            <label className="label" style={{color: '#1e3a8a'}}>1. Link Laptop Panitia Registrasi (Pembuat Token)</label>
                                            <div className="input-with-button"> 
                                                <input value={linkRegistrasi} readOnly className="input input-readonly" />
                                                <button type="button" onClick={() => copyToClipboard(linkRegistrasi)} className="button-icon-square" title="Salin Link"><Copy size={16}/></button>
                                            </div>
                                        </div>
                                        <div className="link-item">
                                            <label className="label" style={{color: '#0f172a'}}>2. Link Layar Bilik Suara (Eksekusi Pencoblosan)</label>
                                            <div className="input-with-button"> 
                                                <input value={linkBilik} readOnly className="input input-readonly" />
                                                <button type="button" onClick={() => copyToClipboard(linkBilik)} className="button-icon-square" title="Salin Link"><Copy size={16}/></button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* KOLOM KANAN: MANAJEMEN PETUGAS */}
                                <div style={{backgroundColor: '#f8fafc', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0'}}>
                                    <h4 className="sub-heading"><Users size={16}/> Pembuatan Akun Petugas TPS</h4>
                                    <p style={{fontSize: '0.85rem', color: '#64748b', margin: '0 0 16px 0'}}>Delegasikan kredensial login khusus untuk panitia jaga.</p>
                                    
                                    <div className="petugas-form-box">
                                        <div style={{display: 'flex', gap: '12px', marginBottom: '12px'}}>
                                            <input placeholder="Nama/ID petugas (cth: meja1)" value={newPetugas.username} onChange={e => setNewPetugas({...newPetugas, username: e.target.value})} className="input m-0" style={{flex: 1}}/>
                                            <select value={newPetugas.role} onChange={e => setNewPetugas({...newPetugas, role: e.target.value})} className="input m-0" style={{width: '130px'}}>
                                                <option value="registrasi">Registrasi</option>
                                                <option value="bilik">Bilik</option>
                                            </select>
                                        </div>
                                        <p style={{fontSize: '0.8rem', color: '#64748b', margin: '0 0 16px 0'}}>Username lengkap & password dibuat otomatis oleh sistem dan ditampilkan satu kali setelah tombol di bawah ditekan.</p>
                                        <button type="button" onClick={handleAddPetugas} disabled={isCreatingPetugas} className="button button-primary"><Plus size={16}/> Daftarkan Akun</button>
                                    </div>

                                    <div className="table-responsive mt-16">
                                        <table className="data-table">
                                            <thead><tr><th>Akun</th><th>Kredensial</th><th>Aksi</th></tr></thead>
                                            <tbody>
                                                {petugasList.map((p, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <div style={{fontWeight: 700, color: '#1e293b'}}>{p.username}</div>
                                                            <div className={`role-badge mt-4 ${p.role === 'registrasi' ? 'reg' : 'bil'}`}>{p.role}</div>
                                                        </td>
                                                        <td>
                                                            {/* 2026-07-29: tidak ada lagi plaintext untuk ditampilkan (cuma
                                                                passwordHash tersimpan), jadi toggle show/hide dihapus. */}
                                                            <span style={{fontFamily: 'monospace', color: '#94a3b8', letterSpacing: '2px', fontStyle: 'italic'}}>
                                                                Akun terenkripsi Firebase Auth
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="action-icons-row">
                                                                <button type="button" onClick={() => handleResetPassword(p)} className="button-icon" title="Buat kredensial baru"><RotateCcw size={14}/></button>
                                                                <button type="button" onClick={() => handleDeletePetugas(p)} className="button-icon danger" title="Cabut akses"><Trash2 size={14}/></button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {petugasList.length === 0 && <tr><td colSpan="3" style={{textAlign: 'center', padding: '20px', color: '#94a3b8', fontStyle: 'italic'}}>Belum ada akun delegasi.</td></tr>}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* 4. KARTU PENGUMUMAN & PUBLIKASI */}
                <div className="card">
                    <div className="card-header-flex">
                        <h3 className="card-title"><Bell size={18} /> Siaran Pengumuman</h3>
                    </div>
                    <p className="card-subtitle">Pesan akan muncul (*pop-up*) seketika di dasbor pemilih yang sedang login.</p>
                    <textarea className="input textarea-normal" rows="3" value={pengumuman} onChange={(e) => setPengumuman(e.target.value)} placeholder="Tulis instruksi atau informasi mendadak..." disabled={isLockedFinished}></textarea>

                    <div className="announcement-actions">
                        <button onClick={handleKirimPengumuman} className="button button-primary" disabled={loading.pengumuman || isLockedFinished}>
                            {loading.pengumuman ? 'Memancarkan...' : <><Send size={16} /> Siarkan Sekarang</>}
                        </button>
                        {event?.pengumuman && (
                            <div className="current-announcement">
                                <p><strong>Siaran Berjalan:</strong> {event.pengumuman.teks}</p>
                                <button onClick={confirmHapusPengumuman} className="button-text-danger" disabled={isLockedFinished}><Trash2 size={14} /> Tarik Siaran</button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header-flex mb-16">
                        <h3 className="card-title"><BarChart size={18} /> Keterbukaan Publik</h3>
                        <ToggleSwitch id="publishToggle" checked={publishResults} onChange={(e) => { setPublishResults(e.target.checked); handleUpdate('publishResults', e.target.checked); }} label="" disabled={isLockedFinished} />
                    </div>
                    <p className="card-subtitle m-0" style={{lineHeight: 1.6}}>Apabila aktif, halaman <strong>Rekapitulasi Suara Final</strong> dapat dilihat seluruh pengguna yang sudah login setelah pemilihan berakhir. Aktifkan hanya saat hasil sudah siap diumumkan secara resmi.</p>
                    {isLockedFinished && <p className="card-subtitle m-0" style={{color: '#b91c1c', fontWeight: 600, marginTop: '8px'}}>Pemilihan sudah ditutup — hubungi Master untuk mengubah status publikasi ini.</p>}
                </div>

                {/* DANGER ZONE */}
                <div className="card danger-zone card-span-full">
                    <div className="card-header-flex">
                        <h3 className="card-title danger-title"><AlertTriangle size={18} /> Protokol Keadaan Darurat (Emergency Override)</h3>
                    </div>
                    <p className="card-subtitle">Gunakan instrumen ini HANYA jika terjadi *Force Majeure* yang mengharuskan intervensi sistem waktu otomatis.</p>
                    <div className="danger-actions">
                        <button onClick={() => confirmManualStatusChange('berlangsung', 'Berlangsung')} className="button button-warning" disabled={isLockedFinished}><Play size={16}/> Paksa Buka Akses Coblos</button>
                        <button onClick={() => confirmManualStatusChange('selesai', 'Selesai')} className="button button-danger" disabled={isLockedFinished}><StopCircle size={16}/> Paksa Tutup Akses Coblos</button>
                        <div style={{flex: 1}}></div>
                        <button onClick={confirmResetSuara} className="button button-danger-solid" disabled={isLockedFinished}><RefreshCcw size={16}/> HAPUS SELURUH SUARA</button>
                    </div>
                </div>
            </div>
            
            <div style={{height: '40px'}}></div>
        </div>
    );
};

const cssStyles = `
    /* ... (Semua CSS sudah diselaraskan menjadi skema biru institusi) ... */
    .pengaturan-page-wrapper { font-family: 'Inter', sans-serif; padding: 20px 16px; box-sizing: border-box; }
    .pengaturan-page-wrapper * { box-sizing: border-box; }
    
    .pengaturan-page-wrapper .guard-container { background: white; padding: 60px 20px; text-align: center; border-radius: 12px; border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); }
    .pengaturan-page-wrapper .guard-container h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
    .pengaturan-page-wrapper .guard-container p { color: #64748b; margin-bottom: 24px; }
    .pengaturan-page-wrapper .guard-container.warning { border-color: #fde047; }
    .pengaturan-page-wrapper .guard-instruction { background: #fef9c3; color: #a16207; padding: 16px; border-radius: 8px; font-size: 0.95rem; border: 1px solid #fef08a; text-align: left; line-height: 1.6; }

    .pengaturan-page-wrapper .page-header { margin-bottom: 32px; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px;}
    .pengaturan-page-wrapper .page-title { color: #1e3a8a; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .pengaturan-page-wrapper .page-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }
    .pengaturan-page-wrapper .settings-grid { display: grid; grid-template-columns: 1fr; gap: 24px; }

    .pengaturan-page-wrapper .locked-banner { display: flex; align-items: center; gap: 12px; background-color: #fef2f2; border: 1px solid #fca5a5; color: #b91c1c; padding: 16px 20px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; margin-bottom: 24px; }
    .pengaturan-page-wrapper .input:disabled, .pengaturan-page-wrapper .input:disabled::placeholder { background-color: #f1f5f9; color: #64748b; cursor: not-allowed; }
    .pengaturan-page-wrapper .button:disabled, .pengaturan-page-wrapper .button-text-danger:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }
    .pengaturan-page-wrapper .switch input:disabled + .slider { opacity: 0.5; cursor: not-allowed; }

    .pengaturan-page-wrapper .card { background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .pengaturan-page-wrapper .card-highlight { border-left: 4px solid #1e3a8a; }
    .pengaturan-page-wrapper .card-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;}
    .pengaturan-page-wrapper .card-title { margin: 0; color: #1e293b; font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 10px; text-transform: uppercase; }
    .pengaturan-page-wrapper .card-subtitle { margin: 0 0 20px 0; color: #64748b; font-size: 0.95rem; }
    .pengaturan-page-wrapper .card-subtitle-dynamic { margin-bottom: 16px; color: #94a3b8; font-size: 0.95rem; }
    
    .pengaturan-page-wrapper .label { display: block; margin: 0 0 8px 0; font-size: 0.85rem; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .input { width: 100%; padding: 12px 16px; border-radius: 8px; border: 1px solid #cbd5e0; font-size: 1rem; background-color: white; outline: none; margin-bottom: 16px; transition: border-color 0.2s; font-family: inherit;}
    .pengaturan-page-wrapper .input:focus { border-color: #1e3a8a; box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);}
    .pengaturan-page-wrapper .input-small { max-width: 140px; }
    .pengaturan-page-wrapper .input-readonly { background-color: #f8fafc; color: #475569; margin-bottom: 0; cursor: default;}
    .pengaturan-page-wrapper .textarea-normal { resize: vertical; min-height: 100px; }
    .pengaturan-page-wrapper .mt-16 { margin-top: 16px; }
    .pengaturan-page-wrapper .mt-4 { margin-top: 4px; }
    .pengaturan-page-wrapper .mb-16 { margin-bottom: 16px; }
    .pengaturan-page-wrapper .mb-24 { margin-bottom: 24px; }
    .pengaturan-page-wrapper .m-0 { margin: 0 !important; }

    .pengaturan-page-wrapper .button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; transition: all 0.2s; }
    .pengaturan-page-wrapper .button-primary { background-color: #1e3a8a; color: white; width: 100%; } .pengaturan-page-wrapper .button-primary:hover:not(:disabled) { background-color: #172554; transform: translateY(-1px);}
    .pengaturan-page-wrapper .button-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; } .pengaturan-page-wrapper .button-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; }
    .pengaturan-page-wrapper .button-disabled { background-color: #cbd5e1; color: #f8fafc; cursor: not-allowed; box-shadow: none; }
    
    .pengaturan-page-wrapper .button-icon { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 6px; border: 1px solid #e2e8f0; background-color: white; color: #64748b; cursor: pointer; transition: 0.2s; }
    .pengaturan-page-wrapper .button-icon:hover { background-color: #f1f5f9; color: #1e3a8a; border-color: #cbd5e1; }
    .pengaturan-page-wrapper .button-icon.danger:hover { background-color: #fef2f2; color: #ef4444; border-color: #fca5a5; }
    .pengaturan-page-wrapper .button-icon-square { display: flex; align-items: center; justify-content: center; width: 44px; padding: 0; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; color: #475569; cursor: pointer;}
    .pengaturan-page-wrapper .button-icon-square:hover { background: #e2e8f0; border-color: #94a3b8;}
    .pengaturan-page-wrapper .button-icon-close { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0;} .pengaturan-page-wrapper .button-icon-close:hover {color: #ef4444;}
    .pengaturan-page-wrapper .btn-invisible { background: none; border: none; cursor: pointer; padding: 4px; display: flex;} .pengaturan-page-wrapper .btn-invisible:hover {opacity: 0.7;}

    .pengaturan-page-wrapper .status-display { display: flex; justify-content: space-between; padding: 16px 20px; background-color: #f8fafc; border-radius: 8px; margin-bottom: 24px; align-items: center; border: 1px solid #e2e8f0;}
    .pengaturan-page-wrapper .status-badge { padding: 6px 14px; border-radius: 4px; color: white; font-weight: 700; font-size: 0.8rem; text-transform: uppercase; display: flex; align-items: center; gap: 8px; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .status-dot { width: 8px; height: 8px; border-radius: 50%; background-color: white; }
    .pengaturan-page-wrapper .status-berlangsung { background-color: #10b981;} 
    .pengaturan-page-wrapper .status-selesai { background-color: #ef4444;} 
    .pengaturan-page-wrapper .status-akan-datang { background-color: #d97706;}
    
    .pengaturan-page-wrapper .toggle-container { display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;}
    .pengaturan-page-wrapper .toggle-label { font-weight: 600; color: #1e293b; font-size: 0.95rem;}
    .pengaturan-page-wrapper .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
    .pengaturan-page-wrapper .switch input { opacity: 0; width: 0; height: 0; }
    .pengaturan-page-wrapper .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .3s; border-radius: 24px; }
    .pengaturan-page-wrapper .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.1);}
    .pengaturan-page-wrapper input:checked + .slider { background-color: #1e3a8a; } 
    .pengaturan-page-wrapper input:checked + .slider:before { transform: translateX(20px); }
    
    .pengaturan-page-wrapper .divider { border: 0; border-top: 1px dashed #cbd5e1; margin: 32px 0; }
    .pengaturan-page-wrapper .quick-links { display: flex; flex-direction: column; gap: 20px; }
    .pengaturan-page-wrapper .input-with-button { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
    .pengaturan-page-wrapper .sub-heading { font-size: 1.1rem; font-weight: 800; margin: 0 0 16px 0; display: flex; align-items: center; gap: 8px; color: #1e293b; text-transform: uppercase; }
    .pengaturan-page-wrapper .petugas-form-box { background: white; border: 1px solid #cbd5e1; padding: 20px; border-radius: 8px;}
    
    .pengaturan-page-wrapper .table-responsive { overflow-x: auto; background: white; border-radius: 8px; border: 1px solid #e2e8f0;}
    .pengaturan-page-wrapper .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .pengaturan-page-wrapper .data-table th { text-align: left; padding: 16px; border-bottom: 2px solid #e2e8f0; color: #64748b; font-weight: 700; background: #f8fafc; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .data-table td { padding: 16px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; color: #1e293b; }
    .pengaturan-page-wrapper .role-badge { display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .role-badge.reg { background-color: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe;}
    .pengaturan-page-wrapper .role-badge.bil { background-color: #fce7f3; color: #9d174d; border: 1px solid #fbcfe8;}
    .pengaturan-page-wrapper .action-icons-row { display: flex; gap: 8px; }

    .pengaturan-page-wrapper .announcement-actions { margin-top: 24px; display: flex; flex-direction: column; gap: 16px; }
    .pengaturan-page-wrapper .current-announcement { background-color: #fefce8; border: 1px solid #fef08a; padding: 16px; border-radius: 8px; }
    .pengaturan-page-wrapper .current-announcement p { margin: 0; color: #a16207; font-size: 0.95rem; }
    .pengaturan-page-wrapper .button-text-danger { background: none; border: none; color: #ef4444; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; padding: 0; margin-top: 12px; font-size: 0.85rem; transition: 0.2s;}
    .pengaturan-page-wrapper .button-text-danger:hover { color: #b91c1c; }

    .pengaturan-page-wrapper .danger-zone { border: 2px solid #fca5a5; background: #fef2f2; } 
    .pengaturan-page-wrapper .danger-title { color: #b91c1c; }
    .pengaturan-page-wrapper .danger-actions { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
    .pengaturan-page-wrapper .button-warning { background-color: #d97706; color: white; } .pengaturan-page-wrapper .button-warning:hover { background-color: #b45309;}
    .pengaturan-page-wrapper .button-danger { background-color: transparent; color: #ef4444; border-color: #fca5a5; } .pengaturan-page-wrapper .button-danger:hover { background-color: #ef4444; color: white;}
    .pengaturan-page-wrapper .button-danger-solid { background-color: #dc2626; color: white; box-shadow: 0 4px 10px rgba(220, 38, 38, 0.3);} .pengaturan-page-wrapper .button-danger-solid:hover { background-color: #b91c1c;}
    
    .pengaturan-page-wrapper .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: #1e3a8a; color: white; padding: 14px 24px; border-radius: 8px; z-index: 3000; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); font-weight: 600;}
    
    .pengaturan-page-wrapper .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.7); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px;}
    .pengaturan-page-wrapper .modal-content { background-color: white; padding: 32px; border-radius: 12px; width: 100%; max-width: 500px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; overflow-y: auto;}
    .pengaturan-page-wrapper .modal-title { margin: 0 0 8px 0; color: #0f172a; font-size: 1.4rem; font-weight: 800; }
    .pengaturan-page-wrapper .modal-message { margin: 0 0 24px 0; color: #475569; line-height: 1.6; font-size: 0.95rem; }
    .pengaturan-page-wrapper .modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px; }

    @media (min-width: 768px) {
        .pengaturan-page-wrapper .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .pengaturan-page-wrapper .settings-grid { grid-template-columns: repeat(2, 1fr); }
        .pengaturan-page-wrapper .card-span-full { grid-column: 1 / -1; }
        .pengaturan-page-wrapper .button-primary { width: auto; align-self: flex-start; }
        .pengaturan-page-wrapper .announcement-actions { flex-direction: row-reverse; justify-content: space-between; align-items: flex-start; }
        .pengaturan-page-wrapper .danger-actions { flex-direction: row; }
        .pengaturan-page-wrapper .layout-2-col { display: grid; grid-template-columns: 1fr 1.2fr; gap: 32px; }
    }
`;

export default PanitiaPengaturan;