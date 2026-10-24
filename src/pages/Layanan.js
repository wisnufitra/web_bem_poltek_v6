// src/pages/Layanan.js
import React, { useState, useEffect, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, where, doc } from "firebase/firestore";
import { Link } from "react-router-dom";

// Impor ikon
import {
    Handshake, FileUp, Search, X, Loader2, FileText, Mail, ClipboardList, FileSignature,
    PenSquare, Archive, BookMarked, CalendarDays, CalendarCheck, Clock, Hourglass, Timer,
    CalendarPlus, AlarmClock, Building, MapPin, School, Home, Key, Library, Landmark,
    Wallet, Coins, Receipt, Banknote, Ticket, PartyPopper, Users, Flag, Swords,
    Sparkles, Megaphone, Link as LinkIcon, Star, Info, HelpCircle, Award, LifeBuoy,
    FolderCheck
} from 'lucide-react';

// Mapping ikon
const iconComponents = {
    Handshake, FileUp, Search, X, Loader2, FileText, Mail, ClipboardList, FileSignature, 
    PenSquare, Archive, BookMarked, CalendarDays, CalendarCheck, Clock, Hourglass, Timer, 
    CalendarPlus, AlarmClock, Building, MapPin, School, Home, Key, Library, Landmark, 
    Wallet, Coins, Receipt, Banknote, Ticket, PartyPopper, Users, Flag, Swords, 
    Sparkles, Megaphone, Link: LinkIcon, Star, Info, HelpCircle, Award, LifeBuoy
};

const LoadingSpinner = () => ( <div className="ly-loading-container"><Loader2 className="ly-spinner" size={40}/></div> );

const Layanan = () => {
    const [layanan, setLayanan] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [selectedLayanan, setSelectedLayanan] = useState(null);
    const [activeCategory, setActiveCategory] = useState("Semua");
    const [showFeaturedServices, setShowFeaturedServices] = useState(true);
    
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const q = query(
            collection(db, "layanan"),
            where("isPublished", "==", true),
            orderBy("urutan", "asc")
        );
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setLayanan(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });

        const settingsDocRef = doc(db, 'settings', 'general');
        const unsubSettings = onSnapshot(settingsDocRef, (docSnap) => {
            if (docSnap.exists() && docSnap.data().isPublishedFeaturedServices !== undefined) {
                setShowFeaturedServices(docSnap.data().isPublishedFeaturedServices);
            }
        });
        return () => { unsubscribe(); unsubSettings(); };
    }, []);

    const { groupedLayanan, categories } = useMemo(() => {
        const categoriesList = ["Semua", ...new Set(layanan.map(item => item.kategori || "Lainnya"))];

        const searchedLayanan = layanan.filter(item => {
            const keyword = searchTerm.toLowerCase();
            return item.judul.toLowerCase().includes(keyword) || item.deskripsi.toLowerCase().includes(keyword);
        });

        const grouped = searchedLayanan.reduce((acc, item) => {
            const category = item.kategori || "Lainnya";
            if (!acc[category]) acc[category] = [];
            acc[category].push(item);
            return acc;
        }, {});

        return { groupedLayanan: grouped, categories: categoriesList };
    }, [layanan, searchTerm]);

    const handleCardClick = (item) => {
        setSelectedLayanan(item);
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedLayanan(null);
    };

    const createDirectLink = (embedLink) => {
        if (!embedLink) return "#";
        return embedLink.includes("?embedded=true") ? embedLink.replace("?embedded=true", "") : embedLink;
    };
    
    const IconComponent = ({ name, ...props }) => {
        const LucideIcon = iconComponents[name] || Handshake;
        return <LucideIcon {...props} />;
    };

    return (
        <div className="ly-page-wrapper">
            <header className="ly-page-header">
                <div className="ly-header-content">
                    <div className="ly-icon-box"><Handshake size={40} /></div>
                    <h1 className="ly-page-title">Pusat Layanan BEM</h1>
                    <p className="ly-page-subtitle">Temukan berbagai layanan administrasi dan fasilitas yang kami sediakan untuk menunjang kegiatan Anda.</p>
                    
                    <div className="ly-search-container">
                        <Search className="ly-search-icon" size={20} />
                        <input 
                            type="text" 
                            className="ly-search-input" 
                            placeholder="Cari layanan, surat, atau fasilitas..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button className="ly-search-clear" onClick={() => setSearchTerm('')}>
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="ly-main-content">
                {showFeaturedServices && searchTerm === '' && (
                    <section className="ly-section">
                        <div className="ly-section-title-wrap"><h2 className="ly-section-title">Layanan Digital Terpadu</h2></div>
                        <div className="ly-card-grid">
                            <Link to="/pinjam-sc" className="ly-card premium-card">
                                <div className="ly-card-icon"><CalendarPlus size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">Formulir Peminjaman SC</h3>
                                    <p className="ly-card-desc">Ajukan peminjaman ruangan atau fasilitas di Student Center melalui kalender interaktif.</p>
                                </div>
                            </Link>
                            <Link to="/pinjam-sc/kelola" className="ly-card premium-card">
                                <div className="ly-card-icon"><Ticket size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">Kelola Peminjaman SC</h3>
                                    <p className="ly-card-desc">Ubah detail jadwal atau batalkan peminjaman Anda menggunakan Nomor Tiket.</p>
                                </div>
                            </Link>
                            <Link to="/layanan/berkaskm" className="ly-card premium-card">
                                <div className="ly-card-icon"><FolderCheck size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">Layanan Berkas KM</h3>
                                    <p className="ly-card-desc">Ajukan berkas administrasi Keluarga Mahasiswa dan lacak status verifikasinya secara online.</p>
                                </div>
                            </Link>
                        </div>
                    </section>
                )}

                <section className="ly-section">
                    <div className="ly-section-title-wrap">
                        <h2 className="ly-section-title">{searchTerm ? 'Hasil Pencarian' : 'Semua Layanan'}</h2>
                    </div>
                    
                    {!searchTerm && (
                        <div className="ly-filter-container">
                            {categories.map((cat) => (
                                <button key={cat} onClick={() => setActiveCategory(cat)} className={`ly-filter-btn ${activeCategory === cat ? 'active' : ''}`}>
                                    {cat}
                                </button>
                            ))}
                        </div>
                    )}

                    {loading ? <LoadingSpinner /> : Object.keys(groupedLayanan).length > 0 ? (
                        Object.keys(groupedLayanan).map((category) =>
                            (activeCategory === "Semua" || activeCategory === category || searchTerm) ? (
                                <div key={category} className="ly-category-group">
                                    <h3 className="ly-category-title">{category}</h3>
                                    <div className="ly-card-grid">
                                        {groupedLayanan[category].map((item) => (
                                            <div key={item.id} className="ly-card" onClick={() => handleCardClick(item)}>
                                                <div className="ly-card-icon light"><IconComponent name={item.iconName} size={28}/></div>
                                                <div className="ly-card-text-wrapper">
                                                    <h3 className="ly-card-title">{item.judul}</h3>
                                                    <p className="ly-card-desc">{item.deskripsi}</p>
                                                </div>
                                                <div className="ly-card-arrow">&rarr;</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : null
                        )
                    ) : (
                        !loading && (
                            <div className="ly-empty-state">
                                <Search size={48} color="#cbd5e1" />
                                <h3>{searchTerm ? `Pencarian "${searchTerm}" tidak ditemukan` : 'Belum ada layanan'}</h3>
                                <p>{searchTerm ? 'Coba gunakan kata kunci lain.' : 'Belum ada layanan yang dipublikasikan.'}</p>
                            </div>
                        )
                    )}
                </section>
            </main>

            {showModal && selectedLayanan && (
                <div className="ly-modal-overlay" onClick={closeModal}>
                    <div className="ly-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="ly-modal-header">
                            <h2 className="ly-modal-title">{selectedLayanan.judul}</h2>
                            <button onClick={closeModal} className="ly-close-btn"><X size={24}/></button>
                        </div>
                        <iframe src={selectedLayanan.link} title={selectedLayanan.judul} className="ly-iframe" allowFullScreen></iframe>
                        <div className="ly-modal-footer">
                            <p>Jika formulir tidak muncul dengan baik, <a href={safeHref(createDirectLink(selectedLayanan.link))} target="_blank" rel="noopener noreferrer">buka di tab baru</a>.</p>
                        </div>
                    </div>
                </div>
            )}

            <style>{CSS_STYLES}</style>
        </div>
    );
};

// --- CSS SCOPED UNTUK HALAMAN LAYANAN PUBLIK ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .ly-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; overflow-x: hidden; }
    .ly-page-wrapper * { box-sizing: border-box; }
    
    .ly-loading-container { display: flex; justify-content: center; padding: 80px 20px; }
    .ly-spinner { animation: spin 1s linear infinite; color: #3b82f6; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* --- PREMIUM HEADER --- */
    .ly-page-header { 
        padding: 45px 20px 60px; 
        background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
        color: white;
        text-align: center;
        margin-bottom: 20px; 
    }
    .ly-header-content { 
        max-width: 800px; 
        margin: 0 auto; 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        gap: 16px; 
    }
    .ly-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 20px; backdrop-filter: blur(10px); }
    .ly-page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .ly-page-subtitle { font-size: 1.1rem; margin: 0; opacity: 0.9; line-height: 1.6; max-width: 600px;}
    
    /* --- SEARCH BAR --- */
    .ly-search-container {
        position: relative;
        width: 100%;
        max-width: 500px;
        margin-top: -20px;
        transform: translateY(30px);
        z-index: 10;
    }
    .ly-search-icon { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); color: #64748b; }
    .ly-search-input {
        width: 100%;
        padding: 18px 20px 18px 50px;
        border-radius: 100px;
        border: none;
        outline: none;
        font-size: 1rem;
        font-family: inherit;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
        color: #1e293b;
        transition: 0.3s;
    }
    .ly-search-input:focus { box-shadow: 0 15px 35px -5px rgba(59, 130, 246, 0.3); }
    .ly-search-clear { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); background: #f1f5f9; border: none; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; transition: 0.2s; padding: 0; }
    .ly-search-clear:hover { background: #fee2e2; color: #ef4444; }

    /* --- KONTEN UTAMA --- */
    .ly-main-content { max-width: 1280px; margin: 0 auto; padding: 20px 24px 60px 24px; position: relative; z-index: 5;}
    .ly-section { margin-bottom: 60px; }
    
    .ly-section-title-wrap { text-align: center; margin-bottom: 32px; display: flex; flex-direction: column; align-items: center; gap: 8px;}
    .ly-section-title { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.5px;}
    .ly-category-title { font-size: 1.25rem; font-weight: 700; color: #334155; margin-bottom: 16px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; text-align: center; }

    /* --- FILTER --- */
    .ly-filter-container { display: flex; justify-content: center; gap: 10px; margin-bottom: 32px; flex-wrap: wrap; }
    .ly-filter-btn { padding: 8px 20px; border: 1px solid #cbd5e1; border-radius: 100px; background: white; cursor: pointer; font-weight: 600; font-size: 0.9rem; color: #475569; transition: all 0.2s; }
    .ly-filter-btn:hover { border-color: #3b82f6; color: #2563eb; background: #eff6ff;}
    .ly-filter-btn.active { background-color: #2563eb; color: white; border-color: #2563eb; box-shadow: 0 4px 6px rgba(37,99,235,0.2);}
    
    /* --- GRID & CARD --- */
    .ly-card-grid { 
        display: flex; 
        flex-wrap: wrap; 
        justify-content: center;
        gap: 24px; 
    }
    
    .ly-card {
        background-color: white; border-radius: 20px; padding: 24px;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); border: 1px solid #e2e8f0; 
        cursor: pointer; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        display: flex; align-items: flex-start; gap: 16px; text-decoration: none;
        flex: 1 1 320px; 
        max-width: 480px; 
        width: 100%;
    }
    .ly-card:hover { transform: translateY(-6px); box-shadow: 0 20px 25px -5px rgba(0,0,0,0.05); border-color: #bfdbfe; }
    .ly-card:hover .ly-card-icon { background: #2563eb; color: white; }
    .ly-card:hover .ly-card-arrow { color: #2563eb; transform: translateX(5px); }
    
    .ly-card.premium-card { background: linear-gradient(to right, #ffffff, #f8fafc); border-color: #bfdbfe; align-items: center; }
    .ly-card.premium-card:hover { border-color: #3b82f6; }
    
    .ly-card-icon {
        width: 56px; height: 56px; border-radius: 16px;
        display: flex; align-items: center; justify-content: center;
        background-color: #eff6ff; color: #2563eb; flex-shrink: 0; transition: 0.3s;
    }
    .ly-card-icon.light { background: #f1f5f9; color: #475569; }
    
    .ly-card-text-wrapper { flex: 1; min-width: 0; }
    .ly-card-title { color: #0f172a; font-size: 1.15rem; font-weight: 700; margin: 0 0 6px 0; line-height: 1.3;}
    .ly-card-desc { color: #64748b; font-size: 0.9rem; margin: 0; line-height: 1.5; }
    .ly-card-arrow { color: #cbd5e1; font-weight: 800; font-size: 1.2rem; transition: 0.3s; padding-top: 10px;}

    /* --- EMPTY STATE --- */
    .ly-empty-state { text-align: center; padding: 60px 20px; background: white; border-radius: 20px; border: 1px dashed #cbd5e1; }
    .ly-empty-state h3 { color: #1e293b; font-size: 1.2rem; margin: 16px 0 8px; }
    .ly-empty-state p { color: #64748b; margin: 0; }

    /* --- MODAL DEKTOP (DEFAULT) --- */
    .ly-modal-overlay { position: fixed; inset: 0; background-color: rgba(15, 23, 42, 0.7); backdrop-filter: blur(8px); display: flex; justify-content: center; align-items: center; z-index: 2000; padding: 20px; }
    .ly-modal-content { display: flex; flex-direction: column; background-color: white; border-radius: 24px; width: 100%; max-width: 900px; height: 90%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); overflow: hidden;}
    .ly-modal-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;}
    .ly-modal-title { color: #0f172a; margin: 0; font-size: 1.25rem; font-weight: 800; }
    .ly-close-btn { background: #e2e8f0; width: 36px; height: 36px; border-radius: 50%; border: none; cursor: pointer; color: #475569; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .ly-close-btn:hover { background: #ef4444; color: white; transform: rotate(90deg);}
    .ly-iframe { width: 100%; flex-grow: 1; border: none; background: #f1f5f9; }
    .ly-modal-footer { text-align: center; font-size: 0.9rem; color: #64748b; padding: 16px; border-top: 1px solid #e2e8f0; background: white;}
    .ly-modal-footer a { color: #2563eb; font-weight: 700; text-decoration: none; }
    .ly-modal-footer a:hover { text-decoration: underline; }

    @keyframes popIn { 0% { transform: scale(0.95); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes slideUpModal { from { transform: translateY(100%); } to { transform: translateY(0); } }

    /* ========================================================= */
    /* RESPONSIVE KHUSUS MOBILE (PERBAIKAN TAMPILAN)             */
    /* ========================================================= */
    @media (max-width: 768px) {
        /* Penyesuaian Header agar tidak memakan terlalu banyak ruang */
        .ly-page-header { padding: 30px 16px 50px; }
        .ly-page-title { font-size: 1.8rem; }
        .ly-page-subtitle { font-size: 0.95rem; }
        .ly-icon-box { padding: 12px; }
        .ly-icon-box svg { width: 32px; height: 32px; }
        
        /* Search Bar dibuat flush dan lebih tipis */
        .ly-search-container { transform: translateY(25px); max-width: 100%; }
        .ly-search-input { padding: 14px 16px 14px 44px; font-size: 0.95rem; }
        .ly-search-icon { left: 16px; width: 18px; height: 18px; }

        /* Jarak konten utama */
        .ly-main-content { padding: 24px 16px 60px 16px; }
        .ly-section { margin-bottom: 40px; }
        .ly-section-title { font-size: 1.4rem; }
        
        /* Filter - Diubah menjadi Swipeable (Bisa digeser ke samping) 
           Mencegah tombol filter menumpuk menjadi banyak baris */
        .ly-filter-container { 
            flex-wrap: nowrap; 
            overflow-x: auto; 
            justify-content: flex-start;
            padding-bottom: 12px;
            /* Menyembunyikan scrollbar bawaan browser tapi tetap bisa di-swipe */
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none; 
            -ms-overflow-style: none;
        }
        .ly-filter-container::-webkit-scrollbar { display: none; }
        .ly-filter-btn { white-space: nowrap; padding: 6px 16px; font-size: 0.85rem; }

        /* Kartu Layanan dibuat lebih padat */
        .ly-card-grid { gap: 12px; flex-direction: column; }
        .ly-card { 
            padding: 16px; 
            gap: 12px; 
            max-width: 100%; 
            flex: unset; /* ✅ INI KUNCINYA: Mematikan paksaan tinggi 320px */
            height: auto; /* ✅ Menyesuaikan tinggi dengan isi teks saja */
        }
        .ly-card-icon { width: 48px; height: 48px; border-radius: 12px; }
        .ly-card-icon svg { width: 24px; height: 24px; }
        .ly-card-title { font-size: 1.05rem; }
        .ly-card-desc { font-size: 0.85rem; }
        .ly-card-arrow { display: none; } /* Menyembunyikan panah agar teks lebih leluasa */

        /* Modal - Diubah menjadi gaya "Bottom Sheet" ala aplikasi Native */
        .ly-modal-overlay { align-items: flex-end; padding: 0; }
        .ly-modal-content { 
            height: 90vh; /* Menyisakan sedikit area atas agar terasa seperti pop-up */
            border-radius: 24px 24px 0 0; /* Hanya lengkung di atas */
            animation: slideUpModal 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .ly-modal-header { padding: 16px 20px; }
        .ly-modal-title { font-size: 1.15rem; }
        .ly-modal-footer { padding: 12px 16px; font-size: 0.8rem; }
    }
`;

export default Layanan;