// src/pages/admin/manajemen-rkt/RktVerifikasi.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import {
    collection, query, where, onSnapshot, doc, updateDoc, arrayUnion, getDocs
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { logActivity } from '../../../utils/logActivity';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { useAdmin } from '../../../layouts/AdminLayout';
import { useNavigate } from 'react-router-dom';
import { 
    FileText, CheckCircle, XCircle, Clock, AlertCircle, Building2, ArrowLeft,
    Search, ExternalLink, UploadCloud, Download, Calendar, LockKeyhole,
    MessageSquare, History, DollarSign, Loader2, Send, ChevronDown, Filter,
    ChevronUp, CheckCircle2, FileCheck, Layers, Info, ClipboardCheck, MessageCircle, ScrollText
} from 'lucide-react';

// --- COMPONENTS KECIL ---

const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    const bg = type === 'error' ? '#ef4444' : '#10b981';
    return (
        <div style={{ position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)', backgroundColor: bg, color: 'white', padding: '14px 28px', borderRadius: 50, zIndex: 10000, boxShadow: '0 20px 40px rgba(0,0,0,0.2)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10, animation: 'slideUp 0.4s ease' }}>
            {type === 'error' ? <XCircle size={22}/> : <CheckCircle size={22}/>} {message}
        </div>
    );
};

const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getRoleLabel = (key) => {
    if (!key) return 'System'; // Tambahan pengaman kecil
    const labels = { 'bem_dagri': 'Kemendagri', 'bem_sekjen': 'Sekretaris Jendral' , 'bem_bendahara': 'Bendahara BEM', 'dpm_banggar': 'Banggar DPM' };
    return labels[key] || key;
};

// PERBAIKAN (audit menyeluruh 2026-07-30): urutan tahap approval yang WAJIB dipatuhi
// secara berurutan, sesuai urutan kolom & visual stepper yang sudah ditampilkan di tabel
// (Kemendagri -> Sekjen -> Bendahara -> Banggar). Sebelumnya urutan ini hanya visual,
// tidak pernah benar-benar ditegakkan di logika approval.
const APPROVAL_STAGE_ORDER = ['bem_dagri', 'bem_sekjen', 'bem_bendahara', 'dpm_banggar'];

// PERBAIKAN (audit menyeluruh 2026-07-30): sendWaNotification() tipe 'SURAT_BARU_MASUK' menyeleksi
// nomor tujuan berdasarkan key role persuratan ('bem_dagri', 'bem_sekjen', 'bem_keu', 'dpm_banggar'),
// yang penamaannya sedikit beda dari key tahap approval RKT di atas ('bem_bendahara' vs 'bem_keu').
// Map ini menjembatani supaya notifikasi WA ke tahap berikutnya sampai ke nomor yang benar.
const WA_ROLE_KEY_MAP = { bem_dagri: 'bem_dagri', bem_sekjen: 'bem_sekjen', bem_bendahara: 'bem_keu', dpm_banggar: 'dpm_banggar' };

const ChatBubble = ({ comment, isMe }) => {
    const roleColors = {
        'ORMAWA': { bg: '#EFF6FF', text: '#1E3A8A', border: '#BFDBFE', label: 'Pengaju' },
        'VERIFIKATOR': { bg: '#F0FDF4', text: '#14532D', border: '#BBF7D0', label: 'Reviewer' }
    };
    const style = comment.role === 'ORMAWA' || !comment.role ? roleColors.ORMAWA : roleColors.VERIFIKATOR;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 16, marginTop: 4 }}>
            <div style={{display:'flex', gap: 10, flexDirection: isMe ? 'row-reverse' : 'row', maxWidth: '90%'}}>
                <div className="mobile-chat-avatar" style={{width: 32, height: 32, borderRadius: '50%', flexShrink: 0, background: isMe ? '#2563EB' : '#FFF', border: isMe ? 'none' : `1px solid ${style.border}`, color: isMe ? '#FFF' : style.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}>
                    {getInitials(comment.sender)}
                </div>
                <div>
                    <div style={{display:'flex', alignItems:'center', gap: 6, marginBottom: 4, justifyContent: isMe ? 'flex-end' : 'flex-start', flexWrap: 'wrap'}}>
                        <span style={{fontSize:'0.75rem', fontWeight: 700, color: '#334155'}}>{comment.sender}</span>
                        <span style={{fontSize:'0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: style.bg, color: style.text, border: `1px solid ${style.border}`}}>
                            {style.label || comment.role}
                        </span>
                    </div>
                    <div style={{ padding: '12px 16px', borderRadius: 16, fontSize: '0.9rem', lineHeight: 1.5, background: isMe ? '#EFF6FF' : '#FFF', color: '#1E293B', border: `1px solid ${isMe ? '#BFDBFE' : '#E2E8F0'}`, borderTopRightRadius: isMe ? 4 : 16, borderTopLeftRadius: isMe ? 16 : 4, boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
                        <div style={{whiteSpace: 'pre-wrap'}}>{comment.text}</div>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: 6, textAlign: isMe ? 'right' : 'left' }}>
                        {new Date(comment.timestamp).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                    </div>
                </div>
            </div>
        </div>
    );
};

const TimelineItem = ({ log, isLast }) => {
    const config = (act => {
        if (act.includes('APPROVE')) return { icon: <CheckCircle2 size={16}/>, color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0' };
        if (act.includes('REJECT') || act.includes('REVISION')) return { icon: <XCircle size={16}/>, color: '#dc2626', bg: '#fee2e2', border: '#fecaca' };
        if (act.includes('UPLOAD')) return { icon: <UploadCloud size={16}/>, color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' };
        return { icon: <Clock size={16}/>, color: '#64748b', bg: '#f1f5f9', border: '#e2e8f0' };
    })(log.action || '');

    return (
        <div style={{display:'flex', gap: 16, position:'relative'}}>
            {/* Garis Vertikal */}
            {!isLast && <div style={{position:'absolute', left: 15, top: 36, bottom: -8, width: 2, background: '#e2e8f0', zIndex: 0}}></div>}
            
            {/* Ikon Lingkaran */}
            <div style={{width: 32, height: 32, borderRadius: '50%', background: config.bg, color: config.color, display:'flex', alignItems:'center', justifyContent:'center', zIndex: 1, flexShrink: 0, boxShadow: `0 0 0 4px white, 0 0 0 5px ${config.border}`}}>
                {config.icon}
            </div>
            
            {/* Konten Log */}
            <div style={{flex:1, paddingBottom: 28}}>
                <div className="timeline-header-responsive" style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 6, gap: 12}}>
                    <div>
                        <div style={{fontSize:'0.95rem', fontWeight: 800, color:'#0f172a', letterSpacing: '0.5px'}}>{log.action}</div>
                        <div style={{fontSize:'0.85rem', color:'#64748b', marginTop: 4}}>
                            <span style={{fontWeight: 700, color: '#334155'}}>{log.actor}</span> • {log.role || 'System'}
                        </div>
                    </div>
                    <div className="timeline-date-responsive" style={{fontSize:'0.75rem', color:'#94a3b8', textAlign:'right', flexShrink: 0}}>
                        <div style={{fontWeight: 700, color: '#475569'}}>{new Date(log.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}</div>
                        <div style={{marginTop: 2}}>{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</div>
                    </div>
                </div>
                
                {/* Kotak Catatan / Note */}
                {log.note && (
                    <div style={{marginTop: 12, background: '#f8fafc', padding: '14px 16px', borderRadius: 12, borderLeft: `4px solid ${config.color}`, fontSize: '0.9rem', color: '#334155', lineHeight: 1.5, borderTop: '1px solid #f1f5f9', borderRight: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9'}}>
                        <div style={{whiteSpace: 'pre-wrap'}}>{log.note}</div>
                    </div>
                )}
                
                {/* Tombol Unduh Lampiran Feedback */}
                {log.attachmentUrl && (
                    <a href={safeHref(log.attachmentUrl)} target="_blank" rel="noreferrer" style={{display:'inline-flex', alignItems:'center', gap: 8, marginTop: 12, padding: '8px 16px', borderRadius: 20, border: '1px solid #e2e8f0', fontSize: '0.8rem', fontWeight: 700, color: '#2563eb', textDecoration: 'none', background: '#FFF'}} className="file-link-hover shadow-sm">
                        <Download size={14}/> Unduh Coretan / Feedback
                    </a>
                )}
            </div>
        </div>
    );
};

const RevisionHistoryWidget = ({ history }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const revisions = history?.filter(h => (h.action.includes('REJECT') || h.action.includes('REVISION')) && h.note).reverse() || [];
    
    if (revisions.length === 0) return null;

    return (
        <div style={{marginBottom: 24, border: '1px solid #fdba74', borderRadius: 16, overflow: 'hidden', background: '#FFF', boxShadow: '0 4px 6px -1px rgba(253, 186, 116, 0.1)'}}>
            <button onClick={() => setIsExpanded(!isExpanded)} style={{width: '100%', padding: '16px 20px', background: '#ffedd5', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', transition: '0.2s'}} className="hover-bg-orange">
                <div style={{display:'flex', alignItems:'center', gap: 10, color: '#9a3412', fontWeight: 800, fontSize: '0.95rem'}}>
                    <History size={18}/> Riwayat Penolakan ({revisions.length})
                </div>
                {isExpanded ? <ChevronUp size={20} color="#9a3412"/> : <ChevronDown size={20} color="#9a3412"/>}
            </button>
            
            {isExpanded && (
                <div style={{maxHeight: 300, overflowY: 'auto', padding: '20px', background: '#fff7ed'}}>
                    {revisions.map((rev, i) => (
                        <div key={i} style={{marginBottom: i === revisions.length -1 ? 0 : 16, borderBottom: i === revisions.length -1 ? 'none' : '1px dashed #fed7aa', paddingBottom: i === revisions.length -1 ? 0 : 16}}>
                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8}}>
                                <div>
                                    <div style={{fontSize: '0.85rem', fontWeight: 800, color: '#7c2d12'}}>{rev.actor}</div>
                                    <div style={{fontSize: '0.7rem', color: '#9a3412', marginTop: 2, fontWeight: 600}}>{getRoleLabel(rev.role)}</div>
                                </div>
                                <div style={{fontSize: '0.7rem', color: '#c2410c', opacity: 0.8, fontWeight: 600, textAlign: 'right'}}>
                                    {new Date(rev.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}
                                </div>
                            </div>
                            <div style={{fontSize: '0.85rem', color: '#431407', background:'rgba(255, 255, 255, 0.6)', padding: '12px', borderRadius: 8, borderLeft: '3px solid #f97316', lineHeight: 1.4}}>
                                {rev.note}
                            </div>
                            {rev.attachmentUrl && (
                                <a href={safeHref(rev.attachmentUrl)} target="_blank" rel="noreferrer" style={{display:'inline-flex', alignItems:'center', gap:6, fontSize:'0.75rem', marginTop:10, textDecoration:'none', color:'#c2410c', fontWeight:800, padding: '6px 12px', background: '#ffedd5', borderRadius: 20}}>
                                    <FileText size={14}/> Lihat Coretan
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const QuickStats = ({ uploadedAt, history }) => {
    const today = new Date();
    const upDate = new Date(uploadedAt);
    const diffTime = Math.abs(today - upDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    const revCount = history?.filter(h => h.action.includes('REVISION') || h.action.includes('REJECT')).length || 0;

    return (
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:24}}>
            <div style={{background: '#EFF6FF', padding: '16px 12px', borderRadius: 12, border: '1px solid #BFDBFE', textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:'#1E40AF', fontWeight:800, textTransform:'uppercase'}}>Durasi Review</div>
                <div style={{fontSize:'1.3rem', fontWeight:800, color:'#1E40AF', marginTop:4}}>{diffDays} Hari</div>
            </div>
            <div style={{background: '#FFF7ED', padding: '16px 12px', borderRadius: 12, border: '1px solid #FFEDD5', textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:'#C2410C', fontWeight:800, textTransform:'uppercase'}}>Total Revisi</div>
                <div style={{fontSize:'1.3rem', fontWeight:800, color:'#9A3412', marginTop:4}}>{revCount}x</div>
            </div>
        </div>
    );
};


const RktVerifikasi = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const navigate = useNavigate();
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    // --- STATE ---
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [toast, setToast] = useState(null);

    // PERBAIKAN (audit menyeluruh 2026-07-30): sama seperti RktProgramList.jsx -- begitu
    // Master mengganti activePeriod di SystemConfig, RKT periode sebelumnya jadi tidak
    // terjangkau lagi lewat halaman verifikasi ini (query selalu terkunci ke periodeAktif).
    // selectedPeriod memungkinkan verifikator meninjau (dan tetap bisa bertindak atas)
    // pengajuan RKT dari periode lama, default-nya tetap periodeAktif.
    const [selectedPeriod, setSelectedPeriod] = useState(periodeAktif);
    const [availablePeriods, setAvailablePeriods] = useState([]);

    // Modal & Form
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [reviewingRole, setReviewingRole] = useState(null);
    const [modalTab, setModalTab] = useState('INFO'); 

    const [reviewNote, setReviewNote] = useState('');
    const [quickTags, setQuickTags] = useState([]);
    const [feedbackFile, setFeedbackFile] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    
    const [budgetInput, setBudgetInput] = useState('');

    // PERBAIKAN (audit menyeluruh 2026-07-30): state terpisah untuk aksi "Cabut Persetujuan"
    // (revoke) pada RKT yang sudah sah penuh, dipisah dari alur review biasa agar tidak
    // bisa "diubah" secara kasual lewat tombol yang sama seperti review normal.
    const [revokeTarget, setRevokeTarget] = useState(null); // { item, roleKey }
    const [revokeReason, setRevokeReason] = useState('');
    const [isRevoking, setIsRevoking] = useState(false);

    // Chat
    const [chatMsg, setChatMsg] = useState('');
    const chatContainerRef = useRef(null);

    // --- HELPERS ---
    const showToast = (msg, type = 'success') => setToast({ message: msg, type });
    const formatRp = (num) => new Intl.NumberFormat('id-ID').format(num);

    const formatDate = (isoString) => {
        if (!isoString) return '-';
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }).format(new Date(isoString));
    };

    const handleBudgetChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        setBudgetInput(raw ? formatRp(raw) : '');
    };

    // --- 1. SMART PERMISSION ENGINE ---
    const myPermissions = useMemo(() => {
        const perms = { bem_dagri: false, bem_sekjen: false, bem_bendahara: false, dpm_banggar: false };
        if (profil?.role_global === 'master') return { bem_dagri: true, bem_sekjen: true, bem_bendahara: true, dpm_banggar: true };
        if (!activeRole) return perms;

        const eid = activeRole.entity_id;
        const div = (activeRole.division || '').toLowerCase();
        const pos = (activeRole.position || '').toLowerCase();

        if (eid === 'bem_pusat') {
            // 1. Cek DAGRI (Cocok dengan "Kementerian Dalam Negeri")
            if (div.includes('dalam negeri') || div.includes('dagri')) {
                perms.bem_dagri = true;
            }
            
            // 2. Cek SEKJEN (Cocok dengan "Sekretaris Jendral" atau "Sekretariat")
            if (div.includes('sekretaris') || div.includes('jendral') || div.includes('sekretariat') || div.includes('sekjen') || pos.includes('sekretaris')) {
                perms.bem_sekjen = true;
            }
            
            // 3. Cek KEUANGAN / BENDAHARA (Cocok dengan "Kementerian Keuangan")
            if (div.includes('keuangan') || div.includes('bendahara') || pos.includes('bendahara')) {
                perms.bem_bendahara = true;
            }
            
            // Opsi tambahan jika Sekjen/Bendum masuk di divisi "Pengurus Harian" / "Inti"
            if (div === 'inti' || div.includes('pengurus harian')) {
                if (pos.includes('sekretaris')) perms.bem_sekjen = true;
                if (pos.includes('bendahara')) perms.bem_bendahara = true;
            }
        }
        
        // LOGIKA PENGECEKAN DPM PUSAT
        if (eid === 'dpm_pusat') {
            // 4. Cek BANGGAR (Cocok dengan "Badan Anggaran")
            if (div.includes('anggaran') || div.includes('banggar') || div.includes('inti') || div.includes('pimpinan')) {
                perms.dpm_banggar = true;
            }
        }
        return perms;
    }, [profil, activeRole]);

    const activePermissionKey = useMemo(() => {
        const keys = Object.keys(myPermissions).filter(k => myPermissions[k]);
        return keys.length > 0 ? keys[0] : null;
    }, [myPermissions]);

    // Dihitung di sini (sebelum effect fetch) supaya listener data sensitif
    // hanya dipasang untuk user yang benar-benar berwenang. Deklarasi ulang
    // dengan formula yang sama dipakai lagi di bagian render di bawah.
    const isAuthorized = profil?.role_global === 'master' || Object.values(myPermissions).some(v => v === true);

    // PERBAIKAN (audit menyeluruh 2026-07-30): daftar periode yang pernah ada di seluruh
    // rkt_submissions (sekali baca, tidak perlu realtime) untuk mengisi dropdown selector.
    // periodeAktif selalu disisipkan walau belum ada dokumen untuk periode itu.
    useEffect(() => {
        if (!isAuthorized) return;
        const fetchPeriods = async () => {
            try {
                const snap = await getDocs(collection(db, 'rkt_submissions'));
                const periods = Array.from(new Set(snap.docs.map(d => d.data().periode).filter(Boolean)));
                setAvailablePeriods(periods);
            } catch (e) { console.error("Gagal memuat daftar periode:", e); }
        };
        fetchPeriods();
    }, [isAuthorized]);

    const periodOptions = useMemo(() => {
        return Array.from(new Set([periodeAktif, ...availablePeriods])).sort().reverse();
    }, [periodeAktif, availablePeriods]);

    // --- 2. FETCH DATA ---
    useEffect(() => {
        if (!isAuthorized) {
            setLoading(false);
            return;
        }
        const q = query(collection(db, 'rkt_submissions'), where('periode', '==', selectedPeriod));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => {
                if (a.status === 'PENDING_REVIEW' && b.status !== 'PENDING_REVIEW') return -1;
                if (a.status !== 'PENDING_REVIEW' && b.status === 'PENDING_REVIEW') return 1;
                const dateA = a.uploadedAt?.seconds || new Date(a.uploadedAt).getTime();
                const dateB = b.uploadedAt?.seconds || new Date(b.uploadedAt).getTime();
                return dateB - dateA;
            });
            setSubmissions(list);

            if (selectedItem) {
                const updatedItem = list.find(p => p.id === selectedItem.id);
                if (updatedItem) setSelectedItem(updatedItem);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    // Sengaja hanya selectedItem?.id: efek ini memanggil setSelectedItem, selectedItem utuh = langganan ulang tanpa henti
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedPeriod, selectedItem?.id, isAuthorized]);

    const filteredList = useMemo(() => {
        return submissions.filter(item => {
            const matchSearch = item.orgName.toLowerCase().includes(searchTerm.toLowerCase());
            
            let matchFilter = true;
            if (filterStatus === 'PENDING_REVIEW') matchFilter = item.status === 'PENDING_REVIEW';
            if (filterStatus === 'APPROVED') matchFilter = item.status === 'APPROVED';
            if (filterStatus === 'NEED_MY_ACTION' && activePermissionKey) {
                matchFilter = item.status === 'PENDING_REVIEW' && item.approvals[activePermissionKey]?.status === 'WAITING';
            }

            return matchSearch && matchFilter;
        });
    }, [submissions, searchTerm, filterStatus, activePermissionKey]);

    // --- ACTIONS ---
    const openReviewModal = (item, roleKey) => {
        setSelectedItem(item);
        setReviewingRole(roleKey);
        setReviewNote(item.approvals[roleKey]?.note || '');
        const existingBudget = item.approvals[roleKey]?.nominal;
        setBudgetInput(existingBudget ? formatRp(existingBudget) : '');
        setQuickTags([]);
        setFeedbackFile(null);
        setModalTab('INFO'); 
        setIsModalOpen(true);
        // Prevent body scroll when modal opens
        document.body.style.overflow = 'hidden';
    };

    const closeReviewModal = () => {
        setIsModalOpen(false);
        // Restore body scroll
        document.body.style.overflow = 'auto';
    };

    const handleTagClick = (tag) => {
        if (quickTags.includes(tag)) setQuickTags(quickTags.filter(t => t !== tag));
        else setQuickTags([...quickTags, tag]);
    };

    const handleSubmitReview = async (decision) => {
        // PERBAIKAN (audit menyeluruh 2026-07-30): RKT yang sudah sah penuh tidak boleh
        // diubah lewat form review biasa ini lagi. Perubahan pasca-sah wajib lewat aksi
        // "Cabut Persetujuan" yang terpisah, eksplisit, dan tercatat di log.
        if (selectedItem.status === 'APPROVED') {
            return showToast("RKT ini sudah sah sepenuhnya. Gunakan aksi 'Cabut Persetujuan' untuk membatalkannya.", "error");
        }

        // PERBAIKAN (audit menyeluruh 2026-07-30): tegakkan urutan tahap approval yang
        // selama ini hanya ditampilkan secara visual (stepper), tapi tidak pernah dicek
        // di logika-nya. Tahap sebelumnya wajib APPROVED dulu sebelum tahap ini boleh bertindak.
        const stageIdx = APPROVAL_STAGE_ORDER.indexOf(reviewingRole);
        const priorStages = stageIdx > 0 ? APPROVAL_STAGE_ORDER.slice(0, stageIdx) : [];
        const unapprovedPrior = priorStages.find(r => selectedItem.approvals[r]?.status !== 'APPROVED');
        if (unapprovedPrior) {
            return showToast(`Tahap ${getRoleLabel(unapprovedPrior)} belum disetujui, tidak bisa lanjut ke tahap ini.`, "error");
        }

        if (decision === 'REJECTED' && !reviewNote.trim() && quickTags.length === 0) {
            return showToast("Wajib memberikan catatan atau tag alasan jika menolak!", "error");
        }

        const isFinanceRole = reviewingRole === 'bem_bendahara' || reviewingRole === 'dpm_banggar';
        const nominalValue = parseInt(budgetInput.replace(/\./g, '')) || 0;

        if (decision === 'APPROVED' && isFinanceRole && nominalValue <= 0) {
            return showToast("Wajib memasukkan Nominal Anggaran yang disetujui!", "error");
        }

        setIsProcessing(true);
        try {
            let feedbackUrl = null;
            if (feedbackFile) {
                const folder = [periodeAktif.replace('/', '-'), selectedItem.orgName, "Feedback Reviewer"];
                feedbackUrl = await uploadToGoogleDrive(feedbackFile, folder); 
            }

            const docRef = doc(db, 'rkt_submissions', selectedItem.id);
            const now = new Date().toISOString();
            
            const finalNote = [
                quickTags.length > 0 ? `[TAGS: ${quickTags.join(', ')}]` : '',
                reviewNote
            ].filter(Boolean).join('\n');

            const updates = {
                [`approvals.${reviewingRole}.status`]: decision,
                [`approvals.${reviewingRole}.note`]: finalNote,
                [`approvals.${reviewingRole}.reviewedAt`]: now,
                [`approvals.${reviewingRole}.reviewerName`]: profil.namaTampilan,
                [`approvals.${reviewingRole}.feedbackUrl`]: feedbackUrl || selectedItem.approvals[reviewingRole]?.feedbackUrl || null,
                [`approvals.${reviewingRole}.nominal`]: isFinanceRole ? nominalValue : null
            };

            if (decision === 'APPROVED' && reviewingRole === 'dpm_banggar') {
                updates.finalBudgetLimit = nominalValue;
            }

            const currentApprovals = { ...selectedItem.approvals };
            currentApprovals[reviewingRole] = { status: decision };

            const isAllApproved = APPROVAL_STAGE_ORDER.every(r => currentApprovals[r]?.status === 'APPROVED');

            if (isAllApproved) {
                updates.status = 'APPROVED';
                updates.history = arrayUnion({
                    action: 'SYSTEM_FULL_APPROVAL', actor: 'SISTEM', role: 'Automatic',
                    timestamp: now, note: 'Seluruh reviewer telah menyetujui. Rencana Program Kerja Disahkan.',
                    version: selectedItem.currentVersion
                });
            } else if (decision === 'REJECTED') {
                updates.status = 'PENDING_REVIEW';
                // PERBAIKAN (audit menyeluruh 2026-07-30): jika tahap yang sebelumnya sudah
                // APPROVED sekarang ditolak, pagu final (finalBudgetLimit) wajib dikosongkan
                // juga di write yang sama, agar UI Ormawa tidak menampilkan angka pagu lama
                // yang sudah tidak valid berbarengan dengan status non-APPROVED.
                if (selectedItem.approvals[reviewingRole]?.status === 'APPROVED') {
                    updates.finalBudgetLimit = null;
                }
            }

            // PERBAIKAN (audit menyeluruh 2026-07-30): field `nominal` sebelumnya selalu disertakan
            // di entry log ini walau reviewer bukan peran keuangan (bem_dagri/bem_sekjen tidak
            // pernah mengisi nominal, nilainya selalu 0) -- kini hanya disertakan untuk peran
            // keuangan (bem_bendahara/dpm_banggar), konsisten dengan field approvals.*.nominal di atas.
            const historyEntry = {
                action: decision === 'APPROVED' ? 'REVIEW_APPROVE' : 'REVIEW_REJECT',
                actor: profil.namaTampilan, role: getRoleLabel(reviewingRole),
                timestamp: now, note: finalNote, version: selectedItem.currentVersion,
                attachmentUrl: feedbackUrl
            };
            if (isFinanceRole) historyEntry.nominal = nominalValue;
            updates.history = arrayUnion(historyEntry);

            await updateDoc(docRef, updates);

            // PERBAIKAN (audit menyeluruh 2026-07-30): reviewer/organisasi sebelumnya tidak
            // pernah diberitahu lewat WA setelah keputusan review RKT dibuat -- hanya bisa tahu
            // dengan mengecek halaman ini secara manual, yang bisa berarti keterlambatan berhari-hari
            // pada sesuatu yang memblokir input Program Kerja seluruh organisasi. Reuse template
            // yang sudah ada (REVISI/APPROVED untuk notif ke Ormawa, SURAT_BARU_MASUK untuk notif
            // ke tahap reviewer berikutnya) daripada bikin konfigurasi template baru.
            const waPayload = {
                nama_org: selectedItem.orgName,
                nama_proker: `Rencana Kerja Tahunan ${periodeAktif}`,
                reviewer: getRoleLabel(reviewingRole),
                catatan: finalNote,
                link_portal: window.location.origin
            };
            if (decision === 'REJECTED') {
                // Ditolak/butuh revisi -> beri tahu organisasi pengusul.
                sendWaNotification('REVISI', selectedItem.orgId, waPayload)
                    .catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
            } else if (isAllApproved) {
                // Tahap terakhir baru saja disetujui -> RKT sah penuh, beri tahu organisasi pengusul.
                sendWaNotification('APPROVED', selectedItem.orgId, waPayload)
                    .catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
            } else {
                // Disetujui tapi belum tahap terakhir -> beri tahu reviewer tahap berikutnya (sequential).
                const nextStageRole = APPROVAL_STAGE_ORDER[stageIdx + 1];
                if (nextStageRole) {
                    sendWaNotification('SURAT_BARU_MASUK', WA_ROLE_KEY_MAP[nextStageRole] || nextStageRole, {
                        nama_org: selectedItem.orgName,
                        hal_surat: `RKT "${selectedItem.orgName}" menunggu review tahap ${getRoleLabel(nextStageRole)}`,
                        tujuan: getRoleLabel(nextStageRole),
                        link_portal: window.location.origin
                    }).catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
                }
            }

            logActivity(`${decision === 'APPROVED' ? 'Menyetujui' : 'Menolak'} tahap ${getRoleLabel(reviewingRole)} untuk RKT "${selectedItem.orgName}"${isAllApproved ? ' — seluruh tahap disetujui, RKT disahkan' : ''}`)
                .catch(err => console.error("Gagal mencatat log aktivitas:", err));

            showToast("Review berhasil disimpan!");
            closeReviewModal();

        } catch (error) { showToast("Error: " + error.message, "error"); }
        finally { setIsProcessing(false); }
    };

    // PERBAIKAN (audit menyeluruh 2026-07-30): aksi "Cabut Persetujuan" — satu-satunya cara
    // membatalkan tahap yang sudah APPROVED setelah RKT sah penuh. Sengaja dipisah dari
    // handleSubmitReview: wajib alasan, wajib konfirmasi via ConfirmDialog, dan tercatat
    // di log aktivitas (logActivity) supaya jejaknya jelas.
    const openRevokeConfirm = (item, roleKey) => {
        setRevokeTarget({ item, roleKey });
        setRevokeReason('');
    };

    const closeRevokeConfirm = () => {
        if (isRevoking) return;
        setRevokeTarget(null);
        setRevokeReason('');
    };

    const handleRevokeApproval = async () => {
        if (!revokeTarget) return;
        if (!revokeReason.trim()) {
            return showToast("Wajib mengisi alasan pencabutan persetujuan!", "error");
        }

        const { item, roleKey } = revokeTarget;
        setIsRevoking(true);
        try {
            const docRef = doc(db, 'rkt_submissions', item.id);
            const now = new Date().toISOString();
            const note = `[CABUT PERSETUJUAN] ${revokeReason.trim()}`;

            const updates = {
                [`approvals.${roleKey}.status`]: 'REJECTED',
                [`approvals.${roleKey}.note`]: note,
                [`approvals.${roleKey}.reviewedAt`]: now,
                [`approvals.${roleKey}.reviewerName`]: profil.namaTampilan,
                status: 'PENDING_REVIEW',
                // Pagu final wajib dikosongkan bersamaan agar tidak ada UI yang menampilkan
                // angka pagu "disetujui Banggar" yang sudah tidak valid.
                finalBudgetLimit: null,
                history: arrayUnion({
                    action: 'REVOKE_APPROVAL', actor: profil.namaTampilan, role: getRoleLabel(roleKey),
                    timestamp: now, note, version: item.currentVersion
                })
            };

            await updateDoc(docRef, updates);
            await logActivity(`Cabut persetujuan RKT tahap ${getRoleLabel(roleKey)} untuk "${item.orgName}" — alasan: ${revokeReason.trim()}`);
            showToast("Persetujuan berhasil dicabut.");
            setRevokeTarget(null);
            setRevokeReason('');
        } catch (error) {
            showToast("Error: " + error.message, "error");
        } finally {
            setIsRevoking(false);
        }
    };

    const sendComment = async () => {
        if (!chatMsg.trim()) return;
        const newComment = {
            id: Date.now().toString(), text: chatMsg, sender: profil.namaTampilan,
            role: getRoleLabel(reviewingRole).toUpperCase(), timestamp: new Date().toISOString()
        };
        try {
            await updateDoc(doc(db, 'rkt_submissions', selectedItem.id), { comments: arrayUnion(newComment) });
            setChatMsg('');
        } catch (e) { showToast("Gagal kirim pesan", "error"); }
    };

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [selectedItem?.comments, modalTab]);

    // --- UI COMPONENTS ---
    const StatusCell = ({ item, roleKey }) => {
        const statusData = item.approvals[roleKey];
        const canEdit = myPermissions[roleKey];
        const status = statusData?.status || 'WAITING';
        // PERBAIKAN (audit menyeluruh 2026-07-30): setelah RKT sah penuh, jangan tampilkan
        // tombol "Ubah" biasa lagi — ganti dengan aksi "Cabut Persetujuan" yang terpisah
        // & lebih berat (wajib alasan + konfirmasi), agar tidak bisa dibuka ulang secara kasual.
        const isFullyApproved = item.status === 'APPROVED';

        let style = { bg: '#f1f5f9', color: '#64748b', icon: <Clock size={14}/>, border: '#e2e8f0', text: 'Waiting' };
        if (status === 'APPROVED') style = { bg: '#dcfce7', color: '#166534', icon: <CheckCircle size={14}/>, border: '#bbf7d0', text: 'Disetujui' };
        if (status === 'REJECTED') style = { bg: '#fee2e2', color: '#991b1b', icon: <XCircle size={14}/>, border: '#fecaca', text: 'Ditolak' };

        return (
            <div style={{display: 'flex', justifyContent: 'center'}}>
                {canEdit && isFullyApproved ? (
                    <button
                        onClick={() => openRevokeConfirm(item, roleKey)}
                        style={{ ...styles.actionBtn, background: '#FFF', color: '#dc2626', border: '1px solid #fecaca' }}
                        title="RKT sudah sah sepenuhnya. Aksi ini membatalkan persetujuan tahap ini."
                    >
                        Cabut Persetujuan
                    </button>
                ) : canEdit ? (
                    <button
                        onClick={() => openReviewModal(item, roleKey)}
                        style={{
                            ...styles.actionBtn,
                            background: status === 'WAITING' ? '#2563eb' : '#FFF',
                            color: status === 'WAITING' ? '#FFF' : '#2563eb',
                            border: `1px solid ${status === 'WAITING' ? '#2563eb' : '#e2e8f0'}`
                        }}
                    >
                        {status === 'WAITING' ? 'Review' : 'Ubah'}
                    </button>
                ) : (
                    <div 
                        style={{...styles.statusBadge, background: style.bg, color: style.color, border: `1px solid ${style.border}`, cursor: 'default'}} 
                        title={statusData?.reviewerName ? `Direview oleh: ${statusData.reviewerName}` : 'Menunggu Review'}
                    >
                        {style.icon} <span>{style.text}</span>
                    </div>
                )}
            </div>
        );
    };

    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <style>{`
                    .access-denied-wrapper { height: calc(100vh - 80px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Inter', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; width: 90%; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .icon-wrap-denied { width: 80px; height: 80px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: inset 0 0 0 10px white, 0 0 0 1px #fca5a5;}
                `}</style>
                <div className="denied-card">
                    <div className="icon-wrap-denied"><LockKeyhole size={40} color="#ef4444" /></div>
                    <h2>Akses Terkunci</h2>
                    <p style={{color: '#64748b', lineHeight: 1.6}}>Sistem mendeteksi Anda bukan Verifikator. Hanya pengurus BEM & Banggar DPM yang memiliki wewenang mengakses halaman ini.</p>
                    <button className="ab-btn" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali ke Dashboard</button>
                </div>
            </div>
        );
    }

    const renderFiles = selectedItem?.currentFiles || (selectedItem?.versions ? selectedItem.versions[selectedItem.versions.length - 1]?.uploadedFiles : []);

    return (
        <div style={styles.container} className="page-container">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* PERBAIKAN (audit menyeluruh 2026-07-30): konfirmasi wajib + alasan untuk aksi
                "Cabut Persetujuan" pada RKT yang sudah sah, supaya tidak bisa terjadi tanpa sengaja. */}
            <ConfirmDialog
                open={!!revokeTarget}
                title="Cabut Persetujuan RKT?"
                danger
                isProcessing={isRevoking}
                confirmLabel="Ya, Cabut Persetujuan"
                cancelLabel="Batal"
                onCancel={closeRevokeConfirm}
                onConfirm={handleRevokeApproval}
                message={
                    <div style={{ textAlign: 'left' }}>
                        <p style={{ margin: '0 0 12px' }}>
                            Tindakan ini akan membatalkan status <strong>{revokeTarget ? getRoleLabel(revokeTarget.roleKey) : ''}</strong> yang
                            sudah disetujui untuk <strong>{revokeTarget?.item?.orgName}</strong>, mengembalikan status RKT ke
                            <em> Menunggu Review</em>, dan mengosongkan pagu final yang sudah ditetapkan. Organisasi mungkin sudah mulai
                            menyusun Program Kerja berdasarkan pagu ini — gunakan hanya jika benar-benar diperlukan.
                        </p>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 6, color: '#334155' }}>
                            Alasan Pencabutan (wajib)
                        </label>
                        <textarea
                            rows={3}
                            value={revokeReason}
                            onChange={(e) => setRevokeReason(e.target.value)}
                            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box' }}
                            placeholder="Jelaskan alasan pencabutan persetujuan..."
                        />
                    </div>
                }
            />

            <div style={{maxWidth: 1200, margin: '0 auto'}}>
                {/* --- Header Area --- */}
                <div style={styles.header} className="header-responsive">
                    <div>
                        <h1 style={styles.title} className="page-title">Verifikasi RKT Tahunan</h1>
                        <p style={styles.subtitle}>Sistem Monitoring & Evaluasi Periode {selectedPeriod}{selectedPeriod !== periodeAktif ? ' (Arsip)' : ''}</p>
                    </div>
                    
                    <div style={styles.legendBox} className="legend-box">
                        <div style={{fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8}}>Otoritas Akun Anda</div>
                        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
                            {Object.entries(myPermissions).map(([key, has]) => has && (
                                <span key={key} style={styles.permBadge}>
                                    <CheckCircle2 size={14}/> {getRoleLabel(key)}
                                </span>
                            ))}
                            {Object.values(myPermissions).every(v => !v) && (
                                <span style={{...styles.permBadge, background: '#fef2f2', color: '#ef4444', border: 'none'}}>Tidak Memiliki Otoritas</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- Filter & Controls --- */}
                <div style={styles.controls} className="controls-responsive">
                    <div style={styles.searchBox} className="search-box-wrap">
                        <Search size={18} color="#94a3b8" />
                        <input 
                            placeholder="Cari Organisasi Pengusul..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            style={styles.searchInput}
                        />
                    </div>
                    
                    {/* PERBAIKAN (audit menyeluruh 2026-07-30): selector periode agar RKT periode lama
                        tetap terjangkau/reviewable setelah activePeriod berganti di SystemConfig. */}
                    {periodOptions.length > 1 && (
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }} className="filter-wrapper">
                            <Calendar size={18} color="#64748b" style={{ position: 'absolute', left: '16px', pointerEvents: 'none' }} />
                            <select
                                value={selectedPeriod}
                                onChange={(e) => setSelectedPeriod(e.target.value)}
                                style={styles.filterSelect}
                                className="filter-dropdown"
                            >
                                {periodOptions.map(p => <option key={p} value={p}>Periode {p}{p === periodeAktif ? ' (Aktif)' : ''}</option>)}
                            </select>
                            <ChevronDown size={18} color="#64748b" style={{ position: 'absolute', right: '16px', pointerEvents: 'none' }} />
                        </div>
                    )}

                    {/* INI KUNCI PERBAIKANNYA: Bungkus khusus untuk dropdown */}
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }} className="filter-wrapper">
                        {/* Ikon Filter di kiri */}
                        <Filter size={18} color="#64748b" style={{ position: 'absolute', left: '16px', pointerEvents: 'none' }} />
                        
                        <select 
                            value={filterStatus} 
                            onChange={(e) => setFilterStatus(e.target.value)} 
                            style={styles.filterSelect}
                            className="filter-dropdown"
                        >
                            <option value="ALL">Semua Dokumen</option>
                            {activePermissionKey && <option value="NEED_MY_ACTION">Butuh Review Saya</option>}
                            <option value="PENDING_REVIEW">Menunggu Review Total</option>
                            <option value="APPROVED">Telah Disetujui (Sah)</option>
                        </select>
                        
                        {/* Ikon Panah kustom di kanan */}
                        <ChevronDown size={18} color="#64748b" style={{ position: 'absolute', right: '16px', pointerEvents: 'none' }} />
                    </div>
                </div>

                {/* --- Table Card --- */}
                <div style={styles.tableCard}>
                    <div className="table-scroll-wrapper" style={{overflowX: 'auto', WebkitOverflowScrolling: 'touch'}}>
                        <table className="table" style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={{paddingLeft: 24, minWidth: 250}}>Organisasi Pengusul</th>
                                    <th style={{textAlign: 'center', minWidth: 100}}>Versi</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Dagri</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Sekjen</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Bendahara</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Banggar</th>
                                    <th style={{textAlign: 'center', minWidth: 80}}>Final</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredList.map(item => {
                                    const isRejected = Object.values(item.approvals).some(x => x.status === 'REJECTED');
                                    return (
                                        <tr key={item.id} className="table-row">
                                            <td style={{paddingLeft: 24}}>
                                                <div style={{fontWeight: 800, color: '#0f172a', fontSize: '1rem'}}>{item.orgName}</div>
                                                <div style={styles.moneyMeta}>
                                                    <DollarSign size={12}/> Plafon: Rp {formatRp(item.proposedBudgetTotal || 0)}
                                                </div>
                                                <div style={{marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: '#64748b'}}>
                                                    <Layers size={14}/> {item.currentFiles?.length || 1} Dokumen Lampiran
                                                </div>
                                            </td>
                                            <td style={{textAlign: 'center'}}>
                                                <span style={styles.versionBadge}>V{item.currentVersion || 1}</span>
                                                <div style={{fontSize:'0.7rem', color:'#94a3b8', marginTop: 8, fontWeight: 500}}>
                                                    {new Date(item.uploadedAt || item.versions[0].uploadedAt).toLocaleDateString('id-ID')}
                                                </div>
                                            </td>
                                            <td><StatusCell item={item} roleKey="bem_dagri"/></td>
                                            <td><StatusCell item={item} roleKey="bem_sekjen"/></td>
                                            <td><StatusCell item={item} roleKey="bem_bendahara"/></td>
                                            <td><StatusCell item={item} roleKey="dpm_banggar"/></td>
                                            <td style={{textAlign: 'center'}}>
                                                <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                                                    {item.status === 'APPROVED' ? (
                                                        <div style={{background: '#dcfce7', padding: 6, borderRadius: '50%'}}><CheckCircle size={20} color="#16a34a"/></div>
                                                    ) : isRejected ? (
                                                        <div style={{background: '#fee2e2', padding: 6, borderRadius: '50%'}} title="Ada Penolakan"><AlertCircle size={20} color="#dc2626"/></div>
                                                    ) : (
                                                        <div style={styles.dotPendingContainer} title="Sedang Berproses">
                                                            <div className="pulse-dot"></div>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                                {filteredList.length === 0 && (
                                    <tr>
                                        <td colSpan="7" style={{textAlign: 'center', padding: '60px 20px'}}>
                                            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
                                                <div style={{background: '#f1f5f9', padding: 16, borderRadius: '50%', marginBottom: 12}}>
                                                    <FileCheck size={32} color="#cbd5e1"/>
                                                </div>
                                                <span style={{fontSize: '0.9rem', fontWeight: 600, color: '#64748b'}}>Tidak ada dokumen RKT yang ditemukan.</span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* --- MODAL COCKPIT (THE REVIEW STATION) --- */}
            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay} className="modal-overlay-responsive">
                    <div style={styles.modalBox} className="modal-box-responsive">
                        
                        {/* Modal Header */}
                        <div style={styles.modalHeader} className="modal-header-responsive">
                            <div>
                                <h2 style={{margin: 0, fontSize: '1.4rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2}}>{selectedItem.orgName}</h2>
                                <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap'}}>
                                    <span style={styles.versionTag}>V{selectedItem.currentVersion}</span>
                                    <span style={{fontSize: '0.8rem', color: '#64748b'}}>
                                        Login: <strong style={{color: '#2563eb'}}>{getRoleLabel(reviewingRole)}</strong>
                                    </span>
                                </div>
                            </div>
                            <button onClick={closeReviewModal} style={styles.closeBtn} className="close-btn-mobile"><XCircle size={28}/></button>
                        </div>

                        {/* Tabs */}
                        <div style={styles.tabContainer} className="tab-container-responsive">
                            {[
                                { id: 'INFO', label: 'Info', icon: <Info size={18} /> },
                                { id: 'REVIEW', label: 'Form Keputusan', icon: <ClipboardCheck size={18} /> },
                                { id: 'DISKUSI', label: `Diskusi ${selectedItem.comments?.length > 0 ? `(${selectedItem.comments.length})` : ''}`, icon: <MessageCircle size={18} /> },
                                { id: 'HISTORY', label: 'Log', icon: <ScrollText size={18} /> }
                            ].map(tab => (
                                <button 
                                    key={tab.id}
                                    onClick={() => setModalTab(tab.id)} 
                                    style={modalTab === tab.id ? styles.tabActive : styles.tab}
                                    className="tab-btn-responsive"
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                                        {React.cloneElement(tab.icon, { 
                                            // Efek warna dinamis: Ikon ikut berubah warna saat tab aktif
                                            color: modalTab === tab.id ? '#2563eb' : '#64748b',
                                            strokeWidth: modalTab === tab.id ? 2.5 : 2
                                        })}
                                        <span>{tab.label}</span>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Modal Body Grid */}
                        <div style={styles.modalGrid} className="responsive-modal-grid">
                            
                            {/* KIRI: PANEL PENDUKUNG (File & Stat) */}
                            {modalTab !== 'HISTORY' && (
                                <div style={styles.leftPanel} className="left-panel-responsive">
                                    <QuickStats uploadedAt={selectedItem.uploadedAt || selectedItem.versions[selectedItem.versions.length-1].uploadedAt} history={selectedItem.history} />
                                    
                                    {/* Multi-File Viewer */}
                                    <div style={{...styles.pdfCard, padding: 20}}>
                                        <h4 style={{fontSize: '0.8rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 16}}>Dokumen Pengajuan</h4>
                                        <div style={{display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 250, overflowY: 'auto', paddingRight: 4}}>
                                            {renderFiles && renderFiles.length > 0 ? (
                                                renderFiles.map((docItem, idx) => (
                                                    <a key={idx} href={safeHref(docItem.fileUrl)} target="_blank" rel="noreferrer" style={styles.fileLinkBox} className="file-link-hover">
                                                        <FileText size={18} color="#2563eb" style={{flexShrink: 0}}/>
                                                        <span style={{whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{docItem.originalName || docItem.fileName}</span>
                                                        <ExternalLink size={14} color="#94a3b8" style={{marginLeft: 'auto', flexShrink: 0}}/>
                                                    </a>
                                                ))
                                            ) : selectedItem.currentFileUrl ? (
                                                <a href={safeHref(selectedItem.currentFileUrl)} target="_blank" rel="noreferrer" style={styles.fileLinkBox} className="file-link-hover">
                                                    <FileText size={18} color="#2563eb" />
                                                    <span>Dokumen Proposal (Legacy)</span>
                                                    <ExternalLink size={14} color="#94a3b8" style={{marginLeft: 'auto'}}/>
                                                </a>
                                            ) : (
                                                <span style={{fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic'}}>File tidak ditemukan.</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Budget Info */}
                                    <div style={{marginTop: 24}}>
                                        <h4 style={{fontSize: '0.8rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12}}>Ringkasan Anggaran</h4>
                                        <div style={styles.budgetHighlightCard}>
                                            <div style={styles.budgetLabel}>Pagu Diajukan (Rp)</div>
                                            <div style={styles.budgetValue}>{formatRp(selectedItem.proposedBudgetTotal || 0)}</div>
                                            
                                            {selectedItem.finalBudgetLimit && (
                                                <div style={{marginTop: 16, paddingTop: 16, borderTop: '1px dashed #e2e8f0'}}>
                                                    <div style={styles.budgetLabel}>Disetujui Banggar</div>
                                                    <div style={{...styles.budgetValue, color:'#16a34a'}}>{formatRp(selectedItem.finalBudgetLimit)}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div style={{marginTop: 24}}>
                                        <RevisionHistoryWidget history={selectedItem.history} />
                                    </div>
                                </div>
                            )}

                            {/* KANAN: KONTEN UTAMA SESUAI TAB */}
                            <div style={modalTab === 'HISTORY' ? {padding: '40px 24px', overflowY:'auto', gridColumn: '1 / -1', background: '#f8fafc'} : styles.rightPanel} className="right-panel-responsive">
                                
                                {modalTab === 'INFO' && (
                                    <div style={{padding: '32px 24px'}} className="mobile-pad">
                                        <div style={styles.infoBox}>
                                            <h4 style={{margin: '0 0 20px', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800}}>Detail Administrasi</h4>
                                            <div style={styles.metaRow}><Building2 size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Organisasi</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{selectedItem.orgName}</span></div>
                                            <div style={styles.metaRow}><Calendar size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Periode</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{selectedItem.periode}</span></div>
                                            <div style={styles.metaRow}><History size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Versi</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>V{selectedItem.currentVersion}</span></div>
                                            <div style={styles.metaRow}><Clock size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Diunggah pd</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{formatDate(selectedItem.uploadedAt || selectedItem.versions[selectedItem.versions.length-1].uploadedAt)}</span></div>
                                        </div>
                                        
                                        <div style={{marginTop: 40}}>
                                            <h4 style={{margin: '0 0 20px', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800}}>Status Persetujuan Kolektif</h4>
                                            <div style={styles.statusGrid} className="status-grid-responsive">
                                                {['bem_dagri', 'bem_sekjen', 'bem_bendahara', 'dpm_banggar'].map(r => {
                                                    const d = selectedItem.approvals[r];
                                                    return (
                                                        <div key={r} style={{padding: 16, border: '1px solid #e2e8f0', borderRadius: 16, background: d.status==='APPROVED'?'#f0fdf4': d.status==='REJECTED'?'#fef2f2':'#fff'}}>
                                                            <div style={{fontSize:'0.75rem', fontWeight:800, color:'#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px'}}>{getRoleLabel(r)}</div>
                                                            <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize:'0.9rem', fontWeight:800, color: d.status==='APPROVED'?'#16a34a': d.status==='REJECTED'?'#dc2626':'#64748b'}}>
                                                                {d.status === 'APPROVED' ? <CheckCircle2 size={18}/> : d.status === 'REJECTED' ? <XCircle size={18}/> : <Clock size={18}/>}
                                                                {d.status === 'WAITING' ? 'Menunggu' : d.status}
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'REVIEW' && (
                                    <div style={{padding: '32px 24px'}} className="mobile-pad">
                                        <h4 style={{fontSize: '1.3rem', color: '#0f172a', fontWeight: 800, marginBottom: 24}}>Eksekusi Form Review</h4>
                                        
                                        {(reviewingRole === 'bem_bendahara' || reviewingRole === 'dpm_banggar') && (
                                            <div style={{marginBottom: 32, background: '#f0fdf4', padding: 20, borderRadius: 16, border: '1px solid #bbf7d0'}}>
                                                <label style={{...styles.label, color: '#166534', fontSize: '0.95rem'}}>
                                                    {reviewingRole === 'dpm_banggar' ? 'Penetapan Pagu Final Organisasi' : 'Rekomendasi Nominal Anggaran'}
                                                </label>
                                                <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 12}}>
                                                    <span style={{fontWeight: 800, color: '#16a34a', fontSize: '1.3rem'}}>Rp</span>
                                                    <input 
                                                        type="text" 
                                                        style={{...styles.input, fontWeight: 800, fontSize:'1.4rem', border: 'none', background: 'transparent', borderBottom: '3px solid #16a34a', borderRadius: 0, padding: '4px 0', color: '#0f172a'}} 
                                                        placeholder="0"
                                                        value={budgetInput}
                                                        onChange={handleBudgetChange}
                                                    />
                                                </div>
                                                <small style={{color:'#15803d', fontWeight: 500, display: 'block', marginTop: 12, lineHeight: 1.4}}>
                                                    {reviewingRole === 'dpm_banggar' ? 'Peringatan: Nominal ini akan mengunci batas maksimal input proker Ormawa.' : 'Nominal ini akan menjadi referensi bagi Banggar DPM.'}
                                                </small>
                                            </div>
                                        )}

                                        <div style={{marginBottom: 24}}>
                                            <label style={styles.label}>Pilih Tag Cepat (Alasan Utama)</label>
                                            <div style={{display:'flex', flexWrap:'wrap', gap: 10, marginTop: 10}}>
                                                {['Format Salah', 'Anggaran Tidak Rasional', 'Typo/Ejaan', 'Tanda Tangan Kurang', 'Program Tidak Sesuai GBHK'].map(tag => (
                                                    <button key={tag} onClick={() => handleTagClick(tag)} style={quickTags.includes(tag) ? styles.tagActive : styles.tag}>{tag}</button>
                                                ))}
                                            </div>
                                        </div>

                                        <div style={{marginBottom: 24}}>
                                            <label style={styles.label}>Catatan Detail (Wajib jika menolak)</label>
                                            <textarea rows={5} style={{...styles.textArea, marginTop: 10}} placeholder="Tuliskan masukan spesifik untuk direvisi..." value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} />
                                        </div>

                                        <div style={{marginBottom: 32}}>
                                            <label style={styles.label}>Upload File Coretan (Opsional)</label>
                                            <div style={styles.uploadArea}>
                                                <UploadCloud size={28} color="#94a3b8" style={{marginBottom: 12}}/> 
                                                <label htmlFor="feedbackFile" style={{cursor:'pointer', fontSize:'0.9rem', color:'#2563eb', fontWeight: 700, display: 'block'}}>
                                                    {feedbackFile ? feedbackFile.name : 'Pilih file PDF feedback'}
                                                </label>
                                                <input type="file" id="feedbackFile" accept="application/pdf" hidden onChange={e=>setFeedbackFile(e.target.files[0])}/>
                                                {feedbackFile && <button onClick={()=>setFeedbackFile(null)} style={{marginTop: 12, background:'#fef2f2', border:'none', color:'#ef4444', padding: '6px 16px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer'}}>Batal Upload</button>}
                                            </div>
                                        </div>

                                        <div style={{display:'flex', gap: 16}} className="action-buttons-mobile">
                                            <button onClick={()=>handleSubmitReview('REJECTED')} disabled={isProcessing} style={styles.btnReject}>{isProcessing ? <Loader2 className="spin" size={18}/> : <XCircle size={18}/>} Tolak / Revisi</button>
                                            <button onClick={()=>handleSubmitReview('APPROVED')} disabled={isProcessing} style={styles.btnApprove}>{isProcessing ? <Loader2 className="spin" size={18}/> : <CheckCircle2 size={18}/>} Sahkan Dokumen</button>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'DISKUSI' && (
                                    <div style={{height: '100%', display:'flex', flexDirection:'column'}}>
                                        <div style={{flex:1, overflowY:'auto', padding: '24px 16px', background: '#f8fafc'}} ref={chatContainerRef}>
                                            {selectedItem.comments?.length > 0 ? (
                                                selectedItem.comments.map((c, i) => <ChatBubble key={i} comment={c} isMe={c.role !== 'ORMAWA'} />)
                                            ) : (
                                                <div style={{textAlign: 'center', color: '#94a3b8', marginTop: 60}}>
                                                    <MessageSquare size={48} style={{opacity: 0.3, marginBottom: 16}}/>
                                                    <p style={{fontSize: '1.1rem', color: '#64748b', fontWeight: 600}}>Belum ada obrolan.</p>
                                                    <p style={{fontSize: '0.9rem', padding: '0 20px'}}>Mulai diskusi dengan Ormawa jika ada hal yang kurang jelas.</p>
                                                </div>
                                            )}
                                        </div>
                                        <div style={styles.chatInputArea} className="chat-input-mobile">
                                            <input style={styles.chatInput} value={chatMsg} onChange={e=>setChatMsg(e.target.value)} placeholder="Ketik pesan..." onKeyPress={e=>e.key==='Enter' && sendComment()}/>
                                            <button onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'HISTORY' && (
                                    <div style={{maxWidth: 800, margin: '0 auto', paddingBottom: 40}}>
                                        <h3 style={{fontSize: '1.2rem', color: '#0f172a', fontWeight: 800, marginBottom: 24}}>Log Aktivitas Sistem</h3>
                                        <div style={{paddingLeft: 4}}>
                                            {selectedItem.history?.slice().reverse().map((log, i, arr) => (
                                                <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            <style>{`
                /* ANIMASI & EFEK UMUM */
                .spin { animation: spin 1s linear infinite; } 
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } 
                @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
                @keyframes modalFadeIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
                .pulse-dot { width: 10px; height: 10px; background-color: #f59e0b; border-radius: 50%; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
                @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }

                /* CSS MURNI UNTUK HOVER & TABEL PREMIUM */
                .table th { 
                    text-align: left !important; 
                    padding: 18px 24px !important; 
                    background: #f1f5f9 !important; 
                    color: #475569 !important; 
                    font-size: 0.75rem !important; 
                    font-weight: 800 !important; 
                    text-transform: uppercase !important; 
                    border-bottom: 2px solid #cbd5e1 !important; 
                    letter-spacing: 0.05em; 
                    white-space: nowrap; 
                }
                .table th:last-child { text-align: center !important; }
                .table td { 
                    padding: 24px !important; 
                    border-bottom: 1px solid #f1f5f9 !important; 
                    vertical-align: middle !important; 
                }
                .table th:first-child, .table td:first-child { padding-left: 32px !important; }
                .table th:last-child, .table td:last-child { padding-right: 32px !important; }
                
                /* EFEK HOVER PC */
                @media (min-width: 1025px) {
                    .table-row { transition: all 0.2s ease; }
                    .table-row:hover { background-color: #f8fafc; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
                    .table-row:hover button { transform: scale(1.05); }
                    .file-link-hover:hover { background-color: #eff6ff !important; border-color: #bfdbfe !important; transform: translateY(-2px); }
                    .hover-bg-orange:hover { background-color: #fed7aa !important; }
                    .close-btn-mobile:hover { background-color: #e2e8f0 !important; }
                }

                /* ========================================= */
                /* CSS RESPONSIVE UTAMA (MEDIA QUERIES)      */
                /* ========================================= */

                /* UNTUK TABLET (Layar dibawah 1024px) */
                @media (max-width: 1024px) {
                    /* KUNCI PERBAIKAN: Gunakan display block agar panel kiri dan kanan tidak menyusut paksa */
                    .responsive-modal-grid {
                        display: block !important; 
                        overflow-y: auto !important; 
                    }
                    .left-panel-responsive {
                        border-right: none !important;
                        border-bottom: 1px solid #e2e8f0;
                        padding: 24px !important;
                        height: auto !important;
                    }
                    .right-panel-responsive {
                        overflow-y: visible !important;
                        flex: none !important;
                        height: auto !important;
                    }
                    .table td, .table th { padding: 16px 12px !important; }
                }

                /* UNTUK HP / SMARTPHONE (Layar dibawah 768px) */
                @media (max-width: 768px) {
                    /* Jarak Aman Utama */
                    .page-container { padding: 20px 14px !important; }
                    .page-title { font-size: 1.6rem !important; }
                    
                    /* Header & Filter numpuk ke bawah */
                    .header-responsive { flex-direction: column !important; align-items: stretch !important; gap: 16px; margin-bottom: 24px !important; }
                    .legend-box { width: 100%; text-align: left !important; box-sizing: border-box; max-width: 100% !important; }
                    .controls-responsive { flex-direction: column !important; align-items: stretch !important; gap: 12px !important;}
                    .search-box-wrap { width: 100%; flex: none !important; box-sizing: border-box; }
                    .filter-wrapper { width: 100%; flex: none !important; box-sizing: border-box; }

                    /* Modal di HP jadi Full Screen */
                    .modal-overlay-responsive { padding: 0 !important; }
                    .modal-box-responsive { 
                        height: 100vh !important; 
                        width: 100% !important; 
                        border-radius: 0 !important; 
                    }
                    .modal-header-responsive { padding: 16px !important; flex-wrap: wrap; }
                    .mobile-pad { padding: 20px 16px !important; }
                    
                    /* Tab bisa di-scroll ke samping di HP */
                    .tab-container-responsive {
                        overflow-x: auto !important;
                        white-space: nowrap !important;
                        padding: 0 8px !important;
                        -webkit-overflow-scrolling: touch;
                        flex-wrap: nowrap !important;
                    }
                    .tab-btn-responsive { flex: 0 0 auto !important; padding: 12px 16px !important; font-size: 0.85rem !important; }
                    
                    /* Status & Tombol */
                    .status-grid-responsive { grid-template-columns: 1fr !important; gap: 12px !important; }
                    .action-buttons-mobile { flex-direction: column !important; gap: 12px !important; }
                    .action-buttons-mobile button { padding: 14px !important; font-size: 0.95rem !important; }

                    /* Chat & Timeline */
                    .chat-input-mobile { padding: 16px !important; }
                    .mobile-chat-avatar { display: none !important; } /* Sembunyikan avatar chat di HP agar teks muat */
                    .timeline-header-responsive { flex-direction: column !important; align-items: flex-start !important; gap: 4px !important; }
                    .timeline-date-responsive { text-align: left !important; display: flex; gap: 8px; align-items: center; margin-top: 4px; }
                }
            `}</style>
        </div>
    );
};

// --- STYLES (PURE INLINE APPROACH) ---
const styles = {
    container: { fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: '40px', backgroundColor: '#f8fafc', color: '#1e293b', minHeight: '100vh', boxSizing: 'border-box' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    // Header
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 20 },
    title: { fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px', color: '#0f172a' },
    subtitle: { color: '#64748b', margin: '6px 0 0 0', fontSize: '1rem', fontWeight: 500 },
    legendBox: { 
        background: 'white', 
        padding: '16px 24px', 
        borderRadius: 16, 
        border: '1px solid #e2e8f0', 
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' 
        /* textAlign: 'right', flex, dan maxWidth dihapus agar rapi memeluk konten */
    },
    permBadge: { background: '#eff6ff', color: '#2563eb', fontSize: '0.75rem', fontWeight: 800, padding: '6px 12px', borderRadius: 20, border: '1px solid #bfdbfe', display: 'inline-flex', alignItems: 'center', gap: 6 },
    
    // Filters & Controls
    controls: { display: 'flex', gap: 16, marginBottom: 28, flexWrap: 'wrap' },
    searchBox: { flex: '1 1 300px', display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '0 16px', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)', transition: '0.2s' },
    searchInput: { border: 'none', padding: '14px', outline: 'none', width: '100%', fontSize: '0.95rem', background: 'transparent', color: '#0f172a', fontWeight: 500 },
    filterSelect: { 
        padding: '14px 44px', 
        borderRadius: '14px', 
        border: '1px solid #e2e8f0', 
        background: 'white', 
        cursor: 'pointer', 
        fontSize: '0.95rem', 
        fontWeight: 700, 
        color: '#334155', 
        outline: 'none', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
        appearance: 'none', 
        WebkitAppearance: 'none',
        width: '100%',
        minWidth: '240px'
    },

    // Table Context
    tableCard: { background: 'white', borderRadius: 20, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', width: '100%' },
    table: { width: '100%', borderCollapse: 'collapse', minWidth: 900 },
    moneyMeta: { fontSize: '0.75rem', color: '#047857', marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, background: '#ecfdf5', padding: '4px 10px', borderRadius: 6, border: '1px solid #a7f3d0' },
    versionBadge: { background: '#1e293b', color: 'white', padding: '4px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 800, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
    actionBtn: { border: 'none', padding: '10px 20px', borderRadius: 10, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 800, transition: '0.2s', boxShadow: '0 4px 6px rgba(37, 99, 235, 0.15)' },
    statusBadge: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 800 },
    dotPendingContainer: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%', background: '#fffbeb', border: '1px solid #fde68a' },

    // MODAL STYLES
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(4px)', padding: 20, boxSizing: 'border-box' },
    modalBox: { background: 'white', width: '100%', maxWidth: 1200, height: '90vh', borderRadius: 24, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', animation: 'modalFadeIn 0.2s ease-out' },
    modalHeader: { padding: '24px 32px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', flexShrink: 0 },
    versionTag: { background: '#f1f5f9', color: '#475569', fontSize: '0.75rem', padding: '4px 10px', borderRadius: 6, fontWeight: 800 },
    closeBtn: { background: '#f8fafc', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', color: '#64748b', transition: '0.2s', flexShrink: 0 },
    
    modalGrid: { display: 'grid', gridTemplateColumns: '340px 1fr', flex: 1, overflow: 'hidden' }, 
    leftPanel: { padding: 32, background: '#f8fafc', borderRight: '1px solid #e2e8f0', overflowY: 'auto', display: 'flex', flexDirection: 'column' },
    rightPanel: { display: 'flex', flexDirection: 'column', overflowY: 'auto' },
    
    budgetHighlightCard: { background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20, boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    budgetLabel: { fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 800 },
    budgetValue: { fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginTop: 6 },
    
    pdfCard: { background: 'white', borderRadius: 16, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    fileLinkBox: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, textDecoration: 'none', color: '#1e293b', fontSize: '0.85rem', fontWeight: 700, transition: '0.2s' },
    
    tabContainer: { display: 'flex', borderBottom: '1px solid #e2e8f0', background: 'white', padding: '0 24px', flexShrink: 0, gap: 4 },
    tab: { padding: '18px 24px', border: 'none', background: 'white', cursor: 'pointer', color: '#64748b', fontWeight: 700, fontSize: '0.9rem', borderBottom: '3px solid transparent', transition: '0.2s', outline: 'none' },
    tabActive: { padding: '18px 24px', border: 'none', background: 'white', cursor: 'pointer', color: '#2563eb', fontWeight: 800, fontSize: '0.9rem', borderBottom: '3px solid #2563eb', outline: 'none' },
    
    label: { display: 'block', fontSize: '0.9rem', fontWeight: 800, color: '#1e293b', marginBottom: 8 },
    input: { padding: '12px 16px', borderRadius: 12, border: '1px solid #cbd5e1', fontSize: '1rem', width: '100%', outlineColor: '#2563eb', boxSizing: 'border-box' },
    tag: { padding: '8px 16px', borderRadius: 20, border: '1px solid #cbd5e1', background: 'white', color: '#475569', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, transition: '0.2s' },
    tagActive: { padding: '8px 16px', borderRadius: 20, border: '1px solid #2563eb', background: '#eff6ff', color: '#2563eb', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 800 },
    textArea: { width: '100%', padding: '16px', borderRadius: 16, border: '1px solid #cbd5e1', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.95rem', outlineColor: '#2563eb', resize: 'vertical' },
    uploadArea: { border: '2px dashed #cbd5e1', padding: 24, borderRadius: 16, textAlign: 'center', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: '0.2s' },

    btnApprove: { background: '#10b981', color: 'white', border: 'none', padding: '16px', borderRadius: 14, fontWeight: 800, fontSize: '1rem', cursor: 'pointer', flex: 1, display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', boxShadow: '0 8px 16px rgba(16,185,129,0.25)', transition: '0.2s' },
    btnReject: { background: 'white', color: '#ef4444', border: '2px solid #fecaca', padding: '16px', borderRadius: 14, fontWeight: 800, fontSize: '1rem', cursor: 'pointer', flex: 1, display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', transition: '0.2s' },
    
    // Chat
    chatInputArea: { display: 'flex', gap: 12, padding: '20px 24px', borderTop: '1px solid #e2e8f0', background: 'white', flexShrink: 0 },
    chatInput: { flex: 1, padding: '14px 20px', borderRadius: 30, border: '1px solid #cbd5e1', outline: 'none', background: '#f8fafc', fontSize: '0.95rem', fontFamily: 'inherit', boxSizing: 'border-box' },
    chatSendBtn: { background: '#2563eb', color: 'white', border: 'none', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(37,99,235,0.3)', transition: '0.2s', flexShrink: 0 },
    
    statusGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
    infoBox: { padding: 24, border: '1px solid #e2e8f0', borderRadius: 16, background: '#f8fafc' },
    metaRow: { marginBottom: 16, fontSize: '0.95rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 12 }
};

export default RktVerifikasi;