// src/components/BeritaTerbaru.js
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { Newspaper, Calendar, Eye, ArrowRight, TrendingUp } from "lucide-react";
import InlineCss from './common/InlineCss';
import { reportSnapshotError } from '../utils/snapshotError';
import { keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES } from './BeritaTerbaru.styles';
import { cardImage } from '../utils/beritaImages';

const BeritaTerbaru = () => {
    const { t, formatDate } = useI18n();
    // Kategori bawaan (Umum, Kegiatan, ...) diterjemahkan; kategori lain tampil apa adanya
    const labelKategori = (k) => { const key = `news.cat.${k}`; const v = t(key); return v === key ? k : v; };
    const [berita, setBerita] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        // Ambil 4 data terbaru untuk jaga-jaga jika ada yang tidak dipublish
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"), limit(4));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const beritaData = snapshot.docs
                .map((doc) => ({ id: doc.id, ...doc.data() }))
                .filter(item => item.isPublished !== false) // Saring yang sudah dipublish saja
                .slice(0, 3); // Ambil 3 teratas untuk grid yang presisi

            setBerita(beritaData);
            setLoadError(false);
            setLoading(false);
        }, (error) => {
            reportSnapshotError(error, 'components/BeritaTerbaru');
            setLoadError(true);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // Tanggal kartu = tanggal terbit (dibuatPada), SAMA dengan halaman Berita dan DetailBerita. Dulu kartu ini memakai
    // tanggalKegiatan bila ada, sehingga tanggal berita yang sama berbeda antara Beranda dan halaman Berita.
    // tanggalKegiatan hanya dipakai bila tanggal terbit belum ada (mis. sesaat setelah diterbitkan, sebelum server mencatat waktu).
    const formatTanggal = (item) => {
        const ts = item.dibuatPada;
        const ms = ts && typeof ts.seconds === 'number' ? ts.seconds * 1000 : null;
        const opsi = { day: 'numeric', month: 'short', year: 'numeric' };
        if (ms !== null) return formatDate(ms, opsi);
        if (item.tanggalKegiatan) {
            const d = new Date(`${item.tanggalKegiatan}T00:00:00`);
            if (!Number.isNaN(d.getTime())) return formatDate(d, opsi);
        }
        return t('home.dateUnavailable');
    };

    const stripHtmlTags = (str) => {
        if (!str) return '';
        return str.replace(/<\/?[^>]+(>|$)/g, "");
    };

    if (loading) {
        return (
            <div className="bt-container" aria-busy="true" aria-label={t('home.latestNewsLoading')}>
                <div className="bt-header-skeleton"></div>
                <div className="bt-grid">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="bt-skeleton-card">
                            <div className="img"></div>
                            <div className="text title"></div>
                            <div className="text desc"></div>
                            <div className="text desc short"></div>
                        </div>
                    ))}
                </div>
                <InlineCss css={CSS_STYLES} />
            </div>
        );
    }

    return (
        <div className="bt-container fade-in">
            <div className="bt-header">
                <h2 className="bt-section-title">
                    <Newspaper size={28} className="icon-title" />
                    {t('home.latestNews')}
                </h2>
                <Link to="/berita" className="bt-link-all desktop-only">
                    {t('home.viewAll')} <ArrowRight size={16} />
                </Link>
            </div>

            {berita.length === 0 && (
                <div className="bt-empty">
                    <Newspaper size={36} />
                    <p>{loadError ? t('home.newsError') : t('home.newsEmpty')}</p>
                </div>
            )}

            <div className="bt-grid">
                {berita.map((item) => {
                    const buka = () => navigate(`/berita/${item.slug || item.id}`);

                    return (
                        <div key={item.id} className="bt-card" role="link" tabIndex={0} onClick={buka} onKeyDown={keyActivate(buka)}>
                            <div className="bt-card-img-wrap">
                                {item.gambarList && item.gambarList.length > 0 ? (
                                    <img loading="lazy" decoding="async" src={cardImage(item.gambarList[0])} alt={item.judul || t('home.newsImageAlt')} className="bt-card-img" />
                                ) : (
                                    <div className="bt-card-placeholder"><Newspaper size={32}/></div>
                                )}
                                <div className="bt-card-category">{labelKategori(item.kategori || 'Umum')}</div>
                                {item.views > 50 && <div className="bt-card-trending"><TrendingUp size={12}/> {t('home.popular')}</div>}
                            </div>

                            <div className="bt-card-body">
                                <div className="bt-meta-wrap muted">
                                    <span className="bt-meta-text"><Calendar size={12}/> {formatTanggal(item)}</span>
                                    {item.views > 0 && <span className="bt-meta-text"><Eye size={12}/> {t('home.views', { n: item.views })}</span>}
                                </div>
                                <h3 className="bt-card-title line-clamp-2">{item.judul}</h3>
                                <p className="bt-card-desc line-clamp-3">{stripHtmlTags(item.deskripsi)}</p>

                                <div className="bt-card-footer">
                                    <span className="bt-read-more-sm">{t('home.continueReading')}</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="bt-mobile-action mobile-only">
                <Link to="/berita" className="bt-btn-mobile">
                    {t('home.viewAllNews')} <ArrowRight size={16} />
                </Link>
            </div>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET (Diadaptasi dari Berita.js agar desainnya sinkron) ---

export default BeritaTerbaru;
