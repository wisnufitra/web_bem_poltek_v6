// Komponen pendukung untuk RktPengajuan.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import React from 'react';
import { Clock, X, Check } from 'lucide-react';
import { styles } from './RktPengajuan.styles';

// --- COMPONENT TOAST ---

// --- COMPONENT CHAT BUBBLE ---
export const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ChatBubble = ({ comment, isMe }) => {
    const roleColors = {
        'ORMAWA': { bg: '#EFF6FF', text: '#1E3A8A', border: '#BFDBFE', label: 'Pengaju' },
        'VERIFIKATOR': { bg: '#F0FDF4', text: '#14532D', border: '#BBF7D0', label: 'Reviewer' }
    };
    // Jika tidak ada role eksplisit, asumsikan ORMAWA
    const style = comment.role === 'ORMAWA' || !comment.role ? roleColors.ORMAWA : roleColors.VERIFIKATOR;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: 16, marginTop: 4 }}>
            <div style={{display:'flex', gap: 10, flexDirection: isMe ? 'row-reverse' : 'row', maxWidth: '85%'}}>
                <div style={{width: 32, height: 32, borderRadius: '50%', flexShrink: 0, background: isMe ? '#2563EB' : '#FFF', border: isMe ? 'none' : `1px solid ${style.border}`, color: isMe ? '#FFF' : style.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}>
                    {getInitials(comment.sender)}
                </div>
                <div>
                    <div style={{display:'flex', alignItems:'center', gap: 6, marginBottom: 4, justifyContent: isMe ? 'flex-end' : 'flex-start'}}>
                        <span style={{fontSize:'0.75rem', fontWeight: 700, color: '#334155'}}>{comment.sender}</span>
                        <span style={{fontSize:'0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: style.bg, color: style.text, border: `1px solid ${style.border}`}}>
                            {style.label}
                        </span>
                    </div>
                    <div style={{ padding: '10px 14px', borderRadius: 12, fontSize: '0.9rem', lineHeight: 1.5, background: isMe ? '#EFF6FF' : '#FFF', color: '#1E293B', border: `1px solid ${isMe ? '#BFDBFE' : '#E2E8F0'}`, borderTopRightRadius: isMe ? 2 : 12, borderTopLeftRadius: isMe ? 12 : 2, boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
                        <div style={{whiteSpace: 'pre-wrap'}}>{comment.text}</div>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: 4, textAlign: isMe ? 'right' : 'left' }}>
                        {new Date(comment.timestamp).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- COMPONENT STEPPER BIROKRASI ---
export const ApprovalStepper = ({ approvals }) => {
    const steps = [
        { key: 'bem_dagri', label: 'Kemendagri' },
        { key: 'bem_sekjen', label: 'Sekjen BEM' },
        { key: 'bem_bendahara', label: 'Bendahara' },
        { key: 'dpm_banggar', label: 'Banggar DPM' }
    ];

    let approvedCount = 0;

    return (
        <div>
            <div style={{...styles.stepperContainer, alignItems: 'flex-start'}} className="stepper-container">
                {steps.map((step, index) => {
                    const data = approvals[step.key] || {};
                    const status = data.status || 'WAITING';
                    
                    let icon = <Clock size={16} />;
                    let colorClass = 'waiting'; 

                    if (status === 'APPROVED') { icon = <Check size={16} strokeWidth={3} />; colorClass = 'approved'; approvedCount++; }
                    if (status === 'REJECTED') { icon = <X size={16} strokeWidth={3} />; colorClass = 'rejected'; }

                    return (
                        <React.Fragment key={step.key}>
                            {/* Dihapus: position relative untuk menahan note */}
                            <div style={styles.stepWrapper} className="step-wrapper">
                                <div className={`step-circle ${colorClass}`}>
                                    {icon}
                                </div>
                                
                                {/* WRAPPER BARU: Mengelompokkan teks dan note */}
                                <div className="step-info">
                                    <div style={{...styles.stepLabelBox, marginTop: 0}} className="step-label-box">
                                        <div style={styles.stepLabel}>{step.label}</div>
                                        {status !== 'WAITING' && (
                                            <div style={styles.stepSubLabel}>{data.reviewerName || 'Admin'}</div>
                                        )}
                                    </div>
                                    
                                    {/* PESAN PENOLAKAN KINI DI DALAM ALIRAN NORMAL */}
                                    {data.note && status === 'REJECTED' && (
                                        <div className="reject-note">
                                            "{data.note}"
                                        </div>
                                    )}
                                </div>
                            </div>
                            {index < steps.length - 1 && (
                                <div className={`step-line ${status === 'APPROVED' ? 'line-active' : ''}`}></div>
                            )}
                        </React.Fragment>
                    );
                })}
            </div>

            {/* Progress Bar Persetujuan */}
            <div style={{marginTop: 32, padding: '0 10px'}}>
                <div style={{display:'flex', justifyContent:'space-between', fontSize:'0.75rem', fontWeight:700, color:'#64748b', marginBottom:6}}>
                    <span>Progres Persetujuan</span>
                    <span>{approvedCount} dari 4 Selesai</span>
                </div>
                <div style={{width:'100%', height:6, background:'#e2e8f0', borderRadius:3, overflow:'hidden'}}>
                    <div style={{width: `${(approvedCount / 4) * 100}%`, height:'100%', background:'#10b981', transition:'width 0.5s ease'}}></div>
                </div>
            </div>
        </div>
    );
};
