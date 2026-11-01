// src/pages/DaftarPemilihan.js
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';
import { Search, ChevronDown, CalendarX, Box, FileText, Vote, BarChart2, Clock, CheckSquare, UserX, MapPin, AlertTriangle } from 'lucide-react';
import poltekLogo from '../assets/logo-poltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';
import { localeOf } from '../i18n/translate';
import { rich } from '../utils/richText';

// --- CSS Injection (Dipindahkan ke luar komponen) ---
const styleSheet = createStyleElement();
styleSheet.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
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
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    }

    .daftar-page { font-family: 'Inter', sans-serif; width: 100%; box-sizing: border-box; color: var(--color-text-dark); background-color: var(--color-bg-body); min-height: 100vh; padding-bottom: 40px;}
    .daftar-page .daftar-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    
    /* Hero Section */
    .daftar-page .hero-section { text-align: center; padding: 40px 24px; background-color: #ffffff; border-radius: var(--radius-lg); margin-bottom: 32px; border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); }
    .daftar-page .hero-logo { height: 64px; margin-bottom: 20px; }
    .daftar-page .main-heading { color: var(--color-primary-dark); font-size: 2.2rem; font-weight: 800; margin: 0 0 12px 0; letter-spacing: -0.5px; }
    .daftar-page .sub-heading { color: var(--color-text-medium); font-size: 1.05rem; margin: 0 0 32px 0; line-height: 1.6; max-width: 700px; margin-left: auto; margin-right: auto; }
    .daftar-page .hero-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 16px; }
    
    /* Buttons */
    .daftar-page .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 24px; text-decoration: none; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; transition: all 0.2s ease; cursor: pointer; border: 1px solid transparent; }
    .daftar-page .btn-primary { background-color: var(--color-primary); color: #ffffff; }
    .daftar-page .btn-primary:hover { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .daftar-page .btn-secondary { background-color: #ffffff; color: var(--color-text-medium); border-color: var(--color-border); }
    .daftar-page .btn-secondary:hover { background-color: #f8fafc; color: var(--color-text-dark); transform: translateY(-2px); box-shadow: var(--shadow-sm); }
    .daftar-page .btn-outline { background-color: transparent; color: var(--color-text-dark); border-color: var(--color-border); }
    .daftar-page .btn-outline:hover { background-color: #f1f5f9; }
    .daftar-page .w-100 { width: 100%; }

    /* Filter & Search */
    .daftar-page .filter-container { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .daftar-page .search-wrapper { flex-grow: 1; position: relative; min-width: 250px; }
    .daftar-page .search-input { width: 100%; padding: 14px 16px 14px 44px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; box-sizing: border-box; background-color: #fff; transition: all 0.2s; color: var(--color-text-dark);}
    .daftar-page .search-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1); }
    .daftar-page .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); }
    
    .daftar-page .select-wrapper { position: relative; min-width: 200px; }
    .daftar-page .status-select { width: 100%; padding: 14px 44px 14px 16px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; appearance: none; cursor: pointer; background-color: #fff; font-weight: 500; color: var(--color-text-dark); transition: all 0.2s;}
    .daftar-page .status-select:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1); }
    .daftar-page .select-arrow { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); pointer-events: none; }

    /* Event Cards */
    .daftar-page .event-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 24px; }
    .daftar-page .event-card { background-color: #ffffff; border-radius: var(--radius-md); border: 1px solid var(--color-border); padding: 24px; display: flex; flex-direction: column; transition: transform 0.2s, box-shadow 0.2s; }
    .daftar-page .event-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    
    .daftar-page .card-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 16px; gap: 12px;}
    .daftar-page .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    .daftar-page .card-organizer { color: var(--color-text-medium); margin: 0 0 16px 0; font-size: 0.9rem; }
    .daftar-page .card-organizer strong { color: var(--color-text-dark); }
    
    .daftar-page .status-badge { padding: 4px 10px; border-radius: 4px; color: white; font-weight: 700; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.5px; flex-shrink: 0;}
    .daftar-page .status-badge.akan-datang { background-color: #d97706; }
    .daftar-page .status-badge.berlangsung { background-color: #10b981; }
    .daftar-page .status-badge.selesai { background-color: #ef4444; }

    .daftar-page .date-info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 0.85rem; color: var(--color-text-light); background: #f8fafc; padding: 12px; border-radius: 6px; border: 1px solid #f1f5f9;}
    .daftar-page .date-info-block small { text-transform: uppercase; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.5px; }
    .daftar-page .date-info-block p { margin: 4px 0 0 0; font-weight: 600; color: var(--color-text-dark); }

    /* Timer */
    .daftar-page .timer-container { background-color: #ffffff; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0; border: 2px dashed #cbd5e1; }
    .daftar-page .timer-label { font-size: 0.75rem; font-weight: 700; color: var(--color-primary); display: flex; align-items: center; justify-content: center; gap: 6px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .daftar-page .timer-wrapper { display: flex; justify-content: center; gap: 20px; }
    .daftar-page .timer-segment { display: flex; flex-direction: column; align-items: center; }
    .daftar-page .timer-number { font-size: 1.8rem; font-weight: 800; color: var(--color-text-dark); line-height: 1; font-variant-numeric: tabular-nums;}
    .daftar-page .timer-text { font-size: 0.7rem; color: var(--color-text-light); text-transform: uppercase; font-weight: 700; margin-top: 4px; }

    /* Utilities */
    .daftar-page .flex-grow { flex-grow: 1; }
    .daftar-page .mt-auto { margin-top: auto; }
    .daftar-page .status-pill { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 16px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.9rem; border: 1px solid transparent; text-align: center; line-height: 1.4; box-sizing: border-box; width: 100%; }
    .daftar-page .status-pill svg { flex-shrink: 0; }
    .daftar-page .pill-success { background-color: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .daftar-page .pill-warning { background-color: #fefce8; color: #a16207; border-color: #fef08a; }
    .daftar-page .pill-info { background-color: #f1f5f9; color: var(--color-text-medium); border-color: var(--color-border); }
    .daftar-page .card-title { overflow-wrap: anywhere; }
    .daftar-page .card-organizer { overflow-wrap: anywhere; }
    .daftar-page .no-results { text-align: center; color: var(--color-text-light); padding: 60px 24px; background-color: #ffffff; border-radius: var(--radius-md); border: 1px dashed #cbd5e1; grid-column: 1 / -1; }
    
    .daftar-page .skeleton-card { background-color: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 24px; }
    .daftar-page .skeleton-pulse { background-color: #e2e8f0; border-radius: 4px; animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    /* ========================================================= */
    /* RESPONSIVE BREAKPOINT (MOBILE & TABLET)                   */
    /* ========================================================= */
    @media (max-width: 768px) {
        .daftar-page .daftar-container { padding: 16px; }

        .daftar-page .hero-section { padding: 28px 16px; margin-bottom: 20px; }
        .daftar-page .hero-logo { height: 48px; margin-bottom: 14px; }
        .daftar-page .main-heading { font-size: 1.5rem; }
        .daftar-page .sub-heading { font-size: 0.9rem; margin-bottom: 20px; }
        .daftar-page .hero-actions { flex-direction: column; gap: 10px; }
        .daftar-page .hero-actions .btn { width: 100%; }

        .daftar-page .filter-container { flex-direction: column; gap: 10px; }
        .daftar-page .search-wrapper { min-width: 0; }
        .daftar-page .select-wrapper { min-width: 0; }

        .daftar-page .event-grid { grid-template-columns: 1fr; gap: 16px; }
        .daftar-page .event-card { padding: 18px; }
        .daftar-page .card-header { flex-wrap: wrap; }
        .daftar-page .card-title { font-size: 1.1rem; }

        .daftar-page .date-info { flex-direction: column; gap: 10px; }
        .daftar-page .date-info-block[style*="text-align: right"] { text-align: left !important; }

        .daftar-page .timer-wrapper { gap: 12px; flex-wrap: wrap; justify-content: center; }
        .daftar-page .timer-number { font-size: 1.4rem; }
    }

    @media (max-width: 480px) {
        .daftar-page .main-heading { font-size: 1.3rem; }
        .daftar-page .hero-section { padding: 24px 12px; }
        .daftar-page .event-card { padding: 14px; }
        .daftar-page .timer-container { padding: 12px; }
    }
`;
document.head.appendChild(styleSheet);

// --- Komponen Timer (Optimized) ---
// Kunci satuan (hari/jam/menit/detik) dipakai sebagai kunci data; hanya labelnya yang diterjemahkan.
const unitLabel = (t, u) => {
    if (u === 'hari') return t('voter.list.unit.day');
    if (u === 'jam') return t('voter.list.unit.hour');
    if (u === 'menit') return t('voter.list.unit.min');
    if (u === 'detik') return t('voter.list.unit.sec');
    return u;
};

const CountdownTimer = React.memo(({ targetDate, status }) => {
    const { t } = useI18n();
    const calculateTimeLeft = () => {
        const difference = +new Date(targetDate) - +new Date();
        let timeLeft = {};

        if (difference > 0) {
            timeLeft = {
                hari: Math.floor(difference / (1000 * 60 * 60 * 24)),
                jam: Math.floor((difference / (1000 * 60 * 60)) % 24),
                menit: Math.floor((difference / 1000 / 60) % 60),
                detik: Math.floor((difference / 1000) % 60)
            };
        }
        return timeLeft;
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    useEffect(() => {
        const timer = setTimeout(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);
        return () => clearTimeout(timer);
    }); 

    if (!targetDate || status === 'selesai') return null;

    const timerComponents = [];
    // Hanya satuan nol di DEPAN yang disembunyikan ("00 hari" tidak perlu); nol di tengah tetap tampil
    // supaya "2 hari 0 jam 5 menit" tidak tampak sebagai "2 hari 5 menit".
    let started = false;
    Object.keys(timeLeft).forEach(interval => {
        if (timeLeft[interval]) started = true;
        if (!started && interval !== 'detik') return;
        timerComponents.push(
            <div key={interval} className="timer-segment">
                <span className="timer-number">{String(timeLeft[interval]).padStart(2, '0')}</span>
                <span className="timer-text">{unitLabel(t, interval)}</span>
            </div>
        );
    });
    
    if (!timerComponents.length) return null;

    return (
        <div className="timer-container">
            <span className="timer-label">
                <Clock size={14} aria-hidden="true" />
                {status === 'berlangsung' ? t('voter.common.timeLeftVoting') : t('voter.list.timerStarts')}
            </span>
            {/* tanpa aria-live: pembaruan tiap detik tidak boleh dibacakan pembaca layar */}
            <div className="timer-wrapper">
                {timerComponents}
            </div>
        </div>
    );
});

// Apakah uid ini tercantum dalam DPT event (toleran terhadap bentuk data lama/baru).
const isInDpt = (event, uid) => {
    if (!uid) return false;
    if (Array.isArray(event.pemilih) && event.pemilih.some((p) => p && p.uid === uid)) return true;
    if (Array.isArray(event.pemilihUids) && event.pemilihUids.includes(uid)) return true;
    return !!(event.pemilihInfo && event.pemilihInfo[uid]);
};

// --- Helper Component: Skeleton Card ---
const SkeletonCard = () => (
    <div className="skeleton-card">
        <div className="skeleton-pulse" style={{ height: '24px', width: '70%', marginBottom: '16px' }}></div>
        <div className="skeleton-pulse" style={{ height: '16px', width: '50%', marginBottom: '24px' }}></div>
        <div className="skeleton-pulse" style={{ height: '60px', width: '100%', marginBottom: '16px' }}></div>
        <div className="skeleton-pulse" style={{ height: '40px', width: '100%' }}></div>
    </div>
);

const DaftarPemilihan = () => {
    const { t, lang } = useI18n();
    const { profil } = useAdmin();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    const myUid = auth.currentUser?.uid;
    const [statusFilter, setStatusFilter] = useState('Semua');
    const [searchTerm, setSearchTerm] = useState('');
    const [now, setNow] = useState(new Date());

    // Kuota Spark: onSnapshot pada seluruh koleksi event membuat setiap suara masuk dibaca ulang oleh SETIAP halaman
    // ini yang terbuka. Diganti polling ringan (60 dtk, hanya saat tab terlihat); hitung-mundur tetap per detik.
    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const snapshot = await getDocs(query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc')));
                if (cancelled) return;
                setEvents(snapshot.docs.map(doc => ({ 
                    id: doc.id, 
                    ...doc.data(),
                    tanggalMulai: doc.data().tanggalMulai?.toDate(),
                    tanggalSelesai: doc.data().tanggalSelesai?.toDate()
                })));
                setLoadError(false);
            } catch (error) {
                console.error('Gagal memuat daftar pemilihan:', error);
                if (!cancelled) setLoadError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        const poll = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
        const onVisible = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', onVisible);
        const interval = setInterval(() => setNow(new Date()), 1000);

        return () => {
            cancelled = true;
            clearInterval(poll);
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [reloadTick]);

    const retryLoad = () => { setLoading(true); setReloadTick((n) => n + 1); };

    const processedEvents = useMemo(() => {
        return events.map(event => {
            let computedStatus;
            if (event.status === 'berlangsung' || event.status === 'selesai') {
                computedStatus = event.status;
            } else {
                const startTime = event.tanggalMulai;
                const endTime = event.tanggalSelesai;

                if (endTime && now > endTime) {
                    computedStatus = 'selesai';
                } else if (startTime && now >= startTime) {
                    computedStatus = 'berlangsung';
                } else {
                    computedStatus = 'akan datang';
                }
            }
            return { ...event, computedStatus };
        })
        .sort((a, b) => {
            if (a.computedStatus === 'berlangsung' && b.computedStatus !== 'berlangsung') return -1;
            if (a.computedStatus !== 'berlangsung' && b.computedStatus === 'berlangsung') return 1;
            return (b.tanggalMulai || 0) - (a.tanggalMulai || 0);
        });
    }, [events, now]);

    const filteredEvents = useMemo(() => {
        return processedEvents.filter(event => {
            const filterValue = statusFilter.toLowerCase();
            const eventStatus = event.computedStatus;
            
            const matchesFilter = filterValue === 'semua' || (filterValue === 'akan datang' && eventStatus === 'akan datang') || eventStatus === filterValue;
            
            // 2026-07-29: guard -- event lama / event yang belum lengkap datanya bisa saja tidak
            // punya namaEvent/ormawa, sehingga .toLowerCase() langsung crash & memutihkan halaman.
            const matchesSearch = (event.namaEvent || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                                  (event.ormawa || '').toLowerCase().includes(searchTerm.toLowerCase());
            return matchesFilter && matchesSearch;
        });
    }, [processedEvents, statusFilter, searchTerm]);

    const getStatusComponent = (status) => {
        let text = t('voter.list.status.upcoming');
        let className = 'status-badge akan-datang';

        if (status === 'berlangsung') {
            text = t('voter.list.status.ongoing');
            className = 'status-badge berlangsung';
        } else if (status === 'selesai') {
            text = t('voter.list.status.finished');
            className = 'status-badge selesai';
        }
        return <span className={className}>{text}</span>;
    };

    // Format tanggal-jam mengikuti bahasa halaman; zona waktu tetap zona perangkat (seperti sebelumnya).
    const formatDate = (date) => {
        if (!date) return t('voter.list.notSet');
        return new Intl.DateTimeFormat(localeOf(lang), {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        }).format(date);
    };

    return (
        <div className="daftar-page">
            <div className="daftar-container">
                {/* Hero Section */}
                <div className="hero-section">
                    <img loading="lazy" decoding="async" src={poltekLogo} alt={t('voter.list.logoAlt')} className="hero-logo" />
                    <h1 className="main-heading">{t('voter.list.title')}</h1>
                    <p className="sub-heading">
                        {rich(t('voter.list.welcome', { nama: profil?.namaTampilan || t('voter.common.student') }), { b: <strong /> })}
                    </p>
                    <div className="hero-actions">
                        <Link to="/admin/dashboard-pemilih" className="btn btn-primary">
                            <Box size={18} />
                            <span>{t('voter.list.openDash')}</span>
                        </Link>
                        <Link to="/admin/request-pemilihan" className="btn btn-secondary">
                            <FileText size={18} />
                            <span>{t('voter.list.requestNew')}</span>
                        </Link>
                    </div>
                </div>
                
                {/* Filter and Search Section */}
                <div className="filter-container">
                    <div className="search-wrapper">
                        <Search size={20} className="search-icon" />
                        <input maxLength={300} 
                            className="search-input" 
                            placeholder={t('voter.list.searchPlaceholder')}
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                        />
                    </div>
                    <div className="select-wrapper">
                        <select className="status-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            {/* value tetap Indonesia: logika penyaringan membandingkan nilai ini, hanya label yang diterjemahkan */}
                            <option value="Semua">{t('voter.list.filter.all')}</option>
                            <option value="Akan Datang">{t('voter.list.status.upcoming')}</option>
                            <option value="Berlangsung">{t('voter.list.status.ongoing')}</option>
                            <option value="Selesai">{t('voter.list.status.finished')}</option>
                        </select>
                        <ChevronDown size={20} className="select-arrow" />
                    </div>
                </div>

                {/* Event Cards Section */}
                {loading ? (
                    <div className="event-grid">
                        {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : filteredEvents.length > 0 ? (
                    <div className="event-grid">
                        {filteredEvents.map(event => (
                            <div key={event.id} className="event-card">
                                <div className="card-header">
                                    <h3 className="card-title">{event.namaEvent || t('voter.common.unnamed')}</h3>
                                    {getStatusComponent(event.computedStatus)}
                                </div>
                                <p className="card-organizer">{t('voter.common.organizer')} <strong>{event.ormawa || '-'}</strong></p>

                                <div className="date-info">
                                    <div className="date-info-block">
                                        <small>{t('voter.list.startTime')}</small>
                                        <p>{formatDate(event.tanggalMulai)}</p>
                                    </div>
                                    <div className="date-info-block" style={{textAlign: 'right'}}>
                                        <small>{t('voter.list.endTime')}</small>
                                        <p>{formatDate(event.tanggalSelesai)}</p>
                                    </div>
                                </div>
                                
                                <CountdownTimer 
                                    targetDate={event.computedStatus === 'berlangsung' ? event.tanggalSelesai : event.tanggalMulai} 
                                    status={event.computedStatus} 
                                />

                                <div className="flex-grow"></div>

                                {/* Tombol Navigasi: hanya pemilih yang tercantum dalam DPT yang ditawari masuk bilik.
                                    Keputusan akhir tetap di Bilik Suara dan aturan server; ini hanya petunjuk agar
                                    non-DPT tidak menekan tombol yang pasti ditolak. */}
                                {(() => {
                                    const isDpt = isInDpt(event, myUid);
                                    const hasVoted = !!(event.pemilihInfo && myUid && event.pemilihInfo[myUid]?.telahMemilih);
                                    if (event.computedStatus === 'selesai') {
                                        return event.publishResults ? (
                                            <Link to={`/admin/hasil-pemilihan/${event.id}`} className="btn btn-outline w-100 mt-auto">
                                                <BarChart2 size={18} /> {t('voter.list.viewResults')}
                                            </Link>
                                        ) : (
                                            <div className="status-pill pill-info mt-auto"><Clock size={18} /> {t('voter.list.resultsNotPublished')}</div>
                                        );
                                    }
                                    if (hasVoted) {
                                        return <div className="status-pill pill-success mt-auto"><CheckSquare size={18} /> {t('voter.common.cast')}</div>;
                                    }
                                    if (event.computedStatus === 'berlangsung') {
                                        if (!isDpt) return <div className="status-pill pill-info mt-auto"><UserX size={18} /> {t('voter.list.notInDptThis')}</div>;
                                        if (event.isOfflineMode) return <div className="status-pill pill-warning mt-auto"><MapPin size={18} /> {t('voter.common.attendTps')}</div>;
                                        return (
                                            <Link to={`/voting/${event.id}`} className="btn btn-primary w-100 mt-auto">
                                                <Vote size={18} /> {t('voter.common.enterBooth')}
                                            </Link>
                                        );
                                    }
                                    return isDpt
                                        ? <div className="status-pill pill-success mt-auto"><CheckSquare size={18} /> {t('voter.list.registered')}</div>
                                        : <div className="status-pill pill-info mt-auto"><UserX size={18} /> {t('voter.list.notInDpt')}</div>;
                                })()}
                            </div>
                        ))}
                    </div>
                ) : loadError && events.length === 0 ? (
                    <div className="no-results" role="alert">
                        <AlertTriangle size={48} style={{color: '#d97706', marginBottom: '16px'}} />
                        <h3 style={{color: '#334155', margin: '0 0 8px 0', fontSize: '1.25rem'}}>{t('voter.list.loadFailTitle')}</h3>
                        <p style={{margin: '0 0 16px'}}>{t('voter.common.checkConnection')}</p>
                        <button type="button" className="btn btn-primary" onClick={retryLoad}>{t('common.retry')}</button>
                    </div>
                ) : (
                    <div className="no-results">
                        <CalendarX size={48} style={{color: '#94a3b8', marginBottom: '16px'}} />
                        <h3 style={{color: '#334155', margin: '0 0 8px 0', fontSize: '1.25rem'}}>{events.length === 0 ? t('voter.list.noSchedulesTitle') : t('voter.list.noMatchTitle')}</h3>
                        <p style={{margin: 0}}>{events.length === 0 ? t('voter.list.noSchedulesText') : t('voter.list.noMatchText')}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DaftarPemilihan;