// src/pages/admin/activity/ProkerDivisi.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react'; // useRef tetap dipakai di child component
import { db } from '../../../firebase/firebaseConfig';
import { toLocalDateString } from '../../../utils/wibTime';
import { safeHref } from '../../../utils/safeUrl';
import {
    collection, query, where, doc, setDoc, onSnapshot, updateDoc, arrayUnion, getDocs, getDoc
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { isFileSizeOk, MAX_UPLOAD_SIZE_BYTES } from '../../../utils/fileSizeLimit';
import { logActivity } from '../../../utils/logActivity';
import { useAdmin } from '../../../layouts/AdminLayout';
import {
  Calendar,
  DollarSign,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Search,
  Send,
  XCircle,
  Trash2,
  UploadCloud,
  AlertTriangle,
  MapPin,
  ChevronRight,
  Archive,
  Plus,
  Lock,
  FileCheck,
  Download,
  History,
  Clock,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Unlock,
  FileClock,
  ShieldCheck,
  Eye,
  UserCircle,
  Info,
} from 'lucide-react';

// --- UTILS ---
const cleanPayload = (obj) => {
    return Object.entries(obj).reduce((acc, [key, value]) => {
        if (value !== undefined) acc[key] = value;
        return acc;
    }, {});
};

const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);
const parseRp = (str) => parseInt(str.replace(/\D/g, '')) || 0;

// --- COMPONENTS KECIL ---

const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    const theme = type === 'error' 
        ? { bg: '#FEF2F2', text: '#991B1B', border: '#FECACA', icon: <AlertCircle size={20}/> }
        : { bg: '#F0FDF4', text: '#166534', border: '#BBF7D0', icon: <CheckCircle2 size={20}/> };
    return (
        <div style={{ 
            position: 'fixed', bottom: 32, right: 32, backgroundColor: theme.bg, color: theme.text, 
            padding: '16px 24px', borderRadius: 16, zIndex: 10005, border: `1px solid ${theme.border}`,
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', display: 'flex', alignItems: 'center', gap: 12, fontWeight: 600,
            animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
            {theme.icon} {message}
        </div>
    );
};


// [UPDATED] Budget Input dengan Layout Grid yang Stabil
const BudgetInput = ({ items, onChange, disabled, maxBudget }) => {
    const handleAddRow = () => onChange([...items, { item: '', qty: 1, price: 0, total: 0 }]);
    
    const handleUpdate = (index, field, value) => {
        const newItems = [...items];
        newItems[index][field] = value;
        newItems[index].total = (newItems[index].qty || 0) * (newItems[index].price || 0);
        onChange(newItems);
    };

    const handleRemove = (index) => {
        const newItems = [...items];
        newItems.splice(index, 1);
        onChange(newItems);
    };

    const grandTotal = items.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const isOverBudget = maxBudget > 0 && grandTotal > maxBudget;

    return (
        <div style={{background: '#F8FAFC', padding: 16, borderRadius: 12, border: '1px solid #E2E8F0', height: 'fit-content'}}>
            <div style={{display:'flex', justifyContent:'space-between', marginBottom: 10, alignItems:'center'}}>
                <label style={styles.label}>Rincian Anggaran (RAB)</label>
                {!disabled && <button onClick={handleAddRow} style={styles.btnAdd}><Plus size={14}/> Item</button>}
            </div>
            
            {maxBudget > 0 && (
                <div style={{fontSize:'0.75rem', color: isOverBudget ? '#DC2626' : '#64748B', marginBottom: 12, background: isOverBudget ? '#FEF2F2' : '#F1F5F9', padding:'6px 10px', borderRadius:6, display:'flex', alignItems:'center', gap:6}}>
                    <Info size={14}/> Pagu RKT: <strong>{formatRp(maxBudget)}</strong>
                    {isOverBudget && <span style={{fontWeight:700}}>(Over Budget!)</span>}
                </div>
            )}

            <div style={{display:'flex', flexDirection:'column', gap: 8}}>
                {items.map((row, i) => (
                    <div key={i} style={{
                        display: 'grid', 
                        gridTemplateColumns: 'minmax(100px, 2fr) 50px minmax(80px, 1fr) 90px 24px', 
                        gap: 8, 
                        alignItems: 'center'
                    }}>
                        <input 
                            placeholder="Keperluan" 
                            disabled={disabled} 
                            value={row.item} 
                            onChange={e => handleUpdate(i, 'item', e.target.value)} 
                            style={{...styles.inputSmall, width: '100%'}} 
                        />
                        <input 
                            type="number" 
                            placeholder="Qty" 
                            disabled={disabled} 
                            value={row.qty} 
                            onChange={e => handleUpdate(i, 'qty', parseInt(e.target.value) || 0)} 
                            style={{...styles.inputSmall, textAlign:'center', width: '100%', padding: '8px 4px'}} 
                        />
                        <input 
                            type="number" 
                            placeholder="Harga" 
                            disabled={disabled} 
                            value={row.price} 
                            onChange={e => handleUpdate(i, 'price', parseInt(e.target.value) || 0)} 
                            style={{...styles.inputSmall, width: '100%'}} 
                        />
                        <div style={{
                            fontWeight: 600, 
                            fontSize: '0.8rem', 
                            textAlign: 'right', 
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                        }}>
                            {new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(row.total)}
                        </div>
                        {!disabled && (
                            <button onClick={() => handleRemove(i)} style={{...styles.iconBtnDelete, display:'flex', alignItems:'center', justifyContent:'center'}}>
                                <Trash2 size={16}/>
                            </button>
                        )}
                    </div>
                ))}
                {items.length === 0 && <div style={{fontSize:'0.8rem', color:'#94A3B8', textAlign:'center', fontStyle:'italic', padding: 10}}>Belum ada rincian anggaran. Klik tambah item.</div>}
            </div>
            
            <div style={{marginTop: 12, borderTop: '1px dashed #CBD5E1', paddingTop: 8, display:'flex', justifyContent:'space-between', fontWeight: 800, color: isOverBudget ? '#DC2626' : '#0F172A'}}>
                <span>Total Diajukan:</span>
                <span>{formatRp(grandTotal)}</span>
            </div>
        </div>
    );
};

const ScheduleInput = ({ data, onChange, disabled }) => {
    const handleChange = (field, value) => { onChange({ ...data, [field]: value }); };
    
    const handleSeriesChange = (index, field, value) => {
        const newSeries = [...(data.dateSeries || [])];
        if (!newSeries[index]) newSeries[index] = {};
        newSeries[index][field] = value;
        handleChange('dateSeries', newSeries);
    };

    const addSeriesRow = () => { handleChange('dateSeries', [...(data.dateSeries || []), { tgl: '', jamMulai: '', jamSelesai: '', lokasi: '' }]); };
    
    const removeSeriesRow = (index) => {
        const newSeries = [...(data.dateSeries || [])];
        newSeries.splice(index, 1);
        handleChange('dateSeries', newSeries);
    };

    return (
        <div style={{marginTop: 16, background:'#F8FAFC', padding:16, borderRadius:12, border:'1px solid #E2E8F0'}}>
            <div style={{marginBottom: 16}}>
                <label style={styles.label}>Mode Waktu Pelaksanaan</label>
                <select style={styles.input} disabled={disabled} value={data.dateMode} onChange={(e) => handleChange('dateMode', e.target.value)}>
                    <option value="SINGLE">Satu Hari (Fix)</option>
                    <option value="RANGE">Rentang Hari (Berjenjang)</option>
                    <option value="SERIES">Runtutan / Berulang</option>
                    <option value="TENTATIVE">Tentatif (Belum Pasti)</option>
                </select>
            </div>

            {/* --- FORM INPUT WAKTU --- */}
            
            {data.dateMode === 'SINGLE' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                    <div>
                        <label style={styles.label}>Tanggal</label>
                        <input type="date" style={styles.input} disabled={disabled} value={data.startDate} onChange={e=>handleChange('startDate', e.target.value)}/>
                    </div>
                    <div>
                        <label style={styles.label}>Jam (Mulai - Selesai)</label>
                        <div style={{display:'flex', alignItems:'center', gap:8}}>
                            <input type="time" style={{...styles.input, flex: 1}} disabled={disabled} value={data.startTime} onChange={e=>handleChange('startTime', e.target.value)}/>
                            <span style={{fontWeight: 600, color: '#64748B'}}>-</span>
                            <input type="time" style={{...styles.input, flex: 1}} disabled={disabled} value={data.endTime} onChange={e=>handleChange('endTime', e.target.value)}/>
                        </div>
                    </div>
                </div>
            )}

            {data.dateMode === 'RANGE' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
                    <div>
                        <label style={styles.label}>Waktu Mulai</label>
                        <div style={{display:'flex', gap:8}}>
                            <input type="date" style={{...styles.input, flex: 2}} disabled={disabled} value={data.startDate} onChange={e=>handleChange('startDate', e.target.value)}/>
                            <input type="time" style={{...styles.input, flex: 1, padding: '10px 4px', textAlign: 'center'}} disabled={disabled} value={data.startTime} onChange={e=>handleChange('startTime', e.target.value)}/>
                        </div>
                    </div>
                    <div>
                        <label style={styles.label}>Waktu Selesai</label>
                        <div style={{display:'flex', gap:8}}>
                            <input type="date" style={{...styles.input, flex: 2}} disabled={disabled} value={data.endDate} onChange={e=>handleChange('endDate', e.target.value)}/>
                            <input type="time" style={{...styles.input, flex: 1, padding: '10px 4px', textAlign: 'center'}} disabled={disabled} value={data.endTime} onChange={e=>handleChange('endTime', e.target.value)}/>
                        </div>
                    </div>
                </div>
            )}

            {data.dateMode === 'SERIES' && (
                <div>
                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:8}}>
                        <label style={styles.label}>Daftar Jadwal & Tempat</label>
                        {!disabled && <button onClick={addSeriesRow} style={{fontSize:'0.75rem', color:'#2563EB', background:'none', border:'none', cursor:'pointer', fontWeight:700}}>+ Tambah Hari</button>}
                    </div>
                    <div style={{display:'flex', flexDirection:'column', gap:8}}>
                        {data.dateSeries?.map((item, idx) => (
                            <div key={idx} style={{background: '#FFF', padding: 12, borderRadius: 8, border: '1px solid #E2E8F0'}}>
                                {/* Fleksibilitas dengan flex-wrap */}
                                <div style={{display:'flex', gap:8, alignItems:'center', marginBottom: 12, flexWrap: 'wrap'}}>
                                    <input type="date" style={{...styles.inputSmall, flex: '1 1 120px'}} disabled={disabled} value={item.tgl} onChange={e=>handleSeriesChange(idx, 'tgl', e.target.value)}/>
                                    <div style={{display: 'flex', gap: 6, flex: '1 1 150px', alignItems: 'center'}}>
                                        <input type="time" style={{...styles.inputSmall, flex: 1}} disabled={disabled} value={item.jamMulai} onChange={e=>handleSeriesChange(idx, 'jamMulai', e.target.value)}/>
                                        <span style={{fontWeight: 600, color: '#94A3B8'}}>-</span>
                                        <input type="time" style={{...styles.inputSmall, flex: 1}} disabled={disabled} value={item.jamSelesai} onChange={e=>handleSeriesChange(idx, 'jamSelesai', e.target.value)}/>
                                    </div>
                                    {!disabled && <button onClick={()=>removeSeriesRow(idx)} style={{...styles.iconBtnDelete, marginLeft: 'auto'}}><Trash2 size={16}/></button>}
                                </div>
                                {/* Input Lokasi Per Series */}
                                <div style={{display:'flex', alignItems:'center', gap:8, background: '#F1F5F9', padding: '0 10px', borderRadius: 6}}>
                                    <MapPin size={14} color="#64748B"/>
                                    <input 
                                        placeholder="Tempat Pelaksanaan (cth: Ruang 101)" 
                                        style={{...styles.inputSmall, width:'100%', border: 'none', background: 'transparent', padding: '10px 0'}} 
                                        disabled={disabled} 
                                        value={item.lokasi || ''} 
                                        onChange={e=>handleSeriesChange(idx, 'lokasi', e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {data.dateMode === 'TENTATIVE' && (
                <div>
                    <label style={styles.label}>Estimasi Bulan</label>
                    <input type="month" style={styles.input} disabled={disabled} value={data.startDate ? data.startDate.substring(0, 7) : ''} onChange={e=>handleChange('startDate', e.target.value)}/>
                </div>
            )}

            {/* --- INPUT LOKASI UTAMA (Untuk Single, Range, Tentative) --- */}
            {data.dateMode !== 'SERIES' && (
                <div style={{marginTop: 16}}>
                    <label style={styles.label}>Tempat Pelaksanaan</label>
                    <div style={{position:'relative'}}>
                        <MapPin size={18} style={{position:'absolute', left:12, top:12, color:'#64748B'}}/>
                        <input 
                            type="text" 
                            style={{...styles.input, paddingLeft: 40}} 
                            placeholder="Contoh: Auditorium Kampus / Zoom Meeting"
                            disabled={disabled}
                            value={data.lokasi || ''}
                            onChange={e=>handleChange('lokasi', e.target.value)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

const StatusStepper = ({ status, reportingStatus }) => {
    const steps = [
        { label: 'Draft', keys: ['DRAFT'] },
        { label: 'Verifikasi Awal', keys: ['WAITING_INTERNAL', 'REVISION_INTERNAL', 'WAITING_EXTERNAL', 'WAITING_KM', 'REVISION_KM', 'SUBMITTED_TO_CAMPUS'] },
        { label: 'Pelaksanaan', keys: ['APPROVED', 'COMPLETED'] }, 
        { label: 'Audit Internal', keys: ['WAITING_REVIEW', 'REVISION_LPJ'] },
        { label: 'Audit Eksternal', keys: ['WAITING_KM_LPJ', 'REVISION_LPJ_EXTERNAL'] },
        { label: 'Selesai', keys: ['DONE'] }
    ];

    // LOGIC PENTING:
    // Jika status utama 'COMPLETED' TAPI ada reportingStatus (misal: WAITING_REVIEW),
    // maka kita gunakan reportingStatus agar stepper maju ke Audit.
    let effectiveStatus = status;
    if (status === 'COMPLETED' && reportingStatus && reportingStatus !== 'APPROVED_INTERNAL') {
        effectiveStatus = reportingStatus;
    }

    let activeIndex = 0;
    if (effectiveStatus) {
        const foundIndex = steps.findIndex(step => step.keys.includes(effectiveStatus));
        if (foundIndex !== -1) activeIndex = foundIndex;
        
        // Fallback khusus jika status DONE (Selesai Total)
        if (status === 'DONE') activeIndex = 5; 
    }

    return (
        <div style={styles.stepperContainer}>
             <div style={styles.stepperLine}></div>
            {steps.map((s, i) => {
                const isActive = i <= activeIndex;
                const isCurrent = i === activeIndex;
                
                // Cek error pada effectiveStatus
                const isError = effectiveStatus?.includes('REVISION') && isCurrent;
                
                return (
                    <div key={i} style={{...styles.stepItem, width: '16%'}}>
                        <div style={{
                            ...styles.stepDot,
                            background: isActive ? (isError ? '#EF4444' : (isCurrent ? '#2563EB' : '#10B981')) : '#F1F5F9',
                            borderColor: isActive ? (isError ? '#EF4444' : (isCurrent ? '#2563EB' : '#10B981')) : '#CBD5E1',
                            color: isActive ? '#FFF' : '#94A3B8'
                        }}>
                            {isActive && !isCurrent && !isError ? <CheckCircle2 size={14}/> : i + 1}
                        </div>
                        <div style={{
                            ...styles.stepLabel, 
                            color: isCurrent ? (isError ? '#DC2626' : '#1E293B') : '#94A3B8',
                            fontWeight: isCurrent ? 700 : 500
                        }}>
                            {s.label}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

// [BARU] Separator Tanggal di Tengah Chat
const DateSeparator = ({ date }) => (
    <div style={{display:'flex', justifyContent:'center', margin: '24px 0 12px'}}>
        <span style={{background:'#E2E8F0', padding:'4px 12px', borderRadius:20, fontSize:'0.7rem', color:'#64748B', fontWeight:600}}>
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

const DocumentItem = ({ doc, index, isEditable, onReplace, onDelete, onCancelReplace, onLabelChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isPending = !!doc.pendingFile;
    const hasHistory = doc.history && doc.history.length > 0;
    const versionCount = (doc.history?.length || 0) + (doc.currentFile ? 1 : 0);

    return (
        <div style={{ ...styles.docCard, border: isPending ? '1px dashed #D97706' : styles.docCard.border, background: isPending ? '#FFFBEB' : styles.docCard.background }}>
            <div style={{display:'flex', alignItems:'flex-start', gap:14}}>
                
                {/* Icon Dokumen */}
                <div style={styles.docIcon}>
                    {doc.type === 'LPJ_DOC' || doc.type === 'SPJ_DOC' ? <Archive size={20} color="#DB2777"/> : <FileText size={20} color="#2563EB"/>}
                </div>
                
                <div style={{flex:1}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                        <div style={{flex: 1, marginRight: 12}}>
                            {/* Input Judul Dokumen */}
                            {isEditable && onLabelChange ? (
                                <input 
                                    style={{...styles.input, padding: '6px 10px', fontSize:'0.9rem', fontWeight: 700, border: '1px solid #CBD5E1', background: '#FFF'}} 
                                    value={doc.label} 
                                    placeholder="Nama Dokumen (cth: TOR)"
                                    onChange={(e) => onLabelChange(index, e.target.value)}
                                />
                            ) : (
                                <div style={styles.docName}>{doc.label}</div>
                            )}
                        </div>

                        {/* Badges Status */}
                        <div style={{display:'flex', gap:6, marginTop: 6}}>
                            {isPending && <span style={{background:'#D97706', color:'white', fontSize:'0.65rem', padding:'2px 8px', borderRadius:10, fontWeight:700}}>DRAFT REVISI</span>}
                            {doc.currentFile && <span style={styles.versionBadge}>Versi {versionCount}</span>}
                        </div>
                    </div>

                    {/* Metadata File Saat Ini */}
                    <div style={styles.docMeta}>
                        <span style={{fontWeight:600}}>{doc.type}</span> • 
                        {isPending ? (
                            <span style={{color:'#D97706', fontWeight:700}}> Akan diganti dengan: {doc.pendingFile.name}</span>
                        ) : (
                            doc.currentFile ? (
                                <span> Diupload {new Date(doc.currentFile.uploadedAt).toLocaleDateString('id-ID')}</span>
                            ) : (
                                <span style={{fontStyle:'italic', color:'#94A3B8'}}> Belum ada file diupload</span>
                            )
                        )}
                    </div>

                    {/* Tombol Aksi */}
                    <div style={{display:'flex', gap:8, marginTop:10, flexWrap:'wrap'}}>
                        {/* Tombol Lihat File Aktif */}
                        {doc.currentFile && !isPending && (
                            <a href={safeHref(doc.currentFile.url)} target="_blank" rel="noreferrer" style={styles.btnSmall}>
                                <Eye size={14}/> Lihat File Aktif
                            </a>
                        )}

                        {/* Tombol Upload / Revisi */}
                        {isEditable && (
                            <>
                                {isPending ? (
                                    <button onClick={() => onCancelReplace(index)} style={styles.btnSmallRed}>
                                        <XCircle size={14}/> Batal
                                    </button>
                                ) : (
                                    <label style={{...styles.btnSmallAction, background: doc.currentFile ? '#EFF6FF' : '#F1F5F9', color: doc.currentFile ? '#2563EB' : '#0F172A', borderColor: doc.currentFile ? '#BFDBFE' : '#CBD5E1'}}>
                                        {/* Jika sudah ada file, teksnya "Upload Revisi", jika belum "Upload File" */}
                                        <UploadCloud size={14}/> {doc.currentFile ? 'Upload Revisi' : 'Upload File'}
                                        <input type="file" hidden onChange={(e) => onReplace(index, e.target.files[0])} accept=".pdf"/>
                                    </label>
                                )}
                                
                                {/* Tombol Hapus (Hanya jika belum pernah disubmit/tidak ada history) */}
                                {!doc.currentFile && !hasHistory && (
                                    <button onClick={() => onDelete(index)} style={styles.iconBtnDelete}>
                                        <Trash2 size={16}/>
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Tombol Toggle History */}
                {hasHistory && (
                    <button onClick={() => setIsOpen(!isOpen)} style={styles.iconBtn} title="Lihat versi lama">
                        {isOpen ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
                    </button>
                )}
            </div>

            {/* Dropdown History (Versi Lama) */}
            {isOpen && hasHistory && (
                <div style={styles.historyDropdown}>
                    <div style={styles.histTitle}>Riwayat Versi Sebelumnya (Arsip):</div>
                    {doc.history.map((h, idx) => (
                        <div key={idx} style={styles.histItem}>
                            <div style={{display:'flex', alignItems:'center', gap:6}}>
                                <FileClock size={14} color="#94A3B8"/> 
                                <span>Versi {idx + 1}</span> 
                                <span style={{fontSize:'0.75rem', color:'#94A3B8'}}>
                                    ({new Date(h.uploadedAt).toLocaleDateString('id-ID')})
                                </span>
                            </div>
                            <a href={safeHref(h.url)} target="_blank" rel="noreferrer" style={{color:'#64748B', textDecoration:'underline', fontSize:'0.8rem'}}>
                                Buka
                            </a>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const DispositionCard = ({ doc }) => {
    const isMoney = doc.note?.toLowerCase().includes('transfer') || doc.note?.toLowerCase().includes('dana') || doc.note?.toLowerCase().includes('cair');
    
    return (
        <div style={{
            background: '#FFF', 
            border: `1px solid ${isMoney ? '#BBF7D0' : '#E2E8F0'}`, 
            borderRadius: 12, 
            padding: 20, 
            display: 'flex', 
            gap: 16, 
            alignItems: 'flex-start',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            position: 'relative',
            overflow: 'hidden'
        }}>
            <div style={{position:'absolute', top:0, left:0, bottom:0, width:6, background: isMoney ? '#22C55E' : '#2563EB'}}></div>

            <div style={{
                background: isMoney ? '#F0FDF4' : '#EFF6FF', 
                padding: 12, 
                borderRadius: 12,
                color: isMoney ? '#16A34A' : '#2563EB'
            }}>
                {isMoney ? <DollarSign size={24}/> : <FileCheck size={24}/>}
            </div>

            <div style={{flex:1}}>
                <div style={{fontSize:'0.75rem', fontWeight:700, color:'#64748B', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:4}}>
                    {isMoney ? 'BUKTI PENCAIRAN DANA' : 'LEGALITAS KEGIATAN'}
                </div>
                <div style={{fontSize:'1.1rem', fontWeight:800, color:'#0F172A', marginBottom:4}}>
                    {doc.note || 'Dokumen Resmi'}
                </div>
                <div style={{fontSize:'0.85rem', color:'#475569', display:'flex', alignItems:'center', gap:6}}>
                    <Clock size={12}/> Diupload: {new Date(doc.uploadedAt).toLocaleDateString('id-ID')}
                </div>

                <div style={{marginTop: 16}}>
                    <a href={safeHref(doc.url)} target="_blank" rel="noreferrer" style={styles.btnPri} title="Download File">
                        <Download size={16}/> Unduh Dokumen
                    </a>
                </div>
            </div>

            <div style={{
                position:'absolute', right: -10, top: -10, 
                opacity: 0.1, transform: 'rotate(15deg)', 
                pointerEvents: 'none'
            }}>
                <ShieldCheck size={120} color={isMoney ? '#16A34A' : '#2563EB'}/>
            </div>
        </div>
    );
};

const ChatInterface = ({ comments, onSend }) => {
    const [msg, setMsg] = useState('');
    const endRef = useRef(null);

    useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [comments]);

    const handleSend = () => {
        if (!msg.trim()) return;
        onSend(msg);
        setMsg('');
    };

    const groupedComments = useMemo(() => {
        const groups = [];
        let lastDate = '';
        comments.forEach(c => {
            const dateStr = new Date(c.timestamp).toDateString();
            if (dateStr !== lastDate) {
                groups.push({ type: 'separator', date: c.timestamp });
                lastDate = dateStr;
            }
            groups.push({ type: 'msg', data: c });
        });
        return groups;
    }, [comments]);

    const quickReplies = ["Baik, segera direvisi.", "Terima kasih infonya.", "Dokumen sudah diupload ulang.", "Izin bertanya."];

    return (
        <div style={styles.chatContainer}>
            <div style={styles.chatWindow}>
                {comments.length === 0 && (
                    <div style={styles.chatEmpty}>
                        <MessageSquare size={48} color="#CBD5E1" style={{marginBottom:12}}/>
                        <div style={{fontWeight:600}}>Belum ada diskusi</div>
                        <div>Mulai percakapan dengan verifikator di sini.</div>
                    </div>
                )}
                
                {groupedComments.map((item, i) => (
                    item.type === 'separator' 
                        ? <DateSeparator key={`sep-${i}`} date={item.date} />
                        : <ChatBubble key={item.data.id || i} comment={item.data} isMe={item.data.role === 'DIVISI'} />
                ))}
                <div ref={endRef} />
            </div>

            <div style={styles.chatFooter}>
                <div style={{display:'flex', gap:8, overflowX:'auto', paddingBottom:8, scrollbarWidth:'none'}}>
                    {quickReplies.map((text, i) => (
                        <button key={i} onClick={() => setMsg(text)} style={styles.quickReplyChip}>
                            {text}
                        </button>
                    ))}
                </div>

                <div style={styles.chatInputArea}>
                    <textarea 
                        style={styles.chatInput} 
                        placeholder="Tulis pesan untuk verifikator..." 
                        value={msg} 
                        onChange={e=>setMsg(e.target.value)} 
                        rows={1}
                        onInput={(e) => {
                            e.target.style.height = "auto";
                            e.target.style.height = e.target.scrollHeight + "px";
                        }}
                        onKeyPress={e => {if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                    />
                    <button onClick={handleSend} style={styles.chatSendBtn} disabled={!msg.trim()}>
                        <Send size={18} fill={msg.trim() ? "white" : "none"}/>
                    </button>
                </div>
            </div>
        </div>
    );
};

const BudgetRealizationSummary = ({ approved, realizedStr, onChange, disabled }) => {
    const approvedVal = parseInt(approved) || 0;
    const realizedVal = parseInt(realizedStr.replace(/\D/g, '')) || 0;
    const balance = approvedVal - realizedVal; // Sisa dana
    
    // Hitung persentase serapan
    let percentage = 0;
    if (approvedVal > 0) percentage = Math.min((realizedVal / approvedVal) * 100, 100);
    
    const isDeficit = balance < 0; // Nombol

    return (
        <div style={{background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: 20, marginBottom: 24}}>
            <h4 style={{margin:'0 0 16px', fontSize:'0.95rem', color:'#334155'}}>Realisasi Keuangan</h4>

            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, marginBottom: 16}}>
                {/* Kolom Anggaran Disetujui */}
                <div>
                    <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4}}>Pagu Disetujui (Cair)</div>
                    <div style={{fontSize:'1.1rem', fontWeight:700, color:'#0F172A'}}>{formatRp(approvedVal)}</div>
                </div>

                {/* Kolom Input Realisasi */}
                <div>
                    <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4}}>Total Pemakaian (Riil)</div>
                    <div style={{display:'flex', alignItems:'center', gap:8}}>
                        <input 
                            style={{
                                ...styles.input, 
                                fontWeight: 700, 
                                color: isDeficit ? '#DC2626' : '#16A34A',
                                background: '#F8FAFC'
                            }}
                            value={realizedStr}
                            onChange={onChange}
                            placeholder="Rp 0"
                            disabled={disabled}
                        />
                    </div>
                </div>
            </div>

            {/* Progress Bar Serapan */}
            <div style={{height: 6, width: '100%', background: '#F1F5F9', borderRadius: 3, marginBottom: 12, overflow:'hidden'}}>
                <div style={{
                    height: '100%', 
                    width: `${percentage}%`, 
                    background: isDeficit ? '#EF4444' : '#22C55E',
                    transition: 'width 0.5s ease'
                }}></div>
            </div>

            {/* Footer Summary */}
            <div style={{
                background: isDeficit ? '#FEF2F2' : '#F0FDF4', 
                padding: '10px 14px', 
                borderRadius: 8, 
                display:'flex', 
                justifyContent:'space-between',
                alignItems:'center',
                border: `1px solid ${isDeficit ? '#FECACA' : '#BBF7D0'}`
            }}>
                <div style={{display:'flex', gap:8, alignItems:'center', fontSize:'0.85rem', fontWeight:600, color: isDeficit ? '#991B1B' : '#166534'}}>
                    {isDeficit ? <AlertCircle size={16}/> : <CheckCircle2 size={16}/>}
                    {isDeficit ? 'Defisit (Nombol)' : 'Sisa Dana (Kembali ke Kas)'}
                </div>
                <div style={{fontWeight:800, color: isDeficit ? '#DC2626' : '#15803D'}}>
                    {formatRp(Math.abs(balance))}
                </div>
            </div>
            
            {isDeficit && (
                <div style={{fontSize:'0.75rem', color:'#DC2626', marginTop:8, fontStyle:'italic'}}>
                    *Catatan: Pengeluaran melebihi anggaran yang disetujui.
                </div>
            )}
        </div>
    );
};

const getHistoryConfig = (action) => {
    const act = action?.toUpperCase() || '';
    if (act.includes('APPROVE') || act.includes('ACC')) return { icon: <CheckCircle2 size={16}/>, color: '#16A34A', bg: '#DCFCE7', label: 'Disetujui' };
    if (act.includes('REJECT') || act.includes('REVISION') || act.includes('PERBAIKAN')) return { icon: <XCircle size={16}/>, color: '#DC2626', bg: '#FEE2E2', label: 'Revisi / Ditolak' };
    if (act.includes('SUBMIT') || act.includes('SEND')) return { icon: <Send size={16}/>, color: '#2563EB', bg: '#EFF6FF', label: 'Dikirim' };
    if (act.includes('DRAFT')) return { icon: <FileText size={16}/>, color: '#64748B', bg: '#F1F5F9', label: 'Draft Disimpan' };
    if (act.includes('LPJ')) return { icon: <Archive size={16}/>, color: '#DB2777', bg: '#FCE7F3', label: 'Laporan / LPJ' };
    return { icon: <Clock size={16}/>, color: '#475569', bg: '#F8FAFC', label: 'Aktivitas' };
};

// --- [BARU] Komponen Timeline Item ---
const TimelineItem = ({ log, isLast }) => {
    const config = getHistoryConfig(log.action);
    
    return (
        <div style={{display:'flex', gap: 16, position:'relative'}}>
            {/* Garis Vertikal */}
            {!isLast && (
                <div style={{
                    position:'absolute', left: 15, top: 32, bottom: -16, width: 2, 
                    background: '#E2E8F0', zIndex: 0
                }}></div>
            )}

            {/* Icon Bulat */}
            <div style={{
                width: 32, height: 32, borderRadius: '50%', 
                background: config.bg, color: config.color,
                display:'flex', alignItems:'center', justifyContent:'center',
                zIndex: 1, flexShrink: 0, border: `2px solid #FFF`, boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}>
                {config.icon}
            </div>

            {/* Konten */}
            <div style={{flex:1, paddingBottom: 24}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 4}}>
                    <div>
                        <div style={{fontSize:'0.9rem', fontWeight: 700, color:'#1E293B'}}>
                            {log.action.replace(/_/g, ' ')}
                        </div>
                        <div style={{fontSize:'0.8rem', color:'#64748B', display:'flex', alignItems:'center', gap: 6}}>
                            <UserCircle size={12}/> 
                            <span>{log.actor}</span>
                            {log.role && <span style={{background:'#F1F5F9', padding:'1px 6px', borderRadius:4, fontSize:'0.7rem', fontWeight:600}}>{log.role}</span>}
                        </div>
                    </div>
                    <div style={{fontSize:'0.75rem', color:'#94A3B8', textAlign:'right'}}>
                        <div>{new Date(log.timestamp).toLocaleDateString('id-ID', {day:'numeric', month:'short'})}</div>
                        <div>{new Date(log.timestamp).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'})}</div>
                    </div>
                </div>

                {/* Note Box */}
                {log.note && (
                    <div style={{
                        marginTop: 8, background: '#F8FAFC', padding: '10px 14px', 
                        borderRadius: 8, borderLeft: `3px solid ${config.color}`,
                        fontSize: '0.85rem', color: '#475569', fontStyle: 'italic'
                    }}>
                        "{log.note}"
                    </div>
                )}

                {/* Attachment File */}
                {log.attachmentUrl && (
                    <a href={safeHref(log.attachmentUrl)} target="_blank" rel="noreferrer" style={{
                        display:'inline-flex', alignItems:'center', gap: 8, marginTop: 8,
                        padding: '6px 12px', borderRadius: 20, border: '1px solid #E2E8F0',
                        fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none', background: '#FFF'
                    }}>
                        <Download size={12}/> Unduh Lampiran / Coretan
                    </a>
                )}
            </div>
        </div>
    );
};

const ExternalFeedbackAlert = ({ history, status }) => {
    // Hanya muncul jika statusnya REVISION_KM (Revisi Eksternal)
    if (!status?.includes('REVISION_KM')) return null;

    // Cari catatan penolakan terakhir dari BEM/DPM
    const lastRejection = history?.slice().reverse().find(log => 
        (log.action.includes('REJECT') || log.action.includes('RETURN') || log.action.includes('REVISION')) && 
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
                <div style={{marginTop:8, fontSize:'0.75rem', color:'#881337', fontWeight:600}}>
                    *Silakan perbaiki dokumen sesuai catatan di atas dan upload ulang.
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

const RevisionHistoryWidget = ({ history, currentStatus }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    // Otomatis terbuka jika status saat ini adalah REVISION
    useEffect(() => {
        if (currentStatus?.includes('REVISION')) {
            setIsExpanded(true);
        }
    }, [currentStatus]);

    const getRevisions = () => {
        if (!history) return [];
        let submissionCount = 0;
        const revisions = [];
        // Urutkan terlama -> terbaru
        const sortedHistory = [...history].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        sortedHistory.forEach(log => {
            if (log.action.includes('SUBMIT')) submissionCount++;
            
            // Ambil log REJECT, REVISION, atau RETURN yang punya Note
            if ((log.action.includes('REJECT') || log.action.includes('REVISION') || log.action.includes('RETURN')) && log.note) {
                revisions.push({
                    id: log.timestamp, 
                    actor: log.actor, 
                    role: log.role || 'Verifikator', 
                    note: log.note, 
                    date: log.timestamp,
                    versionContext: submissionCount === 0 ? 'Draft Awal' : `Versi ${submissionCount}`,
                    attachmentUrl: log.attachmentUrl
                });
            }
        });
        // Balik urutan agar terbaru di atas
        return revisions.reverse();
    };

    const revisions = getRevisions();
    
    // Jika tidak ada data revisi, jangan tampilkan apa-apa
    if (revisions.length === 0) return null;

    return (
        <div style={{marginBottom: 24, border: '1px solid #FDBA74', borderRadius: 12, overflow: 'hidden', background: '#FFF'}}>
            {/* Header bisa diklik */}
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                style={{
                    width: '100%', padding: '12px 16px', background: '#FFEDD5', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer'
                }}
            >
                <div style={{display:'flex', alignItems:'center', gap:8, color: '#9A3412', fontWeight: 700, fontSize: '0.9rem'}}>
                    <History size={16}/> 
                    Riwayat Catatan Revisi ({revisions.length})
                </div>
                {isExpanded ? <ChevronUp size={16} color="#9A3412"/> : <ChevronDown size={16} color="#9A3412"/>}
            </button>
            
            {/* List Isi */}
            {isExpanded && (
                <div style={{maxHeight: 250, overflowY: 'auto', padding: 16, background: '#FFF7ED'}}>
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
                                    <div style={{fontSize: '0.85rem', fontWeight: 700, color: '#7C2D12'}}>
                                        {rev.actor} <span style={{fontWeight: 400, color: '#9A3412', fontSize:'0.8rem'}}>({rev.role})</span>
                                    </div>
                                    <div style={{fontSize: '0.7rem', color: '#C2410C', fontWeight: 600, background: '#FEF3C7', padding: '2px 8px', borderRadius: 10, border:'1px solid #FDE68A'}}>
                                        Pada {rev.versionContext}
                                    </div>
                                </div>
                                <div style={{fontSize: '0.9rem', color: '#431407', lineHeight: 1.5, background:'rgba(255,255,255,0.6)', padding:8, borderRadius:6, border:'1px solid #FED7AA', fontStyle:'italic'}}>
                                    "{rev.note}"
                                </div>
                                {rev.attachmentUrl && (
                                    <a href={safeHref(rev.attachmentUrl)} target="_blank" rel="noreferrer" style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8,
                                        fontSize: '0.75rem', fontWeight: 600, color: '#C2410C', textDecoration: 'none',
                                        background: '#FFF', padding: '4px 10px', borderRadius: 20, border: '1px solid #FDBA74'
                                    }}>
                                        <FileText size={12}/> Lihat File Coretan
                                    </a>
                                )}
                                <div style={{fontSize: '0.65rem', color: '#9A3412', marginTop: 6, opacity: 0.8}}>
                                    {new Date(rev.date).toLocaleDateString('id-ID')} • {new Date(rev.date).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// --- MAIN COMPONENT ---

const ProkerDivisi = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const myOrgId = activeRole?.entity_id;
    const myDivision = activeRole?.division;
    const myOrgName = activeRole?.entity_name;
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";
    const [memberOptions, setMemberOptions] = useState([]);

    // State Data
    const [loading, setLoading] = useState(true);
    const [programs, setPrograms] = useState([]);
    const [activeProposals, setActiveProposals] = useState({});
    
    // UI State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('PROPOSAL');
    const [selectedItem, setSelectedItem] = useState(null);
    const [toast, setToast] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isRescheduling, setIsRescheduling] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');

    const filteredPrograms = useMemo(() => {
        return programs.filter(p => {
            const prop = activeProposals[p.id];
            const pStatus = prop?.status || 'BELUM MULAI';
            
            const matchSearch = p.namaKegiatan?.toLowerCase().includes(searchTerm.toLowerCase());
            
            let matchStatus = true;
            if (filterStatus === 'BELUM_MULAI') matchStatus = pStatus === 'BELUM MULAI';
            if (filterStatus === 'ON_PROGRESS') matchStatus = pStatus !== 'BELUM MULAI' && pStatus !== 'DONE';
            if (filterStatus === 'DONE') matchStatus = pStatus === 'DONE';

            return matchSearch && matchStatus;
        });
    }, [programs, activeProposals, searchTerm, filterStatus]);

    // Form State
    const [formData, setFormData] = useState({
        description: '',
        activityDate: '',
        dateMode: 'SINGLE', 
        startDate: '', endDate: '', startTime: '', endTime: '', 
        dateSeries: [], // Ini nanti menampung [{tgl: '', jam: '', lokasi: ''}]
        lokasi: '', // [PENTING] Field lokasi utama
        projectOfficer: '',
        waPjKegiatan: '',
        secretary: '',
        treasurer: '',
        budgetDetails: []
    });

    const [docList, setDocList] = useState([]); 
    const [lpjDocList, setLpjDocList] = useState([]); 
    const [lpjForm, setLpjForm] = useState({ realizedBudget: '' });

    const totalBudgetCalculated = useMemo(() => {
        return formData.budgetDetails.reduce((acc, curr) => acc + (curr.total || 0), 0);
    }, [formData.budgetDetails]);

    const checkConflict = useMemo(() => {
        if (!programs.length || !formData) return { status: 'SAFE', message: '', conflicts: [] };
        
        // 1. Dapatkan daftar tanggal yang dipilih panitia (Draft)
        let selectedDates = [];
        if (formData.dateMode === 'SINGLE' && formData.startDate) selectedDates.push(formData.startDate);
        else if (formData.dateMode === 'RANGE' && formData.startDate && formData.endDate) {
            let curr = new Date(formData.startDate + "T00:00:00");
            let end = new Date(formData.endDate + "T00:00:00");
            while (curr <= end) {
                selectedDates.push(toLocalDateString(curr));
                curr.setDate(curr.getDate() + 1);
            }
        } else if (formData.dateMode === 'SERIES') {
            formData.dateSeries?.forEach(s => { if (s.tgl) selectedDates.push(s.tgl); });
        } else if (formData.dateMode === 'TENTATIVE') {
             // Tentative terlalu luas, tidak bisa dicek bentroknya secara presisi
             return { status: 'TENTATIVE', message: 'Radar tidak memindai acara tentatif.', conflicts: [] };
        }

        if (selectedDates.length === 0) return { status: 'SAFE', message: '', conflicts: [] };

        let conflicts = [];

        // Helper untuk ekstrak tanggal dari program lain di database
        const getDatesOfProgram = (p) => {
            let dates = [];
            if (p.dateMode === 'SINGLE') dates.push(p.tglMulai);
            else if (p.dateMode === 'RANGE' && p.tglMulai && p.tglSelesai) {
                let curr = new Date(p.tglMulai + "T00:00:00");
                let end = new Date(p.tglSelesai + "T00:00:00");
                while (curr <= end) { dates.push(toLocalDateString(curr)); curr.setDate(curr.getDate() + 1); }
            } else if (p.dateMode === 'SERIES' && p.jadwalSeries) {
                p.jadwalSeries.forEach(s => dates.push(s.tgl));
            }
            return dates.filter(Boolean);
        };

        const isTimeOverlap = (s1, e1, s2, e2) => (!s1 || !e1 || !s2 || !e2) ? true : (s1 < e2 && e1 > s2);
        const isLocOverlap = (loc1, loc2) => {
            if (!loc1 || !loc2) return false;
            return loc1.toLowerCase().replace(/[^a-z0-9]/gi, '') === loc2.toLowerCase().replace(/[^a-z0-9]/gi, '');
        };

        // 2. Bandingkan dengan seluruh program yang berstatus APPROVED_DAGRI
        programs.forEach(p => {
            // Jangan bandingkan dengan diri sendiri atau yang belum disahkan
            if (p.id === selectedItem?.id || p.id === selectedItem?.programId || p.statusPenanggalan !== 'APPROVED_DAGRI') return;

            const pDates = getDatesOfProgram(p);
            const commonDates = selectedDates.filter(d => pDates.includes(d));

            if (commonDates.length > 0) {
                // Hari sama! Cek jam..
                // Catatan: Untuk mode SERIES, logika ini butuh mapping per hari, tapi untuk kemudahan kita asumsikan pakai start/endTime global atau abaikan jam jika beda mode.
                const tOverlap = isTimeOverlap(formData.startTime, formData.endTime, p.jamMulai, p.jamSelesai);
                
                if (tOverlap) {
                     // Jam tabrakan! Cek Lokasi..
                     const lOverlap = isLocOverlap(formData.lokasi, p.lokasi);
                     
                     conflicts.push({
                         nama: p.namaKegiatan,
                         divisi: p.penanggungJawab,
                         level: lOverlap ? 'HARD' : 'SOFT',
                         msg: lOverlap ? 'Ruangan & Waktu sama!' : 'Waktu bersamaan (Beda Ruang)'
                     });
                }
            }
        });

        if (conflicts.length === 0) return { status: 'SAFE', message: 'Aman dari bentrok jadwal.', conflicts: [] };
        
        const hasFatal = conflicts.some(c => c.level === 'HARD');
        return { 
            status: hasFatal ? 'HARD' : 'SOFT', 
            message: hasFatal ? 'Terdeteksi bentrok ruangan & waktu yang FATAL.' : 'Ada irisan waktu dengan acara lain.',
            conflicts 
        };

    }, [formData, programs, selectedItem]);

    // Fetch Members (Autocomplete)
    useEffect(() => {
        const fetchMembers = async () => {
            try {
                const q = query(collection(db, 'users')); 
                const snap = await getDocs(q);
                const list = snap.docs.map(d => ({
                    id: d.id,
                    // Prioritaskan namaTampilan di awal
                    name: d.data().namaTampilan || d.data().displayName || d.data().nama || d.data().name || "Tanpa Nama"
                }));
                list.sort((a, b) => a.name.localeCompare(b.name));
                setMemberOptions(list);
            } catch (error) { console.error("Error fetching members:", error); }
        };
        fetchMembers();
    }, []);

    // --- FETCH RKT & PROPOSAL DATA ---
    useEffect(() => {
        if (!myOrgId || !myDivision) return;
        
        const qPrograms = query(collection(db, 'programs'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif), where('penanggungJawab', '==', myDivision));
        const qProposals = query(collection(db, 'activity_proposals'), where('orgId', '==', myOrgId), where('divisionName', '==', myDivision), where('periode', '==', periodeAktif));

        const unsub = onSnapshot(qPrograms, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            
            onSnapshot(qProposals, (snapP) => {
                const map = {};
                snapP.docs.forEach(d => map[d.data().programId] = { id: d.id, ...d.data() });
                
                setActiveProposals(map);
                setPrograms(list);
                
                // Realtime Update saat membuka modal
                if (selectedItem) {
                    const currentOpenId = selectedItem.programId; 
                    const updatedData = map[currentOpenId]; 
                    
                    if (updatedData) {
                        setSelectedItem(prev => ({
                            ...prev,
                            ...updatedData, // Update data terbaru (termasuk comments)
                            dateMode: prev.dateMode, // Pertahankan state lokal UI
                        }));
                    }
                }
                
                setLoading(false);
            });
        });
        return () => unsub();
    // Sengaja hanya programId: efek ini memanggil setSelectedItem, menambah selectedItem utuh ke deps = langganan ulang tanpa henti
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [myOrgId, myDivision, periodeAktif, selectedItem?.programId]);

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    const handleOpenModal = (program) => {
        const prop = activeProposals[program.id];
        
        const combinedData = { 
            ...program, ...prop, 
            programName: program.namaKegiatan,
            programId: prop?.programId || program.id, 
            rktId: prop?.rktId || program.rktId || null, 
            status: prop?.status || 'DRAFT',
            rktBudgetLimit: program.estimasiBiaya || 0 
        };

        setSelectedItem(combinedData);

        const sourceData = prop?.id ? prop : program; 

        setFormData({
            description: prop?.description || program.deskripsi || '',
            dateMode: sourceData.dateMode || (sourceData.tglMulai && !sourceData.tglSelesai ? 'SINGLE' : 'TENTATIVE'),
            startDate: sourceData.tglMulai || sourceData.bulanTentatif || '', 
            endDate: sourceData.tglSelesai || '', 
            startTime: sourceData.jamMulai || '', 
            endTime: sourceData.jamSelesai || '',
            
            // [UPDATE] Ambil data series (termasuk lokasi per pertemuan)
            dateSeries: sourceData.jadwalSeries || [], 
            
            // [UPDATE] Ambil lokasi utama
            lokasi: sourceData.lokasi || '', 
            
            activityDate: sourceData.tglMulai || '', 
            projectOfficer: prop?.committee?.projectOfficer || '', 
            waPjKegiatan: prop?.committee?.waPjKegiatan || '',
            secretary: prop?.committee?.secretary || '', 
            treasurer: prop?.committee?.treasurer || '',
            budgetDetails: prop?.budgetDetails || [] 
        });

        // Setup Docs
        const rawDocs = prop?.documents || [];
        const normalizedDocs = rawDocs.map(d => ({
            label: d.label, type: d.type || 'Pendukung',
            currentFile: d.currentFile || (d.url ? { url: d.url, uploadedAt: d.uploadedAt, fileName: d.fileName } : null),
            history: d.history || [], pendingFile: null 
        }));
        if (normalizedDocs.length === 0) {
            normalizedDocs.push({ label: 'Proposal Kegiatan', type: 'PROPOSAL', history: [], currentFile: null });
        }
        setDocList(normalizedDocs);

        // Setup LPJ
        const rawLpjDocs = prop?.reporting?.documents || [];
        let normalizedLpjDocs = rawLpjDocs.map(d => ({
            label: d.label, type: d.type,
            currentFile: d.currentFile, history: d.history || [], pendingFile: null
        }));
        if (normalizedLpjDocs.length === 0) {
            normalizedLpjDocs = [
                { label: 'LPJ', type: 'LPJ_DOC', history: [], currentFile: null },
                { label: 'SPJ', type: 'SPJ_DOC', history: [], currentFile: null }
            ];
        }
        setLpjDocList(normalizedLpjDocs);
        setLpjForm({ realizedBudget: prop?.reporting?.realizedBudget ? formatRp(prop.reporting.realizedBudget) : '' });

        // Tab Logic
        if (['COMPLETED','WAITING_REVIEW','REVISION_LPJ','WAITING_KM_LPJ','REVISION_LPJ_EXTERNAL','DONE'].includes(prop?.status)) {
            setActiveTab('LPJ');
        } else if (['APPROVED','SUBMITTED_TO_CAMPUS'].includes(prop?.status)) {
            setActiveTab('DISPOSISI');
        } else {
            setActiveTab('PROPOSAL');
        }

        setIsRescheduling(false);
        setIsModalOpen(true);
    };

    const submitProposal = async (isDraft) => {
        if (!isDraft && sysConfig?.proposalLeadTime > 0) {
            const minDays = sysConfig.proposalLeadTime;
            const today = new Date();
            const startDate = new Date(formData.startDate);
            const diffTime = startDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < minDays) return showToast(`Gagal: Pengajuan minimal H-${minDays} hari sebelum kegiatan.`, "error");
        }
        
        if (!formData.description) return showToast("Deskripsi kegiatan wajib diisi!", "error");
        
        // --- 1. VALIDASI LOGIKA WAKTU ---
        if (formData.dateMode === 'SINGLE') {
            if (!formData.startDate) return showToast("Tanggal pelaksanaan wajib diisi!", "error");
            if (formData.startTime && formData.endTime && formData.endTime < formData.startTime) {
                return showToast("Jam selesai tidak boleh lebih awal dari jam mulai!", "error");
            }
        } else if (formData.dateMode === 'RANGE') {
            if (!formData.startDate || !formData.endDate) return showToast("Tanggal mulai dan selesai wajib diisi!", "error");
            if (formData.endDate < formData.startDate) return showToast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!", "error");
        } else if (formData.dateMode === 'SERIES') {
            if (!formData.dateSeries || formData.dateSeries.length === 0) return showToast("Jadwal runtutan minimal 1 hari!", "error");
            if (formData.dateSeries.some(s => !s.tgl)) return showToast("Ada tanggal yang kosong di jadwal runtutan!", "error");
        } else if (formData.dateMode === 'TENTATIVE') {
            if (!formData.startDate) return showToast("Estimasi bulan wajib diisi!", "error");
        }

        if (!isDraft) {
            if (!formData.projectOfficer) return showToast("Ketua Pelaksana wajib diisi!", "error");
            if (formData.budgetDetails.length === 0) return showToast("Rincian anggaran belum diisi!", "error");

            // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya RAB yang melebihi estimasi awal
            // hanya diberi window.confirm() yang bisa di-OK begitu saja, dan angka barunya tidak
            // pernah disinkron ke pagu org-wide -- jadi tracker anggaran (RktProgramList.jsx) bisa
            // menampilkan sisa pagu yang keliru. Di sini kita tegakkan HARD BLOCK terhadap pagu final
            // RKT org-wide (bukan cuma estimasi kegiatan ini sendiri), meniru persis logika
            // usedBudget/remainingBudget di RktProgramList.jsx.
            try {
                const rktDocId = `rkt_${myOrgId}_${periodeAktif.replace('/', '-')}`;
                const rktSnap = await getDoc(doc(db, 'rkt_submissions', rktDocId));
                const orgBudgetLimit = rktSnap.exists() ? (rktSnap.data().finalBudgetLimit || 0) : 0;

                if (orgBudgetLimit > 0) {
                    const validProgramIdCheck = selectedItem.programId || selectedItem.id;
                    const qOrgPrograms = query(collection(db, 'programs'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif));
                    const orgProgramsSnap = await getDocs(qOrgPrograms);
                    let otherProgramsUsedBudget = 0;
                    orgProgramsSnap.forEach(d => {
                        if (d.id === validProgramIdCheck) return; // Kegiatan ini sendiri dihitung terpisah di bawah (pakai nilai RAB baru)
                        const data = d.data();
                        if (data.statusPenanggalan === 'REJECTED_DAGRI') return;
                        otherProgramsUsedBudget += (data.estimasiBiaya || 0);
                    });

                    const projectedOrgTotal = otherProgramsUsedBudget + totalBudgetCalculated;
                    if (projectedOrgTotal > orgBudgetLimit) {
                        return showToast(`Gagal: Total RAB seluruh organisasi (${formatRp(projectedOrgTotal)}) akan melebihi Pagu Final RKT (${formatRp(orgBudgetLimit)}). Sisa pagu tidak cukup.`, "error");
                    }
                }
            } catch (e) {
                console.error("Gagal validasi pagu org-wide:", e);
            }

            const hasUploadedDoc = docList.some(d => d.currentFile || d.pendingFile);
            if (!hasUploadedDoc) return showToast("Wajib upload dokumen proposal!", "error");
        }
        
        // --- 2. FORMAT TAMPILAN & SORTING ---
        let dateDisplay = "-";
        let timestampSort = "";

        if (formData.dateMode === 'SINGLE') {
            dateDisplay = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            if(formData.startTime) dateDisplay += ` • ${formData.startTime}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'RANGE') {
            const d1 = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            const d2 = new Date(formData.endDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            dateDisplay = `${d1} s.d. ${d2}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'SERIES') {
            const sortedSeries = [...formData.dateSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
            const firstDate = new Date(sortedSeries[0].tgl).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            dateDisplay = `${sortedSeries.length} Pertemuan (Mulai: ${firstDate})`;
            timestampSort = sortedSeries[0].tgl;
        } else if (formData.dateMode === 'TENTATIVE') {
            const [y, m] = formData.startDate.split('-');
            if(y && m) dateDisplay = new Date(y, m-1).toLocaleString('id-ID', {month:'long', year:'numeric'});
            timestampSort = `${formData.startDate}-01`;
        }

        // --- 3. SANITASI DATA (Pembersihan Sampah Data) ---
        const cleanDateData = {
            dateMode: formData.dateMode,
            tglMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startDate : "",
            tglSelesai: formData.dateMode === 'RANGE' ? formData.endDate : "",
            jamMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startTime : "",
            jamSelesai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.endTime : "",
            bulanTentatif: formData.dateMode === 'TENTATIVE' ? formData.startDate : "",
            jadwalSeries: formData.dateMode === 'SERIES' ? formData.dateSeries : [],
            lokasi: formData.dateMode === 'SERIES' ? "" : (formData.lokasi || "")
        };

        setIsSubmitting(true);
        try {
            const validProgramId = selectedItem.programId || selectedItem.id;
            const proposalId = selectedItem.id && selectedItem.id.startsWith('act_') ? selectedItem.id : `act_${validProgramId}`;
            const folder = [periodeAktif.replace('/','-'), myOrgName, myDivision, selectedItem.programName, "Pengajuan"];
            
            const processedDocs = await Promise.all(docList.map(async (docItem) => {
                if (docItem.pendingFile) {
                    const url = await uploadToGoogleDrive(docItem.pendingFile, folder);
                    const newFileObj = { url, uploadedAt: new Date().toISOString(), fileName: docItem.pendingFile.name, uploadedBy: profil.namaTampilan };
                    let newHistory = docItem.history || [];
                    if (docItem.currentFile) newHistory.push({ ...docItem.currentFile, archivedAt: new Date().toISOString() });
                    return { label: docItem.label, type: docItem.type, currentFile: newFileObj, history: newHistory, pendingFile: null };
                }
                return { label: docItem.label, type: docItem.type, currentFile: docItem.currentFile, history: docItem.history || [] };
            }));

            let newStatus = isDraft ? 'DRAFT' : 'WAITING_INTERNAL';
            if (!isDraft) {
                if (selectedItem.status === 'REVISION_INTERNAL') newStatus = 'WAITING_INTERNAL';
                else if (selectedItem.status === 'REVISION_KM') newStatus = 'WAITING_KM'; 
            }

            let resetData = {};
            if (!isDraft) {
                 if (newStatus === 'WAITING_INTERNAL') {
                    resetData = { 'approvals.internal.ketua.status': 'WAITING', 'approvals.internal.sekjen.status': 'WAITING', 'approvals.internal.bendahara.status': 'WAITING' };
                } else if (newStatus === 'WAITING_KM') {
                    resetData = { 'approvalsKM.bem_dagri.status': 'WAITING', 'approvalsKM.bem_sekjen.status': 'WAITING', 'approvalsKM.bem_keu.status': 'WAITING', 'approvalsKM.dpm_banggar.status': 'WAITING' };
                }
            }

            // --- 4. SINKRONISASI KE DAGRI (programs) ---
            if (!isDraft) {
                const programUpdatePayload = {
                    projectOfficer: formData.projectOfficer || "",
                    waPjKegiatan: formData.waPjKegiatan || "",
                    description: formData.description || "",
                    // JIKA Dagri membuka gembok, kita push tanggal barunya ke Dagri dan kembalikan statusnya jadi WAITING
                    ...(selectedItem.isScheduleLocked === false && {
                        ...cleanDateData, // Masukkan data bersih
                        dateDisplay: dateDisplay,
                        timestampSort: timestampSort,
                        statusPenanggalan: 'WAITING_DAGRI'
                    })
                };
                // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya RAB detail (totalBudgetCalculated)
                // yang lebih besar dari estimasi awal RKT (selectedItem.rktBudgetLimit, berasal dari
                // programs.estimasiBiaya) tidak pernah ditulis balik ke sini -- tracker anggaran org-wide
                // (RktProgramList.jsx) jadi tidak pernah tahu RAB real sudah membengkak.
                if (totalBudgetCalculated !== (selectedItem.rktBudgetLimit || 0)) {
                    programUpdatePayload.estimasiBiaya = totalBudgetCalculated;
                }
                await updateDoc(doc(db, 'programs', validProgramId), programUpdatePayload);
            }

            // --- 5. EKSEKUSI SIMPAN PROPOSAL ---
            const rawPayload = {
                id: proposalId, programId: validProgramId, rktId: selectedItem.rktId || null, 
                orgId: myOrgId, orgName: myOrgName, divisionName: myDivision, periode: periodeAktif,
                activityName: selectedItem.programName,
                
                ...cleanDateData, // Masukkan data bersih ke proposal juga
                dateDisplay: dateDisplay, 
                description: formData.description || "", 
                
                committee: { projectOfficer: formData.projectOfficer, waPjKegiatan: formData.waPjKegiatan, secretary: formData.secretary, treasurer: formData.treasurer },
                wa_pj_kegiatan: formData.waPjKegiatan,
                budgetDetails: formData.budgetDetails,
                budgetRequested: totalBudgetCalculated, 

                documents: processedDocs,
                status: newStatus,
                lastUpdated: new Date().toISOString(),
                ...resetData
            };

            await setDoc(doc(db, 'activity_proposals', proposalId), cleanPayload(rawPayload), { merge: true });
            
            await updateDoc(doc(db, 'activity_proposals', proposalId), {
                history: arrayUnion({
                    action: isDraft ? 'DRAFT_SAVED' : 'SUBMIT_PROPOSAL',
                    actor: profil.namaTampilan, timestamp: new Date().toISOString(),
                    note: selectedItem.status === 'REVISION_KM' ? 'Mengirim perbaikan ke BEM/DPM.' : 'Mengirim pengajuan.'
                })
            });

            // PERBAIKAN (audit menyeluruh 2026-07-30): pengajuan proposal proker sebelumnya
            // tidak tercatat sama sekali di log aktivitas sistem (histori).
            if (!isDraft) {
                logActivity(`Mengajukan proposal kegiatan "${selectedItem.programName}" (${myDivision}, ${myOrgName})`)
                    .catch(err => console.error("Gagal mencatat log aktivitas:", err));
            }

            showToast(isDraft ? "Draft tersimpan" : "Pengajuan terkirim!");
            if (!isDraft) setIsModalOpen(false);

        } catch (e) {
            console.error("Submit Error:", e);
            showToast("Gagal: " + e.message, "error"); 
        } finally { setIsSubmitting(false); }
    };

    const submitLPJ = async () => {
        // 1. Validasi Input Dasar
        if (!lpjForm.realizedBudget) return showToast("Isi Realisasi Anggaran!", "error");
        
        // Cek apakah ada file yang diupload (baik file baru atau file lama yang dipertahankan)
        const hasFile = lpjDocList.some(d => d.currentFile || d.pendingFile);
        if (!hasFile) return showToast("Wajib upload dokumen LPJ/SPJ!", "error");

        setIsSubmitting(true);
        try {
            const proposalId = selectedItem.id;
            
            // Gunakan struktur folder yang rapi di Google Drive untuk LPJ
            const folder = [periodeAktif.replace('/','-'), myOrgName, myDivision, selectedItem.programName, "LPJ_Final"];

            // 2. Proses Upload Dokumen & Versioning
            const processedLpjDocs = await Promise.all(lpjDocList.map(async (docItem) => {
                // Jika panitia memilih file baru (Upload Baru / Revisi)
                if (docItem.pendingFile) {
                    const url = await uploadToGoogleDrive(docItem.pendingFile, folder);
                    
                    const newFileObj = { 
                        url, 
                        uploadedAt: new Date().toISOString(), 
                        fileName: docItem.pendingFile.name, 
                        uploadedBy: profil.namaTampilan 
                    };

                    // *** LOGIC VERSIONING ***
                    // Pindahkan file lama ke history (Arsip) agar tidak hilang
                    let newHistory = docItem.history || [];
                    if (docItem.currentFile) {
                        newHistory.push({ 
                            ...docItem.currentFile, 
                            archivedAt: new Date().toISOString() 
                        });
                    }

                    return { label: docItem.label, type: docItem.type, currentFile: newFileObj, history: newHistory, pendingFile: null };
                }
                
                // Jika tidak ada perubahan file pada item ini, kembalikan seperti semula
                return { label: docItem.label, type: docItem.type, currentFile: docItem.currentFile, history: docItem.history || [] };
            }));

            // 3. Tentukan Routing Status (Internal vs Eksternal)
            const isExternalRevision = selectedItem.status === 'REVISION_LPJ_EXTERNAL';
            
            // Jika ini perbaikan dari BEM/DPM, arahkan kembali ke BEM/DPM (WAITING_KM_LPJ).
            // Jika ini submit pertama kali ATAU revisi internal, arahkan status utama ke COMPLETED.
            const nextStatus = isExternalRevision ? 'WAITING_KM_LPJ' : 'COMPLETED'; 

            let resetData = {};
            if (isExternalRevision) {
                // Reset persetujuan BEM/DPM karena file baru saja direvisi
                resetData = { 
                    'approvalsKM.bem_dagri.status': 'WAITING', 
                    'approvalsKM.bem_sekjen.status': 'WAITING', 
                    'approvalsKM.bem_keu.status': 'WAITING', 
                    'approvalsKM.dpm_banggar.status': 'WAITING'
                };
            } else {
                // Set sub-status reporting ke WAITING_REVIEW (Masuk ke antrean Audit Internal Ketua/Sekjen Divisi)
                resetData = { 'reporting.status': 'WAITING_REVIEW' };
            }

            // 4. Eksekusi Simpan ke Firestore
            await updateDoc(doc(db, 'activity_proposals', proposalId), {
                'reporting.realizedBudget': parseRp(lpjForm.realizedBudget),
                'reporting.documents': processedLpjDocs, 
                ...resetData,
                status: nextStatus,
                history: arrayUnion({ 
                    action: 'LPJ_SUBMITTED', 
                    actor: profil.namaTampilan, 
                    timestamp: new Date().toISOString(), 
                    note: isExternalRevision ? 'Mengirim perbaikan LPJ ke BEM/DPM.' : 'Mengirim Laporan Akhir (LPJ) untuk Audit Internal.' 
                })
            });

            // PERBAIKAN (audit menyeluruh 2026-07-30): pengiriman LPJ sebelumnya tidak tercatat
            // sama sekali di log aktivitas sistem (histori).
            logActivity(`Mengirim LPJ kegiatan "${selectedItem.programName}" (${myDivision}, ${myOrgName})`)
                .catch(err => console.error("Gagal mencatat log aktivitas:", err));

            showToast("Laporan berhasil dikirim!");
            setIsModalOpen(false);
        } catch(e) {
            console.error("Error submit LPJ:", e);
            showToast("Gagal upload LPJ", "error"); 
        } finally { 
            setIsSubmitting(false); 
        }
    };

    // [UPDATED] Send Comment Function (Tanpa chatMsg state)
    const sendComment = async (textToSend) => {
        const message = textToSend; 
        if (!message || !message.trim()) return;

        // [LOGIC BARU] Kirim Nama Divisi sebagai 'Position'
        const newComment = {
            id: Date.now().toString(),
            text: message,
            sender: profil.namaTampilan,
            role: 'DIVISI', // Role system
            position: myDivision || 'Anggota Divisi', // [BARU] Tampilkan nama divisi (misal: 'KOMINFO')
            timestamp: new Date().toISOString()
        };

        // Optimistic Update
        setSelectedItem(prev => ({
            ...prev,
            comments: [...(prev.comments || []), newComment]
        }));

        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), { 
                comments: arrayUnion(newComment) 
            });
        } catch (e) { 
            console.error("Gagal kirim chat:", e);
            showToast("Gagal kirim pesan", "error");
        }
    };

    const submitScheduleOnly = async (isRescheduleMode = false) => {
        // --- 1. VALIDASI LOGIKA WAKTU (Anti Human-Error) ---
        if (formData.dateMode === 'SINGLE') {
            if (!formData.startDate) return showToast("Tanggal pelaksanaan wajib diisi!", "error");
            if (formData.startTime && formData.endTime && formData.endTime < formData.startTime) {
                return showToast("Jam selesai tidak boleh lebih awal dari jam mulai!", "error");
            }
        } else if (formData.dateMode === 'RANGE') {
            if (!formData.startDate || !formData.endDate) return showToast("Tanggal mulai dan selesai wajib diisi!", "error");
            if (formData.endDate < formData.startDate) return showToast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!", "error");
        } else if (formData.dateMode === 'SERIES') {
            if (!formData.dateSeries || formData.dateSeries.length === 0) return showToast("Jadwal runtutan minimal 1 hari!", "error");
            if (formData.dateSeries.some(s => !s.tgl)) return showToast("Ada tanggal yang kosong di jadwal runtutan!", "error");
        } else if (formData.dateMode === 'TENTATIVE') {
            if (!formData.startDate) return showToast("Estimasi bulan wajib diisi!", "error");
        }

        let alasanReschedule = "";
        if (isRescheduleMode) {
            alasanReschedule = prompt("Masukkan alasan perubahan jadwal (Misal: Pemateri berhalangan hadir):");
            if (!alasanReschedule) return; // Batal jika alasan kosong
        }

        // --- 2. FORMAT TAMPILAN & SORTING ---
        let dateDisplay = "-";
        let timestampSort = "";

        if (formData.dateMode === 'SINGLE') {
            dateDisplay = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            if(formData.startTime) dateDisplay += ` • ${formData.startTime}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'RANGE') {
            const d1 = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            const d2 = new Date(formData.endDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            dateDisplay = `${d1} s.d. ${d2}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'SERIES') {
            const sortedSeries = [...formData.dateSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
            const firstDate = new Date(sortedSeries[0].tgl).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            dateDisplay = `${sortedSeries.length} Pertemuan (Mulai: ${firstDate})`;
            timestampSort = sortedSeries[0].tgl;
        } else if (formData.dateMode === 'TENTATIVE') {
            const [y, m] = formData.startDate.split('-');
            if(y && m) dateDisplay = new Date(y, m-1).toLocaleString('id-ID', {month:'long', year:'numeric'});
            timestampSort = `${formData.startDate}-01`;
        }

        // --- 3. SANITASI DATA (Pembersihan Sampah Data) ---
        // Logika: Memaksa data yang tidak relevan dengan mode yang dipilih menjadi Kosong!
        const cleanDateData = {
            dateMode: formData.dateMode,
            tglMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startDate : "",
            tglSelesai: formData.dateMode === 'RANGE' ? formData.endDate : "",
            jamMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startTime : "",
            jamSelesai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.endTime : "",
            bulanTentatif: formData.dateMode === 'TENTATIVE' ? formData.startDate : "",
            jadwalSeries: formData.dateMode === 'SERIES' ? formData.dateSeries : [],
            lokasi: formData.dateMode === 'SERIES' ? "" : (formData.lokasi || "")
        };

        setIsSubmitting(true);
        try {
            const validProgramId = selectedItem.programId || selectedItem.id;
            const nextStatus = isRescheduleMode ? 'WAITING_RESCHEDULE_DAGRI' : 'WAITING_DAGRI';

            // --- EKSEKUSI UPDATE KE FIREBASE ---
            await updateDoc(doc(db, 'programs', validProgramId), {
                // [TAMBAHKAN 2 BARIS INI AGAR DAGRI BISA BACA SIAPA KETUANYA]
                projectOfficer: formData.projectOfficer || "",
                waPjKegiatan: formData.waPjKegiatan || "",
                
                ...cleanDateData, 
                dateDisplay: dateDisplay,
                timestampSort: timestampSort,
                statusPenanggalan: nextStatus, 
                isScheduleLocked: true, 
                ...(isRescheduleMode && { catatanReschedule: alasanReschedule })
            });

            showToast(isRescheduleMode ? "Pengajuan perubahan jadwal terkirim ke Dagri!" : "Pengajuan jadwal terkirim ke Dagri!");
            setIsModalOpen(false);
            setIsRescheduling(false);
        } catch (e) {
            console.error(e);
            showToast("Gagal mengirim jadwal", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEditable = !selectedItem?.status || ['DRAFT', 'REVISION_INTERNAL', 'REVISION_KM', 'REVISION_LPJ_EXTERNAL'].includes(selectedItem.status);
    const hasDisposition = ['APPROVED', 'COMPLETED', 'WAITING_KM_LPJ', 'REVISION_LPJ_EXTERNAL', 'DONE', 'SUBMITTED_TO_CAMPUS'].includes(selectedItem?.status);
    // Izinkan edit jika status APPROVED (sudah disposisi), atau sedang Revisi LPJ
    const isLpjEditable = ['APPROVED', 'SUBMITTED_TO_CAMPUS', 'COMPLETED', 'REVISION_LPJ', 'REVISION_LPJ_EXTERNAL'].includes(selectedItem?.status);
    const comments = selectedItem?.comments || [];
    const isDagriApproved = selectedItem?.statusPenanggalan === 'APPROVED_DAGRI';
    const canRequestReschedule = !selectedItem?.status || ['DRAFT', 'REVISION_INTERNAL', 'REVISION_KM'].includes(selectedItem.status);
    
    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    return (
        <div style={styles.container}>
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            <datalist id="memberOptionsList">{memberOptions.map((m) => <option key={m.id} value={m.name} />)}</datalist>
            <style dangerouslySetInnerHTML={{__html: `
                * { box-sizing: border-box; }
                body { overflow-x: hidden; width: 100%; margin: 0; }
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                
                /* 1. EFEK HOVER KARTU DI PC */
                @media (min-width: 1025px) {
                    div[style*="transition: all 0.3s"]:hover {
                        transform: translateY(-6px) !important;
                        box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1) !important;
                        border-color: #CBD5E1 !important;
                    }
                    div[style*="transition: all 0.3s"]:hover button {
                        background: #EFF6FF !important;
                        color: #2563EB !important;
                        border-color: #BFDBFE !important;
                    }
                }

                /* ======================================================== */
                /* 2. OPTIMASI TAMPILAN HP (TIDAK MEPET, TAPI TIDAK KEPOTONG) */
                /* ======================================================== */
                @media (max-width: 768px) {
                    /* --- A. Jarak Aman Layar HP --- */
                    div[style*="max-width: 1280"] {
                        padding: 24px 20px !important;
                    }
                    h1 { font-size: 1.6rem !important; }

                    /* --- B. Header & Statistik --- */
                    /* KUNCI PERBAIKAN: Gunakan :not(.mobile-header) agar tidak merusak layout AdminLayout */
                    header:not(.mobile-header) {
                        flex-direction: column !important;
                        gap: 20px !important;
                        margin-bottom: 24px !important;
                    }
                    header:not(.mobile-header) > div { width: 100% !important; }
                    
                    /* Kartu Statistik */
                    div[style*="max-width: 420"] {
                        max-width: 100% !important;
                        padding: 16px !important;
                        gap: 8px !important;
                    }
                    div[style*="max-width: 420"] > div > div:first-child {
                        font-size: 1.3rem !important;
                    }
                    div[style*="max-width: 420"] > div > div:last-child {
                        font-size: 0.65rem !important;
                        text-align: center;
                    }

                    /* --- C. Search & Filter (Lebar Penuh) --- */
                    div[style*="flex-wrap: wrap"][style*="gap: 16"] {
                        flex-direction: column !important;
                        align-items: stretch !important;
                        gap: 12px !important;
                    }
                    div[style*="flex: 1 1 280px"], div[style*="flex: 1 1 200px"] {
                        width: 100% !important;
                        flex: none !important;
                    }
                    div[style*="flex-wrap: wrap"] select { width: 100% !important; }

                    /* --- D. Kartu Proker --- */
                    div[style*="minmax(320px"] {
                        grid-template-columns: 1fr !important;
                        gap: 16px !important;
                    }
                    div[style*="padding: 24px"][style*="border-radius: 20px"] {
                        padding: 16px !important;
                    }

                    /* --- E. Trik Khusus Form & Modal --- */
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] {
                        grid-template-columns: 1fr 1fr !important;
                        gap: 12px !important;
                        padding-bottom: 12px;
                        border-bottom: 1px dashed #CBD5E1;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > input:first-child {
                        grid-column: 1 / -1;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > div {
                        grid-column: 1 / 2; text-align: left !important;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > button {
                        grid-column: 2 / 3; margin-left: auto;
                    }
                    div[style*="width: 20%"] > div:last-child { display: none; }
                    div[style*="maxWidth: 1000"] {
                        width: 100% !important; height: 100% !important; max-height: 100% !important; border-radius: 0 !important;
                    }
                    div[style*="padding: 24px"] { padding: 16px !important; }
                }
            `}} />

            <header style={styles.header}>
                <div style={styles.headerLeft}>
                    <div>
                        <div style={styles.breadcrumb}>Ruang Kerja Divisi • {periodeAktif}</div>
                        <h1 style={styles.pageTitle}>Program Kerja <span style={{color: '#2563EB'}}>{myDivision}</span></h1>
                        <div style={styles.orgBadge}>{myOrgName}</div>
                    </div>
                </div>

                <div style={styles.headerRight}>
                    <div style={styles.statCard}>
                        <div style={styles.statItem}>
                            <div style={styles.statValue}>{programs.length}</div>
                            <div style={styles.statLabel}>Total Proker</div>
                        </div>
                        <div style={styles.statDivider}></div>
                        <div style={styles.statItem}>
                            <div style={{...styles.statValue, color: '#D97706'}}>
                                {programs.filter(p => activeProposals[p.id]?.status !== 'DONE' && activeProposals[p.id]?.status).length}
                            </div>
                            <div style={styles.statLabel}>Sedang Proses</div>
                        </div>
                        <div style={styles.statDivider}></div>
                        <div style={styles.statItem}>
                            <div style={{...styles.statValue, color: '#16A34A'}}>
                                {programs.filter(p => activeProposals[p.id]?.status === 'DONE').length}
                            </div>
                            <div style={styles.statLabel}>Telah Selesai</div>
                        </div>
                    </div>
                </div>
            </header>

            <div style={styles.controlsArea}>
                <div style={styles.controlRow}>
                    <div style={styles.searchBar}>
                        <Search size={18} color="#94a3b8" style={{marginLeft: 16}}/>
                        <input placeholder="Cari kegiatan divisi..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={styles.searchInput} />
                    </div>
                    <div style={styles.filterGroup}>
                        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={styles.selectFilter}>
                            <option value="ALL">Semua Status Acara</option>
                            <option value="BELUM_MULAI">Belum Mulai</option>
                            <option value="ON_PROGRESS">Dalam Proses</option>
                            <option value="DONE">Selesai (LPJ ACC)</option>
                        </select>
                    </div>
                </div>
            </div>

            {filteredPrograms.length === 0 ? (
                <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>📂</div>
                    <h3 style={{color: '#1E293B', marginBottom: 8}}>Tidak Ada Kegiatan</h3>
                    <p style={{color: '#64748B', maxWidth: 400, margin: '0 auto'}}>Belum ada program kerja yang sesuai dengan pencarian atau filter status ini.</p>
                </div>
            ) : (
                <div style={styles.grid}>
                    {filteredPrograms.map(prog => {
                        const prop = activeProposals[prog.id];
                        const status = prop?.status || 'BELUM MULAI';
                        
                        const statusDagri = prog.statusPenanggalan || 'WAITING_DAGRI';
                        const isDagriApproved = statusDagri === 'APPROVED_DAGRI';
                        
                        return (
                            <div key={prog.id} style={{...styles.card, opacity: isDagriApproved ? 1 : 0.85}}>
                                <div style={styles.cardHeader}>
                                    <span style={styles.catBadge}>{prog.kategori}</span>
                                    
                                    {!isDagriApproved ? (
                                        <span style={{fontSize:'0.65rem', fontWeight:800, color:'#B45309', background:'#FEF3C7', padding:'4px 8px', borderRadius:6, display:'flex', alignItems:'center', gap:4, border:'1px solid #FDE68A'}}>
                                            <Lock size={12}/> MENUNGGU DAGRI
                                        </span>
                                    ) : (
                                        <span style={{fontSize:'0.7rem', fontWeight:700, background: status === 'BELUM MULAI' ? '#F1F5F9' : (status.includes('REVISION') ? '#FEF2F2' : (status === 'DONE' || status === 'APPROVED' ? '#F0FDF4' : '#EFF6FF')), color: status.includes('REVISION') ? '#DC2626' : (status === 'DONE' || status === 'APPROVED' ? '#16A34A' : '#2563EB'), padding: '4px 8px', borderRadius: 6}}>
                                            {status.replace(/_/g, ' ')}
                                        </span>
                                    )}
                                </div>
                                <h3 style={styles.cardTitle}>{prog.namaKegiatan}</h3>
                                <div style={styles.cardInfo}><Calendar size={14}/> {prog.dateDisplay}</div>
                                {prog.estimasiBiaya > 0 && <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:12}}>Pagu: {formatRp(prog.estimasiBiaya)}</div>}
                                
                                <button 
                                    onClick={() => handleOpenModal(prog)} 
                                    style={{
                                        ...styles.btnCard, 
                                        background: 'white',
                                        color: '#0F172A',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {status !== 'BELUM MULAI' ? 'Lihat Detail Acara' : 'Buka Pengajuan'} 
                                    <ChevronRight size={16}/>
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent}>
                        <div style={styles.modalHeader}>
                            <div><h2 style={styles.modalTitle}>{selectedItem.programName}</h2></div>
                            <button onClick={()=>setIsModalOpen(false)} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>
                        <div style={{padding:'0 24px'}}>
                            <StatusStepper 
                                status={selectedItem.status} 
                                reportingStatus={selectedItem.reporting?.status} // Tambahkan ini
                            />
                        </div>
                        
                        <div style={styles.tabContainer}>
                            <button onClick={()=>setActiveTab('PROPOSAL')} style={activeTab === 'PROPOSAL' ? styles.tabActive : styles.tab}>1. Dokumen Pengajuan</button>
                            <button onClick={()=>setActiveTab('DISPOSISI')} disabled={!hasDisposition} style={activeTab === 'DISPOSISI' ? styles.tabActive : (!hasDisposition ? styles.tabDisabled : styles.tab)}>
                                2. Disposisi {!hasDisposition && <Lock size={12}/>}
                            </button>
                            <button onClick={()=>setActiveTab('DISKUSI')} style={activeTab === 'DISKUSI' ? styles.tabActive : styles.tab}>
                                Diskusi {comments.length > 0 && <span style={styles.badge}>{comments.length}</span>}
                            </button>
                            <button onClick={()=>setActiveTab('LPJ')} disabled={!hasDisposition} style={activeTab === 'LPJ' ? styles.tabActive : (!hasDisposition ? styles.tabDisabled : styles.tab)}>
                                3. LPJ Akhir {!hasDisposition && <Lock size={12}/>}
                            </button>
                            <button onClick={()=>setActiveTab('HISTORY')} style={activeTab === 'HISTORY' ? styles.tabActive : styles.tab}>Riwayat</button>
                        </div>

                        <div style={styles.modalBody}>
                            {activeTab === 'PROPOSAL' && (
                                <div style={styles.fadeIn}>
                                    
                                    {/* --- SECTION 1: NOTIFIKASI & KONTEKS REVISI --- */}

                                    {/* 1. ALERT REVISI EKSTERNAL */}
                                    <ExternalFeedbackAlert history={selectedItem.history} status={selectedItem.status} />

                                    {/* 2. ALERT REVISI INTERNAL (Hanya muncul TEGAS jika status sedang REVISI) */}
                                    {(selectedItem.status === 'REVISION_INTERNAL' && !selectedItem.status.includes('LPJ')) && (
                                        <div style={styles.revisionBox}>
                                            <div style={{display:'flex', gap:12}}>
                                                <AlertTriangle size={24} color="#DC2626"/>
                                                <div>
                                                    <h4 style={{margin:0, color:'#991B1B', fontSize:'1rem'}}>Perbaikan Internal Diperlukan</h4>
                                                    <p style={{fontSize:'0.9rem', color:'#7F1D1D', margin:'4px 0'}}>
                                                        Proposal dikembalikan. Mohon perbaiki sesuai catatan di bawah ini.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* [UPDATED] 3. WIDGET RIWAYAT REVISI (SELALU MUNCUL JIKA ADA HISTORY) */}
                                    {/* Widget ini sekarang pintar: 
                                        - Jika tidak ada history revisi -> Tidak render apa-apa
                                        - Jika ada history revisi -> Render (Default terbuka jika status REVISION, tertutup jika WAITING/DRAFT) 
                                    */}
                                    <RevisionHistoryWidget history={selectedItem.history} currentStatus={selectedItem.status} />


                                    {/* --- SECTION 2: FORM INPUT DATA --- */}
                                    <div style={{display:'flex', gap: 24, flexDirection: 'column'}}>
                                        
                                        {/* Layout Grid: Kiri (Info) - Kanan (Budget) */}
                                        <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: 24}}>
                                            
                                            {/* KOLOM KIRI: INFORMASI KEGIATAN */}
                                            <div style={styles.formSection}>
                                                <h4 style={styles.sectionTitle}>Informasi Kegiatan</h4>
                                                
                                                {/* Deskripsi */}
                                                <div style={{marginBottom: 16}}>
                                                    <label style={styles.label}>Deskripsi Latar Belakang</label>
                                                    <textarea 
                                                        rows={4} 
                                                        style={styles.textarea} 
                                                        disabled={!isEditable} 
                                                        value={formData.description} 
                                                        onChange={e=>setFormData({...formData, description:e.target.value})}
                                                        placeholder="Jelaskan latar belakang, tujuan, dan gambaran umum kegiatan..."
                                                    />
                                                </div>
                                                
                                                {/* Struktur Panitia */}
                                                <div style={{marginTop: 20}}>
                                                    <label style={styles.label}>Susunan Kepanitiaan</label>
                                                    <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:12, fontStyle:'italic'}}>
                                                        *Ketik nama untuk mencari dari database anggota, atau ketik manual jika tidak ada.
                                                    </div>

                                                    <div style={{display:'flex', flexDirection:'column', gap:16}}>
                                                        
                                                        {/* Ketua Pelaksana */}
                                                        <div>
                                                            <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Ketua Pelaksana (Project Officer)</div>
                                                            <div style={{display:'flex', gap: 12}}>
                                                                <div style={{position:'relative', flex: 1.5}}>
                                                                    <UserCircle size={18} style={{position:'absolute', left:12, top:12, color:'#2563EB'}}/>
                                                                    <input 
                                                                        type="text" 
                                                                        list={formData.projectOfficer ? "memberOptionsList" : ""} 
                                                                        style={{...styles.input, paddingLeft:40}} 
                                                                        placeholder="Nama Ketua Pelaksana"
                                                                        disabled={!isEditable}
                                                                        value={formData.projectOfficer}
                                                                        onChange={e=>setFormData({...formData, projectOfficer:e.target.value})}
                                                                        autoComplete="off" 
                                                                    />
                                                                </div>
                                                                <div style={{flex: 1}}>
                                                                    <input 
                                                                        type="tel" 
                                                                        style={styles.input} 
                                                                        placeholder="WA PJ: 08..."
                                                                        disabled={!isEditable}
                                                                        value={formData.waPjKegiatan}
                                                                        onChange={e=>setFormData({...formData, waPjKegiatan:e.target.value})}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div style={{display:'flex', gap:16}}>
                                                            {/* Sekretaris */}
                                                            <div style={{flex:1}}>
                                                                <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Sekretaris</div>
                                                                <div style={{position:'relative'}}>
                                                                    <input 
                                                                        type="text" list={formData.secretary ? "memberOptionsList" : ""}
                                                                        style={{...styles.input}} 
                                                                        placeholder="Nama Sekretaris"
                                                                        disabled={!isEditable}
                                                                        value={formData.secretary}
                                                                        onChange={e=>setFormData({...formData, secretary:e.target.value})}
                                                                        autoComplete="off"
                                                                    />
                                                                </div>
                                                            </div>

                                                            {/* Bendahara */}
                                                            <div style={{flex:1}}>
                                                                <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Bendahara</div>
                                                                <div style={{position:'relative'}}>
                                                                    <input 
                                                                        type="text" list={formData.secretary ? "memberOptionsList" : ""}
                                                                        style={{...styles.input}} 
                                                                        placeholder="Nama Bendahara"
                                                                        disabled={!isEditable}
                                                                        value={formData.treasurer}
                                                                        onChange={e=>setFormData({...formData, treasurer:e.target.value})}
                                                                        autoComplete="off"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Komponen Jadwal Kompleks (Single/Range/Series) */}
                                                        <div style={{position: 'relative'}}>
                                                            <ScheduleInput 
                                                                data={formData}
                                                                // LOGIKA PENGUNCIAN YANG DIPERBAIKI:
                                                                disabled={
                                                                    // 1. Jika sedang klik "Ajukan Perubahan Jadwal", form TERBUKA
                                                                    isRescheduling ? false : 
                                                                    // 2. Jika Dagri "Buka Gembok" (misal ada revisi), form TERBUKA
                                                                    (selectedItem.isScheduleLocked === false) ? false : 
                                                                    // 3. Jika statusnya sudah di-ACC Dagri, form TERKUNCI (harus via tombol Reschedule)
                                                                    isDagriApproved ? true : 
                                                                    // 4. Jika sedang diajukan (WAITING_DAGRI) dan belum di-ACC, form TERKUNCI
                                                                    (selectedItem.statusPenanggalan === 'WAITING_DAGRI' || selectedItem.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI') ? true :
                                                                    // 5. Default jika baru buat (DRAFT / BELUM ADA STATUS): form TERBUKA
                                                                    false
                                                                } 
                                                                onChange={(newTimeData) => setFormData({ ...formData, ...newTimeData })}
                                                            />

                                                            {(isRescheduling || !isDagriApproved) && formData.dateMode !== 'TENTATIVE' && formData.startDate && (
                                                                <div style={{
                                                                    marginTop: 12, padding: '12px 16px', borderRadius: 8, fontSize: '0.85rem',
                                                                    background: checkConflict.status === 'SAFE' ? '#F0FDF4' : (checkConflict.status === 'HARD' ? '#FEF2F2' : '#FFFBEB'),
                                                                    border: `1px solid ${checkConflict.status === 'SAFE' ? '#BBF7D0' : (checkConflict.status === 'HARD' ? '#FECACA' : '#FDE68A')}`,
                                                                }}>
                                                                    <div style={{display:'flex', alignItems:'center', gap:8, fontWeight:700, color: checkConflict.status === 'SAFE' ? '#16A34A' : (checkConflict.status === 'HARD' ? '#DC2626' : '#D97706'), marginBottom: checkConflict.conflicts.length > 0 ? 8 : 0}}>
                                                                        {checkConflict.status === 'SAFE' ? <CheckCircle2 size={16}/> : <AlertTriangle size={16}/>}
                                                                        {checkConflict.status === 'SAFE' ? 'Radar: Jadwal Terlihat Kosong & Aman' : 'Radar: Terdeteksi Irisan Jadwal'}
                                                                    </div>
                                                                    
                                                                    {checkConflict.conflicts.length > 0 && (
                                                                        <ul style={{margin:0, paddingLeft:20, color: checkConflict.status === 'HARD' ? '#991B1B' : '#92400E', lineHeight:1.5}}>
                                                                            {checkConflict.conflicts.map((c, i) => (
                                                                                <li key={i}>
                                                                                    <strong>{c.nama}</strong> ({c.divisi}) - <em>{c.msg}</em>
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    )}
                                                                </div>
                                                            )}
                                                            
                                                            {/* Overlay Kunci Transparan & Tombol Reschedule */}
                                                            {isDagriApproved && selectedItem.isScheduleLocked !== false && (
                                                                <div style={{marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FEF2F2', padding: '10px 14px', borderRadius: 8, border: '1px solid #FECACA'}}>
                                                                    <div style={{fontSize: '0.8rem', color: '#991B1B', display: 'flex', alignItems: 'center', gap: 6}}>
                                                                        <Lock size={14}/> Tanggal telah disahkan Dagri.
                                                                    </div>
                                                                    
                                                                    {/* LOGIKA PENAMPILAN TOMBOL */}
                                                                    {selectedItem.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI' ? (
                                                                        <div style={{fontSize:'0.75rem', fontWeight:700, color:'#B45309'}}>⏳ Menunggu ACC Perubahan</div>
                                                                    ) : canRequestReschedule ? (
                                                                        // Jika masih Draft / Revisi, tampilkan tombol Reschedule
                                                                        !isRescheduling ? (
                                                                            <button 
                                                                                onClick={() => setIsRescheduling(true)} 
                                                                                style={{background: '#DC2626', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'}}
                                                                            >
                                                                                Ajukan Perubahan Jadwal
                                                                            </button>
                                                                        ) : (
                                                                            <button 
                                                                                onClick={() => setIsRescheduling(false)} 
                                                                                style={{background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA', padding: '6px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'}}
                                                                            >
                                                                                Batal Reschedule
                                                                            </button>
                                                                        )
                                                                    ) : (
                                                                        // Jika Sedang Verifikasi / Sudah ACC Proposal, sembunyikan tombol dan beri info
                                                                        <div style={{fontSize:'0.7rem', color:'#7F1D1D', fontStyle:'italic', maxWidth:'200px', textAlign:'right'}}>
                                                                            Tidak dapat diubah karena proposal sedang diproses / sudah disetujui. Hubungi Dagri untuk keadaan darurat.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {/* INFO JIKA DAGRI MEMBUKA GEMBOK MANUAL (Keadaan Istimewa) */}
                                                            {selectedItem.isScheduleLocked === false && (
                                                                <div style={{marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', background: '#FFFBEB', padding: '10px 14px', borderRadius: 8, border: '1px solid #FDE68A'}}>
                                                                    <Unlock size={16} color="#B45309"/>
                                                                    <div style={{fontSize: '0.8rem', color: '#92400E'}}>
                                                                        <strong>Akses Edit Dibuka Dagri!</strong> Silakan perbaiki tanggal kegiatan Anda.
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* KOLOM KANAN: RAB CALCULATOR */}
                                            <div>
                                                <BudgetInput 
                                                    items={formData.budgetDetails} 
                                                    onChange={(items) => setFormData({...formData, budgetDetails: items})} 
                                                    disabled={!isEditable} 
                                                    maxBudget={selectedItem.rktBudgetLimit} // Pass Limit RKT untuk validasi
                                                />
                                            </div>
                                        </div>

                                        {/* --- SECTION 3: DOKUMEN --- */}
                                        <div style={styles.section}>
                                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12}}>
                                                <div>
                                                    <h3 style={styles.sectionTitle}>Berkas Dokumen Proposal</h3>
                                                    <p style={{margin:0, fontSize:'0.8rem', color:'#64748B'}}>Upload dokumen pendukung (TOR, RAB Detail, Surat Permohonan) dalam format PDF.</p>
                                                </div>
                                                {isEditable && (
                                                    <button onClick={() => setDocList([...docList, { label: 'Dokumen Tambahan', type: 'Pendukung', history: [] }])} style={styles.btnAdd}>
                                                        <Plus size={14}/> Tambah File
                                                    </button>
                                                )}
                                            </div>

                                            {/* List Dokumen */}
                                            <div style={{display:'flex', flexDirection:'column', gap: 12}}>
                                                {docList.map((doc, i) => (
                                                    <DocumentItem 
                                                        key={i} 
                                                        doc={doc} 
                                                        index={i} 
                                                        isEditable={isEditable}
                                                        onLabelChange={(idx, newVal) => {
                                                            const newDocs = [...docList];
                                                            newDocs[idx].label = newVal;
                                                            setDocList(newDocs);
                                                        }}
                                                        onReplace={(idx, file) => {
                                                            // PERBAIKAN (audit menyeluruh 2026-07-30): validasi ukuran file
                                                            // SEBELUM diantrekan untuk upload (bukan setelah upload gagal/hang),
                                                            // konsisten dengan batas 10MB yang sudah dipakai RktPengajuan.jsx.
                                                            if (!isFileSizeOk(file)) {
                                                                showToast(`Ukuran file maksimal ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB!`, "error");
                                                                return;
                                                            }
                                                            const newDocs = [...docList];
                                                            newDocs[idx].pendingFile = file;
                                                            setDocList(newDocs);
                                                        }}
                                                        onCancelReplace={(idx) => {
                                                            const newDocs = [...docList]; 
                                                            newDocs[idx].pendingFile = null; 
                                                            setDocList(newDocs);
                                                        }}
                                                        onDelete={(idx) => {
                                                            const newDocs = [...docList]; 
                                                            newDocs.splice(idx, 1); 
                                                            setDocList(newDocs);
                                                        }}
                                                    />
                                                ))}
                                                {docList.length === 0 && (
                                                    <div style={{padding:20, textAlign:'center', border:'1px dashed #CBD5E1', borderRadius:12, color:'#94A3B8', fontSize:'0.9rem'}}>
                                                        Belum ada dokumen yang dilampirkan. Wajib upload minimal 1 dokumen utama.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- SECTION 4: ACTIONS (FOOTER) --- */}
                                    {isRescheduling && (
                                        <div style={{background: '#FFFBEB', border: '1px solid #FDE68A', padding: 16, borderRadius: 12, marginTop: 24}}>
                                            <div style={{display:'flex', gap:10, alignItems:'center', color:'#B45309', fontWeight:700, marginBottom:8}}>
                                                <AlertTriangle size={18}/> Mode Pengajuan Reschedule Jadwal
                                            </div>
                                            <p style={{fontSize:'0.85rem', color:'#92400E', margin:'0 0 12px 0'}}>
                                                Silakan ubah tanggal/lokasi di form atas, lalu klik tombol di bawah ini untuk meminta persetujuan ulang ke Dagri.
                                            </p>
                                            <button onClick={() => submitScheduleOnly(true)} disabled={isSubmitting} style={{...styles.btnPri, width: '100%', justifyContent: 'center', background: '#D97706'}}>
                                                {isSubmitting ? <Loader2 className="spin" size={16}/> : <Calendar size={16}/>} 
                                                Kirim Pengajuan Reschedule ke Dagri
                                            </button>
                                        </div>
                                    )}

                                    {/* TAMPILAN 2: BUKAN MODE RESCHEDULE (Alur Normal) */}
                                    {!isRescheduling && isEditable && (
                                        <div style={{...styles.actionRow, flexDirection: 'column', gap: 16}}>
                                            
                                            {/* 2A. JIKA JADWAL BELUM DI-ACC DAGRI (Tampilkan Peringatan & Tombol Khusus Jadwal) */}
                                            {!isDagriApproved && (
                                                <div style={{background: '#FFFBEB', border: '1px solid #FDE68A', padding: 16, borderRadius: 12}}>
                                                    <div style={{display:'flex', gap:10, alignItems:'center', color:'#B45309', fontWeight:700, marginBottom:8}}>
                                                        {selectedItem.isScheduleLocked === false ? <Unlock size={18}/> : <AlertTriangle size={18}/>} 
                                                        {selectedItem.isScheduleLocked === false ? 'Akses Edit Jadwal Terbuka' : 'Perhatian: Jadwal Belum Disahkan Dagri'}
                                                    </div>
                                                    
                                                    <p style={{fontSize:'0.85rem', color:'#92400E', margin:'0 0 12px 0'}}>
                                                        {selectedItem.isScheduleLocked === false 
                                                            ? "Kementerian Dalam Negeri telah membuka gembok akses. Silakan perbaiki tanggal/lokasi kegiatan Anda di atas, lalu kirim ulang."
                                                            : selectedItem.statusPenanggalan?.includes('WAITING') 
                                                                ? "Pengajuan jadwal Anda sedang diproses oleh Kementerian Dalam Negeri. Harap tunggu."
                                                                : "Anda tidak dapat mengajukan Proposal / RAB sebelum jadwal dan lokasi disahkan oleh Kementerian Dalam Negeri."
                                                        }
                                                    </p>

                                                    {/* LOGIKA BARU: Tampilkan tombol JIKA belum waiting, ATAU JIKA gembok sengaja dibuka oleh Dagri */}
                                                    {(!selectedItem.statusPenanggalan?.includes('WAITING') || selectedItem.isScheduleLocked === false) && (
                                                        <button onClick={() => submitScheduleOnly(false)} disabled={isSubmitting} style={{...styles.btnPri, width: '100%', justifyContent: 'center'}}>
                                                            {isSubmitting ? <Loader2 className="spin" size={16}/> : <Calendar size={16}/>} 
                                                            {selectedItem.isScheduleLocked === false ? 'Kirim Perbaikan Jadwal ke Dagri' : 'Kirim Pengajuan Jadwal ke Dagri'}
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            {/* 2B. JIKA JADWAL SUDAH DI-ACC DAGRI (Tampilkan Tombol Proposal Normal) */}
                                            {isDagriApproved && (
                                                <div style={{display: 'flex', gap: 12, width: '100%'}}>
                                                    <button onClick={()=>submitProposal(true)} disabled={isSubmitting} style={{...styles.btnSec, flex: 1, justifyContent: 'center'}}>
                                                        <Archive size={16}/> Simpan Draft Proposal
                                                    </button>
                                                    <button onClick={()=>submitProposal(false)} disabled={isSubmitting} style={{...styles.btnPri, flex: 2, justifyContent: 'center'}}>
                                                        {isSubmitting ? <Loader2 className="spin" size={16}/> : <Send size={16}/>} 
                                                        {selectedItem.status?.includes('REVISION') ? 'Kirim Perbaikan Proposal' : 'Ajukan Proposal Sekarang'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'DISPOSISI' && (
                                <div style={styles.fadeIn}>
                                    
                                    {/* Banner Sukses Besar */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #166534 0%, #15803d 100%)', 
                                        borderRadius: 16, 
                                        padding: 32, 
                                        color: 'white', 
                                        marginBottom: 32,
                                        boxShadow: '0 10px 25px -5px rgba(22, 101, 52, 0.4)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                                    }}>
                                        <div>
                                            <h2 style={{margin:0, fontSize:'1.8rem', fontWeight:800}}>Proposal Disetujui!</h2>
                                            <p style={{margin:'8px 0 0', opacity: 0.9, fontSize:'1rem', maxWidth: 500}}>
                                                Selamat! Kegiatan <strong>"{selectedItem.programName}"</strong> telah lolos verifikasi penuh. Silakan unduh dokumen legalitas dan dana di bawah ini.
                                            </p>
                                        </div>
                                        <div style={{background:'rgba(255,255,255,0.2)', borderRadius:'50%', padding:16}}>
                                            <CheckCircle2 size={48} color="white"/>
                                        </div>
                                    </div>

                                    <h3 style={styles.sectionTitle}>Dokumen Resmi (Siap Unduh)</h3>
                                    
                                    {/* Grid Dokumen */}
                                    <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 20}}>
                                        {selectedItem.dispositionDocuments?.map((doc, i) => (
                                            <DispositionCard key={i} doc={doc} />
                                        ))}
                                        
                                        {/* Fallback jika tidak ada dokumen */}
                                        {(!selectedItem.dispositionDocuments || selectedItem.dispositionDocuments.length === 0) && (
                                            <div style={{gridColumn: '1 / -1', textAlign:'center', padding: 40, background:'#F8FAFC', borderRadius:12, border:'1px dashed #CBD5E1', color:'#64748B'}}>
                                                <Loader2 size={32} className="spin" style={{marginBottom:12}}/>
                                                <div>Dokumen sedang disiapkan oleh Sekretaris Jenderal...</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Panduan SOP (BARU) */}
                                    <NextStepGuide />

                                </div>
                            )}

                            {activeTab === 'LPJ' && (
                                <div style={styles.splitView}>
                                    
                                    {/* KOLOM KIRI: Data Referensi (Read Only) */}
                                    <div style={styles.splitLeft}>
                                        <div style={styles.splitHeader}><ShieldCheck size={16}/> Data Acuan (Disetujui)</div>
                                        
                                        <div style={{marginBottom: 20}}>
                                            <label style={styles.labelMini}>Nama Program</label>
                                            <div style={{fontWeight:600, color:'#334155'}}>{selectedItem.programName}</div>
                                        </div>

                                        <div style={{marginBottom: 20}}>
                                            <label style={styles.labelMini}>Tanggal Pelaksanaan</label>
                                            <div style={{fontWeight:600, color:'#334155'}}>{selectedItem.dateDisplay}</div>
                                        </div>

                                        <label style={styles.labelMini}>Dokumen Proposal Final</label>
                                        <div style={{display:'flex', flexDirection:'column', gap:8}}>
                                            {docList.map((d, i) => d.currentFile && (
                                                <a key={i} href={safeHref(d.currentFile.url)} target="_blank" rel="noreferrer" style={styles.miniDocLink}>
                                                    <FileCheck size={14} color="#2563EB"/> 
                                                    <span style={{flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{d.label}</span>
                                                    <Eye size={12} color="#94A3B8"/>
                                                </a>
                                            ))}
                                        </div>
                                    </div>

                                    {/* KOLOM KANAN: Form LPJ */}
                                    <div style={styles.splitRight}>
                                        <div style={styles.splitHeader}><Archive size={16}/> Laporan Pertanggungjawaban</div>
                                        
                                        {/* ALERT STATUS LPJ: Jika Ditolak Eksternal */}
                                        {selectedItem.status === 'REVISION_LPJ_EXTERNAL' && (
                                            <div style={{background:'#FEF2F2', border:'1px solid #FECACA', padding:16, borderRadius:12, marginBottom:20}}>
                                                <div style={{display:'flex', gap:10, alignItems:'center', color:'#991B1B', fontWeight:700, marginBottom:4}}><AlertTriangle size={18}/> Ditolak Eksternal</div>
                                                <p style={{fontSize:'0.85rem', color:'#7F1D1D', margin:0}}>LPJ dikembalikan oleh BEM/DPM. Silakan perbaiki data di bawah ini.</p>
                                            </div>
                                        )}
                                        
                                        {/* ALERT STATUS LPJ: Jika Ditolak Internal */}
                                        {/* Logic: Jika status Revision LPJ, atau reporting statusnya revisi */}
                                        {(selectedItem.status === 'REVISION_LPJ' || selectedItem.reporting?.status === 'REVISION_LPJ') && (
                                            <div style={{background:'#FEF2F2', border:'1px solid #FECACA', padding:16, borderRadius:12, marginBottom:20}}>
                                                <div style={{display:'flex', gap:10, alignItems:'center', color:'#991B1B', fontWeight:700, marginBottom:4}}><AlertTriangle size={18}/> Revisi Internal</div>
                                                <p style={{fontSize:'0.85rem', color:'#7F1D1D', margin:0}}>LPJ dikembalikan oleh verifikator internal. Cek catatan di bawah.</p>
                                            </div>
                                        )}

                                        {/* [UPDATED] WIDGET RIWAYAT REVISI (Selalu dipanggil, dia handle visibility sendiri) */}
                                        <RevisionHistoryWidget history={selectedItem.history} currentStatus={selectedItem.status} />
                                        
                                        {/* COMPONENT FINANCIAL DASHBOARD */}
                                        {(selectedItem.status !== 'DONE' && selectedItem.status !== 'WAITING_KM_LPJ') ? (
                                            // Mode Edit/Input
                                            <BudgetRealizationSummary 
                                                approved={selectedItem.budgetRequested} 
                                                realizedStr={lpjForm.realizedBudget}
                                                onChange={e => setLpjForm({...lpjForm, realizedBudget: formatRp(e.target.value.replace(/\D/g, ''))})}
                                                disabled={!isLpjEditable}
                                            />
                                        ) : (
                                            // Mode View Only (Jika sudah selesai/waiting)
                                            <div style={{background:'#F8FAFC', padding:16, borderRadius:12, border:'1px solid #E2E8F0', marginBottom:24}}>
                                                <label style={styles.label}>Total Realisasi Dana</label>
                                                <div style={{fontSize:'1.5rem', fontWeight:800, color:'#0F172A'}}>{lpjForm.realizedBudget}</div>
                                                <div style={{fontSize:'0.8rem', color:'#64748B'}}>dari Pagu {formatRp(selectedItem.budgetRequested)}</div>
                                            </div>
                                        )}

                                        {/* DOKUMEN UPLOAD */}
                                        <div style={{marginTop:16}}>
                                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12}}>
                                                <label style={styles.label}>Kelengkapan Dokumen</label>
                                                {isLpjEditable && (
                                                    <button onClick={() => setLpjDocList([...lpjDocList, { label: 'Dokumen Tambahan', type: 'Lampiran', history: [] }])} style={{fontSize:'0.75rem', color:'#2563EB', background:'none', border:'none', cursor:'pointer', fontWeight:700}}>+ Tambah File</button>
                                                )}
                                            </div>
                                            
                                            <div style={{marginBottom:16, display:'flex', flexDirection:'column', gap: 12}}>
                                                {lpjDocList.map((doc, i) => (
                                                    <DocumentItem key={i} doc={doc} index={i} isEditable={isLpjEditable}
                                                        onLabelChange={(idx, newVal) => {
                                                            const newDocs = [...lpjDocList];
                                                            newDocs[idx].label = newVal;
                                                            setLpjDocList(newDocs);
                                                        }}
                                                        onReplace={(idx, file) => {
                                                            // PERBAIKAN (audit menyeluruh 2026-07-30): scan LPJ/SPJ sering berukuran
                                                            // besar -- validasi 10MB SEBELUM diantrekan, sama seperti proposal di atas.
                                                            if (!isFileSizeOk(file)) {
                                                                showToast(`Ukuran file maksimal ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB!`, "error");
                                                                return;
                                                            }
                                                            const newDocs = [...lpjDocList]; newDocs[idx].pendingFile = file; setLpjDocList(newDocs);
                                                        }}
                                                        onCancelReplace={(idx) => {const newDocs = [...lpjDocList]; newDocs[idx].pendingFile = null; setLpjDocList(newDocs);}}
                                                        onDelete={(idx) => {const newDocs = [...lpjDocList]; newDocs.splice(idx, 1); setLpjDocList(newDocs);}}
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        {/* ACTION BUTTONS LPJ */}
                                        <div style={{marginTop:24}}>
                                            {/* KONDISI 1: Menunggu Review Eksternal (BEM/DPM) */}
                                            {selectedItem.status === 'WAITING_KM_LPJ' ? (
                                                <div style={{background:'#FFF7ED', border:'1px solid #FDBA74', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#9A3412', fontWeight:700, marginBottom:4}}><Clock size={18}/> Menunggu Audit Eksternal</div>
                                                    <p style={{fontSize:'0.85rem', color:'#C2410C', margin:0}}>LPJ sedang diperiksa oleh BEM Pusat & DPM.</p>
                                                </div>
                                            
                                            // KONDISI 2: Menunggu Review Internal (Ketua/Sekjen Divisi sendiri)
                                            ) : selectedItem.reporting?.status === 'WAITING_REVIEW' ? (
                                                <div style={{background:'#EFF6FF', border:'1px solid #BFDBFE', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#1E40AF', fontWeight:700, marginBottom:4}}><Clock size={18}/> Menunggu Audit Internal</div>
                                                    <p style={{fontSize:'0.85rem', color:'#1E3A8A', margin:0}}>LPJ sedang diperiksa oleh Ketua/Sekjen Internal.</p>
                                                </div>

                                            // KONDISI 3: Selesai (DONE)
                                            ) : selectedItem.status === 'DONE' ? (
                                                <div style={{background:'#F0FDF4', border:'1px solid #BBF7D0', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#15803D', fontWeight:700}}><CheckCircle2 size={18}/> LPJ Diterima</div>
                                                    <p style={{fontSize:'0.85rem', color:'#166534', margin:'4px 0 0'}}>Seluruh proses administrasi dinyatakan selesai.</p>
                                                </div>

                                            // KONDISI 4: Bisa Edit (APPROVED / REVISI / DRAFT LPJ)
                                            ) : isLpjEditable ? (
                                                <button onClick={submitLPJ} disabled={isSubmitting} style={styles.btnFull}>
                                                    {isSubmitting ? <Loader2 className="spin" size={18}/> : <Send size={18}/>} 
                                                    {selectedItem.status?.includes('REVISION') ? ' Kirim Perbaikan LPJ' : ' Kirim Laporan Akhir'}
                                                </button>
                                            
                                            // KONDISI 5: Default Fallback (Tidak bisa edit)
                                            ) : (
                                                <div style={{textAlign:'center', color:'#64748B', fontSize:'0.9rem', fontStyle:'italic'}}>
                                                    Status dokumen belum memungkinkan untuk upload LPJ.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'DISKUSI' && (
                                <ChatInterface 
                                    comments={comments} 
                                    onSend={(text) => sendComment(text)} 
                                />
                            )}

                            {activeTab === 'HISTORY' && (
                                <div style={{paddingTop: 8}}>
                                    <div style={{marginBottom: 24, padding: '0 8px'}}>
                                        <h3 style={{margin:'0 0 4px', fontSize:'1.1rem', color:'#1E293B'}}>Jejak Aktivitas</h3>
                                        <p style={{margin:0, fontSize:'0.85rem', color:'#64748B'}}>Rekam jejak seluruh proses verifikasi dan perubahan dokumen.</p>
                                    </div>

                                    <div style={styles.historyList}>
                                        {(!selectedItem.history || selectedItem.history.length === 0) ? (
                                            <div style={styles.chatEmpty}>Belum ada riwayat aktivitas.</div>
                                        ) : (
                                            selectedItem.history
                                                .slice()
                                                .reverse() // Urutkan dari yang terbaru di atas
                                                .map((log, i, arr) => (
                                                    <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                                ))
                                        )}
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

// --- STYLES (Clean & Consistent) ---
const styles = {
    container: { fontFamily: '"Plus Jakarta Sans", sans-serif', padding: '32px', maxWidth: 1280, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    header: { marginBottom: 32 },
    title: { fontSize: '1.8rem', fontWeight: 800, margin: 0 },
    subtitle: { color: '#64748B', margin: '4px 0 0' },

    headerLeft: { display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
    breadcrumb: { fontSize: '0.85rem', color: '#2563EB', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' },
    pageTitle: { fontSize: '2rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.5px' },
    orgBadge: { display: 'inline-block', marginTop: 8, fontSize: '0.9rem', background: '#E2E8F0', color: '#334155', padding: '4px 12px', borderRadius: 20, fontWeight: 600 },
    
    headerRight: { flex: '1 1 300px', display: 'flex', justifyContent: 'flex-end' },
    statCard: { 
        display: 'flex', 
        background: 'white', 
        border: '1px solid #E2E8F0', 
        borderRadius: 20, // Samakan lengkungan dengan kartu
        padding: '20px 28px', // Ruang napas diperbesar
        gap: 24, // Jarak antar angka diperlebar
        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', 
        width: '100%', 
        maxWidth: 420, // Beri sedikit ekstra lebar
        justifyContent: 'space-between' 
    },
    statItem: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
    statValue: { fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' },
    statLabel: { fontSize: '0.75rem', color: '#64748B', fontWeight: 600, marginTop: 4 },
    statDivider: { width: 1, background: '#E2E8F0' },

    controlsArea: { display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 },
    controlRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
    searchBar: { flex: '1 1 280px', display: 'flex', alignItems: 'center', background: 'white', border: `1px solid #E2E8F0`, borderRadius: 12, boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' },
    searchInput: { border: 'none', padding: '14px 12px', outline: 'none', width: '100%', fontSize: '0.95rem', borderRadius: 12, background: 'transparent' },
    filterGroup: { display: 'flex', gap: 12, flexWrap: 'wrap', flex: '1 1 200px', justifyContent: 'flex-end' },
    selectFilter: { padding: '0 16px', height: 48, borderRadius: 12, border: `1px solid #E2E8F0`, background: 'white', fontSize: '0.95rem', cursor: 'pointer', outline: 'none', fontWeight: 600, color: '#334155', flex: '1 1 100%' },
    emptyState: { textAlign: 'center', padding: '80px 20px', background: 'white', borderRadius: 24, border: '1px dashed #CBD5E1' },
    emptyIcon: { fontSize: '4rem', marginBottom: 20 },
    
    // Grid Card Responsif (Otomatis turun ke bawah di HP)
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }, // Gap diperbesar jadi 24
    
    card: { 
        background: 'white', 
        borderRadius: 20, // Sudut lebih melengkung manis
        border: '1px solid #E2E8F0', 
        padding: 24, // Ruang dalam (napas) diperbesar
        display: 'flex', 
        flexDirection: 'column', 
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', // Animasi lebih halus
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', // Bayangan dasar lembut
        cursor: 'default' // Tambahkan ini agar siap untuk hover effect di CSS nanti
    },
    cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: 12, alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 },
    catBadge: { fontSize: '0.7rem', fontWeight: 700, background: '#F1F5F9', padding: '4px 8px', borderRadius: 6 },
    cardTitle: { fontSize: '1.1rem', fontWeight: 700, margin: '0 0 8px', lineHeight: 1.4 },
    cardInfo: { fontSize: '0.85rem', color: '#64748B', marginBottom: 16 },
    btnCard: { 
        marginTop: 'auto', 
        width: '100%', 
        background: '#F8FAFC', // Ubah latar jadi abu-abu super muda
        border: '1px solid #E2E8F0', // Border lebih soft
        padding: '12px', // Padding diperbesar agar nyaman diklik
        borderRadius: 12, 
        cursor: 'pointer', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        gap: 8,
        fontWeight: 600,
        transition: '0.2s'
    },
    
    // Modal Styles
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: 'white', width: '90%', maxWidth: 1000, maxHeight: '90vh', borderRadius: 20, display: 'flex', flexDirection: 'column', boxShadow:'0 20px 25px -5px rgba(0,0,0,0.1)' },
    modalHeader: { padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalTitle: { margin: 0, fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.3, paddingRight: 16 },
    closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', flexShrink: 0 },
    modalBody: { padding: 24, overflowY: 'auto', flex: 1, overflowX: 'hidden' },
    
    // Stepper
    stepperContainer: { display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: 20 },
    stepperLine: { position: 'absolute', top: 12, left: 0, right: 0, height: 2, background: '#E2E8F0', zIndex: 0 },
    stepItem: { position: 'relative', zIndex: 1, textAlign: 'center', width: '20%' },
    stepDot: { width: 24, height: 24, borderRadius: '50%', margin: '0 auto 8px', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 },
    stepLabel: { fontSize: '0.75rem' },

    // Tabs - Diperbaiki dengan flex-wrap agar tidak sesak di mobile
    tabContainer: { display: 'flex', padding: '0 16px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 4, flexWrap: 'wrap' },
    tab: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', outline: 'none', transition: 'all 0.2s ease', flex: '1 1 auto', textAlign: 'center', fontSize: '0.85rem' },
    tabActive: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid #2563EB', color: '#2563EB', fontWeight: 700, cursor: 'pointer', outline: 'none', flex: '1 1 auto', textAlign: 'center', fontSize: '0.85rem' },
    tabDisabled: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: '#CBD5E1', cursor: 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, outline: 'none', flex: '1 1 auto', fontSize: '0.85rem' },
    badge: { background: '#EF4444', color: '#FFF', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, marginLeft: 6 },
    
    // Forms & Inputs
    formSection: { background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: 16 },
    sectionTitle: { fontSize: '0.9rem', fontWeight: 700, margin: '0 0 12px', color: '#334155' },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 6, color: '#334155' },
    input: { width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem', boxSizing: 'border-box' },
    inputSmall: { padding: '8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.85rem', boxSizing: 'border-box' },
    textarea: { width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem', fontFamily: 'inherit', boxSizing: 'border-box' },
    
    // Doc Items
    docCard: { background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 16, marginBottom: 12 },
    docIcon: { background: '#F1F5F9', padding: 12, borderRadius: 12, height:'fit-content' },
    docName: { fontWeight: 700, fontSize: '0.95rem', color: '#1E293B', wordBreak: 'break-word' },
    docMeta: { fontSize: '0.8rem', color: '#64748B', marginTop: 4, wordBreak: 'break-word' },
    versionBadge: { background: '#FEF3C7', color: '#D97706', fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, fontWeight: 700, marginLeft: 8 },
    
    // Buttons Small
    btnSmall: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#EFF6FF', color: '#2563EB', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none', justifyContent: 'center', flex: '1 1 auto' },
    btnSmallAction: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F1F5F9', color: '#0F172A', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: '1px solid #CBD5E1', justifyContent: 'center', flex: '1 1 auto' },
    btnSmallRed: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#FEF2F2', color: '#DC2626', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, border: 'none', cursor: 'pointer', textDecoration: 'none', justifyContent: 'center', flex: '1 1 auto' },
    iconBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' },
    iconBtnDelete: { background: '#FEF2F2', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer', color: '#DC2626' },
    btnAdd: { display: 'flex', alignItems: 'center', gap: 6, background: '#EFF6FF', color: '#2563EB', border: 'none', padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' },

    // History Dropdown
    historyDropdown: { marginTop: 12, paddingTop: 12, borderTop: '1px dashed #E2E8F0', paddingLeft: 12 },
    histTitle: { fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: 8 },
    histItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', fontSize: '0.85rem', marginBottom: 8, color: '#475569', gap: 8, flexWrap: 'wrap' },
    
    // Actions
    actionRow: { display: 'flex', gap: 12, marginTop: 24, paddingTop: 16, borderTop: '1px solid #F1F5F9', flexWrap: 'wrap' },
    btnPri: { display: 'inline-flex', alignItems: 'center', gap: 8, background: '#2563EB', color: 'white', border: 'none', padding: '12px 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', fontSize: '0.9rem', transition: '0.2s', flex: '1 1 auto' },
    btnSec: { display: 'inline-flex', alignItems: 'center', gap: 8, background: 'white', color: '#475569', border: '1px solid #CBD5E1', padding: '12px 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', fontSize: '0.9rem', transition: '0.2s', flex: '1 1 auto' },

    // LPJ Split View - Ditambahkan flex-wrap agar menumpuk di mobile
    splitView: { display: 'flex', gap: 24, height: '100%', flexWrap: 'wrap' },
    splitLeft: { flex: '1 1 300px', background: '#F8FAFC', padding: 20, borderRadius: 16, border: '1px solid #E2E8F0' },
    splitRight: { flex: '2 1 400px' },
    splitHeader: { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 16, color: '#334155', borderBottom: '1px solid #E2E8F0', paddingBottom: 12 },
    labelMini: { fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 },
    valueBig: { fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' },
    miniDocLink: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px', background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: '0.85rem', textDecoration: 'none', color: '#2563EB', fontWeight: 600 },
    btnFull: { width: '100%', padding: '14px', background: '#2563EB', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', marginTop: 16 },

    // Chat
    chatContainer: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: '400px', background:'#FFF' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: '16px 20px', background: '#f0f2f5', border: '1px solid #E2E8F0', borderBottom: 'none', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
    chatFooter: { padding: '12px 16px', border: '1px solid #E2E8F0', borderTop: 'none', background: '#FFF', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
    quickReplyChip: { padding: '6px 12px', borderRadius: 20, border: '1px solid #E2E8F0', background: '#FFF', color: '#64748B', fontSize: '0.75rem', cursor: 'pointer', whiteSpace: 'nowrap' },
    chatInputArea: { display: 'flex', gap: 10, alignItems: 'flex-end', marginTop: 8 },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', background: '#F8FAFC', resize: 'none', outline: 'none', maxHeight: '100px', fontFamily: 'inherit', boxSizing: 'border-box' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    chatEmpty: { textAlign: 'center', color: '#94A3B8', fontSize: '0.9rem', marginTop: 80, opacity: 0.8 },

    // History Log
    historyList: { display: 'flex', flexDirection: 'column', gap: 16 },

    // Alerts
    revisionBox: { background: '#FEF2F2', border: '1px solid #FECACA', padding: 16, borderRadius: 12, marginBottom: 24 },
    successBox: { background: '#F0FDF4', border: '1px solid #BBF7D0', padding: 20, borderRadius: 12, marginBottom: 24, display: 'flex', gap: 16, alignItems: 'center' },
    infoBox: { background: '#EFF6FF', padding: 12, borderRadius: 8, fontSize: '0.85rem', color: '#1E40AF', border: '1px dashed #BFDBFE' },
    dispCard: { display: 'flex', gap: 16, alignItems: 'center', padding: 16, background: '#FFF', border: '1px solid #BBF7D0', borderRadius: 12, textDecoration: 'none', marginBottom: 12 },
    
    fadeIn: { animation: 'fadeIn 0.3s ease-out' }
};

export default ProkerDivisi;