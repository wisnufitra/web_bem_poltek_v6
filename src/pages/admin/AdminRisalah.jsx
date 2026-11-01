import React, { useState, useEffect, useMemo } from 'react';
import { getWIBDateString } from '../../utils/wibTime';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../../utils/logActivity';
import { useAdmin } from '../../layouts/AdminLayout';

// --- ICON & CHART IMPORTS ---
import { ClipboardList, Plus, X, Save, Trash2, Pencil, Calendar, ArrowLeft, Link as LinkIcon, Users, CheckSquare, Paperclip, ShieldAlert } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import { Toast } from '../../components/common/Toast';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { reportSnapshotError } from '../../utils/snapshotError';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { styleSheet } from './AdminRisalah.styles';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

// --- UI COMPONENTS ---
const EmptyState = ({ text, subtext }) => ( <div className="empty-state"><ClipboardList size={48} /><p className="empty-state-text">{text}</p><p className="empty-state-subtext">{subtext}</p></div> );

// --- MAIN COMPONENT ---
const AdminRisalah = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    const [risalahList, setRisalahList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toastMessage, setToastMessage] = useState('');
    const [confirmProps, setConfirmProps] = useState({ show: false });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): default risalah baru adalah
    // internal (belum publik). Sekjen harus secara sadar mencentang toggle publikasi agar
    // risalah tampil di halaman publik — mencegah notulensi/daftar hadir/lampiran sensitif
    // otomatis terekspos ke publik saat disimpan.
    const initialFormState = {
        namaRapat: '', tanggalRapat: getWIBDateString(), pemimpinRapat: '',
        notulensi: '', hasilKeputusan: '',
        daftarHadir: '', actionItems: [], lampiran: [], isPublished: false
    };
    const [formState, setFormState] = useState(initialFormState);
    
    const [currentActionItem, setCurrentActionItem] = useState({ tugas: '', penanggungJawab: '', status: 'Belum Dikerjakan' });
    const [currentLampiran, setCurrentLampiran] = useState({ namaFile: '', link: '' });

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => { if (!user) navigate('/login'); });
        const qRisalah = query(collection(db, "risalah_rapat"), orderBy("tanggalRapat", "desc"));
        const unsubRisalah = onSnapshot(qRisalah, snapshot => {
            setRisalahList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/admin/AdminRisalah'); setLoading(false); });
        const styleTag = createStyleElement(); styleTag.innerHTML = styleSheet; styleTag.id = 'admin-risalah-style'; document.head.appendChild(styleTag);
        return () => { 
            unsubscribeAuth(); 
            unsubRisalah();
            const styleElement = document.getElementById('admin-risalah-style');
            if(styleElement) styleElement.parentNode.removeChild(styleElement);
        };
    }, [navigate]);
    
    const dashboardData = useMemo(() => {
        const totalRapat = risalahList.length;
        let totalTugas = 0;
        let tugasSelesai = 0;
        const rapatPerBulan = Array(12).fill(0);

        risalahList.forEach(risalah => {
            if (risalah.actionItems) {
                totalTugas += risalah.actionItems.length;
                tugasSelesai += risalah.actionItems.filter(item => item.status === 'Selesai').length;
            }
            const bulan = new Date(risalah.tanggalRapat + 'T00:00:00').getMonth();
            rapatPerBulan[bulan]++;
        });
        
        const persentaseTugas = totalTugas > 0 ? (tugasSelesai / totalTugas) * 100 : 0;

        return {
            stats: { totalRapat, totalTugas, tugasSelesai, persentaseTugas },
            rapatPerBulanChart: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
                datasets: [{ label: 'Jumlah Rapat', data: rapatPerBulan, backgroundColor: '#60a5fa', borderRadius: 4 }],
            },
        };
    }, [risalahList]);

    const handleFormChange = (e) => setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const handleTogglePublish = (e) => setFormState(prev => ({ ...prev, isPublished: e.target.checked }));
    
    const handleAddActionItem = () => {
        if (!currentActionItem.tugas.trim() || !currentActionItem.penanggungJawab.trim()) return setToastMessage('Deskripsi tugas dan PIC wajib diisi.');
        setFormState(prev => ({...prev, actionItems: [...prev.actionItems, {...currentActionItem, id: Date.now()}]}));
        setCurrentActionItem({ tugas: '', penanggungJawab: '', status: 'Belum Dikerjakan' });
    };
    const handleRemoveActionItem = (id) => setFormState(prev => ({...prev, actionItems: prev.actionItems.filter(item => item.id !== id)}));
    
    const handleToggleActionItemStatus = (id) => {
        setFormState(prev => ({
            ...prev,
            actionItems: prev.actionItems.map(item =>
                item.id === id
                    ? { ...item, status: item.status === 'Selesai' ? 'Belum Dikerjakan' : 'Selesai' }
                    : item
            )
        }));
    };
    
    const handleAddLampiran = () => {
        if (!currentLampiran.namaFile.trim() || !currentLampiran.link.trim()) return setToastMessage('Nama file dan link wajib diisi.');
        setFormState(prev => ({...prev, lampiran: [...prev.lampiran, {...currentLampiran, id: Date.now()}]}));
        setCurrentLampiran({ namaFile: '', link: '' });
    };
    const handleRemoveLampiran = (id) => setFormState(prev => ({...prev, lampiran: prev.lampiran.filter(item => item.id !== id)}));

    const handleSimpan = async (e) => {
        e.preventDefault();
        if (!formState.namaRapat || !formState.tanggalRapat) return setToastMessage("Nama dan Tanggal Rapat wajib diisi.");
        try {
            if (editingId) {
                await updateDoc(doc(db, "risalah_rapat", editingId), { ...formState, updatedAt: serverTimestamp() });
                await logActivity(`Memperbarui risalah: "${formState.namaRapat}"`);
                setToastMessage('Risalah rapat berhasil diperbarui!');
            } else {
                await addDoc(collection(db, "risalah_rapat"), { ...formState, createdAt: serverTimestamp() });
                await logActivity(`Menambahkan risalah: "${formState.namaRapat}"`);
                setToastMessage('Risalah rapat berhasil ditambahkan!');
            }
            closeModal();
        } catch (error) { setToastMessage('Gagal menyimpan: ' + error.message); }
    };
    const handleEdit = (item) => { setFormState({ ...initialFormState, ...item }); setEditingId(item.id); setIsModalOpen(true); };
    const handleHapus = (id, namaRapat) => {
        setConfirmProps({ 
            show: true, 
            message: `Yakin ingin menghapus risalah "${namaRapat}"?`,
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, "risalah_rapat", id));
                    await logActivity(`Menghapus risalah: "${namaRapat}"`);
                    setToastMessage('Risalah rapat berhasil dihapus!');
                } catch (error) { 
                    setToastMessage('Gagal menghapus: ' + error.message); 
                }
                setConfirmProps({ show: false });
            }
        });
    };
    const openModalTambah = () => { setEditingId(null); setFormState(initialFormState); setIsModalOpen(true); };
    const closeModal = () => { setIsModalOpen(false); setEditingId(null); };

    const isSekjenPusat = (() => {
        if (profil?.role_global === 'master') return true;
        if (!activeRole) return false;
        const div = (activeRole.division || '').toLowerCase();
        const pos = (activeRole.position || '').toLowerCase();
        return activeRole.entity_id === 'bem_pusat' && (
            div.includes('sekretariat') || div.includes('sekjen') || div.includes('sekretaris') ||
            pos.includes('sekretaris') || pos.includes('sekjen')
        );
    })();

    if (!isSekjenPusat) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#f8fafc', padding: 24, boxSizing: 'border-box' }}>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 40, textAlign: 'center', maxWidth: 420, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' }}>
                <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: 16 }} />
                <h2 style={{ margin: '0 0 8px', color: '#1e293b' }}>Akses Ditolak</h2>
                <p style={{ color: '#64748b', margin: '0 0 24px' }}>Hanya Sekretariat Jenderal yang dapat mengakses halaman ini.</p>
                <button onClick={() => navigate('/admin')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                    <ArrowLeft size={18}/> Kembali
                </button>
            </div>
        </div>
    );

    return (
        <div className="admin-page">
            <ConfirmDialog
                open={!!confirmProps.show}
                message={confirmProps.message}
                confirmLabel="Ya, Hapus"
                cancelLabel="Batal"
                danger
                onConfirm={confirmProps.onConfirm}
                onCancel={() => setConfirmProps({ show: false })}
            />
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}

            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content large">
                        <div className="modal-header"><h3>{editingId ? 'Edit Risalah Rapat' : 'Tambah Risalah Baru'}</h3><button aria-label="Tutup" onClick={closeModal} className="close-button"><X size={20}/></button></div>
                        <form onSubmit={handleSimpan} className="modal-form">
                            <div className="modal-body">
                                <div className="form-section"><h4 className="form-section-title">Informasi Rapat</h4>
                                    <div className="form-group"><label className="label">Nama/Agenda Rapat</label><input maxLength={300} name="namaRapat" value={formState.namaRapat} onChange={handleFormChange} className="input" required /></div>
                                    <div className="form-grid-2-col">
                                        <div className="form-group"><label className="label">Tanggal Rapat</label><input name="tanggalRapat" type="date" value={formState.tanggalRapat} onChange={handleFormChange} className="input" required /></div>
                                        <div className="form-group"><label className="label">Pemimpin Rapat</label><input maxLength={300} name="pemimpinRapat" value={formState.pemimpinRapat} onChange={handleFormChange} className="input" /></div>
                                    </div>
                                    {/* PERBAIKAN KEAMANAN KRITIS (2026-07-30): toggle eksplisit publikasi ke halaman publik */}
                                    <div className="form-group publish-toggle-group">
                                        <label className="publish-toggle-label">
                                            <input type="checkbox" checked={!!formState.isPublished} onChange={handleTogglePublish} />
                                            <span>Publikasikan ke halaman publik Risalah Rapat</span>
                                        </label>
                                        <small className="publish-toggle-hint">Jika tidak dicentang, risalah ini bersifat internal dan hanya terlihat oleh admin BEM Pusat.</small>
                                    </div>
                                </div>
                                <div className="form-section"><h4 className="form-section-title">Isi Rapat</h4>
                                    <div className="form-group"><label className="label">Notulensi / Ringkasan Pembahasan</label><textarea name="notulensi" value={formState.notulensi} onChange={handleFormChange} className="input" rows="7"></textarea></div>
                                    <div className="form-group"><label className="label">Keputusan yang Dihasilkan</label><textarea name="hasilKeputusan" value={formState.hasilKeputusan} onChange={handleFormChange} className="input" rows="4"></textarea></div>
                                </div>
                                <div className="form-section"><h4 className="form-section-title">Daftar Hadir</h4>
                                    <div className="form-group"><label className="label">Tulis satu nama per baris (akan dinomori otomatis)</label><textarea name="daftarHadir" value={formState.daftarHadir} onChange={handleFormChange} className="input" rows="5" placeholder="1. John Doe&#10;2. Jane Smith"></textarea></div>
                                </div>
                                <div className="form-section"><h4 className="form-section-title">Tugas & Tindak Lanjut</h4>
                                    <div className="repeater-list">
                                        {formState.actionItems.map(item => (
                                            <div key={item.id} className={`repeater-item ${item.status === 'Selesai' ? 'done' : ''}`}>
                                                <button type="button" className="status-toggle-button" aria-pressed={item.status === 'Selesai'} aria-label={`Tandai tindak lanjut ${item.status === 'Selesai' ? 'belum selesai' : 'selesai'}`} onClick={() => handleToggleActionItemStatus(item.id)}><CheckSquare size={16} /></button>
                                                <span><strong>{item.penanggungJawab}:</strong> {item.tugas}</span>
                                                <button aria-label="Hapus" type="button" onClick={() => handleRemoveActionItem(item.id)} className="button-icon-small danger"><X size={12}/></button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="form-group-flex repeater-form">
                                        <input maxLength={300} value={currentActionItem.tugas} onChange={e => setCurrentActionItem(p => ({...p, tugas: e.target.value}))} className="input" placeholder="Deskripsi Tugas" style={{flex:2}}/>
                                        <input maxLength={300} value={currentActionItem.penanggungJawab} onChange={e => setCurrentActionItem(p => ({...p, penanggungJawab: e.target.value}))} className="input" placeholder="Penanggung Jawab (PIC)"/>
                                        <button type="button" onClick={handleAddActionItem} className="button button-secondary">Tambah Tugas</button>
                                    </div>
                                </div>
                                <div className="form-section"><h4 className="form-section-title">Lampiran Dokumen</h4>
                                    <div className="repeater-list">{formState.lampiran.map(item => (<div key={item.id} className="repeater-item"><span>{item.namaFile}</span><button aria-label="Hapus" type="button" onClick={() => handleRemoveLampiran(item.id)} className="button-icon-small danger"><X size={12}/></button></div>))}</div>
                                    <div className="form-group-flex repeater-form">
                                        <input maxLength={300} value={currentLampiran.namaFile} onChange={e => setCurrentLampiran(p => ({...p, namaFile: e.target.value}))} className="input" placeholder="Nama File" style={{flex:2}}/>
                                        <div className="input-with-icon" style={{flex: 3}}><LinkIcon size={16}/><input maxLength={500} value={currentLampiran.link} onChange={e => setCurrentLampiran(p => ({...p, link: e.target.value}))} className="input" placeholder="https://..."/></div>
                                        <button type="button" onClick={handleAddLampiran} className="button button-secondary">Tambah Link</button>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-actions"><button type="button" onClick={closeModal} className="button button-secondary">Batal</button><button type="submit" className="button button-success"><Save size={16}/> {editingId ? 'Simpan Perubahan' : 'Simpan'}</button></div>
                        </form>
                    </div>
                </div>
            )}

            <header className="page-header"><div><h1 className="page-title">Dashboard Risalah Rapat</h1><p className="page-subtitle">Analisis dan kelola produktivitas serta hasil rapat organisasi.</p></div></header>
            
            <div className="stat-card-grid">
                <div className="stat-card"><h4>Total Rapat</h4><p>{dashboardData.stats.totalRapat}</p></div>
                <div className="stat-card"><h4>Total Tugas</h4><p>{dashboardData.stats.totalTugas}</p></div>
                <div className="stat-card"><h4>Tugas Selesai</h4><p>{dashboardData.stats.tugasSelesai}</p></div>
                <div className="stat-card"><h4>Penyelesaian Tugas</h4><p>{dashboardData.stats.persentaseTugas.toFixed(1)}%</p></div>
            </div>

            <div className="chart-grid">
                <div className="card">
                    <h3 className="card-title">Frekuensi Rapat per Bulan</h3>
                    <div className="chart-container-wrapper">
                        <Bar data={dashboardData.rapatPerBulanChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="list-header"><h3 className="card-title">Arsip Risalah Rapat</h3><button onClick={openModalTambah} className="button button-primary"><Plus size={16}/> Tambah Risalah</button></div>
                <div className="item-list">
                    {loading ? <p>Memuat...</p> : (
                        risalahList.length > 0 ? risalahList.map(item => (
                            <div key={item.id} className="list-item-condensed risalah-item">
                                <div className="item-main-info">
                                    <strong title={item.namaRapat}>{item.namaRapat}</strong>
                                    <small><Calendar size={12}/> {new Date(item.tanggalRapat + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}</small>
                                </div>
                                <div className="item-meta-indicators">
                                    {/* PERBAIKAN KEAMANAN KRITIS (2026-07-30): indikator status publikasi agar Sekjen bisa melihat sekilas tanpa membuka tiap risalah */}
                                    <span className={`publish-badge ${item.isPublished ? 'is-public' : 'is-internal'}`}>{item.isPublished ? 'Publik' : 'Internal'}</span>
                                    {item.daftarHadir && <span><Users size={14} title="Jumlah Peserta" /> {item.daftarHadir.split('\n').filter(Boolean).length}</span>}
                                    {item.actionItems?.length > 0 && <span><CheckSquare size={14} title="Jumlah Tugas" /> {item.actionItems.length}</span>}
                                    {item.lampiran?.length > 0 && <span><Paperclip size={14} title="Jumlah Lampiran" /> {item.lampiran.length}</span>}
                                </div>
                                <div className="item-actions">
                                    <button aria-label="Edit" onClick={() => handleEdit(item)} className="button-icon"><Pencil size={14}/></button>
                                    <button aria-label="Hapus" onClick={() => handleHapus(item.id, item.namaRapat)} className="button-icon danger"><Trash2 size={14}/></button>
                                </div>
                            </div>
                        )) : <EmptyState text="Belum Ada Risalah" subtext="Klik tombol 'Tambah Risalah' untuk memulai."/>
                    )}
                </div>
            </div>
            
            <button onClick={() => navigate("/admin")} className="button button-secondary" style={{width: '100%', marginTop: '8px'}}><ArrowLeft size={16}/> Kembali ke Dashboard</button>
        </div>
    );
};


export default AdminRisalah;