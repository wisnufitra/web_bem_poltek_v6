import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { ClipboardList, Calendar, Users, Search, ChevronLeft, ChevronRight, X, FileText, CheckCircle2, AlertTriangle, Lightbulb, BookOpen } from 'lucide-react';
import { createStyleElement } from '../utils/cspSafeStyle';
import { styleSheet } from './PublicProkerPage.styles';

// --- KONSTANTA ---
const kementerianOptions = ["Semua Kementerian", "Pengurus Harian", "Inspektorat Jenderal", "Sekretariat Jenderal", "Kementerian Keuangan", "Kementerian Dalam Negeri", "Kementerian Luar Negeri", "Kementerian Pemuda dan Olahraga (PORA)", "Kementerian PSDM", "Kementerian Komunikasi dan Informasi (KOMINFO)", "Kementerian Ekonomi Kreatif"];
const statusOptions = ["Semua Status", "Perencanaan", "Sedang Berjalan", "Selesai", "Dibatalkan"];
const periodeOptions = ["Semua Periode", "2023", "2024", "2025", "2026"];
const ITEMS_PER_PAGE = 6; // Menampilkan 6 item per halaman agar grid rapi

// --- SUB-COMPONENTS ---
const EmptyState = ({ text, subtext }) => ( 
    <div className="empty-state">
        <div className="empty-icon-bg"><ClipboardList size={40} /></div>
        <h3 className="empty-state-text">{text}</h3>
        <p className="empty-state-subtext">{subtext}</p>
    </div> 
);

const DetailModal = ({ proker, onClose }) => {
    if (!proker) return null;
    const renderText = (text) => text ? text.split('\n').map((str, i) => <p key={i}>{str}</p>) : <p className="text-muted italic">Tidak ada data / Belum diisi.</p>;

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
            <div className="detail-modal" onClick={e => e.stopPropagation()}>
                {/* Header Modal */}
                <div className="dm-header">
                    <div className="dm-header-left">
                        <div className="dm-badges">
                            <span className="badge-dept">{proker.kementerianPelaksana}</span>
                            <span className="badge-periode">{proker.periode || 'N/A'}</span>
                        </div>
                        <h2 className="dm-title">{proker.namaProgram}</h2>
                    </div>
                    <button onClick={onClose} className="dm-close-btn" title="Tutup"><X size={24}/></button>
                </div>
                
                {/* Content Scrollable */}
                <div className="dm-content">
                    {/* Ringkasan Data */}
                    <div className="dm-summary-card">
                        <div className="dm-stat">
                            <span className="dm-label">Status Saat Ini</span>
                            <span className={`status-pill ${getStatusClass(proker.statusProker)}`}>{proker.statusProker}</span>
                        </div>
                        <div className="dm-stat border-l">
                            <span className="dm-label">Tanggal Pelaksanaan</span>
                            <div className="dm-value flex-center"><Calendar size={14}/> {proker.tanggalPelaksanaan ? new Date(proker.tanggalPelaksanaan).toLocaleDateString('id-ID', {dateStyle: 'long'}) : '-'}</div>
                        </div>
                        <div className="dm-stat border-l">
                            <span className="dm-label">Realisasi Peserta</span>
                            <div className="dm-value flex-center"><Users size={14}/> {proker.jumlahPesertaRealisasi || 0} Orang</div>
                        </div>
                    </div>

                    <div className="dm-grid">
                        {/* Kolom Kiri */}
                        <div className="dm-left">
                            <div className="dm-section">
                                <h3 className="dm-section-title"><FileText size={18} className="text-slate-500"/> Deskripsi & Detail</h3>
                                <div className="dm-text-box">
                                    {renderText(proker.detailPelaksanaan || proker.deskripsiSingkat)}
                                </div>
                            </div>
                            
                            <div className="dm-section">
                                <h3 className="dm-section-title"><CheckCircle2 size={18} className="text-emerald-600"/> Capaian & Keberhasilan</h3>
                                <div className="dm-text-box success-bg">
                                    {proker.capaianKualitatif ? renderText(proker.capaianKualitatif) : (
                                        <div className="progress-display">
                                            <span>Persentase Kehadiran:</span>
                                            <strong>{proker.targetPeserta > 0 ? ((proker.jumlahPesertaRealisasi/proker.targetPeserta)*100).toFixed(1) : 0}%</strong>
                                            <small>(Target: {proker.targetPeserta} orang)</small>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Kolom Kanan */}
                        <div className="dm-right">
                            <div className="dm-section">
                                <h3 className="dm-section-title"><AlertTriangle size={18} className="text-amber-500"/> Kendala Lapangan</h3>
                                <div className="dm-text-box warning-bg">
                                    {renderText(proker.kendala)}
                                </div>
                            </div>

                            <div className="dm-section">
                                <h3 className="dm-section-title"><Lightbulb size={18} className="text-blue-500"/> Evaluasi & Saran</h3>
                                <div className="saran-wrapper">
                                    <div className="saran-card">
                                        <strong className="saran-label">Untuk Kepengurusan Selanjutnya (Umum):</strong>
                                        <div className="saran-text">{renderText(proker.saranUmum)}</div>
                                    </div>
                                    <div className="saran-card mt-3">
                                        <strong className="saran-label">Saran Teknis (Khusus):</strong>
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
                            <BookOpen size={16}/> Lihat Dokumen LPJ
                        </a>
                    )}
                    <button onClick={onClose} className="btn btn-secondary">Tutup</button>
                </div>
            </div>
        </div>
    );
};

const PublicProkerPage = () => {
    const [prokerList, setProkerList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ kementerian: 'Semua Kementerian', status: 'Semua Status', periode: 'Semua Periode', searchText: '' });
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedProker, setSelectedProker] = useState(null);

    useEffect(() => {
        const styleTag = createStyleElement(); styleTag.innerHTML = styleSheet; styleTag.id = 'public-proker-style'; document.head.appendChild(styleTag);
        
        // Query untuk mengambil data (pastikan index Firestore sudah dibuat jika error)
        const qProker = query(collection(db, "program_kerja"), where("createdAt", "!=", null), orderBy("createdAt", "desc"));
        
        const unsubProker = onSnapshot(qProker, snapshot => {
            setProkerList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
            setCurrentPage(1);
        }, (error) => {
            console.error("Error fetching data: ", error);
            setLoading(false);
        });

        return () => { unsubProker(); document.getElementById('public-proker-style')?.remove(); };
    }, []);

    const filteredProkerList = useMemo(() => {
        let list = prokerList;
        if (filters.kementerian !== 'Semua Kementerian') list = list.filter(item => item.kementerianPelaksana === filters.kementerian);
        if (filters.status !== 'Semua Status') list = list.filter(item => item.statusProker === filters.status);
        if (filters.periode !== 'Semua Periode') list = list.filter(item => item.periode === filters.periode);
        if (filters.searchText) {
            const lower = filters.searchText.toLowerCase();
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
                    <h1 className="hero-title">Arsip Program Kerja</h1>
                    <p className="hero-subtitle">Platform transparansi kinerja, laporan pertanggungjawaban, dan evaluasi kegiatan BEM Politeknik Teknologi Nuklir Indonesia.</p>
                </div>
            </header>

            <main className="main-container">
                {/* FILTER BAR */}
                <div className="filter-card">
                    <div className="search-section">
                        <Search className="search-icon" size={20}/>
                        <input maxLength={300} 
                            type="text" 
                            className="search-input" 
                            placeholder="Cari nama program atau kata kunci..." 
                            value={filters.searchText} 
                            onChange={e => {setFilters(p=>({...p, searchText:e.target.value})); setCurrentPage(1);}} 
                        />
                    </div>
                    <div className="filter-actions">
                        <div className="select-wrapper">
                            <select value={filters.periode} onChange={e => {setFilters(p=>({...p, periode:e.target.value})); setCurrentPage(1);}}>
                                {periodeOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div className="select-wrapper flex-grow">
                            <select value={filters.kementerian} onChange={e => {setFilters(p=>({...p, kementerian:e.target.value})); setCurrentPage(1);}}>
                                {kementerianOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div className="select-wrapper">
                            <select value={filters.status} onChange={e => {setFilters(p=>({...p, status:e.target.value})); setCurrentPage(1);}}>
                                {statusOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {/* CONTENT LIST */}
                <div className="content-area">
                    <div className="list-info">
                        <strong>{filteredProkerList.length}</strong> Program Ditemukan
                        {filters.searchText && <span> untuk pencarian "{filters.searchText}"</span>}
                    </div>

                    {loading ? (
                        <div className="loading-state">Memuat data arsip...</div>
                    ) : (
                        currentProkers.length > 0 ? (
                            <div className="proker-grid">
                                {currentProkers.map(item => (
                                    <div key={item.id} className="proker-card" onClick={() => setSelectedProker(item)}>
                                        <div className="card-top">
                                            <div className="card-badges">
                                                <span className={`status-badge-sm ${getCardStatusClass(item.statusProker)}`}>{item.statusProker}</span>
                                                <span className="periode-badge-sm">{item.periode || '2025'}</span>
                                            </div>
                                            <h3 className="card-title">{item.namaProgram}</h3>
                                            <div className="card-dept">{item.kementerianPelaksana}</div>
                                            <p className="card-desc">{item.deskripsiSingkat || "Tidak ada deskripsi singkat."}</p>
                                        </div>
                                        <div className="card-bottom">
                                            <div className="card-meta">
                                                <span><Calendar size={14}/> {item.tanggalPelaksanaan ? new Date(item.tanggalPelaksanaan).toLocaleDateString('id-ID', {day:'numeric', month:'short'}) : 'TBA'}</span>
                                            </div>
                                            <button className="btn-detail">Detail <ChevronRight size={14}/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <EmptyState 
                                text="Data Tidak Ditemukan" 
                                subtext="Coba ubah filter periode atau kata kunci pencarian Anda."
                            />
                        )
                    )}

                    {/* PAGINATION */}
                    {totalPages > 1 && (
                        <div className="pagination-wrapper">
                            <button className="page-btn" disabled={currentPage===1} onClick={()=>handlePageChange(currentPage-1)}>
                                <ChevronLeft size={18}/> Sebelumnya
                            </button>
                            <span className="page-info">Halaman <strong>{currentPage}</strong> dari {totalPages}</span>
                            <button className="page-btn" disabled={currentPage===totalPages} onClick={()=>handlePageChange(currentPage+1)}>
                                Selanjutnya <ChevronRight size={18}/>
                            </button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

// CSS STYLE

export default PublicProkerPage;