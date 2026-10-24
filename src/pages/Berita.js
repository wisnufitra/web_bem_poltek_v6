// src/pages/Berita.js
import React, { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { useNavigate } from "react-router-dom"; 
import { Newspaper, Search, Calendar, User, Eye, ChevronLeft, ChevronRight, AlertCircle, TrendingUp } from "lucide-react";

const Berita = () => {
    const [berita, setBerita] = useState([]);
    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    
    const navigate = useNavigate();
    const itemsPerPage = 6; 

    useEffect(() => {
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const beritaList = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(item => item.isPublished !== false); 
            setBerita(beritaList);
            // Tambahkan sedikit delay buatan agar skeleton loading terlihat elegan
            setTimeout(() => setLoading(false), 600);
        });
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
                <style>{CSS_STYLES}</style>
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
                        <input type="text" placeholder="Cari judul berita..." value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} className="br-search-input" />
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
                                        <img src={heroBerita.gambarList[0]} alt="Hero" className="br-hero-img" />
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
                                            <img src={item.gambarList[0]} alt="Thumbnail" className="br-card-img" />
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
                                <button onClick={() => handlePaginate(currentPage - 1)} disabled={currentPage === 1} className="br-page-btn"><ChevronLeft size={16} /></button>
                                <span>Hal. {currentPage} dari {totalPages}</span>
                                <button onClick={() => handlePaginate(currentPage + 1)} disabled={currentPage === totalPages} className="br-page-btn"><ChevronRight size={16} /></button>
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

            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .br-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; }
    .br-page-wrapper * { box-sizing: border-box; }
    
    .br-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }

    /* PREMIUM HEADER */
    .page-header-premium { padding: 45px 20px 60px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; text-align: center; margin-bottom: -30px; }
    .header-content-wrapper { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .header-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 20px; backdrop-filter: blur(10px); }
    .page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { font-size: 1.1rem; margin: 0; opacity: 0.9; line-height: 1.6; max-width: 600px;}

    /* MAIN CONTENT */
    .br-main-content { max-width: 1100px; margin: 0 auto; padding: 0 24px 60px 24px; position: relative; z-index: 5;}
    
    /* TOOLBAR (SEARCH & FILTER) */
    .br-toolbar { background: white; padding: 16px 20px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); display: flex; gap: 16px; align-items: center; margin-bottom: 40px; border: 1px solid #e2e8f0; flex-wrap: wrap;}
    .br-search-box { position: relative; flex: 1; min-width: 250px; }
    .br-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .br-search-input { width: 100%; padding: 12px 16px 12px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; outline: none; transition: 0.2s;}
    .br-search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}
    
    /* SWIPEABLE FILTER */
    .br-filter-container { display: flex; gap: 8px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px;}
    .br-filter-container::-webkit-scrollbar { display: none; }
    .br-filter-btn { padding: 8px 16px; border: 1px solid #e2e8f0; border-radius: 100px; background: #f8fafc; color: #475569; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; white-space: nowrap;}
    .br-filter-btn:hover { background: #e2e8f0; }
    .br-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; }

    /* UTILS */
    .br-meta-wrap { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .br-meta-wrap.muted .br-meta-text { color: #94a3b8; }
    .br-meta-text { font-size: 0.8rem; color: #f1f5f9; display: flex; align-items: center; gap: 4px; font-weight: 500;}
    .trending-text { color: #fca5a5; font-weight: 700; }
    .br-badge-kategori { background: #3b82f6; color: white; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .br-badge-pinned { position: absolute; top: 16px; left: 16px; background: #ef4444; color: white; padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 800; letter-spacing: 1px; box-shadow: 0 4px 6px rgba(0,0,0,0.2);}
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

    /* HERO SECTION */
    .br-hero-section { background: white; border-radius: 24px; overflow: hidden; display: flex; flex-direction: column; cursor: pointer; transition: 0.3s; margin-bottom: 32px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .br-hero-section:hover { transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border-color: #bfdbfe;}
    .br-hero-image-wrap { width: 100%; height: 350px; position: relative; background: #1e293b; }
    .br-hero-img { width: 100%; height: 100%; object-fit: cover; opacity: 0.85; transition: 0.3s;}
    .br-hero-section:hover .br-hero-img { opacity: 1; transform: scale(1.02); }
    .br-hero-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #475569; }
    
    .br-hero-content { padding: 32px; background: #0f172a; position: relative;}
    .br-hero-content::before { content: ''; position: absolute; top: -80px; left: 0; right: 0; height: 80px; background: linear-gradient(to top, #0f172a, transparent); pointer-events: none;}
    .br-hero-title { font-size: 2rem; font-weight: 800; color: white; margin: 16px 0 12px; line-height: 1.3;}
    .br-hero-desc { color: #cbd5e1; font-size: 1.05rem; line-height: 1.6; margin: 0 0 20px 0;}
    .br-read-more { color: #60a5fa; font-weight: 700; font-size: 0.95rem; }

    /* GRID SECTION */
    .br-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; }
    .br-card { background: white; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; cursor: pointer; transition: 0.3s; display: flex; flex-direction: column; }
    .br-card:hover { transform: translateY(-6px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.08); border-color: #bfdbfe; }
    .br-card-img-wrap { height: 200px; position: relative; overflow: hidden; background: #f1f5f9; }
    .br-card-img { width: 100%; height: 100%; object-fit: cover; transition: 0.3s; }
    .br-card:hover .br-card-img { transform: scale(1.05); }
    .br-card-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
    
    .br-card-category { position: absolute; top: 12px; left: 12px; background: rgba(255,255,255,0.9); backdrop-filter: blur(4px); color: #1d4ed8; padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;}
    .br-card-trending { position: absolute; top: 12px; right: 12px; background: #ef4444; color: white; padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; display: flex; align-items: center; gap: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);}
    
    .br-card-body { padding: 20px; display: flex; flex-direction: column; flex: 1; }
    .br-card-title { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 12px 0 8px; line-height: 1.3;}
    .br-card-desc { font-size: 0.9rem; color: #64748b; line-height: 1.6; margin: 0 0 20px; flex: 1; }
    
    .br-card-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 16px; margin-top: auto; }
    .br-read-more-sm { font-size: 0.85rem; font-weight: 700; color: #2563eb; }
    .br-author { font-size: 0.75rem; color: #94a3b8; display: flex; align-items: center; gap: 4px; font-weight: 600;}

    /* PAGINATION & EMPTY */
    .br-pagination { display: flex; justify-content: center; align-items: center; gap: 20px; margin-top: 40px; color: #64748b; font-weight: 600;}
    .br-page-btn { background: white; border: 1px solid #cbd5e1; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #0f172a; transition: 0.2s;}
    .br-page-btn:not(:disabled):hover { background: #f1f5f9; border-color: #94a3b8;}
    .br-page-btn:disabled { opacity: 0.4; cursor: not-allowed;}
    .br-empty-state { text-align: center; padding: 80px 20px; background: white; border-radius: 24px; border: 1px dashed #cbd5e1;}
    .br-empty-state h3 { font-size: 1.3rem; color: #1e293b; margin: 16px 0 8px;}
    .br-empty-state p { color: #64748b; margin: 0;}

    /* SKELETON CSS */
    .br-skeleton-hero { height: 400px; background: #e2e8f0; border-radius: 24px; margin-bottom: 32px; animation: pulseSkel 1.5s infinite ease-in-out; margin-top: 40px;}
    .br-skeleton-card { height: 350px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; gap: 12px;}
    .br-skeleton-card .img { height: 160px; background: #e2e8f0; border-radius: 12px; animation: pulseSkel 1.5s infinite ease-in-out; margin-top: -20px; margin-left: -20px; margin-right: -20px; border-bottom-left-radius: 0; border-bottom-right-radius: 0;}
    .br-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulseSkel 1.5s infinite ease-in-out;}
    .br-skeleton-card .title { height: 28px; width: 80%; margin-top: 12px;}
    .br-skeleton-card .desc.short { width: 60%; }
    @keyframes pulseSkel { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (max-width: 768px) {
        .page-header-premium { padding: 30px 16px 50px; }
        .page-title { font-size: 2rem; }
        .br-toolbar { flex-direction: column; align-items: stretch; gap: 12px; padding: 12px; transform: translateY(-20px); margin-top: -20px; margin-bottom: 20px;}
        .br-search-box { width: 100%; }
        
        .br-hero-image-wrap { height: 250px; }
        .br-hero-title { font-size: 1.5rem; }
        .br-hero-content { padding: 24px; }
        
        .br-card-img-wrap { height: 180px; }
        .br-card-title { font-size: 1.15rem; }
    }
`;

export default Berita;