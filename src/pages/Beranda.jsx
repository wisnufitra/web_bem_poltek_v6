// src/pages/Beranda.js
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { db, auth } from "../firebase/firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, query, where, orderBy, limit, doc } from "firebase/firestore";
import BeritaTerbaru from "../components/BeritaTerbaru";

import { ArrowRight, Users, Video, MapPin, Zap, ExternalLink } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { useI18n } from '../i18n/I18nProvider';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Beranda.styles';

// Salinan terakhir data hero disimpan di perangkat agar kunjungan berikutnya langsung menampilkan teks/gambar yang benar
// tanpa menunggu Firestore (sebelumnya judul kosong sampai dokumen + gambar siap).
const HERO_CACHE_KEY = 'beranda_hero_v1';
const HERO_FIELDS = ['heroTitle', 'heroSubtitle', 'heroImage', 'heroPos', 'heroZoom'];
const bacaCacheHero = () => {
    try { return JSON.parse(localStorage.getItem(HERO_CACHE_KEY)) || {}; } catch { return {}; }
};

const Beranda = () => {
    const { t } = useI18n();
    // Berikan nilai default yang solid agar halaman bisa langsung dirender tanpa menunggu database.
    // Judul/subjudul hero bawaan diambil dari kamus (mengikuti bahasa) saat dokumen Firestore tidak mengisinya.
    const [pageData, setPageData] = useState({
        heroTitle: "",
        heroSubtitle: "",
        videoUrl: "https://www.youtube.com/embed/gpOL94CNMbw",
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3953.1075750779455!2d110.4117637!3d-7.7784172!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a5996aaaaaaab%3A0xdd5277d8652c4602!2sIndonesian%20Polytechnic%20of%20Nuclear%20Technology!5e0!3m2!1sen!2sid!4v1759900105221!5m2!1sen!2sid",
        heroImage: "",
        heroPos: 50,
        heroZoom: 100,
        videoAutoplay: false,
        ...bacaCacheHero()
    });
    // Gambar hero dimuat terpisah: teks langsung tampil di atas latar gradien, foto menyusul begitu selesai diunduh.
    const [heroImgSiap, setHeroImgSiap] = useState('');
    
    const [upcomingEvent, setUpcomingEvent] = useState(null);
    // Banner pemilihan hanya bisa dibaca akun non-anonim (firestore.rules). Query-nya dijalankan SETELAH status login diketahui:
    // dulu dijalankan langsung saat halaman dibuka, sehingga pengunjung anonim selalu mendapat izin-ditolak, dan pengguna yang
    // login pun ditolak sekali (sesi belum pulih) lalu banner tidak pernah muncul sampai halaman dimuat ulang.
    const [bisaLihatPemilihan, setBisaLihatPemilihan] = useState(false);

    useEffect(() => onAuthStateChanged(auth, (u) => setBisaLihatPemilihan(!!u && !u.isAnonymous)), []);

    useEffect(() => {
        // 1. FETCH DATA BERANDA
        const docRef = doc(db, 'halaman', 'beranda_terstruktur');
        const unsubPage = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setPageData(prev => ({ ...prev, ...data })); // Timpa default dengan data Firestore
                try {
                    const salin = {};
                    HERO_FIELDS.forEach((k) => { if (data[k] !== undefined) salin[k] = data[k]; });
                    localStorage.setItem(HERO_CACHE_KEY, JSON.stringify(salin));
                } catch { /* penyimpanan penuh/dinonaktifkan: abaikan */ }
            }
        }, (error) => { reportSnapshotError(error, 'pages/Beranda');  });

        return () => unsubPage();
    }, []);

    // Pramuat foto hero; latar gambar baru dipasang setelah selesai agar tidak menahan teks.
    useEffect(() => {
        const src = pageData.heroImage;
        if (!src) { setHeroImgSiap(''); return undefined; }
        let batal = false;
        const img = new Image();
        img.onload = () => { if (!batal) setHeroImgSiap(src); };
        img.onerror = () => { if (!batal) setHeroImgSiap(''); };
        img.src = src;
        return () => { batal = true; };
    }, [pageData.heroImage]);

    // 2. FETCH EVENT PEMILIHAN (hanya untuk pengguna yang sudah login; lihat catatan di atas)
    useEffect(() => {
        if (!bisaLihatPemilihan) { setUpcomingEvent(null); return undefined; }
        const qEvents = query(
            collection(db, "pemilihan_events"), 
            where("status", "in", ["setup", "berlangsung"]), 
            orderBy("dibuatPada", "desc"), 
            limit(1)
        );
        // Catatan: rule pemilihan_events hanya mengizinkan baca bagi akun non-anonim (mencegah scraping DPT), jadi banner ini
        // memang hanya tampil untuk pengguna login. Solusi untuk pengunjung anonim butuh koleksi publik terpisah
        // (seperti peminjamanSC_public), di luar cakupan halaman ini.
        const unsubEvents = onSnapshot(qEvents, (snapshot) => {
            if (!snapshot.empty) {
                setUpcomingEvent({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
            } else {
                setUpcomingEvent(null);
            }
        }, (error) => {
            console.warn('Banner pemilihan aktif tidak dapat dimuat (pengunjung belum login):', error.code);
            setUpcomingEvent(null);
        });

        return () => unsubEvents();
    }, [bisaLihatPemilihan]);

    const processVideoUrl = (rawUrl, isAutoplay) => {
        if (!rawUrl) return "";
        let finalUrl = rawUrl;
        if (isAutoplay) {
            const separator = finalUrl.includes('?') ? '&' : '?';
            finalUrl += `${separator}autoplay=1&mute=1`;
        }
        return finalUrl;
    };

    // 🔥 KITA HAPUS BLOK IF(LOADING) INI AGAR TIDAK ADA SPINNER YANG MENGGANGGU
    // if (loading) { return <Loader... /> }

    return (
        <div className="beranda-wrapper">
            {/* AMBIENT GLOWS */}
            <div className="ambient-glow bg-blue"></div>
            <div className="ambient-glow bg-yellow"></div>

            {/* HERO SECTION */}
            <section 
                className="b-hero fade-in"
                style={{
                    // url() hanya dipasang bila ada gambar (url() kosong membuat seluruh deklarasi gugur, termasuk lapisan gelap)
                    backgroundImage: heroImgSiap
                        ? `linear-gradient(to bottom, rgba(15,23,42,0.5) 0%, rgba(15,23,42,0.95) 100%), url(${JSON.stringify(heroImgSiap)})`
                        : 'linear-gradient(to bottom, rgba(15,23,42,0.5) 0%, rgba(15,23,42,0.95) 100%)',
                    backgroundPosition: `center ${pageData.heroPos || 50}%`,
                    backgroundSize: (pageData.heroZoom && pageData.heroZoom !== 100) ? `${pageData.heroZoom}%` : 'cover'
                }}
            >
                <div className="b-hero-content">
                    <div className="badge-glass fade-in-up" style={{animationDelay: '0.1s'}}>
                        <Zap size={16} color="#fbbf24"/> {t('home.badge')}
                    </div>
                    <h1 className="b-hero-title fade-in-up" style={{animationDelay: '0.2s'}}>
                        {pageData.heroTitle || t('home.heroTitle')}
                    </h1>
                    <p className="b-hero-subtitle fade-in-up" style={{animationDelay: '0.3s'}}>
                        {pageData.heroSubtitle || t('home.heroSubtitle')}
                    </p>
                    
                    <div className="b-hero-actions fade-in-up" style={{animationDelay: '0.4s'}}>
                        <Link to="/tentang" className="btn-hero primary">
                            {t('home.aboutUs')} <ArrowRight size={18}/>
                        </Link>
                        <Link to="/struktur" className="btn-hero secondary">
                            {t('home.viewStructure')} <Users size={18}/>
                        </Link>
                    </div>
                </div>
            </section>

            {/* SEGMEN BERITA TERBARU */}
            <section className="b-section bg-light">
                <div className="b-container">
                    <BeritaTerbaru />
                </div>
            </section>

            {/* SEGMEN MULTIMEDIA BESAR */}
            <section className="multimedia-section">
                <div className="b-container">
                    <div className={`multimedia-grid ${upcomingEvent ? 'with-event' : 'no-event'}`}>
                        
                        {/* WIDGET VIDEO PROFIL */}
                        <div className="grid-item fade-in-up" style={{animationDelay: '0.1s'}}>
                            <h2 className="section-title-large"><Video size={28} /> {t('home.campusProfile')}</h2>
                            <div className="media-frame">
                                <iframe 
                                    src={processVideoUrl(pageData.videoUrl, pageData.videoAutoplay)} 
                                    title={t('home.videoTitle')} frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                    allowFullScreen>
                                </iframe>
                            </div>
                        </div>

                        {/* WIDGET EVENT PEMILIHAN */}
                        {upcomingEvent && (
                            <div className="grid-item fade-in-up" style={{animationDelay: '0.2s'}}>
                                <div className="event-card-large">
                                    <h2 className="event-status-badge">
                                        <span className="pulse-dot"></span>
                                        {upcomingEvent.status === 'berlangsung' ? t('home.ongoing') : t('home.comingSoon')}
                                    </h2>
                                    <h3 className="event-title-main">{upcomingEvent.namaEvent}</h3>
                                    <p className="event-desc-main">
                                        {t('home.electionDesc')}
                                    </p>
                                    {/* rute pemilihan ada di bawah /admin (AdminLayout); "/pemilihan" polos jatuh ke halaman 404 */}
                                    <Link to="/admin/pemilihan" className="btn-event-large">
                                        {t('home.enterEvoting')} <ExternalLink size={18}/>
                                    </Link>
                                    <Link to="/cara-memilih" className="event-howto-link">{t('home.howToVote')}</Link>
                                </div>
                            </div>
                        )}

                        {/* WIDGET LOKASI MAPS */}
                        <div className="grid-item fade-in-up" style={{animationDelay: upcomingEvent ? '0.3s' : '0.2s'}}>
                            <h2 className="section-title-large"><MapPin size={28} /> {t('home.ourLocation')}</h2>
                            <div className="media-frame map-frame-bold">
                                <iframe 
                                    src={pageData.mapUrl}
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    title={t('home.mapTitle')}>
                                </iframe>
                            </div>
                        </div>

                    </div>
                </div>
            </section>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET (Tetap sama seperti sebelumnya) ---

export default Beranda;