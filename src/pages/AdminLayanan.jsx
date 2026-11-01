// src/pages/admin/Layanan.js
import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy, updateDoc, writeBatch, setDoc } from "firebase/firestore";
import { useAdmin } from '../layouts/AdminLayout'; // ✅ IMPORT CONTEXT ADMIN
import { logActivity } from "../utils/logActivity";

import { 
    Handshake, Plus, ChevronDown, Trash2, Pencil, GripVertical, Eye, EyeOff, Save, Loader2, Filter, X, 
    FileText, Mail, ClipboardList, FileSignature, PenSquare, Archive, BookMarked,
    CalendarDays, CalendarCheck, Clock, Hourglass, Timer, CalendarPlus, AlarmClock,
    Building, MapPin, School, Home, Key, Library,
    Sparkles, PartyPopper, Megaphone, Link, Star, Info, HelpCircle, Award, LifeBuoy,
    Landmark, Wallet, Coins, Receipt, Banknote,
    Ticket, Users, Flag, Swords, ShieldAlert, ArrowLeft
} from 'lucide-react';
import { Toast } from '../components/common/Toast';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { reportSnapshotError } from '../utils/snapshotError';
import { notify } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './AdminLayanan.styles';

// Tautan layanan: alamat web penuh, halaman di situs ini (diawali /), email, atau telepon
const LINK_OK = /^(https?:\/\/\S+|\/\S*|mailto:\S+|tel:\S+)$/i;

const iconComponents = {
    Handshake, Plus, ChevronDown, Trash2, Pencil, GripVertical, Eye, EyeOff, Save, Loader2, Filter, X,
    FileText, Mail, ClipboardList, FileSignature, PenSquare, Archive, BookMarked,
    CalendarDays, CalendarCheck, Clock, Hourglass, Timer, CalendarPlus, AlarmClock,
    Building, MapPin, School, Home, Key, Library,
    Sparkles, PartyPopper, Megaphone, Link, Star, Info, HelpCircle, Award, LifeBuoy,
    Landmark, Wallet, Coins, Receipt, Banknote,
    Ticket, Users, Flag, Swords
};

const kategoriOptions = ["Akademik", "Kemahasiswaan", "Fasilitas", "Keuangan", "Lainnya"];

const iconCategories = {
    'Dokumen & Surat': ["FileText", "Mail", "ClipboardList", "FileSignature", "PenSquare", "Archive", "BookMarked"],
    'Jadwal & Waktu': ["CalendarDays", "CalendarCheck", "Clock", "Hourglass", "Timer", "CalendarPlus", "AlarmClock"],
    'Tempat & Fasilitas': ["Building", "MapPin", "School", "Home", "Key", "Library"],
    'Keuangan & Pendanaan': ["Landmark", "Wallet", "Coins", "Receipt", "Banknote"],
    'Kegiatan & Acara': ["Ticket", "PartyPopper", "Users", "Flag", "Swords"],
    'Umum & Lainnya': ["Sparkles", "Megaphone", "Link", "Star", "Info", "HelpCircle", "Award", "LifeBuoy"],
};


const EmptyState = () => (
    <div className="al-empty-state"><Handshake size={48} /><p className="al-empty-state-text">Belum ada layanan</p><p className="al-empty-state-subtext">Mulai tambahkan layanan baru di formulir di atas.</p></div>
);

const AdminLayanan = () => {
    const navigate = useNavigate();
    
    // ✅ 1. SISTEM KEAMANAN TERPUSAT
    const { activeRole, profil } = useAdmin();
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';

    const [layanan, setLayanan] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [judul, setJudul] = useState("");
    const [link, setLink] = useState("");
    const [iconName, setIconName] = useState("Sparkles");
    const [deskripsi, setDeskripsi] = useState("");
    const [kategori, setKategori] = useState("Akademik");
    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [confirmProps, setConfirmProps] = useState({ show: false });
    const [kategoriFilter, setKategoriFilter] = useState("Semua");
    const [showIconPicker, setShowIconPicker] = useState(false);
    const [showIconPickerInModal, setShowIconPickerInModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [showFeaturedServices, setShowFeaturedServices] = useState(true);
    const [savingFeatured, setSavingFeatured] = useState(false);
    const draggedItem = useRef(null);
    const draggedOverItem = useRef(null);

    // Toggle seksi "Layanan Digital Terpadu" di halaman publik /layanan
    // (dokumen settings/general, field isPublishedFeaturedServices — sebelumnya cuma bisa diubah lewat Firestore Console)
    const handleToggleFeatured = async () => {
        setSavingFeatured(true);
        try {
            await setDoc(doc(db, 'settings', 'general'), { isPublishedFeaturedServices: !showFeaturedServices }, { merge: true });
            setSuccessMessage('Pengaturan seksi unggulan berhasil disimpan.');
        } catch (err) {
            console.error(err);
            setSuccessMessage('Gagal menyimpan pengaturan.');
        } finally {
            setSavingFeatured(false);
        }
    };

    useEffect(() => {
        if (!isAuthorized) {
            setLoading(false);
            return;
        }

        const q = query(collection(db, "layanan"), orderBy("urutan", "asc"));
        const unsubFirestore = onSnapshot(q, (snapshot) => {
            setLayanan(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/AdminLayanan'); setLoading(false); });

        const unsubSettings = onSnapshot(doc(db, 'settings', 'general'), (docSnap) => {
            if (docSnap.exists() && docSnap.data().isPublishedFeaturedServices !== undefined) {
                setShowFeaturedServices(docSnap.data().isPublishedFeaturedServices);
            }
        }, (error) => { reportSnapshotError(error, 'pages/AdminLayanan'); });

        return () => { unsubFirestore(); unsubSettings(); };
    }, [isAuthorized]);
    
    const filteredLayanan = useMemo(() => {
        if (kategoriFilter === 'Semua') return layanan;
        return layanan.filter(item => item.kategori === kategoriFilter);
    }, [layanan, kategoriFilter]);
    
    const handleTambah = async (e) => {
        e.preventDefault();
        if (!judul.trim() || !link.trim()) return notify("Judul dan Link tidak boleh kosong.", "error");
        if (!LINK_OK.test(link.trim())) return notify("Link harus diawali https://, http://, / (halaman di situs ini), mailto: atau tel:.", "error");
        try {
            const urutanBaru = layanan.length > 0 ? Math.max(...layanan.map(l => l.urutan || 0)) + 1 : 1;
            await addDoc(collection(db, "layanan"), { judul: judul.trim(), link: link.trim(), iconName, deskripsi, urutan: urutanBaru, isPublished: true, kategori });
            await logActivity(`Menambahkan layanan: "${judul}"`);
            setJudul(""); setLink(""); setIconName("Sparkles"); setDeskripsi(""); setKategori("Akademik");
            setIsFormVisible(false);
            setSuccessMessage('Layanan berhasil ditambahkan!');
        } catch (error) { console.error("Error adding document: ", error); notify("Gagal menambahkan layanan. Silakan coba lagi.", "error"); }
    };
    
    const handleHapus = (id, judulLayanan) => {
        setConfirmProps({
            show: true, message: `Yakin ingin menghapus layanan "${judulLayanan}"?`,
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, "layanan", id));
                    await logActivity(`Menghapus layanan: "${judulLayanan}"`);
                    setSuccessMessage('Layanan berhasil dihapus!');
                } catch (error) {
                    console.error(error);
                    notify("Gagal menghapus layanan. Silakan coba lagi.", "error");
                } finally {
                    setConfirmProps({ show: false });
                }
            }
        });
    };
    
    const handleUpdate = async () => {
        if (!editData || !editData.id) return;
        if (!String(editData.judul || '').trim() || !String(editData.link || '').trim()) return notify("Judul dan Link tidak boleh kosong.", "error");
        if (!LINK_OK.test(String(editData.link).trim())) return notify("Link harus diawali https://, http://, / (halaman di situs ini), mailto: atau tel:.", "error");
        try {
            const { id, ...dataToUpdate } = editData;
            await updateDoc(doc(db, "layanan", id), dataToUpdate);
            await logActivity(`Mengedit layanan: "${editData.judul}"`);
            setShowEditModal(false);
            setSuccessMessage('Layanan berhasil diperbarui!');
        } catch (error) { console.error("Error updating document: ", error); notify("Gagal memperbarui layanan. Silakan coba lagi.", "error"); }
    };
    
    const handleTogglePublished = async (item) => {
        try {
            await updateDoc(doc(db, "layanan", item.id), { isPublished: !item.isPublished });
            await logActivity(`Mengubah status publikasi layanan "${item.judul}"`);
        } catch (error) {
            console.error(error);
            notify("Gagal mengubah status layanan. Silakan coba lagi.", "error");
        }
    };
    
    const handleSort = async () => {
        if (draggedItem.current === null || draggedOverItem.current === null || draggedItem.current === draggedOverItem.current) return;
        const itemsClone = [...layanan];
        const temp = itemsClone.splice(draggedItem.current, 1)[0];
        itemsClone.splice(draggedOverItem.current, 0, temp);
        const batch = writeBatch(db);
        itemsClone.forEach((item, index) => {
            batch.update(doc(db, "layanan", item.id), { urutan: index });
        });
        try { await batch.commit(); } catch (error) { console.error(error); notify("Gagal menyimpan urutan layanan. Silakan coba lagi.", "error"); }
        draggedItem.current = null;
        draggedOverItem.current = null;
    };
    
    const openEditModal = (item) => { setEditData(item); setShowEditModal(true); };
    
    const selectIcon = (selectedIcon, isEditing = false) => {
        if (isEditing) {
            setEditData(prev => ({ ...prev, iconName: selectedIcon }));
            setShowIconPickerInModal(false);
        } else {
            setIconName(selectedIcon);
            setShowIconPicker(false);
        }
    };
    
    const IconComponent = ({ name, ...props }) => {
        const LucideIcon = iconComponents[name] || Handshake;
        return <LucideIcon {...props} />;
    };

    if (loading) return <div style={{display:'flex', justifyContent:'center', alignItems:'center', height:'100vh'}}><Loader2 className="animate-spin" size={48} color="#2563eb" /></div>;

    // ✅ TAMPILAN BLOKIR (Sama dengan AdminStruktur)
    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="denied-card">
                    <ShieldAlert size={80} color="#ef4444" style={{ margin: '0 auto' }} />
                    <h2>Akses Ditolak</h2>
                    <p>Hanya Pengurus BEM yang memiliki wewenang untuk mengakses laman ini.</p>
                    <button className="btn-back-home" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={18}/> Kembali ke Beranda
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-layanan-page">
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

            <header className="al-header">
                <div>
                    <h1 className="al-title">Kelola Layanan</h1>
                    <p className="al-subtitle">Tambah, edit, urutkan, dan publikasikan layanan untuk ditampilkan di halaman publik.</p>
                </div>
            </header>

            <div className="al-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div>
                    <strong style={{ display: 'block' }}>Tampilkan seksi "Layanan Digital Terpadu" di halaman publik</strong>
                    <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Nonaktifkan untuk menyembunyikan seksi ini dari pengunjung tanpa menghapus datanya.</span>
                </div>
                <button
                    type="button"
                    onClick={handleToggleFeatured}
                    disabled={savingFeatured}
                    className={`al-status-btn ${showFeaturedServices ? 'active' : ''}`}
                >
                    {savingFeatured ? <Loader2 size={14} className="animate-spin" /> : (showFeaturedServices ? <Eye size={14} /> : <EyeOff size={14} />)}
                    {showFeaturedServices ? ' Aktif' : ' Nonaktif'}
                </button>
            </div>

            <div className="al-card">
                <button onClick={() => setIsFormVisible(!isFormVisible)} className="al-btn al-btn-primary al-btn-full">
                    {isFormVisible ? <><X size={16}/> Tutup Form</> : <><Plus size={16}/> Tambah Layanan Baru</>}
                </button>
                {isFormVisible && (
                    <form onSubmit={handleTambah} className="al-form-grid">
                        <div className="al-form-flex">
                            <div className="al-icon-picker-wrap">
                                <label className="al-label">Ikon:</label>
                                <button aria-label="Buka/tutup" type="button" onClick={() => setShowIconPicker(!showIconPicker)} className="al-icon-btn">
                                    <IconComponent name={iconName} size={24} /> <ChevronDown size={16} />
                                </button>
                                {showIconPicker && (
                                    <div className="al-icon-dropdown">
                                        {Object.keys(iconCategories).map(category => (
                                            <div key={category}><h5>{category}</h5>
                                                <div className="al-icon-grid">
                                                    {iconCategories[category].map(icon => (
                                                        <button key={icon} type="button" aria-label={`Pilih ikon ${icon}`} onClick={() => selectIcon(icon)}><IconComponent name={icon} size={20} /></button>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="al-form-group" style={{flexGrow: 1}}>
                                <label className="al-label">Judul Layanan:</label>
                                <input maxLength={300} type="text" placeholder="e.g., Surat Keterangan Aktif" value={judul} onChange={(e) => setJudul(e.target.value)} className="al-input" />
                            </div>
                        </div>
                        <div className="al-form-group"><label className="al-label">Deskripsi Singkat:</label><textarea className="al-input" rows="3" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="e.g., Digunakan untuk keperluan administrasi..." /></div>
                        <div className="al-form-group"><label className="al-label">Kategori:</label>
                            <select className="al-input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                                {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
                            </select>
                        </div>
                        <div className="al-form-group"><label className="al-label">Link Google Form (Embed):</label><input maxLength={500} type="url" placeholder="https://..." value={link} onChange={(e) => setLink(e.target.value)} className="al-input" /></div>
                        <button type="submit" className="al-btn al-btn-success"><Save size={16}/> Simpan Layanan</button>
                    </form>
                )}
            </div>

            <div className="al-card">
                <div className="al-list-header">
                    <h3 className="al-card-title">Daftar Layanan</h3>
                    <div className="al-input-icon">
                        <Filter size={16} className="al-icon-left" />
                        <select value={kategoriFilter} onChange={(e) => setKategoriFilter(e.target.value)} className="al-input al-select-pad">
                            <option value="Semua">Semua Kategori</option>
                            {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
                        </select>
                    </div>
                </div>
                {filteredLayanan.length === 0 ? <EmptyState /> : (
                    <div className="al-service-list">
                        {filteredLayanan.map((item, index) => (
                            <div key={item.id} className={`al-service-item ${!item.isPublished ? 'unpublished' : ''}`} draggable onDragStart={() => (draggedItem.current = index)} onDragEnter={() => (draggedOverItem.current = index)} onDragEnd={handleSort} onDragOver={(e) => e.preventDefault()}>
                                <GripVertical size={20} className="al-drag-handle"/>
                                <div className="al-service-icon"><IconComponent name={item.iconName} size={24} /></div>
                                <div className="al-service-content">
                                    <strong>{item.judul}</strong>
                                    <small>Kategori: {item.kategori}</small>
                                </div>
                                <div className="al-service-actions">
                                    <button onClick={() => handleTogglePublished(item)} className={`al-status-btn ${item.isPublished ? 'active' : ''}`}>{item.isPublished ? <><Eye size={14}/> Aktif</> : <><EyeOff size={14}/> Nonaktif</>}</button>
                                    <button aria-label="Edit" onClick={() => openEditModal(item)} className="al-action-btn"><Pencil size={14} /></button>
                                    <button aria-label="Hapus" onClick={() => handleHapus(item.id, item.judul)} className="al-action-btn danger"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            {showEditModal && editData && (
                <div className="al-modal-overlay">
                    <div className="al-modal-content">
                        <div className="al-modal-header">
                            <h3>Edit Layanan</h3>
                            <button aria-label="Tutup" onClick={() => setShowEditModal(false)} className="al-close-btn"><X size={20}/></button>
                        </div>
                        <div className="al-form-grid">
                            <div className="al-form-flex">
                                <div className="al-icon-picker-wrap">
                                    <label className="al-label">Ikon:</label>
                                    <button aria-label="Buka/tutup" type="button" onClick={() => setShowIconPickerInModal(!showIconPickerInModal)} className="al-icon-btn"><IconComponent name={editData.iconName} size={24} /> <ChevronDown size={16} /></button>
                                    {showIconPickerInModal && (
                                        <div className="al-icon-dropdown">
                                            {Object.keys(iconCategories).map(category => (<div key={category}><h5>{category}</h5><div className="al-icon-grid">{iconCategories[category].map(icon => (<button key={icon} type="button" aria-label={`Pilih ikon ${icon}`} onClick={() => selectIcon(icon, true)}><IconComponent name={icon} size={20} /></button>))}</div></div>))}
                                        </div>
                                    )}
                                </div>
                                <div className="al-form-group" style={{flexGrow: 1}}><label className="al-label">Judul:</label><input maxLength={300} className="al-input" value={editData.judul} onChange={(e) => setEditData(p => ({ ...p, judul: e.target.value }))} /></div>
                            </div>
                            <div className="al-form-group"><label className="al-label">Deskripsi:</label><textarea className="al-input" rows="3" value={editData.deskripsi} onChange={(e) => setEditData(p => ({ ...p, deskripsi: e.target.value }))} /></div>
                            <div className="al-form-group"><label className="al-label">Kategori:</label><select className="al-input" value={editData.kategori} onChange={(e) => setEditData(p => ({ ...p, kategori: e.target.value }))}>{kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}</select></div>
                            <div className="al-form-group"><label className="al-label">Link:</label><input maxLength={300} className="al-input" value={editData.link} onChange={(e) => setEditData(p => ({ ...p, link: e.target.value }))} /></div>
                        </div>
                        <div className="al-modal-actions">
                            <button onClick={handleUpdate} className="al-btn al-btn-success"><Save size={16}/> Simpan Perubahan</button>
                            <button onClick={() => setShowEditModal(false)} className="al-btn al-btn-secondary">Batal</button>
                        </div>
                    </div>
                </div>
            )}
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default AdminLayanan;