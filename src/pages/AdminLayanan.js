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
        });

        const unsubSettings = onSnapshot(doc(db, 'settings', 'general'), (docSnap) => {
            if (docSnap.exists() && docSnap.data().isPublishedFeaturedServices !== undefined) {
                setShowFeaturedServices(docSnap.data().isPublishedFeaturedServices);
            }
        });

        return () => { unsubFirestore(); unsubSettings(); };
    }, [isAuthorized]);
    
    const filteredLayanan = useMemo(() => {
        if (kategoriFilter === 'Semua') return layanan;
        return layanan.filter(item => item.kategori === kategoriFilter);
    }, [layanan, kategoriFilter]);
    
    const handleTambah = async (e) => {
        e.preventDefault();
        if (!judul || !link) return alert("Judul dan Link tidak boleh kosong.");
        try {
            const urutanBaru = layanan.length > 0 ? Math.max(...layanan.map(l => l.urutan || 0)) + 1 : 1;
            await addDoc(collection(db, "layanan"), { judul, link, iconName, deskripsi, urutan: urutanBaru, isPublished: true, kategori });
            await logActivity(`Menambahkan layanan: "${judul}"`);
            setJudul(""); setLink(""); setIconName("Sparkles"); setDeskripsi(""); setKategori("Akademik");
            setIsFormVisible(false);
            setSuccessMessage('Layanan berhasil ditambahkan!');
        } catch (error) { console.error("Error adding document: ", error); }
    };
    
    const handleHapus = (id, judulLayanan) => {
        setConfirmProps({
            show: true, message: `Yakin ingin menghapus layanan "${judulLayanan}"?`,
            onConfirm: async () => {
                await deleteDoc(doc(db, "layanan", id));
                await logActivity(`Menghapus layanan: "${judulLayanan}"`);
                setConfirmProps({ show: false });
                setSuccessMessage('Layanan berhasil dihapus!');
            }
        });
    };
    
    const handleUpdate = async () => {
        if (!editData || !editData.id) return;
        try {
            const { id, ...dataToUpdate } = editData;
            await updateDoc(doc(db, "layanan", id), dataToUpdate);
            await logActivity(`Mengedit layanan: "${editData.judul}"`);
            setShowEditModal(false);
            setSuccessMessage('Layanan berhasil diperbarui!');
        } catch (error) { console.error("Error updating document: ", error); }
    };
    
    const handleTogglePublished = async (item) => {
        await updateDoc(doc(db, "layanan", item.id), { isPublished: !item.isPublished });
        await logActivity(`Mengubah status publikasi layanan "${item.judul}"`);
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
        await batch.commit();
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
                <style>{`
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `}</style>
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
                                <button type="button" onClick={() => setShowIconPicker(!showIconPicker)} className="al-icon-btn">
                                    <IconComponent name={iconName} size={24} /> <ChevronDown size={16} />
                                </button>
                                {showIconPicker && (
                                    <div className="al-icon-dropdown">
                                        {Object.keys(iconCategories).map(category => (
                                            <div key={category}><h5>{category}</h5>
                                                <div className="al-icon-grid">
                                                    {iconCategories[category].map(icon => (
                                                        <button key={icon} type="button" onClick={() => selectIcon(icon)}><IconComponent name={icon} size={20} /></button>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="al-form-group" style={{flexGrow: 1}}>
                                <label className="al-label">Judul Layanan:</label>
                                <input type="text" placeholder="e.g., Surat Keterangan Aktif" value={judul} onChange={(e) => setJudul(e.target.value)} className="al-input" />
                            </div>
                        </div>
                        <div className="al-form-group"><label className="al-label">Deskripsi Singkat:</label><textarea className="al-input" rows="3" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="e.g., Digunakan untuk keperluan administrasi..." /></div>
                        <div className="al-form-group"><label className="al-label">Kategori:</label>
                            <select className="al-input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                                {kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}
                            </select>
                        </div>
                        <div className="al-form-group"><label className="al-label">Link Google Form (Embed):</label><input type="url" placeholder="https://..." value={link} onChange={(e) => setLink(e.target.value)} className="al-input" /></div>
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
                                    <button onClick={() => openEditModal(item)} className="al-action-btn"><Pencil size={14} /></button>
                                    <button onClick={() => handleHapus(item.id, item.judul)} className="al-action-btn danger"><Trash2 size={14} /></button>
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
                            <button onClick={() => setShowEditModal(false)} className="al-close-btn"><X size={20}/></button>
                        </div>
                        <div className="al-form-grid">
                            <div className="al-form-flex">
                                <div className="al-icon-picker-wrap">
                                    <label className="al-label">Ikon:</label>
                                    <button type="button" onClick={() => setShowIconPickerInModal(!showIconPickerInModal)} className="al-icon-btn"><IconComponent name={editData.iconName} size={24} /> <ChevronDown size={16} /></button>
                                    {showIconPickerInModal && (
                                        <div className="al-icon-dropdown">
                                            {Object.keys(iconCategories).map(category => (<div key={category}><h5>{category}</h5><div className="al-icon-grid">{iconCategories[category].map(icon => (<button key={icon} type="button" onClick={() => selectIcon(icon, true)}><IconComponent name={icon} size={20} /></button>))}</div></div>))}
                                        </div>
                                    )}
                                </div>
                                <div className="al-form-group" style={{flexGrow: 1}}><label className="al-label">Judul:</label><input className="al-input" value={editData.judul} onChange={(e) => setEditData(p => ({ ...p, judul: e.target.value }))} /></div>
                            </div>
                            <div className="al-form-group"><label className="al-label">Deskripsi:</label><textarea className="al-input" rows="3" value={editData.deskripsi} onChange={(e) => setEditData(p => ({ ...p, deskripsi: e.target.value }))} /></div>
                            <div className="al-form-group"><label className="al-label">Kategori:</label><select className="al-input" value={editData.kategori} onChange={(e) => setEditData(p => ({ ...p, kategori: e.target.value }))}>{kategoriOptions.map(kat => <option key={kat} value={kat}>{kat}</option>)}</select></div>
                            <div className="al-form-group"><label className="al-label">Link:</label><input className="al-input" value={editData.link} onChange={(e) => setEditData(p => ({ ...p, link: e.target.value }))} /></div>
                        </div>
                        <div className="al-modal-actions">
                            <button onClick={handleUpdate} className="al-btn al-btn-success"><Save size={16}/> Simpan Perubahan</button>
                            <button onClick={() => setShowEditModal(false)} className="al-btn al-btn-secondary">Batal</button>
                        </div>
                    </div>
                </div>
            )}
            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    .admin-layanan-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .admin-layanan-page * { box-sizing: border-box; }
    
    .al-header { margin-bottom: 24px; } 
    .al-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .al-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }
    
    .al-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .al-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }
    
    .al-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 1rem; transition: 0.2s;}
    .al-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}
    
    .al-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }
    
    .al-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .al-btn-primary { background-color: #2563eb; color: white; } .al-btn-primary:hover { background-color: #1d4ed8; }
    .al-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .al-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a;}
    .al-btn-success { background-color: #16a34a; color: white; } .al-btn-success:hover { background-color: #15803d; }
    .al-btn-danger { background-color: #ef4444; color: white; } .al-btn-danger:hover { background-color: #dc2626; }
    .al-btn-full { width: 100%; }
    
    .al-form-grid { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0;}
    .al-form-group { width: 100%; }
    .al-form-flex { display: flex; flex-direction: column; gap: 16px; }
    
    .al-icon-picker-wrap { position: relative; }
    .al-icon-btn { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px; background-color: white; cursor: pointer; }
    .al-icon-dropdown { position: absolute; background-color: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); z-index: 100; max-height: 300px; overflow-y: auto; margin-top: 8px; width: 320px; }
    .al-icon-dropdown h5 { margin: 12px 0 8px 0; font-size: 0.75rem; color: #64748b; text-transform: uppercase; font-weight: 800;}
    .al-icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 8px; }
    .al-icon-grid button { border: 1px solid transparent; background: #f1f5f9; cursor: pointer; padding: 8px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #475569; transition: 0.2s;}
    .al-icon-grid button:hover { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }
    
    .al-list-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
    .al-input-icon { position: relative; } 
    .al-icon-left { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none;}
    .al-select-pad { padding-left: 40px; background: #f8fafc;}
    
    .al-service-list { display: flex; flex-direction: column; gap: 12px; }
    .al-service-item { display: flex; align-items: center; gap: 16px; padding: 16px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; transition: 0.2s;}
    .al-service-item:hover { box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-color: #cbd5e1;}
    .al-service-item.unpublished { background-color: #f8fafc; opacity: 0.8;} 
    
    .al-drag-handle { cursor: grab; color: #94a3b8; } .al-drag-handle:active { cursor: grabbing;}
    .al-service-icon { color: #3b82f6; background: #eff6ff; padding: 10px; border-radius: 10px;}
    
    .al-service-content { flex-grow: 1; min-width: 0; } 
    .al-service-content strong { color: #1e293b; display: block; font-size: 1.05rem; margin-bottom: 2px;} 
    .al-service-content small { display: block; color: #64748b; font-size: 0.85rem;}
    
    .al-service-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .al-status-btn { font-size: 0.8rem; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; transition: 0.2s;}
    .al-status-btn.active { background-color: #dcfce7; color: #166534; }
    .al-status-btn:not(.active) { background-color: #f1f5f9; color: #475569; }
    
    .al-action-btn { padding: 8px; border-radius: 8px; border: none; background-color: #f1f5f9; color: #475569; cursor: pointer; transition: 0.2s;}
    .al-action-btn:hover { background-color: #e2e8f0; color: #0f172a;}
    .al-action-btn.danger { background: #fef2f2; color: #ef4444;}
    .al-action-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }
    
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: slideDown 0.3s ease; font-weight: 600;}
    
    .al-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .al-modal-content { background-color: white; padding: 24px; border-radius: 16px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);}
    .al-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0;}
    .al-modal-header h3 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0; }
    .al-close-btn { background: none; border: none; cursor: pointer; color: #94a3b8; transition: 0.2s;} .al-close-btn:hover { color: #ef4444; transform: rotate(90deg);}
    .al-modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
    
    .small-modal { max-width: 400px; text-align: center; }
    .al-modal-title { margin: 0 0 20px 0; font-size: 1.1rem; color: #1e293b; line-height: 1.5;}
    
    .al-empty-state { text-align: center; padding: 60px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1;}
    .al-empty-state svg { color: #94a3b8; margin-bottom: 16px; }
    .al-empty-state-text { font-size: 1.2rem; font-weight: 700; color: #1e293b; margin: 0; }
    .al-empty-state-subtext { margin: 8px 0 0; color: #64748b; }
    
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (min-width: 768px) {
        .al-form-flex { flex-direction: row; align-items: flex-end; }
        .al-list-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .al-input-icon { max-width: 250px; }
    }
    @media (max-width: 767px) {
        .al-service-item { flex-wrap: wrap; gap: 12px; padding: 12px;}
        .al-service-content { flex-basis: 100%; order: 3; }
        .al-service-actions { flex-basis: 100%; order: 4; justify-content: flex-start; margin-top: 4px; border-top: 1px dashed #e2e8f0; padding-top: 12px;}
        .al-drag-handle { order: 1; }
        .al-service-icon { order: 2; }
    }
`;

export default AdminLayanan;