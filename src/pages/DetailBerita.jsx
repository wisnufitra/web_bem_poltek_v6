// src/pages/DetailBerita.js
import React, { useEffect, useState } from "react";
import { setPageMeta } from '../utils/pageMeta';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { useParams, useNavigate, Link } from "react-router-dom";
import { catatHit } from "../utils/hitHarian";
import { doc, getDoc, updateDoc, increment, collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { Calendar, User, Eye, Share2, Tag, ChevronRight, Home, ArrowLeft, X } from "lucide-react";
import { notify } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { useModalBehavior, keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES, INLINE_CSS_1 } from './DetailBerita.styles';

const DetailBerita = () => {
    const { t, formatDate } = useI18n();
    const labelKategori = (k) => { const key = `news.cat.${k}`; const v = t(key); return v === key ? k : v; };
    const { id } = useParams();
    const navigate = useNavigate();
    const [berita, setBerita] = useState(null);
    const [beritaTerkait, setBeritaTerkait] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lightboxImg, setLightboxImg] = useState(null);
    const [loadError, setLoadError] = useState(false);
    // Penghitung "dilihat": firestore.rules hanya mengizinkan admin menulis /berita, jadi penambahan untuk pengunjung biasa
    // ditolak. Angka hanya dinaikkan di layar bila penulisan benar-benar berhasil (dulu selalu "+1" palsu, dan kegagalan
    // menulis ini juga menggugurkan pemuatan "Berita Terkini").
    const [viewBump, setViewBump] = useState(0);

    useModalBehavior(!!lightboxImg, () => setLightboxImg(null));

    useEffect(() => {
        window.scrollTo(0, 0);
        let batal = false;

        const fetchBerita = async () => {
            setLoading(true);
            setLoadError(false);
            setViewBump(0);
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

                    catatHit('berita', actualDocId);
                    // Update views berdasarkan ID dokumen asli (bukan slug); tidak boleh menghambat/menggagalkan halaman
                    updateDoc(doc(db, "berita", actualDocId), { views: increment(1) })
                        .then(() => { if (!batal) setViewBump(1); })
                        .catch(() => { /* pengunjung biasa tidak punya izin menulis: abaikan */ });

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
                    
                    if (!batal) setBeritaTerkait(listTerkait);
                } else if (!batal) {
                    setBerita(null); // Tampilkan 404
                }
            } catch (error) {
                console.error("Gagal mengambil berita:", error);
                if (!batal) { setBerita(null); setLoadError(true); } // galat jaringan/kuota bukan "tidak ditemukan"
            } finally {
                if (!batal) setLoading(false);
            }
        };

        fetchBerita();
        return () => { batal = true; };
    }, [id]);

    const formatTimestamp = (timestamp) => {
        if (!timestamp || typeof timestamp.seconds !== 'number') return t('news.dateUnavailable');
        return formatDate(timestamp, { day: 'numeric', month: 'long', year: 'numeric' });
    };

    // Tanggal pelaksanaan disimpan sebagai teks YYYY-MM-DD: dibaca sebagai tanggal lokal agar tidak bergeser sehari
    const formatTanggalKegiatan = (teks) => {
        const d = new Date(`${teks}T00:00:00`);
        if (Number.isNaN(d.getTime())) return teks;
        return formatDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
    };

    const handleShare = async () => {
        const shareData = {
            title: berita.judul,
            text: t('news.detail.shareText', { judul: berita.judul }),
            url: window.location.href
        };
        if (navigator.share) {
            try { await navigator.share(shareData); } catch (e) {}
        } else {
            try {
                await navigator.clipboard.writeText(window.location.href);
                notify(t('news.detail.copied'));
            } catch (e) {
                notify(t('news.detail.copyFailed'));
            }
        }
    };

    // Judul/deskripsi/canonical per berita (tanpa ini canonical tertinggal di halaman sebelumnya).
    useEffect(() => {
        if (!berita) return;
        const ringkas = String(berita.deskripsi || '').replace(/<[^>]*>/g, ' ');
        const gambar = Array.isArray(berita.gambarList) ? berita.gambarList[0] : '';
        setPageMeta({ title: berita.judul || 'Berita', description: ringkas, path: `/berita/${berita.slug || id}/`, image: gambar }); // sama dengan halaman statis & sitemap (pakai garis miring penutup)
    }, [berita, id]);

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
                <h2>{loadError ? t('news.detail.errorTitle') : t('news.detail.notFoundTitle')}</h2>
                <p>{loadError ? t('news.detail.errorDesc') : t('news.detail.notFoundDesc')}</p>
                <button onClick={() => navigate('/berita')} className="pn-back-btn"><ArrowLeft size={16} /> {t('news.detail.backToIndex')}</button>
            </div>
        );
    }

    return (
        <div className="pn-page-wrapper">
            <main className="pn-main-container">
                
                {/* BREADCRUMB */}
                <nav className="pn-breadcrumb">
                    <Link to="/" className="pn-bc-link"><Home size={14}/> {t('news.detail.home')}</Link>
                    <ChevronRight size={14} className="pn-bc-icon"/>
                    <Link to="/berita" className="pn-bc-link">{t('news.detail.news')}</Link>
                    <ChevronRight size={14} className="pn-bc-icon"/>
                    <span className="pn-bc-active">{labelKategori(berita.kategori || 'Umum')}</span>
                </nav>

                <article className="pn-article">
                    {/* HEADER BERITA */}
                    <header className="pn-article-header">
                        <h1 className="pn-title">{berita.judul}</h1>
                        <div className="pn-meta-row">
                            <span className="pn-meta-item"><Calendar size={14}/> {formatTimestamp(berita.dibuatPada)}</span>
                            <span className="pn-meta-item"><User size={14}/> {t('news.detail.by', { name: berita.dibuatOleh || t('news.detail.defaultAuthor') })}</span>
                            {((berita.views || 0) + viewBump) > 0 && <span className="pn-meta-item"><Eye size={14}/> {t('news.detail.viewCount', { n: (berita.views || 0) + viewBump })}</span>}
                        </div>
                    </header>

                    {/* ✅ GAMBAR UTAMA / SAMPUL (HANYA FOTO PERTAMA) */}
                    {berita.gambarList && berita.gambarList.length > 0 && (
                        <figure className="pn-featured-media">
                            <img
                                className="pn-featured-img"
                                src={berita.gambarList[0]}
                                alt={berita.judul || t('news.detail.coverAlt')}
                                decoding="async"
                                style={{ objectPosition: `center ${berita.coverPosition ?? 50}%` }}
                            />
                        </figure>
                    )}

                    {/* KONTEN ARTIKEL */}
                    <div className="pn-article-content">
                        {(berita.deskripsi || '').split('\n').map((paragraph, idx) => {
                            if (paragraph.trim() === '') return <br key={idx} />;
                            return <p key={idx} dangerouslySetInnerHTML={{ __html: sanitizeHtml(paragraph) }}></p>;
                        })}
                    </div>

                    {/* ✅ GALERI FOTO LAINNYA DI SINI (FOTO KEDUA DST) */}
                    {berita.gambarList && berita.gambarList.length > 1 && (
                        <div className="pn-article-gallery">
                            <h4>{t('news.detail.gallery')}</h4>
                            <div className="pn-gallery-grid">
                                {/* slice(1) agar foto pertama (sampul) tidak ikut dirender lagi */}
                                {berita.gambarList.slice(1).map((img, idx) => (
                                    <div key={idx} className="pn-gallery-item" role="button" tabIndex={0} aria-label={t('news.detail.zoomPhoto', { n: idx + 1 })} onClick={() => setLightboxImg(img)} onKeyDown={keyActivate(() => setLightboxImg(img))}>
                                        <img src={img} alt={t('news.detail.docAlt', { n: idx + 1 })} loading="lazy" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TANGGAL PELAKSANAAN */}
                    {berita.tanggalKegiatan && (
                        <div className="pn-execution-date">
                            <strong>{t('news.detail.eventDate')}</strong> {formatTanggalKegiatan(berita.tanggalKegiatan)}
                        </div>
                    )}

                    {/* FOOTER ARTIKEL (Tags Dinamis & Share) */}
                    <footer className="pn-article-footer">
                        <div className="pn-tags">
                            <Tag size={16} className="pn-tag-icon"/>
                            <span className="pn-tag">{labelKategori(berita.kategori || 'Umum')}</span>
                            
                            {/* Render Tags Dinamis jika admin mengisinya */}
                            {berita.tags && berita.tags.split(',').map((tag, idx) => {
                                const trimmedTag = tag.trim();
                                if (!trimmedTag) return null;
                                return <span key={idx} className="pn-tag">{trimmedTag}</span>;
                            })}
                        </div>

                        <div className="pn-share-section">
                            <span>{t('news.detail.shareLabel')}</span>
                            <button onClick={handleShare} className="pn-share-btn">
                                <Share2 size={16}/> {t('news.detail.share')}
                            </button>
                        </div>
                    </footer>
                </article>

                {/* BERITA TERKAIT */}
                {beritaTerkait.length > 0 && (
                    <section className="pn-related-section">
                        <div className="pn-related-header">
                            <h3>{t('news.detail.latest')}</h3>
                            <div className="pn-related-divider"></div>
                        </div>
                        <div className="pn-related-grid">
                            {beritaTerkait.map(item => (
                                <Link to={`/berita/${item.slug || item.id}`} key={item.id} className="pn-related-card">
                                    <div className="pn-rc-img">
                                        {item.gambarList && item.gambarList[0] ? (
                                            <img loading="lazy" decoding="async" src={item.gambarList[0]} alt="" />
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
                    <div className="pn-lightbox-overlay" role="dialog" aria-modal="true" aria-label={t('news.detail.zoomedPhoto')} onClick={() => setLightboxImg(null)}>
                        <button aria-label={t('news.detail.closePhoto')} className="pn-lightbox-close" onClick={() => setLightboxImg(null)}>
                            <X size={32} />
                        </button>
                        <img decoding="async" src={lightboxImg} alt={t('news.detail.zoomedPhoto')} className="pn-lightbox-img" onClick={(e) => e.stopPropagation()} />
                    </div>
                )}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default DetailBerita;