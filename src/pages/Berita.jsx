// src/pages/Berita.js
import React, { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useNavigate } from "react-router-dom"; 
import { Newspaper, Search, Calendar, User, Eye, ChevronLeft, ChevronRight, AlertCircle, TrendingUp } from "lucide-react";
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Berita.styles';

const Berita = () => {
    const [berita, setBerita] = useState([]);
    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    
    const navigate = useNavigate();
    const itemsPerPage = 6; 

    useEffect(() => {
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"), limit(60)); // batas baca per kunjungan (kuota Spark)
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const beritaList = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(item => item.isPublished !== false); 
            setBerita(beritaList);
            // Tambahkan sedikit delay buatan agar skeleton loading terlihat elegan
            setTimeout(() => setLoading(false), 600);
        }, (error) => { reportSnapshotError(error, 'pages/Berita'); setLoading(false); });
        return () => unsubscribe();
    }, []);

    const { heroBerita, listBerita } = useMemo(() => {
        const filtered = berita
            .filter(item => kategoriFilter === "Semua" || item.kategori === kategoriFilter)
            .filter(item => item.judul.toLowerCase().includes(searchTerm.toLowerCase()));
            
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
        if (!timestamp) return 'Tanggal tidak tersedia';
        return new Date(timestamp.seconds * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = listBerita.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(listBerita.length / itemsPerPage);

    const handlePaginate = (pageNumber) => {
        if (pageNumber < 1 || pageNumber > totalPages) return;
        setCurrentPage(pageNumber);
        window.scrollTo({ top: document.querySelector('.br-main-content').offsetTop - 100, behavior: 'smooth' });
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
                    <h1 className="page-title">Portal Berita BEM</h1>
                    <p className="page-subtitle">Kumpulan arsip kegiatan, press release, dan informasi terbaru kemahasiswaan Politeknik Teknologi Nuklir Indonesia.</p>
                </div>
            </header>

            <main className="br-main-content">
                <div className="br-toolbar">
                    <div className="br-search-box">
                        <Search className="br-search-icon" size={18} />
                        <input maxLength={300} type="text" placeholder="Cari judul berita..." value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} className="br-search-input" />
                    </div>
                    <div className="br-filter-container">
                        {categories.map((cat) => (
                            <button key={cat} onClick={() => {setKategoriFilter(cat); setCurrentPage(1);}} className={`br-filter-btn ${kategoriFilter === cat ? 'active' : ''}`}>
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {(heroBerita || listBerita.length > 0) ? (
                    <div className="br-fade-in">
                        {heroBerita && (
                            <section className="br-hero-section" onClick={() => navigate(`/berita/${heroBerita.slug || heroBerita.id}`)}>
                                <div className="br-hero-image-wrap">
                                    {heroBerita.gambarList && heroBerita.gambarList[0] ? (
                                        <img loading="lazy" decoding="async" src={heroBerita.gambarList[0]} alt="Hero" className="br-hero-img" />
                                    ) : (
                                        <div className="br-hero-placeholder"><Newspaper size={64}/></div>
                                    )}
                                    {heroBerita.isPinned && <div className="br-badge-pinned">HEADLINE</div>}
                                </div>
                                <div className="br-hero-content">
                                    <div className="br-meta-wrap">
                                        <span className="br-badge-kategori">{heroBerita.kategori}</span>
                                        <span className="br-meta-text"><Calendar size={14}/> {formatTimestamp(heroBerita.dibuatPada)}</span>
                                        {/* Jika view tinggi, tambahkan efek api */}
                                        <span className={`br-meta-text ${heroBerita.views > 50 ? 'trending-text' : ''}`}>
                                            {heroBerita.views > 50 ? <TrendingUp size={14}/> : <Eye size={14}/>} 
                                            {heroBerita.views || 0} Dilihat
                                        </span>
                                    </div>
                                    <h2 className="br-hero-title">{heroBerita.judul}</h2>
                                    <p className="br-hero-desc line-clamp-2">{stripHtmlTags(heroBerita.deskripsi)}</p>
                                    <span className="br-read-more">Baca Selengkapnya &rarr;</span>
                                </div>
                            </section>
                        )}

                        <div className="br-grid">
                            {currentItems.map((item) => (
                                <div key={item.id} className="br-card" onClick={() => navigate(`/berita/${item.slug || item.id}`)}>
                                    <div className="br-card-img-wrap">
                                        {item.gambarList && item.gambarList[0] ? (
                                            <img loading="lazy" decoding="async" src={item.gambarList[0]} alt="Thumbnail" className="br-card-img" />
                                        ) : (
                                            <div className="br-card-placeholder"><Newspaper size={32}/></div>
                                        )}
                                        <div className="br-card-category">{item.kategori}</div>
                                        {item.views > 50 && <div className="br-card-trending"><TrendingUp size={12}/> Hot</div>}
                                    </div>
                                    <div className="br-card-body">
                                        <div className="br-meta-wrap muted">
                                            <span className="br-meta-text"><Calendar size={12}/> {formatTimestamp(item.dibuatPada)}</span>
                                            <span className="br-meta-text"><Eye size={12}/> {item.views || 0}</span>
                                        </div>
                                        <h3 className="br-card-title line-clamp-2">{item.judul}</h3>
                                        <p className="br-card-desc line-clamp-3">{stripHtmlTags(item.deskripsi)}</p>
                                        <div className="br-card-footer">
                                            <span className="br-read-more-sm">Lanjut Baca</span>
                                            <span className="br-author"><User size={12}/> {item.dibuatOleh || 'BEM'}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="br-pagination">
                                <button aria-label="Sebelumnya" onClick={() => handlePaginate(currentPage - 1)} disabled={currentPage === 1} className="br-page-btn"><ChevronLeft size={16} /></button>
                                <span>Hal. {currentPage} dari {totalPages}</span>
                                <button aria-label="Berikutnya" onClick={() => handlePaginate(currentPage + 1)} disabled={currentPage === totalPages} className="br-page-btn"><ChevronRight size={16} /></button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="br-empty-state">
                        <AlertCircle size={48} color="#cbd5e1" />
                        <h3>Tidak ada berita ditemukan</h3>
                        <p>Cobalah menggunakan kata kunci atau filter lain.</p>
                    </div>
                )}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Berita;