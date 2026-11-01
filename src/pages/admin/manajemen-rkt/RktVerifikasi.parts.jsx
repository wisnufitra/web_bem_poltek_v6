// Komponen pendukung untuk RktVerifikasi.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { FileText, XCircle, Clock, UploadCloud, Download, History, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';

// --- COMPONENTS KECIL ---


export const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const getRoleLabel = (key) => {
    if (!key) return 'System'; // Tambahan pengaman kecil
    const labels = { 'bem_dagri': 'Kemendagri', 'bem_sekjen': 'Sekretaris Jendral' , 'bem_bendahara': 'Bendahara BEM', 'dpm_banggar': 'Banggar DPM' };
    return labels[key] || key;
};

// Nama aksi riwayat yang ramah dibaca (nilai asli di basis data tetap kode huruf besar).
const ACTION_LABEL = {
    REVIEW_APPROVE: 'Review disetujui', REVIEW_REJECT: 'Review ditolak / butuh revisi', SYSTEM_FULL_APPROVAL: 'RKT disahkan penuh',
    REVOKE_APPROVAL: 'Persetujuan dicabut', UPLOAD: 'Pengajuan awal diunggah', REVISION: 'Revisi diunggah'
};
export const getActionLabel = (action) => ACTION_LABEL[action] || String(action || 'Aktivitas').replace(/_/g, ' ');

export const ChatBubble = ({ comment, isMe }) => {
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

export const TimelineItem = ({ log, isLast }) => {
    const config = (act => {
        if (act.includes('REVOKE')) return { icon: <XCircle size={16}/>, color: '#dc2626', bg: '#fee2e2', border: '#fecaca' };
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
                        <div style={{fontSize:'0.95rem', fontWeight: 800, color:'#0f172a'}}>{getActionLabel(log.action)}</div>
                        <div style={{fontSize:'0.85rem', color:'#64748b', marginTop: 4}}>
                            <span style={{fontWeight: 700, color: '#334155'}}>{log.actor}</span> • {log.role || 'Sistem'}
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

export const RevisionHistoryWidget = ({ history }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const revisions = history?.filter(h => ((h.action || '').includes('REJECT') || (h.action || '').includes('REVISION') || (h.action || '').includes('REVOKE')) && h.note).reverse() || [];
    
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
                                    {new Date(rev.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}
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

export const QuickStats = ({ uploadedAt, history }) => {
    const today = new Date();
    const upDate = new Date(uploadedAt);
    const validDate = !!uploadedAt && !isNaN(upDate.getTime());
    const diffDays = validDate ? Math.max(Math.ceil(Math.abs(today - upDate) / (1000 * 60 * 60 * 24)), 0) : null;
    const revCount = history?.filter(h => (h.action || '').includes('REVISION') || (h.action || '').includes('REJECT')).length || 0;

    return (
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:24}}>
            <div style={{background: '#EFF6FF', padding: '16px 12px', borderRadius: 12, border: '1px solid #BFDBFE', textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:'#1E40AF', fontWeight:800, textTransform:'uppercase'}}>Lama Menunggu</div>
                <div style={{fontSize:'1.3rem', fontWeight:800, color:'#1E40AF', marginTop:4}}>{diffDays === null ? '-' : `${diffDays} hari`}</div>
            </div>
            <div style={{background: '#FFF7ED', padding: '16px 12px', borderRadius: 12, border: '1px solid #FFEDD5', textAlign:'center'}}>
                <div style={{fontSize:'0.7rem', color:'#C2410C', fontWeight:800, textTransform:'uppercase'}}>Total Revisi</div>
                <div style={{fontSize:'1.3rem', fontWeight:800, color:'#9A3412', marginTop:4}}>{revCount}x</div>
            </div>
        </div>
    );
};
