// src/pages/HasilPemilihan.js
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { BarChart2, Users, UserCheck, Percent, ArrowLeft, Loader2, ShieldX, Lock, Eye, Trophy, CalendarCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
// Halaman ini di-render lewat <Outlet/> milik AdminLayout (rute /admin/hasil-pemilihan/:eventId),
// jadi AdminContext (profil user yang sedang login) sudah tersedia lewat useAdmin() -- dipakai
// untuk fitur "Pratinjau Publik" (2026-07-29), lihat isPreviewEligible di bawah.
import { useAdmin } from '../layouts/AdminLayout';
import { hasilRef, buildTally } from '../utils/evotingV2';
import { reportSnapshotError } from '../utils/snapshotError';
import { createStyleElement } from '../utils/cspSafeStyle';

// --- CSS Injection (Dipindahkan ke luar komponen agar tidak terjadi re-render leak) ---
// Di dalam src/pages/HasilPemilihan.js, pastikan CSS Injection-nya menggunakan ini:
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
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .hasil-page { font-family: 'Inter', sans-serif; width: 100%; box-sizing: border-box; color: var(--color-text-dark); background-color: var(--color-bg-body); min-height: 100vh; padding-bottom: 40px;}
    .page-center { display: flex; align-items: center; justify-content: center; min-height: 60vh; }
    .container { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; padding: 24px; }
    
    .card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); }
    .modern-shadow { box-shadow: var(--shadow-md); transition: transform 0.2s, box-shadow 0.2s; }
    .text-gradient { color: var(--color-primary-dark); }
    .w-100 { width: 100%; }

    .header-nav { padding-top: 16px; }
    .back-link { display: inline-flex; align-items: center; gap: 8px; color: var(--color-text-medium); text-decoration: none; font-weight: 600; font-size: 0.95rem; transition: color 0.2s; }
    .back-link:hover { color: var(--color-primary); }

    .page-header { display: flex; align-items: flex-start; gap: 20px; padding: 16px 0; border-bottom: 2px solid var(--color-border); margin-bottom: 8px;}
    .page-title { font-size: 2rem; font-weight: 800; margin: 0; line-height: 1.2; letter-spacing: -0.5px; text-transform: uppercase;}
    .page-subtitle { color: var(--color-text-light); font-size: 1rem; margin: 8px 0 0; font-weight: 500;}
    .highlight-subtitle { display: inline-block; background-color: #eff6ff; color: var(--color-primary); padding: 4px 12px; border-radius: 4px; font-weight: 700; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; margin-bottom: 12px; border: 1px solid #bfdbfe;}

    .winner-banner { position: relative; overflow: hidden; display: flex; align-items: center; gap: 24px; background: #ffffff; border-left: 6px solid var(--color-accent); border-radius: var(--radius-md); padding: 24px 32px; box-shadow: var(--shadow-md); }
    .winner-icon-wrapper { background: #fef3c7; width: 72px; height: 72px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .winner-info { z-index: 2; flex-grow: 1; }
    .winner-label { margin: 0 0 4px; color: var(--color-text-light); font-weight: 600; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 1px; }
    .winner-name { margin: 0 0 8px; font-size: 1.75rem; font-weight: 800; color: var(--color-text-dark); }
    .winner-votes { margin: 0; display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; padding: 6px 16px; border-radius: 20px; color: var(--color-text-medium); font-size: 0.95rem; font-weight: 600; }
    .winner-votes strong { color: var(--color-primary); font-size: 1.1rem; }
    
    .list-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 24px; margin-top: 16px; }
    .event-hub-card { display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; opacity: 0; animation: fadeInUp 0.5s forwards; border-radius: var(--radius-md); }
    .event-hub-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .hub-card-body { padding: 24px; }
    .hub-tag { display: inline-block; padding: 4px 10px; background: #f1f5f9; border: 1px solid var(--color-border); color: var(--color-text-medium); border-radius: 4px; font-size: 0.75rem; font-weight: 700; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.5px;}
    .hub-card-title { margin: 0 0 12px 0; font-size: 1.25rem; color: var(--color-text-dark); font-weight: 700; line-height: 1.4;}
    .hub-card-date { margin: 0; color: var(--color-text-light); font-size: 0.9rem; display: flex; align-items: center; gap: 8px;}
    .hub-card-footer { background: #f8fafc; padding: 16px 24px; border-top: 1px solid var(--color-border); }
    .locked-status { display: flex; align-items: center; justify-content: center; gap: 8px; color: #64748b; padding: 8px; font-size: 0.9rem; font-weight: 600;}

    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
    .stat-card { padding: 24px; display: flex; flex-direction: row; justify-content: space-between; align-items: center; border-radius: var(--radius-md); background-color: #fff; border: 1px solid var(--color-border); border-left: 4px solid var(--color-border);}
    .stat-blue { border-left-color: #3b82f6; } .stat-blue .stat-icon-wrapper { color: #3b82f6; background: #eff6ff; }
    .stat-emerald { border-left-color: #10b981; } .stat-emerald .stat-icon-wrapper { color: #10b981; background: #ecfdf5; }
    .stat-violet { border-left-color: #8b5cf6; } .stat-violet .stat-icon-wrapper { color: #8b5cf6; background: #f5f3ff; }
    .stat-icon-wrapper { width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
    .stat-title { margin: 0; color: var(--color-text-light); font-size: 0.9rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
    .stat-value { margin: 8px 0 0; color: var(--color-text-dark); font-size: 2rem; font-weight: 800; line-height: 1; }

    .chart-card { padding: 32px; border-radius: var(--radius-md); }
    .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
    .chart-title { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--color-text-dark); text-transform: uppercase; letter-spacing: 0.5px;}
    .live-badge { display: flex; align-items: center; gap: 6px; background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 4px 12px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;}
    
    .chart-wrapper { width: 100%; min-height: 350px; }
    .custom-tooltip { background: #fff; padding: 16px; border-radius: 8px; border: 1px solid var(--color-border); box-shadow: var(--shadow-md); }
    .tooltip-label { margin: 0 0 8px 0; font-weight: 700; color: var(--color-text-dark); font-size: 1rem; border-bottom: 1px solid var(--color-border); padding-bottom: 8px;}
    .tooltip-value { margin: 0; display: flex; align-items: center; gap: 8px; color: var(--color-text-medium); font-size: 1.1rem; }
    .tooltip-indicator { width: 12px; height: 12px; border-radius: 2px; }
    
    .button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 20px; text-decoration: none; font-weight: 600; border-radius: 6px; cursor: pointer; transition: all 0.2s ease; border: 1px solid transparent; font-size: 0.95rem; }
    .button-primary { background-color: var(--color-primary); color: #fff; } .button-primary:hover { background-color: var(--color-primary-dark); }
    .button-secondary { background-color: #fff; color: var(--color-text-medium); border-color: var(--color-border); } .button-secondary:hover { background-color: var(--color-bg-body); color: var(--color-text-dark); }

    .empty-state { padding: 60px 24px; text-align: center; max-width: 500px; margin: 0 auto; width: 100%; border-radius: var(--radius-md); }
    .empty-icon-pulse { background: #f1f5f9; color: var(--color-text-light); width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
    .empty-state h1 { font-size: 1.5rem; color: var(--color-text-dark); margin: 0 0 12px; font-weight: 700; }
    .empty-state p { color: var(--color-text-medium); margin: 0 0 32px; line-height: 1.6; font-size: 1rem;}

    .animate-fade-in-up { opacity: 0; animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }

    .preview-mode-banner { display: flex; align-items: center; gap: 10px; background: #fef3c7; border: 2px solid #f59e0b; color: #92400e; padding: 14px 20px; border-radius: var(--radius-md); font-weight: 700; font-size: 0.95rem; box-shadow: var(--shadow-md); }
    .preview-mode-banner strong { text-decoration: underline; }

    /* ===================== RESPONSIVE (2026-07-29) ===================== */
    /* Ditambahkan karena halaman ini sebelumnya tidak punya satupun @media rule -- padahal ini
       halaman hasil pemilihan yang paling sering dibuka lewat link broadcast WA langsung dari HP. */
    @media (max-width: 768px) {
        .container { padding: 16px; gap: 16px; }
        .page-title { font-size: 1.5rem; }
        .page-subtitle { font-size: 0.9rem; }
        .highlight-subtitle { font-size: 0.7rem; padding: 3px 10px; }

        .list-grid { grid-template-columns: 1fr; gap: 16px; }
        .hub-card-body { padding: 18px; }
        .hub-card-footer { padding: 14px 18px; }

        .winner-banner { flex-direction: column; align-items: flex-start; gap: 14px; padding: 20px; }
        .winner-icon-wrapper { width: 56px; height: 56px; }
        .winner-icon-wrapper svg { width: 28px; height: 28px; }
        .winner-name { font-size: 1.35rem; }
        .winner-votes { font-size: 0.85rem; padding: 5px 12px; }

        .stats-grid { grid-template-columns: 1fr; gap: 16px; }
        .stat-card { padding: 18px; }
        .stat-value { font-size: 1.5rem; }
        .stat-icon-wrapper { width: 40px; height: 40px; }

        .chart-card { padding: 18px; }
        .chart-header { flex-wrap: wrap; gap: 10px; margin-bottom: 20px; }
        .chart-title { font-size: 1.05rem; }
        .chart-wrapper { min-height: 280px; }

        .empty-state { padding: 40px 20px; }
        .preview-mode-banner { padding: 12px 16px; font-size: 0.85rem; }
    }

    @media (max-width: 480px) {
        .page-title { font-size: 1.25rem; }
        .winner-name { font-size: 1.15rem; }
        .stat-value { font-size: 1.3rem; }
        .button { padding: 8px 16px; font-size: 0.85rem; }
        .chart-card { padding: 14px; }
    }
`;
document.head.appendChild(styleSheet);

// --- Komponen Pembantu ---
const StatCard = ({ icon: Icon, title, value, colorClass }) => (
    <div className={`stat-card modern-shadow ${colorClass}`}>
        <div className="stat-content">
            <p className="stat-title">{title}</p>
            <p className="stat-value">{value}</p>
        </div>
        <div className="stat-icon-wrapper">
            <Icon size={24} />
        </div>
    </div>
);

const EmptyState = ({ title, message, linkTo, linkText }) => (
    <div className="page-center">
        <div className="card empty-state modern-shadow">
            <div className="empty-icon-pulse">
                <ShieldX size={40} />
            </div>
            <h1>{title}</h1>
            <p>{message}</p>
            <Link to={linkTo} className="button button-secondary">
                <ArrowLeft size={18} />
                <span>{linkText}</span>
            </Link>
        </div>
    </div>
);

// --- Komponen Utama ---
const HasilPemilihan = () => {
    const { eventId } = useParams();
    const { profil } = useAdmin() || {};
    const [eventDetail, setEventDetail] = useState(null);
    const [hasilData, setHasilData] = useState(null); // hasil/suara (E-Voting v2); hanya terbaca jika dipublikasikan / peran berwenang
    const [eventList, setEventList] = useState([]);
    const [loading, setLoading] = useState(true);

    // Siapa yang boleh "Pratinjau Publik" (2026-07-29): master, admin, atau panitia yang
    // memang ditugaskan ke event ini -- supaya mereka bisa cek tampilan SEBELUM hasil resmi
    // dipublikasikan (`publishResults`), bukan cuma melihat layar "Akses Dibatasi" yang sama
    // dengan mahasiswa biasa. Mahasiswa/user lain tetap kena gate normal di bawah.
    const isPreviewEligible = useMemo(() => {
        if (!profil) return false;
        if (['master', 'admin'].includes(profil.role_global)) return true;
        return !!profil.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    }, [profil, eventId]);

    // Palet warna institusional: Nuansa Biru, Abu-abu kebiruan, Slate
    const COLORS = useMemo(() => ['#1e3a8a', '#2563eb', '#3b82f6', '#60a5fa', '#94a3b8', '#64748b'], []);

    // 1. Fetching Data
    useEffect(() => {
        setLoading(true);

        if (eventId) {
            const unsubscribeHasil = onSnapshot(hasilRef(eventId), (snap) => setHasilData(snap.exists() ? snap.data() : null), () => setHasilData(null));
            const eventDocRef = doc(db, 'pemilihan_events', eventId);
            const unsubscribe = onSnapshot(eventDocRef, (docSnap) => {
                if (docSnap.exists()) {
                    setEventDetail({ id: docSnap.id, ...docSnap.data() });
                } else {
                    setEventDetail(null);
                }
                setLoading(false);
            }, (error) => {
                console.error("Error fetching detail:", error);
                setLoading(false);
            });
            return () => { unsubscribe(); unsubscribeHasil(); };
        } else {
            const q = query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc'));
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const now = new Date();
                const eventsData = snapshot.docs.map(doc => {
                    const data = doc.data();
                    const endTime = data.tanggalSelesai?.toDate();
                    const isFinished = data.status === 'selesai' || (endTime && now > endTime);
                    return { id: doc.id, ...data, isFinished };
                });
                setEventList(eventsData);
                setLoading(false);
            }, (error) => { reportSnapshotError(error, 'pages/HasilPemilihan'); setLoading(false); });
            return () => unsubscribe();
        }
    }, [eventId]);

    // 2. Perhitungan Statistik
    const stats = useMemo(() => {
        if (!eventDetail) return null;
        
        // E-Voting v2: angka suara dari hasil/suara; event lama dari kandidat[].suara (lihat buildTally)
        const tally = buildTally(eventDetail, hasilData);
        const kandidatList = tally.kandidat;
        const sortedKandidat = [...kandidatList].sort((a, b) => b.suara - a.suara);
        const totalPemilihTerdaftar = eventDetail.pemilih?.length || Object.keys(eventDetail.pemilih || {}).length || 0;
        
        const pemilihInfo = eventDetail.pemilihInfo || {};
        const suaraTelahMemilih = Object.values(pemilihInfo).filter(p => p.telahMemilih).length;
        
        const abstainSuara = eventDetail.allowAbstain ? tally.abstain : 0;

        const partisipasi = totalPemilihTerdaftar > 0 
            ? ((suaraTelahMemilih / totalPemilihTerdaftar) * 100).toFixed(1) 
            : 0;
        
        const chartData = sortedKandidat.map(k => ({ 
            nama: k.nama, 
            suara: k.suara || 0 
        }));

        if(eventDetail.allowAbstain && abstainSuara > 0){
            chartData.push({ nama: 'Abstain Suara', suara: abstainSuara });
        }

        // Pemenang hanya jika suara tertinggi TUNGGAL. Dulu hasil imbang diam-diam menobatkan kandidat urutan pertama
        // di array sebagai "Perolehan Suara Terbanyak" -- menyesatkan untuk pengumuman resmi.
        let winner = null;
        let tiedNames = [];
        if (sortedKandidat.length > 0 && sortedKandidat[0].suara > 0) {
            const top = sortedKandidat[0].suara;
            const tied = sortedKandidat.filter(k => k.suara === top);
            if (tied.length > 1) tiedNames = tied.map(k => k.nama);
            else winner = sortedKandidat[0];
        }

        return { chartData, totalSuaraMasuk: suaraTelahMemilih, totalPemilihTerdaftar, partisipasi, winner, tiedNames };
    }, [eventDetail, hasilData]);

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="custom-tooltip">
                    <p className="tooltip-label">{payload[0].payload.nama}</p>
                    <p className="tooltip-value">
                        <span className="tooltip-indicator" style={{backgroundColor: payload[0].color}}></span>
                        <strong>{payload[0].value}</strong> Suara Sah
                    </p>
                </div>
            );
        }
        return null;
    };

    if (loading) {
        return <div className="page-center"><Loader2 className="animate-spin text-primary" size={48} /></div>;
    }

    // ==========================================
    // TAMPILAN 1: MODE DAFTAR (HUB HASIL PEMILU)
    // ==========================================
    if (!eventId) {
        return (
            <div className="hasil-page">
                <div className="container">
                    <header className="page-header animate-fade-in-up">
                        <div>
                            <h1 className="page-title text-gradient">Pusat Hasil Pemilihan</h1>
                            <p className="page-subtitle">Portal transparansi data rekapitulasi suara secara langsung.</p>
                        </div>
                    </header>

                    <div className="list-grid">
                        {eventList.length > 0 ? eventList.map((event, index) => (
                            <div key={event.id} className="card event-hub-card modern-shadow" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="hub-card-body">
                                    <div className="hub-tag">{event.ormawa}</div>
                                    <h3 className="hub-card-title">{event.namaEvent}</h3>
                                    <p className="hub-card-date">
                                        <CalendarCheck size={16}/> 
                                        {event.tanggalSelesai ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(event.tanggalSelesai.toDate()) : 'Jadwal belum ditentukan'}
                                    </p>
                                </div>
                                <div className="hub-card-footer">
                                    {event.isFinished && event.publishResults ? (
                                        <Link to={`/admin/hasil-pemilihan/${event.id}`} className="button button-primary w-100">
                                            <Eye size={18} /> Tampilkan Hasil Rekapitulasi
                                        </Link>
                                    ) : (
                                        <div className="locked-status">
                                            <Lock size={16} /> 
                                            <span>{event.isFinished ? 'Menunggu Validasi Panitia' : 'Proses Voting Berlangsung'}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )) : (
                            <div className="empty-state card modern-shadow" style={{gridColumn: '1 / -1'}}>
                                <BarChart2 size={48} color="#94a3b8" style={{marginBottom: '16px'}}/>
                                <h3>Belum Ada Data Pemilihan</h3>
                                <p>Sistem akan menampilkan hasil di sini setelah proses validasi selesai.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // ==========================================
    // TAMPILAN 2: MODE GRAFIK (DETAIL EVENT)
    // ==========================================
    const now = new Date();
    const endTime = eventDetail ? eventDetail.tanggalSelesai?.toDate() : null;
    const isFinished = (eventDetail && eventDetail.status === 'selesai') || (endTime && now > endTime);

    // Gate belum berubah untuk pengunjung biasa (!eventDetail tetap dicek apa adanya) --
    // hanya ditambah jalur bypass untuk panitia/admin/master yang berhak pratinjau.
    if (!eventDetail || (!isPreviewEligible && (!isFinished || !eventDetail.publishResults))) {
        return (
            <EmptyState
                title="Akses Dibatasi"
                message="Data rekapitulasi untuk pemilihan ini belum dapat diakses publik atau masih dalam tahap pengumpulan suara."
                linkTo="/admin/hasil-pemilihan"
                linkText="Kembali ke Dashboard"
            />
        );
    }

    // True kalau yang menampilkan halaman ini adalah panitia/admin/master yang menembus gate
    // di atas lewat isPreviewEligible (hasil belum resmi selesai/dipublikasikan ke publik).
    const isPreviewMode = isPreviewEligible && (!isFinished || !eventDetail.publishResults);

    const chartHeight = Math.max(300, stats.chartData.length * 70);

    return (
        <div className="hasil-page">
            <div className="container">
                {/* Banner Mode Pratinjau -- WAJIB tampil mencolok supaya panitia tidak keliru
                    menganggap ini tampilan publik yang sebenarnya (lihat isPreviewMode di atas). */}
                {isPreviewMode && (
                    <div className="preview-mode-banner animate-fade-in-up">
                        <AlertTriangle size={20} />
                        <span>MODE PRATINJAU — Hasil ini <strong>BELUM dipublikasikan</strong> ke publik.</span>
                    </div>
                )}

                {/* Navigasi Kembali */}
                <div className="header-nav animate-fade-in-up">
                    <Link to="/admin/hasil-pemilihan" className="back-link">
                        <ArrowLeft size={18} /> Kembali ke Daftar
                    </Link>
                </div>

                {/* Header Utama */}
                <header className="page-header animate-fade-in-up">
                    <div>
                        <span className="highlight-subtitle">{eventDetail.ormawa}</span>
                        <h1 className="page-title text-gradient">Rekapitulasi Suara: {eventDetail.namaEvent}</h1>
                    </div>
                </header>

                {/* Banner Pemenang */}
                {stats.winner && (
                    <div className="winner-banner animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <div className="winner-icon-wrapper">
                            <Trophy size={36} color="#d97706" />
                        </div>
                        <div className="winner-info">
                            <p className="winner-label">Perolehan Suara Terbanyak</p>
                            <h2 className="winner-name">{stats.winner.nama}</h2>
                            <p className="winner-votes">
                                <CheckCircle2 size={16} color="#10b981"/> 
                                Memperoleh <strong>{stats.winner.suara}</strong> Suara Sah
                            </p>
                        </div>
                    </div>
                )}

                {stats.tiedNames.length > 1 && (
                    <div className="winner-banner animate-fade-in-up" style={{ animationDelay: '0.1s' }} data-testid="tie-banner">
                        <div className="winner-icon-wrapper"><AlertTriangle size={36} color="#d97706" /></div>
                        <div className="winner-info">
                            <p className="winner-label">Hasil Imbang</p>
                            <h2 className="winner-name">{stats.tiedNames.join(' & ')}</h2>
                            <p className="winner-votes">Perolehan suara tertinggi sama. Penetapan pemenang mengikuti ketentuan pemilihan (mis. pemungutan suara ulang).</p>
                        </div>
                    </div>
                )}

                {/* Ringkasan Statistik */}
                <div className="stats-grid animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                    <StatCard icon={Users} title="Daftar Pemilih Tetap (DPT)" value={stats.totalPemilihTerdaftar} colorClass="stat-blue" />
                    <StatCard icon={UserCheck} title="Suara Masuk" value={stats.totalSuaraMasuk} colorClass="stat-emerald" />
                    <StatCard icon={Percent} title="Tingkat Partisipasi" value={`${stats.partisipasi}%`} colorClass="stat-violet" />
                </div>

                {/* Diagram Visualisasi */}
                <div className="card chart-card modern-shadow animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                    <div className="chart-header">
                        <h2 className="chart-title">Distribusi Perolehan Suara</h2>
                        <span className="live-badge">Rekapitulasi Final</span>
                    </div>
                    
                    {stats.chartData.length > 0 ? (
                        <div className="chart-wrapper">
                            <ResponsiveContainer width="100%" height={chartHeight}>
                                <BarChart data={stats.chartData} layout="vertical" margin={{ top: 10, right: 100, left: 0, bottom: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                                    <XAxis type="number" hide />
                                    <YAxis 
                                        type="category" 
                                        dataKey="nama" 
                                        width={160} 
                                        interval={0} 
                                        tick={{ fontSize: 13, fill: '#334155', fontWeight: 600 }} 
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                                    <Bar 
                                        dataKey="suara" 
                                        barSize={36} 
                                        radius={[0, 4, 4, 0]}
                                        animationDuration={1500}
                                        animationEasing="ease-out"
                                    >
                                        {stats.chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                        <LabelList dataKey="suara" position="right" style={{ fill: '#0f172a', fontWeight: 700, fontSize: '14px' }} formatter={(val) => `${val} Suara`} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="page-center">
                            <div style={{textAlign: 'center', color: '#64748b'}}>
                                <BarChart2 size={40} style={{margin: '0 auto 12px'}} />
                                <p>Belum ada data perolehan suara yang sah.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HasilPemilihan;