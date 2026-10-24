// src/pages/DaftarPemilihan.js
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';
import { Search, ChevronDown, CalendarX, Box, FileText, Vote, BarChart2, Clock } from 'lucide-react';
import poltekLogo from '../assets/logo-poltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';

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
    .daftar-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    
    /* Hero Section */
    .hero-section { text-align: center; padding: 40px 24px; background-color: #ffffff; border-radius: var(--radius-lg); margin-bottom: 32px; border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); }
    .hero-logo { height: 64px; margin-bottom: 20px; }
    .main-heading { color: var(--color-primary-dark); font-size: 2.2rem; font-weight: 800; margin: 0 0 12px 0; letter-spacing: -0.5px; }
    .sub-heading { color: var(--color-text-medium); font-size: 1.05rem; margin: 0 0 32px 0; line-height: 1.6; max-width: 700px; margin-left: auto; margin-right: auto; }
    .hero-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 16px; }
    
    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 24px; text-decoration: none; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; transition: all 0.2s ease; cursor: pointer; border: 1px solid transparent; }
    .btn-primary { background-color: var(--color-primary); color: #ffffff; }
    .btn-primary:hover { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .btn-secondary { background-color: #ffffff; color: var(--color-text-medium); border-color: var(--color-border); }
    .btn-secondary:hover { background-color: #f8fafc; color: var(--color-text-dark); transform: translateY(-2px); box-shadow: var(--shadow-sm); }
    .btn-outline { background-color: transparent; color: var(--color-text-dark); border-color: var(--color-border); }
    .btn-outline:hover { background-color: #f1f5f9; }
    .w-100 { width: 100%; }

    /* Filter & Search */
    .filter-container { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .search-wrapper { flex-grow: 1; position: relative; min-width: 250px; }
    .search-input { width: 100%; padding: 14px 16px 14px 44px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; box-sizing: border-box; background-color: #fff; transition: all 0.2s; color: var(--color-text-dark);}
    .search-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1); }
    .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); }
    
    .select-wrapper { position: relative; min-width: 200px; }
    .status-select { width: 100%; padding: 14px 44px 14px 16px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; appearance: none; cursor: pointer; background-color: #fff; font-weight: 500; color: var(--color-text-dark); transition: all 0.2s;}
    .status-select:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1); }
    .select-arrow { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); pointer-events: none; }

    /* Event Cards */
    .event-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 24px; }
    .event-card { background-color: #ffffff; border-radius: var(--radius-md); border: 1px solid var(--color-border); padding: 24px; display: flex; flex-direction: column; transition: transform 0.2s, box-shadow 0.2s; }
    .event-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 16px; gap: 12px;}
    .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    .card-organizer { color: var(--color-text-medium); margin: 0 0 16px 0; font-size: 0.9rem; }
    .card-organizer strong { color: var(--color-text-dark); }
    
    .status-badge { padding: 4px 10px; border-radius: 4px; color: white; font-weight: 700; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.5px; flex-shrink: 0;}
    .status-badge.akan-datang { background-color: #d97706; }
    .status-badge.berlangsung { background-color: #10b981; }
    .status-badge.selesai { background-color: #ef4444; }

    .date-info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 0.85rem; color: var(--color-text-light); background: #f8fafc; padding: 12px; border-radius: 6px; border: 1px solid #f1f5f9;}
    .date-info-block small { text-transform: uppercase; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.5px; }
    .date-info-block p { margin: 4px 0 0 0; font-weight: 600; color: var(--color-text-dark); }

    /* Timer */
    .timer-container { background-color: #ffffff; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0; border: 2px dashed #cbd5e1; }
    .timer-label { font-size: 0.75rem; font-weight: 700; color: var(--color-primary); display: flex; align-items: center; justify-content: center; gap: 6px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .timer-wrapper { display: flex; justify-content: center; gap: 20px; }
    .timer-segment { display: flex; flexDirection: column; align-items: center; }
    .timer-number { font-size: 1.8rem; font-weight: 800; color: var(--color-text-dark); line-height: 1; font-variant-numeric: tabular-nums;}
    .timer-text { font-size: 0.7rem; color: var(--color-text-light); text-transform: uppercase; font-weight: 700; margin-top: 4px; }

    /* Utilities */
    .flex-grow { flex-grow: 1; }
    .mt-auto { margin-top: auto; }
    .no-results { text-align: center; color: var(--color-text-light); padding: 60px 24px; background-color: #ffffff; border-radius: var(--radius-md); border: 1px dashed #cbd5e1; grid-column: 1 / -1; }
    
    .skeleton-card { background-color: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 24px; }
    .skeleton-pulse { background-color: #e2e8f0; border-radius: 4px; animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    /* ========================================================= */
    /* RESPONSIVE BREAKPOINT (MOBILE & TABLET)                   */
    /* ========================================================= */
    @media (max-width: 768px) {
        .daftar-container { padding: 16px; }

        .hero-section { padding: 28px 16px; margin-bottom: 20px; }
        .hero-logo { height: 48px; margin-bottom: 14px; }
        .main-heading { font-size: 1.5rem; }
        .sub-heading { font-size: 0.9rem; margin-bottom: 20px; }
        .hero-actions { flex-direction: column; gap: 10px; }
        .hero-actions .btn { width: 100%; }

        .filter-container { flex-direction: column; gap: 10px; }
        .search-wrapper { min-width: 0; }
        .select-wrapper { min-width: 0; }

        .event-grid { grid-template-columns: 1fr; gap: 16px; }
        .event-card { padding: 18px; }
        .card-header { flex-wrap: wrap; }
        .card-title { font-size: 1.1rem; }

        .date-info { flex-direction: column; gap: 10px; }
        .date-info-block[style*="text-align: right"] { text-align: left !important; }

        .timer-wrapper { gap: 12px; flex-wrap: wrap; justify-content: center; }
        .timer-number { font-size: 1.4rem; }
    }

    @media (max-width: 480px) {
        .main-heading { font-size: 1.3rem; }
        .hero-section { padding: 24px 12px; }
        .event-card { padding: 14px; }
        .timer-container { padding: 12px; }
    }
`;
document.head.appendChild(styleSheet);

// --- Komponen Timer (Optimized) ---
const CountdownTimer = React.memo(({ targetDate, status }) => {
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
    Object.keys(timeLeft).forEach(interval => {
        if (!timeLeft[interval] && interval !== 'detik') return;
        timerComponents.push(
            <div key={interval} className="timer-segment">
                <span className="timer-number">{String(timeLeft[interval]).padStart(2, '0')}</span>
                <span className="timer-text">{interval}</span>
            </div>
        );
    });
    
    if (!timerComponents.length) return null;

    return (
        <div className="timer-container">
            <span className="timer-label">
                <Clock size={14} />
                {status === 'berlangsung' ? 'Sisa Waktu Pemilihan' : 'Pemilihan Dimulai Dalam'}
            </span>
            <div className="timer-wrapper">
                {timerComponents}
            </div>
        </div>
    );
});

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
    const { profil } = useAdmin(); 
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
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
            } catch (error) {
                console.error('Gagal memuat daftar pemilihan:', error);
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
    }, []);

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
        let text = 'Akan Datang';
        let className = 'status-badge akan-datang';

        if (status === 'berlangsung') {
            text = 'Berlangsung';
            className = 'status-badge berlangsung';
        } else if (status === 'selesai') {
            text = 'Selesai';
            className = 'status-badge selesai';
        }
        return <span className={className}>{text}</span>;
    };
    
    const formatDate = (date) => {
        if (!date) return 'Belum Diatur';
        return new Intl.DateTimeFormat('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        }).format(date);
    };

    return (
        <div className="daftar-page">
            <div className="daftar-container">
                {/* Hero Section */}
                <div className="hero-section">
                    <img loading="lazy" decoding="async" src={poltekLogo} alt="Logo Poltek Nuklir" className="hero-logo" />
                    <h1 className="main-heading">Portal Pemilihan Resmi</h1>
                    <p className="sub-heading">
                        Selamat datang, <strong>{profil?.namaTampilan || 'Mahasiswa'}</strong>. Pantau jadwal, akses bilik suara, atau tinjau rekapitulasi data pemilihan secara presisi dan transparan.
                    </p>
                    <div className="hero-actions">
                        <Link to="/admin/dashboard-pemilih" className="btn btn-primary">
                            <Box size={18} />
                            <span>Buka Bilik Saya</span>
                        </Link>
                        <Link to="/admin/request-pemilihan" className="btn btn-secondary">
                            <FileText size={18} />
                            <span>Ajukan Pemilihan Baru</span>
                        </Link>
                    </div>
                </div>
                
                {/* Filter and Search Section */}
                <div className="filter-container">
                    <div className="search-wrapper">
                        <Search size={20} className="search-icon" />
                        <input maxLength={300} 
                            className="search-input" 
                            placeholder="Cari berdasarkan nama event atau ormawa..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                        />
                    </div>
                    <div className="select-wrapper">
                        <select className="status-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option>Semua</option>
                            <option>Akan Datang</option>
                            <option>Berlangsung</option>
                            <option>Selesai</option>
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
                                    <h3 className="card-title">{event.namaEvent || 'Tanpa Nama'}</h3>
                                    {getStatusComponent(event.computedStatus)}
                                </div>
                                <p className="card-organizer">Penyelenggara: <strong>{event.ormawa || '-'}</strong></p>
                                
                                <div className="date-info">
                                    <div className="date-info-block">
                                        <small>Waktu Mulai</small>
                                        <p>{formatDate(event.tanggalMulai)}</p>
                                    </div>
                                    <div className="date-info-block" style={{textAlign: 'right'}}>
                                        <small>Waktu Selesai</small>
                                        <p>{formatDate(event.tanggalSelesai)}</p>
                                    </div>
                                </div>
                                
                                <CountdownTimer 
                                    targetDate={event.computedStatus === 'berlangsung' ? event.tanggalSelesai : event.tanggalMulai} 
                                    status={event.computedStatus} 
                                />

                                <div className="flex-grow"></div>

                                {/* Tombol Navigasi Diperbarui */}
                                {event.computedStatus === 'selesai' && event.publishResults && (
                                    <Link to="/admin/hasil-pemilihan" className="btn btn-outline w-100 mt-auto">
                                        <BarChart2 size={18} /> Pusat Hasil Pemilihan
                                    </Link>
                                )}
                                {event.computedStatus === 'berlangsung' && (
                                    <Link to={`/voting/${event.id}`} className="btn btn-primary w-100 mt-auto">
                                        <Vote size={18} /> Masuk Bilik Suara
                                    </Link>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="no-results">
                        <CalendarX size={48} style={{color: '#94a3b8', marginBottom: '16px'}} />
                        <h3 style={{color: '#334155', margin: '0 0 8px 0', fontSize: '1.25rem'}}>Tidak ada jadwal pemilihan</h3>
                        <p style={{margin: 0}}>Ubah filter pencarian Anda atau cek kembali secara berkala.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DaftarPemilihan;