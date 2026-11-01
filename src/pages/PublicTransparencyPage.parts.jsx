// Komponen pendukung untuk PublicTransparencyPage.jsx (dipindah otomatis agar berkas halaman lebih ringkas).
import { useState, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { Info, Link as LinkIcon, X, Calendar, User, Tag, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Doughnut } from 'react-chartjs-2';
import { useI18n } from '../i18n/I18nProvider';
import { useModalBehavior } from '../hooks/useModalBehavior';

// --- BAGIAN 3: UTILITY FUNCTIONS, KONSTANTA, DAN KOMPONEN LAINNYA ---
export const formatRupiah = (number) => {
    if (number === null || number === undefined || number === '') return '0';
    return new Intl.NumberFormat('id-ID').format(number);
}

// Persentase berformat sesuai bahasa halaman (koma desimal untuk Indonesia): 12,3 bukan 12.3.
// `formatNumber` berasal dari useI18n(); tanpa itu dipakai format Indonesia.
export const formatPersen = (value, formatNumber, digits = 1) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return '0';
    const opsi = { minimumFractionDigits: digits, maximumFractionDigits: digits };
    return formatNumber ? formatNumber(n, opsi) : n.toLocaleString('id-ID', opsi);
};

export const calculateTotalRealisasi = (item) => {
    // Memastikan Realisasi dihitung dari rincian jika ada, atau dari totalRealisasi jika mode rekap
    if (item.rincianPengeluaran && item.rincianPengeluaran.length > 0) {
        return item.rincianPengeluaran.reduce((sum, r) => sum + Number(r.jumlah || 0), 0);
    }
    return Number(item.totalRealisasi || 0);
};

export const STATUS_COLORS = {
    "Perencanaan": '#94a3b8',
    "Disetujui": '#3b82f6',
    "Berjalan": '#f97316',
    "Selesai": '#10b981',
    "Dibatalkan": '#dc2626',
    "SPJ Masuk": '#a855f7'
};

// Nilai status di basis data tetap bahasa Indonesia; hanya tampilannya yang mengikuti bahasa halaman.
const STATUS_KEYS = {
    "Perencanaan": 'disclosure.statusPlanning',
    "Disetujui": 'disclosure.statusApproved',
    "Berjalan": 'disclosure.statusOngoing',
    "Selesai": 'disclosure.statusDone',
    "Dibatalkan": 'disclosure.statusCancelled',
    "SPJ Masuk": 'disclosure.statusReported',
};
export const statusLabel = (t, status) => (STATUS_KEYS[status] ? t(STATUS_KEYS[status]) : (status || ''));

// --- UI COMPONENTS ---
export const EmptyState = ({ text, subtext }) => ( <div className="empty-state"><Info size={32} aria-hidden="true" /><p className="empty-state-text">{text}</p><p className="empty-state-subtext">{subtext}</p></div> );

// --- SUB-COMPONENT: GLOBAL SUMMARY CARD (Tetap) ---
export const GlobalSummaryCard = ({ grandTotal }) => {
    const { t, formatNumber } = useI18n();
    if (!grandTotal || grandTotal.disetujui === undefined) {
        return (
            <div className="card global-summary-card">
                <h2 className="section-title">{t('disclosure.summaryLoading')}</h2>
            </div>
        );
    }
    const progressValue = grandTotal.persentaseRealisasi > 100 ? 100 : grandTotal.persentaseRealisasi;

    return (
        <div className="card global-summary-card">
            <h2 className="section-title">{t('disclosure.summaryTitle')}</h2>
            <div className="summary-grid">
                <div className="summary-chart-container">
                    <div className="progress-circle" style={{ '--progress': `${progressValue}%`}}>
                        <span className="progress-text">{formatPersen(grandTotal.persentaseRealisasi, formatNumber)}%</span>
                        <span className="progress-label">{t('disclosure.absorption')}</span>
                    </div>
                </div>
                <div className="summary-stats">
                    <div className="stat-item"><small>{t('disclosure.totalRequested')}</small><strong>Rp {formatRupiah(grandTotal.diajukan)}</strong></div>
                    <div className="stat-item primary"><small>{t('disclosure.totalApproved')}</small><strong>Rp {formatRupiah(grandTotal.disetujui)}</strong></div>
                    <div className="stat-item success"><small>{t('disclosure.totalRealized')}</small><strong>Rp {formatRupiah(grandTotal.terlaksana)}</strong></div>
                    <div className={`stat-item ${grandTotal.sisa < 0 ? 'danger' : 'safe'}`}><small>{t('disclosure.remaining')}</small><strong>Rp {formatRupiah(grandTotal.sisa)}</strong></div>
                </div>
            </div>
        </div>
    );
};

export const StatusDistributionCard = ({ distribution }) => {
    const { t, formatNumber } = useI18n();
    if (distribution.totalDanaTerdistribusi === 0) {
        return (
            <div className="card status-chart-card">
                <h2 className="section-title">{t('disclosure.distributionTitle')}</h2>
                <EmptyState text={t('disclosure.noBudgetTitle')} subtext={t('disclosure.noBudgetDesc')}/>
            </div>
        );
    }

    const totalAnggaran = distribution.totalDanaTerdistribusi;
    const chartData = distribution.chartData;

    const data = {
        labels: chartData.map(d => statusLabel(t, d.status)),
        datasets: [
            {
                data: chartData.map(d => d.totalAnggaran),
                backgroundColor: chartData.map(d => STATUS_COLORS[d.status] || '#ccc'),
                hoverOffset: 4,
                borderWidth: 0,
            },
        ],
    };

    // Legenda dirender sebagai HTML (bukan legenda kanvas Chart.js): teks legenda kanvas tidak bisa membungkus baris,
    // sehingga "Perencanaan: Rp 123.456.789 (12,3%)" terpotong di layar HP.
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            title: { display: false },
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const label = context.label || '';
                        const value = context.parsed;
                        const percentage = totalAnggaran > 0 ? (value / totalAnggaran) * 100 : 0;
                        return `${label}: Rp ${formatRupiah(value)} (${formatPersen(percentage, formatNumber)}%)`;
                    }
                }
            }
        },
    };

    return (
        <div className="card status-chart-card">
            <h2 className="section-title">{t('disclosure.distributionTitle')}</h2>
            <div className="chart-container-wrapper chart-medium-doughnut" role="img" aria-label={t('disclosure.chartAria', { statuses: chartData.map(d => statusLabel(t, d.status)).join(', ') })}>
                <Doughnut data={data} options={options} />
            </div>
            <ul className="status-legend">
                {chartData.map(d => (
                    <li key={d.status}>
                        <span className="status-legend-dot" style={{ backgroundColor: STATUS_COLORS[d.status] || '#ccc' }} aria-hidden="true"></span>
                        <span className="status-legend-label">{statusLabel(t, d.status)}</span>
                        <span className="status-legend-value">Rp {formatRupiah(d.totalAnggaran)} ({formatPersen(totalAnggaran > 0 ? (d.totalAnggaran / totalAnggaran) * 100 : 0, formatNumber)}%)</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

// --- SUB-COMPONENT: PROGRAM DETAIL MODAL (Tetap) ---
export const ProgramDetailModal = ({ modalState, closeModal }) => {
    const { t, formatDate, formatNumber } = useI18n();
    const terbuka = !!(modalState.show && modalState.data);
    // Esc menutup jendela rincian dan halaman di belakangnya tidak ikut tergulir (hook dipanggil sebelum return dini).
    useModalBehavior(terbuka, closeModal);
    if (!terbuka) return null;
    const item = modalState.data;
    const totalRealisasi = calculateTotalRealisasi(item);
    const disetujui = Number(item.totalAnggaran || 0);
    const sisaDana = disetujui - totalRealisasi;
    const persentaseSerapan = disetujui > 0 ? (totalRealisasi / disetujui) * 100 : 0;

    return (
        <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content large" role="dialog" aria-modal="true" aria-label={t('disclosure.detailAria', { name: item.namaProgram || '' })} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header"><h3>{item.namaProgram}</h3><button type="button" aria-label={t('common.close')} onClick={closeModal} className="close-button"><X size={20}/></button></div>
                <div className="modal-body">
                    <div className="detail-meta-grid">
                        <p><User size={14}/> <strong>{t('disclosure.organization')}</strong> {item.ormawa}</p>
                        <p><Calendar size={14}/> <strong>{t('disclosure.activityDate')}</strong> {item.tanggalKegiatan ? formatDate(item.tanggalKegiatan + 'T00:00:00', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</p>
                        <p><Tag size={14}/> <strong>{t('disclosure.statusLabel')}</strong> <span className={`status-badge status-${(item.status || 'perencanaan').toLowerCase().replace(/\s/g, '-')}`}>{statusLabel(t, item.status)}</span></p>
                        {item.linkSPJ && <p className="link-spj"><LinkIcon size={14}/><strong>{t('disclosure.spjDocument')}</strong> <a href={safeHref(item.linkSPJ)} target="_blank" rel="noopener noreferrer">{t('disclosure.viewDocument')}</a></p>}
                    </div>
                    <div className="detail-stat-box">
                        <div className="stat-item primary"><small>{t('disclosure.approvedShort')}</small><strong>Rp {formatRupiah(disetujui)}</strong></div>
                        <div className="stat-item success"><small>{t('disclosure.realizedShort')}</small><strong>Rp {formatRupiah(totalRealisasi)}</strong></div>
                        <div className={`stat-item ${sisaDana < 0 ? 'danger' : 'safe'}`}><small>{t('disclosure.remainingShort')}</small><strong>Rp {formatRupiah(sisaDana)}</strong></div>
                    </div>
                    <div className="detail-progress-chart">
                        <div className="progress-display"><div className="progress-bar big"><div className="progress-bar-fill" style={{width: `${persentaseSerapan > 100 ? 100 : persentaseSerapan}%`}}></div></div><span className="progress-percentage">{formatPersen(persentaseSerapan, formatNumber)}%</span></div>
                    </div>
                    <h4 className="rincian-title">{item.rincianPengeluaran?.length > 0 ? t('disclosure.expenseTitleItems', { n: item.rincianPengeluaran.length }) : t('disclosure.expenseTitleRecap')}</h4>
                    {(item.rincianPengeluaran && item.rincianPengeluaran.length > 0) ? (
                        <div className="rincian-list-public">{item.rincianPengeluaran.map((r, i) => (<div key={r.id || i} className="rincian-item-public"><span>{r.deskripsi}</span><span className="rincian-jumlah-public">Rp {formatRupiah(r.jumlah)}</span></div>))}</div>
                    ) : ( <div className="empty-rincian-box"><Info size={16}/> {t('disclosure.recapNote')}</div> )}
                </div>
            </div>
        </div>
    );
};

// --- SUB-COMPONENT: SBM CARD (Tetap) ---
export const SbmCard = ({ sbmData }) => {
    const { t } = useI18n();
    const [openCategories, setOpenCategories] = useState({});
    const toggleCategory = (kategori) => setOpenCategories(prev => ({...prev, [kategori]: !prev[kategori]}));

    const groupedSbm = useMemo(() => {
        return (sbmData.rincianSbm || []).reduce((acc, item) => {
            const key = item.kategori || 'Lain-lain';
            if (!acc[key]) acc[key] = [];
            acc[key].push(item);
            return acc;
        }, {});
    }, [sbmData.rincianSbm]);

    return (
        <div className="card sbm-card">
            <h2 className="section-title">{t('disclosure.sbmTitle', { tahun: sbmData.tahun })}</h2>
            {Object.keys(groupedSbm).length > 0 ? (
                <div className="sbm-groups-container">
                    {Object.keys(groupedSbm).map(kategori => (
                        <div key={kategori} className="sbm-group">
                            <button type="button" className="sbm-kategori-title" aria-expanded={!!openCategories[kategori]} onClick={() => toggleCategory(kategori)}>
                                {kategori} {t('disclosure.sbmCount', { n: groupedSbm[kategori].length })}
                                <ChevronDown size={20} className={`chevron ${openCategories[kategori] ? 'open' : ''}`} aria-hidden="true" />
                            </button>
                            {openCategories[kategori] && (
                                <div className="sbm-table-container">
                                    <table className="sbm-table">
                                        <thead><tr><th>{t('disclosure.sbmDetail')}</th><th>{t('disclosure.sbmUnit')}</th><th className="text-right">{t('disclosure.sbmPrice')}</th><th>{t('disclosure.sbmTerms')}</th></tr></thead>
                                        <tbody>{groupedSbm[kategori].map((item, index) => (<tr key={item.id || index}><td>{item.rincian}</td><td>{item.satuan}</td><td className="text-right">Rp {formatRupiah(item.harga)}</td><td>{item.ketentuan}</td></tr>))}</tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : <EmptyState text={t('disclosure.sbmEmptyTitle')} subtext={t('disclosure.sbmEmptyDesc', { tahun: sbmData.tahun })}/>}
        </div>
    );
};

// --- SUB-COMPONENT: PAGINATION COMPONENT (New) ---
export const Pagination = ({ totalPages, currentPage, onPageChange }) => {
    const { t } = useI18n();
    if (totalPages <= 1) return null;

    const getPageNumbers = () => {
        const pages = [];
        const maxPagesToShow = 5;
        const startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
        const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }
        return pages;
    };

    const pageNumbers = getPageNumbers();

    return (
        <div className="pagination-container" role="navigation" aria-label={t('disclosure.pagesAria')}>
            <button
                type="button"
                className="pagination-button button-secondary"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
            >
                <ChevronLeft size={16}/> {t('disclosure.previous')}
            </button>

            <div className="page-numbers-group">
                {pageNumbers.map(number => (
                    <button
                        key={number}
                        type="button"
                        aria-label={t('disclosure.pageN', { n: number })}
                        aria-current={number === currentPage ? 'page' : undefined}
                        className={`pagination-number button-secondary ${number === currentPage ? 'active' : ''}`}
                        onClick={() => onPageChange(number)}
                    >
                        {number}
                    </button>
                ))}
            </div>

            <button
                type="button"
                className="pagination-button button-secondary"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
            >
                {t('disclosure.next')} <ChevronRight size={16}/>
            </button>
        </div>
    );
};
