// Komponen pendukung untuk VerifikasiEksternal.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { FileText, Eye, Clock, DollarSign, History, ShieldCheck, Building2, CheckCircle2, XCircle, FileCheck, Send, TrendingUp, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { styles } from './VerifikasiEksternal.styles';

// --- HELPERS ---
export const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);

// --- COMPONENTS KECIL (Reused for Consistency) ---


// [BARU] Dashboard Status Eksternal (Kolektif)
export const ExternalFeedbackBoard = ({ title, approvals, type, isActive }) => {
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


export const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ChatBubble = ({ comment, isMe }) => {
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

export const TimelineItem = ({ log, isLast }) => {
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
                    <div><div style={{fontSize:'0.9rem', fontWeight: 700, color:'#1E293B'}}>{(log.action || '').replace(/_/g, ' ')}</div><div style={{fontSize:'0.8rem', color:'#64748B'}}>{log.actor}</div></div>
                    <div style={{fontSize:'0.7rem', color:'#94A3B8', textAlign:'right'}}><div>{new Date(log.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}</div><div>{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</div></div>
                </div>
                {log.note && <div style={{marginTop: 8, background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, borderLeft: `3px solid ${config.color}`, fontSize: '0.85rem', color: '#475569', fontStyle: 'italic'}}>"{log.note}"</div>}
                {log.attachmentUrl && <a href={safeHref(log.attachmentUrl)} target="_blank" rel="noreferrer" style={styles.attachmentLink}><Download size={12}/> Unduh Lampiran</a>}
            </div>
        </div>
    );
};

export const DocumentViewer = ({ doc }) => (
    <div style={styles.docItem}>
        <div style={{display:'flex', alignItems:'center', gap:12}}>
            <div style={styles.docIcon}><FileText size={20} color="#2563EB"/></div>
            <div style={{flex:1}}>
                <div style={styles.docName}>{doc.label}</div>
                <div style={styles.docType}>{doc.currentFile ? `Diperbarui: ${new Date(doc.currentFile.uploadedAt).toLocaleDateString('id-ID')}` : 'Belum ada file'}</div>
            </div>
            {doc.currentFile && <a href={safeHref(doc.currentFile.url)} target="_blank" rel="noreferrer" style={styles.btnSmall}><Eye size={14}/> Buka</a>}
        </div>
    </div>
);

export const LpjAuditWidget = ({ budgetPlan, budgetReal }) => {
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

export const CommitteeInfo = ({ committee }) => (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:24}}>
        {['projectOfficer', 'secretary', 'treasurer'].map(role => (
            <div key={role} style={{background:'#F8FAFC', padding:12, borderRadius:10, border:'1px solid #E2E8F0'}}>
                <div style={{fontSize:'0.7rem', color:'#64748B', textTransform:'uppercase'}}>{role}</div>
                <div style={{fontWeight:700, fontSize:'0.85rem'}}>{committee?.[role] || '-'}</div>
            </div>
        ))}
    </div>
);

export const QuickStats = ({ startDate, history }) => {
    const today = new Date();
    const eventDate = new Date(startDate);
    const diffTime = eventDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Hitung hanya yang REJECT/REVISION
    const revisionCount = history ? history.filter(log => 
        (log.action || '').includes('REJECT') || (log.action || '').includes('REVISION') || (log.action || '').includes('RETURN')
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

export const RevisionHistoryWidget = ({ history }) => {
    const [isExpanded, setIsExpanded] = useState(false); // Default tertutup agar rapi

    const revisions = history?.filter(h => ((h.action || '').includes('REJECT') || (h.action || '').includes('REVISION') || (h.action || '').includes('RETURN')) && h.note).reverse() || [];
    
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
                                    {new Date(rev.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}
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

export const ChatInterface = ({ comments, onSend }) => {
    const [msg, setMsg] = useState(''); const endRef = useRef(null);
    useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [comments]);
    return (
        <div style={styles.chatContainer}>
            <div style={styles.chatWindow}>
                {comments.map((c, i) => <ChatBubble key={i} comment={c} isMe={c.role !== 'DIVISI'} />)}
                <div ref={endRef} />
            </div>
            <div style={styles.chatInputArea}>
                <input maxLength={300} style={styles.chatInput} value={msg} onChange={e=>setMsg(e.target.value)} aria-label="Tulis pesan" placeholder="Tulis pesan..." onKeyDown={e=>{ if (e.key==='Enter' && msg.trim()) { onSend(msg); setMsg(''); } }}/>
                <button aria-label="Kirim pesan" disabled={!msg.trim()} onClick={()=>{ onSend(msg); setMsg(''); }} style={styles.chatSendBtn}><Send size={18}/></button>
            </div>
        </div>
    )
};

export const DispositionCard = ({ doc }) => (
    <div style={{background:'#FFF', border:'1px solid #BBF7D0', padding:16, borderRadius:12, display:'flex', gap:12, alignItems:'center'}}>
        <div style={{background:'#F0FDF4', padding:10, borderRadius:8, color:'#16A34A'}}><FileCheck size={20}/></div>
        <div style={{flex:1}}>
            <div style={{fontWeight:700, color:'#0F172A'}}>{doc.note}</div>
            <div style={{fontSize:'0.8rem', color:'#64748B'}}>{doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'}) : '-'}</div>
        </div>
        <a href={safeHref(doc.url)} target="_blank" rel="noreferrer" style={styles.btnSmall} aria-label="Unduh dokumen disposisi" title="Unduh"><Download size={14}/></a>
    </div>
);

export const BudgetAnalytics = ({ budgetDetails }) => {
    if (!budgetDetails || budgetDetails.length === 0) return null;

    // Urutkan item dari yang termahal
    const sortedItems = [...budgetDetails].sort((a, b) => (b.total || 0) - (a.total || 0)).slice(0, 3);
    const totalBudget = budgetDetails.reduce((acc, curr) => acc + (curr.total || 0), 0);

    return (
        <div style={{marginTop: 20, background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: 16}}>
            <h5 style={{margin: '0 0 12px', fontSize: '0.85rem', color: '#64748B', textTransform: 'uppercase', display:'flex', alignItems:'center', gap:6}}>
                <TrendingUp size={14}/> 3 Pengeluaran Terbesar
            </h5>
            <div style={{display:'flex', flexDirection:'column', gap:10}}>
                {sortedItems.map((item, idx) => {
                    const percent = totalBudget > 0 ? Math.round(((item.total || 0) / totalBudget) * 100) : 0;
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
