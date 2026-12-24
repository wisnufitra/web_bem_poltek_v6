import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, getDocs, getCountFromServer, doc, getDoc, setDoc, updateDoc, deleteDoc, query, where, orderBy, limit, writeBatch, serverTimestamp } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  Users,
  Search,
  Shield,
  CheckCircle,
  KeyRound,
  Trash2,
  ChevronDown,
  Building2,
  UserCog,
  Save,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  X,
  History,
  Calendar,
  Pencil,
  Mail,
  MoreHorizontal,
  ChevronsUpDown,
  ShieldAlert,
  ShieldCheck,
  User,
  Hash,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import { Toast } from '../../components/common/Toast';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { confirmAsync } from '../../utils/notify';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './UserManagement.styles';
import { reconcileUserDirectory, writeDirectoryEntry } from '../../utils/userDirectory';
import { UNVERIFIED_RETENTION_DAYS } from '../../utils/emailVerification';
import { isProtectedRole, isKpuAssignment, roleAfterRemoval } from '../../utils/roleSafety';
import { cleanName, cleanNim, validateField } from '../../utils/registerValidation';
import { canonicalProdiName } from '../../utils/prodi';
import { useAdmin } from '../../layouts/AdminLayout';
import { periodeAktifDari } from '../../utils/periode';
import { keRiwayat } from '../../utils/jabatan';

const ITEMS_PER_PAGE = 10;

// umur pendaftaran dalam hari (0 bila tanggal tidak tercatat)
const ageDays = (u) => (u.createdAt && u.createdAt.seconds ? (Date.now() / 1000 - u.createdAt.seconds) / 86400 : 0);

// Label peran untuk manusia. Dulu semua yang bukan master/admin tertulis "Mahasiswa", termasuk akun KPU (role_global 'panitia').
const ROLE_LABELS = { master: 'Master Admin', admin: 'Administrator', panitia: 'KPU (Panitia)', mahasiswa: 'Mahasiswa', peserta_poster: 'Peserta Poster' };
const roleLabel = (role) => ROLE_LABELS[role] || role || 'Tanpa peran';

// Menutup panel/modal dengan tombol Esc
const useEscape = (active, onEscape) => {
    useEffect(() => {
        if (!active) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') onEscape(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [active, onEscape]);
};

// --- HELPER: DATE PARSER ---
const parseDate = (dateVal) => {
    if (!dateVal) return '-';
    const d = dateVal.seconds ? new Date(dateVal.seconds * 1000) : new Date(dateVal);
    return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID');
};

const parseDateTime = (dateVal) => {
    if (!dateVal) return '-';
    if (dateVal.seconds) return new Date(dateVal.seconds * 1000).toLocaleString('id-ID', {
        dateStyle: 'medium', timeStyle: 'short'
    });
    return new Date(dateVal).toLocaleString('id-ID', {
        dateStyle: 'medium', timeStyle: 'short'
    });
};

// Menu aksi "...": bisa dibuka dengan arahkan tetikus, klik/ketuk, dan keyboard. Dulu hanya CSS :hover, sehingga tidak bisa dipakai di HP.
// Dibuka lewat hover menutup lagi saat tetikus pergi; dibuka lewat klik/ketuk/keyboard tetap terbuka sampai ditutup.
const ActionMenu = ({ label, children }) => {
    const [open, setOpen] = useState(false);
    const [pinned, setPinned] = useState(false);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const focusOnOpen = useRef(false);

    const close = useCallback(() => { setOpen(false); setPinned(false); }, []);
    const closeAndRefocus = useCallback(() => { close(); if (buttonRef.current) buttonRef.current.focus(); }, [close]);
    useEscape(open, closeAndRefocus);

    useEffect(() => {
        if (!open) return undefined;
        const onOutside = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) close(); };
        document.addEventListener('pointerdown', onOutside);
        if (focusOnOpen.current && menuRef.current) {
            const first = menuRef.current.querySelector('button');
            if (first) first.focus();
        }
        focusOnOpen.current = false;
        return () => document.removeEventListener('pointerdown', onOutside);
    }, [open, close]);

    const openPinned = (viaKeyboard) => { focusOnOpen.current = viaKeyboard; setOpen(true); setPinned(true); };

    const onMenuKeyDown = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const items = Array.from(menuRef.current.querySelectorAll('button'));
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    };

    return (
        <div
            className={`dropdown-action${open ? ' open' : ''}`}
            ref={rootRef}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(true); }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !pinned) setOpen(false); }}
        >
            <button
                type="button"
                ref={buttonRef}
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                className="btn-icon"
                onClick={(e) => { if (pinned) close(); else openPinned(e.detail === 0); }}
                onKeyDown={(e) => { if (e.key === 'ArrowDown' && !pinned) { e.preventDefault(); openPinned(true); } }}
            >
                <MoreHorizontal size={16}/>
            </button>
            {open && (
                <div className="dropdown-menu" role="menu" ref={menuRef} onKeyDown={onMenuKeyDown} onClick={close}>
                    {children}
                </div>
            )}
        </div>
    );
};

// --- 2. COMPONENT: SIDE DRAWER (DETAIL & LOGS) ---
const UserDetailDrawer = ({ user, onClose, auditLogs, logsError }) => {
    useEscape(!!user, onClose);
    if (!user) return null;
    return (
        <>
            <div className="drawer-overlay" onClick={onClose} />
            <div className="drawer-panel" role="dialog" aria-modal="true" aria-label="Detail pengguna">
                <div className="drawer-header">
                    <h3>Detail Pengguna</h3>
                    <button aria-label="Tutup" onClick={onClose} className="close-btn"><X size={20}/></button>
                </div>
                <div className="drawer-body">
                    
                    {/* Profil Header */}
                    <div className="drawer-profile">
                        <div className="drawer-avatar-lg">
                            {user.foto ? (
                                <img loading="lazy" decoding="async" src={user.foto} alt="Profile" />
                            ) : (
                                <span>{user.namaTampilan?.charAt(0).toUpperCase()}</span>
                            )}
                        </div>
                        <div className="drawer-profile-info">
                            <h4>{user.namaTampilan}</h4>
                            <p>{user.email}</p>
                            <div className="badge-container">
                                <span className={`status-pill ${user.role_global}`}>{roleLabel(user.role_global)}</span>
                                {user.role_global === 'mahasiswa' && (user.isVerifiedStudent ? (
                                    <span className="status-pill verified"><ShieldCheck size={12}/> Disetujui</span>
                                ) : (
                                    <span className="status-pill pending" title="Belum disetujui admin/KPU sebagai mahasiswa"><ShieldAlert size={12}/> Belum disetujui</span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Metadata */}
                    <div className="drawer-section">
                        <h5><Calendar size={14}/> Informasi Akademik</h5>
                        <div className="meta-card">
                            <div className="meta-row">
                                <span>Nomor Induk (NIM)</span>
                                <strong>{user.nim || '-'}</strong>
                            </div>
                            <div className="meta-row">
                                <span>Program Studi</span>
                                <strong>{canonicalProdiName(user.prodi || user.programStudi) || '-'}</strong>
                            </div>
                            <div className="meta-row">
                                <span>Tanggal Terdaftar</span>
                                <strong>{parseDate(user.createdAt)}</strong>
                            </div>
                            {user.verifikasiEmail && (
                                <div className="meta-row">
                                    <span>Email verifikasi saat daftar</span>
                                    <strong>{user.verifikasiEmail.terkirim ? 'Diminta terkirim' : `Gagal dikirim (${user.verifikasiEmail.kode || '-'})`}</strong>
                                </div>
                            )}
                            {user.registration_note && (
                                <div className="meta-row note">
                                    <span>Catatan Pendaftaran</span>
                                    <div className="note-text">"{user.registration_note}"</div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* History Jabatan */}
                    <div className="drawer-section">
                        <h5><Shield size={14}/> Penugasan Jabatan</h5>
                        {user.assignments && user.assignments.length > 0 ? (
                            <div className="role-list">
                                {user.assignments.map((role, idx) => (
                                    <div key={idx} className="role-card">
                                        <div className="role-head">
                                            <strong>{role.position}</strong>
                                            <span className="period-badge">{role.period || '-'}</span>
                                        </div>
                                        <p className="role-org"><Building2 size={12}/> {role.entity_name}</p>
                                        <p className="role-div">{role.division}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-box">
                                <Users size={24} style={{opacity:0.5, marginBottom:8}}/>
                                <p>Pengguna belum ditugaskan dalam struktur organisasi mana pun.</p>
                            </div>
                        )}
                    </div>

                    {Array.isArray(user.riwayat_jabatan) && user.riwayat_jabatan.length > 0 && (
                        <div className="drawer-section">
                            <h5><Shield size={14}/> Riwayat Jabatan (berakhir)</h5>
                            <div className="role-list">
                                {[...user.riwayat_jabatan].reverse().map((role, idx) => (
                                    <div key={idx} className="role-card" style={{opacity: 0.85}}>
                                        <div className="role-head">
                                            <strong>{role.position}</strong>
                                            <span className="period-badge">{role.period || '-'}</span>
                                        </div>
                                        <p className="role-org"><Building2 size={12}/> {role.entity_name}</p>
                                        <p className="role-div">{role.division} • {role.endedReason === 'dicabut' ? 'dicabut' : 'periode berakhir'}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Audit Logs */}
                    <div className="drawer-section">
                        <h5><History size={14}/> Log Aktivitas Terakhir</h5>
                        <div className="audit-timeline">
                            {auditLogs.length > 0 ? auditLogs.map((log, idx) => (
                                <div key={idx} className="log-item">
                                    <div className="log-line"></div>
                                    <div className="log-dot"></div>
                                    <div className="log-content">
                                        <p>{log.action}</p>
                                        <span>{parseDateTime(log.timestamp)}</span>
                                    </div>
                                </div>
                            )) : (
                                <div className="empty-box" style={{padding: '16px'}}>
                                    <p>{logsError ? 'Log aktivitas gagal dimuat. Coba buka lagi.' : 'Belum ada rekaman aktivitas.'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

// --- MAIN COMPONENT ---
const UserManagement = () => {
    const { sysConfig } = useAdmin();
    // Periode jabatan bawaan mengikuti periode aktif di Konfigurasi Sistem (dulu selalu "2025/2026" walau periodenya sudah berganti).
    const periodeBawaan = periodeAktifDari(sysConfig);
    const [users, setUsers] = useState([]);
    const [masterOrg, setMasterOrg] = useState({});
    const [loading, setLoading] = useState(true);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('Semua');
    const [currentPage, setCurrentPage] = useState(1);
    // Pendaftar baru tampil paling atas (dulu A-Z, sehingga pendaftar baru tersebar di antara ratusan nama)
    const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
    const [toast, setToast] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);

    const [selectedIds, setSelectedIds] = useState(new Set()); 
    const [detailUser, setDetailUser] = useState(null); 
    const [userAuditLogs, setUserAuditLogs] = useState([]);
    const [auditLogsError, setAuditLogsError] = useState(false);
    // Target modal jabatan terpisah dari detailUser: dulu berbagi state, sehingga menutup modal jabatan tiba-tiba membuka panel detail.
    const [assignTarget, setAssignTarget] = useState(null);

    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    
    const [assignMode, setAssignMode] = useState('single'); 
    const [assignForm, setAssignForm] = useState({ orgId: '', division: '', position: '', period: periodeAktifDari(null) });
    const [editForm, setEditForm] = useState({ id: '', namaTampilan: '', nim: '', email: '', prodi: '' });
    
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const styleSheet = createStyleElement();
        styleSheet.innerText = cssStyles;
        document.head.appendChild(styleSheet);
        return () => { document.head.removeChild(styleSheet); };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersSnap, masterSnap] = await Promise.all([
                    getDocs(collection(db, 'users')),
                    getDoc(doc(db, 'master_metadata', 'organization_structure'))
                ]);
                
                const userList = usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setUsers(userList.filter(u => u.role_global !== 'master')); 
                if (masterSnap.exists()) setMasterOrg(masterSnap.data().entities || {});
                // Direktori nama (untuk fitur pilih-anggota): samakan dengan daftar akun, termasuk akun lama yang belum pernah login ulang
                reconcileUserDirectory(usersSnap.docs)
                    .then((n) => { if (n) showToast(`Direktori nama disinkronkan (${n} akun)`); })
                    .catch((e) => console.warn('Rekonsiliasi direktori gagal:', e && e.code));
            } catch (error) {
                console.error("Error:", error);
                showToast("Gagal memuat data", "error");
            } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    const detailUserId = detailUser ? detailUser.id : null;
    const detailUserEmail = detailUser ? detailUser.email : null;
    useEffect(() => {
        if (!detailUserId) return undefined;
        let batal = false;
        setUserAuditLogs([]);
        setAuditLogsError(false);
        const fetchLogs = async () => {
            try {
                const q = query(collection(db, 'histori'), where('email', '==', detailUserEmail || ''), orderBy('timestamp', 'desc'), limit(5));
                const snap = await getDocs(q);
                if (!batal) setUserAuditLogs(snap.docs.map(d => d.data()));
            } catch (e) { console.error(e); if (!batal) setAuditLogsError(true); }
        };
        fetchLogs();
        return () => { batal = true; };
    }, [detailUserId, detailUserEmail]);

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    const closeDetail = useCallback(() => setDetailUser(null), []);
    const closeEditModal = useCallback(() => setIsEditModalOpen(false), []);
    const closeAssignModal = useCallback(() => setIsAssignModalOpen(false), []);
    useEscape(isEditModalOpen && !isSaving, closeEditModal);
    useEscape(isAssignModalOpen && !isSaving, closeAssignModal);

    // BACKFILL SATU KALI (2026-07-30, audit menyeluruh): field baru `assignedEntityIds`
    // (dipakai firestore.rules lewat isAdminOfEntity() untuk scoping "admin organisasi MANA")
    // baru mulai disinkronkan handleSaveRole/handleRemoveRole SEJAK perbaikan ini -- admin yang
    // jabatannya sudah ada SEBELUM perbaikan ini belum punya field itu sama sekali. WAJIB
    // dijalankan SEBELUM rules baru di-deploy, supaya admin BEM Pusat/DPM yang sudah ada tidak
    // mendadak kehilangan akses dokumen internal/aset/berita/anggaran/RKT. Aman dijalankan
    // berkali-kali (idempotent -- menghitung ulang dari assignments yang ada, bukan menambah).
    const [isBackfillingEntityIds, setIsBackfillingEntityIds] = useState(false);
    // Jumlah akun login yang menunggu dihapus skrip admin (null = tidak diketahui)
    const [queueCount, setQueueCount] = useState(null);
    useEffect(() => {
        let batal = false;
        getCountFromServer(collection(db, 'auth_cleanup_queue'))
            .then((r) => { if (!batal) setQueueCount(r.data().count); })
            .catch(() => { /* aturan belum dipasang / tanpa izin: biarkan tanpa angka */ });
        return () => { batal = true; };
    }, []);
    const handleBackfillAssignedEntityIds = async () => {
        if (!await confirmAsync('Sinkronkan ulang field assignedEntityIds untuk SEMUA pengguna berdasarkan assignments yang sudah ada? Wajib dijalankan sebelum rules keamanan terbaru aktif. Aman dijalankan berkali-kali. Lanjutkan?')) return;
        setIsBackfillingEntityIds(true);
        try {
            const snap = await getDocs(collection(db, 'users'));
            const batchSize = 400; // di bawah batas 500 operasi per batch Firestore
            let batch = writeBatch(db);
            let opsInBatch = 0;
            let diperbarui = 0, dilewati = 0;
            for (const docSnap of snap.docs) {
                const data = docSnap.data();
                const assignments = data.assignments || [];
                const computedEntityIds = Array.from(new Set(assignments.map(a => a.entity_id).filter(Boolean)));
                const currentEntityIds = data.assignedEntityIds || [];
                const sudahSama = computedEntityIds.length === currentEntityIds.length
                    && computedEntityIds.every(id => currentEntityIds.includes(id));
                if (sudahSama) { dilewati++; continue; }
                batch.update(doc(db, 'users', docSnap.id), { assignedEntityIds: computedEntityIds });
                opsInBatch++; diperbarui++;
                if (opsInBatch >= batchSize) {
                    await batch.commit();
                    batch = writeBatch(db);
                    opsInBatch = 0;
                }
            }
            if (opsInBatch > 0) await batch.commit();
            showToast(`Backfill selesai: ${diperbarui} pengguna diperbarui, ${dilewati} sudah sesuai.`);
        } catch (error) {
            console.error(error);
            showToast(`Gagal backfill: ${error.message}`, 'error');
        } finally {
            setIsBackfillingEntityIds(false);
        }
    };

    const pendingCount = useMemo(() => users.filter(u => u.role_global === 'mahasiswa' && !u.isVerifiedStudent).length, [users]);

    const processedUsers = useMemo(() => {
        let result = users;
        
        // Pending = semua mahasiswa yang belum disetujui admin/KPU. Dulu hanya yang mengisi "Catatan Kepengurusan" (kolom opsional),
        // sehingga mayoritas pendaftar baru tidak pernah muncul di tab ini.
        if (activeTab === 'Pending') result = result.filter(u => u.role_global === 'mahasiswa' && !u.isVerifiedStudent);
        else if (activeTab === 'Admin') result = result.filter(u => u.role_global === 'admin');
        else if (activeTab !== 'Semua') result = result.filter(u => u.assignments?.some(a => a.type === activeTab.toLowerCase()));

        if (searchTerm.trim()) {
            const lower = searchTerm.trim().toLowerCase();
            result = result.filter(u => 
                (u.namaTampilan || '').toLowerCase().includes(lower) || 
                (u.email || '').toLowerCase().includes(lower) || 
                String(u.nim || '').toLowerCase().includes(lower)
            );
        }

        result = [...result].sort((a, b) => {
            if (sortConfig.key === 'createdAt') {   // Timestamp Firestore: bandingkan detik, bukan teks
                const ta = (a.createdAt && (a.createdAt.seconds ?? Date.parse(a.createdAt) / 1000)) || 0;
                const tb = (b.createdAt && (b.createdAt.seconds ?? Date.parse(b.createdAt) / 1000)) || 0;
                return sortConfig.direction === 'asc' ? ta - tb : tb - ta;
            }
            const valA = (a[sortConfig.key] || '').toString().toLowerCase();
            const valB = (b[sortConfig.key] || '').toString().toLowerCase();
            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
        return result;
    }, [users, activeTab, searchTerm, sortConfig]);

    const paginatedUsers = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return processedUsers.slice(start, start + ITEMS_PER_PAGE);
    }, [currentPage, processedUsers]);

    const totalPages = Math.ceil(processedUsers.length / ITEMS_PER_PAGE);

    // PERBAIKAN (audit menyeluruh 2026-07-30): currentPage sebelumnya hanya direset ke 1
    // lewat handler search/tab. Kalau jumlah hasil filter berkurang karena aksi LAIN
    // (hapus user, cabut jabatan, dll) sementara admin sedang di halaman terakhir,
    // currentPage bisa jadi out-of-range -> tabel tampak kosong padahal datanya ada
    // di halaman sebelumnya, dan kontrol paginasi ikut hilang karena totalPages <= 1.
    useEffect(() => {
        setCurrentPage(prev => (prev > totalPages ? Math.max(1, totalPages) : prev));
    }, [totalPages]);

    // --- ACTIONS ---
    const handleOpenEdit = (user) => {
        setEditForm({ 
            id: user.id, 
            namaTampilan: user.namaTampilan || '', 
            nim: user.nim || '', 
            email: user.email || '',
            prodi: canonicalProdiName(user.prodi || user.programStudi)
        });
        setIsEditModalOpen(true);
    };

    const handleSaveProfile = async (e) => {
        if (e) e.preventDefault();
        if (isSaving) return;
        // Bersihkan isian dulu: dulu nama berisi spasi saja lolos, dan spasi di awal/akhir ikut tersimpan.
        const namaTampilan = cleanName(editForm.namaTampilan);
        const nim = cleanNim(editForm.nim);
        const prodi = canonicalProdiName(cleanName(editForm.prodi));
        if (!namaTampilan) return showToast("Nama tidak boleh kosong", "error");
        const asal = users.find(u => u.id === editForm.id);
        // NIM lama yang tidak diubah tidak divalidasi ulang, supaya data lama tetap bisa diperbaiki namanya. Kosong = akun non-mahasiswa.
        if (nim && nim !== String((asal && asal.nim) || '')) {
            const nimError = validateField('nim', { nim });
            if (nimError) return showToast(nimError, "error");
        }
        setIsSaving(true);
        try {
            const userRef = doc(db, 'users', editForm.id);
            await updateDoc(userRef, { namaTampilan, nim, prodi });
            // Direktori nama (pilih anggota) ikut berubah; fungsi ini tidak pernah melempar.
            if (!asal || asal.namaTampilan !== namaTampilan) await writeDirectoryEntry(editForm.id, namaTampilan);
            setUsers(prev => prev.map(u => u.id === editForm.id ? { ...u, namaTampilan, nim, prodi } : u));
            showToast("Profil berhasil diperbarui");
            setIsEditModalOpen(false);
        } catch (error) {
            console.error(error);
            showToast("Gagal memperbarui profil", "error");
        } finally {
            setIsSaving(false);
        }
    };

    const handleOpenAssign = (mode, user = null) => {
        setAssignMode(mode);
        setAssignTarget(mode === 'single' ? user : null);
        setAssignForm({ orgId: '', division: '', position: '', period: periodeBawaan });
        setIsAssignModalOpen(true);
    };

    const handleSaveRole = async () => {
        const period = (assignForm.period || '').trim();
        if (!assignForm.orgId || !assignForm.division || !assignForm.position || !period) return showToast("Lengkapi periode, organisasi, divisi, dan jabatan", "error");
        
        setIsSaving(true);
        try {
            const orgData = masterOrg[assignForm.orgId];
            const newRole = {
                entity_id: assignForm.orgId, entity_name: orgData.name, type: orgData.type,
                division: assignForm.division, position: assignForm.position, period, assignedAt: new Date().toISOString()
            };

            const batch = writeBatch(db);
            const targetIds = assignMode === 'single' ? [assignTarget.id] : Array.from(selectedIds);
            const updatedUserMaps = [];
            const skippedProtected = [];

            targetIds.forEach(uid => {
                const u = users.find(x => x.id === uid);
                if (!u) return;   // sudah dihapus sementara masih terpilih
                // Master/KPU: peran sistemnya tidak boleh tertimpa role_global:'admin' (lihat utils/roleSafety.ts).
                if (isProtectedRole(u.role_global)) { skippedProtected.push(u.namaTampilan || u.email || uid); return; }
                const currentAssignments = u.assignments || [];
                const isDuplicate = currentAssignments.some(a => 
                    a.entity_id === newRole.entity_id && a.division === newRole.division && a.position === newRole.position
                );

                if (!isDuplicate) {
                    const updatedAssignments = [...currentAssignments, newRole];
                    // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): field baru
                    // `assignedEntityIds` (array of string entity_id, BUKAN array of map --
                    // sama seperti pola panitiaVotingEventIds di E-Voting) disinkronkan di sini
                    // supaya firestore.rules bisa memvalidasi "admin organisasi APA" lewat
                    // isAdminOfEntity(), bukan cuma isAdmin() global yang sebelumnya berarti
                    // admin organisasi mana pun bisa baca/tulis dokumen internal organisasi lain.
                    const currentEntityIds = u.assignedEntityIds || [];
                    const updatedEntityIds = currentEntityIds.includes(newRole.entity_id)
                        ? currentEntityIds
                        : [...currentEntityIds, newRole.entity_id];
                    batch.update(doc(db, 'users', uid), {
                        role_global: 'admin', assignments: updatedAssignments, isVerifiedStudent: true,
                        assignedEntityIds: updatedEntityIds
                    });
                    updatedUserMaps.push({ id: uid, assignments: updatedAssignments, assignedEntityIds: updatedEntityIds });
                }
            });

            if (updatedUserMaps.length === 0 && skippedProtected.length === 0) {
                return showToast("Pengguna terpilih sudah memegang jabatan ini.", "error");
            }
            if (updatedUserMaps.length > 0) await batch.commit();
            setUsers(prev => prev.map(u => {
                const update = updatedUserMaps.find(up => up.id === u.id);
                return update ? { ...u, role_global: 'admin', isVerifiedStudent: true, assignments: update.assignments, assignedEntityIds: update.assignedEntityIds } : u;
            }));
            if (skippedProtected.length > 0) {
                showToast(`${updatedUserMaps.length > 0 ? 'Sebagian diberikan. ' : ''}Dilewati karena Master/KPU (perannya tidak boleh ditimpa): ${skippedProtected.join(', ')}`, updatedUserMaps.length > 0 ? 'success' : 'error');
            } else {
                showToast("Jabatan berhasil diberikan!");
            }
            setIsAssignModalOpen(false);
            setSelectedIds(new Set());
        } catch (error) { console.error(error); showToast("Gagal menyimpan", "error"); } finally { setIsSaving(false); }
    };

    const handleRemoveRole = async (userId, idx) => {
        const namaJabatan = users.find(u => u.id === userId)?.assignments?.[idx]?.position;
        if(!await confirmAsync(`Cabut jabatan${namaJabatan ? ` "${namaJabatan}"` : ' ini'}?`, { danger: true, confirmLabel: 'Ya, Cabut' })) return;
        try {
            const target = users.find(u => u.id === userId);
            // Jabatan KPU (panitia_voting) disinkronkan ke panitiaVotingEventIds oleh Master E-Voting; mencabutnya dari sini akan
            // meninggalkan delegasi yang tidak sinkron. Arahkan ke menu yang benar, jangan ubah apa pun.
            if (isKpuAssignment(target.assignments[idx])) {
                return showToast("Jabatan KPU dicabut lewat menu Master E-Voting, bukan di sini.", "error");
            }
            const newAssigns = [...target.assignments];
            newAssigns.splice(idx, 1);
            // Master/KPU: peran sistemnya dipertahankan; hanya daftar jabatan yang berubah.
            const newRoleGlobal = roleAfterRemoval(target.role_global, newAssigns.length);
            // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): recompute `assignedEntityIds`
            // dari assignments yang TERSISA -- kalau org yang dicabut ini masih punya assignment
            // lain (mis. jabatan lain di organisasi sama), entity_id itu tetap dipertahankan;
            // kalau tidak ada assignment lain ke organisasi itu, entity_id-nya ikut dicabut.
            const newEntityIds = Array.from(new Set(newAssigns.map(a => a.entity_id)));
            // Jabatan yang dicabut dicatat ke riwayat (tampil di profil orang itu), bukan hilang begitu saja.
            const riwayatBaru = [...(Array.isArray(target.riwayat_jabatan) ? target.riwayat_jabatan : []), keRiwayat(target.assignments[idx], 'dicabut', new Date().toISOString())];
            await updateDoc(doc(db, 'users', userId), { assignments: newAssigns, role_global: newRoleGlobal, assignedEntityIds: newEntityIds, riwayat_jabatan: riwayatBaru });
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, assignments: newAssigns, role_global: newRoleGlobal, assignedEntityIds: newEntityIds, riwayat_jabatan: riwayatBaru } : u));
            showToast("Jabatan dicabut");
        } catch (e) { console.error(e); showToast("Gagal mencabut jabatan", "error"); }
    };

    const handleDeleteUser = async () => {
        if (isSaving) return;
        setIsSaving(true);
        try {
            await deleteDoc(doc(db, 'users', confirmModal.userId));
            try { await deleteDoc(doc(db, 'users_directory', confirmModal.userId)); } catch (dirError) { /* direktori nama: bukan jalur kritis */ }
            // Akun login tidak bisa dihapus dari browser: catat di antrean agar skrip admin menghapusnya (email lalu bebas dipakai mendaftar lagi).
            let diantrekan = true;
            try {
                const target = users.find(u => u.id === confirmModal.userId);
                await setDoc(doc(db, 'auth_cleanup_queue', confirmModal.userId), {
                    uid: confirmModal.userId, email: (target && target.email) || '', namaTampilan: confirmModal.name || '',
                    requestedAt: serverTimestamp(), requestedBy: auth.currentUser ? auth.currentUser.uid : ''
                });
                setQueueCount(c => (c === null ? c : c + 1));
            } catch (queueError) { diantrekan = false; console.warn('Antrean hapus akun gagal dicatat:', queueError && queueError.code); }
            setUsers(prev => prev.filter(u => u.id !== confirmModal.userId));
            setSelectedIds(prev => { const next = new Set(prev); next.delete(confirmModal.userId); return next; });
            setDetailUser(prev => (prev && prev.id === confirmModal.userId ? null : prev));
            showToast(diantrekan ? "Profil dihapus. Akun login masuk antrean pembersihan." : "Profil dihapus (akun login tetap ada di Authentication)");
            setConfirmModal(null);
        } catch (e) { console.error(e); showToast("Gagal menghapus pengguna", "error"); } finally { setIsSaving(false); }
    };

    const handleResetPass = async (email) => {
        if (!email) return showToast("Pengguna ini tidak punya email terdaftar", "error");
        if (!await confirmAsync(`Kirim tautan reset password ke ${email}?`, { confirmLabel: 'Ya, Kirim' })) return;
        try { await sendPasswordResetEmail(auth, email); showToast(`Link reset terkirim ke ${email}`); } 
        catch (e) { console.error(e); showToast("Gagal mengirim tautan reset", "error"); }
    };

    const handleManualVerify = async (user) => {
        if (!await confirmAsync(`Setujui ${user.namaTampilan} sebagai mahasiswa terverifikasi? Mahasiswa ini akan mendapat akses penuh ke dashboard dan dapat masuk DPT/hak pilih. Ini TIDAK memverifikasi email-nya (itu dilakukan mahasiswa sendiri lewat tautan di email).`)) return;
        try {
            await updateDoc(doc(db, 'users', user.id), { isVerifiedStudent: true });
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isVerifiedStudent: true } : u));
            showToast("Mahasiswa berhasil disetujui.");
        } catch (error) { console.error(error); showToast("Gagal menyetujui pengguna", "error"); }
    };

    // Hanya baris di halaman ini yang berubah; pilihan di halaman lain tidak boleh ikut hilang.
    const toggleSelectAll = (e) => {
        const next = new Set(selectedIds);
        paginatedUsers.forEach(u => { if (e.target.checked) next.add(u.id); else next.delete(u.id); });
        setSelectedIds(next);
    };
    const toggleSelectUser = (id) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
        setSelectedIds(newSet);
    };

    const detailUserLive = detailUser ? (users.find(u => u.id === detailUser.id) || detailUser) : null;
    const assignBlocked = assignMode === 'single' && assignTarget && isProtectedRole(assignTarget.role_global);

    // --- RENDER ---
    return (
        <div className="user-mgmt-container">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            
            {/* DRAWER */}
            {detailUserLive && (
                <UserDetailDrawer user={detailUserLive} auditLogs={userAuditLogs} logsError={auditLogsError} onClose={closeDetail} />
            )}

            <div className="page-header">
                <div>
                    <h1 className="page-title">Manajemen Pengguna</h1>
                    <p className="page-subtitle">Kelola akses, verifikasi mahasiswa, dan struktur organisasi.</p>
                </div>
            </div>

            {/* CONTROL BAR */}
            <div className="controls-card">
                <div className="control-row">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon"/>
                        <input maxLength={300} aria-label="Cari pengguna" placeholder="Cari berdasarkan Nama, Email, atau NIM..." value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} />
                    </div>
                    <div className="tabs-wrapper">
                        {['Semua', 'Pending', 'Admin', 'Eksekutif', 'Legislatif', 'Yudikatif', 'UKM', 'HIMA'].map(tab => (
                            <button key={tab} type="button" aria-pressed={activeTab === tab} className={`tab-pill ${activeTab === tab ? 'active' : ''}`} onClick={() => {setActiveTab(tab); setCurrentPage(1);}}>
                                {tab}{tab === 'Pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {activeTab === 'Pending' && (
                <div className="controls-card" data-testid="pending-help" style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#334155' }}>
                    <strong>Cara memakai tab ini.</strong> Berisi mahasiswa yang belum Anda setujui. Ada <em>dua</em> hal terpisah:
                    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        <li><strong>Email terverifikasi</strong>: dilakukan mahasiswa sendiri lewat tautan di email. Halaman ini tidak bisa melihatnya (hanya Firebase Authentication yang tahu). Mahasiswa yang emailnya belum terverifikasi tidak bisa login; mereka punya tombol <em>Kirim ulang email verifikasi</em> di halaman Login.</li>
                        <li><strong>Disetujui</strong> (tombol centang hijau): Anda mengesahkan bahwa ia mahasiswa sah (cocokkan NIM/nama). Setelah itu ia mendapat akses penuh dan masuk daftar pemilih.</li>
                    </ul>
                    Email gagal sampai ke banyak orang? Pakai <code>scripts/auth-email-status.js</code> (lihat status per akun, cetak tautan verifikasi untuk dikirim lewat WhatsApp). Akun yang tidak pernah diverifikasi dibersihkan dengan <code>scripts/auth-cleanup-unverified.js</code> (±{UNVERIFIED_RETENTION_DAYS} hari).
                </div>
            )}

            {/* BULK FLOATING BAR */}
            {selectedIds.size > 0 && (
                <div className="bulk-bar">
                    <div className="bulk-count"><CheckCircle size={18}/> {selectedIds.size} Data Terpilih</div>
                    <div className="bulk-btns">
                        <button className="btn-bulk ghost" onClick={() => setSelectedIds(new Set())}>Batalkan</button>
                        <button className="btn-bulk primary" onClick={() => handleOpenAssign('bulk')}><UserCog size={16}/> Tetapkan Jabatan Massal</button>
                    </div>
                </div>
            )}

            {!loading && (
                <p className="result-count" role="status" aria-live="polite">
                    {processedUsers.length === users.length ? `${users.length} pengguna` : `${processedUsers.length} dari ${users.length} pengguna`}
                </p>
            )}

            {/* DATA TABLE */}
            <div className="table-container">
                {loading ? <div className="loading-box"><Loader2 className="spin" size={32}/> Memuat Data Pengguna...</div> : (
                    <table className="modern-table">
                        <thead>
                            <tr>
                                <th style={{width: 48}}><input type="checkbox" className="custom-checkbox" aria-label="Pilih semua pengguna di halaman ini" onChange={toggleSelectAll} checked={paginatedUsers.length > 0 && paginatedUsers.every(u => selectedIds.has(u.id))}/></th>
                                <th style={{width: '35%'}} aria-sort={sortConfig.key === 'namaTampilan' ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
                                    <button type="button" className="th-content th-sort" onClick={() => setSortConfig({key: 'namaTampilan', direction: sortConfig.key === 'namaTampilan' && sortConfig.direction === 'asc' ? 'desc' : 'asc'})}>Identitas Pengguna <ChevronsUpDown size={14}/></button>
                                </th>
                                <th style={{width: '20%'}}>Status Akses</th>
                                <th style={{width: '25%'}}>Penugasan (Role)</th>
                                <th style={{textAlign: 'right', width: '20%'}}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedUsers.length > 0 ? paginatedUsers.map(user => (
                                <tr key={user.id} className={selectedIds.has(user.id) ? 'selected' : ''}>
                                    <td><input type="checkbox" className="custom-checkbox" aria-label={`Pilih ${user.namaTampilan || user.email || 'pengguna'}`} checked={selectedIds.has(user.id)} onChange={() => toggleSelectUser(user.id)}/></td>
                                    <td>
                                        <div className="user-cell" role="button" tabIndex={0} aria-label={`Lihat detail ${user.namaTampilan || user.email || 'pengguna'}`} onClick={() => setDetailUser(user)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDetailUser(user); } }}>
                                            <div className="avatar">
                                                {user.foto ? <img loading="lazy" decoding="async" src={user.foto} alt=""/> : user.namaTampilan?.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="user-info-group">
                                                <div className="name">{user.namaTampilan}</div>
                                                <div className="meta">{user.nim || 'NIM Kosong'} &bull; {user.email} &bull; daftar {parseDate(user.createdAt)}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="status-cell">
                                            <span className={`badge ${user.role_global}`}>{roleLabel(user.role_global)}</span>
                                            
                                            {!user.isVerifiedStudent && user.role_global === 'mahasiswa' && (
                                                <span className="badge-warning" title="Belum disetujui admin/KPU sebagai mahasiswa (terpisah dari verifikasi email)"><ShieldAlert size={10}/> Belum disetujui</span>
                                            )}
                                            {!user.isVerifiedStudent && user.role_global === 'mahasiswa' && ageDays(user) > UNVERIFIED_RETENTION_DAYS && (
                                                <span className="badge-warning" title={`Terdaftar lebih dari ${UNVERIFIED_RETENTION_DAYS} hari tetapi belum disetujui. Bila emailnya tidak pernah diverifikasi, akun ini kandidat dibersihkan (scripts/auth-cleanup-unverified.js).`}><Calendar size={10}/> &gt;{UNVERIFIED_RETENTION_DAYS} hari</span>
                                            )}
                                            {user.verifikasiEmail && user.verifikasiEmail.terkirim === false && (
                                                <span className="badge-warning" title={`Browser pendaftar gagal mengirim email verifikasi (${user.verifikasiEmail.kode || 'tanpa kode'}). Minta mahasiswa memakai "Kirim ulang email verifikasi" di halaman Login.`}><Mail size={10}/> Email gagal dikirim</span>
                                            )}

                                            {user.registration_note && (
                                                <div className="note-badge" title={user.registration_note}>
                                                    <MessageSquare size={12}/> Request Jabatan
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="roles-cell">
                                            {user.assignments?.length > 0 ? user.assignments.map((role, idx) => (
                                                <span key={idx} className="role-tag">
                                                    <span className="truncate" title={`${role.entity_name} - ${role.position}`}>{role.entity_name} ({role.position})</span>
                                                    <button onClick={() => handleRemoveRole(user.id, idx)} title="Cabut Jabatan" aria-label={`Cabut jabatan ${role.position || ''} ${role.entity_name || ''}`.trim()}><X size={12}/></button>
                                                </span>
                                            )) : <span style={{color:'#94a3b8', fontSize:'0.8rem', fontStyle:'italic'}}>-</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="action-cell">
                                            {(!user.isVerifiedStudent && user.role_global === 'mahasiswa') && (
                                                <button className="btn-icon success" title="Setujui sebagai mahasiswa" aria-label={`Setujui ${user.namaTampilan || 'pengguna'} sebagai mahasiswa`} onClick={() => handleManualVerify(user)}>
                                                    <CheckCircle size={16}/>
                                                </button>
                                            )}
                                            <button className="btn-icon primary-light" title="Atur Jabatan" aria-label={`Atur jabatan ${user.namaTampilan || 'pengguna'}`} onClick={() => handleOpenAssign('single', user)}><Shield size={16}/></button>
                                            <button className="btn-icon" title="Edit Profil" aria-label={`Edit profil ${user.namaTampilan || 'pengguna'}`} onClick={() => handleOpenEdit(user)}><Pencil size={16}/></button>
                                            
                                            <ActionMenu label={`Opsi lainnya untuk ${user.namaTampilan || 'pengguna'}`}>
                                                <button role="menuitem" onClick={() => handleResetPass(user.email)}><KeyRound size={14}/> Kirim Reset Password</button>
                                                <button role="menuitem" className="danger" onClick={() => setConfirmModal({userId: user.id, name: user.namaTampilan})}><Trash2 size={14}/> Hapus Pengguna</button>
                                            </ActionMenu>
                                        </div>
                                    </td>
                                </tr>
                            )) : <tr><td colSpan="5" className="empty-row"><Search size={32} style={{opacity:0.2, marginBottom:10}}/><br/>Tidak ada data pengguna ditemukan.</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            {/* PAGINATION */}
            {!loading && totalPages > 1 && (
                <div className="pagination-bar">
                    <span>Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong> &bull; {processedUsers.length} pengguna</span>
                    <div className="page-btns">
                        <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16}/> Sebelumnya</button>
                        <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Selanjutnya <ChevronRight size={16}/></button>
                    </div>
                </div>
            )}

            {/* Alat pemeliharaan: jarang dipakai, jadi tidak ditaruh sebagai tombol utama di kepala halaman. */}
            {!loading && (
                <details className="maint-tools">
                    <summary>Alat pemeliharaan (Master)</summary>
                    <p>Hitung ulang field <code>assignedEntityIds</code> semua pengguna dari jabatan yang sudah ada. Hanya perlu bila akses admin suatu organisasi tidak sesuai dengan jabatannya. Aman dijalankan berkali-kali.</p>
                    {queueCount !== null && (
                        <p><strong>Antrean hapus akun login:</strong> {queueCount} akun{queueCount > 0 ? <> menunggu. Jalankan <code>node auth-process-delete-queue.js --yes</code> di folder <code>scripts</code> untuk menghapusnya.</> : '. Tidak ada yang menunggu.'}</p>
                    )}
                    <button type="button" className="btn-maint" onClick={handleBackfillAssignedEntityIds} disabled={isBackfillingEntityIds}>
                        {isBackfillingEntityIds ? 'Menyinkronkan...' : 'Sinkronkan ulang akses organisasi'}
                    </button>
                </details>
            )}

            {/* --- MODAL EDIT PROFILE (MODERN) --- */}
            {isEditModalOpen && (
                <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving) closeEditModal(); }}>
                    <div className="modal-content" role="dialog" aria-modal="true" aria-label="Edit profil pengguna">
                        <div className="modal-header">
                            <div>
                                <h3>Edit Profil Pengguna</h3>
                                <p>Perbarui identitas dasar pengguna.</p>
                            </div>
                            <button aria-label="Tutup" className="btn-close-modal" onClick={() => setIsEditModalOpen(false)}><X size={20}/></button>
                        </div>
                        <form id="um-edit-form" className="modal-body" onSubmit={handleSaveProfile} noValidate>
                            <div className="input-group-modern">
                                <label htmlFor="um-edit-nama">Nama Lengkap</label>
                                <div className="input-with-icon">
                                    <User size={18} className="icon"/>
                                    <input id="um-edit-nama" maxLength={120} value={editForm.namaTampilan} onChange={(e) => setEditForm({...editForm, namaTampilan: e.target.value})} placeholder="Nama Sesuai KTP/KTM" />
                                </div>
                            </div>
                            <div className="input-group-modern">
                                <label htmlFor="um-edit-nim">Nomor Induk Mahasiswa (NIM)</label>
                                <div className="input-with-icon">
                                    <Hash size={18} className="icon"/>
                                    <input id="um-edit-nim" maxLength={30} value={editForm.nim} onChange={(e) => setEditForm({...editForm, nim: e.target.value})} placeholder="Contoh: 01200..." />
                                </div>
                            </div>
                            <div className="input-group-modern">
                                <label htmlFor="um-edit-prodi">Program Studi</label>
                                <div className="input-with-icon">
                                    <GraduationCap size={18} className="icon"/>
                                    <input maxLength={300} 
                                        id="um-edit-prodi" value={editForm.prodi} 
                                        onChange={(e) => setEditForm({...editForm, prodi: e.target.value})} 
                                        placeholder="Contoh: Elektronika Instrumentasi" 
                                    />
                                </div>
                            </div>
                            <div className="input-group-modern disabled">
                                <label htmlFor="um-edit-email">Email Terdaftar</label>
                                <div className="input-with-icon">
                                    <Mail size={18} className="icon"/>
                                    <input id="um-edit-email" maxLength={300} value={editForm.email} disabled />
                                </div>
                                <span className="helper-text">Email digunakan untuk login dan tidak dapat diubah di sini.</span>
                            </div>
                        </form>
                        <div className="modal-footer">
                            <button type="button" className="btn-sec" onClick={() => setIsEditModalOpen(false)}>Batal</button>
                            <button type="submit" form="um-edit-form" className="btn-pri" disabled={isSaving}>
                                {isSaving ? <><Loader2 className="spin" size={16}/> Menyimpan...</> : <><Save size={16}/> Simpan Perubahan</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL ASSIGN ROLE (MODERN) --- */}
            {isAssignModalOpen && (
                <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !isSaving) closeAssignModal(); }}>
                    <div className="modal-content" role="dialog" aria-modal="true" aria-label="Tetapkan jabatan">
                        <div className="modal-header">
                            <div>
                                <h3>{assignMode === 'bulk' ? `Penugasan Massal` : 'Tetapkan Jabatan'}</h3>
                                <p>{assignMode === 'bulk' ? `${selectedIds.size} Pengguna terpilih.` : 'Atur peran dan divisi pengguna di dalam sistem.'}</p>
                            </div>
                            <button aria-label="Tutup" className="btn-close-modal" onClick={() => setIsAssignModalOpen(false)}><X size={20}/></button>
                        </div>
                        <div className="modal-body">
                            {assignMode === 'single' && assignTarget && (
                                <div className="user-summ-box">
                                    <div className="user-summ-header">
                                        <div className="user-summ-avatar">
                                            {(assignTarget.namaTampilan || '?').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="user-summ-info">
                                            <strong>{assignTarget.namaTampilan}</strong>
                                            <span>{assignTarget.email}</span>
                                        </div>
                                    </div>
                                    {assignTarget.registration_note && (
                                        <div className="user-note"><MessageSquare size={14}/> <span><strong>Request:</strong> {assignTarget.registration_note}</span></div>
                                    )}
                                    {assignBlocked && (
                                        <div className="user-note"><ShieldAlert size={14}/> <span>Akun ini berperan {roleLabel(assignTarget.role_global)}. Jabatan organisasi tidak dapat ditetapkan di sini agar perannya tidak tertimpa; delegasi KPU diatur lewat menu Master E-Voting.</span></div>
                                    )}
                                </div>
                            )}

                            <div className="form-grid-2">
                                <div className="input-group-modern">
                                    <label htmlFor="um-assign-period">Periode Jabatan</label>
                                    <div className="input-with-icon">
                                        <Calendar size={18} className="icon"/>
                                        <input id="um-assign-period" maxLength={30} value={assignForm.period} onChange={(e) => setAssignForm({...assignForm, period: e.target.value})} placeholder={`Contoh: ${periodeBawaan}`}/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label htmlFor="um-assign-org">Pilih Entitas Organisasi</label>
                                    <div className="input-with-icon">
                                        <Building2 size={18} className="icon"/>
                                        <select id="um-assign-org" value={assignForm.orgId} onChange={(e) => setAssignForm({...assignForm, orgId: e.target.value, division: '', position: ''})}>
                                            <option value="">-- Pilih Organisasi --</option>
                                            {Object.values(masterOrg).map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label htmlFor="um-assign-div">Pilih Divisi / Kementerian</label>
                                    <div className="input-with-icon">
                                        <Users size={18} className="icon"/>
                                        <select id="um-assign-div" value={assignForm.division} onChange={(e) => setAssignForm({...assignForm, division: e.target.value})} disabled={!assignForm.orgId}>
                                            <option value="">-- Pilih Divisi --</option>
                                            {assignForm.orgId && masterOrg[assignForm.orgId]?.divisions?.map((d, i) => <option key={i} value={d}>{d}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label htmlFor="um-assign-pos">Pilih Tingkat Jabatan</label>
                                    <div className="input-with-icon">
                                        <Briefcase size={18} className="icon"/>
                                        <select id="um-assign-pos" value={assignForm.position} onChange={(e) => setAssignForm({...assignForm, position: e.target.value})} disabled={!assignForm.orgId}>
                                            <option value="">-- Pilih Jabatan --</option>
                                            {assignForm.orgId && masterOrg[assignForm.orgId]?.positions?.map((p, i) => <option key={i} value={p}>{p}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-sec" onClick={() => setIsAssignModalOpen(false)}>Batal</button>
                            <button className="btn-pri" onClick={handleSaveRole} disabled={isSaving || assignBlocked}>
                                {isSaving ? <><Loader2 className="spin" size={16}/> Memproses...</> : <><UserCog size={16}/> Tetapkan Jabatan</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL CONFIRM DELETE (MODERN ALERT) --- */}
            <ConfirmDialog
                open={!!confirmModal}
                title="Hapus Pengguna Permanen?"
                message={confirmModal && (
                    <>Hapus profil <strong>{confirmModal.name}</strong> (nama, NIM, jabatan, status persetujuan)? Tindakan ini tidak dapat dibatalkan.
                        <br /><br />Catatan: <strong>akun login (email + password) belum ikut terhapus</strong> karena tidak bisa dihapus dari browser. Akun itu dicatat di antrean pembersihan; setelah skrip <code>scripts/auth-process-delete-queue.js</code> dijalankan admin, emailnya bebas dipakai mendaftar baru. Sebelum itu, bila mahasiswa ini login lagi, ia diminta mendaftar ulang dengan email dan password yang sama untuk membuat profilnya kembali.</>
                )}
                confirmLabel="Ya, Hapus Sekarang"
                cancelLabel="Batalkan"
                danger
                isProcessing={isSaving}
                onCancel={() => setConfirmModal(null)}
                onConfirm={handleDeleteUser}
            />
        </div>
    );
};

// --- CSS STYLES (ENHANCED MODERN UI) ---

export default UserManagement;