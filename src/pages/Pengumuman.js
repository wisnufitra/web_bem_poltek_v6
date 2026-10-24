// src/pages/Pengumuman.js
import React, { useEffect, useState, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { Link } from "react-router-dom";
import {
    collection,
    onSnapshot,
    query,
    orderBy,
    where,
    doc,
    getDoc,
    updateDoc,
    arrayUnion,
} from "firebase/firestore";
import { auth, db } from "../firebase/firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";
import {
    Megaphone,
    Search,
    Calendar,
    Info,
    CheckCircle2,
    AlertTriangle,
    ExternalLink,
    ChevronDown,
    AlertCircle,
    LogIn,
    Users,
} from "lucide-react";

// Konfigurasi tampilan per kategori pengumuman (samakan dengan NotificationBell.jsx)
const KATEGORI_CONFIG = {
    info: { label: "Info", color: "#2563eb", Icon: Info },
    penting: { label: "Penting", color: "#f59e0b", Icon: Megaphone },
    sukses: { label: "Sukses", color: "#16a34a", Icon: CheckCircle2 },
    peringatan: { label: "Peringatan", color: "#ef4444", Icon: AlertTriangle },
};

const getKategoriConfig = (kategori) => KATEGORI_CONFIG[kategori] || KATEGORI_CONFIG.info;

const Pengumuman = () => {
    const [authChecked, setAuthChecked] = useState(false);
    const [user, setUser] = useState(null);
    const [profil, setProfil] = useState(null);

    const [pengumumanList, setPengumumanList] = useState([]);
    const [loading, setLoading] = useState(true);

    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedId, setExpandedId] = useState(null);

    // Pantau status login user
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                try {
                    const snap = await getDoc(doc(db, "users", currentUser.uid));
                    if (snap.exists()) {
                        setProfil({ uid: currentUser.uid, ...snap.data() });
                    } else {
                        setProfil({ uid: currentUser.uid, assignments: [], read_pengumuman_bem: [] });
                    }
                } catch (err) {
                    console.error("Gagal mengambil profil pengguna:", err);
                    setProfil({ uid: currentUser.uid, assignments: [], read_pengumuman_bem: [] });
                }
            } else {
                setProfil(null);
            }
            setAuthChecked(true);
        });
        return () => unsubscribe();
    }, []);

    // Ambil data pengumuman. Untuk pengunjung yang BELUM login, firestore.rules hanya
    // mengizinkan baca dokumen dengan targetType=='umum' (publik umum, tanpa login) -- query
    // di bawah eksplisit memfilter targetType=='umum' untuk kasus itu supaya query
    // provably-safe (tidak coba baca dokumen mahasiswa/organisasi yang memang privat, biar
    // tidak permission-denied). User yang SUDAH login tetap bisa baca semua (rules:
    // request.auth != null), lalu pengumuman organisasi disaring sesuai assignments di client.
    useEffect(() => {
        if (!authChecked) return;

        setLoading(true);
        const q = user
            ? query(
                  collection(db, "pengumuman"),
                  where("isPublished", "==", true),
                  orderBy("createdAt", "desc")
              )
            : query(
                  collection(db, "pengumuman"),
                  where("isPublished", "==", true),
                  where("targetType", "==", "umum"),
                  orderBy("createdAt", "desc")
              );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const assignmentIds = (profil?.assignments || [])
                .map((a) => a && a.entity_id)
                .filter(Boolean);

            const now = Date.now();

            const list = snapshot.docs
                .map((d) => ({ id: d.id, ...d.data() }))
                .filter((item) => {
                    if (item.expiresAt) {
                        const expiresMs = item.expiresAt.seconds
                            ? item.expiresAt.seconds * 1000
                            : new Date(item.expiresAt).getTime();
                        if (!Number.isNaN(expiresMs) && expiresMs < now) return false;
                    }
                    // 'umum' = publik. 'semua' = alias LAMA untuk 'mahasiswa' (nama sebelum tier
                    // 'umum' publik ditambahkan 2026-07-28) -- dipertahankan agar dokumen lama
                    // tetap tampil benar.
                    if (item.targetType === "umum" || item.targetType === "semua" || item.targetType === "mahasiswa") return true;
                    if (item.targetType === "organisasi") {
                        const targetIds = item.targetEntityIds || (item.targetEntityId ? [item.targetEntityId] : []);
                        return targetIds.some((id) => assignmentIds.includes(id));
                    }
                    return false;
                });

            setPengumumanList(list);
            setTimeout(() => setLoading(false), 400);
        }, (err) => {
            console.error("Gagal memuat pengumuman:", err);
            setLoading(false);
        });

        return () => unsubscribe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authChecked, user, profil?.assignments]);

    const formatTimestamp = (timestamp) => {
        if (!timestamp) return "Tanggal tidak tersedia";
        return new Date(timestamp.seconds * 1000).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const filteredList = useMemo(() => {
        return pengumumanList
            .filter((item) => kategoriFilter === "Semua" || item.kategori === kategoriFilter)
            .filter((item) => {
                const term = searchTerm.toLowerCase();
                if (!term) return true;
                return (
                    (item.judul || "").toLowerCase().includes(term) ||
                    (item.isi || "").toLowerCase().includes(term)
                );
            });
    }, [pengumumanList, kategoriFilter, searchTerm]);

    const readIds = profil?.read_pengumuman_bem || [];

    const handleToggleExpand = async (item) => {
        const isNowExpanding = expandedId !== item.id;
        setExpandedId(isNowExpanding ? item.id : null);

        if (isNowExpanding && user && !readIds.includes(item.id)) {
            try {
                await updateDoc(doc(db, "users", user.uid), {
                    read_pengumuman_bem: arrayUnion(item.id),
                });
                setProfil((prev) =>
                    prev
                        ? { ...prev, read_pengumuman_bem: [...(prev.read_pengumuman_bem || []), item.id] }
                        : prev
                );
            } catch (err) {
                console.error("Gagal menandai pengumuman sebagai dibaca:", err);
            }
        }
    };

    const categories = ["Semua", "info", "penting", "sukses", "peringatan"];
    const categoryLabels = {
        Semua: "Semua",
        info: "Info",
        penting: "Penting",
        sukses: "Sukses",
        peringatan: "Peringatan",
    };

    const truncate = (str, len = 150) => {
        if (!str) return "";
        if (str.length <= len) return str;
        return str.slice(0, len).trimEnd() + "...";
    };

    // BELUM SELESAI CEK AUTH
    if (!authChecked) {
        return (
            <div className="pg-page-wrapper">
                <header className="page-header-premium">
                    <div className="header-content-wrapper" style={{ height: 150 }}></div>
                </header>
                <main className="pg-main-content">
                    <div className="pg-grid">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="pg-skeleton-card">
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

    // SKELETON LOADER
    if (loading) {
        return (
            <div className="pg-page-wrapper">
                <header className="page-header-premium">
                    <div className="header-content-wrapper" style={{ height: 150 }}></div>
                </header>
                <main className="pg-main-content">
                    <div className="pg-grid">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="pg-skeleton-card">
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
        <div className="pg-page-wrapper">
            <header className="page-header-premium">
                <div className="header-content-wrapper">
                    <div className="header-icon-box">
                        <Megaphone size={40} />
                    </div>
                    <h1 className="page-title">Papan Pengumuman</h1>
                    <p className="page-subtitle">
                        Informasi resmi dan pengumuman terbaru dari BEM Politeknik Teknologi Nuklir Indonesia.
                    </p>
                </div>
            </header>

            <main className="pg-main-content">
                {!user && (
                    <div className="pg-anon-notice">
                        <Users size={18} />
                        <span>Anda melihat pengumuman umum. </span>
                        <Link to="/login" className="pg-anon-notice-link">
                            <LogIn size={14} /> Login
                        </Link>
                        <span> untuk melihat pengumuman khusus organisasi Anda.</span>
                    </div>
                )}
                <div className="pg-toolbar">
                    <div className="pg-search-box">
                        <Search className="pg-search-icon" size={18} />
                        <input
                            type="text"
                            placeholder="Cari judul atau isi pengumuman..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pg-search-input"
                        />
                    </div>
                    <div className="pg-filter-container">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setKategoriFilter(cat)}
                                className={`pg-filter-btn ${kategoriFilter === cat ? "active" : ""}`}
                            >
                                {categoryLabels[cat]}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredList.length > 0 ? (
                    <div className="pg-fade-in pg-grid">
                        {filteredList.map((item) => {
                            const { label, color, Icon } = getKategoriConfig(item.kategori);
                            const isExpanded = expandedId === item.id;
                            const isUnread = !readIds.includes(item.id);
                            let targetLabel = "Untuk Semua Mahasiswa";
                            if (item.targetType === "umum") {
                                targetLabel = "Untuk Umum (Publik)";
                            } else if (item.targetType === "organisasi") {
                                const names = item.targetEntityNames || (item.targetEntityName ? [item.targetEntityName] : []);
                                targetLabel = names.length > 0 ? names.join(", ") : "Organisasi Tertentu";
                            }

                            return (
                                <div
                                    key={item.id}
                                    className={`pg-card ${isExpanded ? "expanded" : ""}`}
                                    onClick={() => handleToggleExpand(item)}
                                >
                                    <div className="pg-card-top">
                                        <span
                                            className="pg-badge-kategori"
                                            style={{ backgroundColor: `${color}1a`, color }}
                                        >
                                            <Icon size={14} /> {label}
                                        </span>
                                        {isUnread && <span className="pg-unread-dot" title="Belum dibaca" />}
                                    </div>

                                    <h3 className="pg-card-title">{item.judul}</h3>

                                    <p className="pg-card-desc">
                                        {isExpanded ? item.isi : truncate(item.isi, 150)}
                                    </p>

                                    <div className="pg-card-meta">
                                        <span className="pg-meta-text">
                                            <Calendar size={12} /> {formatTimestamp(item.createdAt)}
                                        </span>
                                        <span className="pg-badge-target">{targetLabel}</span>
                                    </div>

                                    <div className="pg-card-footer">
                                        {item.tautan && (
                                            <a
                                                href={safeHref(item.tautan)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="pg-link-btn"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <ExternalLink size={14} /> Lihat Selengkapnya
                                            </a>
                                        )}
                                        <span className={`pg-toggle-indicator ${isExpanded ? "open" : ""}`}>
                                            <ChevronDown size={16} />
                                            {isExpanded ? "Tutup" : "Baca Selengkapnya"}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="pg-empty-state">
                        <AlertCircle size={48} color="#cbd5e1" />
                        <h3>Tidak ada pengumuman ditemukan</h3>
                        <p>Cobalah menggunakan kata kunci atau filter kategori lain.</p>
                    </div>
                )}
            </main>

            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

    .pg-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; }
    .pg-page-wrapper * { box-sizing: border-box; }

    .pg-fade-in { animation: fadeInPg 0.4s ease-out; }
    @keyframes fadeInPg { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }

    /* PREMIUM HEADER */
    .page-header-premium { padding: 45px 20px 60px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; text-align: center; margin-bottom: -30px; }
    .header-content-wrapper { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .header-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 20px; backdrop-filter: blur(10px); }
    .page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { font-size: 1.1rem; margin: 0; opacity: 0.9; line-height: 1.6; max-width: 600px;}

    /* MAIN CONTENT */
    .pg-main-content { max-width: 1100px; margin: 0 auto; padding: 0 24px 60px 24px; position: relative; z-index: 5;}

    /* LOGIN REQUIRED */
    .pg-anon-notice { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 12px 18px; border-radius: 14px; font-size: 0.9rem; margin-top: 40px; }
    .pg-anon-notice-link { display: inline-flex; align-items: center; gap: 4px; color: #1e3a8a; font-weight: 700; text-decoration: none; }
    .pg-anon-notice-link:hover { text-decoration: underline; }

    /* TOOLBAR (SEARCH & FILTER) */
    .pg-toolbar { background: white; padding: 16px 20px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); display: flex; gap: 16px; align-items: center; margin-bottom: 40px; border: 1px solid #e2e8f0; flex-wrap: wrap; margin-top: 40px; }
    .pg-search-box { position: relative; flex: 1; min-width: 250px; }
    .pg-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .pg-search-input { width: 100%; padding: 12px 16px 12px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; outline: none; transition: 0.2s;}
    .pg-search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}

    /* SWIPEABLE FILTER */
    .pg-filter-container { display: flex; gap: 8px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px;}
    .pg-filter-container::-webkit-scrollbar { display: none; }
    .pg-filter-btn { padding: 8px 16px; border: 1px solid #e2e8f0; border-radius: 100px; background: #f8fafc; color: #475569; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; white-space: nowrap;}
    .pg-filter-btn:hover { background: #e2e8f0; }
    .pg-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; }

    /* GRID SECTION */
    .pg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; }
    .pg-card { background: white; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; cursor: pointer; transition: 0.3s; display: flex; flex-direction: column; padding: 20px; }
    .pg-card:hover { transform: translateY(-4px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.08); border-color: #bfdbfe; }
    .pg-card.expanded { grid-column: 1 / -1; border-color: #93c5fd; }

    .pg-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .pg-badge-kategori { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .pg-unread-dot { width: 10px; height: 10px; border-radius: 50%; background: #2563eb; flex-shrink: 0; }

    .pg-card-title { font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 8px; line-height: 1.3;}
    .pg-card-desc { font-size: 0.9rem; color: #64748b; line-height: 1.6; margin: 0 0 16px; flex: 1; white-space: pre-line; }

    .pg-card-meta { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .pg-meta-text { font-size: 0.78rem; color: #94a3b8; display: flex; align-items: center; gap: 4px; font-weight: 500;}
    .pg-badge-target { font-size: 0.72rem; font-weight: 700; color: #475569; background: #f1f5f9; padding: 3px 8px; border-radius: 6px; }

    .pg-card-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 14px; margin-top: auto; flex-wrap: wrap; gap: 10px; }
    .pg-link-btn { display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; font-weight: 700; color: #2563eb; text-decoration: none; }
    .pg-link-btn:hover { text-decoration: underline; }
    .pg-toggle-indicator { display: inline-flex; align-items: center; gap: 4px; font-size: 0.8rem; font-weight: 600; color: #94a3b8; margin-left: auto; transition: 0.2s; }
    .pg-toggle-indicator svg { transition: transform 0.2s; }
    .pg-toggle-indicator.open svg { transform: rotate(180deg); }

    /* EMPTY STATE */
    .pg-empty-state { text-align: center; padding: 80px 20px; background: white; border-radius: 24px; border: 1px dashed #cbd5e1;}
    .pg-empty-state h3 { font-size: 1.3rem; color: #1e293b; margin: 16px 0 8px;}
    .pg-empty-state p { color: #64748b; margin: 0;}

    /* SKELETON CSS */
    .pg-skeleton-card { height: 220px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; gap: 12px; margin-top: 40px; }
    .pg-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulseSkelPg 1.5s infinite ease-in-out;}
    .pg-skeleton-card .title { height: 24px; width: 70%; }
    .pg-skeleton-card .desc.short { width: 60%; }
    @keyframes pulseSkelPg { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (max-width: 768px) {
        .page-header-premium { padding: 30px 16px 50px; }
        .page-title { font-size: 2rem; }
        .pg-toolbar { flex-direction: column; align-items: stretch; gap: 12px; padding: 12px; transform: translateY(-20px); margin-top: -20px; margin-bottom: 20px;}
        .pg-search-box { width: 100%; }
        .pg-grid { grid-template-columns: 1fr; }
        .pg-card-footer { flex-direction: column; align-items: flex-start; }
        .pg-toggle-indicator { margin-left: 0; }
    }
`;

export default Pengumuman;
