// src/pages/admin/KelolaBerita.js
import React, { useEffect, useState, useMemo, useRef } from "react";
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAdmin } from '../layouts/AdminLayout'; 
import { logActivity } from "../utils/logActivity";
import { askGemini } from "../utils/gasGateway"; // AI Gemini lewat gateway Apps Script (kunci tidak ada di klien)
import { resizeImageToFile, uploadToGoogleDrive } from "../utils/driveUpload";

// ICON IMPORTS LENGKAP
import {
  Newspaper,
  X,
  Save,
  Search,
  Pencil,
  Trash2,
  GripVertical,
  Calendar,
  ArrowLeft,
  ShieldAlert,
  Eye,
  EyeOff,
  Pin,
  PinOff,
  BarChart2,
  Tag,
  Edit3,
  Image as ImageIcon,
  BookOpen,
  Bold,
  Italic,
  List as ListIcon,
  Quote,
  Link2,
  Wand2,
  Smartphone,
  Loader2,
  CheckCircle2,
  Sparkles,
  MoveVertical,
} from 'lucide-react';
import { Toast } from '../components/common/Toast';
import ConfirmDialog from '../components/common/ConfirmDialog';

const EmptyState = () => (
    <div className="admin-empty-state">
        <Newspaper size={48} />
        <h3 className="empty-state-text">Belum ada publikasi berita</h3>
        <p className="empty-state-subtext">Klik tombol "Tulis Berita Baru" untuk memulai.</p>
    </div>
);

// --- KOMPONEN UPLOAD GAMBAR ---
const ImageUploader = ({ imageList, onImageUpload, onImageDelete, onImageReorder, coverPos, setCoverPos, disabled }) => {
    const draggedItem = useRef(null);
    const draggedOverItem = useRef(null);

    const handleSort = () => {
        const listClone = [...imageList];
        const temp = listClone.splice(draggedItem.current, 1)[0];
        listClone.splice(draggedOverItem.current, 0, temp);
        onImageReorder(listClone);
        // Reset posisi ke tengah jika urutan sampul berubah
        if (draggedItem.current === 0 || draggedOverItem.current === 0) setCoverPos(50);
        draggedItem.current = null; draggedOverItem.current = null;
    };

    return (
        <div className="image-uploader-container">
            <div className="image-uploader-grid">
                {imageList.map((img, index) => {
                    // LOGIKA KHUSUS UNTUK GAMBAR SAMPUL (INDEX 0)
                    if (index === 0) {
                        return (
                            <div key={index} className="image-preview cover-adjust-wrapper" draggable onDragStart={() => (draggedItem.current = index)} onDragEnter={() => (draggedOverItem.current = index)} onDragEnd={handleSort} onDragOver={(e) => e.preventDefault()}>
                                {/* Gambar ditampilkan sebagai background agar bisa digeser */}
                                <div className="cover-image-bg" style={{ backgroundImage: `url(${img})`, backgroundPosition: `center ${coverPos}%` }}></div>
                                
                                <GripVertical size={16} className="drag-handle-img" style={{zIndex:2}} />
                                <span className="badge-cover" style={{zIndex:2}}>SAMPUL UTAMA</span>
                                <button type="button" onClick={() => onImageDelete(index)} className="delete-img-button" style={{zIndex:2}} disabled={disabled}><X size={12} /></button>
                                
                                {/* Slider Pengatur Posisi */}
                                <div className="cover-position-control">
                                    <MoveVertical size={12} color="white"/>
                                    <input 
                                        type="range" min="0" max="100" step="1" 
                                        value={coverPos} 
                                        onChange={(e) => setCoverPos(e.target.value)}
                                        className="cover-slider"
                                        title="Geser untuk mengatur posisi vertikal sampul"
                                    />
                                </div>
                            </div>
                        );
                    }
                    // LOGIKA UNTUK GAMBAR GALERI LAINNYA (NORMAL)
                    return (
                        <div key={index} className="image-preview" draggable onDragStart={() => (draggedItem.current = index)} onDragEnter={() => (draggedOverItem.current = index)} onDragEnd={handleSort} onDragOver={(e) => e.preventDefault()}>
                            <GripVertical size={16} className="drag-handle-img" />
                            <img src={img} alt={`Preview ${index}`} className="normal-img-preview"/>
                            <button type="button" onClick={() => onImageDelete(index)} className="delete-img-button" disabled={disabled}><X size={12} /></button>
                        </div>
                    );
                })}

                <label className="upload-box" style={disabled ? { opacity: 0.6, pointerEvents: 'none' } : undefined}>
                    <ImageIcon size={24} /><span>Tambah Gambar</span>
                    <input type="file" accept="image/*" multiple onChange={onImageUpload} disabled={disabled} />
                </label>
            </div>
            {imageList.length > 0 && (
                <div style={{ marginTop: '12px' }}>
                    <small className="field-hint">Tahan dan geser (drag & drop) gambar untuk mengubah urutan. Gambar pertama akan menjadi sampul utama. Gunakan slider pada sampul untuk mengatur posisi vertikal.</small>
                    <small className="field-hint" style={{ color: '#2563eb', fontWeight: 600, display: 'block', marginTop: '4px' }}>
                        💡 Rekomendasi Sampul: 1200 x 630 pixel (Landscape 16:9) agar tampil maksimal saat dibagikan.
                    </small>
                </div>
            )}
        </div>
    );
};

const MAX_BERITA_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB, batas ukuran file mentah sebelum dikompresi

// ==========================================
// MAIN COMPONENT KELOLA BERITA
// ==========================================
const KelolaBerita = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';

    const [beritaList, setBeritaList] = useState([]);
    const [loading, setLoading] = useState(true);

    const defaultForm = { judul: "", deskripsi: "", gambarList: [], kategori: "Umum", tanggalKegiatan: "", linkInstagram: "", tags: "", coverPosition: 50 };
    const [formState, setFormState] = useState(defaultForm);
    const [editState, setEditState] = useState(null);
    
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [confirmProps, setConfirmProps] = useState({ show: false });
    const [successMessage, setSuccessMessage] = useState('');
    
    // STATE UNTUK AI & PREVIEW
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiResult, setAiResult] = useState(null);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("terbaru");

    const textareaRef = useRef(null);

    // File-file gambar baru yang sudah dipilih+diresize tapi BELUM diupload ke Drive.
    // Tiap item: { file: File, previewUrl: string (blob:) }. Dipisah untuk form Tambah dan modal Edit
    // supaya tidak tertukar karena keduanya punya state (formState/editState) sendiri-sendiri.
    const [pendingNewImages, setPendingNewImages] = useState([]);
    const [pendingEditImages, setPendingEditImages] = useState([]);
    const [isUploadingImages, setIsUploadingImages] = useState(false);

    // FETCH DATA
    useEffect(() => {
        if (!isAuthorized) { setLoading(false); return; }
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"));
        const unsubFirestore = onSnapshot(q, (snapshot) => {
            setBeritaList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });
        return () => unsubFirestore();
    }, [isAuthorized]);

    // 💾 FITUR 3: AUTO-SAVE KE LOCAL STORAGE
    useEffect(() => {
        if (isFormVisible) {
            const timer = setTimeout(() => {
                if (formState.judul || formState.deskripsi) {
                    localStorage.setItem('draf_berita_lokal', JSON.stringify(formState));
                }
            }, 3000); // Save tiap 3 detik jika ada ketikan
            return () => clearTimeout(timer);
        }
    }, [formState, isFormVisible]);

    const checkLocalDraft = () => {
        pendingNewImages.forEach(pImg => URL.revokeObjectURL(pImg.previewUrl));
        setPendingNewImages([]);
        const savedDraft = localStorage.getItem('draf_berita_lokal');
        if (savedDraft) {
            if (window.confirm("Sistem menemukan draf berita yang belum tersimpan. Ingin memulihkannya?")) {
                setFormState(JSON.parse(savedDraft));
            } else {
                localStorage.removeItem('draf_berita_lokal');
            }
        }
        setIsFormVisible(true);
    };

    // STATISTIK
    const stats = useMemo(() => {
        let views = 0, pub = 0, draf = 0, pinned = 0;
        beritaList.forEach(b => {
            views += (b.views || 0);
            if (b.isPublished !== false) pub++; else draf++;
            if (b.isPinned) pinned++;
        });
        return { total: beritaList.length, views, pub, draf, pinned };
    }, [beritaList]);

    const filteredAndSortedBerita = useMemo(() => {
        return beritaList
            .filter(item => {
                const matchSearch = item.judul.toLowerCase().includes(searchTerm.toLowerCase());
                if (statusFilter === 'published') return matchSearch && item.isPublished !== false;
                if (statusFilter === 'draft') return matchSearch && item.isPublished === false;
                if (statusFilter === 'pinned') return matchSearch && item.isPinned === true;
                return matchSearch;
            })
            .sort((a, b) => {
                if (a.isPinned && !b.isPinned) return -1;
                if (!a.isPinned && b.isPinned) return 1;
                if (sortBy === 'judul') return a.judul.localeCompare(b.judul);
                return (b.dibuatPada?.seconds || 0) - (a.dibuatPada?.seconds || 0);
            });
    }, [beritaList, searchTerm, statusFilter, sortBy]);
    
    // GAMBAR HANDLER: validasi ukuran -> resize/kompres -> simpan File lokal (belum upload) + preview instan.
    // Upload sebenarnya ke Google Drive baru terjadi saat handleSave dipanggil.
    const handleImageChange = async (e, isEditing = false) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const validFiles = Array.from(files).filter(file => {
            if (file.size > MAX_BERITA_IMAGE_SIZE) {
                alert(`File "${file.name}" terlalu besar (maks 10MB).`);
                return false;
            }
            return true;
        });
        if (validFiles.length === 0) { e.target.value = ''; return; }

        try {
            // Pertahankan spesifikasi resize lama: lebar 1024px, kualitas JPEG 0.85
            const resizedFiles = await Promise.all(
                validFiles.map(file => resizeImageToFile(file, 1024, 0.85))
            );
            const newItems = resizedFiles.map(file => ({ file, previewUrl: URL.createObjectURL(file) }));

            if (isEditing) {
                setPendingEditImages(prev => [...prev, ...newItems]);
                setEditState(prev => ({ ...prev, gambarList: [...(prev.gambarList || []), ...newItems.map(item => item.previewUrl)] }));
            } else {
                setPendingNewImages(prev => [...prev, ...newItems]);
                setFormState(prev => ({ ...prev, gambarList: [...(prev.gambarList || []), ...newItems.map(item => item.previewUrl)] }));
            }
        } catch (error) {
            alert('Gagal memproses gambar: ' + (error?.message || error));
        } finally {
            e.target.value = '';
        }
    };

    // Hapus gambar dari galeri (baik yang sudah lama berupa base64/URL, maupun file baru yang masih pending).
    const handleImageDelete = (index, isEditing, state, setState) => {
        const removed = state.gambarList ? state.gambarList[index] : undefined;
        if (typeof removed === 'string' && removed.startsWith('blob:')) {
            const setPending = isEditing ? setPendingEditImages : setPendingNewImages;
            setPending(prev => {
                const target = prev.find(item => item.previewUrl === removed);
                if (target) URL.revokeObjectURL(target.previewUrl);
                return prev.filter(item => item.previewUrl !== removed);
            });
        }
        setState(prev => ({ ...prev, gambarList: prev.gambarList.filter((_, i) => i !== index) }));
    };
    
    const createSlug = (title) => {
        if (!title) return "";
        return `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}-${Math.random().toString(36).substring(2, 7)}`;
    };

    const getWordCount = (text) => text.trim().split(/\s+/).filter(w => w.length > 0).length;

    // 🧰 FITUR 2: TOOLBAR EDITOR TEKS
    const insertFormatting = (prefix, suffix = "") => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const activeState = showEditModal ? editState : formState;
        const text = activeState.deskripsi;
        const selectedText = text.substring(start, end);
        const newText = text.substring(0, start) + prefix + selectedText + suffix + text.substring(end);
        
        if (showEditModal) setEditState({ ...editState, deskripsi: newText });
        else setFormState({ ...formState, deskripsi: newText });

        // Kembalikan fokus ke text area
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + prefix.length, end + prefix.length);
        }, 0);
    };

    // 🤖 FITUR 1: AI COPYWRITER GEMINI
    const handleAiAction = async (type) => {
        const activeState = showEditModal ? editState : formState;
        if (!activeState.deskripsi) return alert("Silakan tulis isi berita terlebih dahulu untuk menggunakan AI.");

        setIsAiLoading(true);
        try {
            let prompt = "";
            let sysInstruction = "Anda adalah Editor Jurnalistik Senior BEM Poltek Nuklir.";

            if (type === 'proofread') {
                prompt = `Perbaiki tata bahasa, ejaan PUEBI, dan rapikan paragraf pada rilis berita berikut tanpa mengubah makna aslinya. Tambahkan tag HTML <b> atau <i> jika dirasa perlu untuk penekanan:\n\n${activeState.deskripsi}`;
            } else if (type === 'title') {
                prompt = `Buatkan 3 alternatif Judul Berita yang menarik, formal, dan profesional berdasarkan isi berita berikut:\n\n${activeState.deskripsi}`;
            } else if (type === 'summary') {
                prompt = `Buatkan ringkasan 2 kalimat yang sangat memikat dari berita ini, cocok untuk di-broadcast ke grup WhatsApp:\n\n${activeState.deskripsi}`;
            }

            const text = await askGemini({ prompt, systemInstruction: sysInstruction, temperature: 0.5 });

            setAiResult({ type, content: text });
        } catch (error) { 
            alert(`Gagal terhubung ke AI: ${error.message}`); 
        } finally { 
            setIsAiLoading(false); 
        }
    };

    const applyAiResult = () => {
        if (!aiResult) return;
        const setState = showEditModal ? setEditState : setFormState;
        
        if (aiResult.type === 'proofread') {
            setState(prev => ({ ...prev, deskripsi: aiResult.content }));
        } else {
            // Untuk Title dan Summary, copy ke clipboard saja
            navigator.clipboard.writeText(aiResult.content);
            setSuccessMessage("Teks disalin ke clipboard!");
        }
        setAiResult(null);
    };

    // SAVE & UPDATE LOGIC
    const handleSave = async (e, isDraft = false) => {
        e.preventDefault();
        const activeState = showEditModal ? editState : formState;
        if (!activeState.judul) return alert("Judul berita tidak boleh kosong!");
        if (!activeState.deskripsi) return alert("Isi berita tidak boleh kosong!");

        let kementerianPublikasi = activeRole?.division || activeRole?.entity_name || "BEM";
        const pendingImages = showEditModal ? pendingEditImages : pendingNewImages;
        const setPendingImages = showEditModal ? setPendingEditImages : setPendingNewImages;

        setIsUploadingImages(true);
        try {
            // Upload semua file baru (hasil resize) secara paralel ke Google Drive, lalu gabungkan
            // hasilnya ke posisi masing-masing di gambarList sesuai urutan tampilan terakhir di UI
            // (termasuk hasil drag-reorder) -- posisi lain yang sudah base64/URL lama dibiarkan apa adanya.
            let finalGambarList = activeState.gambarList || [];
            if (pendingImages.length > 0) {
                const folderHierarchy = showEditModal
                    ? ["Berita", activeState.id]
                    : ["Berita", activeState.judul || "Berita_Tanpa_Judul"];
                const uploadedUrls = await Promise.all(
                    pendingImages.map(item => uploadToGoogleDrive(item.file, folderHierarchy, true))
                );
                const urlMap = {};
                pendingImages.forEach((item, i) => { urlMap[item.previewUrl] = uploadedUrls[i]; });
                finalGambarList = finalGambarList.map(img => (typeof img === 'string' && img.startsWith('blob:')) ? urlMap[img] : img);
            }

            if (showEditModal) {
                const { id, ...dataToUpdate } = activeState;
                const finalData = { ...dataToUpdate, gambarList: finalGambarList };
                if (!finalData.slug) finalData.slug = createSlug(finalData.judul);
                if (isDraft) finalData.isPublished = false;

                await updateDoc(doc(db, "berita", id), { ...finalData, dieditPada: serverTimestamp(), dieditOleh: kementerianPublikasi });
                await logActivity(`Mengedit berita: "${finalData.judul}"`);
                pendingImages.forEach(item => URL.revokeObjectURL(item.previewUrl));
                setPendingImages([]);
                setShowEditModal(false);
                setSuccessMessage(isDraft ? 'Disimpan sebagai Draf' : 'Berita diperbarui!');
            } else {
                await addDoc(collection(db, "berita"), {
                    ...activeState, gambarList: finalGambarList, slug: createSlug(activeState.judul), dibuatPada: serverTimestamp(),
                    dibuatOleh: kementerianPublikasi, isPublished: !isDraft, isPinned: false, views: 0
                });
                await logActivity(`Menambahkan berita: "${activeState.judul}"`);
                pendingImages.forEach(item => URL.revokeObjectURL(item.previewUrl));
                setPendingImages([]);
                localStorage.removeItem('draf_berita_lokal'); // Bersihkan storage setelah sukses
                setFormState(defaultForm); setIsFormVisible(false);
                setSuccessMessage(isDraft ? 'Draf Berita Disimpan!' : 'Berita Dipublikasikan!');
            }
        } catch (error) {
            alert("Terjadi kesalahan sistem saat menyimpan: " + (error?.message || error));
        } finally {
            setIsUploadingImages(false);
        }
    };

    // AKSI TABEL
    const togglePublish = async (item) => {
        const currentStatus = item.isPublished !== false;
        await updateDoc(doc(db, "berita", item.id), { isPublished: !currentStatus });
        // PERBAIKAN (audit menyeluruh 2026-07-30): catat perubahan status publikasi ke audit log,
        // sama seperti aksi analog di AdminPengumuman.jsx (handleTogglePublished).
        await logActivity(`Mengubah status publikasi berita "${item.judul}" menjadi ${currentStatus ? 'Draf' : 'Tayang'}`);
        setSuccessMessage(currentStatus ? 'Berita disembunyikan (Draf)' : 'Berita ditayangkan');
    };
    const togglePin = async (item) => {
        await updateDoc(doc(db, "berita", item.id), { isPinned: !item.isPinned });
        // PERBAIKAN (audit menyeluruh 2026-07-30): catat aksi sematkan/lepas sematan ke audit log.
        await logActivity(`Menyematkan/melepas sematan berita "${item.judul}" (${item.isPinned ? 'melepas sematan' : 'menyematkan'})`);
        setSuccessMessage(item.isPinned ? 'Sematkan dilepas' : 'Berita disematkan di Headline');
    };
    const handleHapus = (id, judul) => {
        setConfirmProps({
            show: true, message: `Yakin ingin menghapus berita "${judul}"?`,
            onConfirm: async () => { await deleteDoc(doc(db, "berita", id)); setConfirmProps({ show: false }); setSuccessMessage('Berita dihapus!'); }
        });
    };
    const openEditModal = (item) => {
        // Bersihkan sisa file pending dari sesi edit sebelumnya (jika ada)
        pendingEditImages.forEach(pImg => URL.revokeObjectURL(pImg.previewUrl));
        setPendingEditImages([]);
        // Jika item.coverPosition tidak ada (data lama), set ke 50
        setEditState({ ...item, coverPosition: item.coverPosition !== undefined ? item.coverPosition : 50 });
        setShowEditModal(true);
    };

    const closeAddForm = () => {
        pendingNewImages.forEach(pImg => URL.revokeObjectURL(pImg.previewUrl));
        setPendingNewImages([]);
        setIsFormVisible(false);
    };

    const closeEditModal = () => {
        pendingEditImages.forEach(pImg => URL.revokeObjectURL(pImg.previewUrl));
        setPendingEditImages([]);
        setShowEditModal(false);
    };

    // RENDER: LOADING & BLOKIR AKSES
    if (loading) return <div style={{display:'flex', justifyContent:'center', padding: 100}}><Loader2 className="spin" size={48} color="#2563eb" /></div>;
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

    // STUDIO RENDERER (Digunakan untuk Tambah & Edit)
    const renderEditorForm = (state, setState) => {
        const wordCount = getWordCount(state.deskripsi);
        const readTime = Math.ceil(wordCount / 200) || 1;

        return (
            <div className="studio-layout">
                {/* 📱 4. FITUR PREVIEW WA (SIDEBAR KANAN) */}
                <aside className="studio-sidebar" style={{width: 300}}>
                    <div className="sb-section">
                        <h4><Smartphone size={16}/> Pratinjau WhatsApp</h4>
                        <div className="wa-preview-card">
                            <div className="wa-img">
                                {state.gambarList && state.gambarList[0] ? <img src={state.gambarList[0]} alt="wa-thumb"/> : <div className="wa-placeholder">BEM</div>}
                            </div>
                            <div className="wa-body">
                                <strong>{state.judul || 'Judul Berita Akan Tampil Di Sini'}</strong>
                                <p>{state.deskripsi ? state.deskripsi.substring(0, 60) + '...' : 'Ringkasan artikel...'}</p>
                                <span>bempolteknuklir.online</span>
                            </div>
                        </div>
                    </div>

                    <div className="sb-section">
                        <h4><ImageIcon size={16}/> Sampul & Galeri</h4>
                        <ImageUploader
                            imageList={state.gambarList || []}
                            onImageUpload={(e) => handleImageChange(e, showEditModal)}
                            onImageDelete={(index) => handleImageDelete(index, showEditModal, state, setState)}
                            onImageReorder={(newList) => setState(p => ({...p, gambarList: newList}))}
                            coverPos={state.coverPosition} // <--- Props Baru
                            setCoverPos={(val) => setState(p => ({...p, coverPosition: val}))} // <--- Props Baru
                            disabled={isUploadingImages}
                        />
                    </div>
                    
                    <div className="sb-section">
                        <h4>Pengaturan Info</h4>
                        <label className="sb-label">Kategori</label>
                        <select className="sb-input" value={state.kategori} onChange={(e) => setState(p => ({...p, kategori: e.target.value}))}>
                            <option value="Umum">Umum</option><option value="Kegiatan">Kegiatan</option><option value="Informasi">Informasi</option><option value="Pengumuman">Pengumuman</option>
                        </select>
                        <label className="sb-label mt-3">Tag SEO (Koma)</label>
                        <div className="sb-input-icon"><Tag size={14}/><input type="text" placeholder="e.g. Nasional, BEM" value={state.tags || ""} onChange={(e) => setState(p => ({...p, tags: e.target.value}))} className="sb-input no-border" /></div>
                        <label className="sb-label mt-3">Tgl Acara</label>
                        <div className="sb-input-icon"><Calendar size={14}/><input type="date" value={state.tanggalKegiatan} onChange={(e) => setState(p => ({...p, tanggalKegiatan: e.target.value}))} className="sb-input no-border" /></div>
                    </div>

                    <div className="sb-actions">
                        <button onClick={() => setShowPreviewModal(true)} className="btn-secondary btn-full" disabled={isUploadingImages}><Eye size={16}/> Pratinjau Artikel</button>
                        <div style={{display:'flex', gap:8, marginTop:8}}>
                            <button onClick={(e) => handleSave(e, true)} className="btn-secondary" style={{flex:1}} disabled={isUploadingImages}>{isUploadingImages ? <Loader2 size={16} className="spin"/> : <Save size={16}/>} Draf</button>
                            <button onClick={(e) => handleSave(e, false)} className="btn-primary" style={{flex:2}} disabled={isUploadingImages}>{isUploadingImages ? <Loader2 size={16} className="spin"/> : <Newspaper size={16}/>} {isUploadingImages ? 'Mengunggah...' : 'Publikasikan'}</button>
                        </div>
                    </div>
                </aside>

                {/* 📝 KOLOM KIRI: EDITOR TEKS & AI */}
                <div className="studio-main">
                    <input type="text" placeholder="Tulis Judul Berita yang Menarik..." value={state.judul} onChange={(e) => setState(p => ({...p, judul: e.target.value}))} className="studio-title-input" autoFocus/>
                    
                    {/* TOOLBAR RICH TEXT */}
                    <div className="rt-toolbar">
                        <div className="rt-group">
                            <button type="button" onClick={() => insertFormatting("<b>", "</b>")} title="Tebal"><Bold size={16}/></button>
                            <button type="button" onClick={() => insertFormatting("<i>", "</i>")} title="Miring"><Italic size={16}/></button>
                        </div>
                        <div className="rt-group">
                            <button type="button" onClick={() => insertFormatting("\n• ")} title="Bullet List"><ListIcon size={16}/></button>
                            <button type="button" onClick={() => insertFormatting('\n"', '"\n')} title="Kutipan (Quote)"><Quote size={16}/></button>
                            <button type="button" onClick={() => insertFormatting('<a href="URL_DISINI">', '</a>')} title="Sisipkan Link"><Link2 size={16}/></button>
                        </div>
                        <div className="rt-group ai-group">
                            <button type="button" onClick={() => handleAiAction('proofread')} disabled={isAiLoading} className="btn-ai" title="AI: Rapikan Ejaan"><Wand2 size={14}/> {isAiLoading ? 'Memproses...' : 'Rapikan Teks'}</button>
                            <button type="button" onClick={() => handleAiAction('title')} disabled={isAiLoading} className="btn-ai outline" title="AI: Ide Judul">Ide Judul</button>
                            <button type="button" onClick={() => handleAiAction('summary')} disabled={isAiLoading} className="btn-ai outline" title="AI: Buat Ringkasan WA">Ringkasan WA</button>
                        </div>
                    </div>

                    <div className="studio-editor-wrapper">
                        <textarea ref={textareaRef} className="studio-textarea" placeholder="Mulai menulis cerita Anda di sini. Gunakan toolbar di atas untuk menebalkan teks..." value={state.deskripsi} onChange={(e) => setState(p => ({...p, deskripsi: e.target.value}))} />
                        <div className="studio-word-counter">
                            <BookOpen size={14}/> {wordCount} kata • Estimasi {readTime} menit baca {isFormVisible && !showEditModal && "• Tersimpan otomatis"}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="admin-page">
            <ConfirmDialog
                open={!!confirmProps.show}
                message={confirmProps.message}
                confirmLabel="Hapus Permanen"
                cancelLabel="Batal"
                danger
                onConfirm={confirmProps.onConfirm}
                onCancel={() => setConfirmProps({ show: false })}
            />
            {successMessage && <Toast message={successMessage} onClose={() => setSuccessMessage('')} />}

            {/* MODAL HASIL AI */}
            {aiResult && (
                <div className="admin-modal-overlay">
                    <div className="admin-modal-content">
                        <h3 style={{display:'flex', alignItems:'center', gap:8, color:'#2563eb', marginTop:0}}><Sparkles size={20}/> Hasil Asisten AI</h3>
                        <div style={{background:'#f8fafc', padding:16, borderRadius:12, whiteSpace:'pre-wrap', lineHeight:1.6, fontSize:'0.95rem', border:'1px solid #bfdbfe', maxHeight:'300px', overflowY:'auto'}}>
                            {aiResult.content}
                        </div>
                        <div className="admin-modal-actions mt-3">
                            <button onClick={applyAiResult} className="btn-primary"><CheckCircle2 size={16}/> {aiResult.type === 'proofread' ? 'Terapkan Teks' : 'Salin Hasil'}</button>
                            <button onClick={() => setAiResult(null)} className="btn-secondary">Tutup</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL LIVE PREVIEW */}
            {showPreviewModal && (
                <div className="admin-modal-overlay" onClick={() => setShowPreviewModal(false)}>
                    <div className="preview-modal" onClick={e=>e.stopPropagation()}>
                        <div className="preview-header"><h3>Pratinjau Artikel</h3><button onClick={() => setShowPreviewModal(false)} className="btn-icon"><X size={20}/></button></div>
                        <div className="preview-body">
                            <h1 style={{fontSize:'2.2rem', fontWeight:800, marginTop:0}}>{(showEditModal ? editState.judul : formState.judul) || 'Judul Belum Diisi'}</h1>
                            <div style={{fontFamily:'Merriweather, serif', fontSize:'1.1rem', lineHeight:1.8, color:'#334155'}}>
                                {(showEditModal ? editState.deskripsi : formState.deskripsi).split('\n').map((par, i) => (
                                    <p key={i} dangerouslySetInnerHTML={{__html: sanitizeHtml(par)}} style={i===0 ? {fontSize:'1.15rem'} : {}}></p>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <header className="page-header">
                <div><h1 className="page-title">Redaksi Portal Berita</h1><p className="page-subtitle">Tulis, jadwalkan, dan kelola semua publikasi kegiatan BEM.</p></div>
            </header>

            <div className="stats-grid mb-4">
                <div className="stat-card"><div className="sc-icon bg-blue"><Newspaper size={24}/></div><div><p className="sc-label">Total Artikel</p><h3 className="sc-value">{stats.total}</h3></div></div>
                <div className="stat-card"><div className="sc-icon bg-green"><Eye size={24}/></div><div><p className="sc-label">Total Pembaca</p><h3 className="sc-value">{stats.views}</h3></div></div>
                <div className="stat-card"><div className="sc-icon bg-yellow"><Edit3 size={24}/></div><div><p className="sc-label">Artikel Draf</p><h3 className="sc-value">{stats.draf}</h3></div></div>
            </div>

            {/* STUDIO PENULISAN */}
            {!isFormVisible && !showEditModal && (
                <button onClick={checkLocalDraft} className="btn-primary btn-full mb-4" style={{padding: '16px', fontSize: '1rem'}}><Edit3 size={18}/> Tulis Berita Baru</button>
            )}

            {isFormVisible && (
                <div className="admin-card fade-in">
                    <div className="admin-card-header"><h2 style={{margin:0, display:'flex', alignItems:'center', gap:8}}><Edit3 size={24}/> Tulis Publikasi Baru</h2><button onClick={closeAddForm} className="btn-icon" disabled={isUploadingImages}><X size={20}/></button></div>
                    {renderEditorForm(formState, setFormState)}
                </div>
            )}

            {showEditModal && editState && (
                <div className="admin-card fade-in">
                    <div className="admin-card-header"><h2 style={{margin:0, display:'flex', alignItems:'center', gap:8}}><Pencil size={24}/> Mengedit Berita</h2><button onClick={closeEditModal} className="btn-icon" disabled={isUploadingImages}><X size={20}/></button></div>
                    {renderEditorForm(editState, setEditState)}
                </div>
            )}

            {/* TABEL BERITA */}
            <div className="admin-card">
                <div className="list-toolbar">
                    <div className="tab-filters">
                        <button onClick={() => setStatusFilter('all')} className={`tab-btn ${statusFilter === 'all' ? 'active' : ''}`}>Semua</button>
                        <button onClick={() => setStatusFilter('published')} className={`tab-btn ${statusFilter === 'published' ? 'active' : ''}`}>Tayang ({stats.pub})</button>
                        <button onClick={() => setStatusFilter('draft')} className={`tab-btn ${statusFilter === 'draft' ? 'active' : ''}`}>Draf ({stats.draf})</button>
                        <button onClick={() => setStatusFilter('pinned')} className={`tab-btn ${statusFilter === 'pinned' ? 'active' : ''}`}>Headline ({stats.pinned})</button>
                    </div>
                    <div className="search-sort-group">
                        <div className="input-with-icon"><Search size={16} /><input type="text" placeholder="Cari judul..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="input-search" /></div>
                        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-sort"><option value="terbaru">Terbaru</option><option value="judul">A-Z</option></select>
                    </div>
                </div>

                {filteredAndSortedBerita.length === 0 ? <EmptyState /> : (
                    <div className="news-table-wrapper">
                        <table className="news-table">
                            <thead><tr><th width="40%">Judul Artikel</th><th width="15%">Kategori</th><th width="15%">Status</th><th width="10%">Kinerja</th><th width="20%">Aksi</th></tr></thead>
                            <tbody>
                                {filteredAndSortedBerita.map(item => {
                                    const isPub = item.isPublished !== false; 
                                    return (
                                        <tr key={item.id} className={`${item.isPinned ? 'row-pinned' : ''} ${!isPub ? 'row-draft' : ''}`}>
                                            <td>
                                                <div className="td-title-wrapper">
                                                    {item.gambarList && item.gambarList[0] ? <img src={item.gambarList[0]} alt="thumb" className="td-thumb" /> : <div className="td-thumb placeholder"><Newspaper size={16}/></div>}
                                                    <div className="td-info"><strong className="line-clamp-2" title={item.judul}>{item.judul}</strong><span className="td-date">{item.dibuatPada?.toDate().toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}</span></div>
                                                </div>
                                            </td>
                                            <td><span className="badge-cat">{item.kategori}</span></td>
                                            <td><div style={{display:'flex', flexDirection:'column', gap:4, alignItems:'flex-start'}}>{isPub ? <span className="badge-status pub">Tayang</span> : <span className="badge-status draf">Draf</span>}{item.isPinned && <span className="badge-status pin"><Pin size={10}/> Headline</span>}</div></td>
                                            <td><div className="td-stats"><BarChart2 size={16} color="#2563eb" /> <strong>{item.views || 0}</strong></div></td>
                                            <td>
                                                <div className="td-actions">
                                                    <button onClick={() => togglePublish(item)} className="btn-act icon-only" title={isPub ? "Jadikan Draf" : "Tayangkan"}>{isPub ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
                                                    <button onClick={() => togglePin(item)} className="btn-act icon-only" title={item.isPinned ? "Lepas Headline" : "Jadikan Headline"}>{item.isPinned ? <PinOff size={16}/> : <Pin size={16}/>}</button>
                                                    <button onClick={() => openEditModal(item)} className="btn-act icon-only text-blue" title="Edit"><Pencil size={16} /></button>
                                                    <button onClick={() => handleHapus(item.id, item.judul)} className="btn-act icon-only text-red" title="Hapus"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <style>{CSS_STYLES}</style>
        </div>
    );
};

// --- STYLESHEET ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }
    .fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from {opacity:0; transform:translateY(-10px);} to {opacity:1; transform:translateY(0);} }
    .mt-2 { margin-top: 8px;} .mt-3 { margin-top: 16px;} .mb-4 { margin-bottom: 24px; }
    
    .page-header { margin-bottom: 24px; } 
    .page-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.05rem; margin: 4px 0 0 0; }

    /* DASHBOARD CARDS */
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .stat-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .sc-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .sc-icon.bg-blue { background: #eff6ff; color: #2563eb; } .sc-icon.bg-green { background: #f0fdf4; color: #16a34a; } .sc-icon.bg-yellow { background: #fffbeb; color: #d97706; }
    .sc-label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin: 0 0 4px; }
    .sc-value { font-size: 1.8rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1;}

    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); margin-bottom: 32px; overflow: hidden; }
    .admin-card-header { padding: 24px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;}
    
    /* NEW STUDIO LAYOUT (SPLIT PANE) */
    .studio-layout { display: flex; align-items: stretch; min-height: 70vh; }
    .studio-sidebar { width: 300px; background: #f8fafc; border-right: 1px solid #e2e8f0; padding: 24px; display: flex; flex-direction: column; flex-shrink: 0;}
    .studio-main { flex: 1; padding: 32px; display: flex; flex-direction: column; background: white;}
    
    /* TOOLBAR RICH TEXT & AI */
    .rt-toolbar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 2px solid #f1f5f9;}
    .rt-group { display: flex; gap: 4px; background: #f8fafc; padding: 4px; border-radius: 8px; border: 1px solid #e2e8f0;}
    .rt-group button { background: transparent; border: none; padding: 6px 10px; border-radius: 6px; cursor: pointer; color: #475569; display: flex; align-items: center; transition: 0.2s;}
    .rt-group button:hover { background: #e2e8f0; color: #0f172a;}
    .ai-group { margin-left: auto; background: #eff6ff; border-color: #bfdbfe;}
    .btn-ai { font-size: 0.8rem; font-weight: 700; color: #2563eb !important; gap: 6px;}
    .btn-ai.outline { background: white !important; border: 1px solid #bfdbfe !important; }
    .btn-ai:hover { background: #dbeafe !important;}

    /* TEXT AREA */
    .studio-title-input { width: 100%; border: none; font-size: 2.2rem; font-weight: 800; color: #0f172a; outline: none; margin-bottom: 16px; font-family: 'Inter', sans-serif;}
    .studio-title-input::placeholder { color: #cbd5e1; }
    .studio-editor-wrapper { flex: 1; display: flex; flex-direction: column; position: relative;}
    .studio-textarea { flex: 1; width: 100%; border: none; outline: none; font-size: 1.15rem; line-height: 1.8; color: #334155; font-family: 'Merriweather', Georgia, serif; resize: none; min-height: 400px;}
    .studio-textarea::placeholder { color: #94a3b8; font-style: italic; font-family: 'Inter', sans-serif;}
    .studio-word-counter { position: absolute; bottom: -20px; right: 0; font-size: 0.8rem; font-weight: 600; color: #94a3b8; display: flex; align-items: center; gap: 6px; background: white; padding: 4px 0;}

    /* SIDEBAR ELEMENTS */
    .sb-section { margin-bottom: 24px; }
    .sb-section h4 { font-size: 0.85rem; font-weight: 800; color: #1e293b; text-transform: uppercase; margin: 0 0 12px; display: flex; align-items: center; gap: 8px;}
    .sb-label { display: block; font-size: 0.8rem; font-weight: 600; color: #64748b; margin-bottom: 6px;}
    .sb-input { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; outline: none; background: white; transition: 0.2s;}
    .sb-input:focus { border-color: #2563eb; }
    .sb-input-icon { display: flex; align-items: center; background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding-left: 12px; transition: 0.2s; }
    .sb-input-icon:focus-within { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
    .sb-input-icon svg { color: #94a3b8; }
    .sb-input.no-border { border: none; background: transparent; padding-left: 8px;}
    .sb-input.no-border:focus { box-shadow: none; }
    .sb-actions { margin-top: auto; padding-top: 24px; border-top: 1px solid #e2e8f0; }

    /* WHATSAPP PREVIEW CARD */
    .wa-preview-card { background: #e5ddd5; padding: 12px; border-radius: 12px; font-family: sans-serif;}
    .wa-img { height: 120px; background: white; border-radius: 8px 8px 0 0; overflow: hidden;}
    .wa-img img { width: 100%; height: 100%; object-fit: cover; }
    .wa-placeholder { height: 100%; display: flex; align-items: center; justify-content: center; background: #cbd5e1; color: white; font-weight: 800; font-size: 1.5rem;}
    .wa-body { background: #f0f2f5; padding: 10px; border-radius: 0 0 8px 8px; border-left: 4px solid #3b82f6;}
    .wa-body strong { display: block; font-size: 0.9rem; color: #111b21; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 2px;}
    .wa-body p { margin: 0 0 4px; font-size: 0.8rem; color: #667781; line-height: 1.3;}
    .wa-body span { font-size: 0.7rem; color: #667781; text-transform: uppercase;}

    /* BUTTONS */
    .btn-primary { background-color: #2563eb; color: white; border: none; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-primary:hover { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(37,99,235,0.2);}
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;}
    .btn-secondary:hover { background-color: #f8fafc; color: #0f172a; border-color: #94a3b8;}
    .btn-danger { background-color: #ef4444; color: white; border: none; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-danger:hover { background-color: #dc2626; }
    .btn-full { width: 100%; }
    .btn-icon { background: transparent; border: none; color: #94a3b8; padding: 8px; cursor: pointer; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-icon:hover { background: #fee2e2; color: #ef4444; }

    /* IMAGE UPLOADER MINIFIED FOR SIDEBAR */
    .image-uploader-container { width: 100%; }
    .image-uploader-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .image-preview { position: relative; width: 100%; aspect-ratio: 4/3; cursor: grab; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;}
    .image-preview img { width: 100%; height: 100%; object-fit: cover; }
    .badge-cover { position: absolute; bottom: 4px; left: 4px; background: #2563eb; color: white; font-size: 0.6rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px;}
    .drag-handle-img { position: absolute; top: 4px; left: 4px; color: white; background-color: rgba(0,0,0,0.5); border-radius: 4px; padding: 2px; pointer-events: none; }
    .delete-img-button { position: absolute; top: 4px; right: 4px; background: #ef4444; color: white; border: none; border-radius: 50%; cursor: pointer; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; opacity: 0.8;}
    .delete-img-button:hover { opacity: 1; transform: scale(1.1);}
    .upload-box { width: 100%; aspect-ratio: 4/3; border: 2px dashed #cbd5e1; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; color: #94a3b8; background: white; transition: 0.2s;}
    .upload-box:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff;}
    .upload-box span { font-size: 0.7rem; font-weight: 600; margin-top: 4px; }
    .upload-box input[type="file"] { display: none; }
    .field-hint { font-size: 0.7rem; color: #94a3b8; display: block; margin-top: 8px; line-height: 1.4;}

    /* MODERN LIST TABLE */
    .list-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; gap: 16px;}
    .tab-filters { display: flex; gap: 8px; background: #f1f5f9; padding: 4px; border-radius: 10px;}
    .tab-btn { background: transparent; border: none; padding: 8px 16px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; color: #64748b; cursor: pointer; transition: 0.2s;}
    .tab-btn:hover { color: #0f172a; }
    .tab-btn.active { background: white; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .search-sort-group { display: flex; gap: 12px; }
    .input-search { border: 1px solid #cbd5e1; padding: 8px 12px 8px 36px; border-radius: 8px; font-size: 0.9rem; outline: none; width: 220px; transition: 0.2s;}
    .input-search:focus { border-color: #2563eb; width: 250px;}
    .input-sort { border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 8px; font-size: 0.9rem; outline: none; font-weight: 600; color: #475569;}
    
    .news-table-wrapper { overflow-x: auto; }
    .news-table { width: 100%; border-collapse: collapse; text-align: left; }
    .news-table th { padding: 16px 24px; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;}
    .news-table td { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .news-table tr:hover { background-color: #f8fafc; }
    .news-table tr.row-draft { opacity: 0.7; }
    .news-table tr.row-pinned { background-color: #fffbeb; }
    
    .td-title-wrapper { display: flex; align-items: center; gap: 16px; }
    .td-thumb { width: 48px; height: 48px; border-radius: 8px; object-fit: cover; flex-shrink: 0; border: 1px solid #e2e8f0;}
    .td-thumb.placeholder { background: #f1f5f9; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
    .td-info { display: flex; flex-direction: column; gap: 4px; }
    .td-info strong { font-size: 1rem; color: #0f172a; line-height: 1.3;}
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .td-date { font-size: 0.8rem; color: #94a3b8; font-weight: 500;}
    
    .badge-cat { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid #e2e8f0;}
    .badge-status { font-size: 0.7rem; padding: 4px 8px; border-radius: 4px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 4px;}
    .badge-status.pub { background: #dcfce7; color: #166534; }
    .badge-status.draf { background: #f1f5f9; color: #475569; }
    .badge-status.pin { background: #fef3c7; color: #d97706; }
    
    .td-stats { display: flex; align-items: center; gap: 6px; color: #475569; font-size: 0.9rem; }
    .td-actions { display: flex; gap: 8px; }
    .btn-act { padding: 8px; border-radius: 8px; border: none; background: white; border: 1px solid #e2e8f0; color: #64748b; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center;}
    .btn-act:hover { background: #f1f5f9; border-color: #cbd5e1;}

    /* MODALS & NOTIFICATIONS */
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; font-weight: 600; animation: slideDown 0.3s ease-out;}
    
    .preview-modal { background: white; width: 100%; max-width: 800px; height: 90vh; border-radius: 20px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px rgba(0,0,0,0.3);}
    .preview-header { padding: 16px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;}
    .preview-body { padding: 40px; overflow-y: auto; flex: 1; }

    .admin-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s; }
    .admin-modal-content { background-color: white; padding: 32px; border-radius: 20px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);}
    .modal-icon-warning { width: 64px; height: 64px; background: #fee2e2; color: #ef4444; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
    .admin-modal-title { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 12px; line-height: 1.4;}
    .admin-modal-actions { display: flex; gap: 12px; justify-content: center; }

    .empty-state { text-align: center; padding: 80px 20px; }
    .empty-state svg { color: #cbd5e1; margin-bottom: 16px; }
    .empty-state-text { font-size: 1.25rem; font-weight: 800; color: #1e293b; margin: 0 0 8px; }
    .empty-state-subtext { margin: 0; color: #64748b; }

    /* --- CSS BARU UNTUK PENGATUR POSISI SAMPUL --- */
    .image-preview.cover-adjust-wrapper { overflow: hidden; }
    .cover-image-bg { width: 100%; height: 100%; background-size: cover; background-repeat: no-repeat; transition: background-position 0.1s ease; }
    .normal-img-preview { width: 100%; height: 100%; object-fit: cover; }

    .cover-position-control {
        position: absolute; bottom: 0; left: 0; right: 0;
        background: rgba(0,0,0,0.6); backdrop-filter: blur(2px);
        padding: 4px 8px; display: flex; align-items: center; gap: 6px;
        opacity: 0; transition: 0.2s; z-index: 3;
    }
    .image-preview:hover .cover-position-control { opacity: 1; }

    /* Styling Slider Range Chrome/Safari/Edge */
    .cover-slider { -webkit-appearance: none; width: 100%; height: 4px; background: rgba(255,255,255,0.3); border-radius: 2px; outline: none; }
    .cover-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 12px; height: 12px; background: white; border-radius: 50%; cursor: ew-resize; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
    /* Firefox */
    .cover-slider::-moz-range-thumb { width: 12px; height: 12px; background: white; border-radius: 50%; cursor: ew-resize; border: none; }
    /* --- END CSS BARU --- */

    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }

    @media (max-width: 1024px) {
        .studio-layout { flex-direction: column-reverse; }
        .studio-sidebar { width: 100%; border-right: none; border-bottom: 1px solid #e2e8f0; }
        .studio-textarea { min-height: 300px; }
    }
    @media (max-width: 768px) {
        .admin-page { padding: 16px; }
        .list-toolbar { flex-direction: column; align-items: stretch; }
        .tab-filters { overflow-x: auto; white-space: nowrap; padding-bottom: 8px;}
        .search-sort-group { flex-direction: column; }
        .input-search { width: 100%; }
        .news-table th:nth-child(2), .news-table td:nth-child(2),
        .news-table th:nth-child(4), .news-table td:nth-child(4) { display: none; } 
    }
`;

export default KelolaBerita;