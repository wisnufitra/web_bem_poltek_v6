// src/pages/admin/AdminPengumuman.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import {
    collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy,
    updateDoc, where, getDoc, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import {
    Megaphone, Plus, X, Save, Trash2, Pencil, Eye, EyeOff, Loader2,
    ShieldAlert, ArrowLeft, Link as LinkIcon, Info, Users, Globe
} from 'lucide-react';
import { Toast } from '../../components/common/Toast';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const EmptyState = () => (
    <div className="ap-empty-state">
        <Megaphone size={48} />
        <p className="ap-empty-state-text">Belum ada pengumuman</p>
        <p className="ap-empty-state-subtext">Mulai tambahkan pengumuman baru di formulir di atas.</p>
    </div>
);

const KATEGORI_OPTIONS = [
    { value: 'info', label: 'Info', bg: '#dbeafe', text: '#2563eb' },
    { value: 'penting', label: 'Penting', bg: '#fef3c7', text: '#f59e0b' },
    { value: 'sukses', label: 'Sukses', bg: '#dcfce7', text: '#16a34a' },
    { value: 'peringatan', label: 'Peringatan', bg: '#fee2e2', text: '#ef4444' },
];

const getKategoriInfo = (value) => KATEGORI_OPTIONS.find(k => k.value === value) || KATEGORI_OPTIONS[0];

// Helper: Firestore Timestamp -> string "yyyy-mm-dd" untuk <input type="date">
const timestampToDateInput = (ts) => {
    if (!ts) return '';
    try {
        const d = ts.toDate ? ts.toDate() : new Date(ts);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    } catch {
        return '';
    }
};

const AdminPengumuman = () => {
    const navigate = useNavigate();

    // ✅ SISTEM KEAMANAN TERPUSAT
    const { activeRole, profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';
    const isAdmin = profil?.role_global === 'admin' || isMaster;

    const [pengumumanList, setPengumumanList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [orgEntities, setOrgEntities] = useState({});

    const [isFormVisible, setIsFormVisible] = useState(false);
    const [judul, setJudul] = useState('');
    const [isi, setIsi] = useState('');
    const [kategori, setKategori] = useState('info');
    const [tautan, setTautan] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    const [targetType, setTargetType] = useState('umum');
    const [targetOrgIds, setTargetOrgIds] = useState([]);
    const [saving, setSaving] = useState(false);

    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [confirmProps, setConfirmProps] = useState({ show: false });
    const [successMessage, setSuccessMessage] = useState('');

    // --- Ambil daftar organisasi (hanya diperlukan untuk Master) ---
    useEffect(() => {
        if (!isMaster) return;
        const fetchEntities = async () => {
            try {
                const snap = await getDoc(doc(db, 'master_metadata', 'organization_structure'));
                if (snap.exists() && snap.data().entities) {
                    setOrgEntities(snap.data().entities);
                }
            } catch (error) {
                console.error('Gagal mengambil daftar organisasi:', error);
            }
        };
        fetchEntities();
    }, [isMaster]);

    // --- Ambil daftar pengumuman (Master = semua, Admin = miliknya sendiri saja) ---
    useEffect(() => {
        if (!isAdmin) { setLoading(false); return; }

        let q;
        if (isMaster) {
            q = query(collection(db, 'pengumuman'), orderBy('createdAt', 'desc'));
        } else {
            const uid = auth.currentUser?.uid;
            if (!uid) { setLoading(false); return; }
            // Filter di sisi query Firestore (bukan filter tampilan) agar admin non-master
            // hanya menerima dokumen miliknya sendiri.
            q = query(
                collection(db, 'pengumuman'),
                where('pembuatUid', '==', uid),
                orderBy('createdAt', 'desc')
            );
        }

        const unsub = onSnapshot(q, (snapshot) => {
            setPengumumanList(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
            setLoading(false);
        }, (error) => {
            console.error('Gagal memuat pengumuman:', error);
            setLoading(false);
        });

        return () => unsub();
    }, [isAdmin, isMaster]);

    const resetForm = () => {
        setJudul(''); setIsi(''); setKategori('info'); setTautan(''); setExpiresAt('');
        setTargetType('umum'); setTargetOrgIds([]);
    };

    const toggleTargetOrg = (orgId) => {
        setTargetOrgIds((prev) => prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]);
    };

    // Menentukan data target berdasarkan role. Untuk Admin (non-master), target
    // otomatis terkunci ke organisasi aktifnya (activeRole) — tidak bisa dipilih bebas.
    // `targetEntityIds`/`targetEntityNames` selalu array (bahkan untuk admin non-master yang
    // cuma py 1 organisasi) supaya Pengumuman.js/NotificationBell.jsx cukup 1 pola filter saja.
    const buildTargetData = () => {
        if (isMaster) {
            if (targetType === 'organisasi') {
                if (targetOrgIds.length === 0) return null;
                const names = targetOrgIds.map((id) => orgEntities[id]?.name || id);
                return { targetType: 'organisasi', targetEntityIds: targetOrgIds, targetEntityNames: names };
            }
            // 'umum' (publik, tanpa login) atau 'mahasiswa' (semua mahasiswa, perlu login)
            return { targetType, targetEntityIds: [], targetEntityNames: [] };
        }
        if (!activeRole?.entity_id) return null;
        return { targetType: 'organisasi', targetEntityIds: [activeRole.entity_id], targetEntityNames: [activeRole.entity_name || activeRole.entity_id] };
    };

    const isFormLocked = !isMaster && !activeRole?.entity_id;

    const handleSubmit = async (publish) => {
        if (!judul.trim() || !isi.trim()) {
            setSuccessMessage('Judul dan isi pengumuman tidak boleh kosong.');
            return;
        }
        const targetData = buildTargetData();
        if (!targetData) {
            setSuccessMessage(isMaster
                ? 'Pilih organisasi tujuan terlebih dahulu.'
                : 'Anda tidak memiliki organisasi aktif untuk membuat pengumuman.');
            return;
        }
        const user = auth.currentUser;
        if (!user) return;

        setSaving(true);
        try {
            await addDoc(collection(db, 'pengumuman'), {
                judul: judul.trim(),
                isi: isi.trim(),
                kategori,
                ...targetData,
                isPublished: publish,
                tautan: tautan.trim() || null,
                pembuat: profil?.namaTampilan || user.email,
                pembuatUid: user.uid,
                createdAt: serverTimestamp(),
                expiresAt: expiresAt ? Timestamp.fromDate(new Date(expiresAt)) : null,
            });
            await logActivity(`Membuat pengumuman: "${judul.trim()}"`);
            resetForm();
            setIsFormVisible(false);
            setSuccessMessage(publish ? 'Pengumuman berhasil diterbitkan!' : 'Pengumuman berhasil disimpan sebagai draft!');
        } catch (error) {
            console.error('Gagal menyimpan pengumuman:', error);
            setSuccessMessage('Gagal menyimpan pengumuman.');
        } finally {
            setSaving(false);
        }
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        handleSubmit(true);
    };

    const handleHapus = (item) => {
        setConfirmProps({
            show: true,
            message: `Yakin ingin menghapus pengumuman "${item.judul}"?`,
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, 'pengumuman', item.id));
                    await logActivity(`Menghapus pengumuman: "${item.judul}"`);
                    setSuccessMessage('Pengumuman berhasil dihapus!');
                } catch (error) {
                    console.error('Gagal menghapus pengumuman:', error);
                    setSuccessMessage('Gagal menghapus pengumuman.');
                } finally {
                    setConfirmProps({ show: false });
                }
            }
        });
    };

    const handleTogglePublished = async (item) => {
        try {
            await updateDoc(doc(db, 'pengumuman', item.id), { isPublished: !item.isPublished });
            await logActivity(`Mengubah status publikasi pengumuman: "${item.judul}"`);
        } catch (error) {
            console.error('Gagal mengubah status publikasi:', error);
        }
    };

    const openEditModal = (item) => {
        setEditData({ ...item, expiresAtInput: timestampToDateInput(item.expiresAt) });
        setShowEditModal(true);
    };

    const handleUpdate = async () => {
        if (!editData || !editData.id) return;
        if (!editData.judul?.trim() || !editData.isi?.trim()) {
            setSuccessMessage('Judul dan isi pengumuman tidak boleh kosong.');
            return;
        }
        try {
            await updateDoc(doc(db, 'pengumuman', editData.id), {
                judul: editData.judul.trim(),
                isi: editData.isi.trim(),
                kategori: editData.kategori,
                tautan: (editData.tautan || '').trim() || null,
                expiresAt: editData.expiresAtInput ? Timestamp.fromDate(new Date(editData.expiresAtInput)) : null,
            });
            await logActivity(`Mengedit pengumuman: "${editData.judul.trim()}"`);
            setShowEditModal(false);
            setSuccessMessage('Pengumuman berhasil diperbarui!');
        } catch (error) {
            console.error('Gagal memperbarui pengumuman:', error);
            setSuccessMessage('Gagal memperbarui pengumuman.');
        }
    };

    // 'semua' adalah alias LAMA untuk 'mahasiswa' (nama field lama sebelum tier 'umum' publik
    // ditambahkan 2026-07-28) -- dipertahankan supaya dokumen lama tetap terbaca benar.
    const targetLabel = (item) => {
        if (item.targetType === 'umum') return 'Umum (Publik)';
        if (item.targetType === 'semua' || item.targetType === 'mahasiswa') return 'Semua Mahasiswa';
        const names = item.targetEntityNames || (item.targetEntityName ? [item.targetEntityName] : []);
        return names.length > 0 ? names.join(', ') : 'Organisasi';
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <Loader2 className="ap-animate-spin" size={48} color="#2563eb" />
            </div>
        );
    }

    // ✅ TAMPILAN BLOKIR (pola sama dengan AdminLayanan.js)
    if (!isAdmin) {
        return (
            <div className="ap-access-denied-wrapper">
                <style>{`
                    .ap-access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .ap-denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .ap-denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .ap-denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .ap-btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .ap-btn-back-home:hover { opacity: 0.8; }
                `}</style>
                <div className="ap-denied-card">
                    <ShieldAlert size={80} color="#ef4444" style={{ margin: '0 auto' }} />
                    <h2>Akses Ditolak</h2>
                    <p>Hanya Admin organisasi atau Master yang dapat mengelola pengumuman.</p>
                    <button className="ap-btn-back-home" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={18} /> Kembali ke Beranda
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-pengumuman-page">
            <ConfirmDialog
                open={!!confirmProps.show}
                message={confirmProps.message}
                confirmLabel="Ya, Hapus"
                cancelLabel="Batal"
                danger
                onConfirm={confirmProps.onConfirm}
                onCancel={() => setConfirmProps({ show: false })}
            />
            {successMessage && <Toast message={successMessage} onClose={() => setSuccessMessage('')} />}

            <header className="ap-header">
                <div>
                    <h1 className="ap-title">Kelola Pengumuman</h1>
                    <p className="ap-subtitle">Buat, edit, dan publikasikan pengumuman untuk mahasiswa atau organisasi tertentu.</p>
                </div>
            </header>

            <div className="ap-card">
                <button onClick={() => setIsFormVisible(!isFormVisible)} className="ap-btn ap-btn-primary ap-btn-full">
                    {isFormVisible ? <><X size={16} /> Tutup Form</> : <><Plus size={16} /> Tambah Pengumuman Baru</>}
                </button>

                {isFormVisible && (
                    <form onSubmit={handleFormSubmit} className="ap-form-grid">
                        <div className="ap-form-group">
                            <label className="ap-label">Judul Pengumuman:</label>
                            <input type="text" placeholder="e.g., Pendaftaran Beasiswa Dibuka" value={judul} onChange={(e) => setJudul(e.target.value)} className="ap-input" />
                        </div>
                        <div className="ap-form-group">
                            <label className="ap-label">Isi Pengumuman:</label>
                            <textarea className="ap-input" rows="4" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tuliskan detail pengumuman di sini..." />
                        </div>
                        <div className="ap-form-flex">
                            <div className="ap-form-group">
                                <label className="ap-label">Kategori:</label>
                                <select className="ap-input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                                    {KATEGORI_OPTIONS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                                </select>
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label">Tanggal Kedaluwarsa (opsional):</label>
                                <input type="date" className="ap-input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                            </div>
                        </div>
                        <div className="ap-form-group">
                            <label className="ap-label">Tautan (opsional):</label>
                            <input type="text" placeholder="https://..." value={tautan} onChange={(e) => setTautan(e.target.value)} className="ap-input" />
                        </div>

                        {/* --- TARGET AUDIENS --- */}
                        <div className="ap-form-group">
                            <label className="ap-label">Target Audiens:</label>
                            {isMaster ? (
                                <>
                                    <div className="ap-radio-row">
                                        <label className="ap-radio-option">
                                            <input type="radio" name="targetType" checked={targetType === 'umum'} onChange={() => setTargetType('umum')} />
                                            <Globe size={16} /> Umum (Publik, tanpa login)
                                        </label>
                                        <label className="ap-radio-option">
                                            <input type="radio" name="targetType" checked={targetType === 'mahasiswa'} onChange={() => setTargetType('mahasiswa')} />
                                            <Users size={16} /> Semua Mahasiswa (perlu login)
                                        </label>
                                        <label className="ap-radio-option">
                                            <input type="radio" name="targetType" checked={targetType === 'organisasi'} onChange={() => setTargetType('organisasi')} />
                                            <Users size={16} /> Organisasi Tertentu
                                        </label>
                                    </div>
                                    {targetType === 'organisasi' && (
                                        <div className="ap-org-checklist">
                                            {Object.values(orgEntities).length === 0 && (
                                                <small style={{ color: '#94a3b8' }}>Memuat daftar organisasi...</small>
                                            )}
                                            {Object.values(orgEntities).map((ent) => (
                                                <label key={ent.id} className="ap-org-checkbox">
                                                    <input
                                                        type="checkbox"
                                                        checked={targetOrgIds.includes(ent.id)}
                                                        onChange={() => toggleTargetOrg(ent.id)}
                                                    />
                                                    {ent.name}
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                activeRole?.entity_id ? (
                                    <div className="ap-target-info">
                                        <Info size={16} /> Pengumuman akan ditargetkan ke: <strong>&nbsp;{activeRole.entity_name}</strong>
                                    </div>
                                ) : (
                                    <div className="ap-target-warning">
                                        <ShieldAlert size={16} /> Anda tidak memiliki organisasi aktif untuk membuat pengumuman.
                                    </div>
                                )
                            )}
                        </div>

                        <div className="ap-form-actions">
                            <button type="button" onClick={() => handleSubmit(false)} disabled={saving || isFormLocked} className="ap-btn ap-btn-secondary">
                                {saving ? <Loader2 size={16} className="ap-animate-spin" /> : <Save size={16} />} Simpan sebagai Draft
                            </button>
                            <button type="submit" disabled={saving || isFormLocked} className="ap-btn ap-btn-success">
                                {saving ? <Loader2 size={16} className="ap-animate-spin" /> : <Megaphone size={16} />} Terbitkan Sekarang
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <div className="ap-card">
                <div className="ap-list-header">
                    <h3 className="ap-card-title">Daftar Pengumuman</h3>
                </div>
                {pengumumanList.length === 0 ? <EmptyState /> : (
                    <div className="ap-announcement-list">
                        {pengumumanList.map((item) => {
                            const kInfo = getKategoriInfo(item.kategori);
                            return (
                                <div key={item.id} className={`ap-announcement-item ${!item.isPublished ? 'unpublished' : ''}`}>
                                    <div className="ap-announcement-content">
                                        <div className="ap-announcement-top">
                                            <span className="ap-kategori-badge" style={{ backgroundColor: kInfo.bg, color: kInfo.text }}>{kInfo.label}</span>
                                            <strong>{item.judul}</strong>
                                        </div>
                                        <small className="ap-announcement-meta">
                                            Target: {targetLabel(item)} &middot; Oleh: {item.pembuat || '-'}
                                        </small>
                                    </div>
                                    <div className="ap-announcement-actions">
                                        <button onClick={() => handleTogglePublished(item)} className={`ap-status-btn ${item.isPublished ? 'active' : ''}`}>
                                            {item.isPublished ? <><Eye size={14} /> Aktif</> : <><EyeOff size={14} /> Draft</>}
                                        </button>
                                        <button onClick={() => openEditModal(item)} className="ap-action-btn"><Pencil size={14} /></button>
                                        <button onClick={() => handleHapus(item)} className="ap-action-btn danger"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showEditModal && editData && (
                <div className="ap-modal-overlay">
                    <div className="ap-modal-content">
                        <div className="ap-modal-header">
                            <h3>Edit Pengumuman</h3>
                            <button onClick={() => setShowEditModal(false)} className="ap-close-btn"><X size={20} /></button>
                        </div>
                        <div className="ap-form-grid">
                            <div className="ap-form-group">
                                <label className="ap-label">Judul:</label>
                                <input className="ap-input" value={editData.judul} onChange={(e) => setEditData(p => ({ ...p, judul: e.target.value }))} />
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label">Isi:</label>
                                <textarea className="ap-input" rows="4" value={editData.isi} onChange={(e) => setEditData(p => ({ ...p, isi: e.target.value }))} />
                            </div>
                            <div className="ap-form-flex">
                                <div className="ap-form-group">
                                    <label className="ap-label">Kategori:</label>
                                    <select className="ap-input" value={editData.kategori} onChange={(e) => setEditData(p => ({ ...p, kategori: e.target.value }))}>
                                        {KATEGORI_OPTIONS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                                    </select>
                                </div>
                                <div className="ap-form-group">
                                    <label className="ap-label">Tanggal Kedaluwarsa:</label>
                                    <input type="date" className="ap-input" value={editData.expiresAtInput || ''} onChange={(e) => setEditData(p => ({ ...p, expiresAtInput: e.target.value }))} />
                                </div>
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label"><LinkIcon size={14} style={{ verticalAlign: 'middle' }} /> Tautan:</label>
                                <input className="ap-input" value={editData.tautan || ''} onChange={(e) => setEditData(p => ({ ...p, tautan: e.target.value }))} />
                            </div>
                            <div className="ap-target-info">
                                <Info size={16} /> Target: <strong>&nbsp;{targetLabel(editData)}</strong> (tidak dapat diubah)
                            </div>
                        </div>
                        <div className="ap-modal-actions">
                            <button onClick={handleUpdate} className="ap-btn ap-btn-success"><Save size={16} /> Simpan Perubahan</button>
                            <button onClick={() => setShowEditModal(false)} className="ap-btn ap-btn-secondary">Batal</button>
                        </div>
                    </div>
                </div>
            )}
            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    .admin-pengumuman-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .admin-pengumuman-page * { box-sizing: border-box; }

    .ap-header { margin-bottom: 24px; }
    .ap-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .ap-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }

    .ap-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .ap-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }

    .ap-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 1rem; transition: 0.2s; font-family: inherit; }
    .ap-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

    .ap-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }

    .ap-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .ap-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .ap-btn-primary { background-color: #2563eb; color: white; } .ap-btn-primary:hover { background-color: #1d4ed8; }
    .ap-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .ap-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a; }
    .ap-btn-success { background-color: #16a34a; color: white; } .ap-btn-success:hover { background-color: #15803d; }
    .ap-btn-danger { background-color: #ef4444; color: white; } .ap-btn-danger:hover { background-color: #dc2626; }
    .ap-btn-full { width: 100%; }

    .ap-form-grid { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; }
    .ap-form-group { width: 100%; }
    .ap-form-flex { display: flex; flex-direction: column; gap: 16px; }
    .ap-form-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .ap-form-actions .ap-btn { flex: 1; min-width: 180px; }

    .ap-radio-row { display: flex; gap: 16px; flex-wrap: wrap; }
    .ap-radio-option { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; font-weight: 600; color: #334155; cursor: pointer; }

    .ap-org-checklist { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; max-height: 220px; overflow-y: auto; background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .ap-org-checkbox { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: #334155; cursor: pointer; }

    .ap-target-info { display: flex; align-items: center; gap: 6px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 8px; padding: 10px 14px; font-size: 0.9rem; }
    .ap-target-warning { display: flex; align-items: center; gap: 6px; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 14px; font-size: 0.9rem; }

    .ap-list-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }

    .ap-announcement-list { display: flex; flex-direction: column; gap: 12px; }
    .ap-announcement-item { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; transition: 0.2s; }
    .ap-announcement-item:hover { box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .ap-announcement-item.unpublished { background-color: #f8fafc; opacity: 0.8; }

    .ap-announcement-content { flex-grow: 1; min-width: 0; }
    .ap-announcement-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; flex-wrap: wrap; }
    .ap-announcement-top strong { color: #1e293b; font-size: 1.05rem; }
    .ap-announcement-meta { display: block; color: #64748b; font-size: 0.85rem; }

    .ap-kategori-badge { font-size: 0.7rem; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; white-space: nowrap; }

    .ap-announcement-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .ap-status-btn { font-size: 0.8rem; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; transition: 0.2s; }
    .ap-status-btn.active { background-color: #dcfce7; color: #166534; }
    .ap-status-btn:not(.active) { background-color: #f1f5f9; color: #475569; }

    .ap-action-btn { padding: 8px; border-radius: 8px; border: none; background-color: #f1f5f9; color: #475569; cursor: pointer; transition: 0.2s; }
    .ap-action-btn:hover { background-color: #e2e8f0; color: #0f172a; }
    .ap-action-btn.danger { background: #fef2f2; color: #ef4444; }
    .ap-action-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }

    .ap-toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: apSlideDown 0.3s ease; font-weight: 600; }

    .ap-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .ap-modal-content { background-color: white; padding: 24px; border-radius: 16px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; overflow-y: auto; }
    .ap-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
    .ap-modal-header h3 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0; }
    .ap-close-btn { background: none; border: none; cursor: pointer; color: #94a3b8; transition: 0.2s; } .ap-close-btn:hover { color: #ef4444; transform: rotate(90deg); }
    .ap-modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }

    .ap-small-modal { max-width: 400px; text-align: center; }
    .ap-modal-title { margin: 0 0 20px 0; font-size: 1.1rem; color: #1e293b; line-height: 1.5; }

    .ap-empty-state { text-align: center; padding: 60px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1; }
    .ap-empty-state svg { color: #94a3b8; margin-bottom: 16px; }
    .ap-empty-state-text { font-size: 1.2rem; font-weight: 700; color: #1e293b; margin: 0; }
    .ap-empty-state-subtext { margin: 8px 0 0; color: #64748b; }

    .ap-animate-spin { animation: apSpin 1s linear infinite; }
    @keyframes apSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes apSlideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (min-width: 769px) {
        .ap-form-flex { flex-direction: row; }
        .ap-form-flex .ap-form-group { flex: 1; }
        .ap-list-header { flex-direction: row; justify-content: space-between; align-items: center; }
    }

    @media (max-width: 768px) {
        .admin-pengumuman-page { padding: 16px; }
        .ap-card { padding: 16px; }
        .ap-title { font-size: 1.4rem; }
        .ap-form-actions { flex-direction: column; }
        .ap-form-actions .ap-btn { width: 100%; min-width: 0; }
        .ap-announcement-item { flex-wrap: wrap; gap: 12px; padding: 12px; }
        .ap-announcement-content { flex-basis: 100%; }
        .ap-announcement-actions { flex-basis: 100%; justify-content: flex-start; margin-top: 4px; border-top: 1px dashed #e2e8f0; padding-top: 12px; }
        .ap-radio-row { flex-direction: column; gap: 10px; }
        .ap-modal-content { padding: 16px; }
    }
`;

export default AdminPengumuman;
