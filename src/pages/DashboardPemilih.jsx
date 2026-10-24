// src/pages/DashboardPemilih.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, getDocs, query } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';

import { Users, CheckSquare, Bell, Clock, Vote, BarChart2, CalendarX, Mail, Hash, BadgeCheck, MapPin, AlertTriangle } from 'lucide-react';
import { createStyleElement } from '../utils/cspSafeStyle';

const CountdownTimer = React.memo(({ targetDate, status, onExpire }) => {
    const calculateTimeLeft = useCallback(() => {
        const difference = +new Date(targetDate) - +new Date();
        let timeLeft = {};
        if (difference > 0) {
            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            if (days > 0) timeLeft.HARI = days;
            timeLeft.JAM = Math.floor((difference / (1000 * 60 * 60)) % 24);
            timeLeft.MNT = Math.floor((difference / 1000 / 60) % 60);
            timeLeft.DTK = Math.floor((difference / 1000) % 60);
        }
        return { timeLeft, isExpired: difference <= 0 };
    }, [targetDate]);

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft().timeLeft);

    useEffect(() => {
        if (!targetDate) return;
        const timer = setInterval(() => { 
            const { timeLeft: newTime, isExpired } = calculateTimeLeft();
            if (isExpired) {
                clearInterval(timer);
                if (onExpire) onExpire(); // Force update parent if time expires
            } else {
                setTimeLeft(newTime);
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [targetDate, calculateTimeLeft, onExpire]);

    if (!Object.keys(timeLeft).length) return <div className="status-pill pill-warning">Waktu Habis</div>;

    const label = status === 'berlangsung' ? 'Sisa Waktu Pemilihan' : 'Pemungutan Dimulai Dalam';
    const timeEntries = Object.entries(timeLeft);

    return (
        <div className="countdown-container">
            <span className="countdown-label">{label}</span>
            <div className="countdown-timer">
                {timeEntries.map(([unit, value], index) => (
                    <React.Fragment key={unit}>
                        <div className="timer-segment">
                            <span className="timer-number">{String(value).padStart(2, '0')}</span>
                            <span className="timer-label">{unit}</span>
                        </div>
                        {index < timeEntries.length - 1 && <span className="timer-separator">:</span>}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
});

const ElectionCard = React.memo(({ event, user, onTimerExpire }) => {
    const targetUid = event.matchedUid || user?.uid;
    const hasVoted = event.pemilihInfo && event.pemilihInfo[targetUid]?.telahMemilih;
    const isOffline = event.isOfflineMode;

    return (
        <div className="election-card animate-fade-in">
            <div className="card-header">
                <div>
                    <h2 className="card-title">{event.namaEvent}</h2>
                    <p className="card-organizer">Penyelenggara: <strong>{event.ormawa}</strong></p>
                </div>
                <span className={`badge badge-${event.computedStatus.replace(/\s+/g, '-')}`}>
                    {event.computedStatus}
                </span>
            </div>
            
            <div className="stats-row">
                <span className="stat-badge"><Users size={16} />{event.kandidat?.length || 0} Paslon</span>
                <span className="stat-badge"><CheckSquare size={16} />{event.pemilih?.length || 0} DPT Terdaftar</span>
            </div>
            
            <div className="card-footer">
                {event.computedStatus !== 'selesai' && (
                    <CountdownTimer 
                        targetDate={event.computedStatus === 'berlangsung' ? event.tanggalSelesai : event.tanggalMulai} 
                        status={event.computedStatus} 
                        onExpire={onTimerExpire} 
                    />
                )}
                
                {hasVoted ? (
                    <div className="status-pill pill-success"><CheckSquare size={18} /> Suara Telah Disalurkan</div>
                ) : event.computedStatus === 'berlangsung' ? (
                    isOffline ? (
                        <div className="status-pill pill-warning">
                            <MapPin size={18} /> Hadir di TPS untuk Memilih
                        </div>
                    ) : (
                        <Link to={`/voting/${event.id}`} className="btn btn-primary">
                            <Vote size={18} /> Masuk Bilik Suara
                        </Link>
                    )
                ) : event.computedStatus === 'selesai' && event.publishResults ? (
                    <Link to={`/admin/hasil-pemilihan/${event.id}`} className="btn btn-outline">
                        <BarChart2 size={18} /> Tinjau Rekapitulasi Akhir
                    </Link>
                ) : event.computedStatus === 'selesai' && !event.publishResults ? (
                    <div className="status-pill pill-info"><AlertTriangle size={18}/> Menunggu Rilis Rekapitulasi</div>
                ) : (
                    <div className="status-pill pill-info"><Clock size={18}/> Belum Memasuki Waktu Pemilihan</div>
                )}
            </div>
        </div>
    );
});

const DashboardPemilih = () => {
    const { profil } = useAdmin(); 
    const currentUser = auth.currentUser; 
    
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('aktif');
    const [refreshTrigger, setRefreshTrigger] = useState(0); 

    // Kuota Firebase Spark (50.000 baca/hari): onSnapshot pada SELURUH koleksi event membuat setiap suara yang
    // masuk (yang menulis ke dokumen event) dibaca ulang oleh SETIAP dasbor pemilih yang sedang terbuka --
    // 500 pemilih online x 500 suara = 250.000 baca. Diganti polling ringan (getDocs tiap 60 detik selama tab
    // terlihat + saat tab kembali aktif). Setelah mencoblos, pemilih kembali ke dasbor ini yang memuat ulang.
    useEffect(() => {
        if (!currentUser) return;
        let cancelled = false;
        const load = async () => {
            try {
                const snapshot = await getDocs(query(collection(db, 'pemilihan_events')));
                if (cancelled) return;
                const eventList = snapshot.docs.map(doc => ({ 
                    id: doc.id, ...doc.data(),
                    tanggalMulai: doc.data().tanggalMulai?.toDate(),
                    tanggalSelesai: doc.data().tanggalSelesai?.toDate(),
                }));
                
                const eligibleElections = eventList.filter(event => 
                    // Pencocokan HANYA lewat UID: itu yang diperiksa firestore.rules saat suara masuk. Fallback email
                    // dihapus karena pemilih yang cocok hanya lewat email akan lolos UI tetapi ditolak server.
                    event.pemilih && event.pemilih.some(p => p.uid === currentUser.uid)
                ).map(event => ({ ...event, matchedUid: currentUser.uid }));
                
                setElections(eligibleElections);
            } catch (error) {
                console.error('Gagal memuat daftar pemilihan:', error);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        const interval = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
        const onVisible = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => { cancelled = true; clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
    }, [currentUser]);

    const processedElections = useMemo(() => {
        const now = new Date();
        return elections.map(event => {
            let computedStatus = 'akan datang';
            if(event.status === 'berlangsung' || event.status === 'selesai') {
                computedStatus = event.status;
            } else {
                if (event.tanggalSelesai && now > event.tanggalSelesai) computedStatus = 'selesai';
                else if (event.tanggalMulai && now >= event.tanggalMulai) computedStatus = 'berlangsung';
            }
            return { ...event, computedStatus };
        });
    // refreshTrigger sengaja jadi pemicu: handleTimerExpire menaikkannya agar status (akan datang/berlangsung/selesai) dihitung ulang
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [elections, refreshTrigger]);

    const { activeElections, pastElections } = useMemo(() => {
        const active = processedElections.filter(e => e.computedStatus === 'berlangsung' || e.computedStatus === 'akan datang').sort((a,b) => (a.tanggalMulai || 0) - (b.tanggalMulai || 0));
        const past = processedElections.filter(e => e.computedStatus === 'selesai').sort((a,b) => (b.tanggalSelesai || 0) - (a.tanggalSelesai || 0));
        return { activeElections: active, pastElections: past };
    }, [processedElections]);
    
    const announcement = useMemo(() => {
        const activeEventWithAnnounce = activeElections.find(e => e.pengumuman && e.pengumuman.teks);
        return activeEventWithAnnounce ? activeEventWithAnnounce.pengumuman : null;
    }, [activeElections]);

    const handleTimerExpire = useCallback(() => setRefreshTrigger(prev => prev + 1), []);
    const electionsToDisplay = activeTab === 'aktif' ? activeElections : pastElections;

    return (
        <div className="dashboard-page">
            <div className="dashboard-container">
                <header className="page-header">
                    <h1 className="page-title">Bilik Utama Saya</h1>
                    <p className="page-subtitle">Pusat kontrol hak suara dan informasi Daftar Pemilih Tetap (DPT) Anda.</p>
                </header>

                <div className="dashboard-grid">
                    <aside className="sidebar-content">
                        <div className="profile-card">
                            <div className="profile-header-bg"></div>
                            <div className="profile-content">
                                <div className="avatar-wrapper">
                                    <div className="avatar">{(profil?.namaTampilan || '?').charAt(0).toUpperCase()}</div>
                                </div>
                                <div>
                                    <h3 className="profile-name">
                                        {profil?.namaTampilan || 'Mahasiswa'} 
                                        {profil?.isVerifiedStudent && <BadgeCheck size={20} className="verified-icon" title="Terverifikasi"/>}
                                    </h3>
                                    <p className="profile-detail">{profil?.prodi || 'Akun Pemilih'}</p>
                                </div>

                                <div className="profile-info">
                                    <div className="info-row"><Mail size={16} /><span>{currentUser?.email}</span></div>
                                    <div className="info-row"><Hash size={16} /><span>{profil?.nim || '-'}</span></div>
                                </div>
                            </div>
                            <div className="profile-footer">
                                <span className={`status-indicator ${profil?.isVerifiedStudent ? 'text-success' : 'text-warning'}`}>
                                    <span className={`status-dot ${profil?.isVerifiedStudent ? 'active' : 'pending'}`}></span>
                                    {profil?.isVerifiedStudent ? 'Terdaftar Valid (DPT)' : 'Menunggu Validasi KPU'}
                                </span>
                            </div>
                        </div>
                    </aside>
                    
                    <div className="main-content">
                        {announcement && (
                            <div className="announcement-card animate-slide-down">
                                <Bell size={24} />
                                <div>
                                    <h3 className="announcement-title">Instruksi & Pengumuman Panitia</h3>
                                    <p className="announcement-text">{announcement.teks}</p>
                                </div>
                            </div>
                        )}
                        
                        <div className="tab-container">
                            <button onClick={() => setActiveTab('aktif')} className={activeTab === 'aktif' ? 'tab active' : 'tab'}>
                                Pemilihan Berlangsung <span className="badge-count">{activeElections.length}</span>
                            </button>
                            <button onClick={() => setActiveTab('riwayat')} className={activeTab === 'riwayat' ? 'tab active' : 'tab'}>
                                Riwayat Pemilihan <span className="badge-count">{pastElections.length}</span>
                            </button>
                        </div>

                        <div className="election-list">
                            {loading ? (
                                <div className="election-card"><div className="skeleton-line w-60"></div><div className="skeleton-line w-100 mt-16"></div></div>
                            ) : electionsToDisplay.length > 0 ? (
                                electionsToDisplay.map(event => (
                                    <ElectionCard key={event.id} event={event} user={currentUser} onTimerExpire={handleTimerExpire} />
                                ))
                            ) : (
                                <div className="empty-state animate-fade-in">
                                    <CalendarX size={56} />
                                    <h3>Akses Pemilihan Kosong</h3>
                                    <p>Sistem tidak mendeteksi partisipasi Anda dalam Daftar Pemilih Tetap (DPT) untuk kategori yang dipilih saat ini.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// CSS Injection sudah sama dengan yang sebelumnya saya berikan untuk Deep Blue / Emas Theme
const styleSheet = createStyleElement();
styleSheet.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    :root {
        --color-primary: #1e3a8a; --color-primary-dark: #172554; --color-accent: #d97706;
        --color-text-dark: #0f172a; --color-text-medium: #334155; --color-text-light: #64748b;
        --color-bg-body: #f1f5f9; --color-border: #e2e8f0; --radius-md: 8px; --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05); --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1); --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }
    .dashboard-page { font-family: 'Inter', sans-serif; width: 100%; box-sizing: border-box; color: var(--color-text-dark); background-color: var(--color-bg-body); min-height: 100vh;}
    .dashboard-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; }
    .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 0; }
    .dashboard-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start;}
    .main-content { min-width: 0; display: flex; flex-direction: column; gap: 24px; }
    
    .profile-card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); overflow: hidden;}
    .profile-header-bg { background: linear-gradient(135deg, var(--color-primary) 0%, #3b82f6 100%); height: 80px; position: relative;}
    .profile-content { padding: 0 24px 24px; position: relative; margin-top: -40px; }
    .avatar-wrapper { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 16px;}
    .avatar { width: 80px; height: 80px; border-radius: 12px; background: #ffffff; color: var(--color-primary); display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 800; flex-shrink: 0; border: 4px solid #ffffff; box-shadow: var(--shadow-md); }
    .profile-name { margin: 0 0 4px 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 800; display: flex; align-items: center; gap: 8px;}
    .verified-icon { color: #10b981; }
    .profile-detail { margin: 0; color: var(--color-text-medium); font-size: 0.95rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
    .profile-info { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; padding-top: 20px; border-top: 1px dashed var(--color-border); }
    .info-row { display: flex; align-items: center; gap: 12px; color: var(--color-text-medium); font-size: 0.9rem; }
    .info-row svg { color: var(--color-text-light); }
    .info-row span { font-weight: 600; word-break: break-all; color: var(--color-text-dark);}
    .profile-footer { padding: 16px 24px; background: #f8fafc; border-top: 1px solid var(--color-border); font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: 0.5px;}
    .status-indicator { display: flex; align-items: center; gap: 6px; }
    .status-dot { width: 10px; height: 10px; border-radius: 2px; }
    .status-dot.active { background-color: #10b981; box-shadow: 0 0 0 3px #d1fae5; }
    .status-dot.pending { background-color: #f59e0b; box-shadow: 0 0 0 3px #fef3c7; }

    .election-list { display: flex; flex-direction: column; gap: 20px; }
    .election-card { background-color: #ffffff; border-radius: var(--radius-md); border: 1px solid var(--color-border); padding: 24px; display: flex; flex-direction: column; transition: transform 0.2s ease, box-shadow 0.2s ease; }
    .election-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 16px; gap: 12px;}
    .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    .card-organizer { color: var(--color-text-medium); margin: 0 0 16px 0; font-size: 0.9rem; }
    .stats-row { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
    .stat-badge { display: flex; align-items: center; gap: 8px; background: var(--color-bg-body); padding: 6px 12px; border-radius: 6px; border: 1px solid var(--color-border); font-size: 0.85rem; font-weight: 600; color: var(--color-text-medium);}
    .card-footer { display: flex; flex-direction: column; gap: 16px; padding-top: 16px; border-top: 1px dashed var(--color-border); }

    .btn { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; width: 100%; transition: all 0.2s ease; cursor: pointer; }
    .btn:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .btn-primary { background-color: var(--color-primary); color: #ffffff; }
    .btn-primary:hover { background-color: var(--color-primary-dark); }
    .btn-outline { background-color: transparent; color: var(--color-text-dark); border-color: var(--color-border); }
    .btn-outline:hover { background-color: #f1f5f9; }
    
    .status-pill { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; width: 100%; box-sizing: border-box; }
    .pill-success { background-color: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .pill-warning { background-color: #fefce8; color: #a16207; border-color: #fef08a; }
    .pill-info { background-color: #f1f5f9; color: var(--color-text-medium); border-color: var(--color-border); }

    .announcement-card { display: flex; gap: 16px; background: #ffffff; border: 1px solid var(--color-border); border-left: 4px solid var(--color-primary); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); }
    .announcement-card svg { flex-shrink: 0; color: var(--color-primary); }
    .announcement-title { margin: 0 0 4px 0; font-weight: 700; font-size: 1.05rem; color: var(--color-text-dark);}
    .announcement-text { margin: 0; line-height: 1.6; color: var(--color-text-medium); font-size: 0.95rem;}
    
    .tab-container { display: flex; gap: 12px; border-bottom: 2px solid var(--color-border); margin-bottom: 8px; }
    .tab { padding: 12px 20px; border: none; background: none; cursor: pointer; font-size: 0.95rem; font-weight: 700; color: var(--color-text-light); border-bottom: 3px solid transparent; transition: all 0.2s ease; display: flex; align-items: center; gap: 8px; margin-bottom: -2px;}
    .tab:hover { color: var(--color-text-dark); }
    .tab.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
    .badge-count { background: var(--color-bg-body); color: var(--color-text-medium); padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; border: 1px solid var(--color-border);}
    .tab.active .badge-count { background: #eff6ff; color: var(--color-primary); border-color: #bfdbfe;}

    .badge { padding: 4px 10px; border-radius: 4px; font-weight: 700; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;}
    .badge-berlangsung { background-color: #10b981; color: white; } 
    .badge-selesai { background-color: #ef4444; color: white; } 
    .badge-akan-datang { background-color: var(--color-accent); color: white; }

    .countdown-container { display: flex; flex-direction: column; justify-content: center; background-color: var(--color-bg-body); padding: 12px 20px; border-radius: var(--radius-md); border: 1px solid var(--color-border); }
    .countdown-label { font-size: 0.7rem; font-weight: 700; color: var(--color-text-medium); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;}
    .countdown-timer { display: flex; gap: 16px; align-items: center; }
    .timer-segment { display: flex; flex-direction: column; align-items: center; min-width: 40px; }
    .timer-number { font-size: 1.4rem; font-weight: 800; color: var(--color-text-dark); line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 1px;}
    .timer-label { font-size: 0.65rem; color: var(--color-text-light); text-transform: uppercase; margin-top: 4px; font-weight: 700;}
    .timer-separator { color: var(--color-border); font-size: 1.2rem; font-weight: 400; padding-bottom: 12px;}

    .skeleton-line { background-color: #e2e8f0; border-radius: 4px; animation: pulse 1.5s ease-in-out infinite; }
    .w-60 { width: 60%; height: 24px; }
    .w-100 { width: 100%; height: 40px; }
    .mt-16 { margin-top: 16px; }
    
    .empty-state { text-align: center; padding: 60px 24px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px dashed #cbd5e1; grid-column: 1 / -1;}
    .empty-state svg { color: var(--color-text-light); margin-bottom: 16px; }
    .empty-state h3 { font-size: 1.25rem; color: var(--color-text-dark); margin: 0 0 8px; font-weight: 700;}
    .empty-state p { margin: 0; color: var(--color-text-medium); font-size: 0.95rem; max-width: 400px; margin: 0 auto;}

    .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    .animate-slide-down { animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    
    @keyframes pulse { 50% { opacity: 0.4; } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

    @media (min-width: 768px) {
        .card-header { flex-direction: row; align-items: center; }
        .card-footer { flex-direction: row; justify-content: space-between; align-items: center; }
        .btn, .status-pill { width: auto; }
        .countdown-container { padding: 10px 20px; }
    }
    @media (min-width: 1024px) {
        .dashboard-grid { grid-template-columns: 320px 1fr; gap: 32px;}
        .sidebar-content { position: sticky; top: 24px; }
    }
`;
document.head.appendChild(styleSheet);

export default DashboardPemilih;