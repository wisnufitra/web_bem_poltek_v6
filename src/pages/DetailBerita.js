// src/pages/DetailBerita.js
import React, { useEffect, useState } from "react";
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { useParams, useNavigate, Link } from "react-router-dom";
import { doc, getDoc, updateDoc, increment, collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { Calendar, User, Eye, Share2, Tag, ChevronRight, Home, ArrowLeft, X } from "lucide-react";

const DetailBerita = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [berita, setBerita] = useState(null);
    const [beritaTerkait, setBeritaTerkait] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lightboxImg, setLightboxImg] = useState(null);

    useEffect(() => {
        window.scrollTo(0, 0); 
        
        const fetchBerita = async () => {
            setLoading(true);
            try {
                let docData = null;
                let actualDocId = null;

                // 1. Coba cari berita berdasarkan 'slug' terlebih dahulu
                const qSlug = query(collection(db, "berita"), where("slug", "==", id), limit(1));
                const snapSlug = await getDocs(qSlug);

                if (!snapSlug.empty) {
                    actualDocId = snapSlug.docs[0].id;
                    docData = snapSlug.docs[0].data();
                } else {
                    // 2. FALLBACK (Berita Lama): Jika tidak ketemu slug-nya, mungkin itu ID acak lama
                    const docRef = doc(db, "berita", id);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        actualDocId = docSnap.id;
                        docData = docSnap.data();
                    }
                }

                // 3. Eksekusi jika data berhasil ditemukan
                // PERBAIKAN (audit menyeluruh 2026-07-30): firestore.rules mengizinkan baca publik
                // untuk semua dokumen "berita" apa pun status publikasinya, jadi draf yang belum
                // ditayangkan (isPublished === false) harus diperlakukan sama seperti "tidak ditemukan"
                // di jalur akses publik ini -- jangan dirender & jangan tambah counter views.
                if (docData && docData.isPublished === false) {
                    docData = null;
                    actualDocId = null;
                }

                if (docData) {
                    setBerita({ id: actualDocId, ...docData });

                    // Update views berdasarkan ID dokumen asli (bukan slug)
                    await updateDoc(doc(db, "berita", actualDocId), { views: increment(1) });

                    // Fetch Berita Terkait (Recent Posts)
                    const qTerkait = query(
                        collection(db, "berita"), 
                        where("isPublished", "==", true),
                        orderBy("dibuatPada", "desc"),
                        limit(4)
                    );
                    const snapTerkait = await getDocs(qTerkait);
                    const listTerkait = snapTerkait.docs
                        .map(d => ({ id: d.id, ...d.data() }))
                        .filter(b => b.id !== actualDocId) // Jangan tampilkan berita yang sedang dibaca
                        .slice(0, 3); 
                    
                    setBeritaTerkait(listTerkait);
                } else {
                    setBerita(null); // Tampilkan 404
                }
            } catch (error) {
                console.error("Gagal mengambil berita:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchBerita();
    }, [id]);

    const formatTimestamp = (timestamp) => {
        if (!timestamp) return 'Tanggal tidak tersedia';
        return new Date(timestamp.seconds * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    const handleShare = async () => {
        const shareData = {
            title: berita.judul,
            text: `Baca rilis berita BEM: ${berita.judul}`,
            url: window.location.href
        };
        if (navigator.share) {
            try { await navigator.share(shareData); } catch (e) {}
        } else {
            navigator.clipboard.writeText(window.location.href);
            alert("Tautan artikel berhasil disalin ke clipboard!");
        }
    };

    if (loading) {
        return (
            <div className="pn-loading-wrapper">
                <div className="pn-skeleton-container">
                    <div className="pn-skel breadcrumb"></div>
                    <div className="pn-skel title"></div>
                    <div className="pn-skel meta"></div>
                    <div className="pn-skel image"></div>
                    <div className="pn-skel text"></div><div className="pn-skel text"></div><div className="pn-skel text short"></div>
                </div>
                <style>{`
                    .pn-loading-wrapper { min-height: 100vh; background: #fff; padding-top: 40px; }
                    .pn-skeleton-container { max-width: 900px; margin: 0 auto; padding: 20px; }
                    .pn-skel { background: #e2e8f0; border-radius: 4px; margin-bottom: 16px; animation: pulseSkel 1.5s infinite ease-in-out; }
                    .pn-skel.breadcrumb { width: 30%; height: 16px; margin-bottom: 30px;}
                    .pn-skel.title { height: 40px; width: 100%; margin-bottom: 16px;}
                    .pn-skel.meta { height: 16px; width: 40%; margin-bottom: 30px;}
                    .pn-skel.image { height: 400px; width: 100%; margin-bottom: 30px;}
                    .pn-skel.text { height: 16px; width: 100%; margin-bottom: 12px;}
                    .pn-skel.text.short { width: 80%; }
                    @keyframes pulseSkel { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
                `}</style>
            </div>
        );
    }

    if (!berita) {
        return (
            <div className="pn-empty-state">
                <h2>404 - Berita Tidak Ditemukan</h2>
                <p>Maaf, halaman berita yang Anda tuju tidak tersedia atau telah dihapus.</p>
                <button onClick={() => navigate('/berita')} className="pn-back-btn"><ArrowLeft size={16} /> Kembali ke Indeks Berita</button>
            </div>
        );
    }

    return (
        <div className="pn-page-wrapper">
            <main className="pn-main-container">
                
                {/* BREADCRUMB */}
                <nav className="pn-breadcrumb">
                    <Link to="/" className="pn-bc-link"><Home size={14}/> Beranda</Link>
                    <ChevronRight size={14} className="pn-bc-icon"/>
                    <Link to="/berita" className="pn-bc-link">Berita</Link>
                    <ChevronRight size={14} className="pn-bc-icon"/>
                    <span className="pn-bc-active">{berita.kategori}</span>
                </nav>

                <article className="pn-article">
                    {/* HEADER BERITA */}
                    <header className="pn-article-header">
                        <h1 className="pn-title">{berita.judul}</h1>
                        <div className="pn-meta-row">
                            <span className="pn-meta-item"><Calendar size={14}/> {formatTimestamp(berita.dibuatPada)}</span>
                            <span className="pn-meta-item"><User size={14}/> Oleh: {berita.dibuatOleh || 'BEM Poltek Nuklir'}</span>
                            <span className="pn-meta-item"><Eye size={14}/> {(berita.views || 0) + 1} Kali Dilihat</span>
                        </div>
                    </header>

                    {/* ✅ GAMBAR UTAMA / SAMPUL (HANYA FOTO PERTAMA) */}
                    {berita.gambarList && berita.gambarList.length > 0 && (
                        <figure className="pn-featured-media">
                            <div 
                                style={{ 
                                    width: '100%', 
                                    height: '450px', 
                                    backgroundImage: `url(${berita.gambarList[0]})`, 
                                    backgroundSize: 'cover',
                                    backgroundPosition: `center ${berita.coverPosition || 50}%`,
                                    borderRadius: '8px'
                                }}
                            />
                        </figure>
                    )}

                    {/* KONTEN ARTIKEL */}
                    <div className="pn-article-content">
                        {berita.deskripsi.split('\n').map((paragraph, idx) => {
                            if (paragraph.trim() === '') return <br key={idx} />;
                            return <p key={idx} dangerouslySetInnerHTML={{ __html: sanitizeHtml(paragraph) }}></p>;
                        })}
                    </div>

                    {/* ✅ GALERI FOTO LAINNYA DI SINI (FOTO KEDUA DST) */}
                    {berita.gambarList && berita.gambarList.length > 1 && (
                        <div className="pn-article-gallery">
                            <h4>📸 Galeri Dokumentasi</h4>
                            <div className="pn-gallery-grid">
                                {/* slice(1) agar foto pertama (sampul) tidak ikut dirender lagi */}
                                {berita.gambarList.slice(1).map((img, idx) => (
                                    <div key={idx} className="pn-gallery-item" onClick={() => setLightboxImg(img)}>
                                        <img src={img} alt={`Dokumentasi ${idx + 1}`} loading="lazy" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TANGGAL PELAKSANAAN */}
                    {berita.tanggalKegiatan && (
                        <div className="pn-execution-date">
                            <strong>Tanggal Pelaksanaan Kegiatan:</strong> {new Date(berita.tanggalKegiatan).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                    )}

                    {/* FOOTER ARTIKEL (Tags Dinamis & Share) */}
                    <footer className="pn-article-footer">
                        <div className="pn-tags">
                            <Tag size={16} className="pn-tag-icon"/>
                            <span className="pn-tag">{berita.kategori}</span>
                            
                            {/* Render Tags Dinamis jika admin mengisinya */}
                            {berita.tags && berita.tags.split(',').map((tag, idx) => {
                                const trimmedTag = tag.trim();
                                if (!trimmedTag) return null;
                                return <span key={idx} className="pn-tag">{trimmedTag}</span>;
                            })}
                        </div>

                        <div className="pn-share-section">
                            <span>Bagikan Artikel:</span>
                            <button onClick={handleShare} className="pn-share-btn">
                                <Share2 size={16}/> Bagikan
                            </button>
                        </div>
                    </footer>
                </article>

                {/* BERITA TERKAIT */}
                {beritaTerkait.length > 0 && (
                    <section className="pn-related-section">
                        <div className="pn-related-header">
                            <h3>Berita Terkini</h3>
                            <div className="pn-related-divider"></div>
                        </div>
                        <div className="pn-related-grid">
                            {beritaTerkait.map(item => (
                                <Link to={`/berita/${item.id}`} key={item.id} className="pn-related-card">
                                    <div className="pn-rc-img">
                                        {item.gambarList && item.gambarList[0] ? (
                                            <img src={item.gambarList[0]} alt="Thumbnail" />
                                        ) : <div className="pn-rc-placeholder">BEM</div>}
                                    </div>
                                    <div className="pn-rc-content">
                                        <h4>{item.judul}</h4>
                                        <span className="pn-rc-date">{formatTimestamp(item.dibuatPada)}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
                {lightboxImg && (
                    <div className="pn-lightbox-overlay" onClick={() => setLightboxImg(null)}>
                        <button className="pn-lightbox-close" onClick={() => setLightboxImg(null)}>
                            <X size={32} />
                        </button>
                        <img src={lightboxImg} alt="Zoom" className="pn-lightbox-img" onClick={(e) => e.stopPropagation()} />
                    </div>
                )}
            </main>

            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .pn-page-wrapper { 
        font-family: 'Inter', sans-serif; 
        background-color: #ffffff; 
        min-height: 100vh; 
        color: #333333;
        padding-bottom: 60px;
    }
    .pn-page-wrapper * { box-sizing: border-box; }

    /* KONTENER UTAMA */
    .pn-main-container {
        max-width: 900px;
        margin: 0 auto;
        padding: 40px 24px;
    }

    /* BREADCRUMB */
    .pn-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        font-size: 0.85rem;
        color: #666666;
        margin-bottom: 30px;
        border-bottom: 1px solid #eeeeee;
        padding-bottom: 12px;
    }
    .pn-bc-link {
        color: #0d47a1; 
        text-decoration: none;
        display: flex;
        align-items: center;
        gap: 4px;
        transition: color 0.2s;
    }
    .pn-bc-link:hover { color: #1e3a8a; text-decoration: underline; }
    .pn-bc-icon { margin: 0 8px; color: #aaaaaa; }
    .pn-bc-active { color: #888888; }

    /* HEADER ARTIKEL (Font Diperkecil) */
    .pn-article-header { margin-bottom: 24px; }
    .pn-title {
        font-size: 1.8rem; /* SEBELUMNYA 2.2rem */
        font-weight: 700;
        color: #1a1a1a;
        line-height: 1.35;
        margin: 0 0 16px 0;
    }
    .pn-meta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 20px;
        font-size: 0.85rem;
        color: #666666;
    }
    .pn-meta-item {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    /* GAMBAR UTAMA */
    .pn-featured-media {
        margin: 0 0 32px 0;
        width: 100%;
        border-radius: 8px;
        overflow: hidden;
        background: #f8f9fa;
        border: 1px solid #eeeeee;
    }
    .pn-media-caption {
        text-align: center;
        padding: 10px;
        font-size: 0.85rem;
        color: #777777;
        font-style: italic;
        background: #f8f9fa;
        border-top: 1px solid #eeeeee;
    }

    /* KONTEN ARTIKEL (Font Diperkecil) */
    .pn-article-content {
        font-size: 1rem; /* SEBELUMNYA 1.05rem */
        line-height: 1.7;
        color: #333333;
        text-align: justify; 
    }
    .pn-article-content p {
        margin-top: 0;
        margin-bottom: 20px;
    }
    
    .pn-execution-date {
        background: #f0f4f8;
        border-left: 4px solid #0d47a1;
        padding: 16px;
        margin-top: 30px;
        font-size: 0.95rem;
        color: #333333;
    }

    /* FOOTER ARTIKEL */
    .pn-article-footer {
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #eeeeee;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 20px;
    }
    .pn-tags {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
    }
    .pn-tag-icon { color: #0d47a1; }
    .pn-tag {
        background: #eef2f6;
        color: #0d47a1;
        font-size: 0.8rem;
        padding: 4px 12px;
        border-radius: 4px;
        font-weight: 500;
        border: 1px solid #dbeafe;
    }
    .pn-share-section {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 0.9rem;
        color: #555555;
        font-weight: 600;
    }
    .pn-share-btn {
        background: #0d47a1;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 4px;
        font-family: inherit;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: 0.2s;
    }
    .pn-share-btn:hover { background: #1e3a8a; }

    /* BERITA TERKAIT */
    .pn-related-section {
        margin-top: 60px;
        padding-top: 40px;
    }
    .pn-related-header {
        margin-bottom: 24px;
    }
    .pn-related-header h3 {
        font-size: 1.25rem; /* Ukuran font dikecilkan */
        color: #1a1a1a;
        margin: 0 0 8px 0;
        font-weight: 700;
    }
    .pn-related-divider {
        width: 60px;
        height: 4px;
        background: #0d47a1;
    }
    
    .pn-related-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 24px;
    }
    .pn-related-card {
        display: flex;
        flex-direction: column;
        text-decoration: none;
        background: #ffffff;
        border: 1px solid #eeeeee;
        border-radius: 8px;
        overflow: hidden;
        transition: transform 0.2s, box-shadow 0.2s;
    }
    .pn-related-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
    }
    .pn-rc-img {
        height: 160px;
        background: #f0f4f8;
    }
    .pn-rc-img img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .pn-rc-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        color: #cccccc;
        font-weight: 700;
        letter-spacing: 2px;
    }
    .pn-rc-content {
        padding: 16px;
        display: flex;
        flex-direction: column;
        flex: 1;
    }
    .pn-rc-content h4 {
        margin: 0 0 12px 0;
        font-size: 1rem; /* Ukuran font berita terkait dikecilkan */
        color: #222222;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    .pn-rc-date {
        margin-top: auto;
        font-size: 0.8rem;
        color: #888888;
    }

    /* EMPTY STATE */
    .pn-empty-state {
        min-height: 60vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 20px;
    }
    .pn-empty-state h2 { color: #1a1a1a; margin-bottom: 12px; }
    .pn-empty-state p { color: #666666; margin-bottom: 24px; }
    .pn-back-btn {
        background: #0d47a1;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 4px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
    }

    /* GALERI DOKUMENTASI (MASONRY LAYOUT) */
    .pn-article-gallery {
        margin-top: 40px;
        padding-top: 30px;
        border-top: 2px dashed #eeeeee;
    }
    .pn-article-gallery h4 {
        font-size: 1.2rem;
        color: #1a1a1a;
        margin: 0 0 20px 0;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .pn-gallery-grid {
        column-count: 2; /* 2 kolom di desktop */
        column-gap: 16px;
    }
    .pn-gallery-item {
        break-inside: avoid; /* Mencegah gambar terpotong di antara kolom */
        margin-bottom: 16px;
        border-radius: 8px;
        overflow: hidden;
        background: #f0f4f8;
        border: 1px solid #eeeeee;
        cursor: zoom-in; /* Kursor berubah jadi kaca pembesar */
    }
    .pn-gallery-item img {
        width: 100%;
        height: auto; /* Membiarkan gambar menyesuaikan ukuran aslinya */
        display: block;
        transition: transform 0.3s ease, opacity 0.3s;
    }
    .pn-gallery-item:hover img {
        transform: scale(1.03);
        opacity: 0.9;
    }

    /* LIGHTBOX (FULLSCREEN IMAGE) */
    .pn-lightbox-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(5px);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.2s ease-out;
    }
    .pn-lightbox-img {
        max-width: 100%;
        max-height: 90vh;
        border-radius: 8px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .pn-lightbox-close {
        position: absolute;
        top: 20px;
        right: 20px;
        background: rgba(255,255,255,0.1);
        border: none;
        color: white;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: 0.2s;
    }
    .pn-lightbox-close:hover { background: rgba(255,255,255,0.3); transform: rotate(90deg); }

    /* MOBILE RESPONSIVE */
    @media (max-width: 768px) {
        .pn-main-container { padding: 24px 16px; }
        .pn-title { font-size: 1.5rem; } /* Font judul HP lebih kecil */
        .pn-article-content { font-size: 0.95rem; text-align: left; } /* Rata kiri di HP, ukuran 15px */
        .pn-article-footer { flex-direction: column; align-items: flex-start; }
        .pn-share-section { width: 100%; margin-top: 16px; }
        .pn-share-btn { width: 100%; justify-content: center; }
    }
`;

export default DetailBerita;