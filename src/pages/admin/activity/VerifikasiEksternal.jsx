// src/pages/admin/activity/VerifikasiEksternal.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import { 
    collection, query, where, onSnapshot, doc, updateDoc, arrayUnion 
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { useAdmin } from '../../../layouts/AdminLayout';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import {
  FileText,
  Search,
  Eye,
  Clock,
  ArrowLeft,
  DollarSign,
  PenTool,
  History,
  Calendar,
  ShieldCheck,
  Building2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  FileCheck,
  Paperclip,
  Archive,
  UploadCloud,
  MapPin,
  CheckCircle,
  Send,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Mail,
  X,
  Download,
  Briefcase,
  LockKeyhole,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

// --- HELPERS ---
const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);

// Tambahkan blok ini
const TARGET_OPTIONS = [
    { id: 'bem_dagri', label: 'Kementerian Dalam Negeri (BEM)' },
    { id: 'bem_sekjen', label: 'Sekretaris Jenderal (BEM)' },
    { id: 'bem_keu', label: 'Kementerian Keuangan (BEM)' },
    { id: 'dpm_banggar', label: 'Badan Anggaran (DPM)' }
];

// --- COMPONENTS KECIL (Reused for Consistency) ---

const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    const theme = type === 'error' 
        ? { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', icon: <AlertCircle size={20}/> }
        : { bg: '#F0FDF4', text: '#166534', border: '#BBF7D0', icon: <CheckCircle2 size={20}/> };
    return (
        <div style={{ 
            position: 'fixed', bottom: 32, right: 32, backgroundColor: theme.bg, color: theme.text, 
            padding: '14px 20px', borderRadius: 12, zIndex: 10005, border: `1px solid ${theme.border}`,
            boxShadow: '0 10px 30px -5px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', gap: 12, fontWeight: 600,
            fontSize: '0.9rem', animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
            {theme.icon} {message}
        </div>
    );
};

// [BARU] Dashboard Status Eksternal (Kolektif)
const ExternalFeedbackBoard = ({ title, approvals, type, isActive }) => {
    const roles = [
        { key: 'bem_dagri', label: 'DAGRI', icon: <Building2 size={16}/> },
        { key: 'bem_sekjen', label: 'SEKJEN', icon: <FileCheck size={16}/> },
        { key: 'bem_keu', label: 'KEUANGAN', icon: <DollarSign size={16}/> },
        { key: 'dpm_banggar', label: 'BANGGAR', icon: <ShieldCheck size={16}/> }
    ];

    // Tema Warna
    const isLpj = type === 'LPJ';
    const theme = {
        headerBg: isActive ? (isLpj ? '#FDF2F8' : '#EFF6FF') : '#F1F5F9', // Pink/Biru/Abu
        headerText: isActive ? (isLpj ? '#9D174D' : '#1E3A8A') : '#64748B',
        borderColor: isActive ? (isLpj ? '#FBCFE8' : '#BFDBFE') : '#E2E8F0',
        cardBg: isActive ? '#FFF' : '#FAFAFA' // Abu-abu jika tidak aktif/history
    };

    return (
        <div style={{
            border: `1px solid ${theme.borderColor}`, 
            borderRadius: 12, 
            overflow: 'hidden', 
            marginBottom: 20
        }}>
            {/* Header Kotak */}
            <div style={{
                padding: '10px 16px', 
                background: theme.headerBg, 
                borderBottom: `1px solid ${theme.borderColor}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
                <div style={{fontSize:'0.8rem', fontWeight: 700, color: theme.headerText, textTransform:'uppercase', display:'flex', gap:8, alignItems:'center'}}>
                    {isActive ? (isLpj ? <ShieldCheck size={14}/> : <FileText size={14}/>) : <CheckCircle2 size={14}/>}
                    {title}
                </div>
                {!isActive && <div style={{fontSize:'0.7rem', fontWeight:600, color:'#16A34A', background:'#DCFCE7', padding:'2px 8px', borderRadius:10}}>SELESAI</div>}
            </div>

            {/* Grid Status */}
            <div style={{padding: 16, background: theme.cardBg, display:'grid', gridTemplateColumns:'repeat(2, 1fr)', gap:12}}>
                {roles.map((role) => {
                    // Logic Data: 
                    // Jika ini board HISTORY (Proposal saat fase LPJ), kita anggap semua APPROVED (simulasi visual) 
                    // ATAU ambil dari approvalsKM jika backend Anda menyimpannya. 
                    // *Disini kita pakai logic visual sederhana: Jika isActive=false, kita anggap Done.
                    
                    const data = approvals?.[role.key];
                    const status = isActive ? (data?.status || 'WAITING') : 'APPROVED'; 
                    
                    let iconColor = '#64748B';
                    let icon = <Clock size={16}/>;

                    if (status === 'APPROVED') { iconColor = '#166534'; icon = <CheckCircle2 size={16}/>; }
                    else if (status === 'REJECTED') { iconColor = '#991B1B'; icon = <XCircle size={16}/>; }

                    return (
                        <div key={role.key} style={{display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px dashed #E2E8F0', paddingBottom:8}}>
                            <div style={{fontSize:'0.75rem', fontWeight:600, color: isActive ? '#334155' : '#94A3B8'}}>{role.label}</div>
                            <div style={{color: isActive ? iconColor : '#166534'}} title={status}>{icon}</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ... (Komponen Kecil Lainnya: DateSeparator, ChatBubble, TimelineItem, DocumentViewer, LpjAuditWidget, CommitteeInfo, RevisionHistoryWidget, DispositionCard, ChatInterface) ...
// Pastikan meng-copy semua komponen kecil dari VerifikasiInternal sebelumnya, 
// SAYA AKAN TULIS ULANG YANG PENTING DI SINI AGAR TIDAK HILANG:


const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const ChatBubble = ({ comment, isMe }) => {
    // Warna bubble berdasarkan role spesifik
    const getRoleStyle = (role) => {
        const r = role?.toUpperCase() || '';
        if (r.includes('BENDAHARA') || r.includes('KEUANGAN')) return { bg: '#F0FDF4', text: '#166534', border: '#BBF7D0', label: 'BENDUM' };
        if (r.includes('SEKJEN') || r.includes('SEKRETARIS')) return { bg: '#FFFBEB', text: '#B45309', border: '#FDE68A', label: 'SEKJEN' };
        if (r.includes('KETUA') || r.includes('PRESIDEN')) return { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', label: 'KETUA' };
        if (r.includes('DIVISI')) return { bg: '#EFF6FF', text: '#1E40AF', border: '#BFDBFE', label: 'DIVISI' };
        return { bg: '#F8FAFC', text: '#475569', border: '#E2E8F0', label: 'SYSTEM' };
    };

    const style = getRoleStyle(comment.position || comment.role); // Prioritaskan jabatan spesifik

    return (
        <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: isMe ? 'flex-end' : 'flex-start', 
            marginBottom: 16, 
            marginTop: 4 
        }}>
            <div style={{display:'flex', gap: 10, flexDirection: isMe ? 'row-reverse' : 'row', maxWidth: '85%'}}>
                
                {/* 1. AVATAR INISIAL */}
                <div style={{
                    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                    background: isMe ? '#2563EB' : '#FFF', 
                    border: isMe ? 'none' : `1px solid ${style.border}`,
                    color: isMe ? '#FFF' : style.text,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                }}>
                    {getInitials(comment.sender)}
                </div>

                {/* 2. ISI BUBBLE */}
                <div>
                    {/* Header Identitas */}
                    <div style={{
                        display:'flex', alignItems:'center', gap: 6, marginBottom: 4, 
                        justifyContent: isMe ? 'flex-end' : 'flex-start'
                    }}>
                        <span style={{fontSize:'0.75rem', fontWeight: 700, color: '#334155'}}>
                            {comment.sender}
                        </span>
                        <span style={{
                            fontSize:'0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                            background: style.bg, color: style.text, border: `1px solid ${style.border}`
                        }}>
                            {comment.position || style.label} {/* Tampilkan Jabatan Spesifik */}
                        </span>
                    </div>

                    {/* Bubble Text */}
                    <div style={{ 
                        padding: '10px 14px', borderRadius: 12, fontSize: '0.9rem', lineHeight: 1.5,
                        background: isMe ? '#EFF6FF' : '#FFF', // Warna bubble isi lebih netral
                        color: '#1E293B', 
                        border: `1px solid ${isMe ? '#BFDBFE' : '#E2E8F0'}`,
                        borderTopRightRadius: isMe ? 2 : 12, 
                        borderTopLeftRadius: isMe ? 12 : 2,
                        boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                    }}>
                        <div style={{whiteSpace: 'pre-wrap'}}>{comment.text}</div>
                    </div>
                    
                    {/* Footer Waktu */}
                    <div style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: 4, textAlign: isMe ? 'right' : 'left' }}>
                        {new Date(comment.timestamp).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                    </div>
                </div>
            </div>
        </div>
    );
};

const TimelineItem = ({ log, isLast }) => {
    const getConfig = (act) => {
        if (act.includes('APPROVE')) return { icon: <CheckCircle2 size={16}/>, color: '#16A34A', bg: '#DCFCE7' };
        if (act.includes('REJECT') || act.includes('REVISION')) return { icon: <XCircle size={16}/>, color: '#DC2626', bg: '#FEE2E2' };
        if (act.includes('SUBMIT')) return { icon: <Send size={16}/>, color: '#2563EB', bg: '#EFF6FF' };
        return { icon: <Clock size={16}/>, color: '#475569', bg: '#F8FAFC' };
    };
    const config = getConfig(log.action?.toUpperCase() || '');
    return (
        <div style={{display:'flex', gap: 16, position:'relative'}}>
            {!isLast && <div style={{position:'absolute', left: 15, top: 32, bottom: -16, width: 2, background: '#E2E8F0', zIndex: 0}}></div>}
            <div style={{width: 32, height: 32, borderRadius: '50%', background: config.bg, color: config.color, display:'flex', alignItems:'center', justifyContent:'center', zIndex: 1, flexShrink: 0, border: `2px solid #FFF`, boxShadow: '0 1px 2px rgba(0,0,0,0.1)'}}>{config.icon}</div>
            <div style={{flex:1, paddingBottom: 24}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 4}}>
                    <div><div style={{fontSize:'0.9rem', fontWeight: 700, color:'#1E293B'}}>{log.action.replace(/_/g, ' ')}</div><div style={{fontSize:'0.8rem', color:'#64748B'}}>{log.actor}</div></div>
                    <div style={{fontSize:'0.7rem', color:'#94A3B8', textAlign:'right'}}><div>{new Date(log.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}</div><div>{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</div></div>
                </div>
                {log.note && <div style={{marginTop: 8, background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, borderLeft: `3px solid ${config.color}`, fontSize: '0.85rem', color: '#475569', fontStyle: 'italic'}}>"{log.note}"</div>}
                {log.attachmentUrl && <a href={safeHref(log.attachmentUrl)} target="_blank" rel="noreferrer" style={styles.attachmentLink}><Download size={12}/> Unduh Lampiran</a>}
            </div>
        </div>
    );
};

const DocumentViewer = ({ doc }) => (
    <div style={styles.docItem}>
        <div style={{display:'flex', alignItems:'center', gap:12}}>
            <div style={styles.docIcon}><FileText size={20} color="#2563EB"/></div>
            <div style={{flex:1}}>
                <div style={styles.docName}>{doc.label}</div>
                <div style={styles.docType}>{doc.currentFile ? `Updated: ${new Date(doc.currentFile.uploadedAt).toLocaleDateString('id-ID')}` : 'Belum ada file'}</div>
            </div>
            {doc.currentFile && <a href={safeHref(doc.currentFile.url)} target="_blank" rel="noreferrer" style={styles.btnSmall}><Eye size={14}/> Buka</a>}
        </div>
    </div>
);

const LpjAuditWidget = ({ budgetPlan, budgetReal }) => {
    const plan = parseInt(budgetPlan)||0; const real = parseInt(budgetReal)||0; const balance = plan-real;
    return (
        <div style={{marginBottom:24, border:'1px solid #E2E8F0', borderRadius:12, padding:20, background:'#FFF'}}>
            <div style={{display:'flex', justifyContent:'space-between', marginBottom:12}}><span style={{fontWeight:700, color:'#334155'}}>Audit Keuangan</span><span style={{fontSize:'0.8rem', fontWeight:700, color: balance<0?'#DC2626':'#16A34A'}}>{balance<0?'DEFISIT':'SURPLUS'}</span></div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, textAlign:'center'}}>
                <div><div style={{fontSize:'0.7rem', color:'#64748B'}}>PAGU</div><div style={{fontWeight:700}}>{formatRp(plan)}</div></div>
                <div><div style={{fontSize:'0.7rem', color:'#64748B'}}>REALISASI</div><div style={{fontWeight:700}}>{formatRp(real)}</div></div>
                <div><div style={{fontSize:'0.7rem', color:'#64748B'}}>SISA</div><div style={{fontWeight:700, color:balance<0?'#DC2626':'#16A34A'}}>{formatRp(Math.abs(balance))}</div></div>
            </div>
        </div>
    )
};

const CommitteeInfo = ({ committee }) => (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:24}}>
        {['projectOfficer', 'secretary', 'treasurer'].map(role => (
            <div key={role} style={{background:'#F8FAFC', padding:12, borderRadius:10, border:'1px solid #E2E8F0'}}>
                <div style={{fontSize:'0.7rem', color:'#64748B', textTransform:'uppercase'}}>{role}</div>
                <div style={{fontWeight:700, fontSize:'0.85rem'}}>{committee?.[role] || '-'}</div>
            </div>
        ))}
    </div>
);

const QuickStats = ({ startDate, history }) => {
    const today = new Date();
    const eventDate = new Date(startDate);
    const diffTime = eventDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Hitung hanya yang REJECT/REVISION
    const revisionCount = history ? history.filter(log => 
        log.action.includes('REJECT') || log.action.includes('REVISION') || log.action.includes('RETURN')
    ).length : 0;

    let timeLabel = "Selesai";
    let timeColor = "#64748B";
    let timeBg = "#F1F5F9";

    if (diffDays > 0) {
        timeLabel = `H - ${diffDays}`;
        timeColor = diffDays < 7 ? "#DC2626" : "#2563EB"; 
        timeBg = diffDays < 7 ? "#FEF2F2" : "#EFF6FF";
    } else if (diffDays === 0) {
        timeLabel = "Hari Ini";
        timeColor = "#16A34A";
        timeBg = "#F0FDF4";
    }

    return (
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16}}>
            <div style={{background: timeBg, padding: 12, borderRadius: 10, border: `1px solid ${timeColor}20`, textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:timeColor, fontWeight:700, textTransform:'uppercase'}}>Waktu</div>
                <div style={{fontSize:'1.1rem', fontWeight:800, color:timeColor, marginTop:2}}>{timeLabel}</div>
            </div>
            <div style={{background: '#FFF7ED', padding: 12, borderRadius: 10, border: '1px solid #FFEDD5', textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:'#C2410C', fontWeight:700, textTransform:'uppercase'}}>Total Revisi</div>
                <div style={{fontSize:'1.1rem', fontWeight:800, color:'#9A3412', marginTop:2}}>{revisionCount}x</div>
            </div>
        </div>
    );
};

const RevisionHistoryWidget = ({ history }) => {
    const [isExpanded, setIsExpanded] = useState(false); // Default tertutup agar rapi

    const revisions = history?.filter(h => (h.action.includes('REJECT') || h.action.includes('REVISION') || h.action.includes('RETURN')) && h.note).reverse() || [];
    
    if (revisions.length === 0) return null;

    return (
        <div style={{marginBottom: 24, border: '1px solid #FDBA74', borderRadius: 12, overflow: 'hidden', background: '#FFF'}}>
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                style={{
                    width: '100%', padding: '12px 16px', background: '#FFEDD5', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer'
                }}
            >
                <div style={{display:'flex', alignItems:'center', gap:8, color: '#9A3412', fontWeight: 700, fontSize: '0.9rem'}}>
                    <History size={16}/> 
                    Riwayat Penolakan Sebelumnya ({revisions.length})
                </div>
                {isExpanded ? <ChevronUp size={16} color="#9A3412"/> : <ChevronDown size={16} color="#9A3412"/>}
            </button>
            
            {isExpanded && (
                <div style={{maxHeight: 250, overflowY: 'auto', padding: 16, background: '#FFF7ED'}}>
                    {revisions.map((rev, i) => (
                        <div key={i} style={{marginBottom: 12, borderBottom: '1px dashed #FED7AA', paddingBottom: 12}}>
                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4}}>
                                <div style={{fontSize: '0.8rem', fontWeight: 700, color: '#7C2D12'}}>
                                    {rev.actor} <span style={{fontWeight:400, opacity:0.8}}>({rev.role})</span>
                                </div>
                                <div style={{fontSize: '0.65rem', color: '#C2410C', opacity:0.8}}>
                                    {new Date(rev.timestamp).toLocaleDateString()}
                                </div>
                            </div>
                            <div style={{fontSize: '0.85rem', fontStyle: 'italic', color: '#431407', background:'rgba(255,255,255,0.5)', padding:8, borderRadius:6}}>
                                "{rev.note}"
                            </div>
                            {rev.attachmentUrl && (
                                <a href={safeHref(rev.attachmentUrl)} target="_blank" rel="noreferrer" style={{display:'inline-flex', alignItems:'center', gap:4, fontSize:'0.75rem', marginTop:6, textDecoration:'none', color:'#C2410C', fontWeight:600}}>
                                    <FileText size={12}/> Lihat Coretan
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const ChatInterface = ({ comments, onSend }) => {
    const [msg, setMsg] = useState(''); const endRef = useRef(null);
    useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [comments]);
    return (
        <div style={styles.chatContainer}>
            <div style={styles.chatWindow}>
                {comments.map((c, i) => <ChatBubble key={i} comment={c} isMe={c.role !== 'DIVISI'} />)}
                <div ref={endRef} />
            </div>
            <div style={styles.chatInputArea}>
                <input style={styles.chatInput} value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Tulis pesan..." onKeyPress={e=>{ if (e.key==='Enter') { onSend(msg); setMsg(''); } }}/>
                <button onClick={()=>{ onSend(msg); setMsg(''); }} style={styles.chatSendBtn}><Send size={18}/></button>
            </div>
        </div>
    )
};

const DispositionCard = ({ doc }) => (
    <div style={{background:'#FFF', border:'1px solid #BBF7D0', padding:16, borderRadius:12, display:'flex', gap:12, alignItems:'center'}}>
        <div style={{background:'#F0FDF4', padding:10, borderRadius:8, color:'#16A34A'}}><FileCheck size={20}/></div>
        <div style={{flex:1}}>
            <div style={{fontWeight:700, color:'#0F172A'}}>{doc.note}</div>
            <div style={{fontSize:'0.8rem', color:'#64748B'}}>{new Date(doc.uploadedAt).toLocaleDateString()}</div>
        </div>
        <a href={safeHref(doc.url)} target="_blank" rel="noreferrer" style={styles.btnSmall}><Download size={14}/></a>
    </div>
);

const BudgetAnalytics = ({ budgetDetails }) => {
    if (!budgetDetails || budgetDetails.length === 0) return null;

    // Urutkan item dari yang termahal
    const sortedItems = [...budgetDetails].sort((a, b) => b.total - a.total).slice(0, 3);
    const totalBudget = budgetDetails.reduce((acc, curr) => acc + curr.total, 0);

    return (
        <div style={{marginTop: 20, background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: 16}}>
            <h5 style={{margin: '0 0 12px', fontSize: '0.85rem', color: '#64748B', textTransform: 'uppercase', display:'flex', alignItems:'center', gap:6}}>
                <TrendingUp size={14}/> 3 Pengeluaran Terbesar
            </h5>
            <div style={{display:'flex', flexDirection:'column', gap:10}}>
                {sortedItems.map((item, idx) => {
                    const percent = Math.round((item.total / totalBudget) * 100);
                    return (
                        <div key={idx}>
                            <div style={{display:'flex', justifyContent:'space-between', fontSize:'0.8rem', marginBottom:4}}>
                                <span style={{fontWeight:600, color:'#334155'}}>{item.item}</span>
                                <span style={{color:'#64748B'}}>{percent}%</span>
                            </div>
                            <div style={{width:'100%', height:6, background:'#F1F5F9', borderRadius:3, overflow:'hidden'}}>
                                <div style={{width: `${percent}%`, height:'100%', background: idx===0?'#EF4444':(idx===1?'#F59E0B':'#3B82F6')}}></div>
                            </div>
                            <div style={{fontSize:'0.75rem', color:'#94A3B8', marginTop:2}}>
                                {item.qty} x Rp {new Intl.NumberFormat('id-ID').format(item.price)} = <strong>Rp {new Intl.NumberFormat('id-ID').format(item.total)}</strong>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---
const VerifikasiEksternal = () => {
    const { profil, sysConfig, activeRole } = useAdmin(); 
    const navigate = useNavigate();
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";
    
    // State
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('PROPOSAL_IN'); 
    const [toast, setToast] = useState(null);
    
    // Modal Review
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [reviewingRole, setReviewingRole] = useState(null);
    const [reviewNote, setReviewNote] = useState('');
    const [feedbackFile, setFeedbackFile] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [modalTab, setModalTab] = useState('INFO'); 

    // Modal Disposisi
    const [isDispModalOpen, setIsDispModalOpen] = useState(false);
    const [dispFiles, setDispFiles] = useState([]); 
    const [tempDispNote, setTempDispNote] = useState(''); 

    const [isViewDispositionOpen, setIsViewDispositionOpen] = useState(false);
    
    // --- STATE KHUSUS SURAT BEBAS ---
    const [suratList, setSuratList] = useState([]);
    const [isSuratModalOpen, setIsSuratModalOpen] = useState(false);
    const [selectedSurat, setSelectedSurat] = useState(null);
    const [suratNote, setSuratNote] = useState('');
    
    // UBAH: Gunakan array untuk multi-file dan tambahkan Ref
    const [suratFeedbackFiles, setSuratFeedbackFiles] = useState([]); 
    const suratFileInputRef = useRef(null);

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    const handleFeedbackFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;
        
        const validFiles = [];
        for (let file of files) {
            if (file.type !== 'application/pdf') {
                showToast(`File ${file.name} harus berformat PDF!`, "error");
                continue;
            }
            if (file.size > 5 * 1024 * 1024) {
                showToast(`Ukuran ${file.name} melebihi 5MB!`, "error");
                continue;
            }
            validFiles.push(file);
        }
        
        setSuratFeedbackFiles(prev => [...prev, ...validFiles]);
        if (suratFileInputRef.current) suratFileInputRef.current.value = ""; 
    };

    const removeFeedbackFile = (indexToRemove) => {
        setSuratFeedbackFiles(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    // Role Detection
    const myRole = useMemo(() => {
        if (profil.role === 'master' || profil.role_global === 'master') return 'master';
        const division = (activeRole?.division || '').toLowerCase();
        const entity = (activeRole?.entity_id || '').toLowerCase();
        if (division.includes('dalam negeri') || division.includes('dagri')) return 'bem_dagri';
        if (division.includes('keuangan') || division.includes('bendahara')) return 'bem_keu';
        if (division.includes('sekretaris') || division.includes('sekjen')) return 'bem_sekjen';
        if (entity.includes('dpm') || division.includes('anggaran') || division.includes('banggar')) return 'dpm_banggar';
        return null; 
    }, [profil, activeRole]);

   // Fetch Data
    useEffect(() => {
        // --- GATE AKSES DATA ---
        // JANGAN pasang listener proposal/LPJ maupun surat apapun sebelum role
        // reviewer eksternal diketahui. Sebelumnya query proposal berjalan
        // unconditional saat mount, sehingga SELURUH proposal & LPJ se-KM
        // (RAB, dokumen, disposisi) ter-fetch ke client walau usernya bukan
        // reviewer (BEM Dagri/Sekjen/Kemenkeu, DPM Banggar) ataupun Master.
        if (!myRole) {
            setProposals([]);
            setSuratList([]);
            setLoading(false);
            return; // effect ini akan otomatis dipasang ulang saat myRole tersedia (ada di dependency array)
        }

        // 1. Query Proposal & LPJ
        const qProposal = query(
            collection(db, 'activity_proposals'),
            where('periode', '==', periodeAktif),
            where('status', 'in', ['WAITING_KM', 'REVISION_KM', 'APPROVED', 'SUBMITTED_TO_CAMPUS', 'WAITING_KM_LPJ', 'REVISION_LPJ_EXTERNAL', 'DONE', 'COMPLETED'])
        );
        const unsubProposal = onSnapshot(qProposal, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0));
            setProposals(list);

            if(selectedItem && !isSuratModalOpen) {
                const updated = list.find(i => i.id === selectedItem.id);
                if(updated) setSelectedItem({...updated, taskType: (updated.status.includes('LPJ') || updated.status === 'DONE') ? 'LPJ' : 'PROPOSAL'});
            }
            setLoading(false);
        });

        // 2. Query Surat Eksternal Bebas
        const qSurat = myRole === 'master'
            ? query(collection(db, 'external_letters'), where('periode', '==', periodeAktif))
            : query(collection(db, 'external_letters'),
                where('periode', '==', periodeAktif),
                where('targetRoles', 'array-contains', myRole)
            );

        const unsubSurat = onSnapshot(qSurat, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
            setSuratList(list);
        });

        return () => { unsubProposal(); unsubSurat(); };
    // Sengaja hanya selectedItem?.id: efek ini memanggil setSelectedItem (lihat di atas) sehingga selectedItem utuh = langganan ulang tanpa henti
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [periodeAktif, selectedItem?.id, myRole]);

    // Handlers
    const handleOpenReview = (item, roleKey) => {
        setSelectedItem({ 
            ...item, 
            taskType: (item.status.includes('LPJ') || item.status === 'DONE') ? 'LPJ' : 'PROPOSAL' 
        });
        
        // Tetap set role (untuk view as), tapi nanti di render kita kunci
        setReviewingRole(myRole === 'master' ? roleKey : myRole);
        
        setReviewNote('');
        setFeedbackFile(null);
        setModalTab('INFO'); // Default buka tab Info
        setIsModalOpen(true);
    };

    const submitReviewAction = async (decision) => {
        const currentActingRole = reviewingRole; 
        if (!currentActingRole) return showToast("Role tidak terdeteksi.", "error");
        if (decision === 'REJECTED' && !reviewNote) return showToast("Wajib isi catatan penolakan!", "error");

        setIsProcessing(true);
        try {
            const docRef = doc(db, 'activity_proposals', selectedItem.id);
            const now = new Date().toISOString();
            let attachmentUrl = null;

            if (feedbackFile) {
                const folder = [periodeAktif, "External_Feedback", selectedItem.activityName];
                attachmentUrl = await uploadToGoogleDrive(feedbackFile, folder);
            }

            // [PERBAIKAN 1] Tentukan Field Target berdasarkan Tipe Tugas
            // Jika LPJ -> simpan di 'approvalsLPJ'
            // Jika Proposal -> simpan di 'approvalsKM'
            const targetField = selectedItem.taskType === 'LPJ' ? 'approvalsLPJ' : 'approvalsKM';

            const updates = {
                [`${targetField}.${currentActingRole}.status`]: decision,
                [`${targetField}.${currentActingRole}.date`]: now,
                [`${targetField}.${currentActingRole}.approver`]: profil.namaTampilan,
                [`${targetField}.${currentActingRole}.note`]: reviewNote,
                [`${targetField}.${currentActingRole}.attachment`]: attachmentUrl
            };

            // [PERBAIKAN 2] Ambil data approval yang sesuai untuk pengecekan "Full Approved"
            // Gabungkan data lama dengan keputusan baru saat ini
            const existingApprovals = selectedItem[targetField] || {};
            const currentApprovals = { 
                ...existingApprovals, 
                [currentActingRole]: { status: decision } 
            };

            const requiredRoles = ['bem_dagri', 'bem_sekjen', 'bem_keu', 'dpm_banggar'];
            const isAllApproved = requiredRoles.every(r => currentApprovals[r]?.status === 'APPROVED');
            const hasRejection = requiredRoles.some(r => currentApprovals[r]?.status === 'REJECTED');
            
            let actionLog = "";

            if (selectedItem.taskType === 'PROPOSAL') {
                if (hasRejection) {
                    updates.status = 'REVISION_KM';
                    actionLog = `KM_REJECT_PROPOSAL [${currentActingRole.toUpperCase()}]`;
                } else if (isAllApproved) {
                    updates.status = 'APPROVED'; 
                    actionLog = "KM_APPROVE_PROPOSAL_FINAL";
                } else {
                    updates.status = 'WAITING_KM';
                    actionLog = `KM_APPROVE_PARTIAL [${currentActingRole.toUpperCase()}]`;
                }
            } else {
                // LOGIKA LPJ
                if (hasRejection) {
                    updates.status = 'REVISION_LPJ_EXTERNAL';
                    actionLog = `KM_REJECT_LPJ [${currentActingRole.toUpperCase()}]`;
                } else if (isAllApproved) {
                    updates.status = 'DONE'; 
                    actionLog = "KM_APPROVE_LPJ_FINAL_DONE";
                } else {
                    updates.status = 'WAITING_KM_LPJ';
                    actionLog = `KM_APPROVE_LPJ_PARTIAL [${currentActingRole.toUpperCase()}]`;
                }
            }

            updates.lastUpdated = now;
            updates.history = arrayUnion({
                action: actionLog, actor: profil.namaTampilan, role: currentActingRole.toUpperCase(), timestamp: now, note: reviewNote, attachmentUrl: attachmentUrl
            });

            await updateDoc(docRef, updates);
            
            // Update state lokal agar UI langsung berubah tanpa reload
            setSelectedItem(prev => ({
                ...prev,
                [targetField]: currentApprovals,
                status: updates.status || prev.status
            }));

            // 👇 TAMBAHKAN BLOK KODE NOTIFIKASI WA INI 👇
            const payloadData = {
                nama_org: selectedItem.orgName,
                nama_proker: selectedItem.activityName,
                reviewer: currentActingRole.toUpperCase().replace('_', ' '),
                catatan: reviewNote,
                wa_pj_kegiatan: selectedItem.wa_pj_kegiatan || null,
                link_portal: window.location.origin
            };

            if (updates.status === 'REVISION_KM' || updates.status === 'REVISION_LPJ_EXTERNAL') {
                // Kirim notif revisi ke Ormawa
                sendWaNotification('REVISI', selectedItem.orgId, payloadData);
            } else if (updates.status === 'APPROVED' || updates.status === 'DONE') {
                // Kirim notif selesai/ACC ke Ormawa
                sendWaNotification('APPROVED', selectedItem.orgId, payloadData);
            }
            // 👆 AKHIR BLOK KODE NOTIFIKASI WA 👆

            showToast(`Keputusan disimpan.`);
            setIsModalOpen(false);
        } catch (error) { console.error(error); showToast("Gagal menyimpan.", "error"); } 
        finally { setIsProcessing(false); }
    };

    const toggleLpjRequirement = async () => {
        if (!selectedItem) return;

        // Hanya Sekjen BEM atau Master yang berwenang mengubah kewajiban LPJ.
        // Sebelumnya fungsi ini tidak divalidasi sama sekali (bisa dipanggil siapapun)
        // dan history-nya selalu hardcode role 'SEKJEN_BEM' walau yang klik bukan Sekjen.
        if (myRole !== 'bem_sekjen' && myRole !== 'master') {
            return showToast("Akses Ditolak: Hanya Sekretaris Jenderal BEM atau Master yang berwenang mengubah status wajib LPJ.", "error");
        }

        // Toggle nilai kebalikannya (default true jika undefined)
        const currentVal = selectedItem.isLpjRequired !== false; // Default true
        const newVal = !currentVal;

        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), {
                isLpjRequired: newVal,
                // Log ke history agar transparan, pakai role AKTUAL yang bertindak
                history: arrayUnion({
                    action: newVal ? 'SET_LPJ_REQUIRED' : 'SET_LPJ_NOT_REQUIRED',
                    actor: profil.namaTampilan,
                    role: myRole.toUpperCase(),
                    timestamp: new Date().toISOString(),
                    note: newVal ? 'Mewajibkan pengumpulan LPJ' : 'Membebaskan kewajiban LPJ'
                })
            });
            showToast(newVal ? "LPJ Diwajibkan" : "LPJ Dibebaskan");
            
            // Update state lokal agar UI berubah langsung
            setSelectedItem(prev => ({ ...prev, isLpjRequired: newVal }));
        } catch (error) {
            console.error(error);
            showToast("Gagal update status LPJ", "error");
        }
    };

    const sendComment = async (text) => {
        if (!text.trim()) return;
        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), { 
                comments: arrayUnion({ id: Date.now().toString(), text, sender: profil.namaTampilan, role: reviewingRole?.toUpperCase(), timestamp: new Date().toISOString() }) 
            });
        } catch (e) { showToast("Gagal kirim pesan", "error"); }
    };

    const handleAddDispFile = (e) => {
        const file = e.target.files[0];
        if(!file) return;
        setDispFiles(prev => [...prev, { file, name: file.name, note: tempDispNote }]);
        setTempDispNote('');
    };

    const submitDisposition = async () => {
        if(dispFiles.length === 0) return showToast("Pilih file dulu!", "error");
        setIsProcessing(true);
        try {
            const folder = [periodeAktif, "Disposisi_Final", selectedItem.activityName];
            const uploaded = await Promise.all(dispFiles.map(async f => {
                const url = await uploadToGoogleDrive(f.file, folder);
                return { url, note: f.note || 'Dokumen Disposisi', fileName: f.name, uploadedAt: new Date().toISOString() };
            }));

            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), {
                dispositionDocuments: arrayUnion(...uploaded),
                history: arrayUnion({ action: 'UPLOAD_DISPOSITION', actor: profil.namaTampilan, timestamp: new Date().toISOString() })
            });

            // 👇 TAMBAHKAN TRIGGER WA DISPOSISI 👇
            const payloadData = {
                nama_org: selectedItem.orgName,
                hal_surat: tempDispNote || "Dokumen Pengesahan / Disposisi Baru",
                link_portal: window.location.origin,
                // TAMBAHKAN BARIS INI AGAR WA PJ TERBACA OLEH SISTEM
                wa_pj_kegiatan: selectedItem.wa_pj_kegiatan || null 
            };
            sendWaNotification('DISPOSISI', selectedItem.orgId, payloadData);
            // 👆 SELESAI 👇

            showToast("Disposisi diupload!");
            setIsDispModalOpen(false);
            setDispFiles([]);
        } catch(e) { showToast("Gagal upload.", "error"); }
        finally { setIsProcessing(false); }
    };

    const handleOpenSurat = (surat) => {
        setSelectedSurat(surat);
        setSuratNote('');
        setIsSuratModalOpen(true);
    };

    const submitSuratAction = async (decision) => {
        if (decision === 'REJECTED' && !suratNote) return showToast("Wajib isi alasan penolakan!", "error");
        setIsProcessing(true);
        try {
            // --- UPLOAD MULTI FILE ---
            let uploadedAttachments = [];
            if (suratFeedbackFiles.length > 0) {
                const folder = [periodeAktif, "Surat_Balasan", myRole];
                uploadedAttachments = await Promise.all(
                    suratFeedbackFiles.map(async (file) => {
                        const url = await uploadToGoogleDrive(file, folder);
                        return { fileName: file.name, fileUrl: url };
                    })
                );
            }

            // Simpan status spesifik beserta array file lampirannya
            await updateDoc(doc(db, 'external_letters', selectedSurat.id), {
                [`responses.${myRole}.status`]: decision,
                [`responses.${myRole}.note`]: suratNote,
                [`responses.${myRole}.reviewedBy`]: profil.namaTampilan,
                [`responses.${myRole}.reviewedAt`]: new Date().toISOString(),
                [`responses.${myRole}.attachments`]: uploadedAttachments // <-- ARRAY LAMPIRAN
            });

            // --- LOGIKA NOTIFIKASI WA TERPUSAT ---
            const payloadData = {
                nama_org: selectedSurat.senderOrgName,
                hal_surat: selectedSurat.subject,
                link_portal: window.location.origin
            };

            if (decision === 'REJECTED') {
                // Jika ditolak, langsung beri tahu pengirim agar bisa segera diperbaiki
                sendWaNotification('SURAT_TOLAK', selectedSurat.senderId, payloadData);
            } else if (decision === 'APPROVED') {
                // Jika disetujui, gabungkan status saat ini dengan keputusan yang baru saja dibuat
                const targetRoles = selectedSurat.targetRoles || [];
                const currentResponses = selectedSurat.responses || {};
                const updatedResponses = { 
                    ...currentResponses, 
                    [myRole]: { status: decision } 
                };
                
                // Cek apakah SEMUA tujuan sudah berstatus 'APPROVED'
                const isAllApproved = targetRoles.every(role => updatedResponses[role]?.status === 'APPROVED');
                
                // Jika semua pihak sudah ACC, baru kirim notifikasi WA
                if (isAllApproved) {
                    sendWaNotification('SURAT_ACC', selectedSurat.senderId, payloadData);
                }
                // Jika belum semua ACC, sistem tidak akan mengirim WA (Silent Approval)
            }

            showToast(decision === 'APPROVED' ? 'Surat Disetujui' : 'Surat Ditolak');
            setIsSuratModalOpen(false);
            setSelectedSurat(null);
            setSuratFeedbackFiles([]); // Kosongkan file
        } catch (e) {
            console.error(e);
            showToast("Gagal memproses surat", "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const counts = useMemo(() => {
        return {
            proposal: proposals.filter(p => p.status === 'WAITING_KM' || p.status === 'REVISION_KM').length,
            lpj: proposals.filter(p => p.status === 'WAITING_KM_LPJ' || p.status === 'REVISION_LPJ_EXTERNAL').length,
            // Hitung hanya surat yang status spesifik role ini masih WAITING (surat yang
            // sudah DIBATALKAN pengaju -- lihat PengajuanSurat.jsx -- dikeluarkan dari antrean)
            surat: suratList.filter(s => {
                if (s.status === 'DIBATALKAN') return false;
                if (myRole === 'master') return false;
                return (s.responses?.[myRole]?.status || 'WAITING') === 'WAITING';
            }).length
        };
    }, [proposals, suratList, myRole]);

    const filteredList = useMemo(() => {
        return proposals.filter(p => {
            const matchSearch = (p.activityName || "").toLowerCase().includes(searchTerm.toLowerCase());
            
            // Logika Tab Sederhana
            if (activeTab === 'PROPOSAL_IN') {
                return matchSearch && (p.status === 'WAITING_KM' || p.status === 'REVISION_KM');
            }
            if (activeTab === 'LPJ_IN') {
                return matchSearch && (p.status === 'WAITING_KM_LPJ' || p.status === 'REVISION_LPJ_EXTERNAL');
            }
            if (activeTab === 'HISTORY') {
                return matchSearch && (p.status === 'APPROVED' || p.status === 'DONE' || p.status === 'SUBMITTED_TO_CAMPUS');
            }
            return false;
        });
    }, [proposals, searchTerm, activeTab]);

    // Sub-render
    const ApprovalCell = ({ item, data, label, roleKey }) => {
        // Master atau pemilik role bisa edit
        const canEdit = myRole === 'master' || myRole === roleKey;
        
        // Cek apakah proses sudah final (APPROVED total atau DONE)
        // Jika sudah final, tidak bisa diubah lagi.
        const isFinal = item.status === 'APPROVED' || item.status === 'DONE' || item.status === 'REJECTED';

        let bg = '#f1f5f9'; let color = '#64748b'; let icon = <Clock size={14}/>;
        if (data?.status === 'APPROVED') { bg='#dcfce7'; color='#166534'; icon=<CheckCircle size={14}/>; }
        if (data?.status === 'REJECTED') { bg='#fee2e2'; color='#991b1b'; icon=<XCircle size={14}/>; }

        return (
            <div style={{textAlign:'center', padding: '0 4px'}}>
                <div style={{fontSize:'0.65rem', fontWeight:700, color:'#64748b', marginBottom:4}}>{label}</div>
                
                {canEdit && !isFinal ? (
                    // Tampilkan tombol Review/Ubah jika belum final
                    <button 
                        onClick={() => handleOpenReview(item, roleKey)} 
                        style={{...styles.btnActionSmall, background: data?.status === 'WAITING' ? '#2563eb' : '#FFF', color: data?.status === 'WAITING' ? '#FFF' : '#2563eb', border: '1px solid #2563eb'}}
                    >
                        {myRole === 'master' ? <LockKeyhole size={10}/> : <PenTool size={10}/>} 
                        {data?.status === 'WAITING' ? 'Review' : 'Ubah'}
                    </button>
                ) : (
                    // Tampilkan Badge Statis jika user tidak punya hak atau sudah final
                    <div style={{...styles.badgeSmall, background:bg, color:color, justifyContent:'center', gap:4}}>
                        {icon} {data?.status === 'APPROVED' ? 'OK' : (data?.status === 'REJECTED' ? 'NO' : 'Wait')}
                    </div>
                )}
            </div>
        )
    };

    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    const isAuthorized = myRole !== null;

    if (!isAuthorized) {
        return (
            <div style={{ height: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', fontFamily: 'Inter, sans-serif'}}>
                <div style={{ background: 'white', padding: '48px', borderRadius: '24px', textAlign: 'center', maxWidth: '450px', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)', border: '1px solid #fee2e2' }}>
                    <div style={{ width: '80px', height: '80px', background: '#fef2f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: 'inset 0 0 0 10px white, 0 0 0 1px #fca5a5' }}>
                        <LockKeyhole size={40} color="#ef4444" />
                    </div>
                    <h2 style={{ color: '#0f172a', margin: '0 0 8px', fontSize: '1.6rem', fontWeight: 800 }}>Akses Ditolak</h2>
                    <p style={{ color: '#64748b', lineHeight: 1.6, marginBottom: 24 }}>Hanya reviewer eksternal (BEM Dagri/Sekjen/Kemenkeu, DPM Banggar) atau Master yang dapat mengakses verifikasi ini.</p>
                    <button onClick={() => navigate('/admin')} style={{ background: '#0f172a', color: 'white', border: 'none', padding: '14px 28px', borderRadius: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', width: '100%' }}>
                        <ArrowLeft size={18}/> Kembali ke Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <style>{`
                .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }
                .modern-table { width: 100%; border-collapse: separate; border-spacing: 0; }
                .modern-table th { text-align: left; padding: 14px 16px; background: #F8FAFC; color: #64748B; font-size: 0.75rem; font-weight: 700; border-bottom: 1px solid #E2E8F0; text-transform: uppercase; letter-spacing: 0.05em; }
                .modern-table td { padding: 16px; border-bottom: 1px solid #F1F5F9; vertical-align: middle; }
                .modern-table tr:hover td { background: #F8FAFC; }
                .rab-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
                .rab-table th { background: #F1F5F9; padding: 10px; text-align: left; color: #475569; border-bottom: 1px solid #E2E8F0; }
                .rab-table td { padding: 10px; border-bottom: 1px solid #F1F5F9; }
                .rab-table tr:last-child td { border-bottom: none; }
            `}</style>

            <header style={styles.header}>
                <div><h1 style={styles.title}>Verifikasi Eksternal</h1><p style={styles.subtitle}>Dashboard Kontrol BEM & DPM • <strong>{periodeAktif}</strong></p></div>
                <div style={styles.roleBadge}><Building2 size={16}/> <span>{myRole ? myRole.toUpperCase().replace('_', ' ') : 'VIEWER'}</span></div>
            </header>

            <div style={styles.tabs}>
                <button onClick={()=>setActiveTab('PROPOSAL_IN')} style={activeTab === 'PROPOSAL_IN' ? styles.tabActive : styles.tab}>
                    <FileText size={16}/> 
                    Proposal Masuk
                    {/* Badge Merah jika ada data */}
                    {counts.proposal > 0 && (
                        <span style={styles.badgeCount}>{counts.proposal}</span>
                    )}
                </button>
                
                <button onClick={()=>setActiveTab('LPJ_IN')} style={activeTab === 'LPJ_IN' ? styles.tabActive : styles.tab}>
                    <Archive size={16}/> 
                    LPJ Masuk
                    {/* Badge Merah jika ada data */}
                    {counts.lpj > 0 && (
                        <span style={styles.badgeCount}>{counts.lpj}</span>
                    )}
                </button>

                <button onClick={()=>setActiveTab('SURAT_IN')} style={activeTab === 'SURAT_IN' ? styles.tabActive : styles.tab}>
                    <Mail size={16}/> Surat Masuk
                    {counts.surat > 0 && <span style={styles.badgeCount}>{counts.surat}</span>}
                </button>
                
                <button onClick={()=>setActiveTab('HISTORY')} style={activeTab === 'HISTORY' ? styles.tabActive : styles.tab}>
                    <History size={16}/> Arsip Selesai
                </button>
            </div>

            <div style={{marginBottom: 20}}>
                <div style={styles.searchBar}>
                    <Search size={16} color="#94A3B8"/>
                    <input 
                        placeholder="Cari nama kegiatan..." 
                        value={searchTerm} 
                        onChange={e=>setSearchTerm(e.target.value)} 
                        style={styles.searchInput}
                    />
                </div>
            </div>

            <div style={styles.tableCard}>
                {activeTab === 'SURAT_IN' ? (
                    // --- TABEL SURAT BEBAS ---
                    <table className="modern-table">
                        <thead>
                            <tr>
                                <th width="15%">TANGGAL</th>
                                <th width="25%">PENGIRIM</th>
                                <th width="30%">PERIHAL SURAT</th>
                                <th width="15%">STATUS</th>
                                <th width="15%" className="text-center">AKSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {suratList.filter(s => (s.subject || "").toLowerCase().includes(searchTerm.toLowerCase())).length > 0 ? 
                             suratList.filter(s => (s.subject || "").toLowerCase().includes(searchTerm.toLowerCase())).map(surat => {
                                 
                                // Ambil status khusus untuk orang yang sedang login
                                const mySuratStatus = myRole === 'master' 
                                    ? 'TERKIRIM' // Master hanya melihat global
                                    : (surat.responses?.[myRole]?.status || 'WAITING');

                                return (
                                <tr key={surat.id}>
                                    <td style={{fontSize:'0.85rem', color:'#64748B'}}>{new Date(surat.submittedAt).toLocaleDateString('id-ID')}</td>
                                    <td>
                                        <div style={styles.rowTitle}>{surat.senderOrgName}</div>
                                        <div style={{fontSize:'0.75rem', color:'#64748B'}}>{surat.senderName}</div>
                                    </td>
                                    <td>
                                        <div style={{fontWeight:600, color:'#1E293B', fontSize:'0.9rem'}}>{surat.subject}</div>
                                        {myRole === 'master' && <div style={{fontSize:'0.7rem', color:'#2563EB', marginTop:4}}>To: {surat.targetRoles?.join(', ').toUpperCase()}</div>}
                                    </td>
                                    <td>
                                        {surat.status === 'DIBATALKAN' ? (
                                            <span style={{ ...styles.badgeSmall, background: '#F1F5F9', color: '#64748B', padding: '4px 10px' }}>
                                                Dibatalkan Pengaju
                                            </span>
                                        ) : (
                                            <span style={{
                                                ...styles.badgeSmall,
                                                background: mySuratStatus === 'APPROVED' ? '#DCFCE7' : mySuratStatus === 'REJECTED' ? '#FEE2E2' : '#FEF9C3',
                                                color: mySuratStatus === 'APPROVED' ? '#166534' : mySuratStatus === 'REJECTED' ? '#991B1B' : '#854D0E',
                                                padding: '4px 10px'
                                            }}>
                                                {mySuratStatus === 'APPROVED' ? 'Selesai/ACC' : mySuratStatus === 'REJECTED' ? 'Ditolak' : (mySuratStatus === 'TERKIRIM' ? 'Terkirim' : 'Menunggu')}
                                            </span>
                                        )}
                                    </td>
                                    <td className="text-center">
                                        <button onClick={() => handleOpenSurat(surat)} style={styles.btnActionSmall}>
                                            <Eye size={14}/> Buka Surat
                                        </button>
                                    </td>
                                </tr>
                                )
                            }) : <tr><td colSpan="5" style={{textAlign:'center', padding:40, color:'#94a3b8'}}>Belum ada surat masuk.</td></tr>}
                        </tbody>
                    </table>
                ) : (
                    // --- TABEL PROPOSAL & LPJ LAMA ---
                    <table className="modern-table">
                        <thead>
                            <tr>
                                <th width="25%">KEGIATAN</th>
                                <th width="15%" className="text-center">DAGRI</th>
                                <th width="15%" className="text-center">SEKJEN</th>
                                <th width="15%" className="text-center">KEUANGAN</th>
                                <th width="15%" className="text-center">BANGGAR</th>
                                <th width="15%" className="text-center">DISPOSISI</th>
                            </tr>
                        </thead>
                        <tbody>
                        {filteredList.length > 0 ? filteredList.map(item => (
                            <tr key={item.id}>
                                <td>
                                    <div style={styles.rowTitle}>{item.activityName}</div>
                                    <div style={{fontSize:'0.75rem', color:'#64748B'}}>{item.divisionName}</div>
                                    <div style={styles.moneyBadge}>{formatRp(item.budgetRequested)}</div>
                                    
                                    {/* INDIKATOR STATUS LPJ DI HISTORY */}
                                    {activeTab === 'HISTORY' && (
                                        <div style={{marginTop: 6}}>
                                            {item.status === 'DONE' ? (
                                                <span style={{fontSize:'0.65rem', background:'#F0FDF4', color:'#15803D', padding:'2px 6px', borderRadius:4, fontWeight:700, border:'1px solid #BBF7D0'}}>
                                                    ✅ LPJ Tuntas
                                                </span>
                                            ) : item.isLpjRequired === false ? (
                                                <span style={{fontSize:'0.65rem', background:'#F3F4F6', color:'#4B5563', padding:'2px 6px', borderRadius:4, fontWeight:700, border:'1px solid #E5E7EB'}}>
                                                    ⚪ Tanpa LPJ
                                                </span>
                                            ) : (
                                                <span style={{fontSize:'0.65rem', background:'#FEF9C3', color:'#854D0E', padding:'2px 6px', borderRadius:4, fontWeight:700, border:'1px solid #FEF08A'}}>
                                                    ⏳ Menunggu LPJ
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </td>
                                <td><ApprovalCell item={item} data={item.approvalsKM?.bem_dagri} label="DAGRI" roleKey="bem_dagri" /></td>
                                <td><ApprovalCell item={item} data={item.approvalsKM?.bem_sekjen} label="SEKJEN" roleKey="bem_sekjen" /></td>
                                <td><ApprovalCell item={item} data={item.approvalsKM?.bem_keu} label="KEUANGAN" roleKey="bem_keu" /></td>
                                <td><ApprovalCell item={item} data={item.approvalsKM?.dpm_banggar} label="BANGGAR" roleKey="dpm_banggar" /></td>
                                <td className="text-center">
                                    <div style={{display:'flex', gap:6, justifyContent:'center'}}>
                                        
                                        {/* Tombol Upload SK */}
                                        {(myRole === 'bem_sekjen' || myRole === 'master') && item.status === 'APPROVED' && (
                                            <button onClick={()=>{setSelectedItem(item); setIsDispModalOpen(true)}} style={styles.btnUpload} title="Upload SK">
                                                <UploadCloud size={14}/>
                                            </button>
                                        )}

                                        {/* Tombol Lihat SK */}
                                        {(item.status === 'APPROVED' || item.status === 'DONE') && item.dispositionDocuments?.length > 0 && (
                                            <button onClick={()=>{setSelectedItem(item); setIsViewDispositionOpen(true)}} style={styles.btnSuccess} title="Lihat SK">
                                                <FileCheck size={14}/>
                                            </button>
                                        )}

                                        {/* Tombol Detail */}
                                        <button 
                                            onClick={() => handleOpenReview(item, myRole)} 
                                            style={styles.btnActionSmall} 
                                            title="Lihat Detail"
                                        >
                                            <Eye size={14}/>
                                        </button>

                                    </div>
                                </td>
                            </tr>
                        )) : <tr><td colSpan="6" style={{textAlign:'center', padding:40, color:'#94a3b8'}}>Belum ada data.</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            {/* MODAL REVIEW */}
            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent}>
                        <div style={styles.modalHeader}>
                            <div><h2 style={styles.modalTitle}>{selectedItem.activityName}</h2><div style={{fontSize:'0.8rem', color:'#64748B'}}>Acting As: <strong>{reviewingRole?.toUpperCase().replace('_',' ')}</strong></div></div>
                            <button onClick={()=>setIsModalOpen(false)} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>

                        <div style={styles.tabContainer}>
                            <button onClick={()=>setModalTab('INFO')} style={modalTab === 'INFO' ? styles.tabActive : styles.tab}>Info & RAB</button>
                            <button onClick={()=>setModalTab('REVIEW')} style={modalTab === 'REVIEW' ? styles.tabActive : styles.tab}>Review & Putusan</button>
                            <button onClick={()=>setModalTab('DISKUSI')} style={modalTab === 'DISKUSI' ? styles.tabActive : styles.tab}>Diskusi</button>
                            <button onClick={()=>setModalTab('HISTORY')} style={modalTab === 'HISTORY' ? styles.tabActive : styles.tab}>History</button>
                        </div>

                        <div style={styles.modalBody}>
                            {modalTab === 'INFO' && (
                                <div style={styles.splitLayout}>
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Ringkasan Eksekutif</h4>
                                        
                                        {/* [BARU] Quick Stats Widget */}
                                        <QuickStats startDate={selectedItem.tglMulai} history={selectedItem.history} />

                                        <div style={styles.infoBox}>
                                            <div style={{marginBottom:16}}>
                                                <div style={{fontSize:'0.75rem', fontWeight:700, color:'#64748B', marginBottom:4}}>DESKRIPSI</div>
                                                <p style={styles.descText}>{selectedItem.description}</p>
                                            </div>
                                            
                                            {/* [BARU] Gunakan CommitteeInfo Card */}
                                            <CommitteeInfo committee={selectedItem.committee}/>

                                            {(myRole === 'bem_sekjen' || myRole === 'master') && (
                                                <div style={{marginTop: 16, padding: 12, background: '#FFF7ED', borderRadius: 8, border: '1px dashed #FDBA74'}}>
                                                    <div style={{fontSize: '0.75rem', fontWeight: 700, color: '#9A3412', marginBottom: 8, display:'flex', alignItems:'center', gap:6}}>
                                                        <LockKeyhole size={12}/> KONTROL SEKJEN
                                                    </div>
                                                    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
                                                        <span style={{fontSize:'0.85rem', color:'#7C2D12'}}>Wajib Kumpul LPJ?</span>
                                                        <button 
                                                            onClick={toggleLpjRequirement}
                                                            style={{
                                                                padding: '4px 12px', borderRadius: 20, border: 'none',
                                                                fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                                                                background: selectedItem.isLpjRequired !== false ? '#16A34A' : '#E5E7EB',
                                                                color: selectedItem.isLpjRequired !== false ? '#FFF' : '#374151'
                                                            }}
                                                        >
                                                            {selectedItem.isLpjRequired !== false ? 'YA, WAJIB' : 'TIDAK'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            <div style={{display:'grid', gap:12, borderTop:'1px dashed #E2E8F0', paddingTop:16}}>
                                                <div style={styles.metaRow}><Calendar size={16} color="#2563EB"/> <strong>Tanggal:</strong> {selectedItem.dateDisplay}</div>
                                                <div style={styles.metaRow}><MapPin size={16} color="#DC2626"/> <strong>Lokasi:</strong> {selectedItem.lokasi || '-'}</div>
                                                <div style={styles.metaRow}><Briefcase size={16} color="#D97706"/> <strong>Divisi:</strong> {selectedItem.divisionName}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Analisis Anggaran</h4>
                                        
                                        <div style={styles.rabTableContainer}>
                                            <table className="rab-table">
                                                <thead><tr><th>Item</th><th align="center">Qty</th><th align="right">Harga</th><th align="right">Total</th></tr></thead>
                                                <tbody>{selectedItem.budgetDetails?.map((r,i)=><tr key={i}><td>{r.item}</td><td align="center">{r.qty}</td><td align="right">{formatRp(r.price)}</td><td align="right">{formatRp(r.total)}</td></tr>)}</tbody>
                                                <tfoot><tr style={{background:'#F8FAFC'}}><td colSpan={3} align="right"><strong>TOTAL PENGAJUAN</strong></td><td align="right" style={{color:'#2563EB', fontSize:'1rem'}}><strong>{formatRp(selectedItem.budgetRequested)}</strong></td></tr></tfoot>
                                            </table>
                                        </div>

                                        {/* [BARU] Budget Analytics Chart */}
                                        <BudgetAnalytics budgetDetails={selectedItem.budgetDetails} />
                                    </div>
                                </div>
                            )}

                            {modalTab === 'REVIEW' && (
                                <div style={styles.splitLayout}>
                                    <div style={{flex:1.2}}>
                                        <h4 style={styles.sectionTitle}>Dokumen</h4>
                                        <div style={styles.docList}>
                                            {selectedItem.documents?.map((d,i)=><DocumentViewer key={i} doc={d}/>)}
                                            {/* Tampilkan Dokumen LPJ jika tipe LPJ */}
                                            {selectedItem.taskType === 'LPJ' && selectedItem.reporting?.documents?.map((d,i)=><DocumentViewer key={`lpj${i}`} doc={d}/>)}
                                        </div>
                                        {/* Widget Audit tetap di kiri sebagai referensi detail */}
                                        {selectedItem.taskType === 'LPJ' && <LpjAuditWidget budgetPlan={selectedItem.budgetRequested} budgetReal={selectedItem.reporting?.realizedBudget}/>}
                                    </div>

                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Track Record Validasi</h4>
                                        
                                        {/* 1. KOTAK PROPOSAL */}
                                        {/* Selalu ambil data dari approvalsKM */}
                                        <ExternalFeedbackBoard 
                                            title="Tahap 1: Proposal Kegiatan"
                                            approvals={selectedItem.approvalsKM} 
                                            type="PROPOSAL"
                                            // Aktif jika statusnya BUKAN LPJ/DONE
                                            isActive={selectedItem.taskType === 'PROPOSAL'} 
                                        />

                                        {/* 2. KOTAK LPJ */}
                                        {/* Muncul jika fase LPJ, dan ambil data dari approvalsLPJ */}
                                        {(selectedItem.taskType === 'LPJ') && (
                                            <ExternalFeedbackBoard 
                                                title="Tahap 2: Laporan Pertanggungjawaban"
                                                approvals={selectedItem.approvalsLPJ} // <--- PERBAIKAN UTAMA DISINI
                                                type="LPJ"
                                                isActive={true} 
                                            />
                                        )}

                                        <RevisionHistoryWidget history={selectedItem.history} />
                                        
                                        {/* --- [UPDATE] FORM KEPUTUSAN YANG ADAPTIF (PROPOSAL vs LPJ) --- */}
                                        
                                        {!(selectedItem.status === 'APPROVED' || selectedItem.status === 'DONE' || selectedItem.status === 'SUBMITTED_TO_CAMPUS') ? (
                                            <div style={{
                                                ...styles.actionCard, 
                                                // Pembeda Visual: Biru untuk Proposal, Pink/Ungu untuk LPJ
                                                borderTop: selectedItem.taskType === 'LPJ' ? '4px solid #DB2777' : '4px solid #2563EB'
                                            }}>
                                                <div style={{marginBottom: 16, borderBottom:'1px solid #F1F5F9', paddingBottom:12}}>
                                                    <h4 style={{
                                                        fontSize:'1.1rem', fontWeight:700, margin:0, 
                                                        color: selectedItem.taskType === 'LPJ' ? '#9D174D' : '#1E3A8A',
                                                        display: 'flex', alignItems:'center', gap: 8
                                                    }}>
                                                        {selectedItem.taskType === 'LPJ' ? <ShieldCheck size={20}/> : <PenTool size={20}/>}
                                                        {selectedItem.taskType === 'LPJ' ? 'Audit & Validasi LPJ' : 'Review Kelayakan Proposal'}
                                                    </h4>
                                                    <p style={{margin:'4px 0 0', fontSize:'0.8rem', color:'#64748B'}}>
                                                        {selectedItem.taskType === 'LPJ' 
                                                            ? 'Pastikan bukti transaksi valid dan sisa dana sesuai.' 
                                                            : 'Pastikan rencana kegiatan rasional dan sesuai aturan.'}
                                                    </p>
                                                </div>

                                                {/* Khusus LPJ: Quick Summary di area keputusan */}
                                                {selectedItem.taskType === 'LPJ' && (
                                                    <div style={{background:'#FDF2F8', padding:10, borderRadius:8, marginBottom:16, border:'1px dashed #FBCFE8', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                                                        <span style={{fontSize:'0.8rem', color:'#831843', fontWeight:600}}>Status Keuangan:</span>
                                                        <span style={{fontSize:'0.9rem', fontWeight:700, color: (selectedItem.budgetRequested - (selectedItem.reporting?.realizedBudget || 0)) < 0 ? '#DC2626' : '#059669'}}>
                                                            {(selectedItem.budgetRequested - (selectedItem.reporting?.realizedBudget || 0)) < 0 ? 'DEFISIT (Nombol)' : 'SURPLUS (Sisa)'}
                                                        </span>
                                                    </div>
                                                )}

                                                <label style={styles.label}>
                                                    {selectedItem.taskType === 'LPJ' ? 'Catatan Audit:' : 'Catatan Review:'}
                                                </label>
                                                <textarea 
                                                    rows={4} 
                                                    style={styles.textarea} 
                                                    value={reviewNote} 
                                                    onChange={e=>setReviewNote(e.target.value)} 
                                                    placeholder={selectedItem.taskType === 'LPJ' ? "Contoh: Nota konsumsi tanggal 12 kurang jelas..." : "Contoh: Anggaran dekorasi terlalu besar..."}
                                                />

                                                <div style={styles.uploadArea}>
                                                    <UploadCloud size={16}/> 
                                                    <label htmlFor="feedFile" style={{cursor:'pointer', marginLeft:8}}>
                                                        {feedbackFile ? feedbackFile.name : 'Upload File Coretan (Opsional)'}
                                                    </label>
                                                    <input type="file" id="feedFile" hidden onChange={e=>setFeedbackFile(e.target.files[0])}/>
                                                </div>

                                                <div style={styles.btnGrid}>
                                                    <button onClick={()=>submitReviewAction('REJECTED')} disabled={isProcessing} style={styles.btnReject}>
                                                        {selectedItem.taskType === 'LPJ' ? 'Tolak Laporan' : 'Tolak Proposal'}
                                                    </button>
                                                    <button 
                                                        onClick={()=>submitReviewAction('APPROVED')} 
                                                        disabled={isProcessing} 
                                                        style={{
                                                            ...styles.btnApprove,
                                                            // Ubah warna tombol confirm jadi Pink jika LPJ
                                                            background: selectedItem.taskType === 'LPJ' ? '#DB2777' : '#16A34A'
                                                        }}
                                                    >
                                                        {selectedItem.taskType === 'LPJ' ? 'Validasi Selesai' : 'Setujui Proposal'}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            // Tampilan Read-Only (Sudah Selesai)
                                            <div style={{padding: 16, background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, marginTop: 16}}>
                                                <div style={{display:'flex', gap:10, alignItems:'center', color: '#166534', fontWeight: 700}}>
                                                    <CheckCircle2 size={20}/> 
                                                    {selectedItem.status === 'DONE' ? 'Laporan Telah Divalidasi' : 'Proposal Telah Disetujui'}
                                                </div>
                                                <p style={{fontSize:'0.85rem', color:'#14532D', margin:'4px 0 0'}}>
                                                    Keputusan final telah diambil. Dokumen terkunci.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {modalTab === 'DISKUSI' && (
                                <ChatInterface comments={selectedItem.comments || []} onSend={sendComment} />
                            )}
                             {modalTab === 'HISTORY' && (
                                <div style={styles.timeline}>
                                    {selectedItem.history?.slice().reverse().map((log, i, arr) => (
                                        <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL UPLOAD DISPOSISI */}
            {isDispModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContentSmall}>
                        <div style={styles.modalHeader}><h3>Upload SK / Disposisi</h3><button onClick={()=>setIsDispModalOpen(false)} style={styles.closeBtn}><XCircle/></button></div>
                        <div style={{padding:20}}>
                            <input placeholder="Nama Dokumen" value={tempDispNote} onChange={e=>setTempDispNote(e.target.value)} style={styles.input}/>
                            <input type="file" onChange={handleAddDispFile} style={{marginTop:8}}/>
                            <div style={{marginTop:12}}>
                                {dispFiles.map((f, i) => <div key={i} style={{fontSize:'0.8rem'}}>• {f.name}</div>)}
                            </div>
                            <button onClick={submitDisposition} disabled={isProcessing} style={{...styles.btnApprove, width:'100%', marginTop:16}}>Simpan</button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* MODAL VIEW DISPOSISI */}
            {isViewDispositionOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContentSmall}>
                        <div style={styles.modalHeader}><h3>File Disposisi</h3><button onClick={()=>setIsViewDispositionOpen(false)} style={styles.closeBtn}><XCircle/></button></div>
                        <div style={{padding:20, display:'flex', flexDirection:'column', gap:8}}>
                            {selectedItem.dispositionDocuments?.map((d, i) => (
                                <DispositionCard key={i} doc={d} />
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {isSuratModalOpen && selectedSurat && (
                <div style={styles.modalOverlay}>
                    <div style={{...styles.modalContentSmall, width: '500px'}}>
                        {/* HEADER */}
                        <div style={styles.modalHeader}>
                            <div>
                                <h3 style={{margin:0, fontSize:'1.2rem', color:'#0F172A', display:'flex', alignItems:'center', gap:8}}>
                                    <Mail size={20} color="#2563EB"/> Detail Surat
                                </h3>
                                <div style={{fontSize:'0.8rem', color:'#64748B', marginTop:4}}>Dari: <strong>{selectedSurat.senderOrgName}</strong></div>
                            </div>
                            <button onClick={()=>{setIsSuratModalOpen(false); setSuratFeedbackFiles([]);}} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>

                        {/* BODY */}
                        <div style={{padding: 24, overflowY: 'auto', maxHeight: '75vh'}}>
                            
                            {/* INFO SURAT */}
                            <div style={{background:'#F8FAFC', padding:16, borderRadius:12, border:'1px solid #E2E8F0', marginBottom:20}}>
                                <div style={{fontSize:'0.75rem', color:'#64748B', fontWeight:700, marginBottom:4, textTransform:'uppercase'}}>Perihal</div>
                                <div style={{fontWeight:700, color:'#1E293B', marginBottom:16, fontSize:'1rem'}}>{selectedSurat.subject}</div>
                                
                                <div style={{fontSize:'0.75rem', color:'#64748B', fontWeight:700, marginBottom:4, textTransform:'uppercase'}}>Pesan Pengantar</div>
                                <div style={{fontSize:'0.9rem', color:'#475569', fontStyle:'italic', background:'#FFF', padding:10, borderRadius:8, border:'1px dashed #CBD5E1'}}>
                                    "{selectedSurat.description || 'Tidak ada pesan pengantar.'}"
                                </div>
                            </div>

                            {/* LAMPIRAN DARI PENGIRIM */}
                            <div style={{ marginBottom: 24 }}>
                                <div style={{fontSize:'0.8rem', color:'#334155', fontWeight:700, marginBottom:8}}>Dokumen Lampiran:</div>
                                <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                                    {selectedSurat.attachments?.map((doc, idx) => (
                                        <a key={idx} href={safeHref(doc.fileUrl)} target="_blank" rel="noreferrer" style={{...styles.fileLink, margin:0, padding:'10px 14px'}}>
                                            <FileText size={18} color="#2563EB"/> 
                                            <span style={{flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{doc.fileName}</span>
                                            <Download size={16} color="#64748B"/>
                                        </a>
                                    ))}
                                    {!selectedSurat.attachments && selectedSurat.fileUrl && (
                                        <a href={safeHref(selectedSurat.fileUrl)} target="_blank" rel="noreferrer" style={{...styles.fileLink, margin:0, padding:'10px 14px'}}>
                                            <FileText size={18} color="#2563EB"/> Dokumen Utama Surat
                                        </a>
                                    )}
                                </div>
                            </div>

                            <hr style={{border:0, borderTop:'1px dashed #E2E8F0', margin:'24px 0'}} />

                            {/* AREA KEPUTUSAN / BALASAN */}
                            {myRole === 'master' ? (
                                /* TAMPILAN JIKA LOGIN SEBAGAI MASTER (GLOBAL VIEW) */
                                <div style={{background: '#F1F5F9', padding:16, borderRadius:12}}>
                                    <div style={{fontWeight:700, marginBottom:12, fontSize:'0.85rem', color:'#334155'}}>Status Review Tiap Kementerian:</div>
                                    <div style={{display:'flex', flexDirection:'column', gap:8}}>
                                        {selectedSurat.targetRoles?.map(role => {
                                            const res = selectedSurat.responses?.[role];
                                            const rName = TARGET_OPTIONS.find(t => t.id === role)?.label || role;
                                            return (
                                                <div key={role} style={{background:'#FFF', padding:12, borderRadius:8, border:'1px solid #E2E8F0'}}>
                                                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: res?.note ? 6 : 0}}>
                                                        <span style={{fontWeight:600, fontSize:'0.8rem', color:'#475569'}}>{rName}</span>
                                                        <span style={{
                                                            fontSize:'0.7rem', fontWeight:700, padding:'2px 8px', borderRadius:12,
                                                            background: res?.status === 'APPROVED' ? '#DCFCE7' : res?.status === 'REJECTED' ? '#FEE2E2' : '#FEF9C3',
                                                            color: res?.status === 'APPROVED' ? '#166534' : res?.status === 'REJECTED' ? '#991B1B' : '#854D0E'
                                                        }}>
                                                            {res?.status || 'WAITING'}
                                                        </span>
                                                    </div>
                                                    {res?.note && <div style={{fontSize:'0.8rem', color:'#64748B', fontStyle:'italic', marginBottom:4}}>"{res.note}"</div>}
                                                    
                                                    {/* List Balasan Master View */}
                                                    <div style={{display:'flex', flexWrap:'wrap', gap:8}}>
                                                        {res?.attachments?.map((doc, idx) => (
                                                            <a key={idx} href={safeHref(doc.fileUrl)} target="_blank" rel="noreferrer" style={{display:'inline-flex', alignItems:'center', gap:4, fontSize:'0.75rem', marginTop:6, textDecoration:'none', color:'#2563EB', fontWeight:600}}>
                                                                <Paperclip size={12}/> {doc.fileName}
                                                            </a>
                                                        ))}
                                                        {/* Fallback data lama */}
                                                        {!res?.attachments && res?.attachmentUrl && (
                                                            <a href={safeHref(res.attachmentUrl)} target="_blank" rel="noreferrer" style={{display:'inline-flex', alignItems:'center', gap:4, fontSize:'0.75rem', marginTop:6, textDecoration:'none', color:'#2563EB', fontWeight:600}}>
                                                                <Paperclip size={12}/> File Balasan
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            ) : (
                                /* TAMPILAN JIKA LOGIN SEBAGAI ADMIN KEMENTERIAN */
                                (selectedSurat.responses?.[myRole]?.status || 'WAITING') === 'WAITING' ? (
                                    /* FORM RESPON */
                                    <div style={{background: '#FFF', border:'1px solid #E2E8F0', padding:20, borderRadius:16, boxShadow:'0 4px 6px -1px rgba(0,0,0,0.05)'}}>
                                        <h4 style={{margin:'0 0 16px', fontSize:'1rem', color:'#0F172A'}}>Berikan Tanggapan</h4>
                                        
                                        <label style={styles.label}>Catatan Balasan (Opsional/Wajib jika tolak):</label>
                                        <textarea 
                                            rows={3} style={{...styles.textarea, marginBottom: 12}} 
                                            value={suratNote} onChange={e=>setSuratNote(e.target.value)} 
                                            placeholder="Tuliskan catatan, alasan penolakan, atau instruksi selanjutnya..."
                                        />

                                        <label style={styles.label}>Unggah Dokumen Balasan (Bisa lebih dari 1 file):</label>
                                        
                                        {/* Kotak Upload Multi-File Admin */}
                                        <div 
                                            style={{...styles.uploadArea, padding: '20px', marginBottom: 12, cursor: 'pointer', flexDirection: 'column', gap: 8}}
                                            onClick={() => suratFileInputRef.current.click()}
                                        >
                                            <UploadCloud size={24} color="#94A3B8"/> 
                                            <div style={{fontSize:'0.85rem', color: '#64748B', textAlign: 'center'}}>
                                                Klik untuk memilih file <strong>PDF</strong>
                                            </div>
                                            <input 
                                                type="file" 
                                                ref={suratFileInputRef} 
                                                accept="application/pdf" 
                                                multiple 
                                                style={{ display: 'none' }}
                                                onChange={handleFeedbackFileChange}
                                            />
                                        </div>

                                        {/* Daftar File Terpilih Admin */}
                                        {suratFeedbackFiles.length > 0 && (
                                            <div style={{ marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                                {suratFeedbackFiles.map((file, index) => (
                                                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#eff6ff', padding: '10px 14px', borderRadius: 8, border: '1px solid #bfdbfe' }}>
                                                        <div style={{ fontSize: '0.85rem', color: '#1e3a8a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                            <FileText size={16} /> 
                                                            {file.name}
                                                        </div>
                                                        <button 
                                                            type="button" 
                                                            onClick={(e) => { e.stopPropagation(); removeFeedbackFile(index); }} 
                                                            style={{ background: 'white', border: '1px solid #fecaca', color: '#ef4444', cursor: 'pointer', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                            title="Hapus"
                                                        >
                                                            <X size={14}/>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div style={styles.btnGrid}>
                                            <button onClick={()=>submitSuratAction('REJECTED')} disabled={isProcessing} style={styles.btnReject}>
                                                <XCircle size={16}/> Tolak
                                            </button>
                                            <button onClick={()=>submitSuratAction('APPROVED')} disabled={isProcessing} style={{...styles.btnApprove, background:'#2563EB'}}>
                                                <CheckCircle2 size={16}/> Setujui Surat
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    /* SUDAH DIRESPON */
                                    /* SUDAH DIRESPON */
                                    <div style={{
                                        background: selectedSurat.responses[myRole].status === 'APPROVED' ? '#F0FDF4' : '#FEF2F2', 
                                        padding: 20, borderRadius: 16, border: `1px solid ${selectedSurat.responses[myRole].status === 'APPROVED' ? '#BBF7D0' : '#FECACA'}`
                                    }}>
                                        <div style={{display:'flex', alignItems:'center', gap:8, fontWeight:800, fontSize:'1.1rem', color: selectedSurat.responses[myRole].status === 'APPROVED' ? '#166534' : '#991B1B', marginBottom:12}}>
                                            {selectedSurat.responses[myRole].status === 'APPROVED' ? <CheckCircle2 size={24}/> : <XCircle size={24}/>}
                                            {selectedSurat.responses[myRole].status === 'APPROVED' ? 'Surat Telah Anda Setujui' : 'Surat Telah Anda Tolak'}
                                        </div>
                                        
                                        {selectedSurat.responses[myRole].note && (
                                            <div style={{background:'#FFF', padding:12, borderRadius:8, fontSize:'0.9rem', color:'#475569', marginBottom: 12}}>
                                                <strong>Catatan Anda:</strong><br/>
                                                {selectedSurat.responses[myRole].note}
                                            </div>
                                        )}

                                        {/* Tampilkan multi-file di history admin bersangkutan */}
                                        <div style={{display:'flex', flexDirection:'column', gap:8}}>
                                            {selectedSurat.responses[myRole].attachments?.map((doc, idx) => (
                                                <a key={idx} href={safeHref(doc.fileUrl)} target="_blank" rel="noreferrer" style={{...styles.fileLink, margin:0, background:'#FFF'}}>
                                                    <Paperclip size={16}/> {doc.fileName}
                                                </a>
                                            ))}
                                            {/* Fallback old data */}
                                            {!selectedSurat.responses[myRole].attachments && selectedSurat.responses[myRole].attachmentUrl && (
                                                <a href={safeHref(selectedSurat.responses[myRole].attachmentUrl)} target="_blank" rel="noreferrer" style={{...styles.fileLink, margin:0, background:'#FFF'}}>
                                                    <Paperclip size={16}/> Dokumen Balasan
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STYLES ---
const styles = {
    container: { padding: 32, fontFamily: '"Plus Jakarta Sans", sans-serif', maxWidth: 1400, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    title: { fontSize: '1.8rem', fontWeight: 800, margin: 0, color: '#0f172a' },
    subtitle: { color: '#64748b', margin: 0 },
    roleBadge: { display: 'flex', alignItems: 'center', gap: 8, background: '#1E293B', color: '#FFF', padding: '8px 16px', borderRadius: 20, fontSize: '0.9rem', fontWeight: 700 },
    
    tabs: { display: 'flex', gap: 6, marginBottom: 24, background: '#F1F5F9', padding: 6, borderRadius: 14, width:'fit-content' },
    tab: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', border: 'none', background: 'transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', borderRadius: 10 },
    tabActive: { 
        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', 
        border: 'none', background: '#FFF', color: '#2563EB', fontWeight: 700, 
        cursor: 'pointer', borderRadius: 10, boxShadow:'0 2px 4px rgba(0,0,0,0.05)' 
    },
    badgeCount: { 
        background: '#EF4444', 
        color: '#FFF', 
        fontSize: '0.7rem', 
        fontWeight: 700,
        padding: '2px 8px', // Padding kiri kanan biar agak lebar
        borderRadius: 20,   // Radius besar biar lonjong
        minWidth: '18px',   // Minimal lebar biar angka 1 digit tetap bagus
        textAlign: 'center'
    },
    
    searchBar: { display: 'flex', alignItems: 'center', gap: 10, background: 'white', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, marginBottom: 20, height: 48 },
    searchInput: { border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem' },

    tableCard: { background: '#FFF', borderRadius: 20, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.05)' },
    rowTitle: { fontWeight: 700, color: '#0F172A', fontSize: '0.95rem' },
    moneyBadge: { display: 'inline-block', fontSize: '0.75rem', background: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: 4, marginTop: 4, fontWeight: 700 },
    
    btnActionSmall: { background: '#FFF', color: '#0F172A', border: '1px solid #E2E8F0', padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontSize: '0.7rem', fontWeight: 600, display:'flex', alignItems:'center', gap:4, margin:'0 auto' },
    badgeSmall: { display: 'inline-flex', padding: '4px', borderRadius: 6, fontSize: '0.7rem', alignItems:'center', fontWeight:700 },
    
    btnUpload: { background: '#f59e0b', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 },
    btnSuccess: { background: '#10b981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' },
    
    // Modal
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: 'white', width: '90%', maxWidth: 1200, height: '90vh', borderRadius: 24, display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow:'hidden' },
    modalContentSmall: { background: 'white', width: '450px', borderRadius: 16, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' },
    modalHeader: { padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom:'1px solid #E2E8F0' },
    modalTitle: { margin: 0, fontSize: '1.4rem', fontWeight: 800, color:'#0F172A' },
    closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' },
    
    tabContainer: { display: 'flex', padding: '0 32px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 8 },
    modalBody: { padding: 32, overflowY: 'auto', flex: 1 },
    splitLayout: { display: 'flex', gap: 32, height: '100%' },
    
    sectionTitle: { fontSize: '1rem', fontWeight: 700, marginBottom: 16, color:'#334155' },
    labelMini: { fontSize:'0.75rem', fontWeight:700, color:'#64748B', marginBottom:8 },
    fileLink: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px', background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: '0.85rem', textDecoration: 'none', color: '#2563EB', fontWeight: 600, marginBottom:8 },
    descText: { fontSize:'0.9rem', color:'#334155', lineHeight:1.6 },
    
    infoBox: { background: '#F8FAFC', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0' },
    rabTableContainer: { border: '1px solid #E2E8F0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },

    actionCard: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', marginBottom:24 },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 8, color: '#334155' },
    textarea: { width: '100%', padding: 12, borderRadius: 12, border: '1px solid #CBD5E1', fontSize: '0.9rem', marginBottom: 16, outline: 'none', minHeight:100, fontFamily:'inherit' },
    input: { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' },
    uploadArea: { border: '1px dashed #CBD5E1', padding: 12, borderRadius: 12, background: '#F8FAFC', marginBottom: 24, display:'flex', alignItems:'center' },
    btnGrid: { display: 'flex', gap: 16 },
    btnApprove: { flex: 1, padding: 14, background: '#16A34A', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    btnReject: { flex: 1, padding: 14, background: '#FFF', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    
    chatContainer: { display: 'flex', flexDirection: 'column', height: 500, background:'#FFF', border:'1px solid #E2E8F0', borderRadius:16, overflow:'hidden' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: 24, background: '#f0f2f5' },
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background:'#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', outline: 'none', background:'#F8FAFC' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    docList: { display: 'flex', flexDirection: 'column', gap: 12, marginBottom:24 },
    docItem: { background: '#FFF', border: '1px solid #E2E8F0', padding: 16, borderRadius: 12 },
    docIcon: { background: '#EFF6FF', padding: 12, borderRadius: 12 },
    docName: { fontWeight: 700, fontSize: '0.95rem', color:'#1E293B' },
    docType: { fontSize: '0.75rem', color: '#64748B', marginTop:4 },
    badgeLatest: { background:'#DCFCE7', color:'#166534', fontSize:'0.65rem', padding:'2px 8px', borderRadius:20, fontWeight:800, marginLeft:8 },
    btnSmall: { fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 600, border: '1px solid #BFDBFE', padding: '6px 12px', borderRadius: 8, display:'inline-flex', alignItems:'center', gap:6, background:'#EFF6FF' },
    historyDropdown: { marginTop: 12, borderTop: '1px dashed #E2E8F0', paddingTop: 12, paddingLeft: 8 },
    histHeaderTitle: { fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8 },
    histLink: { fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#475569', alignItems:'center' },
    iconBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4 },
    attachmentLink: { display:'inline-flex', alignItems:'center', gap: 8, marginTop: 8, padding: '8px 16px', borderRadius: 20, border: '1px solid #E2E8F0', fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none', background: '#FFF' },
    timeline: { paddingLeft: 16 }
};

export default VerifikasiEksternal;