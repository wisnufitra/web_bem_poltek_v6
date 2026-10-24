// src/pages/admin/AdminPeminjamanSC.js

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getWIBDateString } from '../../utils/wibTime';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { db } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDocs, arrayUnion, arrayRemove, query, orderBy } from 'firebase/firestore';
import {
  Trash2,
  PlusCircle,
  AlertCircle,
  Search,
  SlidersHorizontal,
  GripVertical,
  Save,
  X,
  Edit,
  Camera,
  Calendar,
  Phone,
  FileText,
  Projector,
  Link,
  LayoutDashboard,
  Settings,
  List,
  ShieldAlert,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Activity,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { generateTicketCode, generatePublicId, publicIdOf, MIN_TICKET_LENGTH } from '../../utils/scTicket';
import './AdminPeminjamanSC.css';

const formatTimestamp = (timestamp) => {
    if (!timestamp) return '-'; 
    const date = timestamp.toDate();
    return date.toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    }).replace(/\./g, ':'); 
};

// --- Komponen Modal untuk Pratinjau Foto ---
const PhotoViewerModal = ({ isOpen, onClose, photoData, title }) => {
    if (!isOpen) return null;
    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content photo-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body photo-body">
                    {photoData ? <img src={photoData} alt={title} /> : <p>Foto tidak tersedia.</p>}
                </div>
            </div>
        </div>
    );
};

// --- Komponen Modal Editor Field ---
const FieldEditorModal = ({ isOpen, onClose, onSave, fieldData, setFieldData, isEditing }) => {
    if (!isOpen) return null;
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name === 'id') setFieldData(prev => ({ ...prev, id: value.replace(/\s/g, '') }));
        else setFieldData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };
    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{isEditing ? 'Ubah Isian Formulir' : 'Tambah Isian Formulir Baru'}</h2>
                    <button onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label>ID Field (unik, tanpa spasi)</label>
                        <input type="text" name="id" value={fieldData.id || ''} onChange={handleChange} disabled={isEditing} className="admin-input" />
                        {isEditing && <small className="input-hint">ID tidak dapat diubah setelah dibuat.</small>}
                    </div>
                    <div className="form-group">
                        <label>Label Tampilan</label>
                        <input type="text" name="label" value={fieldData.label || ''} onChange={handleChange} className="admin-input" />
                    </div>
                    <div className="form-group">
                        <label>Tipe Input</label>
                        <select name="type" value={fieldData.type || 'text'} onChange={handleChange} className="admin-input">
                            <option value="text">Teks Singkat</option>
                            <option value="textarea">Teks Panjang</option>
                            <option value="date">Tanggal</option>
                            <option value="time">Waktu</option>
                            <option value="select">Pilihan (Dropdown)</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Placeholder (opsional)</label>
                        <input type="text" name="placeholder" value={fieldData.placeholder || ''} onChange={handleChange} className="admin-input" />
                    </div>
                    <div className="form-group-checkbox">
                        <input type="checkbox" name="required" id="required-check" checked={fieldData.required || false} onChange={handleChange} />
                        <label htmlFor="required-check">Wajib diisi?</label>
                    </div>
                </div>
                <div className="modal-footer">
                    <button onClick={onClose} className="btn-admin-secondary">Batal</button>
                    <button onClick={onSave} className="btn-admin-primary"><Save size={16}/> Simpan</button>
                </div>
            </div>
        </div>
    );
};

// --- Komponen Modal untuk Mengedit Peminjaman ---
const BookingEditorModal = ({ isOpen, onClose, bookingData, onSave, locations, formFields }) => {
    const [localData, setLocalData] = useState(null);

    useEffect(() => { setLocalData(bookingData); }, [bookingData]);

    const handleChange = useCallback((e) => setLocalData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);

    const renderFormField = useCallback((field) => {
        const commonProps = { id: field.id, name: field.id, value: localData[field.id] || '', onChange: handleChange, required: field.required, placeholder: field.placeholder || '', className: 'admin-input' };
        switch (field.type) {
            case 'text': return <input type="text" {...commonProps} />;
            case 'textarea': return <textarea rows="3" {...commonProps}></textarea>;
            case 'date': return <input type="date" {...commonProps} />;
            case 'time': return <input type="time" {...commonProps} />;
            case 'select': return (
                <select {...commonProps}>
                    <option value="" disabled>-- Pilih Lokasi --</option>
                    {locations.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
            );
            default: return null;
        }
    }, [localData, locations, handleChange]);

    if (!isOpen || !localData) return null;

    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Ubah Detail #{localData.ticketCode}</h2>
                    <button onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body">
                    {formFields.map(field => (
                        <div key={field.id} className="form-group">
                            <label htmlFor={field.id}>{field.label}</label>
                            {renderFormField(field)}
                        </div>
                    ))}
                </div>
                <div className="modal-footer">
                    <button onClick={onClose} className="btn-admin-secondary">Batal</button>
                    <button onClick={() => onSave(localData)} className="btn-admin-primary"><Save size={16}/> Simpan</button>
                </div>
            </div>
        </div>
    );
};


const AdminPeminjamanSC = () => {
    const { activeRole, profil } = useAdmin(); 
    const navigate = useNavigate();
    
    // State Definitions
    const [bookings, setBookings] = useState([]);
    const [locations, setLocations] = useState([]);
    const [formFields, setFormFields] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('bookings');
    const [filters, setFilters] = useState({ searchTerm: '', location: 'Semua', startDate: '', endDate: '' });
    const [sortBy, setSortBy] = useState('createdAt_desc');
    const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
    const [editingField, setEditingField] = useState(null);
    const [fieldData, setFieldData] = useState({});
    const [isOrderChanged, setIsOrderChanged] = useState(false);
    const [photoModal, setPhotoModal] = useState({ isOpen: false, data: null, title: '' });
    const [stats, setStats] = useState({ today: 0, active: 0, overdue: 0 });
    const [overdueBookings, setOverdueBookings] = useState([]);
    const [isMigrating, setIsMigrating] = useState(false);
    const [newLocation, setNewLocation] = useState('');
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [currentBooking, setCurrentBooking] = useState(null);
    const [confirmation, setConfirmation] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });
    const [notification, setNotification] = useState({ show: false, message: '', type: 'success', closing: false });
    const notificationTimerRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const [configData, setConfigData] = useState({
        narahubungNama: '', narahubungNomor: '', narahubungTemplate: '', infoJudul: '', infoKonten: '',
        prosedurJudul: '', prosedurKonten: '', pertanyaanSetuju: '', pertanyaanTanggungJawab: '',
        pertanyaanProyektor: '', infoProyektor: '',
        linkEksternalBadminton: '',
        pesanEksternalBadminton: '',
        linkKalenderKawasan: ''
    });

    // Pengecekan Hak Akses: Master ATAU Kemenpora.
    // PERBAIKAN (poin audit #2 - role-gate tidak sinkron): rule lama di sini memakai
    // `activeRole?.role` (field yang TIDAK PERNAH ada di struktur assignments -- assignments
    // hanya punya entity_id/division/position/entity_name, bukan `role`, jadi kondisi ini selalu
    // false / dead code) dan `activeRole?.division`/`entity_name` (teks bebas dari struktur
    // organisasi baru). Sementara firestore.rules (fungsi isMasterOrKemenpora()) memvalidasi
    // WRITE lewat field TOP-LEVEL `kementerian` (dengan "e") di dokumen users/{uid} -- field
    // legacy yang berbeda sumber dari `activeRole`. Akibatnya: admin Kemenpora yang assignment-nya
    // sudah benar (division mengandung "pemuda dan olahraga") tetap LOLOS ke halaman ini
    // (hasAccess true), tapi SETIAP aksi simpan/hapus/reschedule/batal GAGAL DIAM-DIAM dengan
    // permission-denied dari Firestore karena field `kementerian` miliknya belum tentu terisi
    // sama. Diperbaiki supaya hasAccess persis mencerminkan kondisi yang benar-benar dicek rules,
    // supaya "boleh lihat halaman" selalu berarti "boleh menyimpan juga".
    const hasAccess = profil?.role_global === 'master' ||
                      profil?.role === 'master' ||
                      profil?.kementerian === 'Kementerian Pemuda dan Olahraga (PORA)';

    const handleCloseNotification = useCallback(() => {
        if (notificationTimerRef.current) { clearTimeout(notificationTimerRef.current); notificationTimerRef.current = null; }
        setNotification(prev => ({ ...prev, closing: true }));
        setTimeout(() => setNotification({ show: false, message: '', type: 'success', closing: false }), 500);
    }, []);

    const showNotification = (message, type = 'success') => {
        if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
        setNotification({ show: true, message, type, closing: false }); 
        notificationTimerRef.current = setTimeout(handleCloseNotification, 3000);
    };

    useEffect(() => {
        if (!activeRole) return; 

        if (!hasAccess) {
            setLoading(false);
            return;
        }

        const unsubscribers = [];
        
        const bookingsQuery = query(collection(db, "peminjamanSC"), orderBy("createdAt", "desc"));
        unsubscribers.push(onSnapshot(bookingsQuery, snapshot => {
            const allBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setBookings(allBookings);
            
            const now = new Date();
            const todayStr = getWIBDateString(); // WIB, bukan UTC (dulu salah hari pada 00:00-06:59 WIB)
            let todayCount = 0, activeCount = 0; 
            const overdue = [];
            
            allBookings.forEach(booking => {
                if (booking.tanggal === todayStr) todayCount++;
                if (booking.status === 'aktif') activeCount++;
                const eventEndTime = new Date(`${booking.tanggal}T${booking.waktuSelesai}`);
                if (booking.status === 'aktif' && booking.waktuMulaiAktual && !booking.waktuSelesaiAktual && now > eventEndTime) {
                    overdue.push(booking);
                }
            });
            
            setStats({ today: todayCount, active: activeCount, overdue: overdue.length });
            setOverdueBookings(overdue);
            setLoading(false);
        }));
        
        const locationRef = doc(db, "pengaturan", "lokasiPeminjaman");
        unsubscribers.push(onSnapshot(locationRef, (doc) => { 
            if (doc.exists()) setLocations(doc.data().options?.sort() || []); 
        }));
        
        const formConfigRef = doc(db, "pengaturan", "formPeminjamanConfig");
        unsubscribers.push(onSnapshot(formConfigRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                setFormFields((data.fields || []).sort((a, b) => a.order - b.order));
                setConfigData({
                    narahubungNama: data.narahubungNama || '', narahubungNomor: data.narahubungNomor || '', narahubungTemplate: data.narahubungTemplate || '',
                    infoJudul: data.infoJudul || '', infoKonten: data.infoKonten || '', prosedurJudul: data.prosedurJudul || '', prosedurKonten: data.prosedurKonten || '',
                    pertanyaanSetuju: data.pertanyaanSetuju || '', pertanyaanTanggungJawab: data.pertanyaanTanggungJawab || '',
                    pertanyaanProyektor: data.pertanyaanProyektor || '', infoProyektor: data.infoProyektor || '',
                    linkEksternalBadminton: data.linkEksternalBadminton || '',
                    pesanEksternalBadminton: data.pesanEksternalBadminton || '',
                    linkKalenderKawasan: data.linkKalenderKawasan || ''
                });
            }
        }));
        
        return () => unsubscribers.forEach(unsub => unsub());
    }, [activeRole, profil, hasAccess]);

    const processedBookings = useMemo(() => {
        let filtered = bookings.filter(booking => 
            (filters.searchTerm === '' || booking.nama.toLowerCase().includes(filters.searchTerm.toLowerCase()) || booking.organisasi.toLowerCase().includes(filters.searchTerm.toLowerCase())) &&
            (filters.location === 'Semua' || booking.lokasi === filters.location) &&
            (!filters.startDate || booking.tanggal >= filters.startDate) &&
            (!filters.endDate || booking.tanggal <= filters.endDate)
        );
        switch (sortBy) {
            case 'tanggal_desc': filtered.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal)); break;
            case 'tanggal_asc': filtered.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal)); break;
            default: filtered.sort((a, b) => (b.createdAt?.toDate() || 0) - (a.createdAt?.toDate() || 0)); break;
        }
        return filtered;
    }, [bookings, filters, sortBy]);

    useEffect(() => {
        setCurrentPage(1);
    }, [filters, sortBy]);

    // --- LOGIKA PAGINASI ---
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = processedBookings.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(processedBookings.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    // --- FITUR EKSPOR CSV ---
    const handleExportCSV = () => {
        const headers = ["Tanggal Acara", "Lokasi", "Penanggung Jawab", "Organisasi", "Waktu Mulai", "Waktu Selesai", "Status"];
        const rows = processedBookings.map(b => 
            `"${b.tanggal}","${b.lokasi}","${b.nama}","${b.organisasi}","${b.waktuMulai}","${b.waktuSelesai}","${b.status}"`
        );
        const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Data_Peminjaman_SC_${new Date().toLocaleDateString('id-ID')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const calculateDuration = (start, end) => {
        if (!start || !end) return '-';
        const duration = (end.toDate() - start.toDate()) / 1000;
        const hours = Math.floor(duration / 3600);
        const minutes = Math.floor((duration % 3600) / 60);
        return `${hours}j ${minutes}m`;
    };

    const handleConfirmAction = () => { if (confirmation.onConfirm) confirmation.onConfirm(); setConfirmation({ isOpen: false }); };
    
    const handleAddLocation = async () => {
        if (!newLocation.trim()) return;
        const locationRef = doc(db, "pengaturan", "lokasiPeminjaman");
        try {
            await updateDoc(locationRef, { options: arrayUnion(newLocation.trim()) });
            setNewLocation('');
        } catch (error) {
            console.error(error);
            showNotification(`Gagal menambah lokasi: ${error.message}`, 'error');
        }
    };

    const handleRemoveLocation = (locationToRemove) => {
        setConfirmation({
            isOpen: true, title: 'Konfirmasi Hapus Lokasi', message: `Anda yakin ingin menghapus lokasi "${locationToRemove}"?`,
            confirmText: 'Ya, Hapus', confirmType: 'danger',
            onConfirm: async () => {
                const locationRef = doc(db, "pengaturan", "lokasiPeminjaman");
                try {
                    await updateDoc(locationRef, { options: arrayRemove(locationToRemove) });
                    showNotification('Lokasi berhasil dihapus.');
                } catch (error) {
                    console.error(error);
                    showNotification(`Gagal menghapus lokasi: ${error.message}`, 'error');
                }
            }
        });
    };

    const openModalForAdd = () => { setEditingField(null); setFieldData({ id: '', label: '', type: 'text', required: false, placeholder: '' }); setIsFieldModalOpen(true); };
    const openModalForEdit = (field) => { setEditingField(field); setFieldData(field); setIsFieldModalOpen(true); };

    // PERBAIKAN (poin audit #6): field-field skema inti dipakai di banyak tempat lain (kalender
    // publik, cek bentrok jadwal, collection peminjamanSC_public, tabel admin, dst.) yang
    // mengasumsikan field ini SELALU ada. Kalau dihapus lewat editor isian formulir ini, sistem
    // rusak di tempat lain secara diam-diam. ID field sudah tidak bisa diubah setelah dibuat
    // (lihat FieldEditorModal, input ID di-disable saat isEditing) -- ini menutup jalur "rename".
    // Yang masih perlu ditutup adalah jalur "hapus" lewat handleRemoveField di bawah.
    const CORE_FIELD_IDS = ['tanggal', 'waktuMulai', 'waktuSelesai', 'lokasi', 'organisasi'];

    const handleSaveField = async () => {
        if (!fieldData.id || !fieldData.label) { showNotification("ID dan Label Field tidak boleh kosong.", "error"); return; }
        const formConfigRef = doc(db, "pengaturan", "formPeminjamanConfig");
        try {
            if (editingField) {
                const updatedFields = formFields.map(f => f.id === editingField.id ? { ...fieldData } : f);
                await updateDoc(formConfigRef, { fields: updatedFields });
            } else {
                await updateDoc(formConfigRef, { fields: arrayUnion({ ...fieldData, order: formFields.length + 1 }) });
            }
            setIsFieldModalOpen(false); showNotification(editingField ? 'Isian formulir berhasil diubah!' : 'Isian baru berhasil ditambah!');
        } catch (error) {
            console.error(error);
            showNotification(`Gagal menyimpan isian formulir: ${error.message}`, 'error');
        }
    };

    const handleRemoveField = (fieldToRemove) => {
        if (CORE_FIELD_IDS.includes(fieldToRemove.id)) {
            showNotification(`Isian "${fieldToRemove.label}" adalah field inti sistem dan tidak boleh dihapus.`, 'error');
            return;
        }
        setConfirmation({
            isOpen: true, title: 'Konfirmasi Hapus Isian', message: `Yakin ingin menghapus isian "${fieldToRemove.label}"?`,
            confirmText: 'Ya, Hapus', confirmType: 'danger',
            onConfirm: async () => {
                const formConfigRef = doc(db, "pengaturan", "formPeminjamanConfig");
                try {
                    await updateDoc(formConfigRef, { fields: arrayRemove(fieldToRemove) });
                    showNotification('Isian formulir berhasil dihapus.');
                } catch (error) {
                    console.error(error);
                    showNotification(`Gagal menghapus isian formulir: ${error.message}`, 'error');
                }
            }
        });
    };

    const onDragEnd = (result) => {
        if (!result.destination) return;
        const items = Array.from(formFields);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);
        setFormFields(items.map((field, index) => ({ ...field, order: index + 1 })));
        setIsOrderChanged(true);
    };

    const handleSaveOrder = async () => {
        const formConfigRef = doc(db, "pengaturan", "formPeminjamanConfig");
        try {
            await updateDoc(formConfigRef, { fields: formFields });
            showNotification('Urutan berhasil disimpan!'); setIsOrderChanged(false);
        } catch (error) {
            console.error(error);
            showNotification(`Gagal menyimpan urutan: ${error.message}`, 'error');
        }
    };

    const handleOpenEditModal = (booking) => { setCurrentBooking(booking); setIsBookingModalOpen(true); };

    // Field non-PII yang juga harus disinkronkan ke `peminjamanSC_public` (dipakai kalender
    // publik & cek bentrok jadwal) setiap kali admin mengubah/membatalkan/menghapus booking --
    // lihat firestore.rules blok peminjamanSC_public yang membatasi field ke daftar ini.
    // 'deskripsi' ditambahkan (2026-07-30) supaya "Deskripsi Penggunaan" ikut muncul di detail
    // kalender publik -- field non-PII, beda dari nama/nim/kontakpeminjam yang tetap privat.
    const PUBLIC_SYNC_FIELDS = ['tanggal', 'waktuMulai', 'waktuSelesai', 'lokasi', 'status', 'organisasi', 'deskripsi'];

    const handleUpdateBooking = async (updatedData) => {
        const docRef = doc(db, "peminjamanSC", updatedData.id);
        const publicDocRef = doc(db, "peminjamanSC_public", publicIdOf(updatedData));
        try {
            const { id, ...dataToSave } = updatedData;
            const publicUpdate = {};
            PUBLIC_SYNC_FIELDS.forEach(key => {
                if (dataToSave[key] !== undefined) publicUpdate[key] = dataToSave[key];
            });
            await Promise.all([
                updateDoc(docRef, dataToSave),
                ...(Object.keys(publicUpdate).length > 0 ? [updateDoc(publicDocRef, publicUpdate)] : []),
            ]);
            showNotification('Data peminjaman berhasil diperbarui!');
        } catch (error) {
            console.error(error);
            showNotification(`Gagal memperbarui data: ${error.message}`, "error");
        } finally { setIsBookingModalOpen(false); }
    };

    const handleCancelBooking = (bookingId) => {
        setConfirmation({
            isOpen: true, title: 'Konfirmasi Pembatalan', message: 'Anda yakin ingin mengubah status peminjaman ini menjadi "dibatalkan"?',
            confirmText: 'Ya, Batalkan', confirmType: 'warning',
            onConfirm: async () => {
                const bookingRef = doc(db, "peminjamanSC", bookingId);
                const publicBookingRef = doc(db, "peminjamanSC_public", publicIdOf(bookings.find(b => b.id === bookingId) || { id: bookingId }));
                try {
                    await Promise.all([
                        updateDoc(bookingRef, { status: 'dibatalkan' }),
                        updateDoc(publicBookingRef, { status: 'dibatalkan' }),
                    ]);
                    showNotification('Peminjaman berhasil dibatalkan.');
                } catch (error) {
                    console.error(error);
                    showNotification(`Gagal membatalkan peminjaman: ${error.message}`, 'error');
                }
            }
        });
    };

    const handleDeleteBooking = (bookingId) => {
        setConfirmation({
            isOpen: true, title: 'Konfirmasi Hapus Permanen', message: 'PERINGATAN: Aksi ini tidak dapat diurungkan. Anda akan MENGHAPUS PERMANEN data peminjaman ini. Lanjutkan?',
            confirmText: 'Ya, Hapus Permanen', confirmType: 'danger',
            onConfirm: async () => {
                const bookingRef = doc(db, "peminjamanSC", bookingId);
                const publicBookingRef = doc(db, "peminjamanSC_public", publicIdOf(bookings.find(b => b.id === bookingId) || { id: bookingId }));
                try {
                    await Promise.all([
                        deleteDoc(bookingRef),
                        deleteDoc(publicBookingRef),
                    ]);
                    showNotification('Data peminjaman berhasil dihapus permanen.');
                } catch (error) {
                    console.error(error);
                    showNotification(`Gagal menghapus data: ${error.message}`, 'error');
                }
            }
        });
    };

    const handleSaveConfig = async (newConfigData) => {
        const configRef = doc(db, "pengaturan", "formPeminjamanConfig");
        try {
            await updateDoc(configRef, newConfigData);
            showNotification('Pengaturan berhasil disimpan!');
            return true;
        } catch (error) { showNotification(`Gagal menyimpan: ${error.message}`, "error"); return false; }
    };

    // MIGRASI SATU KALI (2026-07-28): perbaikan kebocoran PII memindahkan skema ID dokumen
    // `peminjamanSC` dari auto-id ke ID=ticketCode (lihat firestore.rules & komentar di
    // KelolaPeminjamanSC.js/AbsensiSC.js) supaya publik hanya bisa `get` satu dokumen kalau
    // tahu persis kode tiketnya, bukan lagi bisa `list`/query bebas seluruh koleksi. Booking
    // yang sudah ada SEBELUM perbaikan ini masih memakai auto-id lama, jadi peminjamnya tidak
    // akan ketemu lagi lewat "Cek Nomor Tiket" mandiri sampai dimigrasi ke sini. Aman dijalankan
    // berkali-kali (idempotent -- dokumen yang sudah ID=ticketCode dilewati).
    const handleMigrateLegacyBookings = async () => {
        if (!window.confirm('Migrasi booking lama ke skema ID baru (ID dokumen = kode tiket)? Proses ini memindahkan data, aman dijalankan berkali-kali, tapi sebaiknya cukup sekali. Lanjutkan?')) return;
        setIsMigrating(true);
        try {
            const snap = await getDocs(collection(db, "peminjamanSC"));
            let migrated = 0, skippedNoCode = 0;
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                const ticketCode = data.ticketCode;
                if (!ticketCode) { skippedNoCode++; continue; }
                if (docSnap.id === ticketCode) continue; // sudah skema baru

                await setDoc(doc(db, "peminjamanSC", ticketCode), data);
                await setDoc(doc(db, "peminjamanSC_public", ticketCode), {
                    tanggal: data.tanggal || '', waktuMulai: data.waktuMulai || '', waktuSelesai: data.waktuSelesai || '',
                    lokasi: data.lokasi || '', status: data.status || 'aktif', organisasi: data.organisasi || '',
                    deskripsi: data.deskripsi || ''
                });
                await deleteDoc(doc(db, "peminjamanSC", docSnap.id));
                migrated++;
            }
            showNotification(`Migrasi selesai: ${migrated} booking dipindahkan ke skema ID baru.${skippedNoCode ? ` (${skippedNoCode} dokumen dilewati karena tidak punya ticketCode)` : ''}`);
        } catch (error) {
            showNotification(`Migrasi gagal: ${error.message}`, 'error');
        } finally {
            setIsMigrating(false);
        }
    };

    // BACKFILL SATU KALI (2026-07-30): field 'deskripsi' baru ditambahkan ke PUBLIC_SYNC_FIELDS
    // supaya "Deskripsi Penggunaan" ikut tampil di detail kalender publik. Booking yang dibuat
    // SEBELUM perbaikan ini (skema ID sudah benar = ticketCode, tapi dokumen publiknya dibuat
    // sebelum 'deskripsi' ada di daftar sinkron) tidak akan otomatis terupdate -- tombol ini
    // menyalin ulang PUBLIC_SYNC_FIELDS dari data privat ke dokumen publik untuk semua booking
    // yang sudah bertransisi ke skema ID baru. Aman dijalankan berkali-kali (idempotent).
    const [isBackfilling, setIsBackfilling] = useState(false);
    const handleBackfillPublicDeskripsi = async () => {
        if (!window.confirm('Sinkronkan ulang "Deskripsi Penggunaan" ke kalender publik untuk semua booking yang sudah ada? Aman dijalankan berkali-kali. Lanjutkan?')) return;
        setIsBackfilling(true);
        try {
            const snap = await getDocs(collection(db, "peminjamanSC"));
            let updated = 0, skipped = 0;
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                const ticketCode = data.ticketCode;
                if (!ticketCode || docSnap.id !== ticketCode) { skipped++; continue; } // belum skema baru, dilewati (pakai tombol migrasi di atas dulu)
                const publicUpdate = {};
                PUBLIC_SYNC_FIELDS.forEach(key => { if (data[key] !== undefined) publicUpdate[key] = data[key]; });
                await updateDoc(doc(db, "peminjamanSC_public", publicIdOf(data)), publicUpdate);
                updated++;
            }
            showNotification(`Sinkronisasi selesai: ${updated} booking diperbarui.${skipped ? ` (${skipped} dilewati, belum skema ID baru)` : ''}`);
        } catch (error) {
            showNotification(`Sinkronisasi gagal: ${error.message}`, 'error');
        } finally {
            setIsBackfilling(false);
        }
    };

    // TERBITKAN ULANG KODE TIKET (Tahap 0 keamanan, 2026-10-17). Kode tiket lama `SC-XXXX` (4
    // karakter) bisa ditebak, dan dokumen publik kalender memakai ID = kode tiket itu sehingga
    // siapa pun yang membuka daftar kalender publik bisa memakainya untuk membuka dokumen privat
    // (nama + kontak peminjam). Tombol ini: (1) menerbitkan kode tiket baru 8 karakter untuk
    // booking dengan kode lama, (2) memberi setiap booking `publicId` acak yang terpisah dari kode
    // tiket, (3) memindahkan dokumen privat & publiknya ke ID baru dan menghapus yang lama, lalu
    // (4) mengunduh CSV pemetaan kode lama -> kode baru supaya peminjam aktif bisa dikabari.
    // Aman dijalankan berkali-kali: booking yang sudah memakai skema baru dilewati.
    const [isRekeying, setIsRekeying] = useState(false);
    const handleRekeyBookings = async () => {
        if (!window.confirm('Terbitkan ulang kode tiket lama (4 karakter) dan pisahkan ID publik kalender dari kode tiket? Peminjam dengan tiket aktif harus dikabari kode barunya (CSV pemetaan akan diunduh otomatis). Lanjutkan?')) return;
        setIsRekeying(true);
        try {
            const snap = await getDocs(collection(db, "peminjamanSC"));
            const rows = [];
            let converted = 0, skipped = 0, failed = 0;
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                const oldTicket = data.ticketCode || docSnap.id;
                const hasStrongTicket = docSnap.id === oldTicket && oldTicket.length >= MIN_TICKET_LENGTH;
                if (hasStrongTicket && data.publicId) { skipped++; continue; }

                try {
                    const newTicket = hasStrongTicket ? oldTicket : generateTicketCode();
                    const newPublicId = generatePublicId();
                    const oldPublicId = publicIdOf({ ...data, id: docSnap.id });

                    // Urutan aman: tulis ID baru dulu, baru hapus ID lama -- kalau gagal di tengah,
                    // tidak ada data yang hilang (tombol bisa dijalankan ulang).
                    await setDoc(doc(db, "peminjamanSC", newTicket), {
                        ...data,
                        ticketCode: newTicket,
                        publicId: newPublicId,
                        ...(newTicket !== oldTicket ? { ticketCodeLama: oldTicket } : {}),
                    });
                    const publicPayload = {};
                    PUBLIC_SYNC_FIELDS.forEach(key => { publicPayload[key] = data[key] !== undefined ? data[key] : ''; });
                    await setDoc(doc(db, "peminjamanSC_public", newPublicId), publicPayload);
                    await deleteDoc(doc(db, "peminjamanSC_public", oldPublicId)).catch(() => {});
                    if (docSnap.id !== newTicket) await deleteDoc(doc(db, "peminjamanSC", docSnap.id));

                    const contact = Object.keys(data)
                        .filter(k => /kontak|hp|wa|phone|telp|nomor/i.test(k) && typeof data[k] === 'string')
                        .map(k => data[k]).join(' / ');
                    rows.push([oldTicket, newTicket, data.status || '', data.tanggal || '', `${data.waktuMulai || ''}-${data.waktuSelesai || ''}`, data.lokasi || '', data.organisasi || '', data.nama || '', contact]);
                    converted++;
                } catch (rowError) {
                    console.error('Gagal menerbitkan ulang tiket', docSnap.id, rowError);
                    failed++;
                }
            }

            if (rows.length > 0) {
                const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
                const header = ['kode_lama', 'kode_baru', 'status', 'tanggal', 'waktu', 'lokasi', 'organisasi', 'nama', 'kontak'];
                const csv = [header, ...rows].map(r => r.map(esc).join(',')).join('\n');
                const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
                const link = document.createElement('a');
                link.href = url;
                link.download = `pemetaan_tiket_sc_${new Date().toISOString().slice(0, 10)}.csv`;
                document.body.appendChild(link); link.click(); document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }
            showNotification(`Selesai: ${converted} booking diterbitkan ulang, ${skipped} dilewati${failed ? `, ${failed} GAGAL (jalankan lagi)` : ''}.${rows.length ? ' CSV pemetaan kode lama→baru telah diunduh.' : ''}`, failed ? 'error' : 'success');
        } catch (error) {
            console.error(error);
            showNotification(`Penerbitan ulang gagal: ${error.message}`, 'error');
        } finally {
            setIsRekeying(false);
        }
    };

    const NotificationIcon = ({ type }) => {
        const style = { marginRight: '10px', flexShrink: 0 };
        return type === 'error' ? <AlertTriangle size={22} style={style} /> : <CheckCircle2 size={22} style={style} />;
    };

    // --- RENDER UTAMA ---
    if (loading) return <LoadingSpinner />;

    if (!hasAccess) return (
        <div className="access-denied-wrapper">
            <div className="denied-card">
                <ShieldAlert size={80} color="#ef4444" style={{margin: '0 auto'}} />
                <h2 style={{fontSize: '1.5rem', color: '#0f172a', margin: '16px 0 8px'}}>Akses Ditolak</h2>
                <p style={{color: '#64748b', marginBottom: '24px', lineHeight: 1.6}}>
                    Hanya Master Admin dan Kementerian Pemuda dan Olahraga (PORA) yang dapat mengakses halaman ini.
                </p>
                <button className="btn-admin-primary" onClick={() => navigate('/admin')}>
                    <ArrowLeft size={18}/> Kembali ke Dasbor
                </button>
            </div>
        </div>
    );

    return (
    <div className="admin-sc-wrapper">
        {notification.show && (
            <div className={`notification-popup ${notification.type} ${notification.closing ? 'closing' : ''}`}>
                <NotificationIcon type={notification.type} />
                <span>{notification.message}</span>
                <button onClick={handleCloseNotification} className="notification-close-btn"><X size={18}/></button>
            </div>
        )}

        {/* HEADER ALA DAGRI */}
        <header className="admin-sc-header">
            <div>
                <h1><LayoutDashboard size={28} color="#2563eb"/> Dasbor Peminjaman SC</h1>
                <p>Pantau, kelola, dan atur semua aktivitas peminjaman fasilitas Student Center.</p>
            </div>
            <div className="header-actions">
                <div className="admin-badge">
                    <ShieldAlert size={16}/> Hak Akses {(profil?.role_global === 'master' || profil?.role === 'master') ? 'Master' : 'Kemenpora'}
                </div>
            </div>
        </header>

        {/* METRICS DASHBOARD (BIRD'S EYE) */}
        <div className="admin-sc-metrics">
            <div className="metric-card">
                <div className="metric-icon blue"><Calendar size={24}/></div>
                <div>
                    <div className="metric-label">Jadwal Hari Ini</div>
                    <div className="metric-value">{stats.today} <span style={{fontSize:'0.9rem', fontWeight:600, color:'#64748B'}}>Kegiatan</span></div>
                </div>
            </div>
            <div className="metric-card">
                <div className="metric-icon green"><Activity size={24}/></div>
                <div>
                    <div className="metric-label">Peminjaman Aktif</div>
                    <div className="metric-value">{stats.active} <span style={{fontSize:'0.9rem', fontWeight:600, color:'#64748B'}}>Sesi</span></div>
                </div>
            </div>
            <div className="metric-card conflict">
                <div className={`metric-icon red ${stats.overdue > 0 ? 'pulse' : ''}`}><AlertTriangle size={24}/></div>
                <div>
                    <div className="metric-label" style={{color: stats.overdue > 0 ? '#dc2626' : '#64748b'}}>Terlambat Check-out</div>
                    <div className="metric-value" style={{color: stats.overdue > 0 ? '#991b1b' : '#0f172a'}}>
                        {stats.overdue} <span style={{fontSize:'0.9rem', fontWeight:600}}>Peminjam</span>
                    </div>
                </div>
            </div>
        </div>

        {/* INI ADALAH TAG PENUTUP YANG SEBELUMNYA SALAH (main vs div) */}
        <main className="admin-sc-content">
            <div className="admin-tabs">
                <button onClick={() => setActiveTab('bookings')} className={`tab-button ${activeTab === 'bookings' ? 'active' : ''}`}>
                    <List size={18}/> Daftar Peminjaman
                </button>
                <button onClick={() => setActiveTab('settings')} className={`tab-button ${activeTab === 'settings' ? 'active' : ''}`}>
                    <Settings size={18}/> Pengaturan Sistem
                </button>
            </div>

            {activeTab === 'bookings' && (
                <>
                    {overdueBookings.length > 0 && (
                        <div className="admin-card alert-card">
                            <h2><AlertCircle size={20}/> Peringatan Keterlambatan Check-out</h2>
                            <p className="card-subtitle">Peminjaman berikut telah melewati jadwal selesai tetapi belum melakukan check-out.</p>
                            <ul className="alert-list">
                                {overdueBookings.map(b => (
                                    <li key={b.id}><strong>{b.organisasi}</strong> ({b.lokasi}) - seharusnya selesai pukul {b.waktuSelesai}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <div className="admin-card">
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: '12px'}}>
                            <h2 style={{margin: 0, padding: 0, border: 'none'}}>Daftar Semua Peminjaman</h2>
                            <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                                <span style={{background: '#f1f5f9', padding: '6px 14px', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600, color: '#475569'}}>Total: {processedBookings.length}</span>
                                <button onClick={handleExportCSV} className="btn-admin-secondary" style={{padding: '6px 12px', fontSize: '0.85rem'}}>
                                    <Download size={14}/> Ekspor CSV
                                </button>
                            </div>
                        </div>

                        <div className="filter-bar">
                            <div className="filter-group search">
                                <Search size={18} color="#94a3b8" />
                                <input type="text" placeholder="Cari nama atau organisasi..." value={filters.searchTerm} onChange={e => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))} className="admin-input-clean" style={{width: '100%'}}/>
                            </div>
                            <div className="filter-group location">
                                <SlidersHorizontal size={18} color="#94a3b8" />
                                <select value={filters.location} onChange={e => setFilters(prev => ({ ...prev, location: e.target.value }))} className="admin-input-clean" style={{width: '100%'}}>
                                    <option value="Semua">Semua Lokasi</option>
                                    {locations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                                </select>
                            </div>
                            <div className="filter-group date">
                                <label>Dari:</label>
                                <input type="date" value={filters.startDate} onChange={e => setFilters(prev => ({ ...prev, startDate: e.target.value }))} className="admin-input-clean" style={{width: '100%'}}/>
                            </div>
                            <div className="filter-group date">
                                <label>Sampai:</label>
                                <input type="date" value={filters.endDate} onChange={e => setFilters(prev => ({ ...prev, endDate: e.target.value }))} className="admin-input-clean" style={{width: '100%'}}/>
                            </div>
                            <div className="filter-group sort">
                                <label>Urut:</label>
                                <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="admin-input-clean" style={{width: '100%'}}>
                                    <option value="createdAt_desc">Dibuat (Terbaru)</option>
                                    <option value="tanggal_desc">Acara (Terbaru)</option>
                                    <option value="tanggal_asc">Acara (Terlama)</option>
                                </select>
                            </div>
                        </div>
                        
                        <div className="table-wrapper">
                            <table className="admin-sc-table">
                                <thead>
                                    <tr>
                                        <th>Tanggal Acara</th>
                                        <th>Lokasi</th>
                                        <th>Penanggung Jawab</th>
                                        <th>Check-in</th>
                                        <th>Check-out</th>
                                        <th>Durasi</th>
                                        <th>Foto</th>
                                        <th>Status</th>
                                        <th>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {/* UBAH processedBookings MENJADI currentItems */}
                                    {currentItems.length > 0 ? (
                                        currentItems.map(booking => (
                                            <tr key={booking.id} className={`status-${booking.status}`}>
                                                <td className="timestamp-cell">{new Date(booking.tanggal + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'})}</td>
                                                <td>{booking.lokasi}</td>
                                                <td>
                                                    <span style={{fontWeight: 600}}>{booking.nama}</span><br/>
                                                    <span style={{fontSize: '0.8rem', color: '#64748b'}}>{booking.organisasi}</span>
                                                    {booking.pinjamProyektor === 'Ya' && <Projector size={14} title="Meminjam Proyektor" className="projector-icon" />}
                                                </td>
                                                <td className="timestamp-cell">{formatTimestamp(booking.waktuMulaiAktual)}</td>
                                                <td className="timestamp-cell">{formatTimestamp(booking.waktuSelesaiAktual)}</td>
                                                <td>{calculateDuration(booking.waktuMulaiAktual, booking.waktuSelesaiAktual)}</td>
                                                <td className="cell-center">
                                                    <div style={{display: 'flex', gap: 6, justifyContent: 'center'}}>
                                                        {booking.fotoAwalBase64 && <button onClick={() => setPhotoModal({ isOpen: true, data: booking.fotoAwalBase64, title: 'Foto Awal' })} className="photo-btn" title="Foto Awal"><Camera size={14}/></button>}
                                                        {booking.fotoAkhirBase64 && <button onClick={() => setPhotoModal({ isOpen: true, data: booking.fotoAkhirBase64, title: 'Foto Akhir' })} className="photo-btn" title="Foto Akhir"><Camera size={14}/></button>}
                                                    </div>
                                                </td>
                                                <td className="cell-center"><span className="status-badge">{booking.status}</span></td>
                                                <td className="cell-center">
                                                    <div className="actions-flex">
                                                        <button onClick={() => handleOpenEditModal(booking)} className="icon-btn edit-btn" title="Ubah Detail"><Edit size={16}/></button>
                                                        {booking.status === 'aktif' && (<button onClick={() => handleCancelBooking(booking.id)} className="icon-btn cancel-btn" title="Batalkan Sesi"><AlertCircle size={16}/></button>)}
                                                        <button onClick={() => handleDeleteBooking(booking.id)} className="icon-btn delete-btn" title="Hapus Permanen"><Trash2 size={16}/></button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : ( 
                                        <tr><td colSpan="9" className="empty-state-cell">Tidak ada data yang cocok.</td></tr> 
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {totalPages > 1 && (
                            <div className="pagination-container">
                                <span className="pagination-info">Menampilkan {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, processedBookings.length)} dari {processedBookings.length} data</span>
                                <div className="pagination-buttons">
                                    <button onClick={() => paginate(currentPage - 1)} disabled={currentPage === 1} className="page-btn nav-btn">
                                        <ChevronLeft size={16}/>
                                    </button>
                                    
                                    {[...Array(totalPages)].map((_, i) => (
                                        <button 
                                            key={i} 
                                            onClick={() => paginate(i + 1)} 
                                            className={`page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                                        >
                                            {i + 1}
                                        </button>
                                    ))}

                                    <button onClick={() => paginate(currentPage + 1)} disabled={currentPage === totalPages} className="page-btn nav-btn">
                                        <ChevronRight size={16}/>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}

            {activeTab === 'settings' && (
                <div className="settings-grid">
                    <div className="admin-card">
                        <div className="card-header-flex">
                            <div>
                                <h2><MapPin size={20}/> Kelola Lokasi</h2>
                                <p className="card-subtitle">Tambah atau hapus lokasi untuk peminjaman.</p>
                            </div>
                        </div>
                        <div className="location-list">
                            {locations.map(loc => (
                                <div key={loc} className="location-item">
                                    <span>{loc}</span>
                                    <button onClick={() => handleRemoveLocation(loc)} className="icon-btn delete-btn"><Trash2 size={16}/></button>
                                </div>
                            ))}
                        </div>
                        <div className="add-location-form">
                            <input type="text" value={newLocation} onChange={(e) => setNewLocation(e.target.value)} placeholder="Nama lokasi baru..." className="admin-input" />
                            <button onClick={handleAddLocation} className="btn-admin-primary"><PlusCircle size={18}/> Tambah</button>
                        </div>
                    </div>

                    {(profil?.role_global === 'master' || profil?.role === 'master') && (
                        <div className="admin-card">
                            <div className="card-header-flex">
                                <div>
                                    <h2><ShieldAlert size={20}/> Migrasi Data Booking Lama</h2>
                                    <p className="card-subtitle">
                                        Perbaikan keamanan kebocoran PII mengganti ID dokumen booking dari ID acak
                                        menjadi ID = kode tiket, supaya publik tidak bisa lagi mengintip seluruh
                                        koleksi booking. Booking yang dibuat SEBELUM perbaikan ini masih memakai ID
                                        lama, sehingga peminjamnya tidak akan ketemu lewat "Cek Nomor Tiket" mandiri
                                        sampai dipindahkan ke skema baru lewat tombol ini. Aman dijalankan berkali-kali
                                        (dokumen yang sudah dimigrasi otomatis dilewati) — cukup jalankan sekali saja.
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleMigrateLegacyBookings} className="btn-admin-primary" disabled={isMigrating}>
                                {isMigrating ? 'Memigrasi...' : 'Jalankan Migrasi Sekarang'}
                            </button>
                        </div>
                    )}

                    {(profil?.role_global === 'master' || profil?.role === 'master') && (
                        <div className="admin-card">
                            <div className="card-header-flex">
                                <div>
                                    <h2><ShieldAlert size={20}/> Terbitkan Ulang Kode Tiket (Keamanan)</h2>
                                    <p className="card-subtitle">
                                        Kode tiket lama (4 karakter) mudah ditebak, dan ID kalender publik masih
                                        sama dengan kode tiket sehingga bisa dipakai membuka data pribadi peminjam.
                                        Tombol ini menerbitkan kode tiket baru (8 karakter) dan memisahkan ID
                                        kalender publik dari kode tiket. File CSV pemetaan kode lama → baru akan
                                        diunduh otomatis; kabari peminjam yang tiketnya masih aktif. Setelah
                                        aturan Firestore baru di-deploy, kode lama tidak lagi bisa dipakai
                                        mandiri oleh peminjam. Aman dijalankan berkali-kali.
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleRekeyBookings} className="btn-admin-primary" disabled={isRekeying}>
                                {isRekeying ? 'Memproses...' : 'Terbitkan Ulang Kode Tiket'}
                            </button>
                        </div>
                    )}

                    {(profil?.role_global === 'master' || profil?.role === 'master') && (
                        <div className="admin-card">
                            <div className="card-header-flex">
                                <div>
                                    <h2><FileText size={20}/> Sinkronkan Ulang Detail Kalender</h2>
                                    <p className="card-subtitle">
                                        "Deskripsi Penggunaan" baru ditambahkan ke data yang tampil di kalender
                                        publik (2026-07-30). Booking yang sudah dibuat SEBELUM tanggal ini tidak
                                        akan otomatis menampilkan deskripsinya sampai disinkronkan ulang lewat
                                        tombol ini. Aman dijalankan berkali-kali.
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleBackfillPublicDeskripsi} className="btn-admin-primary" disabled={isBackfilling}>
                                {isBackfilling ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
                            </button>
                        </div>
                    )}

                    <div className="admin-card">
                        <div className="card-header-flex">
                            <div>
                                <h2><List size={20}/> Isian Formulir</h2>
                                <p className="card-subtitle">Seret untuk mengubah urutan. Klik pensil untuk mengedit.</p>
                            </div>
                            <div style={{display:'flex', gap:8}}>
                                <button onClick={handleSaveOrder} className="btn-admin-secondary" disabled={!isOrderChanged}><Save size={16}/> Urutan</button>
                                <button onClick={openModalForAdd} className="btn-admin-primary"><PlusCircle size={16}/> Tambah</button>
                            </div>
                        </div>
                        <DragDropContext onDragEnd={onDragEnd}>
                            <Droppable droppableId="fields">
                                {(provided) => (
                                    <div {...provided.droppableProps} ref={provided.innerRef} className="field-list">
                                        {formFields.map((field, index) => (
                                            <Draggable key={field.id} draggableId={field.id} index={index}>
                                                {(provided, snapshot) => (
                                                    <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`field-item ${snapshot.isDragging ? 'is-dragging' : ''}`}>
                                                        <GripVertical className="drag-handle"/>
                                                        <div className="field-info">
                                                            <span>{field.label} {field.required && <span className="required-asterisk">*</span>}</span>
                                                            <small>{field.type} / id: {field.id}</small>
                                                        </div>
                                                        <div className="actions-flex">
                                                            <button onClick={() => openModalForEdit(field)} className="icon-btn edit-btn"><Edit size={16}/></button>
                                                            <button onClick={() => handleRemoveField(field)} className="icon-btn delete-btn"><Trash2 size={16}/></button>
                                                        </div>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}
                                    </div>
                                )}
                            </Droppable>
                        </DragDropContext>
                    </div>
                    
                    <div className="admin-card">
                        <div className="card-header-flex">
                            <div>
                                <h2><Phone size={20}/> Narahubung WA</h2>
                                <p className="card-subtitle">Kontak bantuan yang muncul di halaman pengguna.</p>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Nama Narahubung</label>
                            <input type="text" value={configData.narahubungNama || ''} onChange={(e) => setConfigData(prev => ({ ...prev, narahubungNama: e.target.value }))} placeholder="cth: Misbah" className="admin-input" />
                        </div>
                        <div className="form-group">
                            <label>Nomor WhatsApp</label>
                            <input type="text" value={configData.narahubungNomor || ''} onChange={(e) => setConfigData(prev => ({ ...prev, narahubungNomor: e.target.value }))} placeholder="cth: 62813..." className="admin-input" />
                            <small className="input-hint">Format internasional tanpa tanda tambah (+)</small>
                        </div>
                        <div className="form-group">
                            <label>Templat Pesan Otomatis</label>
                            <textarea value={configData.narahubungTemplate || ''} onChange={(e) => setConfigData(prev => ({ ...prev, narahubungTemplate: e.target.value }))} className="admin-input" rows="3" />
                        </div>
                        <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 16}}>
                            <button onClick={() => handleSaveConfig(configData)} className="btn-admin-primary"><Save size={16}/> Simpan Kontak</button>
                        </div>
                    </div>

                    <div className="admin-card">
                        <div className="card-header-flex">
                            <div>
                                <h2><FileText size={20}/> Info & S&K</h2>
                                <p className="card-subtitle">Atur teks informasi dan prosedur persetujuan.</p>
                            </div>
                        </div>
                        <div className="form-group"><label>Judul Informasi Awal</label><input type="text" value={configData.infoJudul || ''} onChange={(e) => setConfigData(prev => ({ ...prev, infoJudul: e.target.value }))} className="admin-input" /></div>
                        <div className="form-group"><label>Konten Informasi Awal</label><textarea value={configData.infoKonten || ''} onChange={(e) => setConfigData(prev => ({ ...prev, infoKonten: e.target.value }))} className="admin-input" rows="4" /></div>
                        <div className="divider"></div>
                        <div className="form-group"><label>Judul Prosedur</label><input type="text" value={configData.prosedurJudul || ''} onChange={(e) => setConfigData(prev => ({ ...prev, prosedurJudul: e.target.value }))} className="admin-input" /></div>
                        <div className="form-group"><label>Konten Prosedur</label><textarea value={configData.prosedurKonten || ''} onChange={(e) => setConfigData(prev => ({ ...prev, prosedurKonten: e.target.value }))} className="admin-input" rows="4" /></div>
                        <div className="divider"></div>
                        <div className="form-group"><label>Pertanyaan Persetujuan Prosedur</label><input type="text" value={configData.pertanyaanSetuju || ''} onChange={(e) => setConfigData(prev => ({ ...prev, pertanyaanSetuju: e.target.value }))} className="admin-input" /></div>
                        <div className="form-group"><label>Pertanyaan Tanggung Jawab</label><input type="text" value={configData.pertanyaanTanggungJawab || ''} onChange={(e) => setConfigData(prev => ({ ...prev, pertanyaanTanggungJawab: e.target.value }))} className="admin-input" /></div>
                        <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 16}}>
                            <button onClick={() => handleSaveConfig(configData)} className="btn-admin-primary"><Save size={16}/> Simpan S&K</button>
                        </div>
                    </div>

                    <div className="admin-card">
                        <div className="card-header-flex">
                            <div>
                                <h2><Link size={20}/> Tautan Eksternal Kawasan</h2>
                                <p className="card-subtitle">Atur link form untuk area yang dikelola pihak luar (misal: BRIN).</p>
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Tautan Google Form BRIN (Lantai 2)</label>
                            <input 
                                type="url" 
                                value={configData.linkEksternalBadminton || ''} 
                                onChange={(e) => setConfigData(prev => ({ ...prev, linkEksternalBadminton: e.target.value }))} 
                                placeholder="https://docs.google.com/forms/d/e/..." 
                                className="admin-input" 
                            />
                        </div>
                        <div className="form-group">
                            <label>Tautan Kalender Asli BRIN</label>
                            <input 
                                type="url" 
                                value={configData.linkKalenderKawasan || ''} 
                                onChange={(e) => setConfigData(prev => ({ ...prev, linkKalenderKawasan: e.target.value }))} 
                                placeholder="https://calendar.google.com/calendar/u/0/embed?..." 
                                className="admin-input" 
                            />
                        </div>
                        <div className="form-group">
                            <label>Pesan Peringatan Kepada Mahasiswa</label>
                            <textarea 
                                value={configData.pesanEksternalBadminton || ''} 
                                onChange={(e) => setConfigData(prev => ({ ...prev, pesanEksternalBadminton: e.target.value }))} 
                                placeholder="Peminjaman untuk area Lapangan Badminton (Lantai 2) saat ini dikelola..." 
                                className="admin-input" 
                                rows="4" 
                            />
                        </div>
                        <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 16}}>
                            <button onClick={() => handleSaveConfig(configData)} className="btn-admin-primary">
                                <Save size={16}/> Simpan Tautan
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <PhotoViewerModal isOpen={photoModal.isOpen} onClose={() => setPhotoModal({ isOpen: false, data: null, title: '' })} photoData={photoModal.data} title={photoModal.title}/>
            <FieldEditorModal isOpen={isFieldModalOpen} onClose={() => setIsFieldModalOpen(false)} onSave={handleSaveField} fieldData={fieldData} setFieldData={setFieldData} isEditing={!!editingField}/>
            <BookingEditorModal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} bookingData={currentBooking} onSave={handleUpdateBooking} locations={locations} formFields={formFields} />
            <ConfirmDialog
                open={!!confirmation.isOpen}
                title={confirmation.title}
                message={confirmation.message}
                confirmLabel={confirmation.confirmText}
                cancelLabel="Batal"
                danger={confirmation.confirmType !== 'primary' && confirmation.confirmType !== 'info'}
                onConfirm={handleConfirmAction}
                onCancel={() => setConfirmation({ isOpen: false })}
            />
        </main>
    </div>
    );
};

export default AdminPeminjamanSC;