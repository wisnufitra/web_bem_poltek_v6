import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { useAdmin } from '../../../layouts/AdminLayout';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import { 
    Send, Mail, FileText, Clock, CheckCircle2, 
    XCircle, Paperclip, Loader2, AlertCircle, X, ChevronDown, ChevronUp, ShieldAlert,
    Search // Tambahan ikon Search
} from 'lucide-react';

// --- KOMPONEN TOAST ---
const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    return (
        <div className={`toast-modern ${type}`}>
            {type === 'error' ? <AlertCircle size={20}/> : <CheckCircle2 size={20}/>}
            <span>{message}</span>
        </div>
    );
};

const PengajuanSurat = () => {
    const { profil, activeRole, sysConfig } = useAdmin();
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    // State Form
    const [form, setForm] = useState({ targetRoles: [], subject: '', description: '' });
    const [fileSurats, setFileSurats] = useState([]); 
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState(null);

    // [FITUR BARU] State Drag & Drop
    const [isDragging, setIsDragging] = useState(false);
    
    // [FITUR BARU] State Pencarian Riwayat
    const [searchHistory, setSearchHistory] = useState("");

    const fileInputRef = useRef(null);

    // State History
    const [riwayatSurat, setRiwayatSurat] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [expandedId, setExpandedId] = useState(null); 

    const toggleExpand = (id) => {
        setExpandedId(prev => prev === id ? null : id);
    };

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    const toggleTargetRole = (id) => {
        setForm(prev => {
            const isSelected = prev.targetRoles.includes(id);
            if (isSelected) return { ...prev, targetRoles: prev.targetRoles.filter(t => t !== id) };
            return { ...prev, targetRoles: [...prev.targetRoles, id] };
        });
    };

    // Pilihan Tujuan Surat
    const TARGET_OPTIONS = [
        { id: 'bem_dagri', label: 'Kementerian Dalam Negeri (BEM)' },
        { id: 'bem_sekjen', label: 'Sekretaris Jenderal (BEM)' },
        { id: 'bem_keu', label: 'Kementerian Keuangan (BEM)' },
        { id: 'dpm_banggar', label: 'Badan Anggaran (DPM)' }
    ];

    // Mengambil Riwayat Surat milik User/Ormawa ini
    useEffect(() => {
        if (!profil) return;
        
        const senderIdentifier = activeRole ? activeRole.entity_id : profil.uid;
        const q = query(
            collection(db, 'external_letters'),
            where('senderId', '==', senderIdentifier),
            where('periode', '==', periodeAktif)
        );

        const unsub = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
            setRiwayatSurat(list);
            setLoadingHistory(false);
        });

        return () => unsub();
    }, [profil, activeRole, periodeAktif]);

    // [DIREFAKTORISASI] Fungsi pemrosesan file untuk mendukung Input Klik & Drag Drop
    const processFiles = (files) => {
        if (files.length === 0) return;
        
        // Daftar tipe file yang diizinkan (PDF, Word, Excel, PPT)
        const allowedTypes = [
            'application/pdf',
            'application/msword', // .doc
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
            'application/vnd.ms-excel', // .xls
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-powerpoint', // .ppt
            'application/vnd.openxmlformats-officedocument.presentationml.presentation' // .pptx
        ];

        const validFiles = [];
        for (let file of files) {
            if (!allowedTypes.includes(file.type)) {
                showToast(`File ${file.name} tidak didukung! Gunakan PDF, Word, Excel, atau PPT.`, "error");
                continue;
            }
            if (file.size > 5 * 1024 * 1024) {
                showToast(`Ukuran ${file.name} melebihi 5MB!`, "error");
                continue;
            }
            validFiles.push(file);
        }
        
        if (validFiles.length > 0) {
            setFileSurats(prev => [...prev, ...validFiles]);
        }
        if (fileInputRef.current) fileInputRef.current.value = ""; 
    };

    const handleFileChange = (e) => {
        if (e.target.files) processFiles(Array.from(e.target.files));
    };

    // [FITUR BARU] Event Handler Drag & Drop
    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) {
            processFiles(Array.from(e.dataTransfer.files));
        }
    };

    const removeFile = (indexToRemove) => {
        setFileSurats(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    // [FITUR BARU] Batal surat -- hanya boleh selama BELUM ada verifikator yang merespon
    // sama sekali (kalau sudah ada yang mulai memproses, pengaju tidak bisa membatalkan
    // sepihak lagi, harus hubungi verifikator terkait). Pola "ubah status", bukan hapus
    // dokumen -- konsisten dengan alur batal di Peminjaman SC (status:'dibatalkan').
    const handleBatalkan = async (surat) => {
        if (!window.confirm(`Batalkan surat "${surat.subject}"? Aksi ini tidak bisa diurungkan.`)) return;
        try {
            await updateDoc(doc(db, 'external_letters', surat.id), { status: 'DIBATALKAN' });
            showToast('Surat berhasil dibatalkan.');
        } catch (error) {
            console.error('Gagal membatalkan surat:', error);
            showToast('Gagal membatalkan surat.', 'error');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (form.targetRoles.length === 0 || !form.subject || fileSurats.length === 0) {
            return showToast("Mohon pilih minimal 1 tujuan, isi perihal, dan unggah lampiran!", "error");
        }

        setIsSubmitting(true);
        try {
            const isOrmawa = Boolean(activeRole);
            const senderId = isOrmawa ? activeRole.entity_id : profil.uid;
            const senderName = profil.namaTampilan;
            const senderOrgName = isOrmawa ? activeRole.entity_name : (profil.prodi || 'Pengurus KM');

            const folderPath = [periodeAktif.replace('/','-'), "Surat_Keluar", senderId];
            
            // --- UPLOAD MULTI FILE ---
            const uploadedAttachments = await Promise.all(
                fileSurats.map(async (file) => {
                    const url = await uploadToGoogleDrive(file, folderPath);
                    return { fileName: file.name, fileUrl: url };
                })
            );

            // Simpan Array targetRoles & attachments ke Firestore
            await addDoc(collection(db, 'external_letters'), {
                senderId: senderId,
                senderName: senderName,
                senderOrgName: senderOrgName,
                targetRoles: form.targetRoles,
                subject: form.subject,
                description: form.description,
                attachments: uploadedAttachments, 
                status: 'WAITING',
                submittedAt: new Date().toISOString(),
                periode: periodeAktif
            });

            // Trigger Notifikasi WA ke setiap kementerian yang dituju
            form.targetRoles.forEach(roleId => {
                const targetLabel = TARGET_OPTIONS.find(t => t.id === roleId)?.label;
                const payloadData = {
                    nama_org: senderOrgName,
                    hal_surat: form.subject,
                    tujuan: targetLabel,
                    link_portal: window.location.origin,
                    wa_pj_kegiatan: null 
                };
                sendWaNotification('SURAT_BARU_MASUK', roleId, payloadData);
            });

            showToast("Surat berhasil dikirim ke semua tujuan!");
            
            setForm({ targetRoles: [], subject: '', description: '' });
            setFileSurats([]);

        } catch (error) {
            console.error(error);
            showToast("Gagal mengirim surat.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusTheme = (status) => {
        if (status === 'APPROVED') return { color: '#166534', bg: '#DCFCE7', text: 'Disetujui', icon: <CheckCircle2 size={14}/> };
        if (status === 'REJECTED') return { color: '#991B1B', bg: '#FEE2E2', text: 'Ditolak', icon: <XCircle size={14}/> };
        return { color: '#854D0E', bg: '#FEF9C3', text: 'Menunggu', icon: <Clock size={14}/> };
    };

    // [FITUR BARU] Validasi Smart Button
    const isFormComplete = form.targetRoles.length > 0 && form.subject.trim() !== '' && fileSurats.length > 0;

    // [FITUR BARU] Filter Pencarian Riwayat
    const filteredRiwayat = riwayatSurat.filter(surat => 
        surat.subject.toLowerCase().includes(searchHistory.toLowerCase()) ||
        (surat.description && surat.description.toLowerCase().includes(searchHistory.toLowerCase()))
    );

    // --- GUARD CLAUSE: PEMBATASAN AKSES HANYA UNTUK PENGURUS ---
    const isPengurus = Boolean(activeRole) || profil?.role_global === 'master';

    if (!isPengurus) {
        return (
            <div className="surat-container">
                <style dangerouslySetInnerHTML={{__html: CSS_STYLES}} />
                <div className="empty-state" style={{ marginTop: '10vh', background: 'white', padding: '40px', borderRadius: '20px', border: '1px solid #e2e8f0', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' }}>
                    <ShieldAlert size={64} color="#EF4444" style={{ marginBottom: 16 }}/>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>Akses Terbatas</h2>
                    <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '400px', textAlign: 'center', margin: 0, lineHeight: 1.6 }}>
                        Mohon maaf, fitur pengajuan persuratan birokrasi ini hanya dapat digunakan oleh <strong>Pengurus Organisasi Mahasiswa (BEM / DPM / HIMA / UKM)</strong>.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="surat-container">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <style dangerouslySetInnerHTML={{__html: CSS_STYLES}} />

            <div className="page-header">
                <div>
                    <h1 className="title">Kirim Surat / Dokumen</h1>
                    <p className="subtitle">Ajukan permohonan atau dokumen khusus ke pihak birokrasi kampus.</p>
                </div>
            </div>

            <div className="grid-layout">
                {/* --- BAGIAN KIRI: FORM PENGAJUAN --- */}
                <div className="form-card" style={{ flex: '1.5' }}>
                    <div className="card-header">
                        <Mail size={20} color="#2563EB"/>
                        <h3>Tulis Surat Baru</h3>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="card-body">
                        <div className="input-group">
                            <label>Kepada (Bisa pilih lebih dari 1) <span className="req">*</span></label>
                            <div className="checkbox-grid">
                                {TARGET_OPTIONS.map(opt => {
                                    const isChecked = form.targetRoles.includes(opt.id);
                                    return (
                                        <label key={opt.id} className={`target-card ${isChecked ? 'checked' : ''}`}>
                                            <input 
                                                type="checkbox" 
                                                hidden 
                                                checked={isChecked} 
                                                onChange={() => toggleTargetRole(opt.id)} 
                                            />
                                            <div className="check-circle">
                                                {isChecked && <CheckCircle2 size={14} color="white" />}
                                            </div>
                                            <span className="target-label">{opt.label}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Perihal Surat <span className="req">*</span></label>
                            <div className="input-wrapper">
                                <FileText size={18} className="icon"/>
                                <input 
                                    type="text" 
                                    placeholder="Contoh: Permohonan Peminjaman Ruangan" 
                                    value={form.subject}
                                    onChange={(e) => setForm({...form, subject: e.target.value})}
                                    required
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Pesan Pengantar / Deskripsi Singkat</label>
                            <textarea 
                                rows="4"
                                placeholder="Jelaskan secara singkat maksud dari surat ini..."
                                value={form.description}
                                onChange={(e) => setForm({...form, description: e.target.value})}
                            ></textarea>
                        </div>

                        <div className="input-group">
                            {/* Teks Label Diperbarui */}
                            <label>Lampiran Surat (PDF, Word, Excel, PPT - Maks 5MB) <span className="req">*</span></label>
                            
                            {/* Area Klik & Drag Drop */}
                            <div 
                                className={`upload-box ${isDragging ? 'dragging' : ''}`} 
                                onClick={() => fileInputRef.current.click()} 
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <Paperclip size={24} color={isDragging ? "#2563EB" : "#94A3B8"} />
                                <div className="upload-text">
                                    {/* Teks Instruksi Diperbarui */}
                                    <span>
                                        {isDragging ? "Lepaskan file di sini..." : <>Klik atau <strong>Tarik file (PDF/Doc/Xls/Ppt)</strong> ke sini</>}
                                    </span>
                                </div>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    /* Atribut accept diperbarui untuk mengizinkan Office Files */
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" 
                                    multiple 
                                    onChange={handleFileChange} 
                                    style={{ display: 'none' }} 
                                />
                            </div>

                            {/* Daftar File yang Dipilih */}
                            {fileSurats.length > 0 && (
                                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {fileSurats.map((file, index) => (
                                        <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#EFF6FF', padding: '10px 14px', borderRadius: 8, border: '1px solid #BFDBFE' }}>
                                            <div style={{ fontSize: '0.85rem', color: '#1E3A8A', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
                                                <FileText size={16} style={{flexShrink: 0}} /> 
                                                <span style={{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                                                    {file.name}
                                                </span>
                                                <span style={{color: '#64748B', fontSize: '0.75rem', flexShrink: 0}}>
                                                    ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                                </span>
                                            </div>
                                            <button 
                                                type="button" 
                                                onClick={(e) => { e.stopPropagation(); removeFile(index); }} 
                                                style={{ background: 'white', border: '1px solid #FECACA', color: '#EF4444', cursor: 'pointer', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                                title="Hapus"
                                            >
                                                <X size={14}/>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="form-footer">
                            {/* [FITUR BARU] Smart Button: Terkunci jika form belum lengkap */}
                            <button type="submit" className="btn-submit" disabled={isSubmitting || !isFormComplete}>
                                {isSubmitting ? <><Loader2 className="spin" size={18}/> Mengirim...</> : <><Send size={18}/> Kirim Surat</>}
                            </button>
                        </div>
                    </form>
                </div>

                {/* --- BAGIAN KANAN: RIWAYAT SURAT --- */}
                <div className="history-card" style={{ flex: '1' }}>
                    <div className="card-header bg-gray">
                        <Clock size={20} color="#475569"/>
                        <h3>Riwayat Surat Terkirim</h3>
                    </div>

                    {/* [FITUR BARU] Pencarian Riwayat */}
                    {!loadingHistory && riwayatSurat.length > 0 && (
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
                            <div className="input-wrapper" style={{background: '#fff', borderRadius: '12px'}}>
                                <Search size={16} className="icon"/>
                                <input 
                                    type="text" 
                                    placeholder="Cari perihal surat..." 
                                    value={searchHistory}
                                    onChange={(e) => setSearchHistory(e.target.value)}
                                    style={{ padding: '10px 16px 10px 42px', border: '1px solid #e2e8f0', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)' }}
                                />
                            </div>
                        </div>
                    )}
                    
                    <div className="history-list-gmail">
                        {/* [FITUR BARU] Skeleton Loading */}
                        {loadingHistory ? (
                            <div style={{display: 'flex', flexDirection: 'column'}}>
                                <div className="skeleton-box"></div>
                                <div className="skeleton-box" style={{opacity: 0.7}}></div>
                                <div className="skeleton-box" style={{opacity: 0.4}}></div>
                            </div>
                        ) : riwayatSurat.length === 0 ? (
                            <div className="empty-state">Belum ada surat yang pernah Anda kirimkan.</div>
                        ) : filteredRiwayat.length === 0 ? (
                            <div className="empty-state">Surat tidak ditemukan.</div>
                        ) : (
                            filteredRiwayat.map(surat => {
                                const isExpanded = expandedId === surat.id;
                                
                                const hasRejected = (surat.targetRoles || []).some(r => surat.responses?.[r]?.status === 'REJECTED');
                                const isAllApproved = (surat.targetRoles || []).every(r => surat.responses?.[r]?.status === 'APPROVED');
                                const isDibatalkan = surat.status === 'DIBATALKAN';
                                const hasAnyResponse = surat.responses && Object.keys(surat.responses).length > 0;
                                let statusColor = '#CBD5E1';
                                if (isDibatalkan) statusColor = '#94A3B8';
                                else if (hasRejected) statusColor = '#EF4444';
                                else if (isAllApproved) statusColor = '#10B981';
                                else if (hasAnyResponse) statusColor = '#F59E0B';

                                const shortTargets = (surat.targetRoles || [])
                                    .map(id => id.replace('bem_', '').replace('dpm_', '').toUpperCase())
                                    .join(', ');

                                return (
                                    <div key={surat.id} className={`gmail-row-container ${isExpanded ? 'expanded' : ''}`}>
                                        
                                        <div className="gmail-row" onClick={() => toggleExpand(surat.id)}>
                                            <div className="gmail-indicator" style={{ backgroundColor: statusColor }}></div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div className="gmail-sender">To: {shortTargets}</div>
                                                <div className="gmail-subject">
                                                    <span className="subject-text">{surat.subject}</span>
                                                </div>
                                            </div>
                                            <div className="gmail-meta">
                                                {surat.attachments && <Paperclip size={14} color="#94A3B8" />}
                                                <div className="gmail-date-col">
                                                    <span>{new Date(surat.submittedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                                                    <span style={{fontSize: '0.65rem', fontWeight: 'normal'}}>{new Date(surat.submittedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                                {isExpanded ? <ChevronUp size={16} color="#94A3B8"/> : <ChevronDown size={16} color="#94A3B8"/>}
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="gmail-details">
                                                {isDibatalkan && (
                                                    <div style={{ marginBottom: 16, background: '#F1F5F9', color: '#475569', padding: '10px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <XCircle size={16} /> Surat ini sudah dibatalkan.
                                                    </div>
                                                )}
                                                <div style={{ marginBottom: 16, background: '#F8FAFC', padding: 12, borderRadius: 8, border: '1px solid #E2E8F0' }}>
                                                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', marginBottom: 4 }}>PESAN PENGANTAR:</div>
                                                    <div style={{ fontSize: '0.85rem', color: '#334155', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                                                        {surat.description || <em style={{color: '#94A3B8'}}>Tidak ada pesan pengantar.</em>}
                                                    </div>
                                                </div>
                                                {!isDibatalkan && !hasAnyResponse && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); handleBatalkan(surat); }}
                                                        className="btn-view-doc-small"
                                                        style={{ marginBottom: 16, color: '#EF4444', borderColor: '#FECACA', background: '#FEF2F2' }}
                                                    >
                                                        <XCircle size={12} /> Batalkan Surat Ini
                                                    </button>
                                                )}

                                                <h4 className="detail-title">Status Pemeriksaan:</h4>
                                                <div className="detail-status-grid">
                                                    {(surat.targetRoles || []).map(roleId => {
                                                        const targetLabel = TARGET_OPTIONS.find(t => t.id === roleId)?.label || roleId;
                                                        const res = surat.responses?.[roleId];
                                                        const theme = getStatusTheme(res?.status || 'WAITING');

                                                        return (
                                                            <div key={roleId} className="detail-status-card">
                                                                <div className="status-card-header">
                                                                    <div>
                                                                        <div className="status-target">{targetLabel}</div>
                                                                        {res?.reviewedAt && (
                                                                            <div style={{fontSize: '0.65rem', color: '#94A3B8', marginTop: 2}}>
                                                                                Direspon: {new Date(res.reviewedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} {new Date(res.reviewedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <div className="status-badge" style={{background:theme.bg, color:theme.color}}>
                                                                        {theme.icon} {theme.text}
                                                                    </div>
                                                                </div>
                                                                
                                                                {res?.note && (
                                                                    <div className="status-note">
                                                                        <strong>Catatan:</strong> "{res.note}"
                                                                    </div>
                                                                )}

                                                                {(res?.attachments?.length > 0 || res?.attachmentUrl) && (
                                                                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed #E2E8F0', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                                                        <span style={{fontSize: '0.7rem', fontWeight: 700, color: '#64748B'}}>FILE BALASAN:</span>
                                                                        {res.attachments?.map((doc, idx) => (
                                                                            <a key={`reply-${idx}`} href={safeHref(doc.fileUrl)} target="_blank" rel="noreferrer" className="btn-view-doc-small">
                                                                                <Paperclip size={12}/> {doc.fileName}
                                                                            </a>
                                                                        ))}
                                                                        {!res.attachments && res.attachmentUrl && (
                                                                            <a href={safeHref(res.attachmentUrl)} target="_blank" rel="noreferrer" className="btn-view-doc-small">
                                                                                <Paperclip size={12}/> Dokumen Balasan
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                                
                                                <div className="attachments-area">
                                                    <div className="attachment-label">Dokumen Yang Anda Kirim:</div>
                                                    <div className="attachment-list">
                                                        {surat.attachments?.map((doc, idx) => (
                                                            <a key={idx} href={safeHref(doc.fileUrl)} target="_blank" rel="noreferrer" className="btn-view-doc">
                                                                <FileText size={14}/> {doc.fileName}
                                                            </a>
                                                        ))}
                                                        {!surat.attachments && surat.fileUrl && (
                                                            <a href={safeHref(surat.fileUrl)} target="_blank" rel="noreferrer" className="btn-view-doc">
                                                                <FileText size={14}/> Dokumen Utama
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>

                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- CSS STYLES ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .surat-container { font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a; padding: 32px; max-width: 1280px; margin: 0 auto; box-sizing: border-box; }
    
    .page-header { margin-bottom: 32px; }
    .title { font-size: 1.8rem; font-weight: 800; margin: 0 0 4px 0; color: #0f172a; letter-spacing: -0.5px; }
    .subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }

    .grid-layout { display: flex; gap: 24px; align-items: stretch; flex-wrap: wrap; }
    @media (max-width: 900px) { .grid-layout { flex-direction: column; } }

    /* CARD STYLES */
    .form-card, .history-card { background: white; border-radius: 20px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); min-width: 320px; }
    
    .card-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 12px; background: #eff6ff; }
    .card-header.bg-gray { background: #f8fafc; }
    .card-header h3 { margin: 0; font-size: 1.1rem; font-weight: 700; color: #1e293b; }

    .card-body { padding: 24px; }
    
    /* FORM INPUTS */
    .input-group { margin-bottom: 20px; }
    .input-group label { display: block; margin-bottom: 8px; font-size: 0.85rem; font-weight: 700; color: #334155; }
    .req { color: #ef4444; }

    .input-wrapper { position: relative; display: flex; align-items: center; }
    .input-wrapper .icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; }
    
    .input-wrapper input { width: 100%; padding: 12px 16px 12px 46px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; background: #fff; transition: all 0.2s; outline: none; box-sizing: border-box;}
    .input-wrapper input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); }
    
    textarea { width: 100%; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; resize: vertical; transition: all 0.2s; outline: none; box-sizing: border-box; min-height: 100px;}
    textarea:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); }

    /* UPLOAD BOX WITH DRAG & DROP */
    .upload-box { border: 2px dashed #cbd5e1; border-radius: 12px; padding: 24px; text-align: center; background: #f8fafc; transition: all 0.2s ease; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; }
    .upload-box:hover { border-color: #3b82f6; background: #eff6ff; }
    .upload-box.dragging { border-color: #2563eb; background: #eff6ff; transform: scale(1.02); }
    .upload-text { font-size: 0.9rem; color: #64748b; pointer-events: none; }
    .upload-text strong { color: #1e3a8a; }

    .form-footer { margin-top: 24px; padding-top: 24px; border-top: 1px dashed #e2e8f0; display: flex; justify-content: flex-end; }
    .btn-submit { display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; background: #2563eb; color: white; border: none; border-radius: 12px; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: all 0.2s; font-family: inherit; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2); }
    .btn-submit:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); }
    .btn-submit:disabled { background: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; }

    /* --- GMAIL STYLE HISTORY --- */
    .history-list-gmail { display: flex; flex-direction: column; overflow-y: auto; max-height: 600px; background: #fff; }
    
    /* SKELETON LOADING */
    .skeleton-box { height: 60px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: skeletonLoading 1.5s infinite; border-radius: 12px; margin: 12px 20px; }
    @keyframes skeletonLoading { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .gmail-row-container { border-bottom: 1px solid #f1f5f9; transition: all 0.2s; }
    .gmail-row-container:last-child { border-bottom: none; }
    .gmail-row-container.expanded { background: #f8fafc; border-left: 3px solid #2563eb; }
    
    /* Hover Row Effect */
    .gmail-row { display: flex; align-items: center; padding: 14px 20px; cursor: pointer; gap: 14px; transition: background 0.2s; }
    .gmail-row:hover { background: #f1f5f9; }
    
    .gmail-indicator { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; box-shadow: inset 0 1px 2px rgba(0,0,0,0.1); }
    
    .gmail-sender { font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gmail-subject { font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .subject-text { font-weight: 700; color: #0f172a; }
    
    .gmail-meta { display: flex; align-items: center; gap: 12px; flex-shrink: 0; justify-content: flex-end; color: #64748b; }
    .gmail-date-col { display: flex; flex-direction: column; align-items: flex-end; font-size: 0.75rem; font-weight: 700; }
    
    /* Expanded Details Area */
    .gmail-details { padding: 0 20px 24px 46px; animation: slideDown 0.2s ease-out; }
    
    .detail-title { margin: 0 0 12px 0; font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;}
    .detail-status-grid { display: flex; flex-direction: column; gap: 10px; }
    
    .detail-status-card { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
    .status-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .status-target { font-size: 0.85rem; font-weight: 700; color: #1e293b; }
    .status-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 700; flex-shrink: 0; }
    
    .status-note { font-size: 0.8rem; color: #475569; font-style: italic; margin-top: 10px; padding: 8px 12px; border-left: 3px solid #cbd5e1; background: #f8fafc; border-radius: 0 8px 8px 0; }
    
    .attachments-area { margin-top: 20px; padding-top: 16px; border-top: 1px dashed #cbd5e1; }
    .attachment-label { font-size: 0.8rem; font-weight: 700; color: #64748b; margin-bottom: 10px; }
    .attachment-list { display: flex; flex-wrap: wrap; gap: 10px; }
    
    .btn-view-doc { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; background: white; border: 1px solid #cbd5e1; color: #1e3a8a; font-size: 0.85rem; font-weight: 600; border-radius: 8px; text-decoration: none; transition: 0.2s; }
    .btn-view-doc:hover { background: #eff6ff; border-color: #93c5fd; }
    .btn-view-doc-small { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: #EFF6FF; border: 1px solid #BFDBFE; color: #1E3A8A; font-size: 0.75rem; font-weight: 600; border-radius: 6px; text-decoration: none; transition: 0.2s; width: fit-content; }
    .btn-view-doc-small:hover { background: #DBEAFE; }
    
    .empty-state { text-align: center; color: #94a3b8; padding: 60px 20px; font-size: 0.95rem; display: flex; flex-direction: column; align-items: center; gap: 16px;}

    .checkbox-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    
    .target-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; align-items: center; gap: 12px; cursor: pointer; transition: all 0.2s; background: white; }
    .target-card:hover { border-color: #94a3b8; background: #f8fafc; }
    .target-card.checked { border-color: #2563eb; background: #eff6ff; }
    
    .check-circle { width: 22px; height: 22px; border-radius: 50%; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; background: white; transition: 0.2s; flex-shrink: 0;}
    .target-card.checked .check-circle { background: #2563eb; border-color: #2563eb; }
    .target-label { font-size: 0.85rem; font-weight: 600; color: #475569; line-height: 1.3; }
    .target-card.checked .target-label { color: #1e3a8a; }

    /* UTILS */
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    .toast-modern { position: fixed; bottom: 30px; right: 30px; padding: 14px 20px; border-radius: 12px; display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; z-index: 10000; box-shadow: 0 10px 30px -5px rgba(0,0,0,0.15); animation: slideInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .toast-modern.success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .toast-modern.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    @keyframes slideInUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    
    @media (max-width: 640px) {
        .surat-container { padding: 20px 14px; }
        .form-card, .history-card { border-radius: 16px; }
        .card-header, .card-body { padding: 16px; }
        .gmail-row { padding: 12px 16px; flex-wrap: wrap; }
        .gmail-details { padding: 0 16px 20px 16px; }
    }
`;

export default PengajuanSurat;