// Komponen pendukung untuk ProkerDivisi.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { DollarSign, FileText, AlertCircle, CheckCircle2, Send, XCircle, Trash2, UploadCloud, AlertTriangle, MapPin, Archive, Plus, FileCheck, Download, History, Clock, MessageSquare, ChevronDown, ChevronUp, FileClock, ShieldCheck, Eye, UserCircle, Info } from 'lucide-react';
import { styles } from './ProkerDivisi.styles';

export const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);

// --- COMPONENTS KECIL ---



// [UPDATED] Budget Input dengan Layout Grid yang Stabil
export const BudgetInput = ({ items, onChange, disabled, maxBudget }) => {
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
                        <input maxLength={300} 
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
                            <button aria-label="Hapus" onClick={() => handleRemove(i)} style={{...styles.iconBtnDelete, display:'flex', alignItems:'center', justifyContent:'center'}}>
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

export const ScheduleInput = ({ data, onChange, disabled }) => {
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
                                    {!disabled && <button aria-label="Hapus" onClick={()=>removeSeriesRow(idx)} style={{...styles.iconBtnDelete, marginLeft: 'auto'}}><Trash2 size={16}/></button>}
                                </div>
                                {/* Input Lokasi Per Series */}
                                <div style={{display:'flex', alignItems:'center', gap:8, background: '#F1F5F9', padding: '0 10px', borderRadius: 6}}>
                                    <MapPin size={14} color="#64748B"/>
                                    <input maxLength={300} 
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
                        <input maxLength={300} 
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

export const StatusStepper = ({ status, reportingStatus }) => {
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
export const DateSeparator = ({ date }) => (
    <div style={{display:'flex', justifyContent:'center', margin: '24px 0 12px'}}>
        <span style={{background:'#E2E8F0', padding:'4px 12px', borderRadius:20, fontSize:'0.7rem', color:'#64748B', fontWeight:600}}>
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

export const DocumentItem = ({ doc, index, isEditable, onReplace, onDelete, onCancelReplace, onLabelChange }) => {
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
                                <input maxLength={300} 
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
                                    <button aria-label="Hapus" onClick={() => onDelete(index)} style={styles.iconBtnDelete}>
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

export const DispositionCard = ({ doc }) => {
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

export const ChatInterface = ({ comments, onSend }) => {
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
                        onKeyDown={e => {if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                    />
                    <button aria-label="Kirim" onClick={handleSend} style={styles.chatSendBtn} disabled={!msg.trim()}>
                        <Send size={18} fill={msg.trim() ? "white" : "none"}/>
                    </button>
                </div>
            </div>
        </div>
    );
};

export const BudgetRealizationSummary = ({ approved, realizedStr, onChange, disabled }) => {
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
                        <input maxLength={300} 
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

export const getHistoryConfig = (action) => {
    const act = action?.toUpperCase() || '';
    if (act.includes('APPROVE') || act.includes('ACC')) return { icon: <CheckCircle2 size={16}/>, color: '#16A34A', bg: '#DCFCE7', label: 'Disetujui' };
    if (act.includes('REJECT') || act.includes('REVISION') || act.includes('PERBAIKAN')) return { icon: <XCircle size={16}/>, color: '#DC2626', bg: '#FEE2E2', label: 'Revisi / Ditolak' };
    if (act.includes('SUBMIT') || act.includes('SEND')) return { icon: <Send size={16}/>, color: '#2563EB', bg: '#EFF6FF', label: 'Dikirim' };
    if (act.includes('DRAFT')) return { icon: <FileText size={16}/>, color: '#64748B', bg: '#F1F5F9', label: 'Draft Disimpan' };
    if (act.includes('LPJ')) return { icon: <Archive size={16}/>, color: '#DB2777', bg: '#FCE7F3', label: 'Laporan / LPJ' };
    return { icon: <Clock size={16}/>, color: '#475569', bg: '#F8FAFC', label: 'Aktivitas' };
};

// --- [BARU] Komponen Timeline Item ---
export const TimelineItem = ({ log, isLast }) => {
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
                            {(log.action || '').replace(/_/g, ' ')}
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

export const ExternalFeedbackAlert = ({ history, status }) => {
    // Hanya muncul jika statusnya REVISION_KM (Revisi Eksternal)
    if (!status?.includes('REVISION_KM')) return null;

    // Cari catatan penolakan terakhir dari BEM/DPM
    const lastRejection = history?.slice().reverse().find(log => 
        ((log.action || '').includes('REJECT') || (log.action || '').includes('RETURN') || (log.action || '').includes('REVISION')) && 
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

export const RevisionHistoryWidget = ({ history, currentStatus }) => {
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
            if ((log.action || '').includes('SUBMIT')) submissionCount++;
            
            // Ambil log REJECT, REVISION, atau RETURN yang punya Note
            if (((log.action || '').includes('REJECT') || (log.action || '').includes('REVISION') || (log.action || '').includes('RETURN')) && log.note) {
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
