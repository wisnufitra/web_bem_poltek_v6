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
  Clock,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Lock,
  History,
  ChevronDown,
  ChevronUp,
  X,
  PenTool,
  MessageSquare,
  Send,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { reportSnapshotError } from '../../../utils/snapshotError';
import InlineCss from '../../../components/common/InlineCss';
import { globalCss, styles } from './RktPengajuan.styles';
import { Toast } from '../../../components/common/Toast';
import { ApprovalStepper, ChatBubble } from './RktPengajuan.parts';
import { bolehMengajukan } from '../../../utils/jabatan';
import BannerHanyaLihat from '../../../components/common/BannerHanyaLihat';
import { periodeAktifDari } from '../../../utils/periode';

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
    const periodeAktif = periodeAktifDari(sysConfig);

    // Helpers
    const formatDate = (isoString) => {
        if (!isoString) return '-';
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }).format(new Date(isoString));
    };
    const formatRp = (num) => new Intl.NumberFormat('id-ID').format(num);
    const showToast = (msg, type = 'success') => setToast({ msg, type });
    const bolehKirim = profil?.role_global === 'master' || bolehMengajukan(activeRole);

    const handleBudgetChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        setProposedBudget(raw ? formatRp(raw) : '');
    };
    
    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        // PERBAIKAN (audit menyeluruh 2026-07-30): pakai helper bersama (src/utils/fileSizeLimit.js)
        // agar batas ukuran file sinkron dengan ProkerDivisi.jsx, bukan konstanta terpisah.
        const pdfOnly = selectedFiles.filter(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
        if (pdfOnly.length < selectedFiles.length) {
            showToast("Hanya berkas PDF yang diterima; berkas lain diabaikan.", "error");
        }
        const validFiles = pdfOnly.filter(isFileSizeOk);
        if (validFiles.length < pdfOnly.length) {
            showToast(`Beberapa file diabaikan karena ukurannya melebihi ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB.`, "error");
        }
        e.target.value = '';
        setFiles(prev => [...prev, ...validFiles]);
    };

    const removeFile = (indexToRemove) => {
        setFiles(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const [configWaitExpired, setConfigWaitExpired] = useState(false);
    useEffect(() => {
        if (sysConfig) return undefined;
        const t = setTimeout(() => setConfigWaitExpired(true), 4000);
        return () => clearTimeout(t);
    }, [sysConfig]);

    // 1. FETCH DATA
    useEffect(() => {
        setRktData(null);

        // Akun tanpa jabatan organisasi (mis. mahasiswa biasa): tidak ada RKT yang dimuat. Dulu 'loading' tetap true sehingga
        // halaman macet selamanya dan pesan "pilih organisasi/jabatan" di bawah tidak pernah tampil.
        if (!myOrgId) { setLoading(false); return; }
        setLoading(true);
        // sysConfig diisi listener di AdminLayout; bila dokumen konfigurasi tidak ada ia tetap null, jadi jangan menunggu selamanya.
        if (!sysConfig && !configWaitExpired) return;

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
        }, (error) => { reportSnapshotError(error, 'pages/admin/manajemen-rkt/RktPengajuan'); setLoading(false); });

        return () => unsubscribe();
    }, [myOrgId, sysConfig, periodeAktif, isResubmitting, configWaitExpired]);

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
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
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

            showToast(`Proposal Versi ${versionNumber} berhasil terkirim.`);
            setFiles([]); setChangeLog(""); setIsResubmitting(false);

        } catch (error) {
            console.error(error);
            showToast(error?.code === 'permission-denied' ? "Akun Anda tidak berwenang mengirim RKT untuk organisasi ini (ditolak aturan basis data). Hubungi admin pusat." : "Gagal mengunggah. Pastikan koneksi stabil, lalu coba lagi.", "error");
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
        } catch (e) { showToast(e?.code === 'permission-denied' ? "Akun Anda tidak berwenang mengirim pesan di RKT ini." : "Gagal mengirim pesan.", "error"); }
    };

    if (loading) return <div style={styles.loadingContainer}><InlineCss css={globalCss} /><Loader2 className="spin" size={40} color="#2563eb"/><p style={{color:'#64748b', fontWeight:600, marginTop:12}}>Menyiapkan Ruang Kerja...</p></div>;
    if (!activeRole) return <div style={styles.errorState}><AlertTriangle size={40} color="#ef4444"/><p style={{maxWidth: 420, lineHeight: 1.6, margin: 0}}>Halaman ini khusus pengurus organisasi. Anda belum memiliki jabatan di organisasi mana pun; jika Anda sudah menjadi pengurus, pilih organisasi/jabatan di menu samping atau hubungi admin pusat.</p><button onClick={() => navigate('/admin')} style={{...styles.btnSecondary, padding: '12px 20px'}}>Kembali ke Ringkasan</button></div>;

    const currentVersionNum = rktData?.currentVersion || 0;
    const approvalsSafe = rktData?.approvals || {};
    const versionsSafe = rktData?.versions || [];
    const isRejected = !!rktData && Object.values(approvalsSafe).some(a => a?.status === 'REJECTED');
    const deadlinePassed = isDeadlinePassed();

    // Fallback render files
    const renderFiles = rktData?.currentFiles || (rktData?.versions ? rktData.versions[rktData.versions.length - 1]?.uploadedFiles : []);
    
    const feedbackLinks = rktData ? Object.entries(approvalsSafe)
        .filter(([, data]) => data?.status === 'REJECTED' && data.feedbackUrl)
        .map(([key, data]) => ({ role: key, url: data.feedbackUrl })) : [];

    return (
        <div style={styles.container} className="page-container rkt-page">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            {!bolehKirim && <BannerHanyaLihat />}
            <InlineCss css={globalCss} />
            
            {/* --- HEADER PREMIUM --- */}
            <div style={styles.header}>
                <div>
                    <div style={styles.badgeTop}><FileText size={14}/> Dokumen Resmi Organisasi</div>
                    <h1 style={styles.title} className="rkt-title">Pengajuan Program Kerja Tahunan</h1>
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
                        <div style={styles.uploadHeader} className="rkt-upload-header">
                            <div style={styles.iconCircleBig}>
                                {isResubmitting ? <ArrowRight size={36} color="#f59e0b"/> : <UploadCloud size={36} color="#3b82f6"/>}
                            </div>
                            <h2 style={{margin: '16px 0 8px 0', fontSize: '1.5rem', color:'#0f172a'}}>
                                {isResubmitting ? `Upload Perbaikan (Versi ${currentVersionNum + 1})` : 'Unggah Dokumen Proposal'}
                            </h2>
                            <p style={{margin: 0, color: '#64748b', fontSize: '1rem', maxWidth: 400}}>
                                {isResubmitting ? 'Pastikan poin-poin penolakan dari reviewer telah Anda perbaiki di dokumen baru.' : 'Format PDF. Anda dapat mengunggah beberapa berkas (bagian) sekaligus.'}
                            </p>
                        </div>

                        <div style={styles.formBody} className="rkt-form-body">
                            <div style={styles.inputGroup}>
                                <label style={styles.label} htmlFor="rkt-budget">Plafon Anggaran Diajukan (Rp)</label>
                                <div style={styles.inputIconWrapper}>
                                    <div style={{background:'#f1f5f9', padding:'12px', borderRight:'1px solid #e2e8f0', color:'#475569', fontWeight:700}}>Rp</div>
                                    <input maxLength={300} 
                                        id="rkt-budget" inputMode="numeric" type="text" value={proposedBudget} onChange={handleBudgetChange}
                                        placeholder="Contoh: 15.000.000" style={styles.inputNoBorder}
                                    />
                                </div>
                            </div>

                            <div style={styles.inputGroup}>
                                <label style={styles.label}>Dokumen Lampiran (PDF)</label>
                                <div style={styles.dropZone} className="rkt-dropzone">
                                    <UploadCloud size={32} color="#94a3b8" style={{marginBottom: 12}}/>
                                    <span style={{fontWeight: 600, color:'#334155'}}>Pilih berkas PDF dari perangkat Anda</span>
                                    <span style={{fontSize:'0.8rem', color:'#94a3b8', marginTop:4}}>Maksimal 10MB per file</span>
                                    
                                    <label htmlFor="file-upload" style={styles.customFileBtn}>Jelajahi File</label>
                                    <input id="file-upload" type="file" multiple accept="application/pdf" onChange={handleFileChange} style={{ display: 'none' }}/>
                                </div>

                                {files.length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
                                        {files.map((f, idx) => (
                                            <div key={idx} style={styles.fileItemRow}>
                                                <div style={{display:'flex', alignItems:'center', gap:10, overflow:'hidden'}}>
                                                    <FileText size={18} color="#3b82f6" style={{flexShrink: 0}} />
                                                    <span style={styles.fileNameText}>{f.name}</span>
                                                </div>
                                                <button onClick={() => removeFile(idx)} style={styles.btnRemoveFile} title="Hapus file" aria-label={`Hapus file ${f.name}`}><X size={16} /></button>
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

                            <div style={styles.formActions} className="rkt-form-actions">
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
                                <ApprovalStepper approvals={approvalsSafe} />
                                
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
                                <input maxLength={300} aria-label="Tulis pesan ke reviewer" style={styles.chatInput} value={chatMsg} onChange={e=>setChatMsg(e.target.value)} placeholder="Tulis pesan atau pertanyaan Anda..." onKeyDown={e=>e.key==='Enter' && sendComment()}/>
                                <button aria-label="Kirim" onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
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
                            <button onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory} style={styles.accordionHeader}>
                                <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                                    <History size={18} color="#2563eb"/>
                                    <span style={{fontWeight: 700, color: '#1e293b'}}>Riwayat Aktivitas</span>
                                </div>
                                {showHistory ? <ChevronUp size={18} color="#94a3b8"/> : <ChevronDown size={18} color="#94a3b8"/>}
                            </button>
                            
                            {showHistory && (
                                <div style={{padding: '0 24px 24px 24px', maxHeight:'400px', overflowY:'auto'}}>
                                    <div style={styles.timelineContainer}>
                                        {[...versionsSafe].reverse().map((ver, idx) => (
                                            <div key={idx} style={styles.timelineItem}>
                                                <div style={styles.timelineLeft}>
                                                    <div style={styles.timelineDot}>V{ver.versionNumber}</div>
                                                    {idx !== versionsSafe.length - 1 && <div style={styles.timelineLine}></div>}
                                                </div>
                                                <div style={styles.timelineContent}>
                                                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:8}}>
                                                        <span style={{fontSize:'0.85rem', fontWeight:700, color:'#0f172a'}}>Diunggah oleh {ver.uploadedBy || 'Pengaju'}</span>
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

// CSS Injection

export default RktPengajuan;