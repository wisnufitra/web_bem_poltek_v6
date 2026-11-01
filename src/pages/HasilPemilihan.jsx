// src/pages/HasilPemilihan.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, doc, onSnapshot, getDocs, query, orderBy } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { BarChart2, Users, UserCheck, Percent, ArrowLeft, Loader2, ShieldX, Lock, Eye, Trophy, CalendarCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
// Halaman ini di-render lewat <Outlet/> milik AdminLayout (rute /admin/hasil-pemilihan/:eventId),
// jadi AdminContext (profil user yang sedang login) sudah tersedia lewat useAdmin() -- dipakai
// untuk fitur "Pratinjau Publik" (2026-07-29), lihat isPreviewEligible di bawah.
import { useAdmin } from '../layouts/AdminLayout';
import { hasilRef, buildTally } from '../utils/evotingV2';
import { reportSnapshotError } from '../utils/snapshotError';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';
import { localeOf } from '../i18n/translate';
import { rich } from '../utils/richText';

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
    .hasil-page .page-center { display: flex; align-items: center; justify-content: center; min-height: 60vh; }
    .hasil-page .container { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; padding: 24px; }
    
    .hasil-page .card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); }
    .hasil-page .modern-shadow { box-shadow: var(--shadow-md); transition: transform 0.2s, box-shadow 0.2s; }
    .hasil-page .text-gradient { color: var(--color-primary-dark); }
    .hasil-page .w-100 { width: 100%; }

    .hasil-page .header-nav { padding-top: 16px; }
    .hasil-page .back-link { display: inline-flex; align-items: center; gap: 8px; color: var(--color-text-medium); text-decoration: none; font-weight: 600; font-size: 0.95rem; transition: color 0.2s; }
    .hasil-page .back-link:hover { color: var(--color-primary); }

    .hasil-page .page-header { display: flex; align-items: flex-start; gap: 20px; padding: 16px 0; border-bottom: 2px solid var(--color-border); margin-bottom: 8px;}
    .hasil-page .page-title { font-size: 2rem; font-weight: 800; margin: 0; line-height: 1.2; letter-spacing: -0.5px; text-transform: uppercase;}
    .hasil-page .page-subtitle { color: var(--color-text-light); font-size: 1rem; margin: 8px 0 0; font-weight: 500;}
    .hasil-page .highlight-subtitle { display: inline-block; background-color: #eff6ff; color: var(--color-primary); padding: 4px 12px; border-radius: 4px; font-weight: 700; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; margin-bottom: 12px; border: 1px solid #bfdbfe;}

    .hasil-page .winner-banner { position: relative; overflow: hidden; display: flex; align-items: center; gap: 24px; background: #ffffff; border-left: 6px solid var(--color-accent); border-radius: var(--radius-md); padding: 24px 32px; box-shadow: var(--shadow-md); }
    .hasil-page .winner-icon-wrapper { background: #fef3c7; width: 72px; height: 72px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .hasil-page .winner-info { z-index: 2; flex-grow: 1; }
    .hasil-page .winner-label { margin: 0 0 4px; color: var(--color-text-light); font-weight: 600; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 1px; }
    .hasil-page .winner-name { margin: 0 0 8px; font-size: 1.75rem; font-weight: 800; color: var(--color-text-dark); }
    .hasil-page .winner-votes { margin: 0; display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; padding: 6px 16px; border-radius: 20px; color: var(--color-text-medium); font-size: 0.95rem; font-weight: 600; }
    .hasil-page .winner-votes strong { color: var(--color-primary); font-size: 1.1rem; }
    
    .hasil-page .list-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 24px; margin-top: 16px; }
    .hasil-page .event-hub-card { display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; opacity: 0; animation: fadeInUp 0.5s forwards; border-radius: var(--radius-md); }
    .hasil-page .event-hub-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .hasil-page .hub-card-body { padding: 24px; }
    .hasil-page .hub-tag { display: inline-block; padding: 4px 10px; background: #f1f5f9; border: 1px solid var(--color-border); color: var(--color-text-medium); border-radius: 4px; font-size: 0.75rem; font-weight: 700; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.5px;}
    .hasil-page .hub-card-title { margin: 0 0 12px 0; font-size: 1.25rem; color: var(--color-text-dark); font-weight: 700; line-height: 1.4;}
    .hasil-page .hub-card-date { margin: 0; color: var(--color-text-light); font-size: 0.9rem; display: flex; align-items: center; gap: 8px;}
    .hasil-page .hub-card-footer { background: #f8fafc; padding: 16px 24px; border-top: 1px solid var(--color-border); }
    .hasil-page .locked-status { display: flex; align-items: center; justify-content: center; gap: 8px; color: #64748b; padding: 8px; font-size: 0.9rem; font-weight: 600;}

    .hasil-page .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
    .hasil-page .stat-card { padding: 24px; display: flex; flex-direction: row; justify-content: space-between; align-items: center; border-radius: var(--radius-md); background-color: #fff; border: 1px solid var(--color-border); border-left: 4px solid var(--color-border);}
    .hasil-page .stat-blue { border-left-color: #3b82f6; } .hasil-page .stat-blue .stat-icon-wrapper { color: #3b82f6; background: #eff6ff; }
    .hasil-page .stat-emerald { border-left-color: #10b981; } .hasil-page .stat-emerald .stat-icon-wrapper { color: #10b981; background: #ecfdf5; }
    .hasil-page .stat-violet { border-left-color: #8b5cf6; } .hasil-page .stat-violet .stat-icon-wrapper { color: #8b5cf6; background: #f5f3ff; }
    .hasil-page .stat-icon-wrapper { width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
    .hasil-page .stat-title { margin: 0; color: var(--color-text-light); font-size: 0.9rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;}
    .hasil-page .stat-value { margin: 8px 0 0; color: var(--color-text-dark); font-size: 2rem; font-weight: 800; line-height: 1; }

    .hasil-page .chart-card { padding: 32px; border-radius: var(--radius-md); }
    .hasil-page .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; }
    .hasil-page .chart-title { margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--color-text-dark); text-transform: uppercase; letter-spacing: 0.5px;}
    .hasil-page .live-badge { display: flex; align-items: center; gap: 6px; background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 4px 12px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;}
    
    .hasil-page .chart-wrapper { width: 100%; min-height: 350px; }
    .hasil-page .custom-tooltip { background: #fff; padding: 16px; border-radius: 8px; border: 1px solid var(--color-border); box-shadow: var(--shadow-md); }
    .hasil-page .tooltip-label { margin: 0 0 8px 0; font-weight: 700; color: var(--color-text-dark); font-size: 1rem; border-bottom: 1px solid var(--color-border); padding-bottom: 8px;}
    .hasil-page .tooltip-value { margin: 0; display: flex; align-items: center; gap: 8px; color: var(--color-text-medium); font-size: 1.1rem; }
    .hasil-page .tooltip-indicator { width: 12px; height: 12px; border-radius: 2px; }
    
    .hasil-page .button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 20px; text-decoration: none; font-weight: 600; border-radius: 6px; cursor: pointer; transition: all 0.2s ease; border: 1px solid transparent; font-size: 0.95rem; }
    .hasil-page .button-primary { background-color: var(--color-primary); color: #fff; } .hasil-page .button-primary:hover { background-color: var(--color-primary-dark); }
    .hasil-page .button-secondary { background-color: #fff; color: var(--color-text-medium); border-color: var(--color-border); } .hasil-page .button-secondary:hover { background-color: var(--color-bg-body); color: var(--color-text-dark); }

    .hasil-page .empty-state { padding: 60px 24px; text-align: center; max-width: 500px; margin: 0 auto; width: 100%; border-radius: var(--radius-md); }
    .hasil-page .empty-icon-pulse { background: #f1f5f9; color: var(--color-text-light); width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
    .hasil-page .empty-state h1 { font-size: 1.5rem; color: var(--color-text-dark); margin: 0 0 12px; font-weight: 700; }
    .hasil-page .empty-state p { color: var(--color-text-medium); margin: 0 0 32px; line-height: 1.6; font-size: 1rem;}

    .hasil-page .animate-spin { animation: hasilSpin 1s linear infinite; color: var(--color-primary); }
    @keyframes hasilSpin { to { transform: rotate(360deg); } }
    .hasil-page .notice-box { display: flex; align-items: flex-start; gap: 10px; padding: 14px 18px; border-radius: var(--radius-md); font-size: 0.9rem; line-height: 1.5; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
    .hasil-page .notice-box svg { flex-shrink: 0; margin-top: 2px; }
    .hasil-page .live-badge.preview { background: #fffbeb; border-color: #fde68a; color: #b45309; }
    .hasil-page .retry-btn { margin-top: 12px; }
    .hasil-page .animate-fade-in-up { opacity: 0; animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }

    .hasil-page .preview-mode-banner { display: flex; align-items: center; gap: 10px; background: #fef3c7; border: 2px solid #f59e0b; color: #92400e; padding: 14px 20px; border-radius: var(--radius-md); font-weight: 700; font-size: 0.95rem; box-shadow: var(--shadow-md); }
    .hasil-page .preview-mode-banner strong { text-decoration: underline; }

    /* ===================== RESPONSIVE (2026-07-29) ===================== */
    /* Ditambahkan karena halaman ini sebelumnya tidak punya satupun @media rule -- padahal ini
       halaman hasil pemilihan yang paling sering dibuka lewat link broadcast WA langsung dari HP. */
    @media (max-width: 768px) {
        .hasil-page .container { padding: 16px; gap: 16px; }
        .hasil-page .page-title { font-size: 1.5rem; }
        .hasil-page .page-subtitle { font-size: 0.9rem; }
        .hasil-page .highlight-subtitle { font-size: 0.7rem; padding: 3px 10px; }

        .hasil-page .list-grid { grid-template-columns: 1fr; gap: 16px; }
        .hasil-page .hub-card-body { padding: 18px; }
        .hasil-page .hub-card-footer { padding: 14px 18px; }

        .hasil-page .winner-banner { flex-direction: column; align-items: flex-start; gap: 14px; padding: 20px; }
        .hasil-page .winner-icon-wrapper { width: 56px; height: 56px; }
        .hasil-page .winner-icon-wrapper svg { width: 28px; height: 28px; }
        .hasil-page .winner-name { font-size: 1.35rem; }
        .hasil-page .winner-votes { font-size: 0.85rem; padding: 5px 12px; }

        .hasil-page .stats-grid { grid-template-columns: 1fr; gap: 16px; }
        .hasil-page .stat-card { padding: 18px; }
        .hasil-page .stat-value { font-size: 1.5rem; }
        .hasil-page .stat-icon-wrapper { width: 40px; height: 40px; }

        .hasil-page .chart-card { padding: 18px; }
        .hasil-page .chart-header { flex-wrap: wrap; gap: 10px; margin-bottom: 20px; }
        .hasil-page .chart-title { font-size: 1.05rem; }
        .hasil-page .chart-wrapper { min-height: 280px; }

        .hasil-page .empty-state { padding: 40px 20px; }
        .hasil-page .preview-mode-banner { padding: 12px 16px; font-size: 0.85rem; }
    }

    @media (max-width: 480px) {
        .hasil-page .page-title { font-size: 1.25rem; }
        .hasil-page .winner-name { font-size: 1.15rem; }
        .hasil-page .stat-value { font-size: 1.3rem; }
        .hasil-page .button { padding: 8px 16px; font-size: 0.85rem; }
        .hasil-page .chart-card { padding: 14px; }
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

// Selalu dibungkus .hasil-page: seluruh gaya halaman ini dibatasi di bawah kelas itu.
const EmptyState = ({ title, message, linkTo, linkText }) => (
    <div className="hasil-page">
        <div className="page-center">
            <div className="card empty-state modern-shadow" role="alert">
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
    </div>
);

// Lebar layar sempit (HP): dipakai untuk menyesuaikan grafik batang agar batang tetap terlihat.
const useIsNarrow = (maxWidth = 520) => {
    const mq = `(max-width: ${maxWidth}px)`;
    const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(mq).matches : false);
    const [narrow, setNarrow] = useState(get);
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mql = window.matchMedia(mq);
        const onChange = () => setNarrow(mql.matches);
        onChange();
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, [mq]);
    return narrow;
};

// Label sumbu Y: nama panjang dipecah maksimal 2 baris lalu dipotong dengan "...", nama lengkap ada di <title>.
const wrapName = (name, maxChars) => {
    const words = String(name || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    words.forEach((w) => {
        if (!cur) cur = w;
        else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
        else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    const clip = (t) => (t.length > maxChars ? t.slice(0, Math.max(1, maxChars - 1)) + '…' : t);
    if (lines.length <= 2) return lines.map(clip);
    return [clip(lines[0]), clip(lines.slice(1).join(' '))];
};

const NameTick = ({ x, y, payload, maxChars, fontSize }) => {
    const lines = wrapName(payload && payload.value, maxChars);
    const lh = fontSize + 2;
    const startY = (y || 0) - ((lines.length - 1) * lh) / 2;
    return (
        <text x={x} y={startY} textAnchor="end" dominantBaseline="central" fill="#334155" fontWeight={600} fontSize={fontSize}>
            <title>{payload && payload.value}</title>
            {lines.map((l, i) => <tspan key={i} x={x} dy={i === 0 ? 0 : lh}>{l}</tspan>)}
        </text>
    );
};

// --- Komponen Utama ---
const HasilPemilihan = () => {
    const { eventId } = useParams();
    const { profil } = useAdmin() || {};
    const { t, lang } = useI18n();
    const [eventDetail, setEventDetail] = useState(null);
    const [hasilData, setHasilData] = useState(null); // hasil/suara (E-Voting v2); hanya terbaca jika dipublikasikan / peran berwenang
    const [eventList, setEventList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasilReady, setHasilReady] = useState(false); // dokumen hasil/suara sudah dijawab server (ada atau tidak)
    const [loadError, setLoadError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    const isNarrow = useIsNarrow();
    const retry = useCallback(() => setReloadTick((n) => n + 1), []);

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
        setLoadError(false);

        if (eventId) {
            // pindah ke event lain: jangan tampilkan sisa data event sebelumnya
            setEventDetail(null);
            setHasilData(null);
            setHasilReady(false);
            const unsubscribeHasil = onSnapshot(hasilRef(eventId),
                (snap) => { setHasilData(snap.exists() ? snap.data() : null); setHasilReady(true); },
                () => { setHasilData(null); setHasilReady(true); });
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
                setLoadError(true);
                setLoading(false);
            });
            return () => { unsubscribe(); unsubscribeHasil(); };
        }

        // Daftar semua pemilihan: dulu onSnapshot pada seluruh koleksi, sehingga SETIAP suara yang masuk (menulis ke dokumen
        // event) dibaca ulang oleh setiap pengunjung halaman ini. Kuota Spark terbatas: diganti polling 60 detik (hanya saat
        // tab terlihat), sama seperti Daftar Pemilihan dan Bilik Saya.
        let cancelled = false;
        const load = async () => {
            try {
                const snapshot = await getDocs(query(collection(db, 'pemilihan_events'), orderBy('dibuatPada', 'desc')));
                if (cancelled) return;
                const now = new Date();
                setEventList(snapshot.docs.map(d => {
                    const data = d.data();
                    const endTime = data.tanggalSelesai?.toDate();
                    const isFinished = data.status === 'selesai' || (endTime && now > endTime);
                    return { id: d.id, ...data, isFinished };
                }));
                setLoadError(false);
            } catch (error) {
                if (cancelled) return;
                reportSnapshotError(error, 'pages/HasilPemilihan');
                // galat pada pembaruan berkala tidak menghapus daftar yang sudah tampil (pesan galat hanya untuk daftar kosong)
                setLoadError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        const poll = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
        const onVisible = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => { cancelled = true; clearInterval(poll); document.removeEventListener('visibilitychange', onVisible); };
    }, [eventId, reloadTick]);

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
            chartData.push({ nama: 'Abstain Suara', suara: abstainSuara, abstain: true }); // `abstain`: nama ditampilkan lewat kamus saat render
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

        return { chartData, totalSuaraMasuk: suaraTelahMemilih, totalPemilihTerdaftar, partisipasi, winner, tiedNames, tallyAvailable: tally.available };
    }, [eventDetail, hasilData]);

    // Nama batang "Abstain" berasal dari kode, bukan basis data: diterjemahkan di sini (nama kandidat tidak diterjemahkan).
    // Dimemo supaya referensi data grafik tetap stabil antarrender (animasi grafik tidak diulang); `t` hanya berganti saat bahasa berganti.
    const chartDisplayData = useMemo(
        () => (stats ? stats.chartData.map((d) => (d.abstain ? { ...d, nama: t('voter.result.abstain') } : d)) : []),
        [stats, t]
    );

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="custom-tooltip">
                    <p className="tooltip-label">{payload[0].payload.nama}</p>
                    <p className="tooltip-value">
                        <span className="tooltip-indicator" style={{backgroundColor: payload[0].color}}></span>
                        <strong>{payload[0].value}</strong> {t('voter.result.validVotes')}
                    </p>
                </div>
            );
        }
        return null;
    };

    if (loading) {
        return (
            <div className="hasil-page">
                <div className="page-center" role="status" aria-label={t('voter.result.loadingAria')}>
                    <Loader2 className="animate-spin" size={48} />
                </div>
            </div>
        );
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
                            <h1 className="page-title text-gradient">{t('voter.result.listTitle')}</h1>
                            <p className="page-subtitle">{t('voter.result.listSubtitle')}</p>
                        </div>
                    </header>

                    <div className="list-grid">
                        {eventList.length > 0 ? eventList.map((event, index) => {
                            const endDate = event.tanggalSelesai?.toDate?.();
                            const startDate = event.tanggalMulai?.toDate?.();
                            const notStarted = !event.isFinished && event.status !== 'berlangsung' && startDate && new Date() < startDate;
                            return (
                            <div key={event.id} className="card event-hub-card modern-shadow" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="hub-card-body">
                                    {event.ormawa && <div className="hub-tag">{event.ormawa}</div>}
                                    <h3 className="hub-card-title">{event.namaEvent || t('voter.common.unnamed')}</h3>
                                    <p className="hub-card-date">
                                        <CalendarCheck size={16}/>
                                        {endDate ? new Intl.DateTimeFormat(localeOf(lang), { day: '2-digit', month: 'long', year: 'numeric' }).format(endDate) : t('voter.result.dateNotSet')}
                                    </p>
                                </div>
                                <div className="hub-card-footer">
                                    {event.isFinished && event.publishResults ? (
                                        <Link to={`/admin/hasil-pemilihan/${event.id}`} className="button button-primary w-100">
                                            <Eye size={18} /> {t('voter.result.show')}
                                        </Link>
                                    ) : (
                                        <div className="locked-status">
                                            <Lock size={16} />
                                            <span>{event.isFinished ? t('voter.result.lockedFinished') : notStarted ? t('voter.result.lockedNotStarted') : t('voter.result.lockedOngoing')}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            );
                        }) : loadError ? (
                            <div className="empty-state card modern-shadow" style={{gridColumn: '1 / -1'}} role="alert">
                                <AlertTriangle size={48} color="#d97706" style={{marginBottom: '16px'}}/>
                                <h3>{t('voter.common.listLoadFailTitle')}</h3>
                                <p>{t('voter.common.checkConnection')}</p>
                                <button type="button" className="button button-primary retry-btn" onClick={retry}>{t('common.retry')}</button>
                            </div>
                        ) : (
                            <div className="empty-state card modern-shadow" style={{gridColumn: '1 / -1'}}>
                                <BarChart2 size={48} color="#94a3b8" style={{marginBottom: '16px'}}/>
                                <h3>{t('voter.result.noDataTitle')}</h3>
                                <p>{t('voter.result.noDataText')}</p>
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

    // Galat pembacaan (jaringan/izin) dibedakan dari "dibatasi"; pemilih biasa yang belum boleh melihat hasil
    // tetap mendapat layar "Akses Dibatasi" yang sama seperti sebelumnya.
    if (loadError && !eventDetail) {
        return (
            <EmptyState
                title={t('voter.result.failTitle')}
                message={t('voter.result.failText')}
                linkTo="/admin/hasil-pemilihan"
                linkText={t('voter.result.backToResults')}
            />
        );
    }

    // Gate belum berubah untuk pengunjung biasa (!eventDetail tetap dicek apa adanya) --
    // hanya ditambah jalur bypass untuk panitia/admin/master yang berhak pratinjau.
    if (!eventDetail || (!isPreviewEligible && (!isFinished || !eventDetail.publishResults))) {
        return (
            <EmptyState
                title={t('voter.result.restrictedTitle')}
                message={t('voter.result.restrictedText')}
                linkTo="/admin/hasil-pemilihan"
                linkText={t('voter.result.backToResults')}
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
                        <span>{rich(t('voter.result.previewBanner'), { b: <strong /> })}</span>
                    </div>
                )}

                {/* Navigasi Kembali */}
                <div className="header-nav animate-fade-in-up">
                    <Link to="/admin/hasil-pemilihan" className="back-link">
                        <ArrowLeft size={18} /> {t('voter.result.backToList')}
                    </Link>
                </div>

                {/* Header Utama */}
                <header className="page-header animate-fade-in-up">
                    <div>
                        <span className="highlight-subtitle">{eventDetail.ormawa}</span>
                        <h1 className="page-title text-gradient">{t('voter.result.heading', { nama: eventDetail.namaEvent || '' })}</h1>
                    </div>
                </header>

                {/* Banner Pemenang */}
                {stats.winner && (
                    <div className="winner-banner animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <div className="winner-icon-wrapper">
                            <Trophy size={36} color="#d97706" />
                        </div>
                        <div className="winner-info">
                            <p className="winner-label">{t('voter.result.topLabel')}</p>
                            <h2 className="winner-name">{stats.winner.nama}</h2>
                            <p className="winner-votes">
                                <CheckCircle2 size={16} color="#10b981"/>
                                {rich(t('voter.result.winnerVotes', { n: stats.winner.suara }), { b: <strong /> })}
                            </p>
                        </div>
                    </div>
                )}

                {stats.tiedNames.length > 1 && (
                    <div className="winner-banner animate-fade-in-up" style={{ animationDelay: '0.1s' }} data-testid="tie-banner">
                        <div className="winner-icon-wrapper"><AlertTriangle size={36} color="#d97706" /></div>
                        <div className="winner-info">
                            <p className="winner-label">{t('voter.result.tieLabel')}</p>
                            <h2 className="winner-name">{stats.tiedNames.join(' & ')}</h2>
                            <p className="winner-votes">{t('voter.result.tieText')}</p>
                        </div>
                    </div>
                )}

                {/* Ringkasan Statistik */}
                <div className="stats-grid animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                    <StatCard icon={Users} title={t('voter.result.statVoters')} value={stats.totalPemilihTerdaftar} colorClass="stat-blue" />
                    <StatCard icon={UserCheck} title={t('voter.result.statVotes')} value={stats.totalSuaraMasuk} colorClass="stat-emerald" />
                    <StatCard icon={Percent} title={t('voter.result.statTurnout')} value={`${stats.partisipasi}%`} colorClass="stat-violet" />
                </div>

                {/* Diagram Visualisasi */}
                <div className="card chart-card modern-shadow animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                    <div className="chart-header">
                        <h2 className="chart-title">{t('voter.result.chartTitle')}</h2>
                        <span className={isPreviewMode ? 'live-badge preview' : 'live-badge'}>{isPreviewMode ? t('voter.result.badgePreview') : t('voter.result.badgeFinal')}</span>
                    </div>

                    {!stats.tallyAvailable && !hasilReady ? (
                        <div className="notice-box" role="status">
                            <Loader2 className="animate-spin" size={18} />
                            <span>{t('voter.result.loadingDetail')}</span>
                        </div>
                    ) : !stats.tallyAvailable ? (
                        <div className="notice-box" role="alert">
                            <AlertTriangle size={18} />
                            <span>{t('voter.result.detailFail')}</span>
                        </div>
                    ) : stats.chartData.length > 0 ? (
                        <div
                            className="chart-wrapper"
                            role="img"
                            aria-label={t('voter.result.chartAria', { daftar: chartDisplayData.map((d) => t('voter.result.chartAriaItem', { nama: d.nama, suara: d.suara })).join(', ') })}
                        >
                            <ResponsiveContainer width="100%" height={chartHeight}>
                                {/* Di HP (lebar kartu sekitar 260 px) sumbu nama 160 px + margin kanan 100 px menghabiskan
                                    seluruh lebar sehingga batang tidak terlihat; ukuran disesuaikan untuk layar sempit. */}
                                <BarChart data={chartDisplayData} layout="vertical" margin={{ top: 10, right: isNarrow ? 52 : 100, left: 0, bottom: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                                    <XAxis type="number" hide />
                                    <YAxis
                                        type="category"
                                        dataKey="nama"
                                        width={isNarrow ? 88 : 160}
                                        interval={0}
                                        tick={<NameTick maxChars={isNarrow ? 11 : 22} fontSize={isNarrow ? 11 : 13} />}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                                    <Bar
                                        dataKey="suara"
                                        barSize={isNarrow ? 26 : 36}
                                        radius={[0, 4, 4, 0]}
                                        animationDuration={1500}
                                        animationEasing="ease-out"
                                    >
                                        {chartDisplayData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                        <LabelList dataKey="suara" position="right" style={{ fill: '#0f172a', fontWeight: 700, fontSize: isNarrow ? '12px' : '14px' }} formatter={(val) => (isNarrow ? `${val}` : t('voter.result.barLabel', { n: val }))} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="page-center">
                            <div style={{textAlign: 'center', color: '#64748b'}}>
                                <BarChart2 size={40} style={{margin: '0 auto 12px'}} />
                                <p>{t('voter.result.noVotes')}</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HasilPemilihan;