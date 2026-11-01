// src/pages/AdminKelolaForm.js
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query, orderBy, addDoc, writeBatch } from 'firebase/firestore';
import { logActivity } from '../utils/logActivity'; // Pastikan path utilitas Anda benar
import { useAdmin } from '../layouts/AdminLayout';
import { reportSnapshotError } from '../utils/snapshotError';
import { notify, confirmAsync } from '../utils/notify';

const AdminKelolaForm = () => {
    const { activeRole, profil } = useAdmin();
    const [fields, setFields] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editData, setEditData] = useState(null);
    const navigate = useNavigate();
    const draggedItem = useRef(null);
    const draggedOverItem = useRef(null);

    useEffect(() => {
        const q = query(collection(db, "submissionFormFields"), orderBy("position", "asc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setFields(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/AdminKelolaForm'); setLoading(false); });
        return () => unsubscribe();
    }, []);

    const handleUpdate = async () => {
        if (!editData) return;
        const { id, ...dataToUpdate } = editData;
        const docRef = doc(db, "submissionFormFields", id);

        // Pastikan options adalah array
        if (typeof dataToUpdate.options === 'string') {
            dataToUpdate.options = dataToUpdate.options.split(',').map(item => item.trim());
        }

        if (!String(dataToUpdate.label || '').trim()) return notify('Label pertanyaan tidak boleh kosong.', 'error');
        try {
            await updateDoc(docRef, dataToUpdate);
            await logActivity(`Memperbarui kolom form: "${editData.label}"`);
            setEditData(null);
        } catch (error) {
            console.error(error);
            notify('Gagal menyimpan kolom form. Silakan coba lagi.', 'error');
        }
    };

    const handleAdd = async () => {
        const newField = {
            label: "Label Pertanyaan Baru",
            fieldName: `field_${Date.now()}`,
            type: 'text',
            placeholder: 'Placeholder baru',
            required: false,
            step: 1,
            position: fields.length,
            options: []
        };
        try {
            await addDoc(collection(db, "submissionFormFields"), newField);
            await logActivity(`Menambahkan kolom form baru: "${newField.label}"`);
        } catch (error) {
            console.error(error);
            notify('Gagal menambah kolom form. Silakan coba lagi.', 'error');
        }
    };

    const handleDelete = async (id, label) => {
        if (await confirmAsync(`Yakin ingin menghapus kolom "${label}"? Tindakan ini tidak dapat dibatalkan.`, { danger: true, confirmLabel: 'Ya, Hapus' })) {
            try {
                await deleteDoc(doc(db, "submissionFormFields", id));
                await logActivity(`Menghapus kolom form: "${label}"`);
            } catch (error) {
                console.error(error);
                notify('Gagal menghapus kolom form. Silakan coba lagi.', 'error');
            }
        }
    };
    
    const handleSort = async () => {
        if (draggedItem.current === null || draggedOverItem.current === null || draggedItem.current === draggedOverItem.current) return;
        const itemsClone = [...fields];
        const draggedItemContent = itemsClone.splice(draggedItem.current, 1)[0];
        itemsClone.splice(draggedOverItem.current, 0, draggedItemContent);
        
        const batch = writeBatch(db);
        itemsClone.forEach((item, index) => {
            const docRef = doc(db, "submissionFormFields", item.id);
            batch.update(docRef, { position: index });
        });
        try {
            await batch.commit();
        } catch (error) {
            console.error(error);
            notify('Gagal menyimpan urutan kolom. Silakan coba lagi.', 'error');
        }

        draggedItem.current = null;
        draggedOverItem.current = null;
    };

    const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '20px' };
    const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };
    const cardStyle = { backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '10px' };
    const inputStyle = { padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%", boxSizing: "border-box", marginTop: '5px' };
    
    const isMaster = profil?.role_global === 'master';
    const isSekjenPusat = isMaster || (!!activeRole && activeRole.entity_id === 'bem_pusat' && (
        (activeRole.division || '').toLowerCase().includes('sekretariat') ||
        (activeRole.division || '').toLowerCase().includes('sekjen') ||
        (activeRole.division || '').toLowerCase().includes('sekretaris') ||
        (activeRole.position || '').toLowerCase().includes('sekretaris') ||
        (activeRole.position || '').toLowerCase().includes('sekjen')
    ));
    if (!isSekjenPusat) return (
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
            <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
            <p style={{color:'#64748b'}}>Hanya Master atau Sekretariat Jenderal yang dapat mengakses halaman ini.</p>
            <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
        </div>
    );

    if (loading) return <p style={{textAlign: 'center', marginTop: '40px'}}>Memuat data formulir...</p>;

    return (
        <div style={containerStyle}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
                <h1 style={{ color: "#00092f", margin: 0 }}>Kelola Formulir Pengajuan</h1>
                <button onClick={handleAdd} style={buttonStyle}>+ Tambah Kolom Baru</button>
            </div>

            {fields.map((field, index) => (
                <div 
                    key={field.id} 
                    style={cardStyle}
                    draggable
                    onDragStart={() => (draggedItem.current = index)}
                    onDragEnter={() => (draggedOverItem.current = index)}
                    onDragEnd={handleSort}
                    onDragOver={(e) => e.preventDefault()}
                >
                    {editData && editData.id === field.id ? (
                        <div style={{display: 'grid', gap: '15px'}}>
                            <h4 style={{margin: 0, color: '#00092f'}}>Edit Kolom</h4>
                            <div><label>Label Pertanyaan:</label><input maxLength={300} value={editData.label} onChange={(e) => setEditData({...editData, label: e.target.value})} style={inputStyle} /></div>
                            <div><label>Tipe Kolom:</label>
                                <select value={editData.type} onChange={(e) => setEditData({...editData, type: e.target.value})} style={inputStyle}>
                                    <option value="text">Teks Singkat</option>
                                    <option value="select">Pilihan Ganda (Dropdown)</option>
                                    <option value="file">Unggah File</option>
                                </select>
                            </div>
                            {editData.type === 'select' && (
                                <div><label>Opsi (pisahkan dengan koma):</label><input maxLength={300} value={Array.isArray(editData.options) ? editData.options.join(', ') : ''} onChange={(e) => setEditData({...editData, options: e.target.value})} style={inputStyle} /></div>
                            )}
                            {/* PERBAIKAN (audit menyeluruh 2026-07-30): dulu input number bebas
                                menyiratkan step 3 valid, padahal FormPengajuan.js cuma pernah
                                merender field dengan step 1 atau 2 -- field step 3 jadi hilang
                                senyap (tidak tampil, tidak divalidasi wajib) tapi defaultValue
                                kosongnya tetap ikut terkirim di payload submission. Batasi opsi
                                ke 1 dan 2 saja lewat <select>. */}
                            <div><label>Langkah Formulir (1 atau 2):</label>
                                <select value={editData.step} onChange={(e) => setEditData({...editData, step: parseInt(e.target.value, 10)})} style={inputStyle}>
                                    <option value={1}>1</option>
                                    <option value={2}>2</option>
                                </select>
                            </div>
                            <div><label><input type="checkbox" checked={editData.required} onChange={(e) => setEditData({...editData, required: e.target.checked})} /> Wajib Diisi</label></div>
                            <div style={{display: 'flex', gap: '10px', marginTop: '10px'}}>
                                <button onClick={handleUpdate} style={buttonStyle}>Simpan</button>
                                <button onClick={() => setEditData(null)} style={{...buttonStyle, backgroundColor: '#6c757d'}}>Batal</button>
                            </div>
                        </div>
                    ) : (
                        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                             <span style={{cursor: 'grab'}}>☰</span>
                            <div style={{flexGrow: 1, marginLeft: '15px'}}>
                                <strong>{field.label}</strong>
                                <small style={{display: 'block', color: '#666'}}>Tipe: {field.type} | Langkah: {field.step} {field.required && '| Wajib'}</small>
                            </div>
                            <div style={{display: 'flex', gap: '10px'}}>
                                <button onClick={() => setEditData(field)} style={{...buttonStyle, backgroundColor: '#1e88e5', padding: '8px 16px'}}>Edit</button>
                                <button onClick={() => handleDelete(field.id, field.label)} style={{...buttonStyle, backgroundColor: '#d32f2f', padding: '8px 16px'}}>Hapus</button>
                            </div>
                        </div>
                    )}
                </div>
            ))}
             <button onClick={() => navigate("/admin")} style={{ ...buttonStyle, backgroundColor: "#6c757d", marginTop: "30px" }}>Kembali ke Dashboard</button>
        </div>
    );
};

export default AdminKelolaForm;

