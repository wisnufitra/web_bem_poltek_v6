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
    RefreshCw,
} from "lucide-react";
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Pengumuman.styles';
import { isPengumumanTampil, umumkanPengumumanDibaca } from '../utils/pengumumanFeed';
import { useI18n } from '../i18n/I18nProvider';

// Konfigurasi tampilan per kategori pengumuman (samakan dengan NotificationBell.jsx)
const KATEGORI_CONFIG = {
    info: { color: "#2563eb", Icon: Info },
    penting: { color: "#f59e0b", Icon: Megaphone },
    sukses: { color: "#16a34a", Icon: CheckCircle2 },
    peringatan: { color: "#ef4444", Icon: AlertTriangle },
};

const getKategoriConfig = (kategori) => KATEGORI_CONFIG[kategori] || KATEGORI_CONFIG.info;

// Kategori kosong/tidak dikenal tampil sebagai Info, jadi filter "Info" juga harus memuatnya.
const getKategoriKey = (kategori) => (KATEGORI_CONFIG[kategori] ? kategori : "info");

const categories = ["Semua", "info", "penting", "sukses", "peringatan"];

const truncate = (str, len = 150) => {
    if (!str) return "";
    if (str.length <= len) return str;
    return str.slice(0, len).trimEnd() + "...";
};

// 'semua' = alias LAMA untuk 'mahasiswa', jatuh ke label bawaan agar dokumen lama tetap tampil benar.
const getTargetLabel = (item, t) => {
    if (item.targetType === "umum") return t("pengumuman.target.umum");
    if (item.targetType === "pengurus") return t("pengumuman.target.pengurus");
    if (item.targetType === "organisasi") {
        const names = item.targetEntityNames || (item.targetEntityName ? [item.targetEntityName] : []);
        return names.length > 0 ? names.join(", ") : t("pengumuman.target.organisasi");
    }
    return t("pengumuman.target.mahasiswa");
};

const Pengumuman = () => {
    const { t, formatDate } = useI18n();
    const tanggal = (ts) => formatDate(ts) || t("pengumuman.noDate");
    const [authChecked, setAuthChecked] = useState(false);
    const [user, setUser] = useState(null);
    const [profil, setProfil] = useState(null);

    const [rawDocs, setRawDocs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedId, setExpandedId] = useState(null);

    // Pantau status login user
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                let dataProfil = { uid: currentUser.uid, assignments: [], read_pengumuman_bem: [] };
                try {
                    const snap = await getDoc(doc(db, "users", currentUser.uid));
                    if (snap.exists()) dataProfil = { uid: currentUser.uid, ...snap.data() };
                } catch (err) {
                    console.error("Gagal mengambil profil pengguna:", err);
                }
                // Sudah logout saat profil selesai diambil: jangan timpa keadaan tamu dengan profil lama.
                if (auth.currentUser?.uid !== currentUser.uid) return;
                setProfil(dataProfil);
            } else {
                setProfil(null);
            }
            setAuthChecked(true);
        });
        return () => unsubscribe();
    }, []);

    // Langganan data. Sengaja HANYA bergantung pada uid, bukan profil/assignments: tiap langganan baru membaca ulang hingga
    // 100 dokumen (kuota Spark). Penyaringan per pembaca dilakukan terpisah di `pengumumanList`.
    // Tamu: firestore.rules hanya mengizinkan dokumen terbit dengan targetType=='umum', jadi kuerinya wajib memfilter
    // keduanya. Login: boleh semua dokumen terbit.
    const uid = user?.uid || null;
    useEffect(() => {
        if (!authChecked) return undefined;

        setLoading(true);
        setLoadError(false);
        const q = uid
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
            setRawDocs(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
            // Kosong dari cache = perangkat luring, bukan "belum ada pengumuman".
            setLoadError(snapshot.empty && !!snapshot.metadata?.fromCache);
            setLoading(false);
        }, (err) => {
            console.error("Gagal memuat pengumuman:", err);
            setRawDocs([]);
            setLoadError(true);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [authChecked, uid, reloadKey]);

    const hasProfil = !!profil;
    const profilUid = profil?.uid;
    const profilRole = profil?.role;
    const profilRoleGlobal = profil?.role_global;
    const profilAssignments = profil?.assignments;

    const pengumumanList = useMemo(() => {
        const pembaca = hasProfil
            ? { uid: profilUid, role: profilRole, role_global: profilRoleGlobal, assignments: profilAssignments }
            : null;
        const now = Date.now();
        return rawDocs.filter((item) => isPengumumanTampil(item, pembaca, now));
    }, [rawDocs, hasProfil, profilUid, profilRole, profilRoleGlobal, profilAssignments]);

    const filteredList = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return pengumumanList
            .filter((item) => kategoriFilter === "Semua" || getKategoriKey(item.kategori) === kategoriFilter)
            .filter((item) => {
                if (!term) return true;
                return (
                    (item.judul || "").toLowerCase().includes(term) ||
                    (item.isi || "").toLowerCase().includes(term)
                );
            });
    }, [pengumumanList, kategoriFilter, searchTerm]);

    const readIds = profil?.read_pengumuman_bem || [];
    const hasActiveFilter = kategoriFilter !== "Semua" || searchTerm.trim() !== "";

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
                umumkanPengumumanDibaca(item.id);
            } catch (err) {
                console.error("Gagal menandai pengumuman sebagai dibaca:", err);
            }
        }
    };

    const handleCardClick = (item) => {
        // Menyeret untuk menyalin teks jangan ikut membuka/menutup kartu.
        if (window.getSelection?.()?.toString()) return;
        handleToggleExpand(item);
    };

    const resetFilters = () => {
        setKategoriFilter("Semua");
        setSearchTerm("");
    };

    const renderContent = () => {
        if (!authChecked || loading) {
            return (
                <div className="pg-grid" aria-busy="true" aria-label={t("pengumuman.loading")}>
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="pg-skeleton-card">
                            <div className="text title"></div>
                            <div className="text desc"></div>
                            <div className="text desc short"></div>
                        </div>
                    ))}
                </div>
            );
        }

        if (loadError) {
            return (
                <div className="pg-empty-state" role="alert">
                    <AlertTriangle size={48} color="#ef4444" />
                    <h3>{t("pengumuman.error.title")}</h3>
                    <p>{t("pengumuman.error.desc")}</p>
                    <button type="button" className="pg-action-btn" onClick={() => setReloadKey((k) => k + 1)}>
                        <RefreshCw size={16} /> {t("common.retry")}
                    </button>
                </div>
            );
        }

        if (pengumumanList.length === 0) {
            return (
                <div className="pg-empty-state">
                    <Megaphone size={48} color="#cbd5e1" />
                    {user ? (
                        <>
                            <h3>{t("pengumuman.empty.userTitle")}</h3>
                            <p>{t("pengumuman.empty.userDesc")}</p>
                        </>
                    ) : (
                        <>
                            <h3>{t("pengumuman.empty.guestTitle")}</h3>
                            <p>{t("pengumuman.empty.guestDesc")}</p>
                            <Link to="/login" className="pg-action-btn">
                                <LogIn size={16} /> {t("nav.login")}
                            </Link>
                        </>
                    )}
                </div>
            );
        }

        if (filteredList.length === 0) {
            return (
                <div className="pg-empty-state">
                    <AlertCircle size={48} color="#cbd5e1" />
                    <h3>{t("pengumuman.nomatch.title")}</h3>
                    <p>{t("pengumuman.nomatch.desc")}</p>
                    {hasActiveFilter && (
                        <button type="button" className="pg-action-btn" onClick={resetFilters}>
                            {t("pengumuman.clearFilter")}
                        </button>
                    )}
                </div>
            );
        }

        return (
            <div className="pg-fade-in pg-grid">
                {filteredList.map((item) => {
                    const { color, Icon } = getKategoriConfig(item.kategori);
                    const label = t(`pengumuman.cat.${getKategoriKey(item.kategori)}`);
                    const isExpanded = expandedId === item.id;
                    // Tamu tidak punya catatan "sudah dibaca", jadi penandanya hanya untuk yang login.
                    const isUnread = hasProfil && !readIds.includes(item.id);
                    const href = safeHref(item.tautan, "");

                    return (
                        <article
                            key={item.id}
                            className={`pg-card ${isExpanded ? "expanded" : ""}`}
                            onClick={() => handleCardClick(item)}
                        >
                            <div className="pg-card-top">
                                <span
                                    className="pg-badge-kategori"
                                    style={{ backgroundColor: `${color}1a`, color }}
                                >
                                    <Icon size={14} /> {label}
                                </span>
                                {isUnread && <span className="pg-unread-dot" role="img" aria-label={t("pengumuman.unread")} title={t("pengumuman.unread")} />}
                            </div>

                            <h2 className="pg-card-title">{item.judul}</h2>

                            <p className="pg-card-desc" id={`pg-isi-${item.id}`}>
                                {isExpanded ? item.isi : truncate(item.isi, 150)}
                            </p>

                            <div className="pg-card-meta">
                                <span className="pg-meta-text">
                                    <Calendar size={12} /> {tanggal(item.createdAt)}
                                </span>
                                <span className="pg-badge-target">{getTargetLabel(item, t)}</span>
                            </div>

                            <div className="pg-card-footer">
                                {href && (
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="pg-link-btn"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <ExternalLink size={14} /> {t("pengumuman.seeMore")}
                                    </a>
                                )}
                                {/* Tombol asli (bukan role="button" pada kartu): kartu memuat tautan, dan elemen interaktif
                                    tidak boleh bersarang di dalam tombol. Enter & Spasi berfungsi dengan sendirinya. */}
                                <button
                                    type="button"
                                    className={`pg-toggle-indicator ${isExpanded ? "open" : ""}`}
                                    aria-expanded={isExpanded}
                                    aria-controls={`pg-isi-${item.id}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleExpand(item);
                                    }}
                                >
                                    <ChevronDown size={16} />
                                    {isExpanded ? t("common.close") : t("common.readMore")}
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="pg-page-wrapper">
            <header className="page-header-premium">
                <div className="header-content-wrapper">
                    <div className="header-icon-box">
                        <Megaphone size={40} />
                    </div>
                    <h1 className="page-title">{t("pengumuman.title")}</h1>
                    <p className="page-subtitle">
                        {t("pengumuman.subtitle")}
                    </p>
                </div>
            </header>

            <main className="pg-main-content">
                {authChecked && !user && (
                    <div className="pg-anon-notice">
                        <Users size={18} className="pg-anon-notice-icon" />
                        <span>
                            {t("pengumuman.guest.before")}{" "}
                            <Link to="/login" className="pg-anon-notice-link">
                                <LogIn size={14} /> {t("nav.login")}
                            </Link>{" "}
                            {t("pengumuman.guest.after")}
                        </span>
                    </div>
                )}
                <div className="pg-toolbar">
                    <div className="pg-search-box">
                        <Search className="pg-search-icon" size={18} />
                        <input maxLength={300}
                            type="text"
                            aria-label={t("pengumuman.searchLabel")}
                            placeholder={t("pengumuman.searchPlaceholder")}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pg-search-input"
                        />
                    </div>
                    <div className="pg-filter-container">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                aria-pressed={kategoriFilter === cat}
                                onClick={() => setKategoriFilter(cat)}
                                className={`pg-filter-btn ${kategoriFilter === cat ? "active" : ""}`}
                            >
                                {t(cat === "Semua" ? "pengumuman.cat.all" : `pengumuman.cat.${cat}`)}
                            </button>
                        ))}
                    </div>
                </div>

                {renderContent()}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Pengumuman;
