// src/pages/AbsensiSC.js

import React, { useState, useRef } from 'react';
import { db } from '../firebase/firebaseConfig';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { Search, ShieldAlert, LogIn, LogOut, Loader, QrCode, CheckCircle, Clock, MapPin, Users, Hash, FileCheck2, PartyPopper } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { resizeImageToFile, uploadToGoogleDrive } from '../utils/driveUpload';
import { wibDateTimeToInstant } from '../utils/wibTime';
import { normalizeTicketCode, MIN_TICKET_LENGTH } from '../utils/scTicket';
import { useI18n } from '../i18n/I18nProvider';
import './AbsensiSC.css';

// Jendela waktu yang diizinkan untuk check-in/check-out (poin audit #7: sebelumnya AbsensiSC.js
// tidak punya validasi jendela waktu sama sekali, tidak konsisten dengan pengaman serupa di
// KelolaPeminjamanSC.js yang mengunci perubahan di luar rentang wajar).
const EARLY_CHECKIN_MINUTES = 60; // boleh check-in paling cepat 1 jam sebelum jadwal mulai
const LATE_WINDOW_MINUTES = 180; // sesi dianggap kedaluwarsa 3 jam setelah jadwal selesai

// --- Sub-Components ---
const SearchForm = ({ onSearch, loading }) => {
    const { t } = useI18n();
    const [ticketCode, setTicketCode] = useState('');
    const handleSubmit = (e) => {
        e.preventDefault();
        onSearch(ticketCode);
    };

    return (
        <div className="search-widget">
            <div className="search-icon-wrapper">
                <QrCode size={36} aria-hidden="true" />
            </div>
            <h2 className="form-title" style={{borderBottom: 'none', paddingBottom: 0, marginBottom: '8px'}}>{t('booking.attendTrackTitle')}</h2>
            <p className="absensi-subtitle">{t('booking.attendTrackDesc')}</p>

            <form onSubmit={handleSubmit} className="search-form">
                <div className="input-with-icon">
                    <Hash size={20} className="input-icon" aria-hidden="true" />
                    <input maxLength={300}
                        type="text"
                        value={ticketCode}
                        onChange={(e) => setTicketCode(e.target.value)}
                        placeholder={t('booking.attendPlaceholder')} aria-label={t('booking.attendInputLabel')} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                        className="modern-input search-input"
                        required
                    />
                </div>
                <button type="submit" className="btn-premium search-button" disabled={loading}>
                    {loading ? <Loader size={18} className="spinner-inline" aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
                    <span>{loading ? t('booking.attendSearching') : t('booking.attendSearch')}</span>
                </button>
            </form>
        </div>
    );
};

const BookingDetails = ({ data }) => {
    const { t, formatDate } = useI18n();
    const tanggal = data.tanggal ? formatDate(data.tanggal + 'T00:00:00', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return (
        <div className="booking-details-list">
            <p><MapPin size={18} aria-hidden="true" /> <strong>{t('booking.attendLocation')}</strong> <span>{data.lokasi}</span></p>
            <p><Users size={18} aria-hidden="true" /> <strong>{t('booking.attendOrganization')}</strong> <span>{data.organisasi}</span></p>
            <p><Clock size={18} aria-hidden="true" /> <strong>{t('booking.attendSchedule')}</strong> <span>{tanggal || '-'}, {data.waktuMulai} - {data.waktuSelesai} WIB</span></p>
        </div>
    );
};

const ActionCard = ({ title, icon, description, buttonText, onClick, disabled, type }) => {
    const { t } = useI18n();
    return (
        <div className={`action-box ${type}`}>
            <h3>{icon} {title}</h3>
            <p>{description}</p>
            <button type="button" onClick={onClick} className={`btn-premium btn-${type}`} disabled={disabled}>
                {disabled ? <><Loader size={18} className="spinner-inline" aria-hidden="true" /> {t('booking.processing')}</> : <>{icon} {buttonText}</>}
            </button>
        </div>
    );
};

const CompletedCard = () => {
    const { t } = useI18n();
    return (
        <div className="action-box completed">
            <h3><PartyPopper size={20} aria-hidden="true" /> {t('booking.attendDoneTitle')}</h3>
            <p>{t('booking.attendDoneDesc')}</p>
        </div>
    );
};

const StatusTimeline = ({ status }) => {
    const { t } = useI18n();
    const steps = [t('booking.attendStepSearch'), t('booking.attendStepIn'), t('booking.attendStepOut')];
    const currentStepIndex = status === 'found' ? 1 : status === 'checked-in' ? 2 : status === 'completed' ? 3 : 0;

    return (
        <div className="timeline-status">
            {steps.map((step, index) => (
                <React.Fragment key={index}>
                    <div className={`timeline-step ${index < currentStepIndex ? 'completed' : ''} ${index === currentStepIndex -1 ? 'active' : ''}`}>
                        <div className="timeline-dot">
                            {index < currentStepIndex -1 && <CheckCircle size={14} aria-hidden="true" />}
                        </div>
                        <div className="timeline-label">{step}</div>
                    </div>
                    {index < steps.length - 1 && <div className="timeline-connector"></div>}
                </React.Fragment>
            ))}
        </div>
    );
};


// --- Main Component ---
const AbsensiSC = () => {
    const { t } = useI18n();
    const [bookingData, setBookingData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const checkinFileRef = useRef(null);
    const checkoutFileRef = useRef(null);

    const handleSearch = async (ticketCode) => {
        if (!ticketCode.trim()) {
            setError(t('booking.attendErrEmpty'));
            return;
        }
        const kode = normalizeTicketCode(ticketCode);
        if (kode.length < MIN_TICKET_LENGTH) {
            setError(t('booking.attendErrShort'));
            return;
        }
        setLoading(true);
        setError('');
        setSuccessMessage('');
        setBookingData(null);

        // Dokumen `peminjamanSC` sekarang memakai ID = ticketCode (lihat FormPeminjamanSC.js);
        // publik hanya boleh `get` SATU dokumen kalau tahu persis ticketCode-nya -- query bebas
        // (list) atas seluruh collection sudah ditutup untuk publik di firestore.rules supaya
        // PII peminjam lain tidak bisa di-scrape.
        const bookingRef = doc(db, "peminjamanSC", kode);

        try {
            const docSnap = await getDoc(bookingRef);
            if (!docSnap.exists()) {
                setError(t('booking.attendErrNotFound'));
            } else {
                const data = { id: docSnap.id, ...docSnap.data() };

                // Tambahan: Cegah absensi jika status dibatalkan
                if (data.status === 'dibatalkan') {
                    setError(t('booking.attendErrCancelled'));
                    return;
                }

                // Validasi jendela waktu check-in/check-out (WIB eksplisit, lihat wibTime.js)
                const now = new Date();
                const eventStartTime = wibDateTimeToInstant(data.tanggal, data.waktuMulai);
                const eventEndTime = wibDateTimeToInstant(data.tanggal, data.waktuSelesai);
                const earliestCheckin = new Date(eventStartTime.getTime() - EARLY_CHECKIN_MINUTES * 60 * 1000);
                const latestAction = new Date(eventEndTime.getTime() + LATE_WINDOW_MINUTES * 60 * 1000);

                if (now < earliestCheckin) {
                    setError(t('booking.attendErrTooEarly', { time: data.waktuMulai, minutes: EARLY_CHECKIN_MINUTES }));
                    return;
                }
                if (now > latestAction) {
                    setError(t('booking.attendErrExpired'));
                    return;
                }

                setBookingData(data);
            }
        } catch (err) {
            setError(err && err.code === 'permission-denied' ? t('booking.attendErrDenied') : t('booking.attendErrGeneric'));
        } finally {
            setLoading(false);
        }
    };

    const handlePhotoUpload = async (event, action) => {
        const file = event.target.files[0];
        event.target.value = ''; // agar foto yang sama bisa dipilih ulang setelah gagal
        if (!file) return;
        if (!file.type.startsWith('image/')) { setError(t('booking.attendErrNotImage')); return; }

        setIsUploading(true);
        setError('');
        setSuccessMessage('');
        try {
            const resizedFile = await resizeImageToFile(file, 800, 0.7);
            const photoUrl = await uploadToGoogleDrive(resizedFile, ["Peminjaman_SC", bookingData.id], true);
            const bookingRef = doc(db, "peminjamanSC", bookingData.id);
            let updateData = {};

            if (action === 'checkin') {
                updateData = { waktuMulaiAktual: Timestamp.now(), fotoAwalBase64: photoUrl };
            } else if (action === 'checkout') {
                updateData = { waktuSelesaiAktual: Timestamp.now(), fotoAkhirBase64: photoUrl };
            }

            await updateDoc(bookingRef, updateData);
            setBookingData(prev => ({ ...prev, ...updateData }));
            setSuccessMessage(action === 'checkin' ? t('booking.attendCheckinOk') : t('booking.attendCheckoutOk'));

        } catch (error) {
            setError(t('booking.attendErrUpload'));
        } finally {
            setIsUploading(false);
        }
    };

    const getStatus = () => {
        if (!bookingData) return 'search';
        if (bookingData.waktuMulaiAktual && bookingData.waktuSelesaiAktual) return 'completed';
        if (bookingData.waktuMulaiAktual) return 'checked-in';
        return 'found';
    };

    const currentStatus = getStatus();

    return (
        <div className="root-wrapper">
            {/* Header Premium (Konsisten dengan Form dan Kelola) */}
            <header className="page-header-premium">
                <div className="header-content-wrapper">
                    <div className="header-icon-box"><QrCode size={40} strokeWidth={2} aria-hidden="true"/></div>
                    <h1 className="page-title">{t('booking.attendTitle')}</h1>
                    <p className="page-subtitle">{t('booking.attendSubtitle')}</p>
                </div>
            </header>

            {/* Overlap Main Content */}
            <main className="absensi-main-content">
                <div className="card absensi-card">
                    <AnimatePresence mode="wait">
                        {!bookingData ? (
                            <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <SearchForm onSearch={handleSearch} loading={loading} />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="details"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5 }}
                            >
                                <StatusTimeline status={currentStatus} />

                                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '24px', borderBottom: '2px solid var(--input-bg)', paddingBottom: '16px'}}>
                                    <h2 className="form-title" style={{borderBottom: 'none', paddingBottom: 0, margin: 0}}>{t('booking.attendSessionTitle')}</h2>
                                    <span className="ticket-badge">#{bookingData.ticketCode}</span>
                                </div>

                                <BookingDetails data={bookingData} />

                                <div className="action-section">
                                    {currentStatus === 'found' && (
                                        <ActionCard
                                            title={t('booking.attendStep1Title')}
                                            icon={<LogIn size={20} aria-hidden="true" />}
                                            description={t('booking.attendStep1Desc')}
                                            buttonText={t('booking.attendStep1Button')}
                                            onClick={() => checkinFileRef.current.click()}
                                            disabled={isUploading}
                                            type="checkin"
                                        />
                                    )}
                                    {currentStatus === 'checked-in' && (
                                        <ActionCard
                                            title={t('booking.attendStep2Title')}
                                            icon={<LogOut size={20} aria-hidden="true" />}
                                            description={t('booking.attendStep2Desc')}
                                            buttonText={t('booking.attendStep2Button')}
                                            onClick={() => checkoutFileRef.current.click()}
                                            disabled={isUploading}
                                            type="checkout"
                                        />
                                    )}
                                    {currentStatus === 'completed' && <CompletedCard />}

                                    <input type="file" accept="image/*" capture="environment" ref={checkinFileRef} onChange={(e) => handlePhotoUpload(e, 'checkin')} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
                                    <input type="file" accept="image/*" capture="environment" ref={checkoutFileRef} onChange={(e) => handlePhotoUpload(e, 'checkout')} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {error && (
                        <div className="lock-reason-alert" role="alert" style={{marginTop: '24px'}}>
                            <ShieldAlert size={20} style={{color: '#ef4444'}} aria-hidden="true"/>
                            <span>{error}</span>
                        </div>
                    )}
                    {successMessage && (
                        <div className="lock-reason-alert" role="status" style={{marginTop: '24px', backgroundColor: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0'}}>
                            <FileCheck2 size={20} style={{color: '#16a34a'}} aria-hidden="true"/>
                            <span>{successMessage}</span>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AbsensiSC;
