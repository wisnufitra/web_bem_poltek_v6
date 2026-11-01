// src/pages/DashboardPemilih.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, getDocs, query } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';

import { Users, CheckSquare, Bell, Clock, Vote, BarChart2, CalendarX, Mail, Hash, BadgeCheck, MapPin, AlertTriangle } from 'lucide-react';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';

// Nilai status dari data tetap Indonesia; hanya labelnya yang diterjemahkan (nilai tak dikenal tampil apa adanya).
const statusLabel = (t, s) => {
    if (s === 'akan datang') return t('voter.dash.status.upcoming');
    if (s === 'berlangsung') return t('voter.dash.status.ongoing');
    if (s === 'selesai') return t('voter.dash.status.finished');
    return s;
};
// Kunci satuan hitung mundur (HARI/JAM/MNT/DTK) dipakai sebagai kunci data; hanya labelnya yang diterjemahkan.
const unitLabel = (t, u) => {
    if (u === 'HARI') return t('voter.dash.unit.day');
    if (u === 'JAM') return t('voter.dash.unit.hour');
    if (u === 'MNT') return t('voter.dash.unit.min');
    if (u === 'DTK') return t('voter.dash.unit.sec');
    return u;
};

const CountdownTimer = React.memo(({ targetDate, status, onExpire }) => {
    const { t } = useI18n();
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

    if (!Object.keys(timeLeft).length) return <div className="status-pill pill-warning">{t('voter.dash.timeUp')}</div>;

    const label = status === 'berlangsung' ? t('voter.common.timeLeftVoting') : t('voter.dash.startsIn');
    const timeEntries = Object.entries(timeLeft);

    return (
        <div className="countdown-container">
            <span className="countdown-label">{label}</span>
            <div className="countdown-timer">
                {timeEntries.map(([unit, value], index) => (
                    <React.Fragment key={unit}>
                        <div className="timer-segment">
                            <span className="timer-number">{String(value).padStart(2, '0')}</span>
                            <span className="timer-label">{unitLabel(t, unit)}</span>
                        </div>
                        {index < timeEntries.length - 1 && <span className="timer-separator">:</span>}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
});

const ElectionCard = React.memo(({ event, user, onTimerExpire }) => {
    const { t } = useI18n();
    const targetUid = event.matchedUid || user?.uid;
    const hasVoted = event.pemilihInfo && event.pemilihInfo[targetUid]?.telahMemilih;
    const isOffline = event.isOfflineMode;
    const countdownTarget = event.computedStatus === 'berlangsung' ? event.tanggalSelesai : event.tanggalMulai;

    return (
        <div className="election-card animate-fade-in">
            <div className="card-header">
                <div>
                    <h2 className="card-title">{event.namaEvent}</h2>
                    <p className="card-organizer">{t('voter.common.organizer')} <strong>{event.ormawa}</strong></p>
                </div>
                <span className={`badge badge-${event.computedStatus.replace(/\s+/g, '-')}`}>
                    {statusLabel(t, event.computedStatus)}
                </span>
            </div>

            <div className="stats-row">
                <span className="stat-badge"><Users size={16} />{t('voter.dash.candidates', { n: event.kandidat?.length || 0 })}</span>
                <span className="stat-badge"><CheckSquare size={16} />{t('voter.dash.voters', { n: event.pemilih?.length || 0 })}</span>
            </div>
            
            <div className="card-footer">
                {event.computedStatus !== 'selesai' && (
                    countdownTarget ? (
                        <CountdownTimer
                            targetDate={countdownTarget}
                            status={event.computedStatus}
                            onExpire={onTimerExpire}
                        />
                    ) : (
                        // tanpa tanggal, hitung mundur menampilkan "Waktu Habis" yang menyesatkan
                        <div className="status-pill pill-info"><Clock size={18}/> {t('voter.dash.noSchedule')}</div>
                    )
                )}

                {hasVoted ? (
                    <div className="status-pill pill-success"><CheckSquare size={18} /> {t('voter.common.cast')}</div>
                ) : event.computedStatus === 'berlangsung' ? (
                    isOffline ? (
                        <div className="status-pill pill-warning">
                            <MapPin size={18} /> {t('voter.common.attendTps')}
                        </div>
                    ) : (
                        <Link to={`/voting/${event.id}`} className="btn btn-primary">
                            <Vote size={18} /> {t('voter.common.enterBooth')}
                        </Link>
                    )
                ) : event.computedStatus === 'selesai' && event.publishResults ? (
                    <Link to={`/admin/hasil-pemilihan/${event.id}`} className="btn btn-outline">
                        <BarChart2 size={18} /> {t('voter.dash.reviewFinal')}
                    </Link>
                ) : event.computedStatus === 'selesai' && !event.publishResults ? (
                    <div className="status-pill pill-info"><AlertTriangle size={18}/> {t('voter.dash.awaitingRelease')}</div>
                ) : (
                    <div className="status-pill pill-info"><Clock size={18}/> {t('voter.dash.notYet')}</div>
                )}
            </div>
        </div>
    );
});

const DashboardPemilih = () => {
    const { t } = useI18n();
    const { profil } = useAdmin();
    const currentUser = auth.currentUser; 
    
    const [elections, setElections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('aktif');
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [loadError, setLoadError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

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
                setLoadError(false);
            } catch (error) {
                console.error('Gagal memuat daftar pemilihan:', error);
                // jangan tampilkan "tidak terdaftar" bila sebenarnya daftar gagal dimuat
                if (!cancelled) setLoadError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        const interval = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
        const onVisible = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => { cancelled = true; clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
    }, [currentUser, reloadTick]);

    const retryLoad = useCallback(() => { setLoading(true); setReloadTick((n) => n + 1); }, []);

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
    // Admin/Master/panitia tidak memakai persetujuan mahasiswa; hanya akun mahasiswa yang menunggu persetujuan.
    const accountOk = profil?.role_global !== 'mahasiswa' || !!profil?.isVerifiedStudent;

    return (
        <div className="dashboard-page">
            <div className="dashboard-container">
                <header className="page-header">
                    <h1 className="page-title">{t('voter.dash.title')}</h1>
                    <p className="page-subtitle">{t('voter.dash.subtitle')}</p>
                </header>

                <div className="dashboard-grid">
                    <aside className="sidebar-content">
                        <div className="profile-card">
                            <div className="profile-header-bg"></div>
                            <div className="profile-content">
                                <div className="avatar-wrapper">
                                    {profil?.foto ? (
                                        <img className="avatar avatar-img" src={profil.foto} alt={profil.namaTampilan ? t('voter.dash.photoAlt', { nama: profil.namaTampilan }) : t('voter.dash.photoAltDefault')} loading="lazy" decoding="async" />
                                    ) : (
                                        <div className="avatar" aria-hidden="true">{(profil?.namaTampilan || '?').charAt(0).toUpperCase()}</div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="profile-name">
                                        <span className="profile-name-text">{profil?.namaTampilan || t('voter.common.student')}</span>
                                        {accountOk && <span className="verified-icon" title={t('voter.dash.verifiedTitle')} aria-label={t('voter.dash.verifiedTitle')}><BadgeCheck size={20} /></span>}
                                    </h3>
                                    <p className="profile-detail">{profil?.prodi || t('voter.dash.defaultProdi')}</p>
                                </div>

                                <div className="profile-info">
                                    <div className="info-row"><Mail size={16} /><span>{currentUser?.email}</span></div>
                                    <div className="info-row"><Hash size={16} /><span>{profil?.nim || '-'}</span></div>
                                </div>
                            </div>
                            <div className="profile-footer">
                                {/* Status AKUN, bukan status DPT: terdaftar tidaknya sebagai pemilih ditentukan per pemilihan oleh panitia. */}
                                <span className={`status-indicator ${accountOk ? 'text-success' : 'text-warning'}`}>
                                    <span className={`status-dot ${accountOk ? 'active' : 'pending'}`}></span>
                                    {accountOk ? t('voter.dash.accountVerified') : t('voter.dash.accountPending')}
                                </span>
                            </div>
                        </div>
                    </aside>
                    
                    <div className="main-content">
                        {announcement && (
                            <div className="announcement-card animate-slide-down">
                                <Bell size={24} />
                                <div>
                                    <h3 className="announcement-title">{t('voter.dash.announcement')}</h3>
                                    <p className="announcement-text">{announcement.teks}</p>
                                </div>
                            </div>
                        )}
                        
                        <div className="tab-container" role="tablist" aria-label={t('voter.dash.tablist')}>
                            <button type="button" role="tab" aria-selected={activeTab === 'aktif'} onClick={() => setActiveTab('aktif')} className={activeTab === 'aktif' ? 'tab active' : 'tab'}>
                                {t('voter.dash.tabActive')} <span className="badge-count">{activeElections.length}</span>
                            </button>
                            <button type="button" role="tab" aria-selected={activeTab === 'riwayat'} onClick={() => setActiveTab('riwayat')} className={activeTab === 'riwayat' ? 'tab active' : 'tab'}>
                                {t('voter.dash.tabHistory')} <span className="badge-count">{pastElections.length}</span>
                            </button>
                        </div>

                        <div className="election-list">
                            {loading ? (
                                <div className="election-card" role="status" aria-label={t('voter.dash.loadingList')}><div className="skeleton-line w-60"></div><div className="skeleton-line w-100 mt-16"></div></div>
                            ) : electionsToDisplay.length > 0 ? (
                                electionsToDisplay.map(event => (
                                    <ElectionCard key={event.id} event={event} user={currentUser} onTimerExpire={handleTimerExpire} />
                                ))
                            ) : loadError && elections.length === 0 ? (
                                <div className="empty-state animate-fade-in" role="alert">
                                    <AlertTriangle size={56} />
                                    <h3>{t('voter.common.listLoadFailTitle')}</h3>
                                    <p>{t('voter.dash.loadFailText')}</p>
                                    <button type="button" className="btn btn-primary retry-btn" onClick={retryLoad}>{t('common.retry')}</button>
                                </div>
                            ) : (
                                <div className="empty-state animate-fade-in">
                                    <CalendarX size={56} />
                                    <h3>{activeTab === 'aktif' ? t('voter.dash.emptyActiveTitle') : t('voter.dash.emptyHistoryTitle')}</h3>
                                    <p>
                                        {activeTab === 'aktif'
                                            ? t('voter.dash.emptyActiveText')
                                            : t('voter.dash.emptyHistoryText')}
                                    </p>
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
    .dashboard-page .dashboard-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    .dashboard-page .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .dashboard-page .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; }
    .dashboard-page .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 0; }
    .dashboard-page .dashboard-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start;}
    .dashboard-page .main-content { min-width: 0; display: flex; flex-direction: column; gap: 24px; }
    
    .dashboard-page .profile-card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); overflow: hidden;}
    .dashboard-page .profile-header-bg { background: linear-gradient(135deg, var(--color-primary) 0%, #3b82f6 100%); height: 80px; position: relative;}
    .dashboard-page .profile-content { padding: 0 24px 24px; position: relative; margin-top: -40px; }
    .dashboard-page .avatar-wrapper { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 16px;}
    .dashboard-page .avatar { width: 80px; height: 80px; border-radius: 12px; background: #ffffff; color: var(--color-primary); display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 800; flex-shrink: 0; border: 4px solid #ffffff; box-shadow: var(--shadow-md); }
    .dashboard-page .avatar-img { object-fit: cover; padding: 0; box-sizing: border-box; }
    .dashboard-page .profile-name { margin: 0 0 4px 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 800; display: flex; align-items: center; gap: 8px; min-width: 0;}
    .dashboard-page .profile-name-text { min-width: 0; overflow-wrap: anywhere; }
    .dashboard-page .verified-icon { color: #10b981; display: inline-flex; flex-shrink: 0; }
    .dashboard-page .profile-detail { margin: 0; color: var(--color-text-medium); font-size: 0.95rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
    .dashboard-page .profile-info { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; padding-top: 20px; border-top: 1px dashed var(--color-border); }
    .dashboard-page .info-row { display: flex; align-items: center; gap: 12px; color: var(--color-text-medium); font-size: 0.9rem; }
    .dashboard-page .info-row svg { color: var(--color-text-light); flex-shrink: 0; }
    .dashboard-page .info-row span { font-weight: 600; word-break: break-all; color: var(--color-text-dark);}
    .dashboard-page .profile-footer { padding: 16px 24px; background: #f8fafc; border-top: 1px solid var(--color-border); font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: 0.5px;}
    .dashboard-page .status-indicator { display: flex; align-items: center; gap: 6px; }
    .dashboard-page .status-dot { width: 10px; height: 10px; border-radius: 2px; }
    .dashboard-page .status-dot.active { background-color: #10b981; box-shadow: 0 0 0 3px #d1fae5; }
    .dashboard-page .status-dot.pending { background-color: #f59e0b; box-shadow: 0 0 0 3px #fef3c7; }

    .dashboard-page .election-list { display: flex; flex-direction: column; gap: 20px; }
    .dashboard-page .election-card { background-color: #ffffff; border-radius: var(--radius-md); border: 1px solid var(--color-border); padding: 24px; display: flex; flex-direction: column; transition: transform 0.2s ease, box-shadow 0.2s ease; }
    .dashboard-page .election-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    .dashboard-page .card-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 16px; gap: 12px;}
    .dashboard-page .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.25rem; font-weight: 700; line-height: 1.4; }
    .dashboard-page .card-organizer { color: var(--color-text-medium); margin: 0 0 16px 0; font-size: 0.9rem; }
    .dashboard-page .stats-row { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
    .dashboard-page .stat-badge { display: flex; align-items: center; gap: 8px; background: var(--color-bg-body); padding: 6px 12px; border-radius: 6px; border: 1px solid var(--color-border); font-size: 0.85rem; font-weight: 600; color: var(--color-text-medium);}
    .dashboard-page .card-footer { display: flex; flex-direction: column; gap: 16px; padding-top: 16px; border-top: 1px dashed var(--color-border); }

    .dashboard-page .btn { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; width: 100%; transition: all 0.2s ease; cursor: pointer; }
    .dashboard-page .btn:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .dashboard-page .btn-primary { background-color: var(--color-primary); color: #ffffff; }
    .dashboard-page .btn-primary:hover { background-color: var(--color-primary-dark); }
    .dashboard-page .btn-outline { background-color: transparent; color: var(--color-text-dark); border-color: var(--color-border); }
    .dashboard-page .btn-outline:hover { background-color: #f1f5f9; }
    
    .dashboard-page .status-pill { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; width: 100%; box-sizing: border-box; text-align: center; }
    .dashboard-page .status-pill svg { flex-shrink: 0; }
    .dashboard-page .pill-success { background-color: #f0fdf4; color: #166534; border-color: #bbf7d0; }
    .dashboard-page .pill-warning { background-color: #fefce8; color: #a16207; border-color: #fef08a; }
    .dashboard-page .pill-info { background-color: #f1f5f9; color: var(--color-text-medium); border-color: var(--color-border); }

    .dashboard-page .announcement-card { display: flex; gap: 16px; background: #ffffff; border: 1px solid var(--color-border); border-left: 4px solid var(--color-primary); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); }
    .dashboard-page .announcement-card svg { flex-shrink: 0; color: var(--color-primary); }
    .dashboard-page .announcement-title { margin: 0 0 4px 0; font-weight: 700; font-size: 1.05rem; color: var(--color-text-dark);}
    .dashboard-page .announcement-text { white-space: pre-line; overflow-wrap: anywhere; margin: 0; line-height: 1.6; color: var(--color-text-medium); font-size: 0.95rem;}
    
    .dashboard-page .tab-container { display: flex; gap: 12px; border-bottom: 2px solid var(--color-border); margin-bottom: 8px; }
    .dashboard-page .tab { padding: 12px 20px; border: none; background: none; cursor: pointer; font-size: 0.95rem; font-weight: 700; color: var(--color-text-light); border-bottom: 3px solid transparent; transition: all 0.2s ease; display: flex; align-items: center; gap: 8px; margin-bottom: -2px;}
    .dashboard-page .tab:hover { color: var(--color-text-dark); }
    .dashboard-page .tab.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
    .dashboard-page .badge-count { background: var(--color-bg-body); color: var(--color-text-medium); padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; border: 1px solid var(--color-border);}
    .dashboard-page .tab.active .badge-count { background: #eff6ff; color: var(--color-primary); border-color: #bfdbfe;}

    .dashboard-page .badge { padding: 4px 10px; border-radius: 4px; font-weight: 700; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;}
    .dashboard-page .badge-berlangsung { background-color: #10b981; color: white; } 
    .dashboard-page .badge-selesai { background-color: #ef4444; color: white; } 
    .dashboard-page .badge-akan-datang { background-color: var(--color-accent); color: white; }

    .dashboard-page .countdown-container { display: flex; flex-direction: column; justify-content: center; background-color: var(--color-bg-body); padding: 12px 20px; border-radius: var(--radius-md); border: 1px solid var(--color-border); }
    .dashboard-page .countdown-label { font-size: 0.7rem; font-weight: 700; color: var(--color-text-medium); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;}
    .dashboard-page .countdown-timer { display: flex; gap: 16px; align-items: center; }
    .dashboard-page .timer-segment { display: flex; flex-direction: column; align-items: center; min-width: 40px; }
    .dashboard-page .timer-number { font-size: 1.4rem; font-weight: 800; color: var(--color-text-dark); line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 1px;}
    .dashboard-page .timer-label { font-size: 0.65rem; color: var(--color-text-light); text-transform: uppercase; margin-top: 4px; font-weight: 700;}
    .dashboard-page .timer-separator { color: var(--color-border); font-size: 1.2rem; font-weight: 400; padding-bottom: 12px;}

    .dashboard-page .skeleton-line { background-color: #e2e8f0; border-radius: 4px; animation: pulse 1.5s ease-in-out infinite; }
    .dashboard-page .w-60 { width: 60%; height: 24px; }
    .dashboard-page .w-100 { width: 100%; height: 40px; }
    .dashboard-page .mt-16 { margin-top: 16px; }
    
    .dashboard-page .empty-state { text-align: center; padding: 60px 24px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px dashed #cbd5e1; grid-column: 1 / -1;}
    .dashboard-page .empty-state svg { color: var(--color-text-light); margin-bottom: 16px; }
    .dashboard-page .empty-state h3 { font-size: 1.25rem; color: var(--color-text-dark); margin: 0 0 8px; font-weight: 700;}
    .dashboard-page .empty-state p { margin: 0; color: var(--color-text-medium); font-size: 0.95rem; max-width: 400px; margin: 0 auto;}

    .dashboard-page .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    .dashboard-page .animate-slide-down { animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    
    @keyframes pulse { 50% { opacity: 0.4; } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

    .dashboard-page .retry-btn { width: auto; margin-top: 16px; }

    /* HP: tab, kartu, dan hitung mundur harus muat di lebar 320 px tanpa meluap */
    @media (max-width: 480px) {
        .dashboard-page .dashboard-container { padding: 16px; }
        .dashboard-page .page-title { font-size: 1.5rem; }
        .dashboard-page .page-subtitle { font-size: 0.95rem; }
        .dashboard-page .tab { flex: 1; justify-content: center; padding: 12px 8px; text-align: center; }
        .dashboard-page .election-card { padding: 16px; }
        .dashboard-page .card-title { font-size: 1.1rem; overflow-wrap: anywhere; }
        .dashboard-page .countdown-container { padding: 10px 12px; }
        .dashboard-page .countdown-timer { gap: 8px; flex-wrap: wrap; }
        .dashboard-page .timer-segment { min-width: 34px; }
        .dashboard-page .timer-number { font-size: 1.2rem; }
        .dashboard-page .profile-content { padding: 0 16px 20px; }
        .dashboard-page .profile-footer { padding: 14px 16px; }
        .dashboard-page .announcement-card { padding: 16px; gap: 12px; }
    }
    @media (min-width: 768px) {
        .dashboard-page .card-header { flex-direction: row; align-items: center; }
        .dashboard-page .card-footer { flex-direction: row; justify-content: space-between; align-items: center; }
        .dashboard-page .btn, .dashboard-page .status-pill { width: auto; }
        .dashboard-page .countdown-container { padding: 10px 20px; }
    }
    @media (min-width: 1024px) {
        .dashboard-page .dashboard-grid { grid-template-columns: 320px 1fr; gap: 32px;}
        .dashboard-page .sidebar-content { position: sticky; top: 24px; }
    }
`;
document.head.appendChild(styleSheet);

export default DashboardPemilih;