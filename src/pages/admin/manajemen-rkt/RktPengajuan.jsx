// src/pages/admin/manajemen-rkt/RktPengajuan.jsx

import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import { 
    collection, query, where, doc, setDoc, updateDoc, onSnapshot, arrayUnion 
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { isFileSizeOk, MAX_UPLOAD_SIZE_BYTES } from '../../../utils/fileSizeLimit';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import { logActivity } from '../../../utils/logActivity';
import { useAdmin } from '../../../layouts/AdminLayout';
import {
  FileText,
  UploadCloud,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Lock,
  History,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  PenTool,
  MessageSquare,
  Send,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- COMPONENT TOAST ---
const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    const bg = type === 'error' ? '#ef4444' : '#10b981';
    return (
        <div style={{ position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)', backgroundColor: bg, color: 'white', padding: '14px 28px', borderRadius: 50, zIndex: 9999, boxShadow: '0 20px 40px rgba(0,0,0,0.2)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10, animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            {type === 'error' ? <XCircle size={22}/> : <CheckCircle size={22}/>} {message}
        </div>
    );
};

// --- COMPONENT CHAT BUBBLE ---
const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const ChatBubble = ({ comment, isMe }) => {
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
const ApprovalStepper = ({ approvals }) => {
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

const RktPengajuan = () => {
    const { profil, sysConfig, activeRole } = useAdmin(); 
    const navigate = useNavigate();
    
    // --- STATE UTAMA ---
    const [loading, setLoading] = useState(true);
    const [rktData, setRktData] = useState(null);
    const [toast, setToast] = useState(null);
    
    // --- FORM STATES ---
    const [isUploading, setIsUploading] = useState(false);
    const [files, setFiles] = useState([]);
    const [changeLog, setChangeLog] = useState(""); 
    const [proposedBudget, setProposedBudget] = useState(""); 
    
    const [isResubmitting, setIsResubmitting] = useState(false); 
    const [showHistory, setShowHistory] = useState(false); 
    
    // --- CHAT STATE ---
    const [chatMsg, setChatMsg] = useState('');
    const chatContainerRef = useRef(null);

    // --- METADATA ---
    const myOrgId = activeRole?.entity_id || '';
    const myOrgName = activeRole?.entity_name || '';
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    // Helpers
    const formatDate = (isoString) => {
        if (!isoString) return '-';
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }).format(new Date(isoString));
    };
    const formatRp = (num) => new Intl.NumberFormat('id-ID').format(num);
    const showToast = (msg, type = 'success') => setToast({ msg, type });

    const handleBudgetChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        setProposedBudget(raw ? formatRp(raw) : '');
    };
    
    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        // PERBAIKAN (audit menyeluruh 2026-07-30): pakai helper bersama (src/utils/fileSizeLimit.js)
        // agar batas ukuran file sinkron dengan ProkerDivisi.jsx, bukan konstanta terpisah.
        const validFiles = selectedFiles.filter(isFileSizeOk);
        if (validFiles.length < selectedFiles.length) {
            showToast(`Beberapa file diabaikan karena ukurannya melebihi ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB.`, "error");
        }
        setFiles(prev => [...prev, ...validFiles]);
    };

    const removeFile = (indexToRemove) => {
        setFiles(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    // 1. FETCH DATA
    useEffect(() => {
        setRktData(null); 
        setLoading(true);

        if (!myOrgId || !sysConfig) return; 

        const q = query(collection(db, 'rkt_submissions'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (!snapshot.empty) {
                const data = snapshot.docs[0].data();
                setRktData({ id: snapshot.docs[0].id, ...data });
                if (data.proposedBudgetTotal && !isResubmitting) {
                    setProposedBudget(formatRp(data.proposedBudgetTotal));
                }
            } else {
                setRktData(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [myOrgId, sysConfig, periodeAktif, isResubmitting]);

    // Auto-scroll chat to bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            // Animasi scroll khusus untuk div chat
            chatContainerRef.current.scrollTo({
                top: chatContainerRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [rktData?.comments]);

    // Cek Deadline dengan Pengecualian Revisi
    const isDeadlinePassed = () => {
        if (!sysConfig?.rktDeadline) return false;
        return new Date() > new Date(sysConfig.rktDeadline);
    };

    // 3. HANDLER UPLOAD CANGGIH (PARALLEL PROMISE)
    const handleUpload = async () => {
        if (sysConfig?.allowRktSubmission === false && !rktData) return showToast("Sesi pengajuan Program Kerja Tahunan baru sedang ditutup.", "error");
        
        // Hanya blokir deadline jika ini pengajuan PERTAMA. Jika revisi, biarkan lewat.
        if (isDeadlinePassed() && !rktData) return showToast("Batas waktu pengajuan telah berakhir.", "error");

        const cleanBudget = parseInt(proposedBudget.replace(/\./g, '')) || 0;
        if (cleanBudget <= 0) return showToast("Mohon isi total nominal anggaran yang diajukan.", "error");

        if (files.length === 0) return showToast("Pilih minimal satu dokumen PDF!", "error");

        const isRevision = !!rktData;
        if (isRevision && !changeLog.trim()) return showToast("Wajib mengisi 'Catatan Perubahan' untuk revisi!", "error");

        setIsUploading(true);
        try {
            const versionNumber = isRevision ? (rktData.versions?.length || 0) + 1 : 1;
            const folderStructure = [periodeAktif.replace('/', '-'), myOrgName, "Proposal Tahunan"];
            
            // 🚀 PROSES UPLOAD PARALEL
            const uploadPromises = files.map(async (currentFile, index) => {
                const extension = currentFile.name.split('.').pop();
                const newFileName = `PROPOSAL_${myOrgName.replace(/\s/g, '_')}_V${versionNumber}_PART${index+1}.${extension}`;
                const renamedFile = new File([currentFile], newFileName, { type: currentFile.type });

                const driveLink = await uploadToGoogleDrive(renamedFile, folderStructure);
                return {
                    fileName: newFileName,
                    originalName: currentFile.name,
                    fileUrl: driveLink
                };
            });

            const uploadedDocuments = await Promise.all(uploadPromises);

            const docId = `rkt_${myOrgId}_${periodeAktif.replace('/', '-')}`;
            const docRef = doc(db, 'rkt_submissions', docId);
            const now = new Date().toISOString();

            const newVersionObj = {
                versionNumber: versionNumber,
                uploadedFiles: uploadedDocuments, 
                uploadedAt: now,
                uploadedBy: profil.namaTampilan,
                proposedBudget: cleanBudget,
                changeLog: isRevision ? changeLog : "Pengajuan Awal Proposal Tahunan"
            };

            const newHistoryLog = {
                action: isRevision ? 'REVISION' : 'UPLOAD',
                actor: profil.namaTampilan,
                role: myOrgName,
                timestamp: now,
                note: isRevision ? `Mengupload Versi ${versionNumber}: ${changeLog}` : "Mengupload dokumen awal",
                versionReference: versionNumber,
                nominal: cleanBudget
            };

            const resetApprovals = {
                bem_dagri: { status: 'WAITING', note: '', reviewedAt: null },
                bem_sekjen: { status: 'WAITING', note: '', reviewedAt: null },
                bem_bendahara: { status: 'WAITING', note: '', reviewedAt: null },
                dpm_banggar: { status: 'WAITING', note: '', reviewedAt: null }
            };

            const commonUpdates = {
                status: 'PENDING_REVIEW',
                currentVersion: versionNumber,
                currentFiles: uploadedDocuments,
                proposedBudgetTotal: cleanBudget,
                approvals: resetApprovals
            };

            if (isRevision) {
                await updateDoc(docRef, {
                    ...commonUpdates,
                    versions: arrayUnion(newVersionObj),
                    history: arrayUnion(newHistoryLog)
                });
            } else {
                await setDoc(docRef, {
                    orgId: myOrgId, orgName: myOrgName, periode: periodeAktif,
                    ...commonUpdates,
                    versions: [newVersionObj],
                    history: [newHistoryLog],
                    comments: []
                });
            }

            // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya reviewer RKT tidak pernah
            // diberitahu ada pengajuan/revisi baru menunggu -- mereka baru tahu kalau cek
            // manual ke halaman ini. Review RKT berjalan berurutan (lihat APPROVAL_STAGE_ORDER
            // di RktVerifikasi.jsx), jadi cukup beri tahu Kemendagri sebagai tahap pertama.
            // Template 'SURAT_BARU_MASUK' dipakai ulang (sudah cukup generik: "ada
            // pengajuan/dokumen baru menunggu ditindaklanjuti") daripada bikin konfigurasi
            // template baru khusus RKT.
            sendWaNotification('SURAT_BARU_MASUK', 'bem_dagri', {
                nama_org: myOrgName,
                hal_surat: isRevision ? `Revisi Pengajuan RKT Tahunan (Versi ${versionNumber})` : 'Pengajuan RKT Tahunan Baru',
                tujuan: 'Kemendagri',
                link_portal: window.location.origin
            }).catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));

            logActivity(isRevision
                ? `Mengupload revisi RKT (Versi ${versionNumber}) untuk periode ${periodeAktif}`
                : `Mengajukan RKT baru untuk periode ${periodeAktif}`
            ).catch(err => console.error("Gagal mencatat log aktivitas:", err));

            showToast(`Luar biasa! Proposal Versi ${versionNumber} berhasil terkirim.`);
            setFiles([]); setChangeLog(""); setIsResubmitting(false);

        } catch (error) {
            console.error(error);
            showToast("Gagal upload! Pastikan koneksi stabil.", "error");
        } finally {
            setIsUploading(false);
        }
    };

    // HANDLER CHAT ORMAWA
    const sendComment = async () => {
        if (!chatMsg.trim() || !rktData) return;
        const newComment = {
            id: Date.now().toString(), text: chatMsg, sender: profil.namaTampilan,
            role: 'ORMAWA', timestamp: new Date().toISOString()
        };
        
        try {
            await updateDoc(doc(db, 'rkt_submissions', rktData.id), { 
                comments: arrayUnion(newComment) 
            });
            setChatMsg('');
        } catch (e) { showToast("Gagal mengirim pesan.", "error"); }
    };

    if (loading) return <div className="loading-state"><Loader2 className="spin" size={40} color="#2563eb"/><p style={{color:'#64748b', fontWeight:600, marginTop:12}}>Menyiapkan Ruang Kerja...</p></div>;
    if (!activeRole) return <div className="error-state"><AlertTriangle size={40} color="#ef4444"/><p>Silakan pilih organisasi/jabatan terlebih dahulu di sidebar.</p></div>;

    const currentVersionNum = rktData?.currentVersion || 0;
    const isRejected = rktData && Object.values(rktData.approvals).some(a => a.status === 'REJECTED');
    const deadlinePassed = isDeadlinePassed();

    // Fallback render files
    const renderFiles = rktData?.currentFiles || (rktData?.versions ? rktData.versions[rktData.versions.length - 1]?.uploadedFiles : []);
    
    const feedbackLinks = rktData ? Object.entries(rktData.approvals)
        .filter(([key, data]) => data.status === 'REJECTED' && data.feedbackUrl)
        .map(([key, data]) => ({ role: key, url: data.feedbackUrl })) : [];

    return (
        <div style={styles.container} className="page-container">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <style>{globalCss}</style>
            
            {/* --- HEADER PREMIUM --- */}
            <div style={styles.header}>
                <div>
                    <div style={styles.badgeTop}><FileText size={14}/> Dokumen Resmi Organisasi</div>
                    <h1 style={styles.title}>Pengajuan Program Kerja Tahunan</h1>
                    <p style={styles.subtitle}><strong>{myOrgName}</strong> • Periode Kepengurusan {periodeAktif}</p> 
                    
                    {sysConfig?.rktDeadline && !rktData && (
                        <div style={{...styles.deadlineBox, background: deadlinePassed ? '#fee2e2' : '#fef3c7', color: deadlinePassed ? '#991b1b' : '#92400e'}}>
                            <Clock size={16}/> 
                            Batas Pengumpulan: {new Date(sysConfig.rktDeadline).toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}
                            {deadlinePassed && " (Telah Berakhir)"}
                        </div>
                    )}
                </div>
            </div>

            {/* --- STATE PENGENDALI UTAMA --- */}
            {(!rktData || isResubmitting) ? (
                // MODE UPLOAD / REVISI
                (!rktData && deadlinePassed) ? (
                    <div style={styles.uploadCard}>
                        <div style={{padding: 60, textAlign: 'center'}}>
                            <div style={{...styles.iconCircleBig, background: '#fee2e2', color: '#ef4444'}}><Lock size={40}/></div>
                            <h2 style={{marginTop: 24, color: '#991b1b', fontSize:'1.8rem'}}>Portal Telah Ditutup</h2>
                            <p style={{color: '#7f1d1d', fontSize:'1.1rem'}}>Maaf, batas waktu pengajuan Program Kerja Tahunan untuk periode ini telah berakhir.</p>
                        </div>
                    </div>
                ) : (
                    <div style={styles.uploadCard}>
                        <div style={styles.uploadHeader}>
                            <div style={styles.iconCircleBig}>
                                {isResubmitting ? <ArrowRight size={36} color="#f59e0b"/> : <UploadCloud size={36} color="#3b82f6"/>}
                            </div>
                            <h2 style={{margin: '16px 0 8px 0', fontSize: '1.5rem', color:'#0f172a'}}>
                                {isResubmitting ? `Upload Perbaikan (Versi ${currentVersionNum + 1})` : 'Unggah Dokumen Proposal'}
                            </h2>
                            <p style={{margin: 0, color: '#64748b', fontSize: '1rem', maxWidth: 400}}>
                                {isResubmitting ? 'Pastikan poin-poin penolakan dari reviewer telah Anda perbaiki di dokumen baru.' : 'Format PDF. Anda dapat mengunggah beberapa part file sekaligus.'}
                            </p>
                        </div>

                        <div style={styles.formBody}>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}>Plafon Anggaran Diajukan (Rp)</label>
                                <div style={styles.inputIconWrapper}>
                                    <div style={{background:'#f1f5f9', padding:'12px', borderRight:'1px solid #e2e8f0', color:'#475569', fontWeight:700}}>Rp</div>
                                    <input 
                                        type="text" value={proposedBudget} onChange={handleBudgetChange}
                                        placeholder="Contoh: 15.000.000" style={styles.inputNoBorder}
                                    />
                                </div>
                            </div>

                            <div style={styles.inputGroup}>
                                <label style={styles.label}>Dokumen Lampiran (PDF)</label>
                                <div style={styles.dropZone}>
                                    <UploadCloud size={32} color="#94a3b8" style={{marginBottom: 12}}/>
                                    <span style={{fontWeight: 600, color:'#334155'}}>Pilih atau Seret File ke Sini</span>
                                    <span style={{fontSize:'0.8rem', color:'#94a3b8', marginTop:4}}>Maksimal 10MB per file</span>
                                    
                                    <label htmlFor="file-upload" style={styles.customFileBtn}>Jelajahi File</label>
                                    <input id="file-upload" type="file" multiple accept="application/pdf" onChange={handleFileChange} style={{ display: 'none' }}/>
                                </div>

                                {files.length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
                                        {files.map((f, idx) => (
                                            <div key={idx} style={styles.fileItemRow}>
                                                <div style={{display:'flex', alignItems:'center', gap:10, overflow:'hidden'}}>
                                                    <FileText size={18} color="#3b82f6" flexShrink={0} />
                                                    <span style={styles.fileNameText}>{f.name}</span>
                                                </div>
                                                <button onClick={() => removeFile(idx)} style={styles.btnRemoveFile} title="Hapus File"><X size={16} /></button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {isResubmitting && (
                                <div style={styles.inputGroup}>
                                    <label style={{...styles.label, color: '#b45309'}}>Catatan Revisi / Changelog (Wajib)</label>
                                    <textarea 
                                        value={changeLog} onChange={(e) => setChangeLog(e.target.value)}
                                        placeholder="Jelaskan bagian mana saja yang telah direvisi berdasarkan masukan reviewer..."
                                        style={styles.textArea} rows={4}
                                    />
                                </div>
                            )}

                            <div style={styles.formActions}>
                                {isResubmitting && (
                                    <button onClick={() => {setIsResubmitting(false); setFiles([]); setChangeLog("")}} style={styles.btnSecondary}>
                                        Batalkan Revisi
                                    </button>
                                )}
                                <button onClick={handleUpload} disabled={isUploading || files.length === 0} style={{...styles.btnPrimary, opacity: (isUploading || files.length === 0) ? 0.7 : 1, width: isResubmitting ? 'auto' : '100%'}}>
                                    {isUploading ? <Loader2 className="spin" size={20}/> : <ArrowRight size={20}/>}
                                    {isUploading ? 'Menyinkronkan Data...' : 'Kirim Pengajuan Sekarang'}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            ) : (
                // MODE DASHBOARD (STATUS PANTAU)
                <div style={styles.mainGrid} className="main-grid">
                    <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
                        
                        {/* WIDGET STATUS BIROKRASI (STEPPER) */}
                        <div style={styles.card}>
                            <div style={styles.cardHeader}>
                                <h3 style={styles.cardTitle}>Jalur Persetujuan Proposal</h3>
                                <div style={{...styles.versionBadge, background:'#eff6ff', color:'#1e40af', border:'1px solid #bfdbfe'}}>Versi Aktif: V{rktData.currentVersion}</div>
                            </div>
                            <div style={{padding: '32px 24px'}}>
                                <ApprovalStepper approvals={rktData.approvals} />
                                
                                {isRejected && (
                                    <div style={styles.alertBox} className="alert-box">
                                        <div style={{display:'flex', gap:16, alignItems:'center'}}>
                                            <div style={{background:'white', padding:8, borderRadius:'50%', color:'#dc2626', display:'flex'}}><AlertTriangle size={24}/></div>
                                            <div>
                                                <h4 style={{margin:'0 0 4px', color:'#991b1b', fontSize:'1.1rem'}}>Dokumen Ditolak / Butuh Revisi</h4>
                                                <p style={{margin:0, color:'#b91c1c', fontSize:'0.9rem'}}>Silakan cek catatan penolakan pada jalur di atas dan segera unggah perbaikan.</p>
                                            </div>
                                        </div>
                                        <button onClick={() => setIsResubmitting(true)} className="pulse-btn" style={styles.btnPulseDanger}>
                                            <UploadCloud size={18}/> Unggah Dokumen Perbaikan (V{currentVersionNum + 1})
                                        </button>
                                    </div>
                                )}
                                {rktData.status === 'APPROVED' && (
                                    <div style={{...styles.alertBox, background:'#dcfce7', border:'1px solid #bbf7d0', flexDirection:'row', justifyContent:'space-between', alignItems:'center'}} className="alert-box">
                                        <div style={{display:'flex', gap:16, alignItems:'center'}}>
                                            <div style={{background:'white', padding:8, borderRadius:'50%', color:'#16a34a', display:'flex'}}><CheckCircle size={24}/></div>
                                            <div>
                                                <h4 style={{margin:'0 0 4px', color:'#166534', fontSize:'1.1rem'}}>Selamat! RKT Telah Disahkan</h4>
                                                <p style={{margin:0, color:'#15803d', fontSize:'0.9rem'}}>Anda sudah bisa mulai menginput Program Kerja di menu Manajemen Proker.</p>
                                            </div>
                                        </div>
                                        <button onClick={()=>navigate('/admin/perencanaan-rkt/input-program')} style={{...styles.btnPrimary, background:'#16a34a'}}>Input Proker <ArrowRight size={16}/></button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* RUANG DISKUSI (CHAT) */}
                        <div style={{...styles.card, display: 'flex', flexDirection: 'column', height: 400}}>
                            <div style={styles.cardHeader}>
                                <h3 style={styles.cardTitle}><MessageSquare size={18}/> Ruang Diskusi & Catatan</h3>
                            </div>
                            <div style={{flex:1, overflowY:'auto', padding:20, background: '#f8fafc'}} ref={chatContainerRef}>
                                {rktData.comments?.length > 0 ? (
                                    rktData.comments.map((c, i) => <ChatBubble key={i} comment={c} isMe={c.role === 'ORMAWA'} />)
                                ) : (
                                    <div style={{textAlign: 'center', color: '#94a3b8', marginTop: 40}}>
                                        <MessageSquare size={32} style={{opacity: 0.5, marginBottom: 8}}/>
                                        <p>Belum ada diskusi. Gunakan fitur ini jika ada pertanyaan ke reviewer.</p>
                                    </div>
                                )}
                            </div>
                            <div style={styles.chatInputArea}>
                                <input style={styles.chatInput} value={chatMsg} onChange={e=>setChatMsg(e.target.value)} placeholder="Tulis pesan atau pertanyaan Anda..." onKeyPress={e=>e.key==='Enter' && sendComment()}/>
                                <button onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
                            </div>
                        </div>
                    </div>

                    {/* KANAN: FILE, BUDGET & HISTORY (TIMELINE) */}
                    <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
                        <div style={styles.card}>
                            <div style={styles.cardHeader}><h3 style={styles.cardTitle}>Informasi Anggaran</h3></div>
                            <div style={{padding: 24}}>
                                <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0', marginBottom:16}}>
                                    <div style={{fontSize:'0.8rem', color:'#64748b', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>Total Diajukan</div>
                                    <div style={{fontSize:'1.5rem', fontWeight:800, color:'#0f172a'}}>Rp {formatRp(rktData.proposedBudgetTotal || 0)}</div>
                                </div>
                                {rktData.finalBudgetLimit > 0 && (
                                    <div style={{background:'#f0fdf4', padding:16, borderRadius:12, border:'1px solid #bbf7d0'}}>
                                        <div style={{fontSize:'0.8rem', color:'#166534', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>Pagu Final Disetujui Banggar</div>
                                        <div style={{fontSize:'1.5rem', fontWeight:800, color:'#16a34a'}}>Rp {formatRp(rktData.finalBudgetLimit)}</div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={styles.card}>
                            <div style={styles.cardHeader}><h3 style={styles.cardTitle}>Arsip Terlampir (V{rktData.currentVersion})</h3></div>
                            <div style={{padding: 24, display:'flex', flexDirection:'column', gap:12, maxHeight: 300, overflowY: 'auto'}}>
                                {renderFiles && renderFiles.length > 0 ? (
                                    renderFiles.map((docItem, idx) => (
                                        <div key={idx} style={styles.attachedFileBox}>
                                            <div style={{display:'flex', alignItems:'center', gap:12, overflow:'hidden'}}>
                                                <div style={styles.fileIconWrap}><FileText size={20} color="#2563eb"/></div>
                                                <span style={{fontWeight:600, color:'#1e293b', fontSize:'0.9rem', whiteSpace:'nowrap', textOverflow:'ellipsis', overflow:'hidden'}}>
                                                    {docItem.originalName || docItem.fileName}
                                                </span>
                                            </div>
                                            <a href={safeHref(docItem.fileUrl)} target="_blank" rel="noreferrer" style={styles.linkOut}>Buka</a>
                                        </div>
                                    ))
                                ) : rktData?.currentFileUrl ? ( 
                                    <div style={styles.attachedFileBox}>
                                        <div style={{display:'flex', alignItems:'center', gap:12, overflow:'hidden'}}>
                                            <div style={styles.fileIconWrap}><FileText size={20} color="#2563eb"/></div>
                                            <span style={{fontWeight:600, color:'#1e293b', fontSize:'0.9rem'}}>Dokumen Proposal</span>
                                        </div>
                                        <a href={safeHref(rktData.currentFileUrl)} target="_blank" rel="noreferrer" style={styles.linkOut}>Buka</a>
                                    </div>
                                ) : (
                                    <p style={{fontSize: '0.9rem', color: '#64748b', fontStyle: 'italic', margin: 0}}>Belum ada dokumen yang terlampir.</p>
                                )}

                                {/* PANEL FEEDBACK CORETAN REVIEWER (JIKA ADA) */}
                                {feedbackLinks.length > 0 && (
                                    <div style={{marginTop: 8, paddingTop: 16, borderTop: '1px dashed #e2e8f0'}}>
                                        <h4 style={{fontSize: '0.85rem', color: '#dc2626', marginBottom: 12, textTransform: 'uppercase', fontWeight: 700}}>File Coretan Reviewer</h4>
                                        {feedbackLinks.map((fb, idx) => (
                                            <div key={idx} style={{...styles.attachedFileBox, background: '#fef2f2', borderColor: '#fecaca', marginBottom: 8}}>
                                                <div style={{display:'flex', alignItems:'center', gap:12}}>
                                                    <div style={{...styles.fileIconWrap, background: '#fee2e2'}}><PenTool size={18} color="#dc2626"/></div>
                                                    <div style={{fontWeight:700, color:'#991b1b', fontSize:'0.85rem'}}>Feedback {fb.role.replace('bem_', '').replace('dpm_', '').toUpperCase()}</div>
                                                </div>
                                                <a href={safeHref(fb.url)} target="_blank" rel="noreferrer" style={{...styles.linkOut, color: '#dc2626', borderColor: '#fca5a5'}}>Lihat</a>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div style={styles.card}>
                            <button onClick={() => setShowHistory(!showHistory)} style={styles.accordionHeader}>
                                <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                                    <History size={18} color="#2563eb"/>
                                    <span style={{fontWeight: 700, color: '#1e293b'}}>Riwayat Aktivitas</span>
                                </div>
                                {showHistory ? <ChevronUp size={18} color="#94a3b8"/> : <ChevronDown size={18} color="#94a3b8"/>}
                            </button>
                            
                            {showHistory && (
                                <div style={{padding: '0 24px 24px 24px', maxHeight:'400px', overflowY:'auto'}}>
                                    <div style={styles.timelineContainer}>
                                        {[...rktData.versions].reverse().map((ver, idx) => (
                                            <div key={idx} style={styles.timelineItem}>
                                                <div style={styles.timelineLeft}>
                                                    <div style={styles.timelineDot}>V{ver.versionNumber}</div>
                                                    {idx !== rktData.versions.length - 1 && <div style={styles.timelineLine}></div>}
                                                </div>
                                                <div style={styles.timelineContent}>
                                                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:8}}>
                                                        <span style={{fontSize:'0.85rem', fontWeight:700, color:'#0f172a'}}>Upload by {ver.uploadedBy || 'Pengaju'}</span>
                                                        <span style={{fontSize:'0.75rem', color:'#64748b'}}>{formatDate(ver.uploadedAt)}</span>
                                                    </div>

                                                    <div style={{display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12, marginBottom: 12}}>
                                                        {ver.uploadedFiles && ver.uploadedFiles.length > 0 ? (
                                                            ver.uploadedFiles.map((docItem, dIdx) => (
                                                                <div key={dIdx} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed #e2e8f0', paddingBottom: 6}}>
                                                                    <div style={{fontSize: '0.85rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden'}}>
                                                                        <FileText size={14} color="#3b82f6" style={{flexShrink: 0}} />
                                                                        <span style={{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{docItem.originalName || docItem.fileName}</span>
                                                                    </div>
                                                                    <a href={safeHref(docItem.fileUrl)} target="_blank" rel="noreferrer" style={styles.smallLink}>Lihat</a>
                                                                </div>
                                                            ))
                                                        ) : ver.fileUrl || ver.currentFileUrl ? (
                                                            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px dashed #e2e8f0', paddingBottom: 6}}>
                                                                <div style={{fontSize: '0.85rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6}}>
                                                                    <FileText size={14} color="#3b82f6" />
                                                                    <span>Dokumen Proposal (Legacy)</span>
                                                                </div>
                                                                <a href={safeHref(ver.fileUrl || ver.currentFileUrl)} target="_blank" rel="noreferrer" style={styles.smallLink}>Lihat</a>
                                                            </div>
                                                        ) : (
                                                            <span style={{fontSize: '0.8rem', color: '#94a3b8', fontStyle: 'italic'}}>File tidak direkam.</span>
                                                        )}
                                                    </div>

                                                    <div style={styles.versionNote}>
                                                        <span style={{fontWeight: 700, color:'#334155'}}>Changelog:</span> {ver.changeLog}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STYLES & CSS INJECTION ---
const styles = {
    container: { fontFamily: 'Inter, sans-serif', padding: '32px', color: '#1e293b', maxWidth: 1280, margin: '0 auto', minHeight: '100vh' },
    loadingContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh' },
    errorState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center', color: '#64748b', gap:16, fontWeight:600 },
    
    // Header
    header: { marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 },
    badgeTop: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#e0e7ff', color: '#4338ca', padding: '6px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 700, marginBottom: 12 },
    title: { fontSize: '2.2rem', fontWeight: 800, margin: 0, letterSpacing: '-1px', color: '#0f172a' },
    subtitle: { color: '#475569', marginTop: 8, fontSize: '1.1rem', fontWeight: 400 },
    deadlineBox: { display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, padding: '8px 16px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600 },
    
    // Cards
    mainGrid: { display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32 },
    card: { background: 'white', borderRadius: 20, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)' },
    cardHeader: { padding: '24px', borderBottom: '1px solid #f1f5f9', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    cardTitle: { margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 },
    
    // Upload Form
    uploadCard: { background: 'white', borderRadius: 24, border: '1px solid #e2e8f0', maxWidth: 650, margin: '0 auto', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)', overflow: 'hidden' },
    uploadHeader: { padding: '40px 32px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign:'center' },
    iconCircleBig: { width: 80, height: 80, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' },
    formBody: { padding: 40 },
    inputGroup: { marginBottom: 24 },
    label: { display: 'block', fontSize: '0.9rem', fontWeight: 700, color: '#1e293b', marginBottom: 8 },
    inputIconWrapper: { display: 'flex', alignItems: 'stretch', border: `1px solid #cbd5e1`, borderRadius: 12, background: 'white', overflow:'hidden', transition:'0.2s' },
    inputNoBorder: { border: 'none', padding: '14px 16px', fontSize: '1.05rem', width: '100%', outline: 'none', fontWeight: 600, color: '#0f172a' },
    dropZone: { border: '2px dashed #cbd5e1', borderRadius: 16, padding: '40px 20px', textAlign: 'center', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: '0.2s' },
    customFileBtn: { marginTop: 16, padding: '10px 20px', background: 'white', border: '1px solid #cbd5e1', borderRadius: 8, fontWeight: 700, color: '#0f172a', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
    fileItemRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
    fileNameText: { fontSize: '0.9rem', color: '#334155', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' },
    btnRemoveFile: { background: '#fef2f2', border: 'none', color: '#ef4444', padding: 6, borderRadius: 6, cursor: 'pointer', display:'flex' },
    textArea: { width: '100%', padding: '16px', borderRadius: 12, border: '1px solid #cbd5e1', fontSize: '0.95rem', fontFamily: 'inherit', resize: 'vertical', outlineColor:'#2563eb' },
    formActions: { display: 'flex', gap: 16, marginTop: 32 },
    
    // Buttons
    btnPrimary: { flex: 1, background: '#2563eb', color: 'white', border: 'none', padding: '16px', borderRadius: 12, fontWeight: 700, fontSize:'1.05rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: '0.2s', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' },
    btnSecondary: { background: 'white', color: '#475569', border: '1px solid #cbd5e1', padding: '16px 24px', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    btnPulseDanger: { marginTop: 16, width: '100%', background: '#dc2626', color: 'white', border: 'none', padding: '14px', borderRadius: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)' },

    // Dashboard Info
    attachedFileBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '12px', borderRadius: 12, border: '1px solid #e2e8f0' },
    fileIconWrap: { width: 36, height: 36, background: '#eff6ff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    linkOut: { background: 'white', border: '1px solid #e2e8f0', padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    smallLink: { color: '#2563eb', fontSize: '0.75rem', textDecoration: 'none', fontWeight: 700, background: '#eff6ff', padding: '4px 10px', borderRadius: 6, border: '1px solid #bfdbfe' },
    alertBox: { marginTop: 32, padding: 24, background: '#fef2f2', borderRadius: 16, border: '1px solid #fecaca', display: 'flex', flexDirection: 'column' },

    // Chat Info
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background: '#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', outline: 'none', background: '#F8FAFC', fontFamily: 'inherit' },
    chatSendBtn: { background: '#2563EB', color: 'white', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(37,99,235,0.2)' },

    // Stepper Custom
    stepperContainer: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', maxWidth: 800, margin: '0 auto' },
    stepWrapper: { display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 2, flex: 1, minWidth: 100 }, // Menggunakan flex: 1 agar merata
    stepLabelBox: { textAlign: 'center', marginTop: 12 },
    stepLabel: { fontSize: '0.85rem', fontWeight: 800, color: '#1e293b' },
    stepSubLabel: { fontSize: '0.7rem', color: '#64748b', marginTop: 2, fontWeight: 600 },
    rejectTooltip: { position: 'absolute', top: -50, background: '#dc2626', color: 'white', padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', boxShadow: '0 4px 6px rgba(220,38,38,0.3)' },

    // Accordion History
    accordionHeader: { width: '100%', padding: '20px 24px', background: '#f8fafc', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid #e2e8f0' },
    versionBadge: { padding: '4px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700 },
    timelineContainer: { marginTop: 20 },
    timelineItem: { display: 'flex', gap: 16, position: 'relative', marginBottom: 24 },
    timelineLeft: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: 36 },
    timelineDot: { width: 36, height: 36, borderRadius: '50%', background: '#1e293b', color: 'white', fontSize: '0.8rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid white', zIndex: 2 },
    timelineLine: { width: 2, flex: 1, background: '#e2e8f0', minHeight: 30, margin: '4px 0' },
    timelineContent: { flex: 1, minWidth: 0, overflow: 'hidden', background: '#f8fafc', padding: '16px', borderRadius: 12, border: '1px solid #e2e8f0' },
    versionNote: { marginTop: 8, background: 'white', padding: '10px 14px', borderRadius: 8, fontSize: '0.9rem', color: '#475569', borderLeft: '3px solid #3b82f6', fontStyle: 'italic', wordWrap: 'break-word', overflowWrap: 'break-word' },
};

// CSS Injection
const globalCss = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    /* 1. RESET DASAR: Ubah 100vw jadi 100% agar tidak bocor ke kanan */
    *, *::before, *::after { box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: #f8fafc; overflow-x: hidden; width: 100%; margin: 0; padding: 0; }
    
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    
    .pulse-btn { animation: pulseBtn 2s infinite; }
    @keyframes pulseBtn { 0% { box-shadow: 0 0 0 0 rgba(220,38,38,0.7); } 70% { box-shadow: 0 0 0 15px rgba(220,38,38,0); } 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0); } }

    /* 2. KUNCI ANTI-TERPOTONG: Paksa Grid Item menyusut sesuai layar */
    .page-container { overflow-x: hidden; width: 100%; max-width: 100%; }
    .main-grid > div { min-width: 0; max-width: 100%; } 
    
    /* ----------------------------------------- */
    /* DESAIN PESAN PENOLAKAN & STEPPER          */
    /* ----------------------------------------- */
    
    .step-info { 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        margin-top: 12px;
        gap: 10px; /* KUNCI 1: Memaksa ada jarak aman antara nama dan kotak merah */
        width: 100%; /* KUNCI 2: Mencegah elemen tumpah ke luar batas kiri/kanan */
        padding: 0 4px;
    }

    .reject-note { 
        background: #fef2f2; 
        color: #dc2626; 
        padding: 8px; 
        border-radius: 8px; 
        font-size: 0.75rem; 
        border: 1px solid #fecaca; 
        line-height: 1.4; 
        text-align: center; 
        box-shadow: 0 2px 4px rgba(220,38,38,0.1);
        width: 100%; /* KUNCI 3: Kotak merah hanya selebar ruang yang tersedia */
        max-width: 140px; 
        word-wrap: break-word;
        box-sizing: border-box;
    }

    .step-circle { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: white; z-index: 2; transition: 0.3s; flex-shrink: 0; }
    .step-circle.waiting { border: 3px solid #cbd5e1; color: #94a3b8; }
    .step-circle.approved { border: 3px solid #10b981; background: #10b981; color: white; box-shadow: 0 4px 10px rgba(16,185,129,0.3); }
    .step-circle.rejected { border: 3px solid #ef4444; background: #ef4444; color: white; animation: shake 0.5s ease-in-out; box-shadow: 0 4px 10px rgba(239,68,68,0.3); }
    
    .step-line { flex: 1; height: 4px; background: #e2e8f0; position: relative; top: 22px; margin: 0 -10px; z-index: 1; border-radius: 4px; transition: 0.5s; }
    .step-line.line-active { background: #10b981; }

    @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    
    /* ========================================= */
    /* ATURAN KHUSUS UNTUK HP DAN TABLET         */
    /* ========================================= */
    
    @media (max-width: 1024px) {
        .main-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 24px !important; }
        .page-container { padding: 16px !important; }
    }

    @media (max-width: 768px) {
        /* General Constraints */
        html, body { overflow-x: hidden !important; width: 100% !important; }
        .page-container { padding: 12px !important; width: 100% !important; box-sizing: border-box; }
        
        /* Pangkas otomatis jarak (padding) card yang terlalu lebar di HP */
        div[style*="padding: 32px 24px"], div[style*="padding: 24px"] { 
            padding: 16px !important; 
        }

        /* Stepper Mobile */
        .stepper-container { flex-direction: column !important; align-items: stretch !important; gap: 24px !important; padding-left: 0 !important; width: 100%; box-sizing: border-box; }
        .step-wrapper { flex-direction: row !important; align-items: flex-start !important; width: 100% !important; gap: 12px !important; }
        .step-info { align-items: flex-start !important; margin-top: 0 !important; flex: 1; min-width: 0; width: 100%; }
        .step-label-box { text-align: left !important; margin-top: 0 !important; width: 100%; }
        .step-line { display: none !important; }
        
        /* Note Penolakan Mobile */
        .reject-note { max-width: 100% !important; width: 100% !important; text-align: left !important; box-sizing: border-box; white-space: normal; word-wrap: break-word; }

        /* Alert Box Merah Mobile */
        .alert-box { padding: 16px !important; width: 100% !important; box-sizing: border-box !important; }
        .alert-box > div:first-child { align-items: flex-start !important; gap: 12px !important; width: 100%; flex-wrap: nowrap; }
        .alert-box > div:first-child > div:nth-child(2) { flex: 1; min-width: 0; word-wrap: break-word; overflow-wrap: break-word; }

        /* Tombol Wrap Teks Mobile */
        .pulse-btn { height: auto !important; white-space: normal !important; line-height: 1.4 !important; font-size: 0.9rem !important; padding: 12px !important; }

        div[style*="max-height: 400px"], div[style*="maxHeight: 400px"] { 
            padding: 0 12px 24px 12px !important; 
        }
    }
`;

export default RktPengajuan;