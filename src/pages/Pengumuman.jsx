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
    Sparkles,
    CheckCheck,
    Clock,
    Bell,
} from "lucide-react";
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './Pengumuman.styles';
import { isPengumumanTampil, umumkanPengumumanDibaca, subscribePengumumanDibaca, hariKalenderSejak, pengumumanExpiresMs } from '../utils/pengumumanFeed';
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

const kelompokUmur = (hari) => (hari === null || hari > 30 ? "older" : hari <= 7 ? "week" : "month");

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
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [marking, setMarking] = useState(false);
    const now = useMemo(() => Date.now(), [rawDocs]); // eslint-disable-line react-hooks/exhaustive-deps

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

    const readIds = useMemo(() => profil?.read_pengumuman_bem || [], [profil]);
    // Tombol "Belum dibaca" hanya ada untuk yang login; sesudah logout saringannya tidak boleh tertinggal.
    const saringBelumDibaca = unreadOnly && hasProfil;

    // Pengumuman yang dibaca lewat lonceng notifikasi ikut ditandai di halaman ini.
    useEffect(() => subscribePengumumanDibaca((id) => {
        setProfil((prev) => (!prev || (prev.read_pengumuman_bem || []).includes(id)
            ? prev
            : { ...prev, read_pengumuman_bem: [...(prev.read_pengumuman_bem || []), id] }));
    }), []);

    const filteredList = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return pengumumanList
            .filter((item) => kategoriFilter === "Semua" || getKategoriKey(item.kategori) === kategoriFilter)
            // Kartu yang sedang dibuka tetap ada walau baru saja ditandai dibaca, supaya sempat dibaca.
            .filter((item) => !saringBelumDibaca || item.id === expandedId || !readIds.includes(item.id))
            .filter((item) => {
                if (!term) return true;
                return (
                    (item.judul || "").toLowerCase().includes(term) ||
                    (item.isi || "").toLowerCase().includes(term)
                );
            });
    }, [pengumumanList, kategoriFilter, searchTerm, saringBelumDibaca, readIds, expandedId]);

    const hasActiveFilter = kategoriFilter !== "Semua" || searchTerm.trim() !== "" || saringBelumDibaca;

    // Hitungan per kategori (untuk lencana pada tombol filter) dan ringkasan di kepala halaman.
    const counts = useMemo(() => {
        const c = { Semua: pengumumanList.length, info: 0, penting: 0, sukses: 0, peringatan: 0 };
        pengumumanList.forEach((item) => { c[getKategoriKey(item.kategori)] += 1; });
        return c;
    }, [pengumumanList]);
    const unreadIds = useMemo(() => (hasProfil ? pengumumanList.filter((i) => !readIds.includes(i.id)).map((i) => i.id) : []), [pengumumanList, readIds, hasProfil]);

    // Sorotan: pengumuman penting/peringatan terbaru, hanya saat tidak sedang memfilter.
    const featured = useMemo(() => (hasActiveFilter ? null : filteredList.find((i) => ["penting", "peringatan"].includes(i.kategori)) || null), [filteredList, hasActiveFilter]);
    const groups = useMemo(() => {
        const g = { week: [], month: [], older: [] };
        filteredList.filter((i) => i !== featured).forEach((item) => g[kelompokUmur(hariKalenderSejak(item.createdAt, now))].push(item));
        return g;
    }, [filteredList, featured, now]);

    const handleToggleExpand = async (item) => {
        const isNowExpanding = expandedId !== item.id;
        setExpandedId(isNowExpanding ? item.id : null);

        if (isNowExpanding && user && !readIds.includes(item.id)) {
            try {
                await updateDoc(doc(db, "users", user.uid), {
                    read_pengumuman_bem: arrayUnion(item.id),
                });
                umumkanPengumumanDibaca(item.id);
            } catch (err) {
                console.error("Gagal menandai pengumuman sebagai dibaca:", err);
            }
        }
    };

    const handleMarkAllRead = async () => {
        if (!user || marking || unreadIds.length === 0) return;
        setMarking(true);
        try {
            await updateDoc(doc(db, "users", user.uid), { read_pengumuman_bem: arrayUnion(...unreadIds) });
            unreadIds.forEach((id) => umumkanPengumumanDibaca(id));
        } catch (err) {
            console.error("Gagal menandai semua pengumuman sebagai dibaca:", err);
        } finally {
            setMarking(false);
        }
    };

    const relatif = (item) => {
        const hari = hariKalenderSejak(item.createdAt, now);
        if (hari === null) return tanggal(item.createdAt);
        if (hari === 0) return t("pengumuman.rel.today");
        if (hari === 1) return t("pengumuman.rel.yesterday");
        if (hari < 7) return t("pengumuman.rel.days", { n: hari });
        return tanggal(item.createdAt);
    };

    const handleCardClick = (item) => {
        // Menyeret untuk menyalin teks jangan ikut membuka/menutup kartu.
        if (window.getSelection?.()?.toString()) return;
        handleToggleExpand(item);
    };

    const resetFilters = () => {
        setKategoriFilter("Semua");
        setSearchTerm("");
        setUnreadOnly(false);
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

        const renderCard = (item, isFeatured = false) => {
            const { color, Icon } = getKategoriConfig(item.kategori);
            const label = t(`pengumuman.cat.${getKategoriKey(item.kategori)}`);
            const isExpanded = expandedId === item.id;
            // Tamu tidak punya catatan "sudah dibaca", jadi penandanya hanya untuk yang login.
            const isUnread = hasProfil && !readIds.includes(item.id);
            const href = safeHref(item.tautan, "");
            const hari = hariKalenderSejak(item.createdAt, now);
            const batas = pengumumanExpiresMs(item.expiresAt);

            return (
                <article
                    key={item.id}
                    className={`pg-card ${isExpanded ? "expanded" : ""} ${isUnread ? "unread" : ""} ${isFeatured ? "featured" : ""}`}
                    style={{ "--acc": color }}
                    onClick={() => handleCardClick(item)}
                >
                    <div className="pg-card-top">
                        <span className="pg-badge-kategori" style={{ backgroundColor: `${color}1a`, color }}>
                            <Icon size={14} /> {label}
                        </span>
                        <span className="pg-card-flags">
                            {hari !== null && hari <= 3 && <span className="pg-badge-new"><Sparkles size={11} /> {t("pengumuman.new")}</span>}
                            {isUnread && <span className="pg-unread-dot" role="img" aria-label={t("pengumuman.unread")} title={t("pengumuman.unread")} />}
                        </span>
                    </div>

                    <h2 className="pg-card-title">{item.judul}</h2>

                    <p className="pg-card-desc" id={`pg-isi-${item.id}`}>
                        {isExpanded ? item.isi : truncate(item.isi, isFeatured ? 260 : 150)}
                    </p>

                    <div className="pg-card-meta">
                        <span className="pg-meta-text">
                            <Calendar size={12} /> {relatif(item)}
                        </span>
                        {batas !== null && (
                            <span className="pg-meta-text pg-meta-expiry">
                                <Clock size={12} /> {t("pengumuman.validUntil", { date: tanggal(batas) })}
                            </span>
                        )}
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
        };

        return (
            <div className="pg-fade-in">
                {featured && (
                    <section className="pg-featured-wrap" aria-label={t("pengumuman.featured")}>
                        <div className="pg-section-label"><Sparkles size={14} /> {t("pengumuman.featured")}</div>
                        {renderCard(featured, true)}
                    </section>
                )}
                {["week", "month", "older"].map((k) => groups[k].length > 0 && (
                    <section key={k} className="pg-group">
                        <h3 className="pg-group-title">{t(`pengumuman.group.${k}`)} <span>{groups[k].length}</span></h3>
                        <div className="pg-grid">{groups[k].map((item) => renderCard(item))}</div>
                    </section>
                ))}
            </div>
        );
    };

    return (
        <div className="pg-page-wrapper">
            <header className="page-header-premium">
                <span className="pg-hero-blob b1" aria-hidden="true" />
                <span className="pg-hero-blob b2" aria-hidden="true" />
                <div className="header-content-wrapper">
                    <div className="header-icon-box">
                        <Megaphone size={40} />
                    </div>
                    <h1 className="page-title">{t("pengumuman.title")}</h1>
                    <p className="page-subtitle">
                        {t("pengumuman.subtitle")}
                    </p>
                    {authChecked && !loading && !loadError && (
                        <div className="pg-stats">
                            <div className="pg-stat"><strong>{pengumumanList.length}</strong><span>{t("pengumuman.stat.total")}</span></div>
                            {hasProfil && <div className="pg-stat"><strong>{unreadIds.length}</strong><span>{t("pengumuman.stat.unread")}</span></div>}
                            <div className="pg-stat"><strong>{counts.penting + counts.peringatan}</strong><span>{t("pengumuman.stat.important")}</span></div>
                        </div>
                    )}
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
                                <span className="pg-filter-count">{counts[cat]}</span>
                            </button>
                        ))}
                        {hasProfil && (
                            <button
                                type="button"
                                aria-pressed={unreadOnly}
                                onClick={() => setUnreadOnly((v) => !v)}
                                className={`pg-filter-btn pg-filter-unread ${unreadOnly ? "active" : ""}`}
                            >
                                <Bell size={13} /> {t("pengumuman.unreadOnly")}
                                <span className="pg-filter-count">{unreadIds.length}</span>
                            </button>
                        )}
                    </div>
                    {hasProfil && unreadIds.length > 0 && (
                        <button type="button" className="pg-markall" onClick={handleMarkAllRead} disabled={marking}>
                            <CheckCheck size={15} /> {t("pengumuman.markAllRead")}
                        </button>
                    )}
                </div>

                {renderContent()}
            </main>

            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default Pengumuman;
