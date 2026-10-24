// Komponen pendukung untuk AdminAnggaran.js (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { Bar, Doughnut } from 'react-chartjs-2';
import { Landmark, Plus, X, Save, Wallet, List, TrendingUp, TrendingDown, Info } from 'lucide-react';

// --- UTILITY FUNCTION ---
export const formatRupiah = (number) => {
    if (number === null || number === undefined || number === '') return '0';
    const value = String(number).replace(/\D/g, "");
    if (value === "") return "0";
    return Number(value).toLocaleString('id-ID');
};

// Palet Warna untuk Status Program
export const STATUS_COLORS = {
    "Perencanaan": '#94a3b8', 
    "Disetujui": '#3b82f6',
    "Berjalan": '#f97316',
    "Selesai": '#10b981',
    "Dibatalkan": '#dc2626',
    "SPJ Masuk": '#a855f7'
};

// --- UI COMPONENTS ---
export const EmptyState = ({ text, subtext }) => (
    <div className="ag-empty" role="status">
        <Landmark size={40} aria-hidden="true" /><p className="ag-empty-text">{text}</p><p className="ag-empty-sub">{subtext}</p>
    </div>
);

// --- SBM MODAL COMPONENT ---
export const SbmModal = ({ isSbmModalOpen, setIsSbmModalOpen, sbmData, sbmItemInput, handleSaveSbm, handleSbmInputChange, handleAddSbmItem, handleRemoveSbmItem, sbmTahunAktif, setSbmTahunAktif }) => {
    if (!isSbmModalOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content large" style={{maxWidth: '900px'}}>
                <div className="modal-header">
                    <h3>{sbmData.judul} TAHUN {sbmTahunAktif}</h3>
                    <button aria-label="Tutup" onClick={() => setIsSbmModalOpen(false)} className="close-button"><X size={20}/></button>
                </div>
                <div className="modal-body sbm-form-body">
                    
                    {/* PILIHAN TAHUN SBM */}
                    <div className="form-section year-select-section">
                        <div className="form-group" style={{maxWidth: '250px'}}>
                            <label className="label">Pilih / Input Tahun SBM</label>
                            <input 
                                type="number" 
                                value={sbmTahunAktif} 
                                onChange={e => setSbmTahunAktif(Number(e.target.value))} 
                                className="input" 
                                placeholder="Cth: 2026"
                                min="2020"
                            />
                        </div>
                    </div>
                    
                    <h4 className="form-section-title mt-24">Daftar Biaya Saat Ini ({sbmData.rincianSbm.length} item)</h4>
                    
                    {/* LIST ITEM SBM YANG SUDAH ADA */}
                    <div className="sbm-item-list">
                        {sbmData.rincianSbm.length === 0 ? (
                            <EmptyState text="Belum ada item SBM" subtext={`SBM Tahun ${sbmTahunAktif} belum memiliki data. Tambahkan data di bawah.`}/>
                        ) : (
                            <div className="sbm-table-container">
                                <table className="sbm-table">
                                    <thead>
                                        <tr><th style={{width: '15%'}}>Kategori</th><th style={{width: '20%'}}>Rincian</th><th style={{width: '10%'}}>Satuan</th><th className="text-right" style={{width: '15%'}}>Harga (Rp)</th><th style={{width: '35%'}}>Ketentuan</th><th style={{width: '5%'}}></th></tr>
                                    </thead>
                                    <tbody>
                                        {sbmData.rincianSbm.map((item, index) => ( 
                                            <tr key={item.id || index}>
                                                <td>{item.kategori}</td>
                                                <td className="text-normal">{item.rincian}</td>
                                                <td>{item.satuan}</td>
                                                <td className="text-right">Rp {Number(item.harga).toLocaleString('id-ID')}</td>
                                                <td>{item.ketentuan}</td>
                                                <td><button aria-label="Hapus" type="button" onClick={() => handleRemoveSbmItem(item.id || index)} className="button-icon-small danger"><X size={12}/></button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                    
                    {/* INPUT ITEM SBM BARU */}
                    <h4 className="form-section-title mt-24">Tambah Item Baru</h4>
                    {/* Baris Input 1: Kategori, Rincian, Satuan, Harga */}
                    <div className="form-grid-2-col sbm-input-grid">
                        <input maxLength={300} name="kategori" value={sbmItemInput.kategori} onChange={handleSbmInputChange} className="input" placeholder="Kategori" />
                        <input maxLength={300} name="rincian" value={sbmItemInput.rincian} onChange={handleSbmInputChange} className="input" placeholder="Rincian" />
                        <input maxLength={300} name="satuan" value={sbmItemInput.satuan} onChange={handleSbmInputChange} className="input" placeholder="Satuan" />
                        
                        {/* Input Harga dengan Ikon */}
                        <div className="input-with-icon">
                            <Wallet size={16}/>
                            <input maxLength={300} name="harga" type="text" value={formatRupiah(sbmItemInput.harga)} onChange={handleSbmInputChange} className="input" placeholder="Harga (Rp)" />
                        </div>
                    </div>
                    
                    {/* Baris Input 2: Ketentuan Lanjutan dan Tombol Tambah */}
                    <div className="form-group-flex sbm-action-flex-bottom">
                        {/* Input Ketentuan Lanjutan */}
                        <input maxLength={300} name="ketentuan" value={sbmItemInput.ketentuan} onChange={handleSbmInputChange} className="input" placeholder="Ketentuan Lanjutan (Opsional)" style={{flex: 1}}/>
                        
                        {/* Tombol Tambah Item */}
                        <div style={{display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0}}>
                            <button type="button" onClick={handleAddSbmItem} className="button button-primary"><Plus size={16}/> Tambah Item</button>
                        </div>
                    </div>

                    <p className="note mt-16"><Info size={14} style={{marginRight: '5px'}}/>Harga harus dimasukkan tanpa titik/koma. Item yang ada akan disimpan dengan tahun **{sbmTahunAktif}**.</p>

                </div>
                <div className="modal-actions">
                    <button onClick={() => setIsSbmModalOpen(false)} className="button button-secondary">Tutup</button>
                    <button onClick={handleSaveSbm} className="button button-success"><Save size={16}/> Simpan Perubahan SBM</button>
                </div>
            </div>
        </div>
    );
};

// --- KOMPONEN DASHBOARD CHARTS ---
export const DashboardCharts = ({ rekapitulasiList, rekapGrandTotal, statusDistribution, rankedListDesc, rankedListAsc }) => {
    
    // Data Pemeringkatan
    const topOrmawa = rankedListDesc.slice(0, 5);
    const bottomOrmawa = rankedListAsc.slice(0, 5); 
    
    // Chart 1: Global Serapan (Total Disetujui vs Realisasi)
    const globalDoughnutData = {
        labels: ['Total Realisasi', 'Sisa Anggaran'],
        datasets: [
            {
                data: [rekapGrandTotal.terlaksana, rekapGrandTotal.sisa > 0 ? rekapGrandTotal.sisa : 0],
                backgroundColor: ['#10b981', '#3b82f6'], 
                hoverBackgroundColor: ['#059669', '#1d4ed8'],
                borderWidth: 0,
            },
        ],
    };

    const globalDoughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'bottom', align: 'start', labels: { padding: 15 } },
            title: { display: false }
        },
    };
    
    // Chart 2: Status Program
    const statusDoughnutData = {
        labels: statusDistribution.chartData.map(d => `${d.status} (Rp ${formatRupiah(d.totalAnggaran)})`),
        datasets: [
            {
                data: statusDistribution.chartData.map(d => d.totalAnggaran),
                backgroundColor: statusDistribution.chartData.map(d => STATUS_COLORS[d.status] || '#ccc'),
                hoverOffset: 4,
                borderWidth: 0,
            },
        ],
    };

    const statusDoughnutOptions = { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: { 
            legend: { position: 'bottom', align: 'start', labels: { padding: 15 } },
            title: { display: false } 
        },
    };
    
    // Chart 3: Top 5 Bar Chart (Serapan Tertinggi)
    const barDataTop = {
        labels: topOrmawa.map(o => o.ormawa),
        datasets: [
            { 
                label: 'Anggaran Disetujui', 
                data: topOrmawa.map(o => o.disetujui), 
                backgroundColor: '#3b82f6',
                borderRadius: 4
            },
            { 
                label: 'Total Realisasi', 
                data: topOrmawa.map(o => o.terlaksana), 
                backgroundColor: '#10b981',
                borderRadius: 4
            },
        ],
    };

    const barOptions = { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: { 
            legend: { position: 'top' }, 
            title: { display: false } 
        },
        scales: { y: { beginAtZero: true } }
    };
    
    // Komponen Bottom 5 (List/Table) DITINGKATKAN
    const BottomFiveList = () => (
        <div className="rekap-list item-list bottom-list">
            {bottomOrmawa.length > 0 ? bottomOrmawa.map((item, index) => (
                <div key={item.ormawa} className="list-item-condensed rekap-item small-item">
                    <div className="item-main-info">
                        {/* #Ranking berdasarkan urutan terendah */}
                        <strong># {index + 1} &nbsp; {item.ormawa}</strong>
                        <small className="text-danger">{item.persentaseSerapan.toFixed(1)}% Serapan</small>
                    </div>
                    
                    <div className="item-rekap-stats-small">
                        <div>
                            <small>Disetujui</small>
                            <strong>Rp {Number(item.disetujui).toLocaleString('id-ID')}</strong>
                        </div>
                        <div>
                            <small>Realisasi</small>
                            {/* Warna berdasarkan tingkat serapan */}
                            <strong className={item.persentaseSerapan < 25 ? 'text-danger' : item.persentaseSerapan < 50 ? 'text-warning' : 'text-success'}>
                                Rp {Number(item.terlaksana).toLocaleString('id-ID')}
                            </strong>
                        </div>
                    </div>
                </div>
            )) : <EmptyState text="Semua Ormawa Efisien" subtext="Semua program sudah selesai atau hampir 100% terserap."/>}
        </div>
    );


    return (
        <div className="chart-grid">
            
            {/* Chart 1: Global Serapan Dana */}
            <div className="card chart-card chart-span-1">
                <h4 className="card-title"><Wallet size={20} style={{marginRight: '8px'}}/> Global Serapan Dana ({rekapGrandTotal.persentaseRealisasi.toFixed(1)}%)</h4>
                <div className="chart-container-wrapper chart-small-doughnut">
                    <Doughnut data={globalDoughnutData} options={globalDoughnutOptions} /> 
                </div>
            </div>

            {/* Chart 2: Distribusi Status Program */}
            <div className="card chart-card chart-span-1">
                <h4 className="card-title"><List size={20} style={{marginRight: '8px'}}/> Distribusi Anggaran Berdasarkan Status</h4>
                <div className="chart-container-wrapper">
                    {statusDistribution.totalDanaTerdistribusi > 0 ? (
                        <Doughnut data={statusDoughnutData} options={statusDoughnutOptions} /> 
                    ) : (
                        <EmptyState text="Data Status Belum Tersedia" subtext="Belum ada data anggaran yang memiliki total disetujui."/>
                    )}
                </div>
            </div>

            {/* Chart 3: Bar Chart - Top 5 Ormawa TERTINGGI */}
            <div className="card chart-card chart-span-1">
                <h4 className="card-title"><TrendingUp size={20} style={{marginRight: '8px'}}/> Top 5 Ormawa Serapan Tertinggi</h4>
                <div className="chart-container-wrapper chart-bar-medium">
                    {topOrmawa.length > 0 ? (
                        <Bar options={barOptions} data={barDataTop} /> 
                    ) : (
                        <EmptyState text="Data Ranking Belum Tersedia" subtext="Tidak cukup data anggaran untuk membuat ranking."/>
                    )}
                </div>
            </div>
            
            {/* Chart 4: Bottom 5 Ormawa TERENDAH */}
            <div className="card chart-card chart-span-1">
                <h4 className="card-title"><TrendingDown size={20} style={{marginRight: '8px'}}/> Bottom 5 Ormawa Serapan Terendah</h4>
                <div className="bottom-list-container">
                    <BottomFiveList />
                </div>
            </div>
            
        </div>
    );
};
