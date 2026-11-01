// File: src/pages/PublicTransparencyPage.jsx

// --- BAGIAN 1: SEMUA IMPORT HARUS DI SINI ---
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { Wallet, Filter, Link as LinkIcon, List, Search } from 'lucide-react';
// Import Chart.js yang baru (Harus di atas!)

import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale } from 'chart.js';

// Import CSS lokal (Harus di atas!)
import './PublicTransparencyPage.css';
import { reportSnapshotError } from '../utils/snapshotError';
import { keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import { EmptyState, GlobalSummaryCard, Pagination, ProgramDetailModal, SbmCard, StatusDistributionCard, calculateTotalRealisasi, formatPersen, formatRupiah, statusLabel } from './PublicTransparencyPage.parts';

// --- BAGIAN 2: REGISTRASI CHART.JS (Logika, bukan import) ---
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale);

// --- KONSTANTA ---
const itemsPerPage = 10; // Batas item per halaman
const ormawaOptions = [ "BEM", "MM", "DPM", "Hima EMC", "Hima Einsten.com", "Hima TKN", "UKM Kalam", "UKM Walang", "UKM Robotika", "UKM Seni", "UKM Riset", "UKM Voli", "UKM Basket", "UKM Badminton", "UKM Beladiri", "UKM Futsal", "UKM PMK" ];
const statusOptions = ["Perencanaan", "Disetujui", "Berjalan", "Selesai", "Dibatalkan", "SPJ Masuk"];
// --- MAIN COMPONENT: PublicTransparencyPage ---
const PublicTransparencyPage = () => {
    const { t, formatNumber } = useI18n();
    const [anggaranList, setAnggaranList] = useState([]);
    const [sbmData, setSbmData] = useState({ rincianSbm: [], tahun: new Date().getFullYear() });
    const [loading, setLoading] = useState(true);
    // Galat pemuatan ditampilkan apa adanya; jangan disamarkan sebagai "Rp 0 / tidak ada program".
    const [loadError, setLoadError] = useState(false);

    // --- STATE FILTER & PAGINASI BARU ---
    const [filters, setFilters] = useState({ tahun: 'Semua', ormawa: 'Semua', search: '' });
    const [currentPage, setCurrentPage] = useState(1);
    // -------------------------------------

    const [detailModal, setDetailModal] = useState({ show: false, data: null });

    const openDetailModal = useCallback((item) => setDetailModal({ show: true, data: item }), []);
    const closeDetailModal = useCallback(() => setDetailModal({ show: false, data: null }), []);

    // Fetch data and subscribe to changes
    useEffect(() => {
        // Logika CSS injection dihapus, diasumsikan dimuat via import.

        const qAnggaran = query(collection(db, "anggaran_program"), orderBy("tahun", "desc"), orderBy("namaProgram", "asc"));
        const unsubAnggaran = onSnapshot(qAnggaran, snapshot => {
            setAnggaranList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoadError(false);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/PublicTransparencyPage'); setLoadError(true); setLoading(false); });
        const qSbm = query(collection(db, "standar_biaya"), orderBy("tahun", "desc"), limit(1));
        const unsubSbm = onSnapshot(qSbm, snapshot => {
            if (!snapshot.empty) setSbmData(snapshot.docs[0].data());
        }, (error) => { reportSnapshotError(error, 'pages/PublicTransparencyPage'); });
        return () => { unsubAnggaran(); unsubSbm(); };
    }, []);

    // Reset halaman ke 1 setiap kali filter berubah
    useEffect(() => {
        setCurrentPage(1);
    }, [filters.tahun, filters.ormawa, filters.search]); // PERBARUI DEPENDENCY ARRAY INI


    // Processing data: Calculate realisasi for each item
    const processedAnggaranList = useMemo(() => anggaranList.map(item => ({
        ...item,
        calculatedRealisasi: calculateTotalRealisasi(item)
    })), [anggaranList]);

    // Filtered List (Data yang akan di-slice)
    const filteredAnggaranList = useMemo(() => {
        // PENCEGAHAN DUPLIKASI TAHUN: Konversi tahun ke String saat memfilter
        const normalizedYear = String(filters.tahun);
        const searchTerm = filters.search.toLowerCase(); // Ambil istilah pencarian

        return processedAnggaranList.filter(item => {
            // Filter 1: Tahun
            const isYearMatch = (normalizedYear === 'Semua' || String(item.tahun) === normalizedYear);

            // Filter 2: Ormawa
            const isOrmawaMatch = (filters.ormawa === 'Semua' || item.ormawa === filters.ormawa);

            // Filter 3: Pencarian Teks (BARU)
            const isSearchMatch = String(item.namaProgram || '').toLowerCase().includes(searchTerm);

            // Gabungkan semua filter
            return isYearMatch && isOrmawaMatch && isSearchMatch;
        });
    }, [processedAnggaranList, filters]);

    // Available Filters (LOGIKA UNIQUE TAHUN)
    const availableYears = useMemo(() => {
        const rawYears = anggaranList.map(item => String(item.tahun));
        const uniqueYears = Array.from(new Set(rawYears));
        uniqueYears.sort((a, b) => Number(b) - Number(a));
        return ['Semua', ...uniqueYears];
    }, [anggaranList]);

    // Logika Paginasi
    const totalPages = Math.ceil(filteredAnggaranList.length / itemsPerPage);

    const currentAnggaran = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;

        return filteredAnggaranList.slice(startIndex, endIndex);
    }, [filteredAnggaranList, currentPage]);


    // Calculate Global Rekapitulasi
    const { grandTotal: rekapGrandTotal, statusDistribution } = useMemo(() => { // TAMBAHKAN 'statusDistribution' DI DESTRUCTURE
        const dataToProcess = processedAnggaranList;

        let grandTotal = { diajukan: 0, disetujui: 0, terlaksana: 0, sisa: 0, persentaseRealisasi: 0 };

        if (!dataToProcess || dataToProcess.length === 0) {
            // PERHATIKAN: Return object HARUS SAMA
            return { grandTotal, statusDistribution: { chartData: [], totalDanaTerdistribusi: 0 } };
        }

        // --- LOGIC DISTRIBUSI STATUS PROGRAM (BARU) ---
        const distribution = statusOptions.reduce((acc, status) => { acc[status] = 0; return acc; }, {});
        let totalDanaTerdistribusi = 0;

        dataToProcess.forEach(item => {
            const disetujui = Number(item.totalAnggaran || 0);
            const terlaksana = item.calculatedRealisasi;
            const diajukan = Number(item.totalDiajukan || item.totalAnggaran || 0);

            // Perhitungan Grand Total: semua program ikut dihitung (dulu program dengan nama ormawa di luar
            // daftar tetap tampil di daftar tetapi tidak masuk ringkasan, sehingga angkanya tidak sinkron).
            grandTotal.diajukan += diajukan;
            grandTotal.disetujui += disetujui;
            grandTotal.terlaksana += terlaksana;

            // Perhitungan Distribusi Status
            const status = item.status || 'Perencanaan';
            const anggaran = Number(item.totalAnggaran || 0);
            if (distribution.hasOwnProperty(status)) {
                distribution[status] += anggaran;
                totalDanaTerdistribusi += anggaran;
            }
        });

        grandTotal.sisa = grandTotal.disetujui - grandTotal.terlaksana;
        grandTotal.persentaseRealisasi = grandTotal.disetujui > 0 ? (grandTotal.terlaksana / grandTotal.disetujui) * 100 : 0;

        const chartData = Object.keys(distribution)
            .filter(status => distribution[status] > 0)
            .map(status => ({
                status: status,
                totalAnggaran: distribution[status]
            }));
        // --- AKHIR LOGIC DISTRIBUSI STATUS PROGRAM ---

        return {
            grandTotal,
            statusDistribution: { chartData, totalDanaTerdistribusi } // RETURN DATA BARU
        };

    }, [processedAnggaranList]);


    return (
        <div className="public-page-wrapper">
            <ProgramDetailModal modalState={detailModal} closeModal={closeDetailModal} />
            <header className="page-header">
                <div className="header-content-wrapper">
                    <Wallet size={40} aria-hidden="true"/>
                    <div>
                        <h1 className="page-title">{t('disclosure.budgetTitle')}</h1>
                        <p className="page-subtitle">{t('disclosure.budgetSubtitle')}</p>
                    </div>
                </div>
            </header>
            <main className="public-page-content">
                {loading ? <p className="loading-text" role="status">{t('disclosure.budgetLoading')}</p> : loadError ? (
                    <div className="card">
                        <EmptyState text={t('disclosure.budgetErrorTitle')} subtext={t('disclosure.errorDesc')}/>
                    </div>
                ) : (
                    <>
                    {/* WRAPPER BARU */}
                        <div className="summary-section-grid">
                            <GlobalSummaryCard grandTotal={rekapGrandTotal} />
                            <StatusDistributionCard distribution={statusDistribution} /> {/* PANGGIL KOMPONEN BARU */}
                        </div>

                        {/* SBM Card */}
                        <SbmCard sbmData={sbmData} />

                        {/* Filter Card */}
                        <div className="card">
                            <h2 className="section-title">{t('disclosure.budgetFilterTitle')}</h2>
                            {/* PISAHKAN INPUT SEARCH DARI DROPDOWN AGAR TAMPIL LEBIH LUAS */}
                            <div className="filter-controls search-input-row">
                                <div className="input-with-icon" style={{ flex: 2 }}>
                                    <Search size={16} aria-hidden="true"/> {/* GANTI DENGAN IKON SEARCH */}
                                    <input maxLength={300}
                                        className="input"
                                        type="text"
                                        aria-label={t('disclosure.budgetSearchLabel')}
                                        placeholder={t('disclosure.budgetSearchPlaceholder')}
                                        value={filters.search}
                                        onChange={e => setFilters(p => ({...p, search: e.target.value}))}
                                    />
                                </div>
                            </div>
                            <div className="filter-controls dropdown-row"> {/* Beri nama kelas baru jika perlu styling terpisah */}
                                <div className="input-with-icon">
                                    <Filter size={16} aria-hidden="true"/>
                                    <select className="input" name="tahun" aria-label={t('disclosure.budgetYearLabel')} value={filters.tahun} onChange={e => setFilters(p => ({...p, tahun: e.target.value}))}>
                                        {availableYears.map(y => <option key={y} value={y}>{y === 'Semua' ? t('disclosure.allYears') : y}</option>)}
                                    </select>
                                </div>
                                <div className="input-with-icon">
                                    <Filter size={16} aria-hidden="true"/>
                                    <select className="input" name="ormawa" aria-label={t('disclosure.budgetOrgLabel')} value={filters.ormawa} onChange={e => setFilters(p => ({...p, ormawa: e.target.value}))}>
                                        <option value="Semua">{t('disclosure.allOrgs')}</option>{ormawaOptions.map(o => <option key={o} value={o}>{o}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Program List */}
                        <div className="card">
                            <h2 className="section-title">{t('disclosure.budgetListTitle', { n: formatNumber(filteredAnggaranList.length) })}</h2>
                            <div className="item-list">
                                {currentAnggaran.length > 0 ? currentAnggaran.map(item => {
                                    const serapan = item.totalAnggaran > 0 ? (item.calculatedRealisasi / item.totalAnggaran) * 100 : 0;
                                    return (
                                        <div key={item.id} className="list-item-condensed actionable-item" role="button" tabIndex={0}
                                            aria-label={t('disclosure.viewProgramDetail', { name: item.namaProgram || '' })}
                                            onClick={() => openDetailModal(item)}
                                            onKeyDown={keyActivate(() => openDetailModal(item))}>
                                            <div className="item-main-info"><strong title={item.namaProgram}>{item.namaProgram}</strong><small>{item.ormawa} • {item.tahun}</small></div>
                                            <div className="item-stats"><div><small>{t('disclosure.approvedLabel')}</small><strong>Rp {formatRupiah(item.totalAnggaran)}</strong></div><div><small>{t('disclosure.realizedLabel')}</small><strong>Rp {formatRupiah(item.calculatedRealisasi)}</strong></div></div>
                                            <div className="item-progress"><small>{formatPersen(serapan, formatNumber)}%</small><div className="progress-bar"><div className="progress-bar-fill" style={{width: `${serapan > 100 ? 100 : serapan}%`}}></div></div></div>
                                            <div className="item-status"><span className={`status-badge status-${(item.status || '').toLowerCase().replace(/\s/g, '-')}`}>{statusLabel(t, item.status)}</span>{item.linkSPJ && <a href={safeHref(item.linkSPJ)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="link-icon" aria-label={t('disclosure.openSpjAria')} title={t('disclosure.openSpjTitle')}><LinkIcon size={14} aria-hidden="true"/></a>}</div>
                                            <div className="item-actions"><List size={18} aria-hidden="true"/></div>
                                        </div>
                                    )
                                }) : <EmptyState text={t('disclosure.noProgramTitle')} subtext={t('disclosure.noProgramDesc')}/>}
                            </div>

                            {/* Paginasi Diletakkan di bawah item-list */}
                            <Pagination
                                totalPages={totalPages}
                                currentPage={currentPage}
                                onPageChange={setCurrentPage}
                            />
                        </div>
                    </>
                )}
            </main>
        </div>
    );
};

export default PublicTransparencyPage;
