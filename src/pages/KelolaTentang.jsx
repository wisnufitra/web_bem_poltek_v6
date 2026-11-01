// src/pages/admin/KelolaTentang.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';
import { logActivity } from '../utils/logActivity';
import { resizeImageToFile, uploadToGoogleDrive } from '../utils/driveUpload';

// ICON IMPORTS LENGKAP
import {
  Save,
  ArrowLeft,
  Image as ImageIcon,
  Trash2,
  ShieldAlert,
  MoveVertical,
  Target,
  Flag,
  BookOpen,
  Share2,
  Mail,
  Phone,
  Instagram,
  Globe,
  Plus,
  Loader2,
  ArrowUp,
  ArrowDown,
  Eye,
  Maximize,
} from 'lucide-react';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './KelolaTentang.styles';
import { Toast } from '../components/common/Toast';

// --- KOMPONEN BANTUAN ---

// --- MAIN COMPONENT ---
const KelolaTentang = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    // HANYA ADMIN PUSAT YANG BISA MENGAKSES
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // STRUKTUR DATA
    const defaultData = {
        heroImage: '',
        heroTitle: 'Tentang BEM',
        heroSubtitle: 'Mengenal lebih dekat Badan Eksekutif Mahasiswa.',
        heroPos: 50, 
        heroZoom: 100,
        deskripsi: '',
        sejarah: '',
        visi: '',
        misi: [''],
        kontak: { email: '', whatsapp: '', instagram: '', website: '' }
    };
    
    const [formData, setFormData] = useState(defaultData);
    const [heroImageFile, setHeroImageFile] = useState(null);

    useEffect(() => {
        if (!isAuthorized) { setLoading(false); return; }

        const fetchData = async () => {
            try {
                const docSnap = await getDoc(doc(db, 'halaman', 'tentang_terstruktur'));
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    if (!data.misi || data.misi.length === 0) data.misi = [''];
                    setFormData({ ...defaultData, ...data });
                }
            } catch (error) {
                console.error("Gagal mengambil data:", error);
                showToast('Gagal memuat data. Muat ulang halaman sebelum menyimpan agar isi yang tersimpan tidak tertimpa nilai bawaan.', 'error');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthorized]);

    const showToast = (msg, type = 'success') => setToast({ show: true, message: msg, type });

    // 📸 MANAJEMEN GAMBAR HERO
    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            showToast('Ukuran file terlalu besar. Maksimal 5MB.', 'error');
            return;
        }

        try {
            const resizedFile = await resizeImageToFile(file, 1920, 0.85, 'image/jpeg');
            setHeroImageFile(resizedFile);
            setFormData(prev => ({ ...prev, heroImage: URL.createObjectURL(resizedFile) }));
        } catch (error) {
            showToast('Gagal memproses gambar.', 'error');
        }
    };

    const handleRemoveImage = (e) => {
        e.stopPropagation();
        setHeroImageFile(null);
        setFormData(prev => ({ ...prev, heroImage: '' }));
    };

    // 🎯 MANAJEMEN MISI
    const handleMisiChange = (index, value) => {
        const newMisi = [...formData.misi];
        newMisi[index] = value;
        setFormData(prev => ({ ...prev, misi: newMisi }));
    };
    const addMisi = () => setFormData(prev => ({ ...prev, misi: [...prev.misi, ''] }));
    const removeMisi = (index) => {
        const newMisi = formData.misi.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, misi: newMisi.length ? newMisi : [''] }));
    };
    const moveMisi = (index, direction) => {
        if (direction === 'up' && index > 0) {
            const newMisi = [...formData.misi];
            [newMisi[index - 1], newMisi[index]] = [newMisi[index], newMisi[index - 1]];
            setFormData(prev => ({ ...prev, misi: newMisi }));
        } else if (direction === 'down' && index < formData.misi.length - 1) {
            const newMisi = [...formData.misi];
            [newMisi[index], newMisi[index + 1]] = [newMisi[index + 1], newMisi[index]];
            setFormData(prev => ({ ...prev, misi: newMisi }));
        }
    };

    // 💾 PENYIMPANAN
    const handleSimpan = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            let heroImage = formData.heroImage;
            if (heroImageFile) {
                heroImage = await uploadToGoogleDrive(heroImageFile, ["Halaman_Statis", "Tentang"], true);
            }
            const dataToSave = {
                ...formData,
                heroImage,
                misi: formData.misi.filter(m => m.trim() !== '')
            };
            await setDoc(doc(db, 'halaman', 'tentang_terstruktur'), dataToSave);
            setFormData(prev => ({ ...prev, heroImage }));
            setHeroImageFile(null);
            await logActivity('Memperbarui Profil & Halaman Tentang BEM');
            showToast('Halaman Profil berhasil ditayangkan!');
        } catch (error) {
            showToast('Gagal menyimpan perubahan ke server.', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="loader-center"><Loader2 className="spin" size={48} color="#2563eb"/></div>;

    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="denied-card">
                    <div className="icon-wrap-denied"><ShieldAlert size={40} color="#ef4444" /></div>
                    <h2>Akses Terkunci</h2>
                    <p style={{color: '#64748b', lineHeight: 1.6}}>Sistem mendeteksi Anda bukan Pengurus Pusat. Fitur pengaturan identitas organisasi bersifat rahasia.</p>
                    <button className="ab-btn" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali ke Dashboard</button>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page">
            {toast.show && <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false, message: '', type: 'success' })} />}

            <header className="page-header header-flex">
                <div>
                    <h1 className="page-title">Redaksi Profil Organisasi</h1>
                    <p className="page-subtitle">Rancang wajah organisasi Anda dengan antarmuka editor yang komprehensif.</p>
                </div>
                <div className="header-actions">
                    <button onClick={() => window.open('/tentang', '_blank')} className="btn-secondary outline">
                        <Eye size={18}/> Pratinjau Halaman
                    </button>
                </div>
            </header>
            
            <form onSubmit={handleSimpan} className="form-layout">
                {/* BLOK ATAS: HERO BANNER (FULL WIDTH) */}
                <div className="admin-card fade-in full-width">
                    <div className="card-header"><ImageIcon size={20} color="#2563eb"/> <h3>Sampul Utama (Hero Banner)</h3></div>
                    <div className="card-body">
                        <div className="hero-upload-container">
                            <label 
                                className="hero-upload-box" 
                                style={{ 
                                    backgroundImage: `url(${formData.heroImage})`,
                                    backgroundPosition: `center ${formData.heroPos}%`,
                                    backgroundSize: `${formData.heroZoom}%`,
                                    borderStyle: formData.heroImage ? 'solid' : 'dashed'
                                }}
                            >
                                {!formData.heroImage && (
                                    <div className="hero-overlay">
                                        <div className="icon-circle"><ImageIcon size={32} color="#2563eb"/></div>
                                        <span className="overlay-title">Pilih atau Tarik Foto</span>
                                        <span className="overlay-subtitle">Resolusi direkomendasikan 1920x1080px (Maks 5MB)</span>
                                        <input type="file" accept="image/*" onChange={handleImageUpload} style={{display:'none'}} />
                                    </div>
                                )}
                            </label>

                            {/* PANEL KONTROL GAMBAR */}
                            {formData.heroImage && (
                                <div className="hero-editor-panel fade-in">
                                    <h4 className="panel-title">Penyesuaian Gambar</h4>
                                    <div className="editor-group">
                                        <div className="editor-label"><MoveVertical size={14}/> Posisi Vertikal ({formData.heroPos}%)</div>
                                        <input 
                                            type="range" min="0" max="100" 
                                            value={formData.heroPos} 
                                            onChange={(e) => setFormData({...formData, heroPos: parseInt(e.target.value)})}
                                            className="editor-slider"
                                        />
                                    </div>
                                    
                                    <div className="editor-group">
                                        <div className="editor-label"><Maximize size={14}/> Skala Zoom ({formData.heroZoom}%)</div>
                                        <input 
                                            type="range" min="100" max="250" 
                                            value={formData.heroZoom} 
                                            onChange={(e) => setFormData({...formData, heroZoom: parseInt(e.target.value)})}
                                            className="editor-slider"
                                        />
                                    </div>

                                    <div className="editor-actions">
                                        <label className="btn-edit-tool primary">
                                            <ImageIcon size={16}/> Ganti
                                            <input type="file" accept="image/*" onChange={handleImageUpload} style={{display:'none'}} />
                                        </label>
                                        <button type="button" onClick={handleRemoveImage} className="btn-edit-tool danger">
                                            <Trash2 size={16}/> Hapus
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="input-row mt-4">
                            <div className="input-group">
                                <label className="sb-label">Judul Besar (Headline)</label>
                                <input maxLength={300} className="sb-input" value={formData.heroTitle} onChange={e => setFormData({...formData, heroTitle: e.target.value})} placeholder="e.g. Tentang BEM Poltek Nuklir" required/>
                            </div>
                            <div className="input-group">
                                <label className="sb-label">Sub-Judul (Tagline)</label>
                                <input maxLength={300} className="sb-input" value={formData.heroSubtitle} onChange={e => setFormData({...formData, heroSubtitle: e.target.value})} placeholder="Slogan atau narasi pendek di bawah judul..." required/>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="split-grid mt-4">
                    {/* KOLOM KIRI: TEKS BERAT (SEJARAH) */}
                    <div className="col-left">
                        <div className="admin-card fade-in" style={{animationDelay:'0.1s'}}>
                            <div className="card-header"><BookOpen size={20} color="#2563eb"/> <h3>Narasi & Latar Belakang</h3></div>
                            <div className="card-body">
                                <div className="input-group">
                                    <div style={{display:'flex', justifyContent:'space-between', marginBottom: '8px'}}>
                                        <label className="sb-label" style={{marginBottom: 0}}>Kutipan Pernyataan (Statement)</label>
                                        <span className={`char-counter ${formData.deskripsi.length > 250 ? 'text-red' : ''}`}>{formData.deskripsi.length} / 250</span>
                                    </div>
                                    <textarea className="sb-textarea" rows="3" value={formData.deskripsi} onChange={e => setFormData({...formData, deskripsi: e.target.value})} placeholder="Tuliskan 1-2 kalimat magis atau semangat juang kabinet..." required></textarea>
                                </div>
                                
                                <div className="input-group mt-4">
                                    <label className="sb-label">Sejarah Organisasi</label>
                                    <textarea className="sb-textarea" rows="13" value={formData.sejarah} onChange={e => setFormData({...formData, sejarah: e.target.value})} placeholder="Ceritakan sejarah, filosofi logo, atau fungsi utama lembaga. Gunakan enter (paragraf baru) untuk merapikannya."></textarea>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* KOLOM KANAN: DATA TERSTRUKTUR (VISI, MISI, KONTAK) */}
                    <div className="col-right">
                        <div className="admin-card fade-in" style={{animationDelay:'0.2s'}}>
                            <div className="card-header"><Target size={20} color="#2563eb"/> <h3>Visi & Arah Gerak</h3></div>
                            <div className="card-body">
                                <textarea className="sb-textarea" rows="3" value={formData.visi} onChange={e => setFormData({...formData, visi: e.target.value})} placeholder="Tuliskan Visi organisasi secara padat dan jelas..." required></textarea>
                            </div>
                        </div>

                        <div className="admin-card fade-in mt-4" style={{animationDelay:'0.3s'}}>
                            <div className="card-header"><Flag size={20} color="#2563eb"/> <h3>Misi Organisasi</h3></div>
                            <div className="card-body">
                                <div className="misi-list-editor">
                                    {formData.misi.map((m, index) => (
                                        <div key={index} className="misi-row">
                                            <div className="misi-number">{index + 1}</div>
                                            <textarea className="sb-textarea no-resize" rows="2" value={m} onChange={(e) => handleMisiChange(index, e.target.value)} placeholder="Tuliskan rumusan misi..."></textarea>
                                            <div className="misi-controls">
                                                <button aria-label="Naikkan" type="button" onClick={() => moveMisi(index, 'up')} disabled={index === 0} className="btn-misi-ctrl" title="Naikkan"><ArrowUp size={16}/></button>
                                                <button aria-label="Turunkan" type="button" onClick={() => moveMisi(index, 'down')} disabled={index === formData.misi.length - 1} className="btn-misi-ctrl" title="Turunkan"><ArrowDown size={16}/></button>
                                                <button aria-label="Hapus" type="button" onClick={() => removeMisi(index)} className="btn-misi-ctrl danger" title="Hapus"><Trash2 size={16}/></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button type="button" onClick={addMisi} className="btn-add-misi mt-3"><Plus size={18}/> Tambah Poin Misi Baru</button>
                            </div>
                        </div>

                        <div className="admin-card fade-in mt-4" style={{animationDelay:'0.4s'}}>
                            <div className="card-header"><Share2 size={20} color="#2563eb"/> <h3>Integrasi Tautan Publik</h3></div>
                            <div className="card-body">
                                <div className="contact-grid">
                                    <div className="input-group">
                                        <label className="sb-label">Email</label>
                                        <div className="input-with-icon">
                                            <Mail size={18} className="input-icon"/>
                                            <input maxLength={254} type="email" className="sb-input with-icon" value={formData.kontak.email} onChange={e => setFormData({...formData, kontak: {...formData.kontak, email: e.target.value}})} placeholder="admin@bem.ac.id" />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">Instagram</label>
                                        <div className="input-with-icon">
                                            <Instagram size={18} className="input-icon"/>
                                            <input maxLength={300} type="text" className="sb-input with-icon" value={formData.kontak.instagram} onChange={e => setFormData({...formData, kontak: {...formData.kontak, instagram: e.target.value}})} placeholder="@bempolteknuklir" />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">WhatsApp (Nomor)</label>
                                        <div className="input-with-icon">
                                            <Phone size={18} className="input-icon"/>
                                            <input maxLength={300} type="text" className="sb-input with-icon" value={formData.kontak.whatsapp} onChange={e => setFormData({...formData, kontak: {...formData.kontak, whatsapp: e.target.value}})} placeholder="62812345..." />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">Tautan Khusus / Linktree</label>
                                        <div className="input-with-icon">
                                            <Globe size={18} className="input-icon"/>
                                            <input maxLength={500} type="url" className="sb-input with-icon" value={formData.kontak.website} onChange={e => setFormData({...formData, kontak: {...formData.kontak, website: e.target.value}})} placeholder="https://linktr.ee/..." />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FLOATING ACTION BAR (GLASSMORPHISM) */}
                <div className="floating-action-bar">
                    <div className="fab-content">
                        <button type="button" onClick={() => navigate("/admin")} className="btn-secondary"><ArrowLeft size={18}/> Kembali</button>
                        <div className="fab-right">
                            <span className="save-status">{saving ? 'Menyinkronkan Data...' : 'Semua perubahan siap disimpan'}</span>
                            <button type="submit" className="btn-success" disabled={saving}>
                                {saving ? <Loader2 className="spin" size={20}/> : <Save size={20}/>} 
                                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET ---

export default KelolaTentang;