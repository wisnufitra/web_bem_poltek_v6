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

const Tentang = () => {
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
            setTimeout(() => setLoading(false), 600);
        });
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
                <style>{CSS_STYLES}</style>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="ttg-empty fade-in">
                <div className="empty-icon-wrap"><Info size={48} color="#3b82f6" /></div>
                <h2>Profil Organisasi Sedang Disiapkan</h2>
                <p>Nantikan pembaruan informasi dan identitas resmi lembaga di halaman ini.</p>
                <style>{CSS_STYLES}</style>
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
                    backgroundSize: `${data.heroZoom || 100}%`
                }}
            >
                <div className="ttg-hero-overlay"></div>
                <div className="ttg-hero-content">
                    <div className="badge-glass fade-in-up" style={{ animationDelay: '0.1s' }}>
                        <Users size={16}/> Profil Organisasi
                    </div>
                    <h1 className="hero-title fade-in-up" style={{ animationDelay: '0.2s' }}>
                        {data.heroTitle || 'Tentang BEM'}
                    </h1>
                    <p className="hero-subtitle fade-in-up" style={{ animationDelay: '0.3s' }}>
                        {data.heroSubtitle || 'Mengenal lebih dekat arah gerak dan identitas lembaga.'}
                    </p>
                </div>
                
                {/* SCROLL INDICATOR */}
                <div className="scroll-indicator fade-in" style={{ animationDelay: '1s' }}>
                    <span>Kenali Kami</span>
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
                                    <h3>Visi Lembaga</h3>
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
                                    <h3>Misi Penggerak</h3>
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
                                    <h3 className="history-title">Jejak Langkah Organisasi</h3>
                                    <span className="history-subtitle">Sejarah, filosofi, dan identitas lembaga</span>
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
                                <h2>Mari Berkolaborasi!</h2>
                                <p>Kami terbuka untuk kerja sama, diskusi, maupun kolaborasi program kerja antar elemen.</p>
                            </div>
                            <div className="contact-links">
                                {data.kontak.email && (
                                    <a href={`mailto:${data.kontak.email}`} className="btn-contact email">
                                        <div className="btn-icon-wrap"><Mail size={18}/></div> <span>{data.kontak.email}</span>
                                    </a>
                                )}
                                {data.kontak.whatsapp && (
                                    <a href={`https://wa.me/${data.kontak.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn-contact wa">
                                        <div className="btn-icon-wrap"><Phone size={18}/></div> <span>Hubungi WhatsApp</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                                {data.kontak.instagram && (
                                    <a href={`https://instagram.com/${data.kontak.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className="btn-contact ig">
                                        <div className="btn-icon-wrap"><Instagram size={18}/></div> <span>{data.kontak.instagram.includes('@') ? data.kontak.instagram : `@${data.kontak.instagram}`}</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                                {data.kontak.website && (
                                    <a href={safeHref(data.kontak.website)} target="_blank" rel="noreferrer" className="btn-contact web">
                                        <div className="btn-icon-wrap"><Globe size={18}/></div> <span>Tautan Eksternal</span> <ChevronRight size={16} className="arrow-go"/>
                                    </a>
                                )}
                            </div>
                        </div>
                    </section>
                )}
            </main>
            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,300;0,700;1,300&display=swap');
    
    .ttg-wrapper { 
        font-family: 'Inter', sans-serif; 
        background: #f8fafc; 
        min-height: 100vh; 
        padding-bottom: 80px;
        position: relative;
        overflow: hidden;
    }
    
    /* AMBIENT GLOWS */
    .ambient-glow {
        position: absolute; width: 700px; height: 700px; border-radius: 50%; filter: blur(120px); opacity: 0.35; z-index: 0; pointer-events: none;
    }
    .glow-1 { top: -100px; left: -200px; background: rgba(59, 130, 246, 0.4); animation: floatGlow 12s infinite alternate ease-in-out;}
    .glow-2 { bottom: 20%; right: -200px; background: rgba(16, 185, 129, 0.25); animation: floatGlow 15s infinite alternate-reverse ease-in-out;}
    @keyframes floatGlow { 0% { transform: translate(0, 0) scale(1); } 100% { transform: translate(60px, 60px) scale(1.15); } }

    /* ANIMATIONS */
    .fade-in { animation: fadeIn 1s ease-out forwards; opacity: 0; }
    .fade-in-up { opacity: 0; animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }

    /* PARALLAX HERO SECTION */
    .ttg-hero {
        position: relative;
        height: 70vh;
        min-height: 550px;
        background-color: #0f172a;
        background-size: cover;
        background-repeat: no-repeat;
        background-attachment: fixed;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        z-index: 1;
    }
    .ttg-hero-overlay {
        position: absolute; inset: 0;
        background: linear-gradient(to bottom, rgba(15,23,42,0.5) 0%, rgba(15,23,42,0.95) 100%);
        z-index: 2;
    }
    .ttg-hero-content {
        position: relative; z-index: 3; max-width: 900px; padding: 0 24px;
        display: flex; flex-direction: column; align-items: center;
    }
    .badge-glass {
        background: rgba(255,255,255,0.08); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.15);
        color: white; padding: 10px 24px; border-radius: 100px; font-weight: 600; font-size: 0.95rem;
        display: inline-flex; align-items: center; gap: 10px; margin-bottom: 28px; letter-spacing: 1.5px; text-transform: uppercase;
        box-shadow: 0 10px 30px -5px rgba(0,0,0,0.3);
    }
    .hero-title { font-size: 4.5rem; font-weight: 800; color: white; margin: 0 0 20px; line-height: 1.1; letter-spacing: -1.5px; text-shadow: 0 10px 30px rgba(0,0,0,0.5);}
    .hero-subtitle { font-size: 1.35rem; color: #cbd5e1; margin: 0; line-height: 1.6; font-weight: 400; max-width: 700px;}

    /* SCROLL INDICATOR */
    .scroll-indicator {
        position: absolute; bottom: 32px; left: 50%; transform: translateX(-50%);
        z-index: 3; display: flex; flex-direction: column; align-items: center; gap: 8px;
        color: rgba(255,255,255,0.6); font-size: 0.85rem; font-weight: 600; text-transform: uppercase; letter-spacing: 2px;
    }
    .bounce-arrow { animation: bounce 2s infinite cubic-bezier(0.28, 0.84, 0.42, 1); color: white;}
    @keyframes bounce { 0%, 20%, 50%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-10px); } 60% { transform: translateY(-5px); } }

    /* MAIN CONTAINER */
    .ttg-container { max-width: 1040px; margin: -60px auto 0; padding: 0 24px; position: relative; z-index: 10; }
    .ttg-section { margin-bottom: 64px; }
    .text-center { text-align: center; }

    /* STATEMENT TEXT */
    .statement-box { 
        background: rgba(255,255,255,0.9); backdrop-filter: blur(20px);
        padding: 56px 40px; border-radius: 32px; 
        box-shadow: 0 20px 40px -10px rgba(0,0,0,0.08), 0 0 0 1px rgba(226,232,240,0.8); 
        position: relative; overflow: hidden;
    }
    .statement-box::before { content:''; position: absolute; top:0; left:0; right:0; height: 6px; background: linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b); background-size: 200% auto; animation: shine 3s linear infinite;}
    @keyframes shine { to { background-position: 200% center; } }
    .statement-icon { margin-bottom: 24px; filter: drop-shadow(0 4px 10px rgba(245, 158, 11, 0.4));}
    .statement-text {
        font-family: 'Merriweather', serif; font-size: 1.9rem; font-weight: 300; color: #0f172a;
        line-height: 1.6; margin: 0 auto; max-width: 850px; font-style: italic;
    }

    /* GRID & CARDS */
    .ttg-grid-2 { display: grid; grid-template-columns: 1fr 1.2fr; gap: 32px; margin-bottom: 64px; }
    .ttg-card {
        background: white; border-radius: 32px; padding: 48px;
        box-shadow: 0 10px 30px -10px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;
        position: relative; overflow: hidden; transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s ease;
    }
    .ttg-card:hover { transform: translateY(-4px); box-shadow: 0 25px 50px -12px rgba(0,0,0,0.1); }
    .card-content-relative { position: relative; z-index: 2; }
    
    .icon-header-wrap { display: flex; align-items: center; gap: 16px; margin-bottom: 32px;}
    .icon-box { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;}
    .icon-box.blue { background: #eff6ff; color: #2563eb; } .icon-box.green { background: #ecfdf5; color: #10b981; }
    .icon-header-wrap h3 { font-size: 1.5rem; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.5px;}

    /* VISI */
    .card-vision { display: flex; flex-direction: column; justify-content: center;}
    .card-bg-accent { position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background: radial-gradient(circle, rgba(37,99,235,0.08) 0%, transparent 70%); border-radius: 50%; z-index: 1;}
    .vision-text { font-family: 'Merriweather', serif; font-size: 1.6rem; color: #1e293b; line-height: 1.7; font-weight: 700; margin: 0; position: relative;}

    /* MISI (INTERACTIVE LIST) */
    .mission-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 16px;}
    .mission-item { 
        display: flex; align-items: flex-start; gap: 20px; padding: 20px 24px; 
        background: #f8fafc; border: 1px solid #f1f5f9; border-radius: 20px; 
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); cursor: default;
    }
    .mission-item:hover { 
        background: white; border-color: #a7f3d0; 
        box-shadow: 0 10px 25px -5px rgba(16, 185, 129, 0.1);
        transform: scale(1.01);
    }
    .mission-number {
        width: 36px; height: 36px; background: white; color: #10b981;
        border-radius: 12px; display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 1.1rem; flex-shrink: 0; border: 2px solid #ecfdf5;
        transition: 0.3s; box-shadow: 0 4px 6px rgba(0,0,0,0.02);
    }
    .mission-item:hover .mission-number { background: #10b981; color: white; border-color: #10b981; box-shadow: 0 8px 15px rgba(16, 185, 129, 0.3); transform: rotate(-5deg) scale(1.1);}
    .mission-item p { margin: 0; font-size: 1.1rem; color: #334155; line-height: 1.6; padding-top: 4px; font-weight: 500;}

    /* SEJARAH (DROP CAP & TIMELINE LINE) */
    .history-header { display: flex; align-items: center; gap: 24px; margin-bottom: 40px; padding-bottom: 32px; border-bottom: 1px solid #f1f5f9;}
    .history-icon-wrap { background: #f8fafc; padding: 20px; border-radius: 20px; border: 1px solid #e2e8f0;}
    .history-title { margin: 0 0 4px 0; font-size: 2rem; color: #0f172a; font-weight: 800; letter-spacing: -0.5px;}
    .history-subtitle { color: #64748b; font-size: 1.05rem; font-weight: 500;}
    
    .history-content { position: relative; padding-left: 24px;}
    .history-content::before { content: ''; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; background: linear-gradient(to bottom, #cbd5e1, #f1f5f9); border-radius: 10px;}
    .history-content p { font-size: 1.15rem; color: #334155; line-height: 1.9; margin: 0 0 28px; text-align: justify;}
    
    .drop-cap::first-letter {
        font-family: 'Merriweather', serif; font-size: 5rem; font-weight: 800;
        color: #1e40af; float: left; line-height: 0.8; margin-right: 16px; margin-top: 6px;
        text-shadow: 3px 3px 0px #dbeafe;
    }

    /* KONTAK CTA BANNER */
    .contact-banner {
        background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
        border-radius: 32px; padding: 64px 56px;
        display: flex; align-items: center; justify-content: space-between; gap: 48px;
        box-shadow: 0 25px 50px -12px rgba(30, 58, 138, 0.4); position: relative; overflow: hidden;
    }
    .contact-banner::after { content:''; position: absolute; top:-50%; right:-10%; width: 600px; height: 600px; background: radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 60%); border-radius: 50%; pointer-events: none;}
    
    .contact-text { position: relative; z-index: 2;}
    .contact-text h2 { color: white; font-size: 2.8rem; font-weight: 800; margin: 0 0 16px; letter-spacing: -1px;}
    .contact-text p { color: #cbd5e1; font-size: 1.2rem; line-height: 1.6; margin: 0; max-width: 450px;}
    
    .contact-links { display: flex; flex-direction: column; gap: 16px; min-width: 340px; position: relative; z-index: 2;}
    .btn-contact {
        display: flex; align-items: center; gap: 16px;
        background: rgba(255,255,255,0.08); color: white;
        padding: 12px 24px 12px 12px; border-radius: 20px;
        text-decoration: none; font-weight: 600; font-size: 1.05rem;
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); border: 1px solid rgba(255,255,255,0.15);
        backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    }
    .btn-icon-wrap { background: rgba(255,255,255,0.15); padding: 12px; border-radius: 14px; display: flex; align-items: center; justify-content: center; transition: 0.3s;}
    .btn-contact span { flex: 1; }
    .arrow-go { opacity: 0; transform: translateX(-10px); transition: 0.3s;}
    
    .btn-contact:hover { background: white; color: #0f172a; transform: translateX(8px); box-shadow: 0 15px 30px rgba(0,0,0,0.2);}
    .btn-contact:hover .btn-icon-wrap { background: #f1f5f9; color: inherit; }
    .btn-contact:hover .arrow-go { opacity: 1; transform: translateX(0); }
    
    .btn-contact.ig:hover .btn-icon-wrap { color: #e1306c; background: #fce7f3; }
    .btn-contact.wa:hover .btn-icon-wrap { color: #16a34a; background: #dcfce7; }
    .btn-contact.email:hover .btn-icon-wrap { color: #3b82f6; background: #dbeafe; }

    /* LOADING & EMPTY STATE */
    .skel-hero { background: #e2e8f0; height: 60vh;}
    .skel-text, .skel-box { background: white; border: 1px solid #e2e8f0; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.03);}
    .pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    
    .ttg-empty { min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #64748b; padding: 20px;}
    .empty-icon-wrap { background: #eff6ff; padding: 24px; border-radius: 50%; margin-bottom: 24px; box-shadow: 0 10px 25px rgba(59, 130, 246, 0.2);}
    .ttg-empty h2 { color: #0f172a; font-size: 2.2rem; margin: 0 0 12px; font-weight: 800; letter-spacing: -0.5px;}

    /* RESPONSIVE MOBILE */
    @media (max-width: 1024px) {
        .contact-banner { flex-direction: column; text-align: left; padding: 48px; align-items: stretch;}
        .contact-text p { max-width: 100%; }
        .contact-links { min-width: auto; }
    }
    @media (max-width: 768px) {
        .hero-title { font-size: 3rem; }
        .ttg-hero { min-height: 500px; background-attachment: scroll; /* Optimalisasi performa HP */ }
        .ttg-grid-2 { grid-template-columns: 1fr; gap: 24px; margin-bottom: 48px;}
        .ttg-card, .statement-box { padding: 32px 24px; border-radius: 24px;}
        .statement-text { font-size: 1.5rem; }
        .vision-text { font-size: 1.4rem; }
        .history-title { font-size: 1.6rem; }
        .history-content { padding-left: 16px; }
        .history-content::before { left: 0; }
        .ambient-glow { display: none; }
        .scroll-indicator { bottom: 20px; }
        .drop-cap::first-letter { font-size: 4rem; margin-top: 4px; }
    }
`;

export default Tentang;