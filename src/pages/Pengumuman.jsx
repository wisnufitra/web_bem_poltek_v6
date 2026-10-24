// src/pages/Pengumuman.js
import React, { useEffect, useState, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { Link } from "react-router-dom";
import {
    collection,
    onSnapshot,
    limit,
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
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Pengumuman.styles';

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
                  orderBy("createdAt", "desc"),
                  limit(100)
              )
            : query(
                  collection(db, "pengumuman"),
                  where("isPublished", "==", true),
                  where("targetType", "==", "umum"),
                  orderBy("createdAt", "desc"),
                  limit(100) // batas baca per kunjungan (kuota Spark)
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
                <InlineCss css={CSS_STYLES} />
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
                <InlineCss css={CSS_STYLES} />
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
                        <input maxLength={300}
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

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Pengumuman;
