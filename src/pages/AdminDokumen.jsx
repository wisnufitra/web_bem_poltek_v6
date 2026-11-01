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
import { reportSnapshotError } from '../utils/snapshotError';
import { notify, confirmAsync } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './AdminDokumen.styles';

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
        if (!await confirmAsync(`Yakin hapus kategori "${nama}"?`)) return;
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
                    <button aria-label="Tutup" onClick={onClose} className="btn-icon"><X size={20}/></button>
                </div>
                <form onSubmit={handleTambahKategori} style={{display:'flex', gap:12, marginBottom: 24}}>
                    <input maxLength={300} className="sb-input" value={kategoriBaru} onChange={(e) => setKategoriBaru(e.target.value)} placeholder="Misal: Surat Keputusan..." style={{flex:1}} required/>
                    <button type="submit" className="btn-primary"><Plus size={16}/> Tambah</button>
                </form>
                <div className="list-container">
                    {kategoriList.map(kat => (
                        <div key={kat.id} className="list-item">
                            {editingKategori?.id === kat.id ? (
                                <input maxLength={300} className="sb-input" value={editingKategori.nama} onChange={(e) => setEditingKategori({...editingKategori, nama: e.target.value})} onBlur={() => handleUpdateKategori(kat.id, editingKategori.nama)} autoFocus />
                            ) : ( <p style={{flex:1, margin:0, fontWeight:700, color:'#1e293b'}}>{kat.nama}</p> )}
                            <div style={{display:'flex', gap:8}}>
                                <button aria-label="Edit Kategori" onClick={() => setEditingKategori(kat)} className="btn-act icon-only text-blue" title="Edit Kategori"><Pencil size={14} /></button>
                                <button aria-label="Hapus Kategori" onClick={() => handleHapusKategori(kat.id, kat.nama)} className="btn-act icon-only text-red" title="Hapus Kategori"><Trash2 size={14} /></button>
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
        }, (error) => { reportSnapshotError(error, 'pages/AdminDokumen'); setLoading(false); });
        const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
        const unsubKategori = onSnapshot(qKategori, (snapshot) => {
            const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            setKategoriList(data);
            if (data.length > 0) setFormState(prev => (prev.kategori ? prev : { ...prev, kategori: data[0].nama }));
        }, (error) => { reportSnapshotError(error, 'pages/AdminDokumen'); });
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
            console.error(error); notify("Gagal mengunggah file: " + (error?.message || error)); return null;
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

        if (!finalLink) return notify("Tautan dokumen tidak boleh kosong!");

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
            notify("Gagal menyimpan ke database.");
        }
    };

    // FITUR: TAYANG, PIN & HAPUS
    // Galat tulis ke Firestore dulu hilang diam-diam (promise tak ditangkap); sekarang dilaporkan ke pengguna
    const gagalSimpan = (error) => { console.error(error); notify('Gagal menyimpan perubahan: ' + (error?.message || error), 'error'); };
    const togglePublish = async (item) => { try { await updateDoc(doc(db, "dokumen", item.id), { isPublished: item.isPublished === false }); } catch (error) { gagalSimpan(error); } };
    const togglePin = async (item) => { try { await updateDoc(doc(db, "dokumen", item.id), { isPinned: !item.isPinned }); } catch (error) { gagalSimpan(error); } };
    const handleHapus = async (id, judul) => {
        if (!await confirmAsync(`Hapus permanen "${judul}"? Tindakan ini tidak dapat dibatalkan.`, { danger: true, confirmLabel: 'Ya, Hapus' })) return;
        try { await deleteDoc(doc(db, "dokumen", id)); setSuccessMessage('Dokumen dihapus.'); } catch (error) { gagalSimpan(error); }
    };

    // BULK ACTIONS
    const toggleSelectAll = () => setSelectedDocs(selectedDocs.length === filteredDocs.length ? [] : filteredDocs.map(d => d.id));
    const toggleSelectDoc = (id) => setSelectedDocs(selectedDocs.includes(id) ? selectedDocs.filter(d => d !== id) : [...selectedDocs, id]);

    const handleBulkAction = async (action) => {
        if (selectedDocs.length === 0) return;
        const pesan = action === 'delete'
            ? `Hapus permanen ${selectedDocs.length} dokumen terpilih? Tindakan ini tidak dapat dibatalkan.`
            : `Jalankan aksi massal pada ${selectedDocs.length} dokumen?`;
        if (!await confirmAsync(pesan, { danger: action === 'delete', confirmLabel: action === 'delete' ? 'Ya, Hapus' : 'Ya, Jalankan' })) return;
        try {
            // Firestore membatasi 500 operasi per batch
            for (let i = 0; i < selectedDocs.length; i += 400) {
                const batch = writeBatch(db);
                selectedDocs.slice(i, i + 400).forEach(id => {
                    const ref = doc(db, "dokumen", id);
                    if (action === 'delete') batch.delete(ref);
                    if (action === 'hide') batch.update(ref, { isPublished: false });
                    if (action === 'show') batch.update(ref, { isPublished: true });
                });
                await batch.commit();
            }
            setSuccessMessage('Aksi massal berhasil!'); setSelectedDocs([]);
        } catch (error) { gagalSimpan(error); }
    };

    const handleSort = async () => {
        if (draggedItem.current === null || draggedOverItem.current === null) return;
        const itemsClone = [...filteredDocs];
        const temp = itemsClone.splice(draggedItem.current, 1)[0];
        itemsClone.splice(draggedOverItem.current, 0, temp);
        
        const batch = writeBatch(db);
        itemsClone.forEach((item, index) => batch.update(doc(db, "dokumen", item.id), { urutan: index }));
        try { await batch.commit(); } catch (error) { gagalSimpan(error); }
    };

    if (loading) return <div className="loader-center"><Loader2 className="spin" size={48} color="#2563eb"/></div>;
    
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

    // KOMPONEN RENDER FORM (Digunakan untuk Tambah & Edit)
    const RenderForm = ({ state, setState, isEditing = false }) => (
        <form onSubmit={(e) => handleSimpanData(e, isEditing)} className="form-grid fade-in">
            <div className="form-split">
                {/* KIRI: Input Dasar */}
                <div className="form-col">
                    <div className="form-group">
                        <label className="sb-label">Judul Dokumen Resmi</label>
                        <input maxLength={300} className="sb-input" value={state.judul} onChange={(e) => setState({...state, judul: e.target.value})} placeholder="e.g. SK Susunan Kepanitiaan PKKMB" required autoFocus/>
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
                                <input maxLength={500} type="url" className="sb-input no-border" value={state.link} onChange={(e) => handleLinkChange(e.target.value, isEditing)} placeholder="Tempel URL disini..." required={!isEditing || (isEditing && !fileToUpload)} style={{flex:1}}/>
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
                                                    <button aria-label={isPub ? "Sembunyikan" : "Tayangkan"} onClick={() => togglePublish(item)} className="btn-act icon-only" title={isPub ? "Sembunyikan" : "Tayangkan"}>{isPub ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
                                                    {!isInternal && <button aria-label="Jadikan Sorotan" onClick={() => togglePin(item)} className="btn-act icon-only" title="Jadikan Sorotan"><Pin size={16}/></button>}
                                                    <button aria-label="Edit" onClick={() => {setEditData(item); setInputType('link'); setFileToUpload(null); setShowEditModal(true);}} className="btn-act icon-only text-blue"><Pencil size={16} /></button>
                                                    <button aria-label="Hapus" onClick={() => handleHapus(item.id, item.judul)} className="btn-act icon-only text-red"><Trash2 size={16} /></button>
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
                        <div className="modal-header"><h3><Pencil size={20}/> Edit Informasi Dokumen</h3><button aria-label="Tutup" onClick={() => setShowEditModal(false)} className="btn-icon"><X size={20}/></button></div>
                        <RenderForm state={editData} setState={setEditData} isEditing={true} />
                    </div>
                </div>
            )}
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET ---

export default AdminDokumen;