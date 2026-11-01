// src/pages/admin/SettingsAdmin.jsx

import React, { useState, useEffect } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  Save,
  Plus,
  Trash2,
  Building2,
  Layers,
  Users,
  Loader2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { notify, confirmAsync } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { styles } from './SettingsAdmin.styles';

// Editor daftar (divisi/jabatan). Dulu didefinisikan DI DALAM SettingsAdmin sehingga tiap penambahan memasang ulang
// komponen dan kolom isian kehilangan fokus; sekarang di luar komponen induk.
const ListEditor = ({ items, onAdd, onRemove, placeholder, label }) => {
    const [tempVal, setTempVal] = useState('');
    const submit = () => { onAdd(tempVal); setTempVal(''); };
    return (
        <div style={styles.listEditor}>
            <div style={styles.listContainer}>
                {items?.map((item, idx) => (
                    <div key={`${item}-${idx}`} style={styles.tag}>
                        {item}
                        <button type="button" aria-label={`Hapus ${item}`} onClick={() => onRemove(idx)} style={styles.tagClose}><XIcon /></button>
                    </div>
                ))}
            </div>
            <div style={styles.inputRow}>
                <input maxLength={80}
                    style={styles.inputSimple}
                    aria-label={label}
                    placeholder={placeholder}
                    value={tempVal}
                    onChange={(e) => setTempVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
                />
                <button type="button" aria-label={`Tambah: ${label}`} onClick={submit} style={styles.btnAddSmall}>
                    <Plus size={14} />
                </button>
            </div>
        </div>
    );
};

const SettingsAdmin = () => {
    const navigate = useNavigate();
    const { profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';

    const [data, setData] = useState({ entities: {} });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);   // ada perubahan yang belum disimpan

    // State untuk Form Tambah Organisasi Baru
    const [newOrgName, setNewOrgName] = useState('');
    const [newOrgType, setNewOrgType] = useState('ukm');
    const [newOrgId, setNewOrgId] = useState('');

    // State untuk Accordion (Buka/Tutup Card)
    const [expandedOrg, setExpandedOrg] = useState(null);

    // 1. Fetch Data Metadata
    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'organization_structure');
                const snap = await getDoc(docRef);
                if (snap.exists()) {
                    setData({ ...snap.data(), entities: snap.data().entities || {} });
                }
            } catch (error) {
                console.error("Gagal ambil metadata:", error);
                notify("Gagal memuat struktur organisasi. Muat ulang halaman sebelum mengubah apa pun.", "error");
            } finally {
                setLoading(false);
            }
        };
        fetchMetadata();
    }, []);

    // 2. Tambah item ke daftar (Divisi/Jabatan): tanpa mengubah state lama, spasi dipangkas, duplikat ditolak
    const addItem = (orgId, field, value) => {
        const v = String(value || '').trim();
        if (!v) return;
        const org = data.entities[orgId];
        const current = org[field] || [];
        if (current.some(x => String(x).toLowerCase() === v.toLowerCase())) return notify(`"${v}" sudah ada di daftar.`, 'error');
        setData({ ...data, entities: { ...data.entities, [orgId]: { ...org, [field]: [...current, v] } } });
        setDirty(true);
    };

    // 3. Hapus item dari daftar
    const removeItem = (orgId, field, index) => {
        const org = data.entities[orgId];
        setData({ ...data, entities: { ...data.entities, [orgId]: { ...org, [field]: (org[field] || []).filter((_, i) => i !== index) } } });
        setDirty(true);
    };

    // 4. Tambah organisasi baru
    const handleAddOrg = () => {
        const name = newOrgName.trim();
        // ID dipakai sebagai kunci data & rujukan jabatan: hanya huruf kecil, angka, garis bawah
        const formattedId = newOrgId.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        if (!formattedId || !name) return notify("ID dan Nama wajib diisi", "error");
        if (data.entities[formattedId]) return notify("ID Organisasi sudah ada!", "error");

        const newEntity = {
            id: formattedId,
            name,
            type: newOrgType,
            divisions: ['Pengurus Harian'],
            positions: ['Ketua', 'Anggota']
        };

        setData({ ...data, entities: { ...data.entities, [formattedId]: newEntity } });
        setDirty(true);
        setExpandedOrg(formattedId);

        // Reset Form
        setNewOrgId('');
        setNewOrgName('');
        notify("Organisasi ditambahkan. Klik Simpan Perubahan agar tersimpan.", "info");
    };

    // 5. Hapus organisasi (baru berlaku setelah Simpan)
    const handleDeleteOrg = async (orgId) => {
        if (!await confirmAsync(`Hapus ${data.entities[orgId].name} dari daftar? Perubahan baru berlaku setelah Anda menekan Simpan Perubahan. Jabatan yang sudah diberikan ke pengguna tidak ikut terhapus.`, { danger: true, confirmLabel: 'Ya, Hapus' })) return;
        const updatedEntities = { ...data.entities };
        delete updatedEntities[orgId];
        setData({ ...data, entities: updatedEntities });
        setDirty(true);
    };

    // 6. Simpan ke Firestore
    const handleSaveToDB = async () => {
        if (!isMaster) {
            notify("Hanya Master yang dapat mengubah struktur organisasi sistem.");
            return;
        }
        setSaving(true);
        try {
            const docRef = doc(db, 'master_metadata', 'organization_structure');
            await setDoc(docRef, {
                entities: data.entities,
                last_updated: new Date().toISOString()
            }, { merge: true });
            setDirty(false);
            notify("Pengaturan metadata berhasil disimpan!", "success");
        } catch (error) {
            console.error(error);
            notify("Gagal menyimpan data.", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div style={styles.center}><Loader2 className="spin" /> Memuat Pengaturan...</div>;

    if (!isMaster) return (
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
            <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
            <p style={{color:'#64748b'}}>Hanya Master yang dapat mengubah struktur organisasi sistem.</p>
            <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
        </div>
    );

    return (
        <div style={styles.container}>
            {/* Header */}
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Pengaturan Organisasi</h1>
                    <p style={styles.subtitle}>Kelola struktur organisasi, divisi, dan jabatan secara dinamis.</p>
                </div>
                <div style={styles.saveGroup}>
                    {dirty && <span style={styles.dirtyNote}>Ada perubahan yang belum disimpan</span>}
                    <button
                        type="button"
                        onClick={handleSaveToDB}
                        disabled={saving}
                        style={{ ...styles.btnSaveMain, opacity: saving ? 0.7 : 1 }}
                    >
                        {saving ? 'Menyimpan...' : <><Save size={18} /> Simpan Perubahan</>}
                    </button>
                </div>
            </div>

            {/* Area Tambah Organisasi */}
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>Tambah Organisasi Baru</h3>
                <div style={styles.addOrgForm}>
                    <input maxLength={300} 
                        style={styles.input} 
                        aria-label="ID unik organisasi" placeholder="ID Unik (cth: mm_pusat)" 
                        value={newOrgId}
                        onChange={(e) => setNewOrgId(e.target.value)}
                    />
                    <input maxLength={300} 
                        style={styles.input} 
                        aria-label="Nama organisasi" placeholder="Nama Organisasi" 
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                    />
                    <select
                        aria-label="Jenis organisasi"
                        style={styles.select}
                        value={newOrgType}
                        onChange={(e) => setNewOrgType(e.target.value)}
                    >
                        <option value="ukm">UKM</option>
                        <option value="hima">HIMA</option>
                        <option value="eksekutif">Eksekutif (BEM)</option>
                        <option value="legislatif">Legislatif (DPM)</option>
                        <option value="yudikatif">Yudikatif (MM)</option>
                    </select>
                    <button type="button" onClick={handleAddOrg} style={styles.btnAddBig}>
                        <Plus size={18} /> Tambah
                    </button>
                </div>
            </div>

            {/* List Editor Organisasi */}
            <div style={styles.grid}>
                {Object.values(data.entities || {}).map((org) => (
                    <div key={org.id} style={styles.orgCard}>
                        <div style={styles.orgHeader}>
                            <div style={styles.orgInfo}>
                                <div style={styles.iconBox}><Building2 size={20} /></div>
                                <div>
                                    <h4 style={styles.orgName}>{org.name}</h4>
                                    <div style={{display:'flex', alignItems:'center', gap:8, marginTop:4}}>
                                        <span style={{
                                            ...styles.orgType,
                                            // Warna badge dinamis berdasarkan tipe
                                            backgroundColor: org.type === 'yudikatif' ? '#fce7f3' : 
                                                           org.type === 'eksekutif' ? '#dbeafe' : 
                                                           org.type === 'legislatif' ? '#fff7ed' : '#e0f2fe',
                                            color: org.type === 'yudikatif' ? '#be185d' : 
                                                   org.type === 'eksekutif' ? '#1e40af' : 
                                                   org.type === 'legislatif' ? '#c2410c' : '#0369a1'
                                        }}>
                                            {org.type}
                                        </span>
                                        <span style={styles.orgId}>ID: {org.id}</span>
                                    </div>
                                </div>
                            </div>
                            <div style={styles.actions}>
                                <button
                                    type="button"
                                    aria-expanded={expandedOrg === org.id}
                                    onClick={() => setExpandedOrg(expandedOrg === org.id ? null : org.id)}
                                    style={styles.btnEdit}
                                >
                                    {expandedOrg === org.id ? 'Tutup' : 'Edit Struktur'}
                                </button>
                                <button type="button" aria-label={`Hapus ${org.name}`} onClick={() => handleDeleteOrg(org.id)} style={styles.btnDelete}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>

                        {/* Expandable Area */}
                        {expandedOrg === org.id && (
                            <div style={styles.orgBody}>
                                <div style={styles.section}>
                                    <label style={styles.label}><Layers size={14} /> Daftar Divisi / Kementerian</label>
                                    <ListEditor
                                        items={org.divisions}
                                        label={`Divisi ${org.name}`}
                                        placeholder="Tambah Divisi... (Enter)"
                                        onAdd={(val) => addItem(org.id, 'divisions', val)}
                                        onRemove={(idx) => removeItem(org.id, 'divisions', idx)}
                                    />
                                </div>

                                <div style={styles.section}>
                                    <label style={styles.label}><Users size={14} /> Daftar Jabatan</label>
                                    <ListEditor
                                        items={org.positions}
                                        label={`Jabatan ${org.name}`}
                                        placeholder="Tambah Jabatan... (Enter)"
                                        onAdd={(val) => addItem(org.id, 'positions', val)}
                                        onRemove={(idx) => removeItem(org.id, 'positions', idx)}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <InlineCss css={`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `} />
        </div>
    );
};

// --- Helper Icon X ---
const XIcon = () => (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

// --- STYLES ---

export default SettingsAdmin;