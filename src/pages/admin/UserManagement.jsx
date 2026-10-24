import React, { useState, useEffect, useMemo } from 'react';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, getDocs, doc, getDoc, updateDoc, deleteDoc, query, where, orderBy, limit, writeBatch } from 'firebase/firestore';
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

const ITEMS_PER_PAGE = 10;

// --- HELPER: DATE PARSER ---
const parseDate = (dateVal) => {
    if (!dateVal) return '-';
    if (dateVal.seconds) return new Date(dateVal.seconds * 1000).toLocaleDateString('id-ID');
    return new Date(dateVal).toLocaleDateString('id-ID');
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

// --- 2. COMPONENT: SIDE DRAWER (DETAIL & LOGS) ---
const UserDetailDrawer = ({ user, onClose, auditLogs }) => {
    if (!user) return null;
    return (
        <>
            <div className="drawer-overlay" onClick={onClose} />
            <div className="drawer-panel">
                <div className="drawer-header">
                    <h3>Detail Pengguna</h3>
                    <button onClick={onClose} className="close-btn"><X size={20}/></button>
                </div>
                <div className="drawer-body">
                    
                    {/* Profil Header */}
                    <div className="drawer-profile">
                        <div className="drawer-avatar-lg">
                            {user.foto ? (
                                <img src={user.foto} alt="Profile" />
                            ) : (
                                <span>{user.namaTampilan?.charAt(0).toUpperCase()}</span>
                            )}
                        </div>
                        <div className="drawer-profile-info">
                            <h4>{user.namaTampilan}</h4>
                            <p>{user.email}</p>
                            <div className="badge-container">
                                <span className={`status-pill ${user.role_global}`}>
                                    {user.role_global === 'master' ? 'Master Admin' : (user.role_global === 'admin' ? 'Administrator' : 'Mahasiswa')}
                                </span>
                                {user.isVerifiedStudent ? (
                                    <span className="status-pill verified"><ShieldCheck size={12}/> Verified</span>
                                ) : (
                                    <span className="status-pill pending"><ShieldAlert size={12}/> Unverified</span>
                                )}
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
                                <span>Tanggal Terdaftar</span>
                                <strong>{parseDate(user.createdAt)}</strong>
                            </div>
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
                                            <span className="period-badge">{role.period || '2025/2026'}</span>
                                        </div>
                                        <p className="role-org"><Building2 size={12}/> {role.entity_name}</p>
                                        <p className="role-div">{role.division}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-box">
                                <Users size={24} style={{opacity:0.5, marginBottom:8}}/>
                                <p>User belum ditugaskan dalam struktur organisasi manapun.</p>
                            </div>
                        )}
                    </div>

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
                                    <p>Belum ada rekaman aktivitas.</p>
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
    const [users, setUsers] = useState([]);
    const [masterOrg, setMasterOrg] = useState({});
    const [loading, setLoading] = useState(true);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('Semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [sortConfig, setSortConfig] = useState({ key: 'namaTampilan', direction: 'asc' });
    const [toast, setToast] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);

    const [selectedIds, setSelectedIds] = useState(new Set()); 
    const [detailUser, setDetailUser] = useState(null); 
    const [userAuditLogs, setUserAuditLogs] = useState([]);

    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    
    const [assignMode, setAssignMode] = useState('single'); 
    const [assignForm, setAssignForm] = useState({ orgId: '', division: '', position: '', period: '2025/2026' });
    const [editForm, setEditForm] = useState({ id: '', namaTampilan: '', nim: '', email: '', prodi: '' });
    
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const styleSheet = document.createElement("style");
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
                if (masterSnap.exists()) setMasterOrg(masterSnap.data().entities);
            } catch (error) {
                console.error("Error:", error);
                showToast("Gagal memuat data", "error");
            } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    useEffect(() => {
        if (detailUser) {
            const fetchLogs = async () => {
                try {
                    const q = query(collection(db, 'histori'), where('email', '==', detailUser.email), orderBy('timestamp', 'desc'), limit(5));
                    const snap = await getDocs(q);
                    setUserAuditLogs(snap.docs.map(d => d.data()));
                } catch (e) { console.error(e); }
            };
            fetchLogs();
        }
    }, [detailUser]);

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    // BACKFILL SATU KALI (2026-07-30, audit menyeluruh): field baru `assignedEntityIds`
    // (dipakai firestore.rules lewat isAdminOfEntity() untuk scoping "admin organisasi MANA")
    // baru mulai disinkronkan handleSaveRole/handleRemoveRole SEJAK perbaikan ini -- admin yang
    // jabatannya sudah ada SEBELUM perbaikan ini belum punya field itu sama sekali. WAJIB
    // dijalankan SEBELUM rules baru di-deploy, supaya admin BEM Pusat/DPM yang sudah ada tidak
    // mendadak kehilangan akses dokumen internal/aset/berita/anggaran/RKT. Aman dijalankan
    // berkali-kali (idempotent -- menghitung ulang dari assignments yang ada, bukan menambah).
    const [isBackfillingEntityIds, setIsBackfillingEntityIds] = useState(false);
    const handleBackfillAssignedEntityIds = async () => {
        if (!window.confirm('Sinkronkan ulang field assignedEntityIds untuk SEMUA pengguna berdasarkan assignments yang sudah ada? Wajib dijalankan sebelum rules keamanan terbaru aktif. Aman dijalankan berkali-kali. Lanjutkan?')) return;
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

    const processedUsers = useMemo(() => {
        let result = users;
        
        if (activeTab === 'Pending') result = result.filter(u => u.role_global === 'mahasiswa' && u.registration_note);
        else if (activeTab === 'Admin') result = result.filter(u => u.role_global === 'admin');
        else if (activeTab !== 'Semua') result = result.filter(u => u.assignments?.some(a => a.type === activeTab.toLowerCase()));

        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            result = result.filter(u => 
                (u.namaTampilan || '').toLowerCase().includes(lower) || 
                (u.email || '').toLowerCase().includes(lower) || 
                (u.nim || '').includes(lower)
            );
        }

        result.sort((a, b) => {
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
            namaTampilan: user.namaTampilan, 
            nim: user.nim || '', 
            email: user.email,
            prodi: user.prodi || '' // <-- TAMBAHKAN INI
        });
        setIsEditModalOpen(true);
    };

    const handleSaveProfile = async () => {
        if (!editForm.namaTampilan) return showToast("Nama tidak boleh kosong", "error");
        setIsSaving(true);
        try {
            const userRef = doc(db, 'users', editForm.id);
            
            // 1. Tambahkan prodi di updateDoc (Firestore)
            await updateDoc(userRef, { 
                namaTampilan: editForm.namaTampilan, 
                nim: editForm.nim,
                prodi: editForm.prodi 
            });
            
            // 2. Tambahkan prodi di state lokal (agar tabel langsung berubah tanpa refresh)
            setUsers(prev => prev.map(u => u.id === editForm.id ? { 
                ...u, 
                namaTampilan: editForm.namaTampilan, 
                nim: editForm.nim,
                prodi: editForm.prodi 
            } : u));
            
            showToast("Profil berhasil diperbarui");
            setIsEditModalOpen(false);
        } catch (error) { 
            showToast("Gagal update profil", "error"); 
        } finally { 
            setIsSaving(false); 
        }
    };

    const handleOpenAssign = (mode, user = null) => {
        setAssignMode(mode);
        if (mode === 'single') setDetailUser(user);
        setAssignForm({ orgId: '', division: '', position: '', period: '2025/2026' });
        setIsAssignModalOpen(true);
    };

    const handleSaveRole = async () => {
        if (!assignForm.orgId || !assignForm.division || !assignForm.position) return showToast("Data tidak lengkap", "error");
        
        setIsSaving(true);
        try {
            const orgData = masterOrg[assignForm.orgId];
            const newRole = {
                entity_id: assignForm.orgId, entity_name: orgData.name, type: orgData.type,
                division: assignForm.division, position: assignForm.position, period: assignForm.period, assignedAt: new Date().toISOString()
            };

            const batch = writeBatch(db);
            const targetIds = assignMode === 'single' ? [detailUser.id] : Array.from(selectedIds);
            const updatedUserMaps = [];

            targetIds.forEach(uid => {
                const u = users.find(x => x.id === uid);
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

            await batch.commit();
            setUsers(prev => prev.map(u => {
                const update = updatedUserMaps.find(up => up.id === u.id);
                return update ? { ...u, role_global: 'admin', isVerifiedStudent: true, assignments: update.assignments, assignedEntityIds: update.assignedEntityIds } : u;
            }));
            showToast("Jabatan berhasil diberikan!");
            setIsAssignModalOpen(false);
            setSelectedIds(new Set());
        } catch (error) { console.error(error); showToast("Gagal menyimpan", "error"); } finally { setIsSaving(false); }
    };

    const handleRemoveRole = async (userId, idx) => {
        if(!window.confirm("Cabut jabatan ini?")) return;
        try {
            const target = users.find(u => u.id === userId);
            const newAssigns = [...target.assignments];
            newAssigns.splice(idx, 1);
            const newRoleGlobal = newAssigns.length === 0 ? 'mahasiswa' : 'admin';
            // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): recompute `assignedEntityIds`
            // dari assignments yang TERSISA -- kalau org yang dicabut ini masih punya assignment
            // lain (mis. jabatan lain di organisasi sama), entity_id itu tetap dipertahankan;
            // kalau tidak ada assignment lain ke organisasi itu, entity_id-nya ikut dicabut.
            const newEntityIds = Array.from(new Set(newAssigns.map(a => a.entity_id)));
            await updateDoc(doc(db, 'users', userId), { assignments: newAssigns, role_global: newRoleGlobal, assignedEntityIds: newEntityIds });
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, assignments: newAssigns, role_global: newRoleGlobal, assignedEntityIds: newEntityIds } : u));
            showToast("Jabatan dicabut");
        } catch (e) { showToast("Gagal hapus", "error"); }
    };

    const handleDeleteUser = async () => {
        try {
            await deleteDoc(doc(db, 'users', confirmModal.userId));
            setUsers(prev => prev.filter(u => u.id !== confirmModal.userId));
            showToast("User dihapus");
            setConfirmModal(null);
        } catch (e) { showToast("Gagal hapus user", "error"); }
    };

    const handleResetPass = async (email) => {
        try { await sendPasswordResetEmail(auth, email); showToast(`Link reset terkirim ke ${email}`); } 
        catch (e) { showToast("Gagal kirim link", "error"); }
    };

    const handleManualVerify = async (user) => {
        if (!window.confirm(`Verifikasi akun ${user.namaTampilan} secara manual? User akan diizinkan login ke sistem.`)) return;
        try {
            await updateDoc(doc(db, 'users', user.id), { isVerifiedStudent: true });
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isVerifiedStudent: true } : u));
            showToast("User berhasil diverifikasi.");
        } catch (error) { showToast("Gagal memverifikasi", "error"); }
    };

    const toggleSelectAll = (e) => {
        if (e.target.checked) setSelectedIds(new Set(paginatedUsers.map(u => u.id)));
        else setSelectedIds(new Set());
    };
    const toggleSelectUser = (id) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
        setSelectedIds(newSet);
    };

    // --- RENDER ---
    return (
        <div className="user-mgmt-container">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            
            {/* DRAWER */}
            {detailUser && !isAssignModalOpen && (
                <UserDetailDrawer user={detailUser} auditLogs={userAuditLogs} onClose={() => setDetailUser(null)} />
            )}

            <div className="page-header">
                <div>
                    <h1 className="page-title">Manajemen Pengguna</h1>
                    <p className="page-subtitle">Kelola akses, verifikasi mahasiswa, dan struktur organisasi.</p>
                </div>
                <button
                    onClick={handleBackfillAssignedEntityIds}
                    disabled={isBackfillingEntityIds}
                    title="Khusus Master -- sinkronkan field assignedEntityIds dari assignments yang sudah ada. Wajib dijalankan sebelum rules keamanan terbaru (audit 2026-07-30) di-deploy."
                    style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontSize: '0.85rem', fontWeight: 600, cursor: isBackfillingEntityIds ? 'not-allowed' : 'pointer', opacity: isBackfillingEntityIds ? 0.7 : 1 }}
                >
                    {isBackfillingEntityIds ? 'Menyinkronkan...' : 'Backfill assignedEntityIds (Master)'}
                </button>
            </div>

            {/* CONTROL BAR */}
            <div className="controls-card">
                <div className="control-row">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon"/>
                        <input placeholder="Cari berdasarkan Nama, Email, atau NIM..." value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} />
                    </div>
                    <div className="tabs-wrapper">
                        {['Semua', 'Pending', 'Admin', 'Eksekutif', 'Legislatif', 'Yudikatif', 'UKM', 'HIMA'].map(tab => (
                            <button key={tab} className={`tab-pill ${activeTab === tab ? 'active' : ''}`} onClick={() => {setActiveTab(tab); setCurrentPage(1);}}>
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* BULK FLOATING BAR */}
            {selectedIds.size > 0 && (
                <div className="bulk-bar">
                    <div className="bulk-count"><CheckCircle size={18}/> {selectedIds.size} Data Terpilih</div>
                    <div className="bulk-btns">
                        <button className="btn-bulk primary" onClick={() => handleOpenAssign('bulk')}><UserCog size={16}/> Tetapkan Jabatan Massal</button>
                    </div>
                </div>
            )}

            {/* DATA TABLE */}
            <div className="table-container">
                {loading ? <div className="loading-box"><Loader2 className="spin" size={32}/> Memuat Data Pengguna...</div> : (
                    <table className="modern-table">
                        <thead>
                            <tr>
                                <th style={{width: 48}}><input type="checkbox" className="custom-checkbox" onChange={toggleSelectAll} checked={paginatedUsers.length > 0 && paginatedUsers.every(u => selectedIds.has(u.id))}/></th>
                                <th onClick={() => setSortConfig({key: 'namaTampilan', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc'})} style={{cursor: 'pointer', width: '35%'}}>
                                    <div className="th-content">Identitas Pengguna <ChevronsUpDown size={14}/></div>
                                </th>
                                <th style={{width: '20%'}}>Status Akses</th>
                                <th style={{width: '25%'}}>Penugasan (Role)</th>
                                <th style={{textAlign: 'right', width: '20%'}}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedUsers.length > 0 ? paginatedUsers.map(user => (
                                <tr key={user.id} className={selectedIds.has(user.id) ? 'selected' : ''}>
                                    <td><input type="checkbox" className="custom-checkbox" checked={selectedIds.has(user.id)} onChange={() => toggleSelectUser(user.id)}/></td>
                                    <td>
                                        <div className="user-cell" onClick={() => setDetailUser(user)}>
                                            <div className="avatar">
                                                {user.foto ? <img src={user.foto} alt="Ava"/> : user.namaTampilan?.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="user-info-group">
                                                <div className="name">{user.namaTampilan}</div>
                                                <div className="meta">{user.nim || 'NIM Kosong'} &bull; {user.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="status-cell">
                                            <span className={`badge ${user.role_global}`}>{user.role_global}</span>
                                            
                                            {!user.isVerifiedStudent && user.role_global === 'mahasiswa' && (
                                                <span className="badge-warning"><ShieldAlert size={10}/> Belum Diverifikasi</span>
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
                                                    <button onClick={() => handleRemoveRole(user.id, idx)} title="Cabut Jabatan"><X size={10}/></button>
                                                </span>
                                            )) : <span style={{color:'#94a3b8', fontSize:'0.8rem', fontStyle:'italic'}}>-</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="action-cell">
                                            {(!user.isVerifiedStudent && user.role_global === 'mahasiswa') && (
                                                <button className="btn-icon success" title="Verifikasi Akun Secara Manual" onClick={() => handleManualVerify(user)}>
                                                    <CheckCircle size={16}/>
                                                </button>
                                            )}
                                            <button className="btn-icon primary-light" title="Atur Jabatan" onClick={() => handleOpenAssign('single', user)}><Shield size={16}/></button>
                                            <button className="btn-icon" title="Edit Profil" onClick={() => handleOpenEdit(user)}><Pencil size={16}/></button>
                                            
                                            <div className="dropdown-action">
                                                <button className="btn-icon"><MoreHorizontal size={16}/></button>
                                                <div className="dropdown-menu">
                                                    <button onClick={() => handleResetPass(user.email)}><KeyRound size={14}/> Kirim Reset Password</button>
                                                    <button className="danger" onClick={() => setConfirmModal({userId: user.id, name: user.namaTampilan})}><Trash2 size={14}/> Hapus Pengguna</button>
                                                </div>
                                            </div>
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
                    <span>Menampilkan halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong></span>
                    <div className="page-btns">
                        <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}><ChevronLeft size={16}/> Sebelumnya</button>
                        <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Selanjutnya <ChevronRight size={16}/></button>
                    </div>
                </div>
            )}

            {/* --- MODAL EDIT PROFILE (MODERN) --- */}
            {isEditModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <div>
                                <h3>Edit Profil Pengguna</h3>
                                <p>Perbarui identitas dasar pengguna.</p>
                            </div>
                            <button className="btn-close-modal" onClick={() => setIsEditModalOpen(false)}><X size={20}/></button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group-modern">
                                <label>Nama Lengkap</label>
                                <div className="input-with-icon">
                                    <User size={18} className="icon"/>
                                    <input value={editForm.namaTampilan} onChange={(e) => setEditForm({...editForm, namaTampilan: e.target.value})} placeholder="Nama Sesuai KTP/KTM" />
                                </div>
                            </div>
                            <div className="input-group-modern">
                                <label>Nomor Induk Mahasiswa (NIM)</label>
                                <div className="input-with-icon">
                                    <Hash size={18} className="icon"/>
                                    <input value={editForm.nim} onChange={(e) => setEditForm({...editForm, nim: e.target.value})} placeholder="Contoh: 01200..." />
                                </div>
                            </div>
                            <div className="input-group-modern">
                                <label>Program Studi</label>
                                <div className="input-with-icon">
                                    <GraduationCap size={18} className="icon"/>
                                    <input 
                                        value={editForm.prodi} 
                                        onChange={(e) => setEditForm({...editForm, prodi: e.target.value})} 
                                        placeholder="Contoh: Elektronika Instrumentasi" 
                                    />
                                </div>
                            </div>
                            <div className="input-group-modern disabled">
                                <label>Email Terdaftar</label>
                                <div className="input-with-icon">
                                    <Mail size={18} className="icon"/>
                                    <input value={editForm.email} disabled />
                                </div>
                                <span className="helper-text">Email digunakan untuk login dan tidak dapat diubah di sini.</span>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-sec" onClick={() => setIsEditModalOpen(false)}>Batal</button>
                            <button className="btn-pri" onClick={handleSaveProfile} disabled={isSaving}>
                                {isSaving ? <><Loader2 className="spin" size={16}/> Menyimpan...</> : <><Save size={16}/> Simpan Perubahan</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL ASSIGN ROLE (MODERN) --- */}
            {isAssignModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <div>
                                <h3>{assignMode === 'bulk' ? `Penugasan Massal` : 'Tetapkan Jabatan'}</h3>
                                <p>{assignMode === 'bulk' ? `${selectedIds.size} Pengguna terpilih.` : 'Atur peran dan divisi pengguna di dalam sistem.'}</p>
                            </div>
                            <button className="btn-close-modal" onClick={() => setIsAssignModalOpen(false)}><X size={20}/></button>
                        </div>
                        <div className="modal-body">
                            {assignMode === 'single' && detailUser && (
                                <div className="user-summ-box">
                                    <div className="user-summ-header">
                                        <div className="user-summ-avatar">
                                            {detailUser.namaTampilan.charAt(0)}
                                        </div>
                                        <div className="user-summ-info">
                                            <strong>{detailUser.namaTampilan}</strong>
                                            <span>{detailUser.email}</span>
                                        </div>
                                    </div>
                                    {detailUser.registration_note && (
                                        <div className="user-note"><MessageSquare size={14}/> <span><strong>Request:</strong> {detailUser.registration_note}</span></div>
                                    )}
                                </div>
                            )}

                            <div className="form-grid-2">
                                <div className="input-group-modern">
                                    <label>Periode Jabatan</label>
                                    <div className="input-with-icon">
                                        <Calendar size={18} className="icon"/>
                                        <input value={assignForm.period} onChange={(e) => setAssignForm({...assignForm, period: e.target.value})} placeholder="Contoh: 2025/2026"/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label>Pilih Entitas Organisasi</label>
                                    <div className="input-with-icon">
                                        <Building2 size={18} className="icon"/>
                                        <select value={assignForm.orgId} onChange={(e) => setAssignForm({...assignForm, orgId: e.target.value, division: '', position: ''})}>
                                            <option value="">-- Pilih Organisasi --</option>
                                            {Object.values(masterOrg).map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label>Pilih Divisi / Kementerian</label>
                                    <div className="input-with-icon">
                                        <Users size={18} className="icon"/>
                                        <select value={assignForm.division} onChange={(e) => setAssignForm({...assignForm, division: e.target.value})} disabled={!assignForm.orgId}>
                                            <option value="">-- Pilih Divisi --</option>
                                            {assignForm.orgId && masterOrg[assignForm.orgId]?.divisions.map((d, i) => <option key={i} value={d}>{d}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                                <div className="input-group-modern">
                                    <label>Pilih Tingkat Jabatan</label>
                                    <div className="input-with-icon">
                                        <Briefcase size={18} className="icon"/>
                                        <select value={assignForm.position} onChange={(e) => setAssignForm({...assignForm, position: e.target.value})} disabled={!assignForm.orgId}>
                                            <option value="">-- Pilih Jabatan --</option>
                                            {assignForm.orgId && masterOrg[assignForm.orgId]?.positions.map((p, i) => <option key={i} value={p}>{p}</option>)}
                                        </select>
                                        <ChevronDown size={16} className="select-arrow"/>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-sec" onClick={() => setIsAssignModalOpen(false)}>Batal</button>
                            <button className="btn-pri" onClick={handleSaveRole} disabled={isSaving}>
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
                    <>Anda yakin ingin menghapus akun <strong>{confirmModal.name}</strong>? Tindakan ini tidak dapat dibatalkan dan seluruh akses login pengguna ini akan hilang selamanya.</>
                )}
                confirmLabel="Ya, Hapus Sekarang"
                cancelLabel="Batalkan"
                danger
                onCancel={() => setConfirmModal(null)}
                onConfirm={handleDeleteUser}
            />
        </div>
    );
};

// --- CSS STYLES (ENHANCED MODERN UI) ---
const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .user-mgmt-container { font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a; padding: 32px; max-width: 1400px; margin: 0 auto; }
    
    /* --- HEADER --- */
    .page-header { margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .page-title { font-size: 1.8rem; font-weight: 800; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.5px; }
    .page-subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }
    
    /* --- CONTROLS BAR --- */
    .controls-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 24px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
    .control-row { display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
    
    .search-wrapper { position: relative; flex: 1; min-width: 320px; }
    .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
    .search-wrapper input { width: 100%; padding: 12px 16px 12px 48px; border-radius: 12px; border: 1px solid #cbd5e0; font-size: 0.95rem; transition: all 0.2s; background: #f8fafc; font-family: inherit; }
    .search-wrapper input:focus { border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); outline: none; background: white; }
    
    .tabs-wrapper { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
    .tabs-wrapper::-webkit-scrollbar { display: none; }
    .tab-pill { padding: 8px 16px; border-radius: 50px; border: 1px solid transparent; background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; white-space: nowrap; font-family: inherit; }
    .tab-pill:hover { background: #e2e8f0; color: #1e293b; }
    .tab-pill.active { background: #0f172a; color: white; box-shadow: 0 4px 10px rgba(15, 23, 42, 0.2); }

    /* --- TABLE STYLING --- */
    .table-container { background: white; border-radius: 16px; border: 1px solid #e2e8f0; overflow: visible; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .modern-table { width: 100%; border-collapse: collapse; min-width: 1000px; text-align: left; }
    .modern-table thead th { background: #f8fafc; padding: 16px 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; letter-spacing: 0.5px; }
    .modern-table tbody td { padding: 16px 20px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; transition: background 0.1s; }
    .modern-table tbody tr:last-child td { border-bottom: none; }
    .modern-table tbody tr:hover td { background: #f8fafc; }
    .modern-table tbody tr.selected td { background: #eff6ff; }
    .th-content { display: flex; align-items: center; gap: 8px; }

    /* Forms Elements within Table */
    .custom-checkbox { width: 18px; height: 18px; cursor: pointer; accent-color: #2563eb; }

    /* Cell Content */
    .user-cell { display: flex; align-items: center; gap: 16px; cursor: pointer; }
    .avatar { width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, #3b82f6, #1e40af); color: white; font-weight: 700; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.25); flex-shrink: 0; overflow: hidden;}
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .user-info-group { display: flex; flex-direction: column; gap: 2px; }
    .name { font-weight: 700; color: #0f172a; font-size: 0.95rem; }
    .meta { font-size: 0.8rem; color: #64748b; }
    
    .status-cell { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
    .badge { padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .badge.mahasiswa { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
    .badge.admin { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
    .badge.master { background: #fdf4ff; color: #86198f; border: 1px solid #fae8ff; }
    .badge-warning { display: inline-flex; align-items: center; gap: 4px; background: #fffbeb; color: #b45309; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; border: 1px solid #fef3c7; }
    .note-badge { background: #fff7ed; color: #c2410c; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; display: flex; gap: 6px; align-items: center; border: 1px solid #ffedd5; }

    .roles-cell { display: flex; flex-wrap: wrap; gap: 8px; }
    .role-tag { background: white; color: #334155; border: 1px solid #e2e8f0; padding: 4px 6px 4px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.02); max-width: 220px; }
    .role-tag .truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .role-tag button { background: #f1f5f9; border: none; padding: 4px; cursor: pointer; color: #64748b; display: flex; border-radius: 6px; transition: all 0.2s; }
    .role-tag button:hover { background: #fee2e2; color: #ef4444; }

    .action-cell { display: flex; gap: 8px; justify-content: flex-end; align-items: center; }
    .btn-icon { width: 36px; height: 36px; border-radius: 10px; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; transition: all 0.2s; background: white; }
    .btn-icon:hover { background: #f8fafc; border-color: #cbd5e0; color: #0f172a; transform: translateY(-2px); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .btn-icon.success { color: #16a34a; background: #f0fdf4; border-color: #bbf7d0; }
    .btn-icon.success:hover { background: #dcfce7; }
    .btn-icon.primary-light { color: #2563eb; background: #eff6ff; border-color: #bfdbfe; }
    .btn-icon.primary-light:hover { background: #dbeafe; }
    
    .dropdown-action { position: relative; display: inline-block; }
    .dropdown-action:hover .dropdown-menu { display: flex; }
    .dropdown-menu { display: none; position: absolute; right: 0; top: 100%; background: white; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); flex-direction: column; width: 200px; padding: 8px; z-index: 50; }
    .dropdown-menu button { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: none; border: none; text-align: left; width: 100%; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #475569; cursor: pointer; font-family: inherit; }
    .dropdown-menu button:hover { background: #f1f5f9; color: #0f172a; }
    .dropdown-menu button.danger { color: #ef4444; }
    .dropdown-menu button.danger:hover { background: #fef2f2; color: #dc2626; }

    /* --- PAGINATION --- */
    .pagination-bar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-radius: 16px; border: 1px solid #e2e8f0; background: white; margin-bottom: 30px; }
    .pagination-bar span { font-size: 0.9rem; color: #64748b; }
    .page-btns { display: flex; gap: 12px; }
    .page-btns button { padding: 8px 16px; display: flex; align-items: center; gap: 8px; background: white; border: 1px solid #cbd5e0; border-radius: 8px; cursor: pointer; color: #334155; font-weight: 600; font-size: 0.85rem; transition: all 0.2s; font-family: inherit;}
    .page-btns button:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
    .page-btns button:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; border-color: #e2e8f0; opacity: 0.6; }

    /* --- DRAWER (SIDE PANEL) --- */
    .drawer-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000; backdrop-filter: blur(2px); transition: opacity 0.3s; animation: fadeIn 0.3s ease; }
    .drawer-panel { position: fixed; top: 0; right: 0; width: 100%; max-width: 450px; height: 100vh; background: white; z-index: 1001; box-shadow: -10px 0 30px rgba(0,0,0,0.1); display: flex; flex-direction: column; animation: slideLeft 0.3s ease; }
    .drawer-header { padding: 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: white; }
    .drawer-header h3 { margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a; }
    
    .drawer-body { flex: 1; overflow-y: auto; padding: 0; }
    .drawer-profile { padding: 40px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 16px; }
    .drawer-avatar-lg { width: 90px; height: 90px; border-radius: 50%; background: #2563eb; color: white; font-size: 2.5rem; font-weight: 800; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 20px -5px rgba(37, 99, 235, 0.4); overflow:hidden; border: 4px solid white;}
    .drawer-avatar-lg img { width: 100%; height: 100%; object-fit: cover; }
    .drawer-profile-info h4 { margin: 0 0 6px 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; }
    .drawer-profile-info p { margin: 0 0 16px 0; color: #64748b; font-size: 0.95rem; }
    
    .badge-container { display: flex; gap: 8px; justify-content: center; }
    .status-pill { padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid transparent;}
    .status-pill.master { background: #fdf4ff; color: #a21caf; border-color: #f5d0fe; }
    .status-pill.admin { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .status-pill.mahasiswa { background: #f1f5f9; color: #475569; border-color: #e2e8f0; }
    .status-pill.verified { background: #ecfdf5; color: #059669; border-color: #a7f3d0; display: inline-flex; align-items: center; gap: 4px;}
    .status-pill.pending { background: #fffbeb; color: #d97706; border-color: #fde68a; display: inline-flex; align-items: center; gap: 4px;}
    
    .drawer-section { padding: 24px; border-bottom: 1px solid #f1f5f9; }
    .drawer-section h5 { margin: 0 0 16px 0; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    
    .meta-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0 16px; }
    .meta-row { display: flex; justify-content: space-between; padding: 16px 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.9rem; align-items: center;}
    .meta-row:last-child { border-bottom: none; }
    .meta-row.note { flex-direction: column; align-items: flex-start; gap: 8px; }
    .meta-row span { color: #64748b; font-weight: 500; }
    .meta-row strong { color: #0f172a; font-weight: 700; }
    .note-text { background: #fff7ed; padding: 12px; border-radius: 8px; width: 100%; border: 1px solid #ffedd5; color: #9a3412; font-style: italic; box-sizing: border-box;}

    .role-list { display: flex; flex-direction: column; gap: 12px; }
    .role-card { background: white; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); position: relative; overflow: hidden; }
    .role-card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: #2563eb; }
    .role-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .role-head strong { color: #0f172a; font-size: 1rem; font-weight: 800;}
    .period-badge { font-size: 0.7rem; background: #eff6ff; color: #2563eb; padding: 4px 8px; border-radius: 6px; font-weight: 700; border: 1px solid #bfdbfe; }
    .role-org { font-weight: 600; color: #475569; margin: 0; font-size: 0.85rem; display: flex; alignItems: center; gap: 6px; }
    .role-div { color: #94a3b8; margin: 4px 0 0 0; font-size: 0.85rem; padding-left: 18px;}

    .audit-timeline { padding-left: 8px; }
    .log-item { display: flex; gap: 16px; padding-bottom: 24px; position: relative; }
    .log-line { position: absolute; left: 5px; top: 12px; bottom: 0; width: 2px; background: #e2e8f0; }
    .log-item:last-child .log-line { display: none; }
    .log-dot { width: 12px; height: 12px; border-radius: 50%; background: #2563eb; border: 2px solid white; position: relative; z-index: 2; box-shadow: 0 0 0 2px #bfdbfe; margin-top: 4px;}
    .log-content p { margin: 0 0 4px 0; font-weight: 600; font-size: 0.9rem; color: #1e293b; line-height: 1.4; }
    .log-content span { font-size: 0.75rem; color: #94a3b8; font-weight: 500;}

    /* --- ENHANCED MODALS --- */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 2000; backdrop-filter: blur(6px); animation: fadeIn 0.2s ease; }
    .modal-content { background: white; width: 90%; max-width: 500px; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: zoomIn 0.2s ease; display: flex; flex-direction: column; max-height: 90vh;}
    .modal-content.small { max-width: 420px; }
    
    .modal-header { padding: 24px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: flex-start; background: white; }
    .modal-header h3 { margin: 0 0 4px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; letter-spacing:-0.5px;}
    .modal-header p { margin: 0; font-size: 0.9rem; color: #64748b;}
    .btn-close-modal { background: #f1f5f9; border: none; color: #64748b; cursor: pointer; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .btn-close-modal:hover { background: #fee2e2; color: #ef4444; }
    
    .modal-body { padding: 24px; overflow-y: auto; }
    
    .user-summ-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; margin-bottom: 24px; }
    .user-summ-header { display: flex; alignItems: center; gap: 12px; }
    .user-summ-avatar { width: 44px; height: 44px; background: linear-gradient(135deg, #3b82f6, #1e40af); color: white; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2rem; }
    .user-note { margin-top: 12px; padding-top: 12px; border-top: 1px dashed #cbd5e0; font-size: 0.85rem; color: #0f172a; display: flex; gap: 8px; align-items: flex-start; }
    
    /* Modern Inputs */
    .input-group-modern { margin-bottom: 20px; }
    .input-group-modern label { display: block; margin-bottom: 8px; font-size: 0.85rem; font-weight: 700; color: #334155; }
    .input-with-icon { position: relative; display: flex; align-items: center; }
    .input-with-icon .icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    .input-with-icon input, .input-with-icon select { width: 100%; padding: 12px 16px 12px 42px; border-radius: 10px; border: 1px solid #cbd5e0; font-size: 0.95rem; box-sizing: border-box; transition: all 0.2s; font-family: inherit; background: white; appearance: none;}
    .input-with-icon input:focus, .input-with-icon select:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
    .input-group-modern.disabled .input-with-icon input { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; border-color: #e2e8f0; }
    .select-arrow { position: absolute; right: 14px; color: #64748b; pointer-events: none; }
    .helper-text { display: block; margin-top: 6px; font-size: 0.75rem; color: #94a3b8; }
    
    .form-grid-2 { display: flex; flex-direction: column;}
    
    .modal-footer { padding: 20px 24px; border-top: 1px solid #f1f5f9; background: white; display: flex; justify-content: flex-end; gap: 12px; }
    .modal-footer.split { justify-content: space-between; }
    
    .btn-pri { padding: 12px 24px; background: #2563eb; color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; transition: background 0.2s; display: flex; align-items: center; gap: 8px; font-family: inherit;}
    .btn-pri:hover:not(:disabled) { background: #1d4ed8; }
    .btn-pri:disabled { background: #94a3b8; cursor: not-allowed; }
    .btn-sec { padding: 12px 24px; background: white; border: 1px solid #cbd5e0; color: #475569; border-radius: 10px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-family: inherit; }
    .btn-sec:hover { background: #f8fafc; color: #0f172a; border-color: #94a3b8; }
    .btn-danger { padding: 12px 24px; background: #ef4444; color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; transition: background 0.2s; width: 100%;}
    .btn-danger:hover { background: #dc2626; }

    /* Alert Delete Modal */
    .delete-alert { text-align: center; }
    .alert-icon-wrapper { padding: 32px 0 0; display: flex; justify-content: center; }
    .alert-icon-bg { width: 72px; height: 72px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 8px #fff5f5; }
    .alert-body { padding: 24px; }
    .alert-body h3 { margin: 0 0 8px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
    .alert-body p { margin: 0; color: #475569; font-size: 0.95rem; line-height: 1.5; }

    /* Bulk Bar */
    .bulk-bar { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); background: #0f172a; padding: 12px 12px 12px 24px; border-radius: 50px; display: flex; gap: 24px; align-items: center; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.5); z-index: 800; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); border: 1px solid rgba(255,255,255,0.1); }
    .bulk-count { color: white; font-weight: 700; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; }
    .btn-bulk { padding: 10px 24px; border-radius: 40px; border: none; font-weight: 700; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: transform 0.1s; }
    .btn-bulk.primary { background: #3b82f6; color: white; }
    .btn-bulk:active { transform: scale(0.95); }

    /* Toast */
    .toast-alert { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); padding: 14px 24px; border-radius: 50px; display: flex; align-items: center; gap: 10px; font-weight: 600; color: white; z-index: 10000; box-shadow: 0 10px 30px rgba(0,0,0,0.2); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .toast-alert.success { background: #10b981; }
    .toast-alert.error { background: #ef4444; }

    /* Misc */
    .empty-box { text-align: center; padding: 32px; background: white; border-radius: 12px; color: #94a3b8; font-style: normal; font-size: 0.9rem; border: 1px dashed #cbd5e0; }
    .empty-row { text-align: center; color: #94a3b8; padding: 60px !important; }
    .loading-box { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 0; color: #475569; font-weight: 600; }
    
    /* Animations */
    @keyframes slideLeft { from { transform: translateX(100%); } to { transform: translateX(0); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* Responsive */
    @media (max-width: 768px) {
        .user-mgmt-container { padding: 16px; }
        .page-header { flex-direction: column; align-items: flex-start; gap: 8px; }
        .controls-card { padding: 16px; }
        .control-row { flex-direction: column; align-items: stretch; gap: 16px; }
        .search-wrapper { min-width: 100%; }
        .drawer-panel { width: 100%; max-width: none; }
        .action-cell { flex-wrap: wrap; }
        .bulk-bar { width: 90%; flex-direction: column; gap: 12px; padding: 16px; border-radius: 20px; }
        .btn-bulk { width: 100%; justify-content: center; }
    }
`;

export default UserManagement;