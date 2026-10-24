// src/pages/admin/activity/VerifikasiInternal.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import { 
    collection, query, where, onSnapshot, doc, updateDoc, arrayUnion 
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { useAdmin } from '../../../layouts/AdminLayout';
import { useNavigate } from 'react-router-dom';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import {
  FileText,
  Search,
  Eye,
  Clock,
  DollarSign,
  PenTool,
  History,
  Calendar,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  Info,
  FileCheck,
  LayoutList,
  Archive,
  UploadCloud,
  MapPin,
  Lock,
  Send,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  FileClock,
  AlertTriangle,
  X,
  ExternalLink,
  UserCircle,
  Download,
  Briefcase,
  Filter,
  ArrowLeft,
  LockKeyhole,
} from 'lucide-react';

// --- COMPONENTS KECIL ---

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

// Separator Tanggal Chat
const DateSeparator = ({ date }) => (
    <div style={{display:'flex', justifyContent:'center', margin: '24px 0 12px'}}>
        <span style={{background:'#F1F5F9', padding:'4px 12px', borderRadius:20, fontSize:'0.7rem', color:'#64748B', fontWeight:600, border:'1px solid #E2E8F0'}}>
            {new Date(date).toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long' })}
        </span>
    </div>
);

const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Chat Bubble Modern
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

// Timeline Item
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
            {!isLast && <div style={{position:'absolute', left: 15, top: 32, bottom: -16, width: 2, background: '#F1F5F9', zIndex: 0}}></div>}
            <div style={{width: 32, height: 32, borderRadius: '50%', background: config.bg, color: config.color, display:'flex', alignItems:'center', justifyContent:'center', zIndex: 1, flexShrink: 0, border: `2px solid #FFF`, boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}>
                {config.icon}
            </div>
            <div style={{flex:1, paddingBottom: 24}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 4}}>
                    <div>
                        <div style={{fontSize:'0.9rem', fontWeight: 700, color:'#1E293B'}}>{log.action.replace(/_/g, ' ')}</div>
                        <div style={{fontSize:'0.8rem', color:'#64748B'}}>{log.actor} • <span style={{fontWeight:600}}>{log.role || 'User'}</span></div>
                    </div>
                    <div style={{fontSize:'0.7rem', color:'#94A3B8', textAlign:'right'}}>
                        <div>{new Date(log.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}</div>
                        <div>{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</div>
                    </div>
                </div>
                {log.note && (
                    <div style={{marginTop: 8, background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, borderLeft: `3px solid ${config.color}`, fontSize: '0.85rem', color: '#475569', fontStyle: 'italic', border: '1px solid #E2E8F0'}}>
                        "{log.note}"
                    </div>
                )}
                {log.attachmentUrl && (
                    <a href={safeHref(log.attachmentUrl)} target="_blank" rel="noreferrer" style={styles.attachmentLink}>
                        <Download size={14}/> Unduh Lampiran
                    </a>
                )}
            </div>
        </div>
    );
};

const DocumentViewer = ({ doc }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isRevision = doc.history && doc.history.length > 0;

    return (
        <div style={styles.docItem}>
            <div style={{display:'flex', alignItems:'center', gap:16, width:'100%'}}>
                <div style={styles.docIcon}>
                    {doc.type?.includes('LPJ') ? <Archive size={20} color="#DB2777"/> : <FileText size={20} color="#2563EB"/>}
                </div>
                <div style={{flex:1}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                        <div style={styles.docName}>{doc.label}</div>
                        {isRevision && <span style={styles.badgeLatest}>VERSI BARU (v{doc.history.length + 1})</span>}
                    </div>
                    <div style={styles.docType}>
                        {doc.type || 'Dokumen'} • {doc.currentFile ? `Diupload ${new Date(doc.currentFile.uploadedAt).toLocaleDateString('id-ID')}` : '-'}
                    </div>
                </div>
                
                <div style={{display:'flex', gap: 8}}>
                    {doc.currentFile && (
                        <a href={safeHref(doc.currentFile.url)} target="_blank" rel="noreferrer" style={styles.btnSmall}>
                            <Eye size={14}/> Buka
                        </a>
                    )}
                    {doc.history?.length > 0 && (
                        <button onClick={()=>setIsOpen(!isOpen)} style={styles.iconBtn} title="Lihat History">
                            {isOpen ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
                        </button>
                    )}
                </div>
            </div>
            
            {/* Dropdown Riwayat */}
            {isOpen && doc.history?.length > 0 && (
                <div style={styles.historyDropdown}>
                    <div style={styles.histHeaderTitle}>Arsip Versi Sebelumnya:</div>
                    {doc.history.map((h, idx) => (
                        <div key={idx} style={styles.histLink}>
                            <div style={{display:'flex', alignItems:'center', gap:8}}>
                                <FileClock size={12}/> 
                                <span>v{idx+1} • {new Date(h.uploadedAt).toLocaleDateString('id-ID')}</span>
                            </div>
                            <a href={safeHref(h.url)} target="_blank" rel="noreferrer">Lihat</a>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const LpjAuditWidget = ({ budgetPlan, budgetReal, documents }) => {
    const plan = parseInt(budgetPlan) || 0;
    const real = parseInt(budgetReal) || 0; // Asumsi data di DB sudah number, jika string perlu diparse
    const balance = plan - real;
    const percentage = plan > 0 ? Math.round((real / plan) * 100) : 0;
    
    // Logic Status Keuangan
    let statusColor = '#10B981'; // Hijau (Aman/Sisa)
    let statusLabel = 'Sisa Dana (Surplus)';
    let statusDesc = 'Dana tersisa wajib dikembalikan ke Kas Organisasi.';

    if (balance < 0) {
        statusColor = '#EF4444'; // Merah (Nombol)
        statusLabel = 'Defisit (Nombol)';
        statusDesc = 'Pengeluaran melebihi anggaran. Divisi menanggung selisihnya.';
    } else if (balance === 0) {
        statusColor = '#3B82F6'; // Biru (Pas)
        statusLabel = 'Anggaran Pas (Balance)';
        statusDesc = 'Penggunaan dana sesuai dengan pagu pencairan.';
    }

    return (
        <div style={{marginBottom: 24, border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden'}}>
            {/* Header Audit */}
            <div style={{background: '#F8FAFC', padding: '12px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div style={{fontWeight: 700, color: '#334155', display:'flex', gap:8, alignItems:'center'}}>
                    <TrendingUp size={18}/> Analisis Keuangan
                </div>
                <div style={{fontSize: '0.8rem', fontWeight: 600, color: statusColor, background: '#FFF', padding: '4px 12px', borderRadius: 20, border: `1px solid ${statusColor}`}}>
                    {statusLabel}
                </div>
            </div>

            <div style={{padding: 20, background: '#FFF'}}>
                {/* Bar Visualisasi */}
                <div style={{display:'flex', justifyContent:'space-between', fontSize:'0.75rem', marginBottom:6, color:'#64748B'}}>
                    <span>Serapan Anggaran</span>
                    <span>{percentage}% Digunakan</span>
                </div>
                <div style={{width:'100%', height:8, background:'#F1F5F9', borderRadius:4, marginBottom:20, overflow:'hidden'}}>
                    <div style={{height:'100%', width:`${Math.min(percentage, 100)}%`, background: statusColor, transition:'width 0.5s'}}></div>
                </div>

                {/* Grid Angka */}
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, textAlign: 'center'}}>
                    <div style={{background: '#F8FAFC', padding: 12, borderRadius: 10}}>
                        <div style={{fontSize: '0.7rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700}}>Pagu Cair</div>
                        <div style={{fontSize: '1rem', fontWeight: 700, color: '#334155', marginTop: 4}}>
                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(plan)}
                        </div>
                    </div>
                    <div style={{background: '#F8FAFC', padding: 12, borderRadius: 10, border: `1px dashed ${statusColor}`}}>
                        <div style={{fontSize: '0.7rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 700}}>Realisasi</div>
                        <div style={{fontSize: '1rem', fontWeight: 700, color: statusColor, marginTop: 4}}>
                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(real)}
                        </div>
                    </div>
                    <div style={{background: balance < 0 ? '#FEF2F2' : '#F0FDF4', padding: 12, borderRadius: 10}}>
                        <div style={{fontSize: '0.7rem', color: balance < 0 ? '#991B1B' : '#166534', textTransform: 'uppercase', fontWeight: 700}}>
                            {balance < 0 ? 'Selisih Minus' : 'Sisa Lebih'}
                        </div>
                        <div style={{fontSize: '1rem', fontWeight: 800, color: balance < 0 ? '#DC2626' : '#15803D', marginTop: 4}}>
                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Math.abs(balance))}
                        </div>
                    </div>
                </div>

                <div style={{marginTop: 16, fontSize: '0.8rem', color: '#64748B', fontStyle: 'italic', textAlign: 'center'}}>
                    <Info size={12} style={{display:'inline', marginRight:4}}/> {statusDesc}
                </div>
            </div>
        </div>
    );
};

const InternalFeedbackBoard = ({ approvals, reportingApprovals, taskType }) => {
    // Logic pemilihan data (Proposal vs LPJ)
    const internal = taskType === 'LPJ' ? (reportingApprovals || {}) : (approvals?.internal || {});
    
    const roles = [
        { key: 'ketua', label: 'Ketua BEM/DPM', icon: <UserCircle size={18}/> },
        { key: 'sekjen', label: 'Sekretaris Jenderal', icon: <FileCheck size={18}/> },
        { key: 'bendahara', label: 'Bendahara Umum', icon: <DollarSign size={18}/> }
    ];

    return (
        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:12, marginBottom: 24}}>
            {roles.map((role) => {
                const data = internal[role.key];
                const status = data?.status || 'WAITING';
                
                // Style Config
                let bg = '#F8FAFC'; let border = '#E2E8F0'; let color = '#64748B';
                let iconStatus = <Clock size={16}/>; let textStatus = 'Menunggu';

                if (status === 'APPROVED') {
                    bg = '#F0FDF4'; border = '#BBF7D0'; color = '#166534';
                    iconStatus = <CheckCircle2 size={16}/>; textStatus = 'Disetujui';
                } else if (status === 'REJECTED') {
                    bg = '#FEF2F2'; border = '#FECACA'; color = '#991B1B';
                    iconStatus = <XCircle size={16}/>; textStatus = 'Ditolak / Revisi';
                }

                return (
                    <div key={role.key} style={{background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: 12}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
                            <div style={{display:'flex', gap:6, alignItems:'center', fontSize:'0.75rem', fontWeight:700, color: '#334155'}}>
                                {role.icon} {role.label}
                            </div>
                            <div style={{color: color}} title={textStatus}>{iconStatus}</div>
                        </div>
                        
                        {/* Tampilkan Catatan Revisi/ACC */}
                        {data?.note ? (
                            <div style={{fontSize:'0.8rem', color: '#475569', fontStyle:'italic', background:'rgba(255,255,255,0.6)', padding:6, borderRadius:6}}>
                                "{data.note}"
                            </div>
                        ) : (
                            <div style={{fontSize:'0.75rem', color: '#94A3B8', fontStyle:'italic'}}>
                                - Belum ada catatan -
                            </div>
                        )}

                        {/* Timestamp */}
                        {data?.date && (
                            <div style={{fontSize:'0.65rem', color:'#94A3B8', marginTop:6, textAlign:'right'}}>
                                {new Date(data.date).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

const RevisionHistoryWidget = ({ history }) => {
    // 1. Algorithma untuk memetakan komentar ke versi dokumen
    const getRevisions = () => {
        if (!history) return [];
        
        let submissionCount = 0;
        const revisions = [];
        
        // Kita urutkan dari terlama ke terbaru untuk menghitung versi
        const sortedHistory = [...history].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        sortedHistory.forEach(log => {
            // Setiap ada aksi SUBMIT, kita anggap itu versi baru naik
            if (log.action.includes('SUBMIT')) {
                submissionCount++;
            }

            // Jika ada aksi REJECT/REVISION dan ada catatannya
            if ((log.action.includes('REJECT') || log.action.includes('REVISION')) && log.note) {
                revisions.push({
                    id: log.timestamp, // use timestamp as unique key
                    actor: log.actor,
                    role: log.role,
                    note: log.note,
                    date: log.timestamp,
                    versionContext: submissionCount === 0 ? 'Draft Awal' : `Versi ${submissionCount}`,
                    attachmentUrl: log.attachmentUrl
                });
            }
        });

        // Kembalikan urutan terbaru di atas
        return revisions.reverse();
    };

    const revisions = getRevisions();

    if (revisions.length === 0) return null;

    return (
        <div style={{marginBottom: 24, background: '#FFF7ED', border: '1px solid #FDBA74', borderRadius: 12, overflow: 'hidden'}}>
            <div style={{padding: '12px 16px', background: '#FFEDD5', borderBottom: '1px solid #FDBA74', display: 'flex', alignItems: 'center', gap: 8, color: '#9A3412', fontWeight: 700, fontSize: '0.9rem'}}>
                <History size={16}/> Riwayat Catatan Revisi Sebelumnya
            </div>
            <div style={{maxHeight: 250, overflowY: 'auto', padding: 16}}>
                {revisions.map((rev, idx) => (
                    <div key={idx} style={{
                        marginBottom: idx !== revisions.length - 1 ? 16 : 0, 
                        paddingBottom: idx !== revisions.length - 1 ? 16 : 0,
                        borderBottom: idx !== revisions.length - 1 ? '1px dashed #FDBA74' : 'none',
                        display: 'flex', gap: 12
                    }}>
                        <div style={{marginTop: 2}}>
                            <div style={{width: 24, height: 24, background: '#FFF', borderRadius: '50%', border: '1px solid #FDBA74', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#C2410C'}}>
                                {revisions.length - idx}
                            </div>
                        </div>
                        <div style={{flex: 1}}>
                            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 4}}>
                                <div style={{fontSize: '0.8rem', fontWeight: 700, color: '#7C2D12'}}>
                                    {rev.actor} <span style={{fontWeight: 400, color: '#9A3412'}}>({rev.role})</span>
                                </div>
                                <div style={{fontSize: '0.7rem', color: '#C2410C', fontWeight: 600, background: 'rgba(255,255,255,0.5)', padding: '2px 8px', borderRadius: 10}}>
                                    Pada {rev.versionContext}
                                </div>
                            </div>
                            <div style={{fontSize: '0.85rem', color: '#431407', lineHeight: 1.5, fontStyle: 'italic'}}>
                                "{rev.note}"
                            </div>
                            {rev.attachmentUrl && (
                                <a href={safeHref(rev.attachmentUrl)} target="_blank" rel="noreferrer" style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8,
                                    fontSize: '0.75rem', fontWeight: 600, color: '#C2410C', textDecoration: 'none'
                                }}>
                                    <FileText size={12}/> Lihat File Coretan
                                </a>
                            )}
                            <div style={{fontSize: '0.65rem', color: '#9A3412', marginTop: 6}}>
                                {new Date(rev.date).toLocaleDateString('id-ID')} • {new Date(rev.date).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
const ExternalFeedbackAlert = ({ history, status }) => {
    // Hanya muncul jika statusnya REVISION_KM (Revisi Eksternal)
    if (!status?.includes('REVISION_KM')) return null;

    // Cari catatan penolakan terakhir dari BEM/DPM
    const lastRejection = history?.slice().reverse().find(log => 
        (log.action.includes('REJECT') || log.action.includes('RETURN')) && 
        (log.role.includes('BEM') || log.role.includes('DPM') || log.role.includes('KM'))
    );

    if (!lastRejection) return null;

    return (
        <div style={{background: '#FFF1F2', border: '1px solid #E11D48', borderRadius: 12, padding: 16, marginBottom: 24, display:'flex', gap:16}}>
            <div style={{background:'#FFE4E6', padding:10, borderRadius:'50%', height:'fit-content', color:'#E11D48'}}>
                <AlertTriangle size={24}/>
            </div>
            <div style={{flex:1}}>
                <h4 style={{margin:'0 0 6px', color:'#9F1239', fontSize:'1rem'}}>Revisi dari Verifikator Eksternal ({lastRejection.role})</h4>
                <div style={{fontSize:'0.9rem', color:'#881337', fontStyle:'italic', marginBottom:8}}>
                    "{lastRejection.note}"
                </div>
                <div style={{fontSize:'0.75rem', color:'#9F1239', opacity:0.8}}>
                    Oleh: {lastRejection.actor} • {new Date(lastRejection.timestamp).toLocaleString('id-ID')}
                </div>
            </div>
        </div>
    );
};

const DispositionCard = ({ doc }) => {
    const isMoney = doc.note?.toLowerCase().includes('transfer') || doc.note?.toLowerCase().includes('dana') || doc.note?.toLowerCase().includes('cair');
    
    return (
        <div style={{
            background: '#FFF', border: `1px solid ${isMoney ? '#BBF7D0' : '#E2E8F0'}`, borderRadius: 12, padding: 20, 
            display: 'flex', gap: 16, alignItems: 'flex-start', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', position: 'relative', overflow: 'hidden'
        }}>
            <div style={{position:'absolute', top:0, left:0, bottom:0, width:6, background: isMoney ? '#22C55E' : '#2563EB'}}></div>
            <div style={{background: isMoney ? '#F0FDF4' : '#EFF6FF', padding: 12, borderRadius: 12, color: isMoney ? '#16A34A' : '#2563EB'}}>
                {isMoney ? <DollarSign size={24}/> : <FileCheck size={24}/>}
            </div>
            <div style={{flex:1}}>
                <div style={{fontSize:'0.75rem', fontWeight:700, color:'#64748B', textTransform:'uppercase', marginBottom:4}}>
                    {isMoney ? 'BUKTI DANA' : 'LEGALITAS'}
                </div>
                <div style={{fontSize:'1.1rem', fontWeight:800, color:'#0F172A', marginBottom:4}}>{doc.note || 'Dokumen Resmi'}</div>
                <div style={{fontSize:'0.85rem', color:'#475569', display:'flex', alignItems:'center', gap:6}}>
                    <Clock size={12}/> {new Date(doc.uploadedAt).toLocaleDateString('id-ID')}
                </div>
                <div style={{marginTop: 16}}>
                    <a href={safeHref(doc.url)} target="_blank" rel="noreferrer" style={styles.btnAction}>
                        <Download size={16}/> Unduh
                    </a>
                </div>
            </div>
        </div>
    );
};

const NextStepGuide = () => (
    <div style={{background: '#FFF7ED', border: '1px dashed #FDBA74', borderRadius: 12, padding: 20, marginTop: 24}}>
        <h4 style={{margin:'0 0 12px', color:'#9A3412', display:'flex', alignItems:'center', gap:8}}>
            <Info size={18}/> Langkah Selanjutnya (SOP)
        </h4>
        <ul style={{margin:0, paddingLeft: 20, fontSize:'0.9rem', color:'#7C2D12', display:'flex', flexDirection:'column', gap:8}}>
            <li><strong>Cetak Dokumen:</strong> Unduh Surat Tugas/SK dan cetak sebanyak 2 rangkap (Arsip Divisi & Arsip Sekretariat).</li>
            <li><strong>Tanda Tangan Basah:</strong> Bawa hasil cetak ke Sekretariat BEM untuk meminta stempel dan tanda tangan Presiden Mahasiswa jika diperlukan.</li>
            <li><strong>Pencairan Dana:</strong> Jika ada bukti transfer, konfirmasi ke Bendahara Kegiatan bahwa dana sudah masuk ke rekening.</li>
            <li><strong>Jalankan Kegiatan:</strong> Laksanakan kegiatan sesuai tanggal. Jangan lupa simpan semua struk belanja untuk LPJ nanti.</li>
        </ul>
    </div>
);

const CommitteeInfo = ({ committee }) => (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:24}}>
        {['projectOfficer', 'secretary', 'treasurer'].map(role => {
            let label = role === 'projectOfficer' ? 'Ketua Pelaksana' : (role === 'secretary' ? 'Sekretaris' : 'Bendahara');
            let iconColor = role === 'projectOfficer' ? '#2563EB' : (role === 'secretary' ? '#DB2777' : '#059669');
            return (
                <div key={role} style={{background:'#F8FAFC', padding:12, borderRadius:10, border:'1px solid #E2E8F0', display:'flex', alignItems:'center', gap:10}}>
                    <div style={{background:'#FFF', padding:8, borderRadius:'50%', border:'1px solid #E2E8F0'}}>
                        <UserCircle size={20} color={iconColor}/>
                    </div>
                    <div>
                        <div style={{fontSize:'0.7rem', color:'#64748B', textTransform:'uppercase', fontWeight:600}}>{label}</div>
                        <div style={{fontSize:'0.85rem', fontWeight:700, color:'#1E293B', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth: 110}} title={committee?.[role]}>
                            {committee?.[role] || '-'}
                        </div>
                    </div>
                </div>
            )
        })}
    </div>
);

const VerifikasiInternal = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const navigate = useNavigate();
    const myAssignment = activeRole || {};
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";
    
    // --- STATE ---
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDivisi, setFilterDivisi] = useState('ALL'); 
    const [activeTab, setActiveTab] = useState('WAITING'); 
    const [toast, setToast] = useState(null);
    
    // Modal & Action
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [modalTab, setModalTab] = useState('REVIEW'); 

    const [reviewNote, setReviewNote] = useState('');
    const [revisionFile, setRevisionFile] = useState(null); 
    const [isProcessing, setIsProcessing] = useState(false);
    
    // Chat State
    const [chatMsg, setChatMsg] = useState('');
    const chatEndRef = useRef(null);

    // --- METADATA ---
    const myOrgId = myAssignment.entity_id;
    const myOrgName = myAssignment.entity_name;
    const myPosition = (myAssignment.position || '').toLowerCase();
    const myDivision = (myAssignment.division || '').toLowerCase();

    const myInternalRole = useMemo(() => {
        // Gabungkan position dan division agar pengecekan lebih akurat
        const fullRoleInfo = (myPosition + " " + myDivision).toLowerCase();

        // 1. Cek Ketua
        if (fullRoleInfo.includes('ketua') || fullRoleInfo.includes('presiden') || fullRoleInfo.includes('inti')) {
            return 'ketua';
        }
        
        // 2. Cek Sekjen (Gunakan kata kunci yang ada di databasemu: 'sekretaris' atau 'jendral')
        if (fullRoleInfo.includes('sekretaris') || fullRoleInfo.includes('sekjen') || fullRoleInfo.includes('jendral')) {
            return 'sekjen';
        }

        // 3. Cek Bendahara / Keuangan
        if (fullRoleInfo.includes('bendahara') || fullRoleInfo.includes('keuangan')) {
            return 'bendahara';
        }

        return null; 
    }, [myPosition, myDivision]);
    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);
    const showToast = (message, type = 'success') => setToast({ message, type });

    useEffect(() => {
        if (!myOrgId) return;
        const q = query(collection(db, 'activity_proposals'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif));
        const unsub = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0));
            setProposals(list);
            
            // Realtime update modal
            if (selectedItem) {
                const updatedItem = list.find(p => p.id === selectedItem.id);
                if (updatedItem) setSelectedItem(updatedItem);
            }
            setLoading(false);
        });
        return () => unsub();
    // Sengaja hanya selectedItem?.id: efek ini memanggil setSelectedItem, selectedItem utuh = langganan ulang tanpa henti
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [myOrgId, periodeAktif, selectedItem?.id]);

    const filteredList = useMemo(() => {
        return proposals.filter(p => {
            const matchSearch = (p.activityName || "").toLowerCase().includes(searchTerm.toLowerCase());
            const matchDiv = filterDivisi === 'ALL' || p.divisionName === filterDivisi;
            
            const isLPJ = p.status === 'COMPLETED' || p.reporting?.status === 'WAITING_REVIEW';
            p.taskType = isLPJ ? 'LPJ' : 'PROPOSAL';

            const isWaitingInternal = p.status?.includes('WAITING_INTERNAL');
            const isRevisionInternal = p.status?.includes('REVISION_INTERNAL');
            const isWaitingLPJ = p.reporting?.status?.includes('WAITING');
            
            if (activeTab === 'WAITING') {
                return matchSearch && matchDiv && (isWaitingInternal || isRevisionInternal || isWaitingLPJ);
            }
            if (activeTab === 'HISTORY') {
                const isPassedInternal = !isWaitingInternal && !isRevisionInternal && !isWaitingLPJ;
                return matchSearch && matchDiv && isPassedInternal;
            }
            return false;
        });
    }, [proposals, searchTerm, filterDivisi, activeTab]);

    const uniqueDivisions = useMemo(() => [...new Set(proposals.map(p => p.divisionName))], [proposals]);

    const handleOpenReview = (item) => {
        setSelectedItem(item);
        setReviewNote('');
        setRevisionFile(null);
        setModalTab('REVIEW'); 
        setIsModalOpen(true);
    };

    // --- LOGIC REVIEW ---
    const submitReviewAction = async (decision) => {
        if (!myInternalRole) return showToast("Akses Ditolak: Role tidak dikenali.", "error");
        if (decision === 'REJECTED' && !reviewNote) return showToast("Wajib memberikan catatan revisi!", "error");
        
        setIsProcessing(true);
        try {
            const docRef = doc(db, 'activity_proposals', selectedItem.id);
            const now = new Date().toISOString();
            let updates = {};
            let actionLabel = "";
            let attachmentUrl = null;

            if (revisionFile && decision === 'REJECTED') {
                const folder = [periodeAktif.replace('/','-'), myOrgName, "Admin_Review", selectedItem.activityName];
                attachmentUrl = await uploadToGoogleDrive(revisionFile, folder);
            }

            if (selectedItem.taskType === 'PROPOSAL') {
                updates[`approvals.internal.${myInternalRole}.status`] = decision;
                updates[`approvals.internal.${myInternalRole}.date`] = now;
                updates[`approvals.internal.${myInternalRole}.note`] = reviewNote;
                
                const latestApprovals = { 
                    ...selectedItem.approvals?.internal, 
                    [myInternalRole]: { status: decision } 
                };

                const rolesToCheck = ['ketua', 'sekjen', 'bendahara'];
                const hasAnyRejection = rolesToCheck.some(r => latestApprovals[r]?.status === 'REJECTED');
                const isAllApproved = rolesToCheck.every(r => latestApprovals[r]?.status === 'APPROVED');

                if (hasAnyRejection) {
                    updates.status = 'REVISION_INTERNAL';
                    actionLabel = decision === 'REJECTED' ? "REJECT_PROPOSAL" : "APPROVE_PARTIAL_STILL_REVISION";
                } else if (isAllApproved) {
                    updates.status = 'WAITING_KM'; 
                    actionLabel = "INTERNAL_APPROVED_WAITING_KM";
                } else {
                    updates.status = 'WAITING_INTERNAL';
                    actionLabel = "APPROVE_PROPOSAL_PARTIAL";
                }
            } else {
                // --- LOGIKA BARU: LPJ KOLEKTIF (3 ORANG) ---
                
                // 1. Simpan keputusan individu ke dalam object 'reporting.approvals'
                // Kita pakai struktur data baru di dalam reporting agar tidak menimpa approval proposal
                updates[`reporting.approvals.${myInternalRole}.status`] = decision;
                updates[`reporting.approvals.${myInternalRole}.date`] = now;
                updates[`reporting.approvals.${myInternalRole}.note`] = reviewNote;

                // 2. Ambil data approval LPJ saat ini untuk pengecekan
                const currentLpjApprovals = selectedItem.reporting?.approvals || {};
                const latestLpjApprovals = { 
                    ...currentLpjApprovals, 
                    [myInternalRole]: { status: decision } 
                };

                const rolesToCheck = ['ketua', 'sekjen', 'bendahara'];
                const hasAnyRejection = rolesToCheck.some(r => latestLpjApprovals[r]?.status === 'REJECTED');
                const isAllApproved = rolesToCheck.every(r => latestLpjApprovals[r]?.status === 'APPROVED');

                // 3. Tentukan Status Akhir LPJ
                if (hasAnyRejection) {
                    updates['reporting.status'] = 'REVISION_LPJ'; // Ada yang nolak -> Revisi
                    actionLabel = "REJECT_LPJ";
                } else if (isAllApproved) {
                    updates['reporting.status'] = 'APPROVED_INTERNAL'; 
                    updates.status = 'WAITING_KM_LPJ'; // Semua setuju -> Lanjut Eksternal
                    actionLabel = "APPROVE_LPJ_INTERNAL_FINAL";
                } else {
                    updates['reporting.status'] = 'WAITING_REVIEW'; // Masih ada yang belum vote -> Menunggu
                    actionLabel = "APPROVE_LPJ_PARTIAL";
                }
                
                updates['reporting.notesFromAdmin'] = reviewNote; // Catatan umum terakhir
            }

            await updateDoc(docRef, {
                ...updates, 
                lastUpdated: now,
                history: arrayUnion({
                    action: actionLabel, 
                    actor: profil.namaTampilan, 
                    role: myInternalRole.toUpperCase(), 
                    timestamp: now, 
                    note: reviewNote, 
                    attachmentUrl: attachmentUrl
                })
            });

            if (updates.status === 'WAITING_KM' || updates.status === 'WAITING_KM_LPJ') {
                const payloadData = {
                    nama_org: myOrgName,
                    nama_proker: selectedItem.activityName,
                    wa_pj_kegiatan: selectedItem.wa_pj_kegiatan || null, // Diambil jika form proker sdh diset
                    link_portal: window.location.origin
                };
                
                // Panggil fungsi API secara asynchronous (tidak memblokir UI)
                sendWaNotification('MASUK_EKSTERNAL', myOrgId, payloadData)
                    .then(res => console.log("Notif Masuk Eksternal WA status:", res))
                    .catch(err => console.error("Gagal kirim WA:", err));
            }
            // 👆 AKHIR BLOK KODE NOTIFIKASI WA 👆

            showToast(`Keputusan berhasil disimpan.`);
            setIsModalOpen(false);
        } catch (e) { console.error(e); showToast("Terjadi kesalahan sistem.", "error"); } 
        finally { setIsProcessing(false); }
    };

    const sendComment = async () => {
        if (!chatMsg.trim()) return;

        // [LOGIC BARU] Tentukan Label Jabatan yang Bagus
        let positionLabel = 'Verifikator';
        if (myInternalRole === 'ketua') positionLabel = 'KETUA BEM/DPM';
        if (myInternalRole === 'sekjen') positionLabel = 'SEKRETARIS JENDERAL';
        if (myInternalRole === 'bendahara') positionLabel = 'BENDAHARA UMUM';

        const newComment = {
            id: Date.now().toString(),
            text: chatMsg,
            sender: profil.namaTampilan,
            role: myInternalRole.toUpperCase(), // Role system (untuk logic warna)
            position: positionLabel, // [BARU] Role Display (untuk ditampilkan di UI)
            timestamp: new Date().toISOString()
        };
        
        // Optimistic Update
        setSelectedItem(prev => ({...prev, comments: [...(prev.comments||[]), newComment]}));
        setChatMsg('');

        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), { 
                comments: arrayUnion(newComment) 
            });
        } catch (e) { showToast("Gagal kirim pesan", "error"); }
    };

    const comments = useMemo(() => selectedItem?.comments || [], [selectedItem?.comments]);
    useEffect(() => { if (modalTab === 'DISKUSI') chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [comments, modalTab]);

    // Helpers
    const groupedComments = useMemo(() => {
        const groups = [];
        let lastDate = '';
        comments.forEach(c => {
            const dateStr = new Date(c.timestamp).toDateString();
            if (dateStr !== lastDate) { groups.push({ type: 'separator', date: c.timestamp }); lastDate = dateStr; }
            groups.push({ type: 'msg', data: c });
        });
        return groups;
    }, [comments]);

    const renderStatusDot = (status) => {
        const color = status === 'APPROVED' ? '#16A34A' : (status === 'REJECTED' ? '#DC2626' : '#E2E8F0');
        return <div style={{width:8, height:8, borderRadius:'50%', background:color, display:'inline-block', marginRight:6}} title={status}></div>;
    };

    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    // --- GATE AKSES HALAMAN ---
    // Hanya Ketua, Sekjen, atau Bendahara organisasi ini (atau Master) yang boleh melihat
    // konten halaman ini. Anggota biasa TIDAK boleh melihat data proposal/LPJ divisi lain
    // di organisasi yang sama walau hanya lewat URL langsung.
    const isMaster = profil?.role_global === 'master';
    if (!myInternalRole && !isMaster) {
        return (
            <div className="access-denied-wrapper">
                <style>{`
                    .access-denied-wrapper { height: calc(100vh - 80px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Plus Jakarta Sans', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; width: 90%; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .icon-wrap-denied { width: 80px; height: 80px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: inset 0 0 0 10px white, 0 0 0 1px #fca5a5;}
                `}</style>
                <div className="denied-card">
                    <div className="icon-wrap-denied"><LockKeyhole size={40} color="#ef4444" /></div>
                    <h2>Akses Ditolak</h2>
                    <p style={{color: '#64748b', lineHeight: 1.6}}>Hanya Ketua, Sekretaris/Sekjen, atau Bendahara organisasi ini yang dapat mengakses verifikasi internal.</p>
                    <button className="ab-btn" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali ke Dashboard</button>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <style>{`
                .spin { animation: spin 1s linear infinite; } 
                @keyframes spin { 100% { transform: rotate(360deg); } }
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
                <div>
                    <h1 style={styles.title}>Verifikasi Internal</h1>
                    <p style={styles.subtitle}>Portal Persetujuan Pengurus Inti • <strong>{myOrgName}</strong></p>
                </div>
                <div style={styles.roleBadge}>
                    <ShieldCheck size={18}/> <span>{myInternalRole?.toUpperCase() || 'OBSERVER'}</span>
                </div>
            </header>

            <div style={styles.controlBar}>
                <div style={styles.tabs}>
                    <button onClick={()=>setActiveTab('WAITING')} style={activeTab === 'WAITING' ? styles.tabActive : styles.tab}>
                        <LayoutList size={16}/> Tugas Masuk
                        {filteredList.length > 0 && activeTab === 'WAITING' && <span style={styles.badgeCount}>{filteredList.length}</span>}
                    </button>
                    <button onClick={()=>setActiveTab('HISTORY')} style={activeTab === 'HISTORY' ? styles.tabActive : styles.tab}>
                        <History size={16}/> Riwayat Arsip
                    </button>
                </div>
                <div style={styles.filters}>
                    <div style={styles.searchWrap}>
                        <Search size={16} color="#94A3B8"/>
                        <input placeholder="Cari nama kegiatan..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} style={styles.searchInput}/>
                    </div>
                    <div style={styles.filterWrap}>
                        <Filter size={16} color="#64748B"/>
                        <select onChange={e=>setFilterDivisi(e.target.value)} style={styles.select}>
                            <option value="ALL">Semua Divisi</option>
                            {uniqueDivisions.map(d=><option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            <div style={styles.tableCard}>
                <table className="modern-table">
                    <thead>
                        <tr>
                            <th style={{width:'35%'}}>Kegiatan & Divisi</th>
                            <th style={{width:'20%'}}>Jadwal & Anggaran</th>
                            <th style={{width:'25%'}}>Status Persetujuan</th>
                            <th style={{textAlign:'center'}}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredList.length === 0 ? (
                            <tr><td colSpan={4} style={styles.emptyRow}>Tidak ada data yang sesuai filter.</td></tr>
                        ) : filteredList.map(item => (
                            <tr key={item.id}>
                                <td>
                                    <div style={{display:'flex', gap:8, marginBottom:6}}>
                                        <span style={item.taskType === 'LPJ' ? styles.tagLPJ : styles.tagProp}>{item.taskType}</span>
                                        <span style={styles.tagDiv}><Briefcase size={10}/> {item.divisionName}</span>
                                    </div>
                                    <div style={styles.rowTitle}>{item.activityName}</div>
                                </td>
                                <td>
                                    <div style={styles.metaInfo}>
                                        <Calendar size={14}/> 
                                        {item.dateDisplay || new Date(item.lastUpdated).toLocaleDateString('id-ID')}
                                    </div>
                                    <div style={styles.metaInfo}><DollarSign size={14}/> {formatRp(item.budgetRequested)}</div>
                                </td>
                                <td>
                                    <div style={styles.trackerGrid}>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.ketua?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.ketua?.status)} Ketua</div>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.sekjen?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.sekjen?.status)} Sekretaris</div>
                                        <div style={{...styles.trackerItem, opacity: item.approvals?.internal?.bendahara?.status === 'APPROVED' ? 1 : 0.6}}>{renderStatusDot(item.approvals?.internal?.bendahara?.status)} Bendahara</div>
                                    </div>
                                    {item.status === 'WAITING_KM' && (
                                        <div style={styles.statusExternal}><ExternalLink size={12}/> Menunggu Eksternal</div>
                                    )}
                                </td>
                                <td style={{textAlign:'center'}}>
                                    <button onClick={() => handleOpenReview(item)} style={styles.btnAction}>
                                        {activeTab === 'WAITING' ? <PenTool size={14}/> : <Eye size={14}/>}
                                        {activeTab === 'WAITING' ? 'Periksa' : 'Detail'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- MODAL DETAIL --- */}
            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent}>
                        <div style={styles.modalHeader}>
                            <div>
                                <h2 style={styles.modalTitle}>{selectedItem.activityName}</h2>
                                <p style={styles.modalSub}>
                                    <span style={{color: selectedItem.taskType === 'LPJ' ? '#DB2777' : '#2563EB', fontWeight: 600}}>{selectedItem.taskType}</span> • {selectedItem.divisionName}
                                </p>
                            </div>
                            <button onClick={()=>setIsModalOpen(false)} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>

                        <div style={styles.tabContainer}>
                            <button onClick={()=>setModalTab('INFO')} style={modalTab === 'INFO' ? styles.tabActive : styles.tab}>Info & RAB</button>
                            <button onClick={()=>setModalTab('REVIEW')} style={modalTab === 'REVIEW' ? styles.tabActive : styles.tab}>Review Dokumen</button>
                            <button onClick={()=>setModalTab('DISKUSI')} style={modalTab === 'DISKUSI' ? styles.tabActive : styles.tab}>
                                Diskusi {comments.length > 0 && <span style={styles.badge}>{comments.length}</span>}
                            </button>
                            
                            {/* [BARU] Tab Disposisi */}
                            <button 
                                onClick={()=>setModalTab('DISPOSISI')} 
                                disabled={!selectedItem.dispositionDocuments?.length} // Disable jika belum ada file
                                style={modalTab === 'DISPOSISI' ? styles.tabActive : (!selectedItem.dispositionDocuments?.length ? styles.tabDisabled : styles.tab)}
                            >
                                Disposisi {selectedItem.dispositionDocuments?.length > 0 && <Lock size={12} style={{display:'none'}}/>} 
                                {!selectedItem.dispositionDocuments?.length && <Lock size={12} color="#94A3B8"/>}
                            </button>

                            <button onClick={()=>setModalTab('HISTORY')} style={modalTab === 'HISTORY' ? styles.tabActive : styles.tab}>Audit Trail</button>
                        </div>

                        <div style={styles.modalBody}>
                            
                            {/* TAB: REVIEW & DECISION (DEFAULT) */}
                            {modalTab === 'REVIEW' && (
                                <div style={{display:'flex', flexDirection:'column', gap: 24}}>

                                    <ExternalFeedbackAlert history={selectedItem.history} status={selectedItem.status} />
                                    
                                    {/* 1. KHUSUS LPJ: WIDGET AUDIT KEUANGAN */}
                                    {selectedItem.taskType === 'LPJ' && (
                                        <LpjAuditWidget 
                                            budgetPlan={selectedItem.budgetRequested} 
                                            budgetReal={selectedItem.reporting?.realizedBudget} 
                                        />
                                    )}

                                    {/* 2. DASHBOARD STATUS KOLEKTIF */}
                                    <div>
                                        <h4 style={styles.sectionTitle}>Status Persetujuan Rekan Kerja</h4>
                                        <InternalFeedbackBoard 
                                            approvals={selectedItem.approvals} 
                                            reportingApprovals={selectedItem.reporting?.approvals} // Kirim data approval LPJ
                                            taskType={selectedItem.taskType} // Kirim jenis tugas (PROPOSAL / LPJ)
                                        />
                                    </div>

                                    <div style={{display:'grid', gridTemplateColumns:'1.2fr 1fr', gap:24}}>
                                        
                                        {/* KOLOM KIRI: DOKUMEN */}
                                        <div>
                                            <h4 style={styles.sectionTitle}>
                                                <FileText size={18} color="#2563EB"/> 
                                                {selectedItem.taskType === 'LPJ' ? 'Kelengkapan Laporan' : 'Dokumen Proposal'}
                                            </h4>
                                            <div style={styles.docList}>
                                                {/* Referensi Proposal (Khusus LPJ) */}
                                                {selectedItem.taskType === 'LPJ' && (
                                                    <div style={{marginBottom: 16}}>
                                                        <div style={{fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8, textTransform:'uppercase'}}>Referensi (Proposal Disetujui)</div>
                                                        {selectedItem.documents?.map((d, i) => (
                                                            d.currentFile && <DocumentViewer key={`ref-${i}`} doc={{...d, type: 'REFERENSI'}} />
                                                        ))}
                                                    </div>
                                                )}
                                                
                                                {/* List Dokumen Utama */}
                                                <div style={{fontSize:'0.75rem', fontWeight:700, color:'#64748B', marginBottom:8, textTransform:'uppercase'}}>
                                                    {selectedItem.taskType === 'LPJ' ? 'Dokumen LPJ Masuk' : 'File Proposal'}
                                                </div>

                                                {selectedItem.taskType === 'PROPOSAL' && selectedItem.documents?.map((d, i) => (
                                                    <DocumentViewer key={i} doc={d} />
                                                ))}

                                                {selectedItem.taskType === 'LPJ' && selectedItem.reporting?.documents?.map((d, i) => (
                                                    <DocumentViewer key={`lpj-doc-${i}`} doc={d} />
                                                ))}
                                            </div>
                                        </div>
                                        
                                        {/* KOLOM KANAN: FORM KEPUTUSAN SAYA */}
                                        <div>
                                            
                                            {/* [BARU] Widget Riwayat Revisi - Ditaruh disini agar terlihat saat mau review */}
                                            <RevisionHistoryWidget history={selectedItem.history} />

                                            <div style={styles.actionCard}>
                                                <h4 style={styles.sectionTitle}>Keputusan Saya</h4>
                                                
                                                {/* Status Badge */}
                                                <div style={{marginBottom:16, padding:12, borderRadius:8, background: selectedItem.status.includes('REVISION') ? '#FEF2F2' : '#F0F9FF', border: `1px solid ${selectedItem.status.includes('REVISION') ? '#FECACA' : '#BAE6FD'}`}}>
                                                    <div style={{fontSize:'0.7rem', fontWeight:700, color: selectedItem.status.includes('REVISION') ? '#991B1B' : '#1E3A8A', textTransform:'uppercase'}}>STATUS DOKUMEN</div>
                                                    <div style={{fontWeight:700, fontSize:'1rem'}}>{selectedItem.status.replace(/_/g, ' ')}</div>
                                                </div>

                                                {/* Form Keputusan */}
                                                {selectedItem.status === 'WAITING_KM' || selectedItem.status === 'WAITING_KM_LPJ' || selectedItem.status === 'APPROVED' || selectedItem.status === 'DONE' ? (
                                                    <div style={styles.infoBoxSuccess}>
                                                        <CheckCircle2 size={24}/>
                                                        <div>
                                                            <strong>Selesai Diproses Internal</strong>
                                                            <p style={{margin:0, fontSize:'0.85rem', opacity:0.8}}>Dokumen telah disetujui dan diteruskan.</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <label style={styles.label}>Catatan Verifikator:</label>
                                                        <textarea 
                                                            rows={4} style={styles.textarea} 
                                                            placeholder={selectedItem.taskType === 'LPJ' ? "Cek kelengkapan..." : "Berikan catatan revisi atau alasan..."}
                                                            value={reviewNote} onChange={e=>setReviewNote(e.target.value)}
                                                        />
                                                        
                                                        <div style={styles.uploadArea}>
                                                            <UploadCloud size={16} color="#64748B"/>
                                                            <label htmlFor="revFile" style={{cursor:'pointer', fontSize:'0.85rem', color:'#2563EB', fontWeight:600, flex:1, marginLeft:8}}>
                                                                {revisionFile ? revisionFile.name : 'Upload File Coretan (Opsional)'}
                                                            </label>
                                                            <input type="file" id="revFile" hidden onChange={e=>setRevisionFile(e.target.files[0])}/>
                                                            {revisionFile && <button onClick={()=>setRevisionFile(null)} style={{background:'none', border:'none'}}><X size={14}/></button>}
                                                        </div>

                                                        <div style={styles.btnGrid}>
                                                            <button onClick={()=>submitReviewAction('REJECTED')} disabled={isProcessing} style={styles.btnReject}>
                                                                {isProcessing ? '...' : 'Tolak / Revisi'}
                                                            </button>
                                                            <button onClick={()=>submitReviewAction('APPROVED')} disabled={isProcessing} style={styles.btnApprove}>
                                                                {isProcessing ? '...' : selectedItem.taskType === 'LPJ' ? 'Validasi LPJ' : 'Setujui Proposal'}
                                                            </button>
                                                        </div>
                                                        <div style={{fontSize:'0.75rem', color:'#64748B', marginTop:16, textAlign:'center', borderTop:'1px solid #F1F5F9', paddingTop:12}}>
                                                            Anda bertindak sebagai: <strong>{myInternalRole?.toUpperCase()}</strong>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB: INFO & RAB */}
                            {modalTab === 'INFO' && (
                                <div style={styles.splitLayout}>
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Detail & Panitia</h4>
                                        <div style={styles.infoBox}>
                                            <p style={styles.descText}>{selectedItem.description}</p>
                                            
                                            {/* [UPDATE] Gunakan Component CommitteeInfo disini */}
                                            <CommitteeInfo committee={selectedItem.committee} />

                                            <div style={{display:'grid', gap:12}}>
                                                {/* Hapus baris Ketua Pelaksana lama karena sudah ada di CommitteeInfo */}
                                                <div style={styles.metaRow}><Calendar size={16}/> <strong>Tanggal:</strong> {selectedItem.dateDisplay}</div>
                                                <div style={styles.metaRow}><MapPin size={16}/> <strong>Lokasi:</strong> {selectedItem.lokasi || '-'}</div>
                                                <div style={styles.metaRow}><Briefcase size={16}/> <strong>Divisi:</strong> {selectedItem.divisionName}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{flex:1}}>
                                        <h4 style={styles.sectionTitle}>Rincian Anggaran (RAB)</h4>
                                        <div style={styles.rabTableContainer}>
                                            {/* ... (Table RAB biarkan tetap sama) ... */}
                                            <table className="rab-table">
                                            {/* ... content table ... */}
                                                <thead><tr><th>Keperluan</th><th align="center">Jml</th><th align="right">Harga</th><th align="right">Total</th></tr></thead>
                                                <tbody>
                                                    {selectedItem.budgetDetails?.map((row, i) => (
                                                        <tr key={i}>
                                                            <td>{row.item}</td>
                                                            <td align="center">{row.qty}</td>
                                                            <td align="right">{new Intl.NumberFormat('id-ID').format(row.price)}</td>
                                                            <td align="right" style={{fontWeight:600}}>{new Intl.NumberFormat('id-ID').format(row.total)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                                <tfoot>
                                                    <tr style={{background:'#F8FAFC'}}>
                                                        <td colSpan={3} align="right" style={{padding:'12px'}}><strong>TOTAL PENGAJUAN</strong></td>
                                                        <td align="right" style={{color:'#2563EB', fontSize:'1rem'}}><strong>{formatRp(selectedItem.budgetRequested)}</strong></td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB: DISPOSISI */}
                            {modalTab === 'DISPOSISI' && (
                                <div style={{animation: 'fadeIn 0.3s ease-out'}}>
                                    <div style={styles.infoBoxSuccess}>
                                        <CheckCircle2 size={32}/>
                                        <div>
                                            <h3 style={{margin:0, fontSize:'1.2rem', color:'#166534'}}>Dokumen Final & Legalitas</h3>
                                            <p style={{margin:'4px 0 0', fontSize:'0.9rem', opacity:0.9}}>
                                                Berikut adalah dokumen yang telah disahkan oleh BEM/DPM/Kemahasiswaan. 
                                                Dapat digunakan untuk pencairan dana atau pelaksanaan kegiatan.
                                            </p>
                                        </div>
                                    </div>

                                    <h4 style={{...styles.sectionTitle, marginTop: 24}}>File Siap Unduh</h4>
                                    <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(350px, 1fr))', gap:16}}>
                                        {selectedItem.dispositionDocuments?.map((doc, i) => (
                                            <DispositionCard key={i} doc={doc} /> 
                                        ))}
                                    </div>
                                    
                                    {/* [UPDATE] Tambahkan NextStepGuide disini agar tampil */}
                                    <div style={{marginTop: 24}}>
                                        <NextStepGuide />
                                    </div>
                                </div>
                            )}

                            {/* TAB: DISKUSI */}
                            {modalTab === 'DISKUSI' && (
                                <div style={styles.chatContainer}>
                                    <div style={styles.chatWindow}>
                                        {groupedComments.map((item, i) => (
                                            item.type === 'separator' 
                                                ? <DateSeparator key={`sep-${i}`} date={item.date} />
                                                : <ChatBubble key={item.data.id || i} comment={item.data} isMe={item.data.role !== 'DIVISI'} />
                                        ))}
                                        <div ref={chatEndRef} />
                                    </div>
                                    <div style={styles.chatInputArea}>
                                        <input style={styles.chatInput} placeholder="Tulis pesan..." value={chatMsg} onChange={e=>setChatMsg(e.target.value)} onKeyPress={e => e.key === 'Enter' && sendComment()}/>
                                        <button onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
                                    </div>
                                </div>
                            )}

                            {/* TAB: HISTORY */}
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
        </div>
    );
};

// --- STYLES ---
const styles = {
    container: { fontFamily: '"Plus Jakarta Sans", sans-serif', padding: '32px', maxWidth: 1400, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    // Header
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
    title: { fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' },
    subtitle: { color: '#64748B', margin: '4px 0 0', fontSize: '1rem' },
    roleBadge: { display: 'flex', alignItems: 'center', gap: 8, background: '#1E293B', color: '#FFF', padding: '10px 20px', borderRadius: 30, fontSize: '0.85rem', fontWeight: 700, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
    
    // Controls
    controlBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 },
    tabs: { display: 'flex', gap: 6, background: '#F1F5F9', padding: 6, borderRadius: 14 },
    tab: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', border: 'none', background: 'transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', borderRadius: 10, transition: 'all 0.2s', fontSize:'0.9rem' },
    tabActive: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', border: 'none', background: '#FFF', color: '#2563EB', fontWeight: 700, cursor: 'pointer', borderRadius: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.05)', fontSize:'0.9rem' },
    badgeCount: { background: '#EF4444', color: '#FFF', fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10 },
    
    // Filters
    filters: { display: 'flex', gap: 12 },
    searchWrap: { display: 'flex', alignItems: 'center', gap: 10, background: '#FFF', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, height: 48, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    searchInput: { border: 'none', outline: 'none', fontSize: '0.9rem', width: 200 },
    filterWrap: { display: 'flex', alignItems: 'center', gap: 10, background: '#FFF', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, height: 48, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    select: { border: 'none', background: 'transparent', outline: 'none', fontSize: '0.9rem', fontWeight: 600, color: '#475569', cursor: 'pointer' },

    // Table
    tableCard: { background: '#FFF', borderRadius: 20, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' },
    emptyRow: { padding: 60, textAlign: 'center', color: '#94A3B8', fontSize:'1rem' },
    tagProp: { background: '#EFF6FF', color: '#2563EB', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 800 },
    tagLPJ: { background: '#FDF2F8', color: '#DB2777', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 800 },
    tagDiv: { background: '#F8FAFC', color: '#475569', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700, display:'flex', alignItems:'center', gap:4 },
    rowTitle: { fontWeight: 700, color: '#0F172A', marginTop: 6, fontSize: '1rem' },
    metaInfo: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#64748B', marginTop: 6 },
    trackerGrid: { display: 'flex', gap: 16 },
    trackerItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', fontWeight: 600, color: '#475569' },
    btnAction: { background: '#FFF', border: '1px solid #E2E8F0', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: '#0F172A', transition: 'background 0.2s', ':hover':{background:'#F8FAFC'} },
    statusExternal: { fontSize:'0.75rem', color:'#D97706', marginTop:6, display:'flex', alignItems:'center', gap:6, fontWeight:700, background:'#FFF7ED', padding:'4px 8px', borderRadius:6, width:'fit-content' },

    // Modal
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: '#FFF', width: '90%', maxWidth: 1200, height: '90vh', borderRadius: 24, display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow:'hidden' },
    modalHeader: { padding: '24px 32px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background:'#FFF' },
    modalTitle: { margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' },
    modalSub: { margin: '4px 0 0', color: '#64748B', fontSize: '0.9rem' },
    closeBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4, borderRadius:8, ':hover':{background:'#F1F5F9'} },
    tabContainer: { display: 'flex', padding: '0 32px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 8 },
    modalBody: { padding: 32, overflowY: 'auto', flex: 1, background:'#FFF' },
    
    // Split Layout
    splitLayout: { display: 'flex', gap: 32, height: '100%' },
    
    // Section & Content
    sectionTitle: { display: 'flex', alignItems: 'center', gap: 10, fontSize: '1rem', fontWeight: 700, marginBottom: 20, color:'#334155' },
    infoBox: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0' },
    descText: { fontSize: '0.95rem', lineHeight: 1.6, color: '#334155', marginBottom: 24 },
    metaRow: { display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', color: '#475569', paddingBottom:12, borderBottom:'1px dashed #F1F5F9' },
    
    // RAB Table Container
    rabTableContainer: { border: '1px solid #E2E8F0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },

    // Action Card
    actionCard: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', position:'sticky', top:0 },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 8, color:'#334155' },
    textarea: { width: '100%', padding: 16, borderRadius: 12, border: '1px solid #CBD5E1', fontSize: '0.95rem', marginBottom: 16, outline: 'none', minHeight:100, fontFamily:'inherit' },
    uploadArea: { border: '1px dashed #CBD5E1', padding: 16, borderRadius: 12, background: '#F8FAFC', marginBottom: 24, display:'flex', alignItems:'center' },
    btnGrid: { display: 'flex', gap: 16 },
    btnApprove: { flex: 1, padding: 14, background: '#16A34A', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontSize:'0.95rem', boxShadow: '0 4px 6px -1px rgba(22, 163, 74, 0.4)' },
    btnReject: { flex: 1, padding: 14, background: '#FFF', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontSize:'0.95rem' },
    infoBoxSuccess: { background: '#F0FDF4', border: '1px solid #BBF7D0', padding: 20, borderRadius: 12, display: 'flex', gap: 16, alignItems: 'center', color: '#166534', fontSize: '0.9rem' },
    
    // Audit Box
    auditBox: { marginTop: 24, background: '#FFF', padding: 20, borderRadius: 16, border: '1px solid #E2E8F0' },
    auditTitle: { margin: '0 0 16px', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#334155' },
    auditRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 8 },

    // Chat
    chatContainer: { display: 'flex', flexDirection: 'column', height: 500, background:'#FFF', border:'1px solid #E2E8F0', borderRadius:16, overflow:'hidden' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: 24, background: '#f0f2f5', backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' },
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background:'#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', outline: 'none', background:'#F8FAFC' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow:'0 4px 6px rgba(37, 99, 235, 0.2)' },
    emptyState: { textAlign: 'center', color: '#94A3B8', fontSize: '0.9rem', marginTop: 100 },
    badge: { background: '#EF4444', color: '#FFF', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, marginLeft: 6 },

    tabDisabled: { padding: '10px 20px', background: 'transparent', border: 'none', color: '#CBD5E1', cursor: 'not-allowed', display: 'flex', alignItems: 'center', gap: 6, fontSize:'0.9rem' },

    // Docs & Timeline
    docList: { display: 'flex', flexDirection: 'column', gap: 12 },
    docItem: { background: '#FFF', border: '1px solid #E2E8F0', padding: 16, borderRadius: 12, transition:'0.2s', ':hover':{borderColor:'#BFDBFE'} },
    docIcon: { background: '#EFF6FF', padding: 12, borderRadius: 12 },
    docName: { fontWeight: 700, fontSize: '0.95rem', color:'#1E293B' },
    docType: { fontSize: '0.75rem', color: '#64748B', marginTop:4 },
    badgeLatest: { background:'#DCFCE7', color:'#166534', fontSize:'0.65rem', padding:'2px 8px', borderRadius:20, fontWeight:800, marginLeft:8 },
    btnSmall: { fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 600, border: '1px solid #BFDBFE', padding: '6px 12px', borderRadius: 8, display:'inline-flex', alignItems:'center', gap:6, background:'#EFF6FF' },
    historyDropdown: { marginTop: 12, borderTop: '1px dashed #E2E8F0', paddingTop: 12, paddingLeft: 8 },
    histHeaderTitle: { fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8 },
    histLink: { fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#475569', alignItems:'center' },
    iconBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4 },
    attachmentLink: { display:'inline-flex', alignItems:'center', gap: 8, marginTop: 8, padding: '8px 16px', borderRadius: 20, border: '1px solid #E2E8F0', fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none', background: '#FFF', boxShadow:'0 1px 2px rgba(0,0,0,0.05)' },
    timeline: { paddingLeft: 16 }
};

export default VerifikasiInternal;