// Komponen pendukung untuk VerifikasiInternal.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { FileText, Eye, Clock, DollarSign, History, CheckCircle2, XCircle, Info, FileCheck, Archive, Send, TrendingUp, ChevronDown, ChevronUp, FileClock, AlertTriangle, UserCircle, Download } from 'lucide-react';
import { styles } from './VerifikasiInternal.styles';

// --- COMPONENTS KECIL ---


// Separator Tanggal Chat
export const DateSeparator = ({ date }) => (
    <div style={{display:'flex', justifyContent:'center', margin: '24px 0 12px'}}>
        <span style={{background:'#F1F5F9', padding:'4px 12px', borderRadius:20, fontSize:'0.7rem', color:'#64748B', fontWeight:600, border:'1px solid #E2E8F0'}}>
            {new Date(date).toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long' })}
        </span>
    </div>
);

export const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Chat Bubble Modern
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

// Timeline Item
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
            {!isLast && <div style={{position:'absolute', left: 15, top: 32, bottom: -16, width: 2, background: '#F1F5F9', zIndex: 0}}></div>}
            <div style={{width: 32, height: 32, borderRadius: '50%', background: config.bg, color: config.color, display:'flex', alignItems:'center', justifyContent:'center', zIndex: 1, flexShrink: 0, border: `2px solid #FFF`, boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}>
                {config.icon}
            </div>
            <div style={{flex:1, paddingBottom: 24}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 4}}>
                    <div>
                        <div style={{fontSize:'0.9rem', fontWeight: 700, color:'#1E293B'}}>{(log.action || '').replace(/_/g, ' ')}</div>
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

export const DocumentViewer = ({ doc }) => {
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

export const LpjAuditWidget = ({ budgetPlan, budgetReal, documents }) => {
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

export const InternalFeedbackBoard = ({ approvals, reportingApprovals, taskType }) => {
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

export const RevisionHistoryWidget = ({ history }) => {
    // 1. Algorithma untuk memetakan komentar ke versi dokumen
    const getRevisions = () => {
        if (!history) return [];
        
        let submissionCount = 0;
        const revisions = [];
        
        // Kita urutkan dari terlama ke terbaru untuk menghitung versi
        const sortedHistory = [...history].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        sortedHistory.forEach(log => {
            // Setiap ada aksi SUBMIT, kita anggap itu versi baru naik
            if ((log.action || '').includes('SUBMIT')) {
                submissionCount++;
            }

            // Jika ada aksi REJECT/REVISION dan ada catatannya
            if (((log.action || '').includes('REJECT') || (log.action || '').includes('REVISION')) && log.note) {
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

export const ExternalFeedbackAlert = ({ history, status }) => {
    // Hanya muncul jika statusnya REVISION_KM (Revisi Eksternal)
    if (!status?.includes('REVISION_KM')) return null;

    // Cari catatan penolakan terakhir dari BEM/DPM
    const lastRejection = history?.slice().reverse().find(log => 
        ((log.action || '').includes('REJECT') || (log.action || '').includes('RETURN')) && 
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

export const DispositionCard = ({ doc }) => {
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

export const NextStepGuide = () => (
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

export const CommitteeInfo = ({ committee }) => (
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
