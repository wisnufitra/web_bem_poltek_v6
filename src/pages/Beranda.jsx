// src/pages/Beranda.js
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, where, orderBy, limit, doc } from "firebase/firestore";
import BeritaTerbaru from "../components/BeritaTerbaru";

import { ArrowRight, Users, Video, MapPin, Zap, ExternalLink } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Beranda.styles';

const Beranda = () => {
    // Berikan nilai default yang solid agar halaman bisa langsung dirender tanpa menunggu database
    const [pageData, setPageData] = useState({
        heroTitle: "Selamat Datang di Website Resmi BEM KM Poltek Nuklir",
        heroSubtitle: "Mengabdi dengan Aksi, Berkarya untuk Negeri. Bersama membangun KM Poltek Nuklir yang lebih baik.",
        videoUrl: "https://www.youtube.com/embed/gpOL94CNMbw",
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3953.1075750779455!2d110.4117637!3d-7.7784172!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a5996aaaaaaab%3A0xdd5277d8652c4602!2sIndonesian%20Polytechnic%20of%20Nuclear%20Technology!5e0!3m2!1sen!2sid!4v1759900105221!5m2!1sen!2sid",
        heroImage: "",
        heroPos: 50,
        heroZoom: 100,
        videoAutoplay: false
    });
    
    const [upcomingEvent, setUpcomingEvent] = useState(null);
    const [isDataReady, setIsDataReady] = useState(false); // Untuk mengatur animasi masuk

    useEffect(() => {
        // 1. FETCH DATA BERANDA
        const docRef = doc(db, 'halaman', 'beranda_terstruktur');
        const unsubPage = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setPageData(prev => ({ ...prev, ...data })); // Timpa default dengan data Firestore
            }
            setIsDataReady(true); // Data sudah masuk, picu animasi
        }, (error) => { reportSnapshotError(error, 'pages/Beranda'); setIsDataReady(true); /* tampilkan teks bawaan bila gagal */ });

        // 2. FETCH EVENT PEMILIHAN
        const qEvents = query(
            collection(db, "pemilihan_events"), 
            where("status", "in", ["setup", "berlangsung"]), 
            orderBy("dibuatPada", "desc"), 
            limit(1)
        );
        // PERBAIKAN (2026-07-30): rule pemilihan_events sudah diperketat (sesi audit E-Voting
        // sebelumnya) jadi request.auth != null untuk mencegah scraping DPT/kredensial petugas --
        // tanpa disadari ini juga mematikan query di halaman Beranda yang PUBLIK (pengunjung
        // belum login). Tanpa error callback, kegagalan ini diam-diam (banner "Pemilihan Aktif"
        // memang tidak pernah tampil ke pengunjung anonim sejak itu, tapi tanpa jejak apa pun di
        // console). Ditambahkan error callback eksplisit supaya kegagalan ini tercatat jelas
        // (bukan solusi penuh -- solusi penuh butuh mini-collection publik terpisah semacam
        // peminjamanSC_public, di luar cakupan perbaikan cepat ini).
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

        return () => {
            unsubPage();
            unsubEvents();
        };
    }, []);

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
                className={`b-hero ${isDataReady ? 'fade-in' : ''}`}
                style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(15,23,42,0.5) 0%, rgba(15,23,42,0.95) 100%), url(${pageData.heroImage})`,
                    backgroundPosition: `center ${pageData.heroPos || 50}%`,
                    backgroundSize: (pageData.heroZoom && pageData.heroZoom !== 100) ? `${pageData.heroZoom}%` : 'cover'
                }}
            >
                <div className="b-hero-content">
                    <div className="badge-glass fade-in-up" style={{animationDelay: '0.1s'}}>
                        <Zap size={16} color="#fbbf24"/> BEM KM Poltek Nuklir
                    </div>
                    <h1 className="b-hero-title fade-in-up" style={{animationDelay: '0.2s'}}>
                        {isDataReady ? pageData.heroTitle : ' '}
                    </h1>
                    <p className="b-hero-subtitle fade-in-up" style={{animationDelay: '0.3s'}}>
                        {isDataReady ? pageData.heroSubtitle : ' '}
                    </p>
                    
                    <div className="b-hero-actions fade-in-up" style={{animationDelay: '0.4s'}}>
                        <Link to="/tentang" className="btn-hero primary">
                            Tentang Kami <ArrowRight size={18}/>
                        </Link>
                        <Link to="/struktur" className="btn-hero secondary">
                            Lihat Struktur <Users size={18}/>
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
                            <h2 className="section-title-large"><Video size={28} /> Profil Kampus</h2>
                            <div className="media-frame">
                                <iframe 
                                    src={processVideoUrl(pageData.videoUrl, pageData.videoAutoplay)} 
                                    title="YouTube video player" frameBorder="0" 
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
                                        {upcomingEvent.status === 'berlangsung' ? 'Sedang Berlangsung' : 'Segera Hadir'}
                                    </h2>
                                    <h3 className="event-title-main">{upcomingEvent.namaEvent}</h3>
                                    <p className="event-desc-main">
                                        Salurkan aspirasi Anda dan berpartisipasilah dalam pesta demokrasi Keluarga Mahasiswa Politeknik Teknologi Nuklir Indonesia.
                                    </p>
                                    <Link to="/pemilihan" className="btn-event-large">
                                        Masuk Portal E-Voting <ExternalLink size={18}/>
                                    </Link>
                                </div>
                            </div>
                        )}

                        {/* WIDGET LOKASI MAPS */}
                        <div className="grid-item fade-in-up" style={{animationDelay: upcomingEvent ? '0.3s' : '0.2s'}}>
                            <h2 className="section-title-large"><MapPin size={28} /> Lokasi Kami</h2>
                            <div className="media-frame map-frame-bold">
                                <iframe 
                                    src={pageData.mapUrl}
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    title="Google Maps Location">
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