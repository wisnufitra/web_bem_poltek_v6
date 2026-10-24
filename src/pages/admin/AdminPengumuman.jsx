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
import InlineCss from '../../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './AdminPengumuman.styles';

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
                <InlineCss css={INLINE_CSS_1} />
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
                            <input maxLength={300} type="text" placeholder="e.g., Pendaftaran Beasiswa Dibuka" value={judul} onChange={(e) => setJudul(e.target.value)} className="ap-input" />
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
                            <input maxLength={500} type="text" placeholder="https://..." value={tautan} onChange={(e) => setTautan(e.target.value)} className="ap-input" />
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
                                        <button aria-label="Edit" onClick={() => openEditModal(item)} className="ap-action-btn"><Pencil size={14} /></button>
                                        <button aria-label="Hapus" onClick={() => handleHapus(item)} className="ap-action-btn danger"><Trash2 size={14} /></button>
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
                            <button aria-label="Tutup" onClick={() => setShowEditModal(false)} className="ap-close-btn"><X size={20} /></button>
                        </div>
                        <div className="ap-form-grid">
                            <div className="ap-form-group">
                                <label className="ap-label">Judul:</label>
                                <input maxLength={300} className="ap-input" value={editData.judul} onChange={(e) => setEditData(p => ({ ...p, judul: e.target.value }))} />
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
                                <input maxLength={300} className="ap-input" value={editData.tautan || ''} onChange={(e) => setEditData(p => ({ ...p, tautan: e.target.value }))} />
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
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default AdminPengumuman;
