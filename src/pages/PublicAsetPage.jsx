import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { db } from '../firebase/firebaseConfig';
import { collection, query, where, orderBy, getDocs, limit, startAfter } from 'firebase/firestore';
import { Box, Search, Filter, MapPin, Package, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';

import './PublicAsetPage.css';

// --- UTILITY FUNCTIONS ---
const getInitials = (name = '') => {
    const words = name.split(' ').filter(Boolean);
    if (words.length > 1) {
        return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

const tahunPerolehan = (tanggal) => {
    if (!tanggal) return '-';
    const y = new Date(tanggal + 'T00:00:00').getFullYear();
    return Number.isNaN(y) ? '-' : y;
};

const EmptyState = ({ text, subtext }) => (
    <div className="empty-state">
        <Box size={48} aria-hidden="true" />
        <p className="empty-state-text">{text}</p>
        <p className="empty-state-subtext">{subtext}</p>
    </div>
);

// --- KONSTANTA ---
const ASSETS_PER_PAGE = 9;
// Nilai di basis data tetap bahasa Indonesia; label tampilannya mengikuti bahasa halaman.
const statusKondisiOptions = ["Baik", "Perlu Perbaikan", "Rusak"];
const CONDITION_KEYS = { "Baik": 'disclosure.condGood', "Perlu Perbaikan": 'disclosure.condRepair', "Rusak": 'disclosure.condBroken' };
const LOAN_STATUS_KEYS = { "Tersedia": 'disclosure.loanAvailable', "Dipinjam": 'disclosure.loanBorrowed' };
const dapatDipinjamkanOptions = [
    { labelKey: 'disclosure.assetBorrowableOption', value: 'Ya' },
    { labelKey: 'disclosure.assetNotLent', value: 'Tidak' }
];

// --- MAIN COMPONENT ---
const PublicAsetPage = () => {
    const { t } = useI18n();
    const [assetList, setAssetList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ searchTerm: '', kondisi: 'Semua', lokasi: 'Semua', dapatDipinjamkan: 'Semua' });

    // STATE PAGINASI
    const [lastVisible, setLastVisible] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [isInitialLoad, setIsInitialLoad] = useState(true);
    // Galat pemuatan (izin ditolak / indeks belum ada / jaringan) dilaporkan jujur, bukan disamarkan sebagai "aset tidak ditemukan".
    const [loadError, setLoadError] = useState(null);
    // Daftar lokasi dikumpulkan lintas pemuatan: bila dihitung dari daftar yang tampil saja, memilih satu lokasi
    // membuat pilihan lokasi lain lenyap dari dropdown.
    const [knownLocations, setKnownLocations] = useState([]);
    // Penanda permintaan terbaru: respons lama (filter sebelumnya) tidak boleh menimpa hasil filter yang baru.
    const requestSeq = useRef(0);

    // useCallback untuk fungsi fetching aset dari Firestore
    const fetchAssets = useCallback(async (startAfterDoc, currentFilters) => {
        const mySeq = ++requestSeq.current;
        setLoading(true);
        setLoadError(null);

        // 1. Definisikan Base Query (Filter isPublic == true)
        let baseQuery = query(
            collection(db, "inventaris_aset"),
            where("isPublic", "==", true),
            orderBy("createdAt", "desc")
        );

        // 2. Terapkan Filter Firestore (hanya yang didukung oleh indeks)
        if (currentFilters.kondisi !== 'Semua') {
            baseQuery = query(baseQuery, where("statusKondisi", "==", currentFilters.kondisi));
        }
        if (currentFilters.lokasi !== 'Semua') {
            // Perlu diperhatikan: Lokasi harus di-query di sini. Pastikan indeks sudah ada.
            baseQuery = query(baseQuery, where("lokasiPenyimpanan", "==", currentFilters.lokasi));
        }
        if (currentFilters.dapatDipinjamkan !== 'Semua') {
            const isFilterTrue = currentFilters.dapatDipinjamkan === 'Ya';
            baseQuery = query(baseQuery, where("dapatDipinjamkan", "==", isFilterTrue));
        }

        // 3. Terapkan Paginasi dan Batasan
        let pageQuery = baseQuery;
        if (startAfterDoc) {
            pageQuery = query(pageQuery, startAfter(startAfterDoc));
        }
        pageQuery = query(pageQuery, limit(ASSETS_PER_PAGE));

        try {
            const snapshot = await getDocs(pageQuery);
            if (mySeq !== requestSeq.current) return; // sudah digantikan permintaan yang lebih baru

            const newAssets = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            const isLastPage = snapshot.docs.length < ASSETS_PER_PAGE;

            setAssetList(prevList => startAfterDoc ? [...prevList, ...newAssets] : newAssets);
            setKnownLocations(prev => {
                const next = new Set(prev);
                newAssets.forEach(a => { if (a.lokasiPenyimpanan) next.add(a.lokasiPenyimpanan); });
                return next.size === prev.length ? prev : Array.from(next).sort((a, b) => a.localeCompare(b, 'id'));
            });

            setLastVisible(snapshot.docs[snapshot.docs.length - 1] || null);
            setHasMore(!isLastPage);
            setIsInitialLoad(false);
            setLoading(false);

        } catch (error) {
            if (mySeq !== requestSeq.current) return;
            console.error("Gagal mengambil aset:", error);
            setLoadError(error && error.code ? error.code : 'unknown');
            // Menonaktifkan hasMore jika terjadi kesalahan
            setHasMore(false);
            setIsInitialLoad(false);
            setLoading(false);
        }
    }, []);

    // Effect untuk muatan awal dan ketika filter KUNCI (kondisi/lokasi/dapatDipinjamkan) berubah
    useEffect(() => {
        // Atur ulang state dan muat ulang data dari awal
        setAssetList([]);
        setLastVisible(null);
        setHasMore(true);
        setIsInitialLoad(true); // Set true untuk menampilkan loading penuh

        // Panggil fetchAssets tanpa startAfterDoc
        fetchAssets(null, filters);

        // Catatan: Asumsikan CSS sudah diimpor secara eksternal (PublicAsetPage.css)
    // Hanya kunci filter yang memicu muat ulang; objek filters utuh (termasuk pencarian) tidak boleh ikut agar tidak query tiap ketikan
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters.kondisi, filters.lokasi, filters.dapatDipinjamkan, fetchAssets]);

    // Handler untuk tombol "Muat Lebih Banyak"
    const handleLoadMore = () => {
        if (!loading && hasMore && lastVisible) {
            fetchAssets(lastVisible, filters);
        }
    };

    // Data Lokasi yang tersedia (dikumpulkan dari semua aset yang pernah dimuat; lokasi terpilih selalu ikut)
    const availableLocations = useMemo(() => {
        const set = new Set(knownLocations);
        if (filters.lokasi !== 'Semua') set.add(filters.lokasi);
        return ['Semua', ...Array.from(set)];
    }, [knownLocations, filters.lokasi]);

    // Filtering di sisi klien (untuk searchTerm)
    const filteredBySearch = useMemo(() => {
        if (!filters.searchTerm) return assetList;

        const searchTermLower = filters.searchTerm.trim().toLowerCase();
        return assetList.filter(item => {
            return String(item.namaAset || '').toLowerCase().includes(searchTermLower) ||
                   (item.kodeAset && String(item.kodeAset).toLowerCase().includes(searchTermLower));
        });
    }, [assetList, filters.searchTerm]);

    const pesanGalat = loadError === 'permission-denied'
        ? t('disclosure.assetErrDenied')
        : loadError === 'failed-precondition'
            ? t('disclosure.assetErrIndex')
            : loadError === 'resource-exhausted'
                ? t('disclosure.assetErrQuota')
                : t('disclosure.assetErrGeneric');

    const displayList = filteredBySearch;

    return (
        <div className="public-page-wrapper">
            <header className="page-header">
                <div className="header-content-wrapper">
                    <Box size={40} className="header-icon" aria-hidden="true"/>
                    <div>
                        <h1 className="page-title">{t('disclosure.assetTitle')}</h1>
                        <p className="page-subtitle">{t('disclosure.assetSubtitle')}</p>
                    </div>
                </div>
            </header>

            <main className="public-page-content">
                <div className="card filter-card">
                    <div className="input-with-icon search-bar">
                        <Search size={18} aria-hidden="true" />
                        <input maxLength={300}
                            type="text"
                            aria-label={t('disclosure.assetSearchLabel')}
                            placeholder={t('disclosure.assetSearchPlaceholder')}
                            className="input"
                            value={filters.searchTerm}
                            onChange={e => setFilters(p => ({...p, searchTerm: e.target.value}))}
                        />
                    </div>
                    <div className="filter-controls">
                        {/* Filter Kondisi */}
                        <div className="input-with-icon">
                            <Filter size={16} aria-hidden="true"/>
                            <select className="input input-select" aria-label={t('disclosure.assetConditionLabel')} value={filters.kondisi} onChange={e => setFilters(p => ({...p, kondisi: e.target.value}))}>
                                <option value="Semua">{t('disclosure.assetAllConditions')}</option>
                                {statusKondisiOptions.map(opt => <option key={opt} value={opt}>{t(CONDITION_KEYS[opt])}</option>)}
                            </select>
                        </div>

                        {/* Filter Lokasi */}
                        <div className="input-with-icon">
                            <MapPin size={16} aria-hidden="true"/>
                            <select className="input input-select" aria-label={t('disclosure.assetLocationLabel')} value={filters.lokasi} onChange={e => setFilters(p => ({...p, lokasi: e.target.value}))}>
                                <option value="Semua">{t('disclosure.assetAllLocations')}</option>
                                {availableLocations.map(loc => loc !== 'Semua' && <option key={loc} value={loc}>{loc}</option>)}
                            </select>
                        </div>

                        {/* FILTER BARU: DAPAT DIPINJAMKAN */}
                        <div className="input-with-icon">
                            <Filter size={16} aria-hidden="true"/>
                            <select className="input input-select" aria-label={t('disclosure.assetBorrowLabel')} value={filters.dapatDipinjamkan} onChange={e => setFilters(p => ({...p, dapatDipinjamkan: e.target.value}))}>
                                <option value="Semua">{t('disclosure.assetBorrowAvailability')}</option>
                                {dapatDipinjamkanOptions.map(opt => <option key={opt.value} value={opt.value}>{t(opt.labelKey)}</option>)}
                            </select>
                        </div>

                    </div>
                </div>

                <div className="asset-grid">
                    {/* Tampilkan Loading saat pemuatan awal atau memuat lebih banyak */}
                    {isInitialLoad && loading ? <p className="loading-text" role="status">{t('disclosure.assetLoading')}</p> :

                    loadError && assetList.length === 0 ? (
                        <div className="empty-state" role="alert">
                            <Box size={48} aria-hidden="true" />
                            <p className="empty-state-text">{t('disclosure.assetErrorTitle')}</p>
                            <p className="empty-state-subtext">{pesanGalat}</p>
                            <button type="button" className="button button-primary" style={{ marginTop: 16 }} onClick={() => fetchAssets(null, filters)}>{t('common.retry')}</button>
                        </div>
                    ) :

                    displayList.length > 0 ? displayList.map(item => {
                        const initials = getInitials(item.namaAset);

                        // BARU: Tentukan badge Status Pinjam Global
                        const isBorrowable = item.dapatDipinjamkan === true || item.dapatDipinjamkan === undefined;

                        return (
                            <Link to={`/keterbukaan-informasi/inventaris/${item.id}`} key={item.id} className="card asset-card">
                                <div className="asset-card-image">
                                    {item.images && item.images[0] ? (
                                        <img loading="lazy" decoding="async" src={item.images[0]} alt={item.namaAset} />
                                    ) : (
                                        <div className="image-placeholder">
                                            <span className="initials-placeholder">{initials}</span>
                                        </div>
                                    )}
                                    <div className="asset-card-badges">
                                        {/* Status Global Pinjam (BARU) */}
                                        <span className={`status-badge status-${isBorrowable ? 'diperbolehkan' : 'dilarang'}`}>
                                            {isBorrowable ? t('disclosure.assetCanBorrow') : t('disclosure.assetNotLent')}
                                        </span>
                                        {/* Status Kondisi */}
                                        {item.statusKondisi && <span className={`status-badge status-${item.statusKondisi.toLowerCase().replace(/\s/g, '-')}`}>{CONDITION_KEYS[item.statusKondisi] ? t(CONDITION_KEYS[item.statusKondisi]) : item.statusKondisi}</span>}
                                        {/* Status Peminjaman Saat Ini */}
                                        {item.statusPeminjaman && <span className={`status-badge status-${item.statusPeminjaman.toLowerCase()}`}>{LOAN_STATUS_KEYS[item.statusPeminjaman] ? t(LOAN_STATUS_KEYS[item.statusPeminjaman]) : item.statusPeminjaman}</span>}
                                    </div>
                                </div>
                                <div className="asset-card-content">
                                    <h3>{item.namaAset}</h3>
                                    <p className="asset-code">{item.kodeAset || t('disclosure.assetNoCode')}</p>
                                    <ul className="asset-details">
                                        <li><MapPin size={16} aria-hidden="true"/> <span>{item.lokasiPenyimpanan || t('disclosure.assetUnknown')}</span></li>
                                        {/* TAMPILKAN JUMLAH ASET (BARU) */}
                                        <li className="asset-quantity"><Package size={16} aria-hidden="true"/> <span>{t('disclosure.assetUnits', { n: item.jumlahAset || 1 })}</span></li>
                                        <li><Calendar size={16} aria-hidden="true"/> <span>{tahunPerolehan(item.tanggalPerolehan)} ({item.tipePerolehan || '-'})</span></li>
                                    </ul>
                                </div>
                            </Link>
                        )
                    }) : <EmptyState text={t('disclosure.assetNotFoundTitle')} subtext={t('disclosure.assetNotFoundDesc')}/>
                    }

                    {/* Tampilkan indikator loading untuk Muat Lebih Banyak */}
                    {!isInitialLoad && loading && <p className="loading-text loading-more" role="status">{t('disclosure.assetLoadingMore')}</p>}
                </div>

                {loadError && assetList.length > 0 && (
                    <p className="search-hint" role="alert">{pesanGalat}</p>
                )}

                {/* Pencarian hanya menyaring aset yang sudah dimuat; beri tahu pengguna bila masih ada halaman lain */}
                {filters.searchTerm && hasMore && !loading && (
                    <p className="search-hint">{t('disclosure.assetSearchHint')}</p>
                )}

                {/* Tombol Muat Lebih Banyak */}
                {hasMore && !loading && (
                    <div className="load-more-container">
                        <button
                            type="button"
                            onClick={handleLoadMore}
                            className="button button-primary"
                            disabled={loading}
                        >
                            {t('disclosure.assetLoadMore', { n: ASSETS_PER_PAGE })}
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
};

export default PublicAsetPage;
