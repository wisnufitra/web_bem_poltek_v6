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
import { isDataImage, countDataImages, dataImageBytes, dataUrlToBlob } from "../utils/beritaImages";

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
import { reportSnapshotError } from '../utils/snapshotError';
import { notify, confirmAsync } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './KelolaBerita.styles';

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
                                <button aria-label="Hapus" type="button" onClick={() => onImageDelete(index)} className="delete-img-button" style={{zIndex:2}} disabled={disabled}><X size={12} /></button>
                                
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
                            <img loading="lazy" decoding="async" src={img} alt={`Preview ${index}`} className="normal-img-preview"/>
                            <button aria-label="Hapus" type="button" onClick={() => onImageDelete(index)} className="delete-img-button" disabled={disabled}><X size={12} /></button>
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
    const [migrasi, setMigrasi] = useState(null); // { jalan, selesai, total, gagal } saat memindahkan gambar lama ke Drive

    // FETCH DATA
    useEffect(() => {
        if (!isAuthorized) { setLoading(false); return; }
        const q = query(collection(db, "berita"), orderBy("dibuatPada", "desc"));
        const unsubFirestore = onSnapshot(q, (snapshot) => {
            setBeritaList(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/KelolaBerita'); setLoading(false); });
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

    const checkLocalDraft = async () => {
        pendingNewImages.forEach(pImg => URL.revokeObjectURL(pImg.previewUrl));
        setPendingNewImages([]);
        const savedDraft = localStorage.getItem('draf_berita_lokal');
        if (savedDraft) {
            if (await confirmAsync("Sistem menemukan draf berita yang belum tersimpan. Ingin memulihkannya?")) {
                setFormState(JSON.parse(savedDraft));
            } else {
                localStorage.removeItem('draf_berita_lokal');
            }
        }
        setIsFormVisible(true);
    };

    // Gambar lama yang masih tersimpan di dalam dokumen Firestore (base64): membuat daftar berita berat (±1 MB per berita).
    const legacy = useMemo(() => {
        const docs = beritaList.filter(b => countDataImages(b.gambarList) > 0);
        return { docs, bytes: docs.reduce((n, b) => n + dataImageBytes(b.gambarList), 0) };
    }, [beritaList]);

    // Ubah gambar base64 menjadi file di Drive; URL/blob lain dibiarkan. Mengembalikan daftar baru (urutan tetap).
    const pindahkanGambarLama = async (list, folderHierarchy) => {
        const out = [];
        for (const img of list) {
            if (!isDataImage(img)) { out.push(img); continue; }
            const blob = dataUrlToBlob(img);
            const mentah = new File([blob], 'berita.jpg', { type: blob.type || 'image/jpeg' });
            const kecil = await resizeImageToFile(mentah, 1024, 0.8);
            out.push(await uploadToGoogleDrive(kecil, folderHierarchy, true));
        }
        return out;
    };

    const jalankanMigrasi = async () => {
        if (!legacy.docs.length || (migrasi && migrasi.jalan)) return;
        if (!(await confirmAsync(`Pindahkan gambar lama dari ${legacy.docs.length} berita (±${(legacy.bytes / 1048576).toFixed(1)} MB) ke Google Drive? Proses ini membuat daftar berita jauh lebih ringan dan tidak mengubah isi berita.`))) return;
        const total = legacy.docs.length;
        let selesai = 0, gagal = 0;
        setMigrasi({ jalan: true, selesai, total, gagal });
        for (const b of legacy.docs) {
            try {
                const baru = await pindahkanGambarLama(b.gambarList, ["Berita", b.id]);
                if (baru.some(isDataImage)) throw new Error('masih ada gambar lokal');
                await updateDoc(doc(db, "berita", b.id), { gambarList: baru }); // hanya gambarList; tanggal/penulis tidak disentuh
                selesai++;
            } catch (err) {
                gagal++;
                console.warn('Migrasi gambar berita gagal:', b.id, err);
            }
            setMigrasi({ jalan: true, selesai, total, gagal });
        }
        setMigrasi({ jalan: false, selesai, total, gagal });
        try { await logActivity(`Memindahkan gambar lama ke Drive: ${selesai}/${total} berita`); } catch (e) { /* log opsional */ }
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
                notify(`File "${file.name}" terlalu besar (maks 10MB).`);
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
            notify('Gagal memproses gambar: ' + (error?.message || error));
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
        if (!activeState.deskripsi) return notify("Silakan tulis isi berita terlebih dahulu untuk menggunakan AI.");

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
            notify(`Gagal terhubung ke AI: ${error.message}`); 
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
        if (!activeState.judul) return notify("Judul berita tidak boleh kosong!");
        if (!activeState.deskripsi) return notify("Isi berita tidak boleh kosong!");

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

            // Berita lama yang diedit: gambar base64 yang tersisa ikut dipindahkan ke Drive agar dokumen tidak membengkak.
            if (finalGambarList.some(isDataImage)) {
                finalGambarList = await pindahkanGambarLama(finalGambarList, showEditModal ? ["Berita", activeState.id] : ["Berita", activeState.judul || "Berita_Tanpa_Judul"]);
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
            notify("Terjadi kesalahan sistem saat menyimpan: " + (error?.message || error));
        } finally {
            setIsUploadingImages(false);
        }
    };

    // AKSI TABEL
    const togglePublish = async (item) => {
        const currentStatus = item.isPublished !== false;
        try {
            await updateDoc(doc(db, "berita", item.id), { isPublished: !currentStatus });
            // PERBAIKAN (audit menyeluruh 2026-07-30): catat perubahan status publikasi ke audit log,
            // sama seperti aksi analog di AdminPengumuman.jsx (handleTogglePublished).
            await logActivity(`Mengubah status publikasi berita "${item.judul}" menjadi ${currentStatus ? 'Draf' : 'Tayang'}`);
            setSuccessMessage(currentStatus ? 'Berita disembunyikan (Draf)' : 'Berita ditayangkan');
        } catch (error) {
            console.error(error);
            notify('Gagal mengubah status berita. Silakan coba lagi.', 'error');
        }
    };
    const togglePin = async (item) => {
        try {
            await updateDoc(doc(db, "berita", item.id), { isPinned: !item.isPinned });
            // PERBAIKAN (audit menyeluruh 2026-07-30): catat aksi sematkan/lepas sematan ke audit log.
            await logActivity(`Menyematkan/melepas sematan berita "${item.judul}" (${item.isPinned ? 'melepas sematan' : 'menyematkan'})`);
            setSuccessMessage(item.isPinned ? 'Sematkan dilepas' : 'Berita disematkan di Headline');
        } catch (error) {
            console.error(error);
            notify('Gagal mengubah sematan berita. Silakan coba lagi.', 'error');
        }
    };
    const handleHapus = (id, judul) => {
        setConfirmProps({
            show: true, message: `Yakin ingin menghapus berita "${judul}"?`,
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, "berita", id));
                    setSuccessMessage('Berita dihapus!');
                } catch (error) {
                    console.error(error);
                    notify('Gagal menghapus berita. Silakan coba lagi.', 'error');
                } finally {
                    setConfirmProps({ show: false });
                }
            }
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
                                {state.gambarList && state.gambarList[0] ? <img loading="lazy" decoding="async" src={state.gambarList[0]} alt="wa-thumb"/> : <div className="wa-placeholder">BEM</div>}
                            </div>
                            <div className="wa-body">
                                <strong>{state.judul || 'Judul Berita Akan Tampil Di Sini'}</strong>
                                <p>{state.deskripsi ? state.deskripsi.substring(0, 60) + '...' : 'Ringkasan artikel...'}</p>
                                <span>bem-poltek.web.app</span>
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
                        <div className="sb-input-icon"><Tag size={14}/><input maxLength={300} type="text" placeholder="e.g. Nasional, BEM" value={state.tags || ""} onChange={(e) => setState(p => ({...p, tags: e.target.value}))} className="sb-input no-border" /></div>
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
                    <input maxLength={300} type="text" placeholder="Tulis Judul Berita yang Menarik..." value={state.judul} onChange={(e) => setState(p => ({...p, judul: e.target.value}))} className="studio-title-input" autoFocus/>
                    
                    {/* TOOLBAR RICH TEXT */}
                    <div className="rt-toolbar">
                        <div className="rt-group">
                            <button aria-label="Tebal" type="button" onClick={() => insertFormatting("<b>", "</b>")} title="Tebal"><Bold size={16}/></button>
                            <button aria-label="Miring" type="button" onClick={() => insertFormatting("<i>", "</i>")} title="Miring"><Italic size={16}/></button>
                        </div>
                        <div className="rt-group">
                            <button aria-label="Bullet List" type="button" onClick={() => insertFormatting("\n• ")} title="Bullet List"><ListIcon size={16}/></button>
                            <button aria-label="Kutipan (Quote)" type="button" onClick={() => insertFormatting('\n"', '"\n')} title="Kutipan (Quote)"><Quote size={16}/></button>
                            <button aria-label="Sisipkan Link" type="button" onClick={() => insertFormatting('<a href="URL_DISINI">', '</a>')} title="Sisipkan Link"><Link2 size={16}/></button>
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
                        <div className="preview-header"><h3>Pratinjau Artikel</h3><button aria-label="Tutup" onClick={() => setShowPreviewModal(false)} className="btn-icon"><X size={20}/></button></div>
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

            {legacy.docs.length > 0 && (
                <div className="admin-card mb-4" role="status" style={{border: '1px solid #fcd34d', background: '#fffbeb'}}>
                    <p style={{margin: '0 0 8px', fontWeight: 700}}>Gambar lama membuat halaman Berita berat</p>
                    <p style={{margin: '0 0 12px', color: '#475569', lineHeight: 1.5}}>
                        {legacy.docs.length} berita masih menyimpan gambarnya langsung di database (±{(legacy.bytes / 1048576).toFixed(1)} MB). Setiap pengunjung halaman Berita ikut mengunduhnya. Pindahkan ke Google Drive satu kali saja; isi, tanggal, dan penulis berita tidak berubah.
                    </p>
                    <button type="button" className="btn-primary" onClick={jalankanMigrasi} disabled={!!(migrasi && migrasi.jalan)}>
                        {migrasi && migrasi.jalan ? `Memindahkan… ${migrasi.selesai}/${migrasi.total}` : 'Pindahkan gambar lama ke Drive'}
                    </button>
                    {migrasi && !migrasi.jalan && (
                        <p style={{margin: '10px 0 0', color: migrasi.gagal ? '#b45309' : '#15803d'}}>
                            Selesai: {migrasi.selesai} dari {migrasi.total} berita berhasil{migrasi.gagal ? `, ${migrasi.gagal} gagal (coba jalankan lagi)` : ''}.
                        </p>
                    )}
                </div>
            )}

            {/* STUDIO PENULISAN */}
            {!isFormVisible && !showEditModal && (
                <button onClick={checkLocalDraft} className="btn-primary btn-full mb-4" style={{padding: '16px', fontSize: '1rem'}}><Edit3 size={18}/> Tulis Berita Baru</button>
            )}

            {isFormVisible && (
                <div className="admin-card fade-in">
                    <div className="admin-card-header"><h2 style={{margin:0, display:'flex', alignItems:'center', gap:8}}><Edit3 size={24}/> Tulis Publikasi Baru</h2><button aria-label="Tutup" onClick={closeAddForm} className="btn-icon" disabled={isUploadingImages}><X size={20}/></button></div>
                    {renderEditorForm(formState, setFormState)}
                </div>
            )}

            {showEditModal && editState && (
                <div className="admin-card fade-in">
                    <div className="admin-card-header"><h2 style={{margin:0, display:'flex', alignItems:'center', gap:8}}><Pencil size={24}/> Mengedit Berita</h2><button aria-label="Tutup" onClick={closeEditModal} className="btn-icon" disabled={isUploadingImages}><X size={20}/></button></div>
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
                        <div className="input-with-icon"><Search size={16} /><input maxLength={300} type="text" placeholder="Cari judul..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="input-search" /></div>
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
                                                    {item.gambarList && item.gambarList[0] ? <img loading="lazy" decoding="async" src={item.gambarList[0]} alt="thumb" className="td-thumb" /> : <div className="td-thumb placeholder"><Newspaper size={16}/></div>}
                                                    <div className="td-info"><strong className="line-clamp-2" title={item.judul}>{item.judul}</strong><span className="td-date">{item.dibuatPada?.toDate().toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}</span></div>
                                                </div>
                                            </td>
                                            <td><span className="badge-cat">{item.kategori}</span></td>
                                            <td><div style={{display:'flex', flexDirection:'column', gap:4, alignItems:'flex-start'}}>{isPub ? <span className="badge-status pub">Tayang</span> : <span className="badge-status draf">Draf</span>}{item.isPinned && <span className="badge-status pin"><Pin size={10}/> Headline</span>}</div></td>
                                            <td><div className="td-stats"><BarChart2 size={16} color="#2563eb" /> <strong>{item.views || 0}</strong></div></td>
                                            <td>
                                                <div className="td-actions">
                                                    <button aria-label={isPub ? "Jadikan Draf" : "Tayangkan"} onClick={() => togglePublish(item)} className="btn-act icon-only" title={isPub ? "Jadikan Draf" : "Tayangkan"}>{isPub ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
                                                    <button aria-label={item.isPinned ? "Lepas Headline" : "Jadikan Headline"} onClick={() => togglePin(item)} className="btn-act icon-only" title={item.isPinned ? "Lepas Headline" : "Jadikan Headline"}>{item.isPinned ? <PinOff size={16}/> : <Pin size={16}/>}</button>
                                                    <button aria-label="Edit" onClick={() => openEditModal(item)} className="btn-act icon-only text-blue" title="Edit"><Pencil size={16} /></button>
                                                    <button aria-label="Hapus" onClick={() => handleHapus(item.id, item.judul)} className="btn-act icon-only text-red" title="Hapus"><Trash2 size={16} /></button>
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
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET ---

export default KelolaBerita;