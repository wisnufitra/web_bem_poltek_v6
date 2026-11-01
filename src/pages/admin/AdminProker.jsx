import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { ClipboardList, Plus, X, Save, Trash2, Pencil, ArrowLeft, Link as LinkIcon, Users, Target, FileText, Briefcase, Search, ShieldAlert } from 'lucide-react';
import { logActivity } from '../../utils/logActivity';
import { useAdmin } from '../../layouts/AdminLayout';
import { Toast } from '../../components/common/Toast';
import { reportSnapshotError } from '../../utils/snapshotError';
import { confirmAsync } from '../../utils/notify';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { styleSheet } from './AdminProker.styles';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

// --- KONSTANTA ---
const kementerianOptions = [ "Pengurus Harian", "Inspektorat Jenderal", "Sekretariat Jenderal", "Kementerian Keuangan", "Kementerian Dalam Negeri", "Kementerian Luar Negeri", "Kementerian Pemuda dan Olahraga (PORA)", "Kementerian PSDM", "Kementerian Komunikasi dan Informasi (KOMINFO)", "Kementerian Ekonomi Kreatif" ];
const statusOptions = ["Perencanaan", "Sedang Berjalan", "Selesai", "Dibatalkan"];
const periodeOptions = ["2023", "2024", "2025", "2026"];

const AdminProker = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    const [prokerList, setProkerList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toastMessage, setToastMessage] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [filters, setFilters] = useState({ kementerian: 'Semua', status: 'Semua', periode: 'Semua' });

    const [searchQuery, setSearchQuery] = useState('');

    const initialFormState = {
        namaProgram: '', kementerianPelaksana: kementerianOptions[0], deskripsiSingkat: '', 
        tanggalPelaksanaan: '', statusProker: statusOptions[0], targetPeserta: '', 
        jumlahPesertaRealisasi: '', linkLPJ: '',
        periode: '2025', // Default periode
        detailPelaksanaan: '', capaianKualitatif: '', kendala: '', saranUmum: '', saranKhusus: ''
    };
    const [formState, setFormState] = useState(initialFormState);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => { if (!user) navigate('/login'); });
        const qProker = query(collection(db, "program_kerja"), orderBy("createdAt", "desc"));
        const unsubProker = onSnapshot(qProker, snapshot => {
            setProkerList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/admin/AdminProker'); setLoading(false); });
        const styleTag = createStyleElement(); styleTag.innerHTML = styleSheet; styleTag.id = 'admin-proker-style'; document.head.appendChild(styleTag);
        return () => { unsubscribeAuth(); unsubProker(); document.getElementById('admin-proker-style')?.remove(); };
    }, [navigate]);

    const dashboardData = useMemo(() => {
        const filteredByPeriode = filters.periode === 'Semua' ? prokerList : prokerList.filter(p => p.periode === filters.periode);
        const totalProker = filteredByPeriode.length;
        const totalRealisasi = filteredByPeriode.reduce((sum, p) => sum + Number(p.jumlahPesertaRealisasi || 0), 0);
        const statusDistribution = statusOptions.reduce((acc, status) => ({...acc, [status]: 0}), {});
        filteredByPeriode.forEach(p => { if (statusDistribution.hasOwnProperty(p.statusProker)) { statusDistribution[p.statusProker]++; } });
        return {
            totalProker, totalRealisasi,
            statusChartData: { labels: Object.keys(statusDistribution), datasets: [{ data: Object.values(statusDistribution), backgroundColor: ['#cbd5e1', '#3b82f6', '#10b981', '#ef4444'], borderWidth: 0 }] }
        };
    }, [prokerList, filters.periode]);

    const filteredProkerList = useMemo(() => prokerList.filter(item => 
        (filters.kementerian === 'Semua' || item.kementerianPelaksana === filters.kementerian) && 
        (filters.status === 'Semua' || item.statusProker === filters.status) &&
        (filters.periode === 'Semua' || item.periode === filters.periode) &&
        // LOGIKA PENCARIAN BARU (Cari Nama Program ATAU Kementerian)
        (
            item.namaProgram.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.kementerianPelaksana.toLowerCase().includes(searchQuery.toLowerCase())
        )
    ), [prokerList, filters, searchQuery]);
    
    const handleFormChange = (e) => setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleSimpan = async (e) => {
        e.preventDefault();
        const dataToSave = { ...formState, targetPeserta: Number(formState.targetPeserta) || 0, jumlahPesertaRealisasi: Number(formState.jumlahPesertaRealisasi) || 0 };
        try {
            if (editingId) {
                await updateDoc(doc(db, "program_kerja", editingId), dataToSave);
                await logActivity(`Update proker: "${dataToSave.namaProgram}"`);
                setToastMessage('Data berhasil diperbarui!');
            } else {
                await addDoc(collection(db, "program_kerja"), { ...dataToSave, createdAt: serverTimestamp() });
                await logActivity(`Input proker: "${dataToSave.namaProgram}"`);
                setToastMessage('Data berhasil ditambahkan!');
            }
            closeModal();
        } catch (error) { setToastMessage('Gagal: ' + error.message); }
    };

    const handleEdit = (item) => { setFormState({ ...initialFormState, ...item }); setEditingId(item.id); setIsModalOpen(true); };
    const handleHapus = async (id, nama) => {
        if(await confirmAsync(`Hapus proker "${nama}"?`)) {
            try { await deleteDoc(doc(db, "program_kerja", id)); await logActivity(`Hapus proker: "${nama}"`); setToastMessage('Terhapus.'); } catch(e){ console.error(e); setToastMessage('Gagal menghapus proker: ' + (e?.message || e)); }
        }
    };
    
    const openModalTambah = () => { setEditingId(null); setFormState(initialFormState); setIsModalOpen(true); };
    const closeModal = () => { setIsModalOpen(false); setEditingId(null); };

    const isBemPusat = profil?.role_global === 'master' || (activeRole?.entity_id === 'bem_pusat');

    if (!isBemPusat) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#f8fafc', padding: 24, boxSizing: 'border-box' }}>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 40, textAlign: 'center', maxWidth: 420, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' }}>
                <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: 16 }} />
                <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>Akses Ditolak</h2>
                <p style={{ color: '#64748b', margin: '0 0 24px' }}>Hanya Pengurus BEM Pusat yang dapat mengakses halaman ini.</p>
                <button onClick={() => navigate('/admin')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                    <ArrowLeft size={18}/> Kembali
                </button>
            </div>
        </div>
    );

    return (
        <div className="admin-page">
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}

            {isModalOpen && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h3 className="modal-title">{editingId ? 'Edit Program Kerja' : 'Input Program Kerja Baru'}</h3>
                                <p className="modal-subtitle">Pastikan data yang diinput valid dan sesuai.</p>
                            </div>
                            <button aria-label="Tutup" onClick={closeModal} className="close-button"><X size={20}/></button>
                        </div>
                        
                        <form onSubmit={handleSimpan} className="modal-form">
                            <div className="modal-body">
                                {/* SECTION 1: INFO DASAR */}
                                <div className="form-section">
                                    <h4 className="form-section-title"><ClipboardList size={18}/> Informasi Dasar</h4>
                                    <div className="form-group">
                                        <label className="label">Nama Program Kerja <span className="req">*</span></label>
                                        <input maxLength={300} name="namaProgram" value={formState.namaProgram} onChange={handleFormChange} className="input" placeholder="Contoh: BEM Studi Bisnis" required />
                                    </div>
                                    <div className="form-grid-2-col">
                                        <div className="form-group">
                                            <label className="label">Kementerian</label>
                                            <div className="select-wrapper">
                                                <select name="kementerianPelaksana" value={formState.kementerianPelaksana} onChange={handleFormChange} className="input">
                                                    {kementerianOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label className="label">Periode Kabinet</label>
                                            <div className="select-wrapper">
                                                <select name="periode" value={formState.periode} onChange={handleFormChange} className="input">
                                                    {periodeOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="form-grid-2-col">
                                        <div className="form-group">
                                            <label className="label">Tanggal Pelaksanaan</label>
                                            <input name="tanggalPelaksanaan" type="date" value={formState.tanggalPelaksanaan} onChange={handleFormChange} className="input" />
                                        </div>
                                        <div className="form-group hidden-on-mobile"></div>
                                    </div>
                                    <div className="form-group">
                                        <label className="label">Deskripsi Singkat</label>
                                        <textarea name="deskripsiSingkat" value={formState.deskripsiSingkat} onChange={handleFormChange} className="input" rows="3" placeholder="Jelaskan tujuan program secara singkat..."></textarea>
                                    </div>
                                </div>

                                {/* SECTION 2: STATUS & DATA */}
                                <div className="form-section">
                                    <h4 className="form-section-title"><Target size={18}/> Status & Data Kuantitatif</h4>
                                    <div className="form-grid-3-col">
                                        <div className="form-group">
                                            <label className="label">Status</label>
                                            <select name="statusProker" value={formState.statusProker} onChange={handleFormChange} className="input status-input">
                                                {statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="label">Target (Org)</label>
                                            <input name="targetPeserta" type="number" value={formState.targetPeserta} onChange={handleFormChange} className="input" placeholder="0" />
                                        </div>
                                        <div className="form-group">
                                            <label className="label">Realisasi (Org)</label>
                                            <input name="jumlahPesertaRealisasi" type="number" value={formState.jumlahPesertaRealisasi} onChange={handleFormChange} className="input" placeholder="0" />
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label className="label">Link Dokumen LPJ</label>
                                        <div className="input-with-icon">
                                            <LinkIcon size={16}/>
                                            <input maxLength={500} name="linkLPJ" type="url" value={formState.linkLPJ || ''} onChange={handleFormChange} className="input pl-10" placeholder="https://docs.google.com/..."/>
                                        </div>
                                    </div>
                                </div>

                                {/* SECTION 3: DETAIL LAPORAN */}
                                <div className="form-section bg-slate-50">
                                    <h4 className="form-section-title text-slate-700"><FileText size={18}/> Detail Laporan (Opsional)</h4>
                                    <div className="form-group">
                                        <label className="label">Detail Pelaksanaan</label>
                                        <textarea name="detailPelaksanaan" value={formState.detailPelaksanaan} onChange={handleFormChange} className="input textarea-large" placeholder="Ceritakan alur kegiatan..."></textarea>
                                    </div>
                                    <div className="form-group">
                                        <label className="label">Kendala & Hambatan</label>
                                        <textarea name="kendala" value={formState.kendala} onChange={handleFormChange} className="input" rows="2" placeholder="Masalah yang dihadapi..."></textarea>
                                    </div>
                                    <div className="form-grid-2-col">
                                        <div className="form-group"><label className="label">Saran Umum</label><textarea name="saranUmum" value={formState.saranUmum} onChange={handleFormChange} className="input" rows="2"></textarea></div>
                                        <div className="form-group"><label className="label">Saran Khusus</label><textarea name="saranKhusus" value={formState.saranKhusus} onChange={handleFormChange} className="input" rows="2"></textarea></div>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-actions">
                                <button type="button" onClick={closeModal} className="button button-text">Batal</button>
                                <button type="submit" className="button button-primary"><Save size={16}/> Simpan Data</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DASHBOARD HEADER */}
            <header className="page-header">
                <div>
                    <h1 className="page-title">Admin Program Kerja</h1>
                    <p className="page-subtitle">Dashboard manajemen data dan evaluasi kegiatan BEM.</p>
                </div>
            </header>
            
            {/* STATS CARDS */}
            <div className="dashboard-grid">
                <div className="stat-card">
                    <div className="stat-content">
                        <p className="stat-label">Total Proker</p>
                        <h3 className="stat-value">{dashboardData.totalProker} <small>Program</small></h3>
                    </div>
                    <div className="stat-icon-bg blue"><Briefcase size={24}/></div>
                </div>
                <div className="stat-card">
                    <div className="stat-content">
                        <p className="stat-label">Total Partisipan</p>
                        <h3 className="stat-value">{dashboardData.totalRealisasi.toLocaleString('id-ID')} <small>Orang</small></h3>
                    </div>
                    <div className="stat-icon-bg green"><Users size={24}/></div>
                </div>
                <div className="stat-card chart-card">
                    <div className="chart-wrapper">
                        <Doughnut data={dashboardData.statusChartData} options={{cutout: '70%', maintainAspectRatio:false, plugins:{legend:{display:false}}}} />
                    </div>
                    <div className="chart-info">
                        <span className="chart-label">Status Proker</span>
                        <small className="text-muted">Distribusi Realtime</small>
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT CARD */}
            <div className="content-card">
                <div className="list-header">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon"/>
                        <input maxLength={300} 
                            type="text" 
                            placeholder="Cari program..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    <div className="filter-group">
                        <div className="select-container">
                            <select className="filter-select" value={filters.periode} onChange={e => setFilters(p => ({...p, periode: e.target.value}))}>
                                <option value="Semua">Semua Periode</option>
                                {periodeOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div className="select-container">
                            <select className="filter-select" value={filters.kementerian} onChange={e => setFilters(p => ({...p, kementerian: e.target.value}))}>
                                <option value="Semua">Semua Kementerian</option>
                                {kementerianOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div className="select-container">
                            <select className="filter-select" value={filters.status} onChange={e => setFilters(p => ({...p, status: e.target.value}))}>
                                <option value="Semua">Semua Status</option>
                                {statusOptions.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        
                    </div>
                    
                    {/* BUTTON PINDAH KE KANAN */}
                    <button onClick={openModalTambah} className="button button-primary btn-header">
                        <Plus size={16}/> Input Baru
                    </button>
                </div>
                
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th style={{width: '30%'}}>Nama Program</th>
                                <th style={{width: '15%'}}>Periode</th>
                                <th style={{width: '25%'}}>Kementerian</th>
                                <th style={{width: '15%'}}>Status</th>
                                <th style={{width: '15%', textAlign: 'right'}}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? <tr><td colSpan="5" className="text-center p-8 text-slate-400">Memuat data...</td></tr> : 
                                filteredProkerList.length > 0 ? filteredProkerList.map(item => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="td-title">{item.namaProgram}</div>
                                            <div className="td-subtitle">{item.tanggalPelaksanaan ? new Date(item.tanggalPelaksanaan).toLocaleDateString('id-ID', {day:'numeric', month:'short'}) : '-'}</div>
                                        </td>
                                        <td>
                                            {item.periode ? 
                                                <span className="periode-badge">{item.periode}</span> : 
                                                <span className="periode-badge empty">-</span>
                                            }
                                        </td>
                                        <td>
                                            <span className="dept-text" title={item.kementerianPelaksana}>{item.kementerianPelaksana}</span>
                                        </td>
                                        <td>
                                            <span className={`status-pill ${item.statusProker.toLowerCase().replace(/\s/g, '-')}`}>
                                                {item.statusProker}
                                            </span>
                                        </td>
                                        <td className="actions-cell">
                                            <button aria-label="Edit" onClick={() => handleEdit(item)} className="icon-btn edit" title="Edit"><Pencil size={16}/></button>
                                            <button aria-label="Hapus" onClick={() => handleHapus(item.id, item.namaProgram)} className="icon-btn trash" title="Hapus"><Trash2 size={16}/></button>
                                        </td>
                                    </tr>
                                )) : <tr><td colSpan="5" className="text-center p-8">
                                    <div className="empty-state-table">
                                        <ClipboardList size={32} className="text-slate-300 mx-auto mb-2"/>
                                        <p className="text-slate-500">Tidak ada data ditemukan.</p>
                                    </div>
                                </td></tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
            
            <button onClick={() => navigate("/admin")} className="button button-text w-full mt-6 text-slate-400 hover:text-slate-600">
                <ArrowLeft size={16}/> Kembali ke Halaman Utama
            </button>
        </div>
    );
};

// CSS FINAL + SEARCH BAR

export default AdminProker;