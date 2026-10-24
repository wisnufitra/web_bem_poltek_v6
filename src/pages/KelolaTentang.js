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
    Save, ArrowLeft, Image as ImageIcon, Trash2, ShieldAlert, MoveVertical,
    Target, Flag, BookOpen, Share2, Mail, Phone, Instagram, Globe, 
    Plus, Loader2, ArrowUp, ArrowDown, Eye, CheckCircle2, AlertCircle, Maximize
} from 'lucide-react';

// --- KOMPONEN BANTUAN ---
const Toast = ({ message, type = 'success', clear }) => {
    useEffect(() => { const timer = setTimeout(clear, 3000); return () => clearTimeout(timer); }, [clear]);
    return (
        <div className={`toast-notification ${type}`}>
            {type === 'success' ? <CheckCircle2 size={18}/> : <AlertCircle size={18}/>} 
            {message}
        </div>
    );
};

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
                <style>{`
                    .access-denied-wrapper { height: calc(100vh - 100px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Inter', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .ab-btn:hover { background: #1e293b; transform: translateY(-2px); }
                `}</style>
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
            {toast.show && <Toast message={toast.message} type={toast.type} clear={() => setToast({ show: false, message: '', type: 'success' })} />}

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
                                <input className="sb-input" value={formData.heroTitle} onChange={e => setFormData({...formData, heroTitle: e.target.value})} placeholder="e.g. Tentang BEM Poltek Nuklir" required/>
                            </div>
                            <div className="input-group">
                                <label className="sb-label">Sub-Judul (Tagline)</label>
                                <input className="sb-input" value={formData.heroSubtitle} onChange={e => setFormData({...formData, heroSubtitle: e.target.value})} placeholder="Slogan atau narasi pendek di bawah judul..." required/>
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
                                                <button type="button" onClick={() => moveMisi(index, 'up')} disabled={index === 0} className="btn-misi-ctrl" title="Naikkan"><ArrowUp size={16}/></button>
                                                <button type="button" onClick={() => moveMisi(index, 'down')} disabled={index === formData.misi.length - 1} className="btn-misi-ctrl" title="Turunkan"><ArrowDown size={16}/></button>
                                                <button type="button" onClick={() => removeMisi(index)} className="btn-misi-ctrl danger" title="Hapus"><Trash2 size={16}/></button>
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
                                            <input type="email" className="sb-input with-icon" value={formData.kontak.email} onChange={e => setFormData({...formData, kontak: {...formData.kontak, email: e.target.value}})} placeholder="admin@bem.ac.id" />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">Instagram</label>
                                        <div className="input-with-icon">
                                            <Instagram size={18} className="input-icon"/>
                                            <input type="text" className="sb-input with-icon" value={formData.kontak.instagram} onChange={e => setFormData({...formData, kontak: {...formData.kontak, instagram: e.target.value}})} placeholder="@bempolteknuklir" />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">WhatsApp (Nomor)</label>
                                        <div className="input-with-icon">
                                            <Phone size={18} className="input-icon"/>
                                            <input type="text" className="sb-input with-icon" value={formData.kontak.whatsapp} onChange={e => setFormData({...formData, kontak: {...formData.kontak, whatsapp: e.target.value}})} placeholder="62812345..." />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label className="sb-label">Tautan Khusus / Linktree</label>
                                        <div className="input-with-icon">
                                            <Globe size={18} className="input-icon"/>
                                            <input type="url" className="sb-input with-icon" value={formData.kontak.website} onChange={e => setFormData({...formData, kontak: {...formData.kontak, website: e.target.value}})} placeholder="https://linktr.ee/..." />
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
            <style>{CSS_STYLES}</style>
        </div>
    );
};

// --- STYLESHEET ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f1f5f9; min-height: 100vh; padding: 32px 32px 140px 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    
    .fade-in { animation: fadeIn 0.5s ease-out forwards; opacity: 0; } 
    @keyframes fadeIn { from {opacity:0; transform:translateY(15px);} to {opacity:1; transform:translateY(0);} }
    .mt-3 { margin-top: 16px;} .mt-4 { margin-top: 24px;}
    .loader-center { display: flex; justify-content: center; align-items: center; height: 80vh; }
    
    /* HEADER */
    .page-header { margin-bottom: 32px; } 
    .header-flex { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px;}
    .page-title { color: #0f172a; font-size: 2.2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.1rem; margin: 8px 0 0 0; }

    /* LAYOUTING */
    .full-width { width: 100%; }
    .split-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 32px; align-items: start; }
    .col-left, .col-right { display: flex; flex-direction: column; gap: 32px; }

    /* CARDS */
    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03), 0 2px 4px -1px rgba(0,0,0,0.02); overflow: hidden; transition: box-shadow 0.3s ease;}
    .admin-card:hover { box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01); }
    .card-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; align-items: center; gap: 12px;}
    .card-header h3 { margin: 0; font-size: 1.15rem; font-weight: 700; color: #0f172a;}
    .card-body { padding: 24px; background: #ffffff;}

    /* FORM ELEMENTS */
    .input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .input-group { display: flex; flex-direction: column; width: 100%;}
    .contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    
    .sb-label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 8px;}
    .char-counter { font-size: 0.8rem; font-weight: 600; color: #94a3b8;} .char-counter.text-red { color: #ef4444;}
    
    /* INPUT & TEXTAREA MODERN STYLING */
    .sb-input, .sb-textarea { width: 100%; padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 1rem; font-family: inherit; outline: none; background: #f8fafc; transition: all 0.2s ease; color: #0f172a;}
    .sb-input:focus, .sb-textarea:focus { background: #ffffff; border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15);}
    .sb-textarea { resize: vertical; line-height: 1.6; }
    .sb-textarea.no-resize { resize: none; }

    /* INPUT DENGAN IKON DI DALAMNYa */
    .input-with-icon { position: relative; display: flex; align-items: center; }
    .input-icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; transition: 0.2s ease;}
    .sb-input.with-icon { padding-left: 44px; }
    .input-with-icon:focus-within .input-icon { color: #3b82f6; }

    /* HERO UPLOADER ENHANCED */
    .hero-upload-container { 
        position: relative; 
        display: grid; 
        grid-template-columns: 1fr 280px;
        gap: 24px;
    }

    .hero-upload-box { 
        width: 100%; 
        aspect-ratio: 21/9; 
        border-radius: 16px; 
        background-color: #f1f5f9; 
        background-repeat: no-repeat;
        transition: background-position 0.1s, background-size 0.1s;
        overflow: hidden;
        cursor: pointer;
        border: 2px dashed #cbd5e1;
        display: flex; align-items: center; justify-content: center;
    }
    .hero-upload-box:hover { border-color: #94a3b8; background-color: #e2e8f0; }

    .hero-overlay {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #64748b;
    }
    .icon-circle { width: 64px; height: 64px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-bottom: 8px;}
    .overlay-title { font-weight: 700; font-size: 1.1rem; color: #1e293b;}
    .overlay-subtitle { font-size: 0.85rem; }

    .hero-editor-panel {
        background: #f8fafc;
        padding: 20px;
        border-radius: 16px;
        border: 1px solid #e2e8f0;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .panel-title { margin: 0 0 4px 0; font-size: 0.95rem; font-weight: 700; color: #0f172a;}

    .editor-group { display: flex; flex-direction: column; gap: 8px; }
    .editor-label { font-size: 0.8rem; font-weight: 600; color: #64748b; display: flex; align-items: center; gap: 6px; }

    .editor-slider {
        -webkit-appearance: none;
        width: 100%;
        height: 8px;
        background: #e2e8f0;
        border-radius: 4px;
        outline: none;
    }
    .editor-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 20px;
        height: 20px;
        background: white;
        border-radius: 50%;
        cursor: pointer;
        border: 2px solid #3b82f6;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        transition: transform 0.1s;
    }
    .editor-slider::-webkit-slider-thumb:active { transform: scale(1.1); }

    .editor-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: auto; }

    .btn-edit-tool {
        padding: 10px; border-radius: 10px; font-size: 0.85rem; font-weight: 600;
        display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: 0.2s; border: 1px solid transparent;
    }
    .btn-edit-tool.primary { background: white; border-color: #e2e8f0; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.02);}
    .btn-edit-tool.primary:hover { background: #f1f5f9; border-color: #cbd5e1; }
    .btn-edit-tool.danger { background: #fef2f2; color: #ef4444; }
    .btn-edit-tool.danger:hover { background: #fee2e2; color: #dc2626; }

    /* MISI DINAMIS */
    .misi-list-editor { display: flex; flex-direction: column; gap: 16px; }
    .misi-row { display: flex; gap: 16px; align-items: flex-start; background: #f8fafc; padding: 16px; border-radius: 16px; border: 1px solid transparent; transition: 0.2s;}
    .misi-row:hover { background: white; border-color: #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.03); transform: translateX(4px);}
    .misi-number { width: 36px; height: 36px; background: #dbeafe; color: #2563eb; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1rem; flex-shrink: 0;}
    .misi-controls { display: flex; flex-direction: column; gap: 6px; }
    
    .btn-misi-ctrl { background: white; border: 1px solid #e2e8f0; padding: 8px; border-radius: 8px; cursor: pointer; color: #64748b; transition: 0.2s;}
    .btn-misi-ctrl:hover:not(:disabled) { background: #f1f5f9; color: #0f172a; border-color: #cbd5e1;}
    .btn-misi-ctrl:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-misi-ctrl.danger:hover { background: #fef2f2; color: #ef4444; border-color: #fecaca;}
    
    .btn-add-misi { width: 100%; padding: 16px; border: 2px dashed #cbd5e1; background: transparent; border-radius: 12px; color: #64748b; font-weight: 600; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;}
    .btn-add-misi:hover { border-color: #3b82f6; color: #3b82f6; background: #eff6ff;}

    /* BUTTONS */
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 20px; border-radius: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; font-size: 0.95rem;}
    .btn-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; color: #0f172a;}
    .btn-secondary.outline { background: transparent; }
    
    .btn-success { background-color: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.2s ease; font-size: 1rem;}
    .btn-success:hover { background-color: #1e293b; transform: translateY(-2px); box-shadow: 0 10px 25px -5px rgba(15,23,42,0.3);}
    .btn-success:disabled { opacity: 0.7; cursor: not-allowed; transform: none; box-shadow: none;}

    /* FLOATING ACTION BAR (PREMIUM DOCK) */
    .floating-action-bar { 
        position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); 
        width: 100%; max-width: 900px; padding: 0 24px; z-index: 100; 
    }
    .fab-content {
        background: rgba(255,255,255,0.75); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
        padding: 16px 20px; border-radius: 24px; border: 1px solid rgba(255,255,255,0.6);
        display: flex; justify-content: space-between; align-items: center;
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(226,232,240,0.8);
    }
    .fab-right { display: flex; align-items: center; gap: 20px;}
    .save-status { font-size: 0.9rem; font-weight: 500; color: #64748b;}

    /* TOAST */
    .toast-notification { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 28px; border-radius: 100px; z-index: 9999; font-weight: 600; display: flex; align-items: center; gap: 10px; animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1); box-shadow: 0 10px 25px rgba(0,0,0,0.1);}
    .toast-notification.success { background-color: #0f172a; color: white; }
    .toast-notification.error { background-color: #ef4444; color: white; }
    
    @keyframes slideDown { from { transform: translate(-50%, -30px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }

    /* RESPONSIVE DESIGN */
    @media (max-width: 1024px) {
        .split-grid { grid-template-columns: 1fr; gap: 24px; }
        .hero-upload-container { grid-template-columns: 1fr; }
    }
    @media (max-width: 768px) {
        .admin-page { padding: 24px 16px 140px 16px; }
        .input-row, .contact-grid { grid-template-columns: 1fr; gap: 16px; }
        .fab-content { flex-direction: column; gap: 16px; align-items: stretch;}
        .fab-right { justify-content: space-between; width: 100%; flex-direction: column-reverse; gap: 12px;}
        .save-status { font-size: 0.8rem; text-align: center;}
        .btn-success, .btn-secondary { width: 100%; }
        .hero-upload-box { aspect-ratio: 16/9; }
    }
`;

export default KelolaTentang;