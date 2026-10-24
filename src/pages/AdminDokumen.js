// src/pages/admin/AdminDokumen.js
import React, { useState, useEffect, useRef, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig"; 
import { collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy, updateDoc, writeBatch, serverTimestamp, getDocs, where } from "firebase/firestore";
import { useAdmin } from '../layouts/AdminLayout';
import { logActivity } from "../utils/logActivity";
import { uploadToGoogleDrive } from "../utils/driveUpload";

// ICON IMPORTS LENGKAP
import {
  FolderKanban,
  Plus,
  X,
  Save,
  Pencil,
  Trash2,
  GripVertical,
  Settings,
  ArrowLeft,
  CheckSquare,
  Link as LinkIcon,
  Folder as FolderIcon,
  FileText,
  File,
  Book,
  FileArchive,
  FileSpreadsheet,
  FileImage,
  Download,
  Upload,
  ClipboardList,
  ChevronDown,
  FolderPlus,
  ShieldAlert,
  Eye,
  EyeOff,
  Pin,
  BarChart2,
  Loader2,
  Globe,
  Lock,
  UploadCloud,
} from 'lucide-react';
import { Toast } from '../components/common/Toast';

const iconComponents = {
    FolderKanban, Plus, X, Save, Pencil, Trash2, GripVertical, Settings, ArrowLeft, 
    LinkIcon, FolderIcon, FileText, File, Book, FileArchive, FileSpreadsheet, 
    FileImage, Download, Upload, ClipboardList, ChevronDown, FolderPlus, Globe, Lock
};

const IconComponent = ({ name, ...props }) => {
    const LucideIcon = iconComponents[name] || FileText;
    return <LucideIcon {...props} />;
};

const EmptyState = () => (
    <div className="admin-empty-state fade-in">
        <div className="empty-icon-pulse">
            <FolderPlus size={48} strokeWidth={1.5} />
        </div>
        <h3 className="empty-state-text">Brankas Masih Kosong</h3>
        <p className="empty-state-subtext">Mulai unggah dokumen, panduan, atau SK resmi BEM di sini agar terorganisir dan mudah diakses oleh mahasiswa.</p>
    </div>
);

// --- MODAL KATEGORI ---
const KategoriModal = ({ kategoriList, onClose, showToast }) => {
    const [kategoriBaru, setKategoriBaru] = useState("");
    const [editingKategori, setEditingKategori] = useState(null);

    const handleTambahKategori = async (e) => {
        e.preventDefault();
        if (!kategoriBaru.trim()) return;
        await addDoc(collection(db, "dokumen_kategori"), { nama: kategoriBaru });
        showToast(`Kategori ditambahkan!`);
        setKategoriBaru("");
    };
    const handleUpdateKategori = async (id, newName) => {
        if (!newName.trim()) return;
        await updateDoc(doc(db, "dokumen_kategori", id), { nama: newName });
        setEditingKategori(null);
    };
    // PERBAIKAN (audit menyeluruh 2026-07-30): kategori disimpan sebagai string denormalized
    // di field `kategori` tiap dokumen (bukan foreign-key), jadi hapus kategori tanpa cek
    // pemakai membuat dokumen lama jadi bagian tak terjangkau di halaman publik Dokumen.js
    // dan <select> edit di modal ini tidak lagi punya opsi yang cocok. Blokir hapus jika masih
    // ada dokumen yang memakainya -- admin diminta memindah/menghapus dokumen tsb dulu.
    const handleHapusKategori = async (id, nama) => {
        if (!window.confirm(`Yakin hapus kategori "${nama}"?`)) return;
        try {
            const qPemakai = query(collection(db, "dokumen"), where("kategori", "==", nama));
            const snapPemakai = await getDocs(qPemakai);
            if (!snapPemakai.empty) {
                showToast(`Tidak bisa dihapus: ${snapPemakai.size} dokumen masih memakai kategori "${nama}". Pindahkan/hapus dokumen tersebut dulu.`);
                return;
            }
            await deleteDoc(doc(db, "dokumen_kategori", id));
            showToast(`Kategori dihapus.`);
        } catch (error) {
            showToast('Gagal memeriksa/menghapus kategori: ' + (error?.message || error));
        }
    };

    return (
        <div className="admin-modal-overlay">
            <div className="admin-modal-content">
                <div className="modal-header">
                    <h3 style={{display:'flex', alignItems:'center', gap:8}}><Settings size={20}/> Kelola Kategori</h3>
                    <button onClick={onClose} className="btn-icon"><X size={20}/></button>
                </div>
                <form onSubmit={handleTambahKategori} style={{display:'flex', gap:12, marginBottom: 24}}>
                    <input className="sb-input" value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} placeholder="Misal: Surat Keputusan..." style={{flex:1}} required/>
                    <button type="submit" className="btn-primary"><Plus size={16}/> Tambah</button>
                </form>
                <div className="list-container">
                    {kategoriList.map(kat => (
                        <div key={kat.id} className="list-item">
                            {editingKategori?.id === kat.id ? (
                                <input className="sb-input" value={editingKategori.nama} onChange={(e) => setEditingKategori({...editingKategori, nama: e.target.value})} onBlur={() => handleUpdateKategori(kat.id, editingKategori.nama)} autoFocus />
                            ) : ( <p style={{flex:1, margin:0, fontWeight:700, color:'#1e293b'}}>{kat.nama}</p> )}
                            <div style={{display:'flex', gap:8}}>
                                <button onClick={() => setEditingKategori(kat)} className="btn-act icon-only text-blue" title="Edit Kategori"><Pencil size={14} /></button>
                                <button onClick={() => handleHapusKategori(kat.id, kat.nama)} className="btn-act icon-only text-red" title="Hapus Kategori"><Trash2 size={14} /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ==========================================
// MAIN COMPONENT ADMIN DOKUMEN
// ==========================================
const AdminDokumen = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';

    const [dokumen, setDokumen] = useState([]);
    const [kategoriList, setKategoriList] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // STATE FORM & DATA
    const defaultForm = { judul: "", link: "", kategori: "", iconName: "FileText", akses: "publik" };
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [formState, setFormState] = useState(defaultForm);
    const [editData, setEditData] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showKategoriModal, setShowKategoriModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    
    // UPLOAD STATE
    const [inputType, setInputType] = useState('link'); // 'link' atau 'upload'
    const [fileToUpload, setFileToUpload] = useState(null);
    const [isUploadingFile, setIsUploadingFile] = useState(false);
    
    // BULK ACTION STATE
    const [selectedDocs, setSelectedDocs] = useState([]);
    const [tabFilter, setTabFilter] = useState('all');

    const draggedItem = useRef(null);
    const draggedOverItem = useRef(null);

    useEffect(() => {
        if (!isAuthorized) { setLoading(false); return; }
        const qDokumen = query(collection(db, "dokumen"), orderBy("urutan", "asc"));
        const unsubDokumen = onSnapshot(qDokumen, (snapshot) => {
            setDokumen(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });
        const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
        const unsubKategori = onSnapshot(qKategori, (snapshot) => {
            const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            setKategoriList(data);
            if (data.length > 0) setFormState(prev => (prev.kategori ? prev : { ...prev, kategori: data[0].nama }));
        });
        return () => { unsubDokumen(); unsubKategori(); };
    }, [isAuthorized]);

    // STATISTIK
    // PERBAIKAN (audit menyeluruh 2026-07-30): predikat "publik" disamakan dengan gerbang
    // asli (Dokumen.js & firestore.rules) yaitu akses === 'publik' persis, bukan "selain internal".
    // Sebelumnya dokumen legacy/tanpa field akses ikut dihitung publik padahal tidak pernah
    // tampil di /dokumen untuk pengunjung nyata.
    const stats = useMemo(() => {
        let views = 0, pub = 0, internal = 0;
        dokumen.forEach(d => {
            views += (d.views || 0);
            if (d.akses === 'publik') pub++; else internal++;
        });
        return { total: dokumen.length, views, pub, internal };
    }, [dokumen]);

    // FILTER TAB
    const filteredDocs = useMemo(() => {
        return dokumen.filter(doc => {
            if (tabFilter === 'publik') return doc.akses === 'publik';
            if (tabFilter === 'internal') return doc.akses !== 'publik';
            if (tabFilter === 'draft') return doc.isPublished === false;
            return true;
        });
    }, [dokumen, tabFilter]);

    // 🧠 LOGIKA CERDAS: Auto-Detect Icon dari Link Google Drive
    const autoDetectIcon = (url) => {
        if (url.includes("/spreadsheets/")) return "FileSpreadsheet";
        if (url.includes("/presentation/")) return "Book";
        if (url.includes("/document/")) return "FileText";
        if (url.includes("/forms/")) return "ClipboardList";
        if (url.includes("drive.google.com/file/") || url.includes("/folders/")) return "FileArchive";
        return null;
    };

    const handleLinkChange = (url, isEditing = false) => {
        const detected = autoDetectIcon(url);
        if (isEditing) {
            setEditData(prev => ({ ...prev, link: url, iconName: detected || prev.iconName }));
        } else {
            setFormState(prev => ({ ...prev, link: url, iconName: detected || prev.iconName }));
        }
    };

    const handleFileSelection = (file, isEditing = false) => {
        setFileToUpload(file);
        let icon = "FileText";
        if (file.type.includes("spreadsheet") || file.name.endsWith(".xls") || file.name.endsWith(".xlsx")) icon = "FileSpreadsheet";
        else if (file.type.includes("zip") || file.type.includes("rar")) icon = "FileArchive";
        else if (file.type.includes("image")) icon = "FileImage";
        else if (file.type.includes("pdf")) icon = "Book";

        if (isEditing) setEditData(prev => ({ ...prev, iconName: icon }));
        else setFormState(prev => ({ ...prev, iconName: icon }));
    };

    // 📤 LOGIKA UPLOAD DOKUMEN
    // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya file ini punya uploader Apps Script
    // sendiri (base64 -> GAS URL hardcoded terpisah), independen dari helper bersama
    // uploadToGoogleDrive di src/utils/driveUpload.js yang sudah dipakai AdminAset.js/KelolaBerita.js.
    // Bukan bug keamanan, tapi dua deployment Apps Script terpisah = beban maintenance ganda.
    // Disatukan ke helper bersama; forImage=false karena ini dokumen, bukan gambar.
    const handleFileUploadToGAS = async () => {
        if (!fileToUpload) return null;
        setIsUploadingFile(true);
        try {
            const url = await uploadToGoogleDrive(fileToUpload, ["Dokumen"], false);
            return url;
        } catch (error) {
            console.error(error); alert("Gagal mengunggah file: " + (error?.message || error)); return null;
        } finally {
            setIsUploadingFile(false);
        }
    };

    const handleSimpanData = async (e, isEditing = false) => {
        e.preventDefault();
        const activeState = isEditing ? editData : formState;
        
        if (!activeState.judul || !activeState.kategori) return;
        
        let finalLink = activeState.link;

        if (inputType === 'upload' && fileToUpload) {
            const uploadedUrl = await handleFileUploadToGAS();
            if (!uploadedUrl) return; 
            finalLink = uploadedUrl;
        }

        if (!finalLink) return alert("Tautan dokumen tidak boleh kosong!");

        try {
            if (isEditing) {
                const { id, ...dataToUpdate } = activeState;
                await updateDoc(doc(db, "dokumen", id), { ...dataToUpdate, link: finalLink, diperbaruiPada: serverTimestamp() });
                setSuccessMessage('Dokumen diperbarui!');
                setShowEditModal(false);
            } else {
                const urutanBaru = dokumen.length > 0 ? Math.max(...dokumen.map(d => d.urutan || 0)) + 1 : 1;
                await addDoc(collection(db, "dokumen"), { 
                    ...activeState, link: finalLink, urutan: urutanBaru, views: 0,
                    isPublished: true, isPinned: false, diperbaruiPada: serverTimestamp()
                });
                await logActivity(`Mengunggah dokumen: "${activeState.judul}"`);
                setSuccessMessage('Dokumen berhasil ditambahkan!');
                setFormState({...defaultForm, kategori: kategoriList[0]?.nama});
                setIsFormVisible(false);
            }
            setFileToUpload(null);
            setInputType('link');
        } catch (err) {
            alert("Gagal menyimpan ke database.");
        }
    };

    // FITUR: TAYANG, PIN & HAPUS
    const togglePublish = async (item) => await updateDoc(doc(db, "dokumen", item.id), { isPublished: item.isPublished === false });
    const togglePin = async (item) => await updateDoc(doc(db, "dokumen", item.id), { isPinned: !item.isPinned });
    const handleHapus = (id, judul) => { if(window.confirm(`Hapus permanen "${judul}"?`)) deleteDoc(doc(db, "dokumen", id)); };

    // BULK ACTIONS
    const toggleSelectAll = () => setSelectedDocs(selectedDocs.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));
    const toggleSelectDoc = (id) => setSelectedDocs(selectedDocs.includes(id) ? selectedDocs.filter(d => d !== id) : [...selectedDocs, id]);

    const handleBulkAction = async (action) => {
        if (!window.confirm(`Jalankan aksi massal pada ${selectedDocs.length} dokumen?`)) return;
        const batch = writeBatch(db);
        selectedDocs.forEach(id => {
            const ref = doc(db, "dokumen", id);
            if (action === 'delete') batch.delete(ref);
            if (action === 'hide') batch.update(ref, { isPublished: false });
            if (action === 'show') batch.update(ref, { isPublished: true });
        });
        await batch.commit();
        setSuccessMessage('Aksi massal berhasil!'); setSelectedDocs([]);
    };

    const handleSort = async () => {
        if (draggedItem.current === null || draggedOverItem.current === null) return;
        const itemsClone = [...filteredDocs];
        const temp = itemsClone.splice(draggedItem.current, 1)[0];
        itemsClone.splice(draggedOverItem.current, 0, temp);
        
        const batch = writeBatch(db);
        itemsClone.forEach((item, index) => batch.update(doc(db, "dokumen", item.id), { urutan: index }));
        await batch.commit();
    };

    if (loading) return <div className="loader-center"><Loader2 className="spin" size={48} color="#2563eb"/></div>;
    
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

    // KOMPONEN RENDER FORM (Digunakan untuk Tambah & Edit)
    const RenderForm = ({ state, setState, isEditing = false }) => (
        <form onSubmit={(e) => handleSimpanData(e, isEditing)} className="form-grid fade-in">
            <div className="form-split">
                {/* KIRI: Input Dasar */}
                <div className="form-col">
                    <div className="form-group">
                        <label className="sb-label">Judul Dokumen Resmi</label>
                        <input className="sb-input" value={state.judul} onChange={(e) => setState({...state, judul: e.target.value})} placeholder="e.g. SK Susunan Kepanitiaan PKKMB" required autoFocus/>
                    </div>
                    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16}}>
                        <div className="form-group">
                            <label className="sb-label">Kategori</label>
                            <select className="sb-input" value={state.kategori} onChange={(e) => setState({...state, kategori: e.target.value})} required>
                                <option value="" disabled>Pilih Kategori...</option>
                                {/* PERBAIKAN (audit menyeluruh 2026-07-30): jika dokumen yang diedit memakai
                                    kategori yang sudah dihapus/diganti nama (tidak ada lagi di kategoriList),
                                    <select> ini akan tampak kosong tanpa opsi terpilih -- menyimpan tanpa sadar
                                    bisa memindahkan dokumen ke opsi pertama yang kebetulan tersorot. Sisipkan
                                    opsi tambahan agar nilai aslinya tetap terlihat & terpilih secara eksplisit. */}
                                {state.kategori && !kategoriList.some(k => k.nama === state.kategori) && (
                                    <option value={state.kategori}>{state.kategori} (kategori dihapus/tidak dikenal)</option>
                                )}
                                {kategoriList.map(k => <option key={k.id} value={k.nama}>{k.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="sb-label">Hak Akses</label>
                            <select className="sb-input" value={state.akses || 'publik'} onChange={(e) => setState({...state, akses: e.target.value})} style={{background: state.akses === 'internal' ? '#fef2f2' : '#eff6ff', color: state.akses === 'internal' ? '#991b1b' : '#1e40af', fontWeight: 700}}>
                                <option value="publik">🌐 Publik (Terbuka)</option>
                                <option value="internal">🔒 Internal (Rahasia)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* KANAN: Sistem Upload Hybrid */}
                <div className="form-col hybrid-upload-box">
                    <div className="hu-header">
                        <label className="sb-label" style={{margin:0}}>Sumber Berkas</label>
                        <div className="hu-tabs">
                            <button type="button" className={inputType === 'link' ? 'active' : ''} onClick={()=>setInputType('link')}><LinkIcon size={14}/> Link</button>
                            <button type="button" className={inputType === 'upload' ? 'active' : ''} onClick={()=>setInputType('upload')}><UploadCloud size={14}/> Upload</button>
                        </div>
                    </div>
                    
                    <div className="hu-body">
                        {inputType === 'link' ? (
                            <div className="sb-input-icon">
                                <LinkIcon size={18}/>
                                <input type="url" className="sb-input no-border" value={state.link} onChange={(e) => handleLinkChange(e.target.value, isEditing)} placeholder="Tempel URL disini..." required={!isEditing || (isEditing && !fileToUpload)} style={{flex:1}}/>
                            </div>
                        ) : (
                            <div className="file-dropzone">
                                <input type="file" onChange={(e) => handleFileSelection(e.target.files[0], isEditing)} accept=".pdf,.doc,.docx,.xls,.xlsx,.zip" />
                                {fileToUpload ? (
                                    <div className="file-ready"><FileText size={32} /><br/><span>{fileToUpload.name}</span></div>
                                ) : (
                                    <div className="file-empty"><UploadCloud size={32} /><br/><span>Ketuk atau seret file ke sini</span></div>
                                )}
                            </div>
                        )}
                        <div className="icon-preview-mini">
                            <span style={{fontSize:'0.75rem', color:'#64748b'}}>Ikon terdeteksi:</span>
                            <div className="ip-badge"><IconComponent name={state.iconName} size={14}/> {state.iconName}</div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="form-actions">
                {isEditing && <button type="button" onClick={() => {setShowEditModal(false); setFileToUpload(null); setInputType('link');}} className="btn-secondary">Batal</button>}
                <button type="submit" className="btn-success" disabled={isUploadingFile}>
                    {isUploadingFile ? <><Loader2 className="spin" size={16}/> Mengunggah...</> : <><Save size={16}/> {isEditing ? 'Simpan Perubahan' : 'Simpan & Tayangkan'}</>}
                </button>
            </div>
        </form>
    );

    return (
        <div className="admin-page">
            {successMessage && <Toast message={successMessage} onClose={() => setSuccessMessage('')} />}
            {showKategoriModal && <KategoriModal kategoriList={kategoriList} onClose={() => setShowKategoriModal(false)} showToast={setSuccessMessage} />}

            <header className="page-header">
                <div>
                    <h1 className="page-title">Brankas Dokumen Digital</h1>
                    <p className="page-subtitle">Kelola repositori data organisasi, atur level privasi, dan pantau akses berkas.</p>
                </div>
            </header>

            {/* DASHBOARD MINI */}
            <div className="stats-grid mb-4">
                <div className="stat-card">
                    <div className="sc-icon bg-blue"><FolderKanban size={24}/></div>
                    <div><p className="sc-label">Total Arsip</p><h3 className="sc-value">{stats.total}</h3></div>
                </div>
                <div className="stat-card">
                    <div className="sc-icon bg-green"><Globe size={24}/></div>
                    <div><p className="sc-label">Dokumen Publik</p><h3 className="sc-value">{stats.pub}</h3></div>
                </div>
                <div className="stat-card">
                    <div className="sc-icon bg-red"><Lock size={24}/></div>
                    <div><p className="sc-label">Rahasia Internal</p><h3 className="sc-value">{stats.internal}</h3></div>
                </div>
            </div>

            <div className="admin-card">
                <div className="action-header">
                    <button onClick={() => {setIsFormVisible(!isFormVisible); setInputType('link'); setFileToUpload(null);}} className="btn-primary main-act">
                        {isFormVisible ? <><X size={18}/> Tutup Panel</> : <><Plus size={18}/> Tambah Dokumen Baru</>}
                    </button>
                    <button onClick={() => setShowKategoriModal(true)} className="btn-secondary"><Settings size={18}/> Kelola Kategori</button>
                </div>

                {isFormVisible && (
                    <div className="form-container">
                        <h3 className="form-title"><UploadCloud size={20}/> Unggah Dokumen Baru</h3>
                        <RenderForm state={formState} setState={setFormState} isEditing={false} />
                    </div>
                )}
            </div>

            {/* TABEL DENGAN BULK ACTION */}
            <div className="admin-card fade-in">
                <div className="list-toolbar">
                    <div className="tab-filters">
                        <button onClick={() => setTabFilter('all')} className={`tab-btn ${tabFilter === 'all' ? 'active' : ''}`}>Semua File</button>
                        <button onClick={() => setTabFilter('publik')} className={`tab-btn ${tabFilter === 'publik' ? 'active' : ''}`}>🌐 Area Publik</button>
                        <button onClick={() => setTabFilter('internal')} className={`tab-btn ${tabFilter === 'internal' ? 'active' : ''}`}>🔒 Area Internal</button>
                        <button onClick={() => setTabFilter('draft')} className={`tab-btn ${tabFilter === 'draft' ? 'active' : ''}`}>Draf Disembunyikan</button>
                    </div>
                </div>

                {/* BULK ACTION BAR */}
                {selectedDocs.length > 0 && (
                    <div className="bulk-action-bar fade-in">
                        <span className="bulk-count"><CheckSquare size={18}/> {selectedDocs.length} Dokumen Dipilih</span>
                        <div className="bulk-actions">
                            <button onClick={() => handleBulkAction('show')} className="btn-act-flat blue"><Eye size={16}/> Tayangkan</button>
                            <button onClick={() => handleBulkAction('hide')} className="btn-act-flat yellow"><EyeOff size={16}/> Sembunyikan</button>
                            <button onClick={() => handleBulkAction('delete')} className="btn-act-flat red"><Trash2 size={16}/> Hapus Data</button>
                        </div>
                    </div>
                )}
                
                {filteredDocs.length === 0 ? <EmptyState /> : (
                    <div className="news-table-wrapper">
                        <table className="news-table">
                            <thead>
                                <tr>
                                    <th width="5%"><input type="checkbox" onChange={toggleSelectAll} checked={selectedDocs.length === filteredDocs.length && filteredDocs.length > 0} className="custom-checkbox"/></th>
                                    <th width="5%"></th>
                                    <th width="35%">Nama Dokumen & Tautan</th>
                                    <th width="15%">Akses & Kategori</th>
                                    <th width="10%">Visibilitas</th>
                                    <th width="10%">Kinerja</th>
                                    <th width="20%">Opsi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredDocs.map((item, index) => {
                                    const isPub = item.isPublished !== false;
                                    // PERBAIKAN (audit menyeluruh 2026-07-30): akses publik cek exact string 'publik'
                                    // (samakan dengan Dokumen.js & firestore.rules), bukan "selain internal".
                                    const isInternal = item.akses !== 'publik';
                                    const isAksesUnset = !item.akses;
                                    return (
                                        <tr key={item.id} draggable onDragStart={() => draggedItem.current = index} onDragEnter={() => draggedOverItem.current = index} onDragEnd={handleSort} onDragOver={e => e.preventDefault()} className={`${item.isPinned ? 'row-pinned' : ''} ${!isPub ? 'row-draft' : ''}`}>
                                            <td><input type="checkbox" checked={selectedDocs.includes(item.id)} onChange={() => toggleSelectDoc(item.id)} className="custom-checkbox"/></td>
                                            <td><GripVertical size={20} color="#cbd5e1" className="drag-icon"/></td>
                                            <td>
                                                <div className="td-doc-info">
                                                    <div className={`icon-wrap-sm ${isInternal ? 'red' : 'blue'}`}><IconComponent name={item.iconName} size={20}/></div>
                                                    <div className="td-doc-text">
                                                        <strong>{item.judul}</strong>
                                                        <a href={safeHref(item.link)} target="_blank" rel="noreferrer"><LinkIcon size={12}/> Buka Tautan</a>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="td-badges">
                                                    {/* PERBAIKAN (audit menyeluruh 2026-07-30): dokumen tanpa field akses (legacy) tidak
                                                        boleh dilabeli "Internal BEM" (kesan sengaja) maupun "Terbuka" (padahal tak pernah
                                                        tampil di publik) — beri badge peringatan tersendiri agar admin tahu perlu diatur. */}
                                                    {item.akses === 'publik'
                                                        ? <span className="badge-acc pub"><Globe size={12}/> Terbuka</span>
                                                        : isAksesUnset
                                                            ? <span className="badge-acc warn"><ShieldAlert size={12}/> Akses belum diatur</span>
                                                            : <span className="badge-acc int"><Lock size={12}/> Internal BEM</span>}
                                                    <span className="badge-cat">{item.kategori}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="td-badges">
                                                    {isPub ? <span className="badge-status pub">Tayang</span> : <span className="badge-status draf">Disembunyikan</span>}
                                                    {item.isPinned && <span className="badge-status pin"><Pin size={10}/> Sorotan</span>}
                                                </div>
                                            </td>
                                            <td><div className="td-stats"><BarChart2 size={16}/> {item.views || 0} Klik</div></td>
                                            <td>
                                                <div className="td-actions">
                                                    <button onClick={() => togglePublish(item)} className="btn-act icon-only" title={isPub ? "Sembunyikan" : "Tayangkan"}>{isPub ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
                                                    {!isInternal && <button onClick={() => togglePin(item)} className="btn-act icon-only" title="Jadikan Sorotan"><Pin size={16}/></button>}
                                                    <button onClick={() => {setEditData(item); setInputType('link'); setFileToUpload(null); setShowEditModal(true);}} className="btn-act icon-only text-blue"><Pencil size={16} /></button>
                                                    <button onClick={() => handleHapus(item.id, item.judul)} className="btn-act icon-only text-red"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* MODAL EDIT DOKUMEN */}
            {showEditModal && editData && (
                <div className="admin-modal-overlay">
                    <div className="admin-modal-content" style={{maxWidth: 700}}>
                        <div className="modal-header"><h3><Pencil size={20}/> Edit Informasi Dokumen</h3><button onClick={() => setShowEditModal(false)} className="btn-icon"><X size={20}/></button></div>
                        <RenderForm state={editData} setState={setEditData} isEditing={true} />
                    </div>
                </div>
            )}
            <style>{CSS_STYLES}</style>
        </div>
    );
};

// --- STYLESHEET ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    .fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from {opacity:0; transform:translateY(-10px);} to {opacity:1; transform:translateY(0);} }
    .mt-2 { margin-top: 8px;} .mt-3 { margin-top: 16px;} .mb-4 { margin-bottom: 24px; }
    .loader-center { display: flex; justify-content: center; align-items: center; height: 80vh; }
    
    .page-header { margin-bottom: 28px; } 
    .page-title { color: #1e293b; font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.05rem; margin: 6px 0 0 0; }

    /* DASHBOARD CARDS */
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; }
    .stat-card { background: white; padding: 24px; border-radius: 20px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 20px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); transition: 0.3s;}
    .stat-card:hover { transform: translateY(-4px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.05); border-color: #cbd5e1;}
    .sc-icon { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;}
    .sc-icon.bg-blue { background: #eff6ff; color: #2563eb; } .sc-icon.bg-green { background: #f0fdf4; color: #16a34a; } .sc-icon.bg-red { background: #fef2f2; color: #dc2626; }
    .sc-label { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin: 0 0 6px; letter-spacing: 0.5px;}
    .sc-value { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1;}

    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.02); margin-bottom: 32px; overflow: hidden; }
    .action-header { display: flex; gap: 16px; padding: 24px; border-bottom: 1px solid #f1f5f9; background: white;}
    .main-act { flex: 1; font-size: 1.05rem !important; }
    
    /* FORM & INPUTS REFINED */
    .form-container { background: #f8fafc; padding: 32px; border-bottom: 1px solid #e2e8f0;}
    .form-title { margin: 0 0 24px; color: #1e293b; font-size: 1.2rem; display: flex; align-items: center; gap: 8px;}
    .form-split { display: grid; grid-template-columns: 1.2fr 1fr; gap: 32px; }
    .form-col { display: flex; flex-direction: column; gap: 20px; }
    
    .sb-label { display: block; font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 8px;}
    .sb-input { width: 100%; padding: 14px 16px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 0.95rem; font-family: inherit; outline: none; background: white; transition: 0.2s; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);}
    .sb-input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37,99,235,0.1);}
    .sb-input-icon { display: flex; align-items: center; background: white; border: 1px solid #cbd5e1; border-radius: 12px; padding-left: 16px; transition: 0.2s; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);}
    .sb-input-icon:focus-within { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37,99,235,0.1); }
    .sb-input.no-border { border: none; background: transparent; padding-left: 12px; box-shadow: none;}
    .form-actions { display: flex; gap: 16px; justify-content: flex-end; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0;}
    
    /* RADIO BUTTONS AKSES */
    .radio-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; font-weight: 700; color: #475569; background: white; transition: 0.2s; font-size: 0.95rem;}
    .radio-card input { display: none; }
    .radio-card:hover { background: #f8fafc; border-color: #94a3b8; }
    .radio-card.active { background: #eff6ff; border-color: #2563eb; color: #1e40af; box-shadow: 0 4px 12px rgba(37,99,235,0.1);}
    .radio-card.internal.active { background: #fef2f2; border-color: #ef4444; color: #991b1b; box-shadow: 0 4px 12px rgba(239,68,68,0.1);}

    /* HYBRID UPLOAD BOX */
    .hybrid-upload-box { border: 1px solid #cbd5e1; border-radius: 16px; overflow: hidden; background: white; box-shadow: 0 4px 6px rgba(0,0,0,0.02);}
    .hu-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;}
    .hu-tabs { display: flex; background: #e2e8f0; padding: 4px; border-radius: 10px;}
    .hu-tabs button { background: transparent; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; color: #64748b; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s;}
    .hu-tabs button.active { background: white; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .hu-body { padding: 24px; }
    
    .file-dropzone { border: 2px dashed #cbd5e1; border-radius: 12px; padding: 40px 20px; text-align: center; cursor: pointer; position: relative; transition: 0.2s; background: #f8fafc;}
    .file-dropzone:hover { border-color: #2563eb; background: #eff6ff; }
    .file-dropzone input[type="file"] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .file-ready { color: #16a34a; font-weight: 800; display: flex; flex-direction: column; align-items: center; gap: 8px;}
    .file-empty { color: #94a3b8; font-weight: 600; display: flex; flex-direction: column; align-items: center; gap: 8px;}
    
    .icon-preview-mini { margin-top: 16px; display: flex; align-items: center; gap: 12px; padding-top: 16px; border-top: 1px dashed #e2e8f0;}
    .ip-badge { background: #f1f5f9; padding: 6px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 6px;}

    /* BUTTONS */
    .btn-primary { background-color: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-primary:hover { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(37,99,235,0.2);}
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;}
    .btn-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; color: #0f172a;}
    .btn-success { background-color: #10b981; color: white; border: none; padding: 12px 28px; border-radius: 12px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; font-size: 1rem;}
    .btn-success:hover { background-color: #059669; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(16,185,129,0.2);}
    .btn-icon { background: transparent; border: none; color: #94a3b8; padding: 8px; cursor: pointer; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-icon:hover { background: #fee2e2; color: #ef4444; }

    /* TABEL & LIST */
    .list-toolbar { padding: 20px 24px; }
    .tab-filters { display: flex; gap: 10px; }
    .tab-btn { background: transparent; border: none; padding: 10px 20px; border-radius: 100px; font-size: 0.9rem; font-weight: 700; color: #64748b; cursor: pointer; transition: 0.2s; border: 1px solid transparent;}
    .tab-btn:hover { background: #f1f5f9; border-color: #e2e8f0; }
    .tab-btn.active { background: #1e293b; color: white; border-color: #1e293b; }
    
    .bulk-action-bar { background: #eff6ff; border-bottom: 1px solid #bfdbfe; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
    .bulk-count { font-weight: 800; color: #1e40af; display: flex; align-items: center; gap: 8px; font-size: 1.05rem;}
    .bulk-actions { display: flex; gap: 12px; }
    .btn-act-flat { background: white; border: 1px solid; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 0.85rem; transition: 0.2s;}
    .btn-act-flat.blue { border-color: #bfdbfe; color: #2563eb;} .btn-act-flat.blue:hover { background: #2563eb; color: white;}
    .btn-act-flat.yellow { border-color: #fde68a; color: #d97706;} .btn-act-flat.yellow:hover { background: #d97706; color: white;}
    .btn-act-flat.red { border-color: #fecaca; color: #ef4444;} .btn-act-flat.red:hover { background: #ef4444; color: white;}
    
    .custom-checkbox { width: 18px; height: 18px; cursor: pointer; accent-color: #2563eb; border-radius: 4px;}

    .news-table-wrapper { overflow-x: auto; }
    .news-table { width: 100%; border-collapse: collapse; text-align: left; }
    .news-table th { padding: 18px 24px; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;}
    .news-table td { padding: 18px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .news-table tr { transition: all 0.2s;}
    .news-table tr:hover { background-color: #f8fafc; }
    .news-table tr.row-draft { opacity: 0.6; }
    .news-table tr.row-pinned { background-color: #fffbeb; }
    .drag-icon { cursor: grab; opacity: 0.5; transition: 0.2s;}
    .news-table tr:hover .drag-icon { opacity: 1;}
    
    .td-doc-info { display: flex; align-items: center; gap: 16px; }
    .icon-wrap-sm { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .icon-wrap-sm.blue { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe;}
    .icon-wrap-sm.red { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;}
    .td-doc-text strong { display: block; margin-bottom: 4px; color: #0f172a; line-height: 1.3;}
    .td-doc-text a { display: inline-flex; align-items: center; gap: 4px; background: #f1f5f9; padding: 4px 8px; border-radius: 6px; font-weight: 600; transition: 0.2s;}
    .td-doc-text a:hover { background: #e2e8f0; color: #1e3a8a;}
    
    .td-badges { display: flex; flex-direction: column; gap: 6px; align-items: flex-start;}
    .badge-cat { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid #e2e8f0;}
    .badge-status { font-size: 0.65rem; padding: 4px 8px; border-radius: 6px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 4px;}
    .badge-status.pub { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0;} .badge-status.draf { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0;} .badge-status.pin { background: #fef3c7; color: #d97706; border: 1px solid #fde68a;}
    .badge-acc { font-size: 0.7rem; padding: 4px 8px; border-radius: 6px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; border: 1px solid;}
    .badge-acc.pub { background: #eff6ff; color: #1e40af; border-color: #bfdbfe;}
    .badge-acc.int { background: #fef2f2; color: #991b1b; border-color: #fecaca;}
    .badge-acc.warn { background: #fffbeb; color: #92400e; border-color: #fde68a;}
    
    .td-stats { display: flex; align-items: center; gap: 6px; color: #2563eb; font-weight: 800; background: #eff6ff; padding: 6px 12px; border-radius: 8px; display: inline-flex;}

    .td-actions { display: flex; gap: 8px; }
    .btn-act { padding: 8px; border-radius: 8px; border: none; background: white; border: 1px solid #e2e8f0; color: #64748b; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center;}
    .btn-act:hover { background: #f1f5f9; border-color: #cbd5e1; transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.05);}
    .text-blue:hover { color: #2563eb; border-color: #bfdbfe; background: #eff6ff;}
    .text-red:hover { color: #ef4444; border-color: #fca5a5; background: #fef2f2;}

    /* TAMPILAN KOSONG (EMPTY STATE) PREMIUM */
    .admin-empty-state { 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        justify-content: center; 
        padding: 80px 24px; 
        background: #f8fafc; 
        border: 2px dashed #cbd5e1; 
        border-radius: 20px; 
        margin: 24px; 
        text-align: center;
        transition: 0.3s;
    }
    .admin-empty-state:hover {
        border-color: #94a3b8;
        background: #f1f5f9;
    }
    .empty-icon-pulse { 
        width: 88px; 
        height: 88px; 
        background: #eff6ff; 
        color: #2563eb;
        border-radius: 50%; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        margin-bottom: 24px; 
        box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.2); 
        animation: pulseIcon 2s infinite cubic-bezier(0.66, 0, 0, 1); 
    }
    .empty-state-text { 
        font-size: 1.4rem; 
        font-weight: 800; 
        color: #1e293b; 
        margin: 0 0 12px; 
    }
    .empty-state-subtext { 
        font-size: 1rem; 
        color: #64748b; 
        margin: 0; 
        max-width: 450px; 
        line-height: 1.6; 
    }
    @keyframes pulseIcon { 
        0% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.4); } 
        70% { box-shadow: 0 0 0 20px rgba(37, 99, 235, 0); } 
        100% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0); } 
    }

    /* MODALS & NOTIFICATIONS */
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #10b981; color: white; padding: 16px 24px; border-radius: 12px; z-index: 9999; font-weight: 700; animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1); box-shadow: 0 10px 25px rgba(16,185,129,0.3); display: flex; align-items: center; gap: 8px;}
    .admin-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.7); backdrop-filter: blur(8px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s; }
    .admin-modal-content { background-color: white; padding: 32px; border-radius: 24px; width: 100%; max-width: 500px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);}
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px;}
    .modal-header h3 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 8px;}
    
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }

    @media (max-width: 1024px) {
        .form-split { grid-template-columns: 1fr; gap: 24px;}
    }
    @media (max-width: 768px) {
        .admin-page { padding: 16px; }
        .stats-grid { grid-template-columns: 1fr; }
        .tab-filters { overflow-x: auto; white-space: nowrap; padding-bottom: 8px; }
        .bulk-action-bar { flex-direction: column; gap: 16px; align-items: stretch;}
        .news-table th:nth-child(4), .news-table td:nth-child(4),
        .news-table th:nth-child(6), .news-table td:nth-child(6) { display: none; } 
    }
`;

export default AdminDokumen;