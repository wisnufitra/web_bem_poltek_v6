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
    FolderCheck, ExternalLink
} from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { useModalBehavior, keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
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
    const { t } = useI18n();
    // "Semua" dan "Lainnya" adalah kategori bawaan aplikasi (bukan data Firestore); kategori lain tampil apa adanya
    const labelKategori = (c) => (c === 'Semua' ? t('services.all') : c === 'Lainnya' ? t('services.other') : c);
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
            return (item.judul || '').toLowerCase().includes(keyword) || (item.deskripsi || '').toLowerCase().includes(keyword);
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

    // Esc menutup jendela formulir; halaman di belakangnya tidak ikut tergulir
    useModalBehavior(showModal && !!selectedLayanan, closeModal);

    // Kategori yang benar-benar tampil (mengikuti pencarian dan tombol kategori). Bila kosong, tampilkan keadaan kosong:
    // dulu memilih kategori yang tidak punya hasil pencarian membuat bagian ini kosong tanpa penjelasan.
    const visibleCategories = Object.keys(groupedLayanan).filter(
        (category) => activeCategory === "Semua" || activeCategory === category || searchTerm
    );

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
                    <h1 className="ly-page-title">{t('services.title')}</h1>
                    <p className="ly-page-subtitle">{t('services.subtitle')}</p>
                    
                    <div className="ly-search-container">
                        <Search className="ly-search-icon" size={20} />
                        <input maxLength={300} 
                            type="text" 
                            className="ly-search-input" 
                            aria-label={t('services.searchLabel')}
                            placeholder={t('services.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button type="button" aria-label={t('services.clearSearch')} className="ly-search-clear" onClick={() => setSearchTerm('')}>
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="ly-main-content">
                {showFeaturedServices && searchTerm === '' && (
                    <section className="ly-section">
                        <div className="ly-section-title-wrap"><h2 className="ly-section-title">{t('services.featuredTitle')}</h2></div>
                        <div className="ly-card-grid">
                            <Link to="/pinjam-sc" className="ly-card premium-card">
                                <div className="ly-card-icon"><CalendarPlus size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">{t('services.scLoanTitle')}</h3>
                                    <p className="ly-card-desc">{t('services.scLoanDesc')}</p>
                                </div>
                            </Link>
                            <Link to="/pinjam-sc/kelola" className="ly-card premium-card">
                                <div className="ly-card-icon"><Ticket size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">{t('services.scManageTitle')}</h3>
                                    <p className="ly-card-desc">{t('services.scManageDesc')}</p>
                                </div>
                            </Link>
                            <Link to="/layanan/berkaskm" className="ly-card premium-card">
                                <div className="ly-card-icon"><FolderCheck size={32}/></div>
                                <div>
                                    <h3 className="ly-card-title">{t('services.fileTitle')}</h3>
                                    <p className="ly-card-desc">{t('services.fileDesc')}</p>
                                </div>
                            </Link>
                        </div>
                    </section>
                )}

                <section className="ly-section">
                    <div className="ly-section-title-wrap">
                        <h2 className="ly-section-title">{searchTerm ? t('services.searchResults') : t('services.allServices')}</h2>
                    </div>
                    
                    {!searchTerm && (
                        <div className="ly-filter-container">
                            {categories.map((cat) => (
                                <button key={cat} aria-pressed={activeCategory === cat} onClick={() => setActiveCategory(cat)} className={`ly-filter-btn ${activeCategory === cat ? 'active' : ''}`}>
                                    {labelKategori(cat)}
                                </button>
                            ))}
                        </div>
                    )}

                    {loading ? <LoadingSpinner /> : visibleCategories.length > 0 ? (
                        visibleCategories.map((category) =>
                            (
                                <div key={category} className="ly-category-group">
                                    <h3 className="ly-category-title">{labelKategori(category)}</h3>
                                    <div className="ly-card-grid">
                                        {groupedLayanan[category].map((item) => (
                                            <div key={item.id} className="ly-card" role="button" aria-haspopup="dialog" tabIndex={0} onClick={() => handleCardClick(item)} onKeyDown={keyActivate(() => handleCardClick(item))}>
                                                <div className="ly-card-icon light"><IconComponent name={item.iconName} size={28}/></div>
                                                <div className="ly-card-text-wrapper">
                                                    <h3 className="ly-card-title">{item.judul}</h3>
                                                    {item.deskripsi && <p className="ly-card-desc">{item.deskripsi}</p>}
                                                    <span className="ly-card-hint"><ExternalLink size={13} aria-hidden="true"/> {t('services.openForm')}</span>
                                                </div>
                                                <div className="ly-card-arrow">&rarr;</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        )
                    ) : (
                        !loading && (
                            <div className="ly-empty-state">
                                <Search size={48} color="#cbd5e1" />
                                <h3>{searchTerm ? t('services.noResultTitle', { q: searchTerm }) : t('services.noneTitle')}</h3>
                                <p>{searchTerm ? t('services.noResultDesc') : t('services.noneDesc')}</p>
                            </div>
                        )
                    )}
                </section>
            </main>

            {showModal && selectedLayanan && (
                <div className="ly-modal-overlay" onClick={closeModal}>
                    <div className="ly-modal-content" role="dialog" aria-modal="true" aria-label={selectedLayanan.judul} onClick={e => e.stopPropagation()}>
                        <div className="ly-modal-header">
                            <h2 className="ly-modal-title">{selectedLayanan.judul}</h2>
                            <button aria-label={t('common.close')} onClick={closeModal} className="ly-close-btn"><X size={24}/></button>
                        </div>
                        <iframe src={safeHref(selectedLayanan.link, 'about:blank')} title={selectedLayanan.judul} className="ly-iframe" allowFullScreen></iframe>
                        <div className="ly-modal-footer">
                            <p>{t('services.modalHelpPre')} <a href={safeHref(createDirectLink(selectedLayanan.link))} target="_blank" rel="noopener noreferrer">{t('services.modalHelpLink')}</a>{t('services.modalHelpPost')}</p>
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