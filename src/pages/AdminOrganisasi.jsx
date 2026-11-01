import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy, updateDoc, where, getDoc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import { useAdmin } from '../layouts/AdminLayout';
import { resizeImageToFile, uploadToGoogleDrive } from '../utils/driveUpload';
import { reportSnapshotError } from '../utils/snapshotError';
import { notify, confirmAsync } from '../utils/notify';

// Pemetaan 'type' di master_metadata/organization_structure.entities (dipakai fitur Struktur
// Kabinet) ke 'kategori' yang dipakai collection 'organisasi' (dipakai direktori publik &
// ProfilOrganisasi.js) -- dua skema field yang berbeda untuk konsep yang sama.
const TYPE_TO_KATEGORI = { ukm: 'UKM', hima: 'HIMA', eksekutif: 'BEM', legislatif: 'DPM', yudikatif: 'MM' };

const AdminOrganisasi = () => {
    const navigate = useNavigate();
    const { profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';
    const [organisasiList, setOrganisasiList] = useState([]);
    const [adminUsers, setAdminUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editData, setEditData] = useState(null);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, user => {
            if (!user) navigate('/login');
        });

        const qOrganisasi = query(collection(db, "organisasi"), orderBy("nama"));
        const unsubOrganisasi = onSnapshot(qOrganisasi, (snapshot) => {
            setOrganisasiList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/AdminOrganisasi'); setLoading(false); });

        // Ambil semua user yang bisa menjadi admin (bukan panitia atau pemilih)
        const qUsers = query(collection(db, "users"), where("role_global", "in", ["admin", "master"]));
        const unsubUsers = onSnapshot(qUsers, (snapshot) => {
            setAdminUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'pages/AdminOrganisasi'); });

        return () => {
            unsubscribeAuth();
            unsubOrganisasi();
            unsubUsers();
        };
    }, [navigate]);

    const handleSimpan = async (rawData) => {
        const data = { ...rawData, nama: String(rawData.nama || '').trim() };
        if (data.id) {
            const { id, ...dataToUpdate } = data;
            const docRef = doc(db, "organisasi", id);
            await updateDoc(docRef, dataToUpdate);
            await logActivity(`Mengedit organisasi: "${data.nama}"`);
        } else {
            await addDoc(collection(db, "organisasi"), data);
            await logActivity(`Menambahkan organisasi: "${data.nama}"`);
        }
        setShowModal(false);
    };

    const handleHapus = async (id, nama) => {
        if (await confirmAsync(`Yakin ingin menghapus "${nama}" dari direktori organisasi? Tindakan ini tidak dapat dibatalkan.`, { danger: true, confirmLabel: 'Ya, Hapus' })) {
            try {
                await deleteDoc(doc(db, "organisasi", id));
                await logActivity(`Menghapus organisasi: "${nama}"`);
                notify('Organisasi dihapus.', 'success');
            } catch (error) {
                console.error(error);
                notify('Gagal menghapus organisasi. Silakan coba lagi.', 'error');
            }
        }
    };

    // SEED SATU KALI (2026-07-30): collection 'organisasi' (dipakai /direktori & ProfilOrganisasi.js)
    // ternyata kosong sejak awal, padahal 'master_metadata/organization_structure.entities'
    // (dipakai fitur Struktur Kabinet) sudah berisi daftar lengkap 18 organisasi. Dua skema data
    // terpisah untuk konsep yang sama. Fungsi ini menyalin entities -> dokumen 'organisasi' dengan
    // ID DOKUMEN = key entity (SAMA dengan 'kabinet.orgId'), supaya ProfilOrganisasi.js bisa query
    // struktur kabinet organisasi yang bersangkutan lewat ID yang konsisten. Idempotent -- entity
    // yang sudah punya dokumen organisasi dilewati (data yang sudah diisi admin tidak ditimpa).
    const [isSeeding, setIsSeeding] = useState(false);
    const handleSeedDariMetadata = async () => {
        if (!await confirmAsync('Buat dokumen "organisasi" untuk semua entitas di Metadata Organisasi yang belum punya? Data yang sudah ada tidak akan ditimpa. Lanjutkan?')) return;
        setIsSeeding(true);
        try {
            const metaSnap = await getDoc(doc(db, "master_metadata", "organization_structure"));
            const entities = metaSnap.exists() ? (metaSnap.data().entities || {}) : {};
            let dibuat = 0, dilewati = 0;
            for (const [orgKey, entity] of Object.entries(entities)) {
                const orgRef = doc(db, "organisasi", orgKey);
                const existing = await getDoc(orgRef);
                if (existing.exists()) { dilewati++; continue; }
                await setDoc(orgRef, {
                    nama: entity.name || orgKey,
                    kategori: TYPE_TO_KATEGORI[entity.type] || 'UKM',
                    deskripsi: '',
                    logo: '',
                    adminUID: '',
                    kontak: '',
                    sosmed: '',
                    galeriFoto: [],
                });
                dibuat++;
            }
            await logActivity(`Seed data organisasi dari Metadata (${dibuat} dibuat, ${dilewati} dilewati).`);
            notify(`Selesai: ${dibuat} organisasi baru dibuat, ${dilewati} sudah ada sebelumnya.`, 'success');
        } catch (error) {
            console.error(error);
            notify(`Gagal menyalin data: ${error.message}`, 'error');
        } finally {
            setIsSeeding(false);
        }
    };

    const openModal = (item = null) => {
        // Dokumen lama bisa tidak punya semua kolom; digabung dengan nilai bawaan supaya isian tidak berstatus tak terkendali
        setEditData({ nama: '', kategori: 'HIMA', deskripsi: '', logo: '', adminUID: '', kontak: '', sosmed: '', galeriFoto: [], ...(item || {}) });
        setShowModal(true);
    };

    const containerStyle = { maxWidth: "1000px", margin: "40px auto", padding: "clamp(12px, 4vw, 20px)" };
    const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };
    const cardStyle = { backgroundColor: 'white', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '10px' };

    if (!isMaster) return (
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
            <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
            <p style={{color:'#64748b'}}>Hanya Master yang dapat mengelola direktori organisasi.</p>
            <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
        </div>
    );

    return (
        <div style={containerStyle}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px'}}>
                <h1 style={{ color: "#00092f", margin: 0 }}>Kelola Organisasi</h1>
                <div style={{display: 'flex', gap: '10px'}}>
                    <button onClick={handleSeedDariMetadata} disabled={isSeeding} style={{...buttonStyle, backgroundColor: '#64748b', opacity: isSeeding ? 0.7 : 1}}>
                        {isSeeding ? 'Menyalin...' : 'Seed dari Metadata'}
                    </button>
                    <button onClick={() => openModal()} style={buttonStyle}>+ Tambah Organisasi</button>
                </div>
            </div>
            <p style={{color: '#64748b', fontSize: '0.85rem', marginTop: 0, marginBottom: '20px'}}>
                "Seed dari Metadata" membuatkan dokumen organisasi untuk entitas di Metadata Organisasi yang belum terdaftar di sini (aman dijalankan berkali-kali).
            </p>

            {loading ? <p>Memuat...</p> : organisasiList.map(item => (
                <div key={item.id} style={cardStyle}>
                    <img loading="lazy" decoding="async" src={item.logo || `https://placehold.co/60x60/00092f/FFFFFF?text=${encodeURIComponent((item.nama || '?').charAt(0))}`} alt={item.nama || 'Logo organisasi'} style={{width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0}} />
                    <div style={{flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere'}}>
                        <strong>{item.nama}</strong>
                        <small style={{display: 'block', color: '#666'}}>Kategori: {item.kategori}</small>
                    </div>
                    <div>
                        <button onClick={() => openModal(item)} aria-label={`Edit ${item.nama}`} style={{...buttonStyle, backgroundColor: '#1e88e5', marginRight: '10px'}}>Edit</button>
                        <button onClick={() => handleHapus(item.id, item.nama)} aria-label={`Hapus ${item.nama}`} style={{...buttonStyle, backgroundColor: '#d32f2f'}}>Hapus</button>
                    </div>
                </div>
            ))}

            {showModal && <OrganisasiModal data={editData} setData={setEditData} onClose={() => setShowModal(false)} onSave={handleSimpan} adminUsers={adminUsers} />}
        </div>
    );
};

// Komponen Modal untuk Tambah/Edit Organisasi
const OrganisasiModal = ({ data, setData, onClose, onSave, adminUsers }) => {
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000 };
    const modalContentStyle = { backgroundColor: "white", padding: "clamp(16px, 5vw, 30px)", borderRadius: "10px", width: "92%", maxWidth: "600px", maxHeight: '90vh', overflowY: 'auto' };
    const inputStyle = { padding: "10px", border: "1px solid #ccc", borderRadius: "6px", width: "100%", boxSizing: "border-box", marginBottom: '15px' };
    const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 'bold' };

    const [logoFile, setLogoFile] = useState(null);
    const [galeriFiles, setGaleriFiles] = useState([]); // File baru dipilih, belum diupload
    const [galeriPreviews, setGaleriPreviews] = useState([]); // blob URL untuk preview instan
    const [saving, setSaving] = useState(false);

    // Esc menutup modal (selama tidak sedang menyimpan)
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [saving, onClose]);

    const handleFotoChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const resizedFile = await resizeImageToFile(file, 300, 0.9, 'image/png');
            setLogoFile(resizedFile);
            setData(prev => ({ ...prev, logo: URL.createObjectURL(resizedFile) }));
        } catch (error) {
            notify('Gagal memproses gambar logo.');
        }
    };

    // Upload galeri baru dieksekusi saat tombol Simpan ditekan (pola sama dengan foto
    // logo/struktur lain di aplikasi ini) -- di sini cuma resize + siapkan preview instan.
    const handleGaleriChange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        try {
            const resized = await Promise.all(files.map(f => resizeImageToFile(f, 1280, 0.8)));
            setGaleriFiles(prev => [...prev, ...resized]);
            setGaleriPreviews(prev => [...prev, ...resized.map(f => URL.createObjectURL(f))]);
        } catch (error) {
            notify('Gagal memproses salah satu gambar galeri.');
        }
        e.target.value = ''; // supaya bisa pilih file yang sama lagi kalau perlu
    };

    const removeGaleriBaru = (idx) => {
        setGaleriFiles(prev => prev.filter((_, i) => i !== idx));
        setGaleriPreviews(prev => prev.filter((_, i) => i !== idx));
    };

    const removeGaleriLama = (url) => {
        setData(prev => ({ ...prev, galeriFoto: (prev.galeriFoto || []).filter(u => u !== url) }));
    };

    const handleSimpanClick = async () => {
        if (!String(data.nama || '').trim()) return notify('Nama organisasi wajib diisi.', 'error');
        setSaving(true);
        try {
            let dataToSave = data;
            if (logoFile) {
                const driveUrl = await uploadToGoogleDrive(logoFile, ["Logo_Organisasi", data.nama || data.id || 'organisasi_baru'], true);
                dataToSave = { ...dataToSave, logo: driveUrl };
            }
            if (galeriFiles.length > 0) {
                const uploadedUrls = await Promise.all(
                    galeriFiles.map(f => uploadToGoogleDrive(f, ["Galeri_Organisasi", dataToSave.nama || dataToSave.id || 'organisasi_baru'], true))
                );
                dataToSave = { ...dataToSave, galeriFoto: [...(dataToSave.galeriFoto || []), ...uploadedUrls] };
            }
            await onSave(dataToSave);
        } catch (error) {
            notify(typeof error === 'string' ? error : 'Gagal menyimpan organisasi. Silakan coba lagi.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={modalOverlayStyle}>
            <div style={modalContentStyle} role="dialog" aria-modal="true" aria-label="Formulir organisasi">
                <h2>{data.id ? 'Edit' : 'Tambah'} Organisasi</h2>
                <input maxLength={120} aria-label="Nama organisasi" style={inputStyle} value={data.nama} onChange={(e) => setData({...data, nama: e.target.value})} placeholder="Nama Organisasi" />
                <select aria-label="Kategori" style={inputStyle} value={data.kategori} onChange={(e) => setData({...data, kategori: e.target.value})}>
                    <option value="HIMA">Himpunan Mahasiswa (HIMA)</option>
                    <option value="UKM">Unit Kegiatan Mahasiswa (UKM)</option>
                    <option value="BEM">Eksekutif (BEM)</option>
                    <option value="DPM">Legislatif (DPM)</option>
                    <option value="MM">Yudikatif (MM)</option>
                </select>
                <textarea maxLength={1000} aria-label="Deskripsi" style={{...inputStyle, minHeight: '100px'}} value={data.deskripsi} onChange={(e) => setData({...data, deskripsi: e.target.value})} placeholder="Deskripsi singkat..."/>
                <input maxLength={300} aria-label="Kontak" style={inputStyle} value={data.kontak} onChange={(e) => setData({...data, kontak: e.target.value})} placeholder="Kontak (Email atau No. WA)" />
                <input maxLength={500} aria-label="Tautan Instagram" style={inputStyle} value={data.sosmed} onChange={(e) => setData({...data, sosmed: e.target.value})} placeholder="Link Instagram" />
                <div>
                    <label>Logo Organisasi:</label>
                    <input type="file" accept="image/*" onChange={handleFotoChange} style={{display: 'block', margin: '5px 0'}} />
                    {data.logo && <img loading="lazy" decoding="async" src={data.logo} alt="Preview" style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: 'cover' }} />}
                </div>
                <div>
                    <label>Tunjuk Admin:</label>
                    <select aria-label="Admin organisasi" style={inputStyle} value={data.adminUID} onChange={(e) => setData({...data, adminUID: e.target.value})}>
                        <option value="">-- Pilih Admin --</option>
                        {adminUsers.map(user => <option key={user.id} value={user.id}>{user.namaTampilan} ({user.email})</option>)}
                    </select>
                </div>
                <div style={{marginTop: '10px'}}>
                    <label>Galeri Foto Kegiatan:</label>
                    <input type="file" accept="image/*" multiple onChange={handleGaleriChange} style={{display: 'block', margin: '5px 0 12px'}} />
                    <div style={{display: 'flex', flexWrap: 'wrap', gap: '10px'}}>
                        {(data.galeriFoto || []).map((url, idx) => (
                            <div key={`lama-${idx}`} style={{position: 'relative'}}>
                                <img loading="lazy" decoding="async" src={url} alt={`Galeri ${idx + 1}`} style={{width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover'}} />
                                <button type="button" onClick={() => removeGaleriLama(url)} title="Hapus foto ini" aria-label="Hapus foto ini"
                                    style={{position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: '50%', background: '#d32f2f', color: 'white', border: '2px solid white', cursor: 'pointer', fontSize: '12px', lineHeight: '1'}}>
                                    &times;
                                </button>
                            </div>
                        ))}
                        {galeriPreviews.map((url, idx) => (
                            <div key={`baru-${idx}`} style={{position: 'relative'}}>
                                <img loading="lazy" decoding="async" src={url} alt={`Baru ${idx + 1}`} style={{width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover', border: '2px solid #10b981'}} />
                                <button type="button" onClick={() => removeGaleriBaru(idx)} title="Batalkan foto ini" aria-label="Batalkan foto ini"
                                    style={{position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: '50%', background: '#d32f2f', color: 'white', border: '2px solid white', cursor: 'pointer', fontSize: '12px', lineHeight: '1'}}>
                                    &times;
                                </button>
                            </div>
                        ))}
                        {(data.galeriFoto || []).length === 0 && galeriPreviews.length === 0 && (
                            <small style={{color: '#94a3b8'}}>Belum ada foto galeri.</small>
                        )}
                    </div>
                    <small style={{color: '#94a3b8', display: 'block', marginTop: '6px'}}>Foto baru (border hijau) baru benar-benar terupload saat tombol Simpan ditekan.</small>
                </div>
                <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                    <button onClick={handleSimpanClick} disabled={saving} style={{ ...buttonStyle, opacity: saving ? 0.7 : 1, cursor: saving ? 'not-allowed' : 'pointer' }}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
                    <button onClick={onClose} disabled={saving} style={{ ...buttonStyle, backgroundColor: "#6c757d" }}>Batal</button>
                </div>
            </div>
        </div>
    );
};

export default AdminOrganisasi;