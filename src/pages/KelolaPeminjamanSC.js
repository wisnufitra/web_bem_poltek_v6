// src/pages/KelolaPeminjamanSC.js

import React, { useState, useRef, useCallback } from 'react';
import { db } from '../firebase/firebaseConfig';
import { collection, query, where, getDocs, getDoc, doc, updateDoc } from 'firebase/firestore';
import {
    Search, Save, Trash2, ShieldAlert, FileEdit, CheckCircle,
    Ticket, Hash, X, MapPin, Users, Briefcase,
    CalendarIcon, Clock, Loader
} from 'lucide-react';
import { getWIBDateString, getWIBTimeString, wibDateTimeToInstant } from '../utils/wibTime';
import { publicIdOf, normalizeTicketCode } from '../utils/scTicket';
import ConfirmDialog from '../components/common/ConfirmDialog';
import './KelolaPeminjamanSC.css';

const NotificationIcon = ({ type }) => {
    const style = { marginRight: '12px', flexShrink: 0 };
    if (type === 'error') {
        return <ShieldAlert size={24} style={style} />;
    }
    return <CheckCircle size={24} style={style} />;
};

const KelolaPeminjamanSC = () => {
    const [ticketCode, setTicketCode] = useState('');
    const [bookingData, setBookingData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [lockReason, setLockReason] = useState('');

    const [notification, setNotification] = useState({ show: false, message: '', type: 'success', closing: false });
    const notificationTimerRef = useRef(null);
    const [confirmation, setConfirmation] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

    const handleCloseNotification = useCallback(() => {
        if (notificationTimerRef.current) {
            clearTimeout(notificationTimerRef.current);
            notificationTimerRef.current = null;
        }
        setNotification(prev => ({ ...prev, closing: true }));
        setTimeout(() => {
            setNotification({ show: false, message: '', type: 'success', closing: false });
        }, 500); 
    }, []);

    const showNotification = useCallback((message, type = 'success') => {
        if (notificationTimerRef.current) {
            clearTimeout(notificationTimerRef.current);
        }
        setNotification({ show: true, message, type, closing: false }); 
        notificationTimerRef.current = setTimeout(handleCloseNotification, 3000);
    }, [handleCloseNotification]);

    const handleConfirmAction = () => {
        if (confirmation.onConfirm) {
            confirmation.onConfirm();
        }
        setConfirmation({ isOpen: false });
    };

    const handleSearch = async () => {
        if (!ticketCode.trim()) {
            showNotification('Nomor Tiket tidak boleh kosong.', 'error');
            return;
        }
        setLoading(true);
        setLockReason('');
        setBookingData(null);

        // PERBAIKAN KEAMANAN (KEBOCORAN PII): dokumen `peminjamanSC` sekarang memakai ID =
        // ticketCode (bukan lagi auto-id yang dicari lewat query where("ticketCode","==",...)).
        // Query bebas (list) atas collection ini sudah ditutup untuk publik di firestore.rules --
        // publik hanya boleh `get` SATU dokumen kalau tahu persis ticketCode-nya.
        const normalizedCode = normalizeTicketCode(ticketCode);
        const bookingRef = doc(db, "peminjamanSC", normalizedCode);

        try {
            const docSnap = await getDoc(bookingRef);
            if (!docSnap.exists()) {
                showNotification('Peminjaman dengan Nomor Tiket ini tidak ditemukan.', 'error');
            } else {
                const data = { id: docSnap.id, ...docSnap.data() };

                const now = new Date();
                // PERBAIKAN BUG TIMEZONE: bangun instant WIB eksplisit (bukan
                // `new Date(\`${tanggal}T${waktu}\`)` yang diinterpretasikan sebagai timezone
                // lokal perangkat -- lihat src/utils/wibTime.js).
                const eventStartTime = wibDateTimeToInstant(data.tanggal, data.waktuMulai);
                const eventEndTime = wibDateTimeToInstant(data.tanggal, data.waktuSelesai);
                const oneHourBefore = new Date(eventStartTime.getTime() - 60 * 60 * 1000);

                let isEditable = true;

                if (data.status === 'dibatalkan') {
                    isEditable = false;
                    setLockReason('Peminjaman ini telah dibatalkan.');
                } else if (data.waktuSelesaiAktual) {
                    isEditable = false;
                    setLockReason('Sesi peminjaman ini sudah selesai (check-out telah dilakukan).');
                } else if (now > eventEndTime) {
                    isEditable = false;
                    setLockReason('Jadwal ini sudah berlalu dan tidak dapat diubah lagi.');
                } else if (now >= oneHourBefore) {
                    isEditable = false;
                    setLockReason('Batas waktu perubahan telah berakhir (kurang dari 1 jam sebelum acara).');
                }

                setBookingData({ ...data, isEditable });
            }
        } catch (err) {
            console.error(err);
            showNotification('Terjadi kesalahan saat mencari tiket.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => setBookingData(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const redirectToSearch = () => {
        setTimeout(() => {
            setBookingData(null);
            setTicketCode('');
        }, 5000);
    };

    // currentPublicId = ID dokumen booking ini di `peminjamanSC_public` (BUKAN kode tiket, lihat scTicket.js)
    const checkAvailabilityForUpdate = async (lokasi, tanggal, waktuMulai, waktuSelesai, currentPublicId) => {
        // Definisi ruangan terkait (sama seperti di form)
        const ruanganTerkait = {
            'Lapangan Badminton Barat (Lantai 2)': ['Lapangan Badminton Barat & Timur (Lantai 2)'],
            'Lapangan Badminton Timur (Lantai 2)': ['Lapangan Badminton Barat & Timur (Lantai 2)'],
            'Lapangan Badminton Barat & Timur (Lantai 2)': ['Lapangan Badminton Barat (Lantai 2)', 'Lapangan Badminton Timur (Lantai 2)'],
        };
        
        const locationsToCheck = [lokasi, ...(ruanganTerkait[lokasi] || [])];
        // Baca dari collection publik non-PII (bukan `peminjamanSC` privat lagi).
        const q = query(
            collection(db, "peminjamanSC_public"),
            where("lokasi", "in", locationsToCheck),
            where("tanggal", "==", tanggal),
            where("status", "==", "aktif")
        );
        
        try {
            const snapshot = await getDocs(q);
            for (const document of snapshot.docs) {
                // PENTING: Jangan cek bentrok dengan jadwal lamanya sendiri
                if (document.id === currentPublicId) continue;

                const booking = document.data();
                if (waktuMulai < booking.waktuSelesai && waktuSelesai > booking.waktuMulai) {
                    return false; // Bentrok!
                }
            }
            return true; // Aman
        } catch (error) {
            console.error("Kesalahan saat mengecek ketersediaan:", error);
            return false;
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        
        // 1. Validasi Logika Jam
        if (bookingData.waktuMulai >= bookingData.waktuSelesai) {
            showNotification('Waktu selesai harus lebih dari waktu mulai.', 'error');
            return;
        }

        // 2. Validasi Jam Lampau di Hari Ini
        // PERBAIKAN BUG TIMEZONE: sebelumnya `hariIni` dihitung dari toISOString() (SELALU UTC)
        // sementara `currentHourMin` dari getHours()/getMinutes() (timezone lokal perangkat) --
        // dua basis timezone berbeda dibandingkan satu sama lain, salah terutama pukul
        // 00:00-06:59 WIB. Sekarang keduanya konsisten memakai WIB eksplisit.
        const hariIni = getWIBDateString();
        const currentHourMin = getWIBTimeString();

        if (bookingData.tanggal < hariIni) {
            showNotification('Tidak dapat mengubah jadwal ke tanggal yang sudah berlalu.', 'error');
            return;
        }
        if (bookingData.tanggal === hariIni && bookingData.waktuMulai < currentHourMin) {
            showNotification('Waktu mulai tidak valid karena jam tersebut sudah terlewat hari ini.', 'error');
            return;
        }

        setLoading(true);

        // 3. Cek Bentrok Jadwal (Kecuali tiket ini sendiri)
        const isAvailable = await checkAvailabilityForUpdate(
            bookingData.lokasi, 
            bookingData.tanggal, 
            bookingData.waktuMulai, 
            bookingData.waktuSelesai,
            publicIdOf(bookingData)
        );

        if (!isAvailable) {
            showNotification('Gagal! Rentang waktu yang baru sudah di-booking oleh pihak lain.', 'error');
            setLoading(false);
            return;
        }

        // Jika semua validasi lolos, baru simpan ke database.
        // Sinkronkan perubahan ke KEDUA collection (privat & publik non-PII, ID dokumen sama)
        // supaya kalender publik & cek bentrok jadwal ikut ter-update.
        const docRef = doc(db, "peminjamanSC", bookingData.id);
        const publicDocRef = doc(db, "peminjamanSC_public", publicIdOf(bookingData));
        const updatedSchedule = {
            tanggal: bookingData.tanggal,
            waktuMulai: bookingData.waktuMulai,
            waktuSelesai: bookingData.waktuSelesai,
        };
        try {
            await Promise.all([
                updateDoc(docRef, updatedSchedule),
                updateDoc(publicDocRef, updatedSchedule),
            ]);
            showNotification('Perubahan berhasil disimpan! Anda akan dialihkan dalam 5 detik.');
            redirectToSearch();
        } catch (err) {
            console.error(err);
            showNotification('Gagal menyimpan perubahan.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleCancelBooking = async () => {
        setConfirmation({
            isOpen: true,
            title: 'Konfirmasi Pembatalan',
            message: 'Apakah Anda yakin ingin membatalkan peminjaman ini? Aksi ini tidak dapat diurungkan.',
            confirmText: 'Ya, Batalkan',
            confirmType: 'danger',
            onConfirm: async () => {
                setLoading(true);
                const docRef = doc(db, "peminjamanSC", bookingData.id);
                const publicDocRef = doc(db, "peminjamanSC_public", publicIdOf(bookingData));
                try {
                    await Promise.all([
                        updateDoc(docRef, { status: 'dibatalkan' }),
                        updateDoc(publicDocRef, { status: 'dibatalkan' }),
                    ]);
                    showNotification('Peminjaman berhasil dibatalkan. Anda akan dialihkan dalam 5 detik.');
                    redirectToSearch();
                } catch (err) {
                    console.error(err);
                    showNotification('Gagal membatalkan peminjaman.', 'error');
                } finally {
                    setLoading(false);
                }
            }
        });
    };

    return (
        <div className="root-wrapper">
            {notification.show && (
                <div className={`notification-popup ${notification.type} ${notification.closing ? 'closing' : ''}`}>
                    <NotificationIcon type={notification.type} />
                    <span>{notification.message}</span>
                    <button aria-label="Tutup" onClick={handleCloseNotification} className="notification-close-btn"><X size={18}/></button>
                </div>
            )}
            
            {/* Header Premium Baru */}
            <header className="page-header-premium">
                <div className="header-content-wrapper">
                    <div className="header-icon-box"><FileEdit size={40} strokeWidth={2}/></div>
                    <h1 className="page-title">Kelola Peminjaman SC</h1>
                    <p className="page-subtitle">
                        Ubah detail atau batalkan jadwal peminjaman Anda melalui halaman ini.
                    </p>
                </div>
            </header>

            <main className="kelola-main-content">
                <div className="card kelola-container">
                    {!bookingData ? (
                        <div className="search-widget">
                            <div className="search-icon-wrapper">
                                <Ticket size={32} />
                            </div>
                            <h2 className="form-title" style={{borderBottom: 'none', paddingBottom: 0, marginBottom: '8px'}}>Lacak Peminjaman Anda</h2>
                            <p className="kelola-subtitle">Masukkan Nomor Tiket untuk melihat detail jadwal Anda.</p>
                            
                            <div className="search-form">
                                <div className="input-with-icon">
                                    <Hash size={20} className="input-icon" />
                                    <input maxLength={300}
                                        type="text"
                                        value={ticketCode}
                                        onChange={(e) => setTicketCode(e.target.value)}
                                        placeholder="Tempel Tiket di sini (cth: SC-ABCD2345)..."
                                        className="modern-input search-input"
                                    />
                                </div>
                                <button onClick={handleSearch} className="btn-premium search-button" disabled={loading}>
                                    {loading ? <Loader size={18} className="spinner"/> : <Search size={18} />}
                                    <span>{loading ? 'Mencari...' : 'Cari Tiket'}</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '2px solid var(--input-bg)', paddingBottom: '16px'}}>
                                <h2 className="form-title" style={{borderBottom: 'none', paddingBottom: 0, margin: 0}}>Detail Peminjaman</h2>
                                <span className="ticket-badge">#{bookingData.ticketCode}</span>
                            </div>

                            {lockReason && (
                                <div className="lock-reason-alert">
                                    <ShieldAlert size={20} style={{color: '#ef4444'}}/>
                                    <span>{lockReason}</span>
                                </div>
                            )}

                            <form onSubmit={handleUpdate} className="modern-form">
                                <div className="form-group">
                                    <label><MapPin size={18}/> <span>Lokasi Peminjaman</span></label>
                                    <input maxLength={300} type="text" value={bookingData.lokasi} className="modern-input" disabled />
                                </div>
                                <div className="form-group">
                                    <label><Users size={18}/> <span>Nama Penanggung Jawab</span></label>
                                    <input maxLength={300} type="text" value={bookingData.nama} className="modern-input" disabled />
                                </div>
                                <div className="form-group">
                                    <label><Briefcase size={18}/> <span>Organisasi / Keperluan</span></label>
                                    <input maxLength={300} type="text" value={bookingData.organisasi} className="modern-input" disabled />
                                </div>
                                
                                <div className="divider"></div>
                                
                                <p className="editable-section-title">Anda hanya dapat mengubah jadwal acara:</p>
                                
                                <div className="form-group">
                                    <label><CalendarIcon size={18}/> <span>Tanggal</span></label>
                                    <input type="date" name="tanggal" value={bookingData.tanggal} onChange={handleInputChange} className="modern-input" disabled={!bookingData.isEditable} required/>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label><Clock size={18}/> <span>Waktu Mulai</span></label>
                                        <input type="time" name="waktuMulai" value={bookingData.waktuMulai} onChange={handleInputChange} className="modern-input" disabled={!bookingData.isEditable} required/>
                                    </div>
                                    <div className="form-group">
                                        <label><Clock size={18}/> <span>Waktu Selesai</span></label>
                                        <input type="time" name="waktuSelesai" value={bookingData.waktuSelesai} onChange={handleInputChange} className="modern-input" disabled={!bookingData.isEditable} required/>
                                    </div>
                                </div>

                                {bookingData.isEditable && (
                                    <div className="action-buttons-premium">
                                        <button type="button" onClick={handleCancelBooking} className="btn-premium btn-danger" disabled={loading}>
                                            <Trash2 size={18}/> Batalkan Peminjaman
                                        </button>
                                        <button type="submit" className="btn-premium btn-submit-premium" disabled={loading} style={{width: 'auto', padding: '12px 24px'}}>
                                            {loading ? <><Loader size={18} className="spinner"/> Menyimpan</> : <><Save size={18}/> Simpan Perubahan</>}
                                        </button>
                                    </div>
                                )}
                            </form>
                        </div>
                    )}
                </div>
            </main>
            
            <ConfirmDialog
                open={!!confirmation.isOpen}
                title={confirmation.title}
                message={confirmation.message}
                confirmLabel={confirmation.confirmText}
                cancelLabel="Batal"
                danger={confirmation.confirmType !== 'primary' && confirmation.confirmType !== 'info'}
                onConfirm={handleConfirmAction}
                onCancel={() => setConfirmation({ isOpen: false })}
            />
        </div>
    );
};

export default KelolaPeminjamanSC;