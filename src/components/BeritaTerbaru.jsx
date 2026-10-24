// src/components/BeritaTerbaru.js
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { Newspaper, Calendar, Eye, ArrowRight, TrendingUp } from "lucide-react";
import InlineCss from './common/InlineCss';
import { CSS_STYLES } from './BeritaTerbaru.styles';

const BeritaTerbaru = () => {
    const [berita, setBerita] = useState([]);
    const [loading, setLoading] = useState(true);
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
            setTimeout(() => setLoading(false), 500); // Smooth loading
        }, (error) => {
            console.error("Gagal mengambil data berita: ", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const formatTimestamp = (timestamp) => {
        if (!timestamp) return 'Tanggal tidak tersedia';
        return new Date(timestamp.seconds * 1000).toLocaleDateString('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
    };

    const stripHtmlTags = (str) => {
        if (!str) return '';
        return str.replace(/<\/?[^>]+(>|$)/g, ""); 
    };

    if (loading) {
        return (
            <div className="bt-container">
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
                    Berita & Kegiatan Terbaru
                </h2>
                <Link to="/berita" className="bt-link-all desktop-only">
                    Lihat Semua <ArrowRight size={16} />
                </Link>
            </div>

            <div className="bt-grid">
                {berita.map((item) => {
                    const displayDate = item.tanggalKegiatan 
                        ? new Date(item.tanggalKegiatan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
                        : formatTimestamp(item.dibuatPada);

                    return (
                        <div key={item.id} className="bt-card" onClick={() => navigate(`/berita/${item.slug || item.id}`)}>
                            <div className="bt-card-img-wrap">
                                {item.gambarList && item.gambarList.length > 0 ? (
                                    <img loading="lazy" decoding="async" src={item.gambarList[0]} alt={item.judul} className="bt-card-img" />
                                ) : (
                                    <div className="bt-card-placeholder"><Newspaper size={32}/></div>
                                )}
                                <div className="bt-card-category">{item.kategori || 'Umum'}</div>
                                {item.views > 50 && <div className="bt-card-trending"><TrendingUp size={12}/> Hot</div>}
                            </div>
                            
                            <div className="bt-card-body">
                                <div className="bt-meta-wrap muted">
                                    <span className="bt-meta-text"><Calendar size={12}/> {displayDate}</span>
                                    <span className="bt-meta-text"><Eye size={12}/> {item.views || 0} Dilihat</span>
                                </div>
                                <h3 className="bt-card-title line-clamp-2">{item.judul}</h3>
                                <p className="bt-card-desc line-clamp-3">{stripHtmlTags(item.deskripsi)}</p>
                                
                                <div className="bt-card-footer">
                                    <span className="bt-read-more-sm">Lanjut Baca</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="bt-mobile-action mobile-only">
                <Link to="/berita" className="bt-btn-mobile">
                    Lihat Semua Berita <ArrowRight size={16} />
                </Link>
            </div>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET (Diadaptasi dari Berita.js agar desainnya sinkron) ---

export default BeritaTerbaru;