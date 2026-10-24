// src/pages/DetailBerita.js
import React, { useEffect, useState } from "react";
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { useParams, useNavigate, Link } from "react-router-dom";
import { doc, getDoc, updateDoc, increment, collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { Calendar, User, Eye, Share2, Tag, ChevronRight, Home, ArrowLeft, X } from "lucide-react";
import { notify } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './DetailBerita.styles';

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
            notify("Tautan artikel berhasil disalin ke clipboard!");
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
                <InlineCss css={INLINE_CSS_1} />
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
                                            <img loading="lazy" decoding="async" src={item.gambarList[0]} alt="Thumbnail" />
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
                        <button aria-label="Tutup" className="pn-lightbox-close" onClick={() => setLightboxImg(null)}>
                            <X size={32} />
                        </button>
                        <img loading="lazy" decoding="async" src={lightboxImg} alt="Zoom" className="pn-lightbox-img" onClick={(e) => e.stopPropagation()} />
                    </div>
                )}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default DetailBerita;