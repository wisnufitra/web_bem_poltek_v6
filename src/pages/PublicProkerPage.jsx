import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, where, limit } from 'firebase/firestore';
import { ClipboardList, Calendar, Users, Search, ChevronLeft, ChevronRight, X, FileText, CheckCircle2, AlertTriangle, Lightbulb, BookOpen } from 'lucide-react';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { styleSheet } from './PublicProkerPage.styles';

// --- KONSTANTA ---
// Nilai filter cocok dengan data di basis data (bahasa Indonesia); label status diterjemahkan lewat STATUS_KEYS.
const kementerianOptions = ["Pengurus Harian", "Inspektorat Jenderal", "Sekretariat Jenderal", "Kementerian Keuangan", "Kementerian Dalam Negeri", "Kementerian Luar Negeri", "Kementerian Pemuda dan Olahraga (PORA)", "Kementerian PSDM", "Kementerian Komunikasi dan Informasi (KOMINFO)", "Kementerian Ekonomi Kreatif"];
const statusOptions = ["Perencanaan", "Sedang Berjalan", "Selesai", "Dibatalkan"];
const STATUS_KEYS = { "Perencanaan": 'disclosure.statusPlanning', "Sedang Berjalan": 'disclosure.prokerStatusOngoing', "Selesai": 'disclosure.statusDone', "Dibatalkan": 'disclosure.statusCancelled' };
const ITEMS_PER_PAGE = 6; // Menampilkan 6 item per halaman agar grid rapi
// Tanggal "YYYY-MM-DD" diparse sebagai tengah malam lokal (bukan UTC) agar tidak bergeser sehari di zona waktu lain.
const parseTanggal = (v) => { const d = new Date(String(v).length === 10 ? v + 'T00:00:00' : v); return Number.isNaN(d.getTime()) ? null : d; };

// --- SUB-COMPONENTS ---
const EmptyState = ({ text, subtext }) => (
    <div className="empty-state">
        <div className="empty-icon-bg"><ClipboardList size={40} aria-hidden="true" /></div>
        <h3 className="empty-state-text">{text}</h3>
        <p className="empty-state-subtext">{subtext}</p>
    </div>
);

const DetailModal = ({ proker, onClose }) => {
    const { t, formatDate, formatNumber } = useI18n();
    // Esc menutup dan halaman di belakang modal tidak ikut tergulir
    useModalBehavior(!!proker, onClose);
    if (!proker) return null;
    const renderText = (text) => text ? text.split('\n').map((str, i) => <p key={i}>{str}</p>) : <p className="text-muted italic">{t('disclosure.prokerNoData')}</p>;
    const statusText = (s) => (STATUS_KEYS[s] ? t(STATUS_KEYS[s]) : s);
    const tanggal = proker.tanggalPelaksanaan ? parseTanggal(proker.tanggalPelaksanaan) : null;

    // Helper untuk warna status
    const getStatusClass = (status) => {
        const s = (status || '').toLowerCase();
        if(s === 'selesai') return 'status-success';
        if(s === 'sedang berjalan') return 'status-blue';
        if(s === 'dibatalkan') return 'status-red';
        return 'status-gray';
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="detail-modal" role="dialog" aria-modal="true" aria-label={t('disclosure.prokerDetailAria', { name: proker.namaProgram || '' })} onClick={e => e.stopPropagation()}>
                {/* Header Modal */}
                <div className="dm-header">
                    <div className="dm-header-left">
                        <div className="dm-badges">
                            <span className="badge-dept">{proker.kementerianPelaksana}</span>
                            <span className="badge-periode">{proker.periode || '-'}</span>
                        </div>
                        <h2 className="dm-title">{proker.namaProgram}</h2>
                    </div>
                    <button type="button" onClick={onClose} className="dm-close-btn" title={t('common.close')} aria-label={t('disclosure.prokerCloseAria')}><X size={24}/></button>
                </div>

                {/* Content Scrollable */}
                <div className="dm-content">
                    {/* Ringkasan Data */}
                    <div className="dm-summary-card">
                        <div className="dm-stat">
                            <span className="dm-label">{t('disclosure.prokerCurrentStatus')}</span>
                            <span className={`status-pill ${getStatusClass(proker.statusProker)}`}>{statusText(proker.statusProker)}</span>
                        </div>
                        <div className="dm-stat border-l">
                            <span className="dm-label">{t('disclosure.prokerDate')}</span>
                            <div className="dm-value flex-center"><Calendar size={14} aria-hidden="true"/> {tanggal ? formatDate(tanggal, { dateStyle: 'long' }) : '-'}</div>
                        </div>
                        <div className="dm-stat border-l">
                            <span className="dm-label">{t('disclosure.prokerParticipants')}</span>
                            <div className="dm-value flex-center"><Users size={14} aria-hidden="true"/> {t('disclosure.prokerPeople', { n: proker.jumlahPesertaRealisasi || 0 })}</div>
                        </div>
                    </div>

                    <div className="dm-grid">
                        {/* Kolom Kiri */}
                        <div className="dm-left">
                            <div className="dm-section">
                                <h3 className="dm-section-title"><FileText size={18} className="text-slate-500" aria-hidden="true"/> {t('disclosure.prokerDescription')}</h3>
                                <div className="dm-text-box">
                                    {renderText(proker.detailPelaksanaan || proker.deskripsiSingkat)}
                                </div>
                            </div>

                            <div className="dm-section">
                                <h3 className="dm-section-title"><CheckCircle2 size={18} className="text-emerald-600" aria-hidden="true"/> {t('disclosure.prokerAchievements')}</h3>
                                <div className="dm-text-box success-bg">
                                    {proker.capaianKualitatif ? renderText(proker.capaianKualitatif) : (
                                        <div className="progress-display">
                                            <span>{t('disclosure.prokerAttendanceRate')}</span>
                                            <strong>{proker.targetPeserta > 0 ? formatNumber(((proker.jumlahPesertaRealisasi || 0)/proker.targetPeserta)*100, {maximumFractionDigits: 1}) : 0}%</strong>
                                            <small>{t('disclosure.prokerTarget', { n: proker.targetPeserta || 0 })}</small>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Kolom Kanan */}
                        <div className="dm-right">
                            <div className="dm-section">
                                <h3 className="dm-section-title"><AlertTriangle size={18} className="text-amber-500" aria-hidden="true"/> {t('disclosure.prokerObstacles')}</h3>
                                <div className="dm-text-box warning-bg">
                                    {renderText(proker.kendala)}
                                </div>
                            </div>

                            <div className="dm-section">
                                <h3 className="dm-section-title"><Lightbulb size={18} className="text-blue-500" aria-hidden="true"/> {t('disclosure.prokerEvaluation')}</h3>
                                <div className="saran-wrapper">
                                    <div className="saran-card">
                                        <strong className="saran-label">{t('disclosure.prokerAdviceGeneral')}</strong>
                                        <div className="saran-text">{renderText(proker.saranUmum)}</div>
                                    </div>
                                    <div className="saran-card mt-3">
                                        <strong className="saran-label">{t('disclosure.prokerAdviceTechnical')}</strong>
                                        <div className="saran-text">{renderText(proker.saranKhusus)}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Modal */}
                <div className="dm-footer">
                    {proker.linkLPJ && (
                        <a href={safeHref(proker.linkLPJ)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                            <BookOpen size={16} aria-hidden="true"/> {t('disclosure.prokerViewLpj')}
                        </a>
                    )}
                    <button type="button" onClick={onClose} className="btn btn-secondary">{t('common.close')}</button>
                </div>
            </div>
        </div>
    );
};

const PublicProkerPage = () => {
    const { t, formatDate } = useI18n();
    const [prokerList, setProkerList] = useState([]);
    const [loading, setLoading] = useState(true);
    // Galat pemuatan ditampilkan sebagai galat, bukan sebagai "data tidak ditemukan".
    const [loadError, setLoadError] = useState(false);
    const [filters, setFilters] = useState({ kementerian: 'Semua Kementerian', status: 'Semua Status', periode: 'Semua Periode', searchText: '' });
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedProker, setSelectedProker] = useState(null);

    useEffect(() => {
        const styleTag = createStyleElement(); styleTag.innerHTML = styleSheet; styleTag.id = 'public-proker-style'; document.head.appendChild(styleTag);

        // Query untuk mengambil data (pastikan index Firestore sudah dibuat jika error)
        const qProker = query(collection(db, "program_kerja"), where("createdAt", "!=", null), orderBy("createdAt", "desc"), limit(300));

        const unsubProker = onSnapshot(qProker, snapshot => {
            setProkerList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoadError(false);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching data: ", error);
            setLoadError(true);
            setLoading(false);
        });

        return () => { unsubProker(); document.getElementById('public-proker-style')?.remove(); };
    }, []);

    // Pilihan periode: periode dasar + periode yang benar-benar ada di data (tahun baru muncul otomatis)
    const periodeOptions = useMemo(() => {
        // Hanya periode yang benar-benar ada di data (dulu ditambah daftar tahun yang dikunci di kode), terbaru di atas.
        const set = new Set();
        prokerList.forEach(p => { if (p.periode) set.add(String(p.periode)); });
        return ["Semua Periode", ...Array.from(set).sort().reverse()];
    }, [prokerList]);

    const filteredProkerList = useMemo(() => {
        let list = prokerList;
        if (filters.kementerian !== 'Semua Kementerian') list = list.filter(item => item.kementerianPelaksana === filters.kementerian);
        if (filters.status !== 'Semua Status') list = list.filter(item => item.statusProker === filters.status);
        if (filters.periode !== 'Semua Periode') list = list.filter(item => item.periode === filters.periode);
        if (filters.searchText) {
            const lower = filters.searchText.trim().toLowerCase();
            list = list.filter(item => item.namaProgram?.toLowerCase().includes(lower) || item.deskripsiSingkat?.toLowerCase().includes(lower));
        }
        return list;
    }, [prokerList, filters]);

    const totalPages = Math.ceil(filteredProkerList.length / ITEMS_PER_PAGE);
    const currentProkers = filteredProkerList.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

    const handlePageChange = (p) => {
        if(p > 0 && p <= totalPages) {
            setCurrentPage(p);
            window.scrollTo({ top: 300, behavior: 'smooth' }); // Scroll halus ke awal list
        }
    };

    // Helper status class untuk card utama
    const getCardStatusClass = (status) => {
        const s = (status || '').toLowerCase();
        if(s.includes('selesai')) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
        if(s.includes('jalan')) return 'text-blue-600 bg-blue-50 border-blue-100';
        if(s.includes('batal')) return 'text-red-600 bg-red-50 border-red-100';
        return 'text-slate-500 bg-slate-100 border-slate-200';
    };

    return (
        <div className="public-page-wrapper">
            {selectedProker && <DetailModal proker={selectedProker} onClose={() => setSelectedProker(null)} />}

            {/* HERO SECTION */}
            <header className="hero-header">
                <div className="hero-content">
                    <h1 className="hero-title">{t('disclosure.prokerTitle')}</h1>
                    <p className="hero-subtitle">{t('disclosure.prokerSubtitle')}</p>
                </div>
            </header>

            <main className="main-container">
                {/* FILTER BAR */}
                <div className="filter-card">
                    <div className="search-section">
                        <Search className="search-icon" size={20} aria-hidden="true"/>
                        <input maxLength={300}
                            type="text"
                            aria-label={t('disclosure.prokerSearchLabel')} className="search-input"
                            placeholder={t('disclosure.prokerSearchPlaceholder')}
                            value={filters.searchText}
                            onChange={e => {setFilters(p=>({...p, searchText:e.target.value})); setCurrentPage(1);}}
                        />
                    </div>
                    <div className="filter-actions">
                        <div className="select-wrapper">
                            <select aria-label={t('disclosure.prokerPeriodLabel')} value={filters.periode} onChange={e => {setFilters(p=>({...p, periode:e.target.value})); setCurrentPage(1);}}>
                                {periodeOptions.map(o => <option key={o} value={o}>{o === 'Semua Periode' ? t('disclosure.prokerAllPeriods') : o}</option>)}
                            </select>
                        </div>
                        <div className="select-wrapper flex-grow">
                            <select aria-label={t('disclosure.prokerMinistryLabel')} value={filters.kementerian} onChange={e => {setFilters(p=>({...p, kementerian:e.target.value})); setCurrentPage(1);}}>
                                {['Semua Kementerian', ...kementerianOptions].map(o => <option key={o} value={o}>{o === 'Semua Kementerian' ? t('disclosure.prokerAllMinistries') : o}</option>)}
                            </select>
                        </div>
                        <div className="select-wrapper">
                            <select aria-label={t('disclosure.prokerStatusLabel')} value={filters.status} onChange={e => {setFilters(p=>({...p, status:e.target.value})); setCurrentPage(1);}}>
                                {['Semua Status', ...statusOptions].map(o => <option key={o} value={o}>{o === 'Semua Status' ? t('disclosure.prokerAllStatuses') : t(STATUS_KEYS[o])}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {/* CONTENT LIST */}
                <div className="content-area">
                    <div className="list-info">
                        <strong>{filteredProkerList.length}</strong> {t('disclosure.prokerFound')}
                        {filters.searchText && <span> {t('disclosure.prokerForSearch', { q: filters.searchText })}</span>}
                    </div>

                    {loading ? (
                        <div className="loading-state" role="status">{t('disclosure.prokerLoading')}</div>
                    ) : loadError ? (
                        <div role="alert"><EmptyState text={t('disclosure.prokerErrorTitle')} subtext={t('disclosure.errorDesc')}/></div>
                    ) : (
                        currentProkers.length > 0 ? (
                            <div className="proker-grid">
                                {currentProkers.map(item => (
                                    <div key={item.id} className="proker-card" onClick={() => setSelectedProker(item)}>
                                        <div className="card-top">
                                            <div className="card-badges">
                                                <span className={`status-badge-sm ${getCardStatusClass(item.statusProker)}`}>{STATUS_KEYS[item.statusProker] ? t(STATUS_KEYS[item.statusProker]) : item.statusProker}</span>
                                                <span className="periode-badge-sm">{item.periode || '-'}</span>
                                            </div>
                                            <h3 className="card-title">{item.namaProgram}</h3>
                                            <div className="card-dept">{item.kementerianPelaksana}</div>
                                            <p className="card-desc">{item.deskripsiSingkat || t('disclosure.prokerNoDescription')}</p>
                                        </div>
                                        <div className="card-bottom">
                                            <div className="card-meta">
                                                <span><Calendar size={14} aria-hidden="true"/> {item.tanggalPelaksanaan && parseTanggal(item.tanggalPelaksanaan) ? formatDate(parseTanggal(item.tanggalPelaksanaan), {day:'numeric', month:'short', year:'numeric'}) : t('disclosure.prokerNotScheduled')}</span>
                                            </div>
                                            <button type="button" className="btn-detail" aria-label={t('disclosure.prokerViewDetailAria', { name: item.namaProgram || '' })}>{t('disclosure.prokerDetail')} <ChevronRight size={14} aria-hidden="true"/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                text={t('disclosure.prokerEmptyTitle')}
                                subtext={prokerList.length === 0 ? t('disclosure.prokerEmptyNone') : t('disclosure.prokerEmptyFilter')}
                            />
                        )
                    )}

                    {/* PAGINATION */}
                    {totalPages > 1 && (
                        <div className="pagination-wrapper">
                            <button type="button" className="page-btn" disabled={currentPage===1} onClick={()=>handlePageChange(currentPage-1)}>
                                <ChevronLeft size={18} aria-hidden="true"/> {t('disclosure.previous')}
                            </button>
                            <span className="page-info">{t('disclosure.prokerPageWord')} <strong>{currentPage}</strong> {t('disclosure.prokerOf')} {totalPages}</span>
                            <button type="button" className="page-btn" disabled={currentPage===totalPages} onClick={()=>handlePageChange(currentPage+1)}>
                                {t('disclosure.prokerNextAlt')} <ChevronRight size={18} aria-hidden="true"/>
                            </button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default PublicProkerPage;
