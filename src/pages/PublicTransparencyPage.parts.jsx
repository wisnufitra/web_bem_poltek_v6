// Komponen pendukung untuk PublicTransparencyPage.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { Info, Link as LinkIcon, X, Calendar, User, Tag, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Doughnut } from 'react-chartjs-2';

// --- BAGIAN 3: UTILITY FUNCTIONS, KONSTANTA, DAN KOMPONEN LAINNYA ---
export const formatRupiah = (number) => {
    if (number === null || number === undefined || number === '') return '0';
    return new Intl.NumberFormat('id-ID').format(number);
}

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

// --- UI COMPONENTS ---
export const EmptyState = ({ text, subtext }) => ( <div className="empty-state"><Info size={32} /><p className="empty-state-text">{text}</p><p className="empty-state-subtext">{subtext}</p></div> );

// --- SUB-COMPONENT: GLOBAL SUMMARY CARD (Tetap) ---
export const GlobalSummaryCard = ({ grandTotal }) => {
    if (!grandTotal || grandTotal.disetujui === undefined) {
        return (
            <div className="card global-summary-card">
                <h2 className="section-title">Memuat Ringkasan Dana...</h2>
            </div>
        );
    }
    const progressValue = grandTotal.persentaseRealisasi > 100 ? 100 : grandTotal.persentaseRealisasi;

    return (
        <div className="card global-summary-card">
            <h2 className="section-title">Ringkasan Dana Global</h2>
            <div className="summary-grid">
                <div className="summary-chart-container">
                    <div className="progress-circle" style={{ '--progress': `${progressValue}%`}}>
                        <span className="progress-text">{grandTotal.persentaseRealisasi.toFixed(1)}%</span>
                        <span className="progress-label">Serapan Dana</span>
                    </div>
                </div>
                <div className="summary-stats">
                    <div className="stat-item"><small>TOTAL DIAJUKAN</small><strong>Rp {formatRupiah(grandTotal.diajukan)}</strong></div>
                    <div className="stat-item primary"><small>TOTAL DISETUJUI</small><strong>Rp {formatRupiah(grandTotal.disetujui)}</strong></div>
                    <div className="stat-item success"><small>TOTAL REALISASI</small><strong>Rp {formatRupiah(grandTotal.terlaksana)}</strong></div>
                    <div className={`stat-item ${grandTotal.sisa < 0 ? 'danger' : 'safe'}`}><small>SISA DANA</small><strong>Rp {formatRupiah(grandTotal.sisa)}</strong></div>
                </div>
            </div>
        </div>
    );
};

export const StatusDistributionCard = ({ distribution }) => {
    if (distribution.totalDanaTerdistribusi === 0) {
        return (
            <div className="card status-chart-card">
                <h2 className="section-title">Distribusi Program Berdasarkan Status</h2>
                <EmptyState text="Belum ada data anggaran" subtext="Tidak ada program yang disetujui untuk dianalisis."/>
            </div>
        );
    }

    const totalAnggaran = distribution.totalDanaTerdistribusi;
    const chartData = distribution.chartData;

    const data = {
        labels: chartData.map(d => `${d.status}`),
        datasets: [
            {
                data: chartData.map(d => d.totalAnggaran),
                backgroundColor: chartData.map(d => STATUS_COLORS[d.status] || '#ccc'),
                hoverOffset: 4,
                borderWidth: 0,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { 
                position: 'bottom', 
                align: 'start', 
                labels: { 
                    padding: 15,
                    // Callback untuk menampilkan persentase di legend
                    generateLabels: (chart) => {
                        const data = chart.data;
                        if (data.labels.length && data.datasets.length) {
                            return data.labels.map((label, i) => {
                                const value = data.datasets[0].data[i];
                                const percentage = totalAnggaran > 0 ? ((value / totalAnggaran) * 100).toFixed(1) : 0;
                                return {
                                    text: `${label}: Rp ${formatRupiah(value)} (${percentage}%)`, // Tampilkan nilai dan persentase
                                    fillStyle: data.datasets[0].backgroundColor[i],
                                    strokeStyle: data.datasets[0].backgroundColor[i],
                                    lineWidth: 0,
                                    hidden: isNaN(value), 
                                    index: i,
                                };
                            });
                        }
                        return [];
                    }
                } 
            },
            title: { display: false },
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const label = context.label || '';
                        const value = context.parsed;
                        const percentage = totalAnggaran > 0 ? ((value / totalAnggaran) * 100).toFixed(1) : 0;
                        return `${label}: Rp ${formatRupiah(value)} (${percentage}%)`;
                    }
                }
            }
        },
    };

    return (
        <div className="card status-chart-card">
            <h2 className="section-title">Distribusi Program Berdasarkan Status</h2>
            <div className="chart-container-wrapper chart-medium-doughnut">
                <Doughnut data={data} options={options} /> 
            </div>
        </div>
    );
};

// --- SUB-COMPONENT: PROGRAM DETAIL MODAL (Tetap) ---
export const ProgramDetailModal = ({ modalState, closeModal }) => {
    if (!modalState.show || !modalState.data) return null;
    const item = modalState.data;
    const totalRealisasi = calculateTotalRealisasi(item);
    const disetujui = Number(item.totalAnggaran || 0);
    const sisaDana = disetujui - totalRealisasi;
    const persentaseSerapan = disetujui > 0 ? (totalRealisasi / disetujui) * 100 : 0;
    
    return (
        <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header"><h3>{item.namaProgram}</h3><button aria-label="Tutup" onClick={closeModal} className="close-button"><X size={20}/></button></div>
                <div className="modal-body">
                    <div className="detail-meta-grid">
                        <p><User size={14}/> <strong>Organisasi:</strong> {item.ormawa}</p>
                        <p><Calendar size={14}/> <strong>Tgl. Kegiatan:</strong> {item.tanggalKegiatan ? new Date(item.tanggalKegiatan + 'T00:00:00').toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</p>
                        <p><Tag size={14}/> <strong>Status:</strong> <span className={`status-badge status-${(item.status || 'perencanaan').toLowerCase().replace(/\s/g, '-')}`}>{item.status}</span></p>
                        {item.linkSPJ && <p className="link-spj"><LinkIcon size={14}/><strong>Dokumen SPJ:</strong> <a href={safeHref(item.linkSPJ)} target="_blank" rel="noopener noreferrer">Lihat Dokumen</a></p>}
                    </div>
                    <div className="detail-stat-box">
                        <div className="stat-item primary"><small>DISETUJUI</small><strong>Rp {formatRupiah(disetujui)}</strong></div>
                        <div className="stat-item success"><small>REALISASI</small><strong>Rp {formatRupiah(totalRealisasi)}</strong></div>
                        <div className={`stat-item ${sisaDana < 0 ? 'danger' : 'safe'}`}><small>SISA</small><strong>Rp {formatRupiah(sisaDana)}</strong></div>
                    </div>
                    <div className="detail-progress-chart">
                        <div className="progress-display"><div className="progress-bar big"><div className="progress-bar-fill" style={{width: `${persentaseSerapan > 100 ? 100 : persentaseSerapan}%`}}></div></div><span className="progress-percentage">{persentaseSerapan.toFixed(1)}%</span></div>
                    </div>
                    <h4 className="rincian-title">Rincian Pengeluaran ({item.rincianPengeluaran?.length > 0 ? `${item.rincianPengeluaran.length} Item` : 'Data Rekap'})</h4>
                    {(item.rincianPengeluaran && item.rincianPengeluaran.length > 0) ? (
                        <div className="rincian-list-public">{item.rincianPengeluaran.map((r, i) => (<div key={r.id || i} className="rincian-item-public"><span>{r.deskripsi}</span><span className="rincian-jumlah-public">Rp {formatRupiah(r.jumlah)}</span></div>))}</div>
                    ) : ( <div className="empty-rincian-box"><Info size={16}/> Realisasi program ini dimasukkan dalam mode Rekapitulasi Total.</div> )}
                </div>
            </div>
        </div>
    );
};

// --- SUB-COMPONENT: SBM CARD (Tetap) ---
export const SbmCard = ({ sbmData }) => {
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
            <h2 className="section-title">Standar Biaya Masukan (SBM) TAHUN {sbmData.tahun}</h2>
            {Object.keys(groupedSbm).length > 0 ? (
                <div className="sbm-groups-container">
                    {Object.keys(groupedSbm).map(kategori => (
                        <div key={kategori} className="sbm-group">
                            <button className="sbm-kategori-title" onClick={() => toggleCategory(kategori)}>
                                {kategori} ({groupedSbm[kategori].length} item)
                                <ChevronDown size={20} className={`chevron ${openCategories[kategori] ? 'open' : ''}`} />
                            </button>
                            {openCategories[kategori] && (
                                <div className="sbm-table-container">
                                    <table className="sbm-table">
                                        <thead><tr><th>Rincian</th><th>Satuan</th><th className="text-right">Harga</th><th>Ketentuan</th></tr></thead>
                                        <tbody>{groupedSbm[kategori].map((item, index) => (<tr key={item.id || index}><td>{item.rincian}</td><td>{item.satuan}</td><td className="text-right">Rp {formatRupiah(item.harga)}</td><td>{item.ketentuan}</td></tr>))}</tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : <EmptyState text="Data SBM Belum Tersedia" subtext={`Admin belum mengisi data untuk tahun ${sbmData.tahun}.`}/>}
        </div>
    );
};

// --- SUB-COMPONENT: PAGINATION COMPONENT (New) ---
export const Pagination = ({ totalPages, currentPage, onPageChange }) => {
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
        <div className="pagination-container">
            <button 
                className="pagination-button button-secondary"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
            >
                <ChevronLeft size={16}/> Sebelumnya
            </button>

            <div className="page-numbers-group">
                {pageNumbers.map(number => (
                    <button
                        key={number}
                        className={`pagination-number button-secondary ${number === currentPage ? 'active' : ''}`}
                        onClick={() => onPageChange(number)}
                    >
                        {number}
                    </button>
                ))}
            </div>

            <button
                className="pagination-button button-secondary"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
            >
                Berikutnya <ChevronRight size={16}/>
            </button>
        </div>
    );
};
