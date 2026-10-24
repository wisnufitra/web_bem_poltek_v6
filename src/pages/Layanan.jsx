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
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Layanan.styles';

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
        }, (error) => { reportSnapshotError(error, 'pages/Layanan'); setLoading(false); });

        const settingsDocRef = doc(db, 'settings', 'general');
        const unsubSettings = onSnapshot(settingsDocRef, (docSnap) => {
            if (docSnap.exists() && docSnap.data().isPublishedFeaturedServices !== undefined) {
                setShowFeaturedServices(docSnap.data().isPublishedFeaturedServices);
            }
        }, (error) => { reportSnapshotError(error, 'pages/Layanan'); });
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
                        <input maxLength={300} 
                            type="text" 
                            className="ly-search-input" 
                            placeholder="Cari layanan, surat, atau fasilitas..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button aria-label="Tutup" className="ly-search-clear" onClick={() => setSearchTerm('')}>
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
                            <button aria-label="Tutup" onClick={closeModal} className="ly-close-btn"><X size={24}/></button>
                        </div>
                        <iframe src={selectedLayanan.link} title={selectedLayanan.judul} className="ly-iframe" allowFullScreen></iframe>
                        <div className="ly-modal-footer">
                            <p>Jika formulir tidak muncul dengan baik, <a href={safeHref(createDirectLink(selectedLayanan.link))} target="_blank" rel="noopener noreferrer">buka di tab baru</a>.</p>
                        </div>
                    </div>
                </div>
            )}

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- CSS SCOPED UNTUK HALAMAN LAYANAN PUBLIK ---

export default Layanan;