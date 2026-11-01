// src/pages/Tentang.js
import React, { useState, useEffect } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { doc, onSnapshot } from "firebase/firestore";
import {
  Info,
  Target,
  Flag,
  Mail,
  Phone,
  Instagram,
  Globe,
  ChevronRight,
  Users,
  Sparkles,
  Milestone,
  ChevronDown,
} from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES } from './Tentang.styles';

// Nomor WhatsApp: hanya angka, awalan 0 -> 62 (dulu "0812..." menghasilkan tautan wa.me yang tidak valid)
const nomorWa = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') ? `62${d.slice(1)}` : d; };

const Tentang = () => {
    const { t } = useI18n();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const docRef = doc(db, 'halaman', 'tentang_terstruktur');
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                setData(docSnap.data());
            } else {
                setData(null);
            }
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/Tentang'); setLoading(false); });
        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
            <div className="ttg-wrapper">
                <div className="ttg-hero skel-hero pulse"></div>
                <div className="ttg-container">
                    <div className="skel-text pulse" style={{width:'80%', height: 120, margin: '40px auto', borderRadius: 24}}></div>
                    <div className="ttg-grid-2" style={{marginTop: 60}}>
                        <div className="skel-box pulse" style={{height: 300, borderRadius: 24}}></div>
                        <div className="skel-box pulse" style={{height: 400, borderRadius: 24}}></div>
                    </div>
                </div>
                <InlineCss css={CSS_STYLES} />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="ttg-empty fade-in">
                <div className="empty-icon-wrap"><Info size={48} color="#3b82f6" /></div>
                <h2>{t('about.emptyTitle')}</h2>
                <p>{t('about.emptyDesc')}</p>
                <InlineCss css={CSS_STYLES} />
            </div>
        );
    }

    return (
        <div className="ttg-wrapper">
            {/* AMBIENT GLOW BACKGROUND */}
            <div className="ambient-glow glow-1"></div>
            <div className="ambient-glow glow-2"></div>

            {/* HERO BANNER SECTION (PARALLAX EFFECT) */}
            <section 
                className="ttg-hero fade-in" 
                style={{ 
                    backgroundImage: data.heroImage 
                        ? `url(${data.heroImage})` 
                        : 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
                    backgroundPosition: `center ${data.heroPos || 50}%`,
                    // 100% lebar tanpa tinggi membuat gambar tidak menutupi hero bila rasio gambar lebih lebar dari hero: pakai cover
                    backgroundSize: (data.heroZoom && data.heroZoom !== 100) ? `${data.heroZoom}%` : 'cover'
                }}
            >
                <div className="ttg-hero-overlay"></div>
                <div className="ttg-hero-content">
                    <div className="badge-glass fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <Users size={16}/> {t('about.badge')}
                    </div>
                    <h1 className="hero-title fade-in-up" style={{ animationDelay: '0.2s' }}>
                        {data.heroTitle || t('about.defaultTitle')}
                    </h1>
                    <p className="hero-subtitle fade-in-up" style={{ animationDelay: '0.3s' }}>
                        {data.heroSubtitle || t('about.defaultSubtitle')}
                    </p>
                </div>
                
                {/* SCROLL INDICATOR */}
                <div className="scroll-indicator fade-in" style={{ animationDelay: '1s' }}>
                    <span>{t('about.scroll')}</span>
                    <ChevronDown size={20} className="bounce-arrow" />
                </div>
            </section>

            <main className="ttg-container">
                {/* DESKRIPSI UTAMA (STATEMENT) */}
                {data.deskripsi && (
                    <section className="ttg-section fade-in-up text-center" style={{ animationDelay: '0.2s' }}>
                        <div className="statement-box">
                            <Sparkles className="statement-icon" size={28} color="#f59e0b" />
                            <h2 className="statement-text">"{data.deskripsi}"</h2>
                        </div>
                    </section>
                )}

                {/* VISI & MISI GRID */}
                <section className="ttg-grid-2 fade-in-up" style={{ animationDelay: '0.3s' }}>
                    {/* CARD VISI */}
                    {data.visi && (
                        <div className="ttg-card card-vision">
                            <div className="card-bg-accent"></div>
                            <div className="card-content-relative">
                                <div className="icon-header-wrap">
                                    <div className="icon-box blue"><Target size={24} strokeWidth={2.5} /></div>
                                    <h3>{t('about.vision')}</h3>
                                </div>
                                <p className="vision-text">{data.visi}</p>
                            </div>
                        </div>
                    )}

                    {/* CARD MISI (INTERACTIVE LIST) */}
                    {data.misi && data.misi.length > 0 && (
                        <div className="ttg-card card-mission">
                            <div className="card-content-relative">
                                <div className="icon-header-wrap">
                                    <div className="icon-box green"><Flag size={24} strokeWidth={2.5} /></div>
                                    <h3>{t('about.mission')}</h3>
                                </div>
                                <ul className="mission-list">
                                    {data.misi.map((m, idx) => (
                                        <li key={idx} className="mission-item">
                                            <div className="mission-number">{idx + 1}</div>
                                            <p>{m}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                </section>

                {/* SEJARAH / PROFIL LENGKAP (JOURNALISTIC DROP-CAP) */}
                {data.sejarah && (
                    <section className="ttg-section fade-in-up" style={{ animationDelay: '0.4s' }}>
                        <div className="ttg-card card-history">
                            <div className="history-header">
                                <div className="history-icon-wrap"><Milestone size={28} color="#0f172a" strokeWidth={2.5} /></div>
                                <div>
                                    <h3 className="history-title">{t('about.historyTitle')}</h3>
                                    <span className="history-subtitle">{t('about.historySubtitle')}</span>
                                </div>
                            </div>
                            <div className="history-content">
                                {data.sejarah.split('\n').map((par, i) => (
                                    par.trim() !== '' && <p key={i} className={i === 0 ? "drop-cap" : ""}>{par}</p>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* CALL TO ACTION: KONTAK KAMI */}
                {(data.kontak?.email || data.kontak?.whatsapp || data.kontak?.instagram || data.kontak?.website) && (
                    <section className="ttg-section fade-in-up" style={{ animationDelay: '0.5s' }}>
                        <div className="contact-banner">
                            <div className="contact-text">
                                <h2>{t('about.collabTitle')}</h2>
                                <p>{t('about.collabDesc')}</p>
                            </div>
                            <div className="contact-links">
                                {data.kontak.email && (
                                    <a href={`mailto:${data.kontak.email}`} className="btn-contact email">
                                        <div className="btn-icon-wrap"><Mail size={18}/></div> <span>{data.kontak.email}</span>
                                    </a>
                                )}
                                {data.kontak.whatsapp && (
                                    <a href={`https://wa.me/${nomorWa(data.kontak.whatsapp)}`} target="_blank" rel="noreferrer" className="btn-contact wa">
                                        <div className="btn-icon-wrap"><Phone size={18}/></div> <span>{t('about.whatsapp')}</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                                {data.kontak.instagram && (
                                    <a href={`https://instagram.com/${data.kontak.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className="btn-contact ig">
                                        <div className="btn-icon-wrap"><Instagram size={18}/></div> <span>{data.kontak.instagram.includes('@') ? data.kontak.instagram : `@${data.kontak.instagram}`}</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                                {data.kontak.website && (
                                    <a href={safeHref(data.kontak.website)} target="_blank" rel="noreferrer" className="btn-contact web">
                                        <div className="btn-icon-wrap"><Globe size={18}/></div> <span>{t('about.externalLink')}</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                            </div>
                        </div>
                    </section>
                )}
            </main>
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Tentang;