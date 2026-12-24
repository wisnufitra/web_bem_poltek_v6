// src/pages/Berita.js
import React, { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useNavigate } from "react-router-dom"; 
import { Newspaper, Search, Calendar, User, Eye, ChevronLeft, ChevronRight, AlertCircle, TrendingUp } from "lucide-react";
import { reportSnapshotError } from '../utils/snapshotError';
import { keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Berita.styles';
import { cardImage } from '../utils/beritaImages';

const Berita = () => {
    const { t, formatDate } = useI18n();
    // Kategori bawaan diterjemahkan; nilai yang disimpan di Firestore (dipakai untuk menyaring) tidak berubah
    const labelKategori = (k) => { const key = `news.cat.${k}`; const v = t(key); return v === key ? k : v; };
    const [berita, setBerita] = useState([]);
    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    const navigate = useNavigate();
    const itemsPerPage = 6; 

    useEffect(() => {
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"), limit(60)); // batas baca per kunjungan (kuota Spark)
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const beritaList = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(item => item.isPublished !== false); 
            setBerita(beritaList);
            setLoadError(false);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/Berita'); setLoadError(true); setLoading(false); });
        return () => unsubscribe();
    }, []);

    const { heroBerita, listBerita } = useMemo(() => {
        const filtered = berita
            .filter(item => kategoriFilter === "Semua" || item.kategori === kategoriFilter)
            .filter(item => (item.judul || '').toLowerCase().includes(searchTerm.toLowerCase()));
            
        let hero = null;
        let others = filtered;

        if (currentPage === 1 && searchTerm === "") {
            const pinnedIndex = filtered.findIndex(item => item.isPinned === true);
            if (pinnedIndex !== -1) {
                hero = filtered[pinnedIndex];
                others = filtered.filter((_, idx) => idx !== pinnedIndex);
            } else if (filtered.length > 0) {
                hero = filtered[0];
                others = filtered.slice(1);
            }
        }
        return { heroBerita: hero, listBerita: others };
    }, [berita, kategoriFilter, searchTerm, currentPage]);

    const formatTimestamp = (timestamp) => {
        if (!timestamp || typeof timestamp.seconds !== 'number') return t('news.dateUnavailable');
        return formatDate(timestamp, { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = listBerita.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(listBerita.length / itemsPerPage);

    const handlePaginate = (pageNumber) => {
        if (pageNumber < 1 || pageNumber > totalPages) return;
        setCurrentPage(pageNumber);
        const main = document.querySelector('.br-main-content');
        window.scrollTo({ top: main ? main.getBoundingClientRect().top + window.scrollY - 100 : 0, behavior: 'smooth' });
    };

    const categories = ["Semua", "Umum", "Kegiatan", "Informasi", "Pengumuman"];

    const stripHtmlTags = (str) => {
        if (!str) return '';
        return str.replace(/<\/?[^>]+(>|$)/g, ""); 
    };

    // SKELETON LOADER
    if (loading) {
        return (
            <div className="br-page-wrapper">
                <header className="page-header-premium"><div className="header-content-wrapper" style={{height: 150}}></div></header>
                <main className="br-main-content">
                    <div className="br-skeleton-hero"></div>
                    <div className="br-grid">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="br-skeleton-card">
                                <div className="img"></div>
                                <div className="text title"></div>
                                <div className="text desc"></div>
                                <div className="text desc short"></div>
                            </div>
                        ))}
                    </div>
                </main>
                <InlineCss css={CSS_STYLES} />
            </div>
        );
    }

    return (
        <div className="br-page-wrapper">
            <header className="page-header-premium">
                <div className="header-content-wrapper">
                    <div className="header-icon-box"><Newspaper size={40} /></div>
                    <h1 className="page-title">{t('news.title')}</h1>
                    <p className="page-subtitle">{t('news.subtitle')}</p>
                </div>
            </header>

            <main className="br-main-content">
                <div className="br-toolbar">
                    <div className="br-search-box">
                        <Search className="br-search-icon" size={18} />
                        <input maxLength={300} type="text" aria-label={t('news.searchLabel')} placeholder={t('news.searchPlaceholder')} value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} className="br-search-input" />
                    </div>
                    <div className="br-filter-container">
                        {categories.map((cat) => (
                            <button key={cat} aria-pressed={kategoriFilter === cat} onClick={() => {setKategoriFilter(cat); setCurrentPage(1);}} className={`br-filter-btn ${kategoriFilter === cat ? 'active' : ''}`}>
                                {labelKategori(cat)}
                            </button>
                        ))}
                    </div>
                </div>

                {(heroBerita || listBerita.length > 0) ? (
                    <div className="br-fade-in">
                        {heroBerita && (
                            <section className="br-hero-section" role="link" tabIndex={0} onClick={() => navigate(`/berita/${heroBerita.slug || heroBerita.id}`)} onKeyDown={keyActivate(() => navigate(`/berita/${heroBerita.slug || heroBerita.id}`))}>
                                <div className="br-hero-image-wrap">
                                    {heroBerita.gambarList && heroBerita.gambarList[0] ? (
                                        <img loading="lazy" decoding="async" src={cardImage(heroBerita.gambarList[0], 1280)} alt={heroBerita.judul || t('news.mainImageAlt')} className="br-hero-img" />
                                    ) : (
                                        <div className="br-hero-placeholder"><Newspaper size={64}/></div>
                                    )}
                                    {heroBerita.isPinned && <div className="br-badge-pinned">{t('news.headline')}</div>}
                                </div>
                                <div className="br-hero-content">
                                    <div className="br-meta-wrap">
                                        <span className="br-badge-kategori">{labelKategori(heroBerita.kategori || 'Umum')}</span>
                                        <span className="br-meta-text"><Calendar size={14}/> {formatTimestamp(heroBerita.dibuatPada)}</span>
                                        {/* Jika view tinggi, tambahkan efek api */}
                                        {heroBerita.views > 0 && (
                                            <span className={`br-meta-text ${heroBerita.views > 50 ? 'trending-text' : ''}`}>
                                                {heroBerita.views > 50 ? <TrendingUp size={14}/> : <Eye size={14}/>} 
                                                {t('news.views', { n: heroBerita.views })}
                                            </span>
                                        )}
                                    </div>
                                    <h2 className="br-hero-title">{heroBerita.judul}</h2>
                                    <p className="br-hero-desc line-clamp-2">{stripHtmlTags(heroBerita.deskripsi)}</p>
                                    <span className="br-read-more">{t('news.readMore')} &rarr;</span>
                                </div>
                            </section>
                        )}

                        <div className="br-grid">
                            {currentItems.map((item) => (
                                <div key={item.id} className="br-card" role="link" tabIndex={0} onClick={() => navigate(`/berita/${item.slug || item.id}`)} onKeyDown={keyActivate(() => navigate(`/berita/${item.slug || item.id}`))}>
                                    <div className="br-card-img-wrap">
                                        {item.gambarList && item.gambarList[0] ? (
                                            <img loading="lazy" decoding="async" src={cardImage(item.gambarList[0])} alt={item.judul || t('news.imageAlt')} className="br-card-img" />
                                        ) : (
                                            <div className="br-card-placeholder"><Newspaper size={32}/></div>
                                        )}
                                        <div className="br-card-category">{labelKategori(item.kategori || 'Umum')}</div>
                                        {item.views > 50 && <div className="br-card-trending"><TrendingUp size={12}/> {t('home.popular')}</div>}
                                    </div>
                                    <div className="br-card-body">
                                        <div className="br-meta-wrap muted">
                                            <span className="br-meta-text"><Calendar size={12}/> {formatTimestamp(item.dibuatPada)}</span>
                                            {item.views > 0 && <span className="br-meta-text"><Eye size={12}/> {item.views}</span>}
                                        </div>
                                        <h3 className="br-card-title line-clamp-2">{item.judul}</h3>
                                        <p className="br-card-desc line-clamp-3">{stripHtmlTags(item.deskripsi)}</p>
                                        <div className="br-card-footer">
                                            <span className="br-read-more-sm">{t('news.continueReading')}</span>
                                            <span className="br-author"><User size={12}/> {item.dibuatOleh || 'BEM'}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="br-pagination">
                                <button aria-label={t('news.prev')} onClick={() => handlePaginate(currentPage - 1)} disabled={currentPage === 1} className="br-page-btn"><ChevronLeft size={16} /></button>
                                <span>{t('news.page', { page: currentPage, total: totalPages })}</span>
                                <button aria-label={t('news.next')} onClick={() => handlePaginate(currentPage + 1)} disabled={currentPage === totalPages} className="br-page-btn"><ChevronRight size={16} /></button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="br-empty-state">
                        <AlertCircle size={48} color="#cbd5e1" />
                        {loadError ? (
                            <>
                                <h3>{t('news.errorTitle')}</h3>
                                <p>{t('news.errorDesc')}</p>
                            </>
                        ) : berita.length === 0 ? (
                            <>
                                <h3>{t('news.emptyTitle')}</h3>
                                <p>{t('news.emptyDesc')}</p>
                            </>
                        ) : (
                            <>
                                <h3>{t('news.noResultTitle')}</h3>
                                <p>{t('news.noResultDesc')}</p>
                            </>
                        )}
                    </div>
                )}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Berita;