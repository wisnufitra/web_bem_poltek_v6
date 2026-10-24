// src/pages/admin/KelolaBeranda.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout';
import { logActivity } from '../utils/logActivity';
import { resizeImageToFile, uploadToGoogleDrive } from '../utils/driveUpload';

import {
  Save,
  ArrowLeft,
  Image as ImageIcon,
  Trash2,
  ShieldAlert,
  MoveVertical,
  Info,
  Youtube,
  Map,
  Eye,
  CheckCircle2,
  AlertCircle,
  Maximize,
  Loader2,
} from 'lucide-react';

const Toast = ({ message, type = 'success', clear }) => {
    useEffect(() => { 
        const timer = setTimeout(clear, 3000); 
        return () => clearTimeout(timer); 
    }, [clear]);

    return (
        <div className={`toast-notification ${type}`}>
            {type === 'success' ? <CheckCircle2 size={18}/> : <AlertCircle size={18}/>} 
            {message}
        </div>
    );
};

const KelolaBeranda = () => {
    const navigate = useNavigate();
    const { activeRole, profil } = useAdmin();
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    // ✅ Struktur Data Default
    const defaultData = {
        heroImage: '',
        heroTitle: 'Selamat Datang di Website Resmi BEM KM Poltek Nuklir',
        heroSubtitle: 'Mengabdi dengan Aksi, Berkarya untuk Negeri. Bersama membangun KM Poltek Nuklir yang lebih baik.',
        heroPos: 50, 
        heroZoom: 100,
        videoUrl: 'https://www.youtube.com/embed/gpOL94CNMbw', 
        videoAutoplay: true, 
        mapUrl: 'https://www.google.com/maps/embed?pb=...'
    };
    
    const [formData, setFormData] = useState(defaultData);
    const [heroImageFile, setHeroImageFile] = useState(null);

    useEffect(() => {
        if (!isAuthorized) { setLoading(false); return; }

        const fetchData = async () => {
            try {
                const docSnap = await getDoc(doc(db, 'halaman', 'beranda_terstruktur'));
                if (docSnap.exists()) {
                    setFormData({ ...defaultData, ...docSnap.data() });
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

    const handleSimpan = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            let dataToSave = formData;
            if (heroImageFile) {
                const driveUrl = await uploadToGoogleDrive(heroImageFile, ["Halaman_Statis", "Beranda"], true);
                dataToSave = { ...formData, heroImage: driveUrl };
            }
            await setDoc(doc(db, 'halaman', 'beranda_terstruktur'), dataToSave);
            setFormData(dataToSave);
            setHeroImageFile(null);
            await logActivity('Memperbarui Halaman Beranda Utama');
            showToast('Halaman Beranda berhasil diperbarui!');
        } catch (error) {
            showToast('Gagal menyimpan perubahan ke server.', 'error');
        } finally {
            setSaving(false);
        }
    };

    // --- RENDER EARLY RETURNS ---
    if (loading) {
        return (
            <div className="loader-center">
                <Loader2 className="spin" size={48} color="#2563eb" />
            </div>
        );
    }

    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <style>{`
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `}</style>
                <div className="denied-card">
                    <ShieldAlert size={80} color="#ef4444" style={{ margin: '0 auto' }} />
                    <h2>Akses Ditolak</h2>
                    <p>Hanya Pengurus BEM yang memiliki wewenang untuk mengakses laman ini.</p>
                    <button className="btn-back-home" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={18}/> Kembali ke Beranda
                    </button>
                </div>
            </div>
        );
    }

    // --- RENDER UTAMA ---
    return (
        <div className="admin-page">
            {toast.show && <Toast message={toast.message} type={toast.type} clear={() => setToast({ show: false, message: '', type: 'success' })} />}

            <header className="page-header header-flex">
                <div>
                    <h1 className="page-title">Redaksi Beranda Utama</h1>
                    <p className="page-subtitle">Atur konten visual dan informasi multimedia pada halaman depan website.</p>
                </div>
                <div className="header-actions">
                    <button onClick={() => window.open('/', '_blank')} className="btn-secondary outline">
                        <Eye size={18}/> Pratinjau Beranda
                    </button>
                </div>
            </header>
            
            <form onSubmit={handleSimpan} className="form-layout">
                {/* HERO BANNER SECTION */}
                <div className="admin-card fade-in full-width">
                    <div className="card-header">
                        <ImageIcon size={20} color="#2563eb"/> <h3>Sampul Utama (Hero Banner)</h3>
                    </div>
                    <div className="card-body">
                        <div className="hero-upload-container">
                            <label className="hero-upload-box" style={{ backgroundImage: `url(${formData.heroImage})`, backgroundPosition: `center ${formData.heroPos}%`, backgroundSize: `${formData.heroZoom}%`, borderStyle: formData.heroImage ? 'solid' : 'dashed' }}>
                                {!formData.heroImage && (
                                    <div className="hero-overlay">
                                        <div className="icon-circle"><ImageIcon size={32} color="#2563eb"/></div>
                                        <span className="overlay-title">Pilih atau Tarik Foto</span>
                                        <input type="file" accept="image/*" onChange={handleImageUpload} style={{display:'none'}} />
                                    </div>
                                )}
                            </label>

                            {formData.heroImage && (
                                <div className="hero-editor-panel fade-in">
                                    <h4 className="panel-title">Penyesuaian Gambar</h4>
                                    <div className="editor-group">
                                        <div className="editor-label"><MoveVertical size={14}/> Posisi Vertikal ({formData.heroPos}%)</div>
                                        <input type="range" min="0" max="100" value={formData.heroPos} onChange={(e) => setFormData({...formData, heroPos: parseInt(e.target.value)})} className="editor-slider"/>
                                    </div>
                                    <div className="editor-group">
                                        <div className="editor-label"><Maximize size={14}/> Skala Zoom ({formData.heroZoom}%)</div>
                                        <input type="range" min="100" max="250" value={formData.heroZoom} onChange={(e) => setFormData({...formData, heroZoom: parseInt(e.target.value)})} className="editor-slider"/>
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
                                <label className="sb-label">Judul Utama (Headline)</label>
                                <textarea className="sb-textarea no-resize" rows="2" value={formData.heroTitle} onChange={e => setFormData({...formData, heroTitle: e.target.value})} placeholder="e.g. Selamat Datang di BEM KM..." required></textarea>
                            </div>
                            <div className="input-group">
                                <label className="sb-label">Slogan / Sub-Judul</label>
                                <textarea className="sb-textarea no-resize" rows="2" value={formData.heroSubtitle} onChange={e => setFormData({...formData, heroSubtitle: e.target.value})} placeholder="Deskripsi singkat di bawah judul utama..." required></textarea>
                            </div>
                        </div>
                    </div>
                </div>

                {/* MULTIMEDIA SECTION */}
                <div className="split-grid mt-4">
                    {/* VIDEO YOUTUBE */}
                    <div className="col-left">
                        <div className="admin-card fade-in" style={{animationDelay:'0.1s'}}>
                            <div className="card-header"><Youtube size={20} color="#ef4444"/> <h3>Video Profil (YouTube)</h3></div>
                            <div className="card-body">
                                <div className="input-group">
                                    <label className="sb-label">Tautan Embed YouTube (URL SRC)</label>
                                    <input 
                                        type="url" 
                                        className="sb-input" 
                                        value={formData.videoUrl} 
                                        onChange={e => setFormData({...formData, videoUrl: e.target.value})} 
                                        placeholder="https://www.youtube.com/embed/..." 
                                        required
                                    />
                                </div>

                                {/* PETUNJUK YOUTUBE (ACCORDION) */}
                                <div className="guide-box mt-3">
                                    <details>
                                        <summary><Info size={16} color="#3b82f6"/> <span>Cara mendapatkan link Embed YouTube</span></summary>
                                        <div className="guide-content">
                                            <ol>
                                                <li>Buka video profil Anda di <strong>YouTube</strong>.</li>
                                                <li>Klik tombol <strong>Bagikan</strong> (Share) di bawah video.</li>
                                                <li>Pilih menu <strong>Sematkan</strong> (Embed) dengan ikon <code>&lt;&gt;</code>.</li>
                                                <li>Salin <strong>hanya tautan</strong> yang berada di dalam tanda kutip <code>src="..."</code>.</li>
                                            </ol>
                                            <div className="example-box">
                                                <span className="example-label">✅ Contoh yang benar:</span>
                                                <code>https://www.youtube.com/embed/gpOL94CNMbw</code>
                                                <span className="example-label mt-2">❌ Contoh yang salah (Link Biasa):</span>
                                                <code className="error">https://youtu.be/gpOL94CNMbw</code>
                                            </div>
                                        </div>
                                    </details>
                                </div>

                                {/* SAKELAR AUTOPLAY PREMIUM */}
                                <div className="switch-container mt-3">
                                    <label className="switch">
                                        <input 
                                            type="checkbox" 
                                            checked={formData.videoAutoplay || false} 
                                            onChange={e => setFormData({...formData, videoAutoplay: e.target.checked})} 
                                        />
                                        <span className="slider"></span>
                                    </label>
                                    <div className="switch-info">
                                        <span className="switch-title">Putar Otomatis (Autoplay)</span>
                                        <p className="switch-desc">Video berputar otomatis saat halaman dibuka (Mode senyap otomatis diaktifkan).</p>
                                    </div>
                                </div>
                                
                                {formData.videoUrl && (
                                    <div className="preview-box mt-3">
                                        <span className="preview-label">Pratinjau Video (Tanpa Autoplay):</span>
                                        <div className="iframe-wrapper">
                                            <iframe src={formData.videoUrl.split('?')[0]} title="Preview Video" frameBorder="0" allowFullScreen></iframe>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* GOOGLE MAPS */}
                    <div className="col-right">
                        <div className="admin-card fade-in" style={{animationDelay:'0.2s'}}>
                            <div className="card-header"><Map size={20} color="#10b981"/> <h3>Lokasi Sekretariat (Google Maps)</h3></div>
                            <div className="card-body">
                                <div className="input-group">
                                    <label className="sb-label">Tautan Embed Google Maps (URL SRC)</label>
                                    <input 
                                        type="url" 
                                        className="sb-input" 
                                        value={formData.mapUrl} 
                                        onChange={e => setFormData({...formData, mapUrl: e.target.value})} 
                                        placeholder="https://www.google.com/maps/embed?pb=..." 
                                        required
                                    />
                                </div>

                                {/* PETUNJUK MAPS (ACCORDION) */}
                                <div className="guide-box mt-3">
                                    <details>
                                        <summary><Info size={16} color="#10b981"/> <span>Cara mendapatkan link Embed Maps</span></summary>
                                        <div className="guide-content">
                                            <ol>
                                                <li>Cari lokasi kampus di <strong>Google Maps</strong>.</li>
                                                <li>Klik tombol <strong>Bagikan</strong> (Share).</li>
                                                <li>Pilih tab <strong>Sematkan peta</strong> (Embed a map).</li>
                                                <li>Klik <strong>Salin HTML</strong>, lalu tempel di catatan/Notepad.</li>
                                                <li>Ambil <strong>hanya tautan</strong> yang ada di dalam <code>src="..."</code>.</li>
                                            </ol>
                                            <div className="example-box">
                                                <span className="example-label">✅ Contoh yang benar:</span>
                                                <code>https://www.google.com/maps/embed?pb=!1m18!...</code>
                                                <span className="example-label mt-2">❌ Contoh yang salah (Link Biasa):</span>
                                                <code className="error">https://maps.app.goo.gl/xxxxxx</code>
                                            </div>
                                        </div>
                                    </details>
                                </div>

                                {formData.mapUrl && (
                                    <div className="preview-box mt-3">
                                        <span className="preview-label">Pratinjau Peta:</span>
                                        <div className="iframe-wrapper map-wrapper">
                                            <iframe src={formData.mapUrl} title="Preview Map" frameBorder="0" allowFullScreen loading="lazy"></iframe>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="floating-action-bar">
                    <div className="fab-content">
                        <button type="button" onClick={() => navigate("/admin")} className="btn-secondary">
                            <ArrowLeft size={18}/> Kembali
                        </button>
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

// --- STYLESHEET LENGKAP & RAPI ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f1f5f9; min-height: 100vh; padding: 32px 32px 140px 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    
    .fade-in { animation: fadeIn 0.5s ease-out forwards; opacity: 0; } 
    @keyframes fadeIn { from {opacity:0; transform:translateY(15px);} to {opacity:1; transform:translateY(0);} }
    .mt-3 { margin-top: 16px;} .mt-4 { margin-top: 24px;}
    
    /* LOADER & ACCESS DENIED */
    .loader-center { display: flex; justify-content: center; align-items: center; height: 80vh; }
    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; font-family: 'Inter', sans-serif;}
    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
    .btn-back-home:hover { opacity: 0.8; }
    
    /* HEADER LAYOUT */
    .page-header { margin-bottom: 32px; } 
    .header-flex { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px;}
    .page-title { color: #0f172a; font-size: 2.2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.1rem; margin: 8px 0 0 0; }

    /* LAYOUTING */
    .full-width { width: 100%; }
    .split-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
    .col-left, .col-right { display: flex; flex-direction: column; gap: 32px; }

    /* CARDS */
    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03); overflow: hidden; transition: box-shadow 0.3s ease;}
    .admin-card:hover { box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); }
    .card-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; align-items: center; gap: 12px;}
    .card-header h3 { margin: 0; font-size: 1.15rem; font-weight: 700; color: #0f172a;}
    .card-body { padding: 24px; background: #ffffff;}

    /* FORM ELEMENTS */
    .input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .input-group { display: flex; flex-direction: column; width: 100%;}
    .sb-label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 8px;}
    .sb-input, .sb-textarea { width: 100%; padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 1rem; font-family: inherit; outline: none; background: #f8fafc; transition: all 0.2s ease; color: #0f172a;}
    .sb-input:focus, .sb-textarea:focus { background: #ffffff; border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15);}
    .sb-textarea { resize: vertical; line-height: 1.6; }
    .sb-textarea.no-resize { resize: none; }

    /* TOGGLE SWITCH PREMIUM */
    .switch-container { display: flex; align-items: center; gap: 16px; padding: 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; transition: 0.2s;}
    .switch-container:hover { border-color: #cbd5e1; }
    .switch { position: relative; display: inline-block; width: 48px; height: 26px; flex-shrink: 0;}
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .3s; border-radius: 34px; }
    .slider:before { position: absolute; content: ""; height: 20px; width: 20px; left: 3px; bottom: 3px; background-color: white; transition: .3s cubic-bezier(0.16, 1, 0.3, 1); border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.15);}
    input:checked + .slider { background-color: #10b981; }
    input:checked + .slider:before { transform: translateX(22px); }
    .switch-info { display: flex; flex-direction: column; gap: 4px;}
    .switch-title { font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .switch-desc { font-size: 0.85rem; color: #64748b; margin: 0; line-height: 1.4;}

    /* PREVIEW BOX UNTUK IFRAME */
    .preview-box { background: #f8fafc; padding: 16px; border-radius: 16px; border: 1px solid #e2e8f0;}
    .preview-label { display: block; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 12px;}
    .iframe-wrapper { position: relative; width: 100%; padding-bottom: 56.25%; border-radius: 12px; overflow: hidden; background: #000; box-shadow: inset 0 0 10px rgba(0,0,0,0.5);}
    .iframe-wrapper iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none; }
    .map-wrapper { padding-bottom: 60%; background: #e2e8f0; }

    /* HERO UPLOADER ENHANCED */
    .hero-upload-container { position: relative; display: grid; grid-template-columns: 1fr 280px; gap: 24px; }
    .hero-upload-box { width: 100%; aspect-ratio: 21/9; border-radius: 16px; background-color: #f1f5f9; background-repeat: no-repeat; transition: background-position 0.1s, background-size 0.1s; overflow: hidden; cursor: pointer; border: 2px dashed #cbd5e1; display: flex; align-items: center; justify-content: center;}
    .hero-upload-box:hover { border-color: #94a3b8; background-color: #e2e8f0; }
    .hero-overlay { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #64748b; }
    .icon-circle { width: 64px; height: 64px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-bottom: 8px;}
    
    .hero-editor-panel { background: #f8fafc; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 16px; }
    .editor-group { display: flex; flex-direction: column; gap: 8px; }
    .editor-label { font-size: 0.8rem; font-weight: 600; color: #64748b; display: flex; align-items: center; gap: 6px; }
    .editor-slider { -webkit-appearance: none; width: 100%; height: 8px; background: #e2e8f0; border-radius: 4px; outline: none; }
    .editor-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; background: white; border-radius: 50%; cursor: pointer; border: 2px solid #3b82f6; box-shadow: 0 2px 4px rgba(0,0,0,0.1);}
    
    .editor-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: auto; }
    .btn-edit-tool { padding: 10px; border-radius: 10px; font-size: 0.85rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: 0.2s; border: 1px solid transparent;}
    .btn-edit-tool.primary { background: white; border-color: #e2e8f0; color: #0f172a;}
    .btn-edit-tool.danger { background: #fef2f2; color: #ef4444; }

    /* PETUNJUK PINTAR (ACCORDION) */
    .guide-box details { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; transition: 0.3s; }
    .guide-box details[open] { background: white; border-color: #cbd5e1; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
    .guide-box summary { padding: 14px 16px; font-weight: 600; font-size: 0.95rem; color: #334155; cursor: pointer; display: flex; align-items: center; gap: 10px; user-select: none; list-style: none; }
    .guide-box summary::-webkit-details-marker { display: none; }
    .guide-box summary:hover { background: #f1f5f9; border-radius: 12px; }
    .guide-content { padding: 0 16px 16px 16px; font-size: 0.9rem; color: #475569; border-top: 1px dashed #e2e8f0; margin-top: 8px; padding-top: 12px;}
    .guide-content ol { margin: 0; padding-left: 20px; line-height: 1.6; }
    .guide-content li { margin-bottom: 6px; }
    .example-box { background: #f1f5f9; padding: 12px; border-radius: 8px; margin-top: 12px; display: flex; flex-direction: column; gap: 4px;}
    .example-label { font-size: 0.8rem; font-weight: 700; color: #64748b; }
    .example-box code { background: white; padding: 8px 10px; border-radius: 6px; font-family: monospace; font-size: 0.85rem; color: #10b981; border: 1px solid #d1fae5; word-break: break-all;}
    .example-box code.error { color: #ef4444; border-color: #fee2e2; }

    /* BUTTONS & FAB */
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 20px; border-radius: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; font-size: 0.95rem;}
    .btn-success { background-color: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.2s ease; font-size: 1rem;}
    
    .floating-action-bar { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); width: 100%; max-width: 900px; padding: 0 24px; z-index: 100; }
    .fab-content { background: rgba(255,255,255,0.75); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); padding: 16px 20px; border-radius: 24px; border: 1px solid rgba(255,255,255,0.6); display: flex; justify-content: space-between; align-items: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15);}
    .fab-right { display: flex; align-items: center; gap: 20px;}
    .save-status { font-size: 0.9rem; font-weight: 500; color: #64748b;}

    /* TOAST ANIMATION */
    .toast-notification { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 28px; border-radius: 100px; z-index: 9999; font-weight: 600; display: flex; align-items: center; gap: 10px; animation: slideDown 0.4s; }
    .toast-notification.success { background-color: #0f172a; color: white; }
    
    @keyframes slideDown { from { transform: translate(-50%, -30px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }

    /* RESPONSIVE DESIGN */
    @media (max-width: 1024px) { 
        .split-grid, .input-row { grid-template-columns: 1fr; gap: 24px; } 
        .hero-upload-container { grid-template-columns: 1fr; } 
    }
    @media (max-width: 768px) { 
        .admin-page { padding: 24px 16px 140px 16px; } 
        .fab-content { flex-direction: column; gap: 16px; align-items: stretch;} 
        .fab-right { flex-direction: column-reverse; width: 100%;} 
    }
`;

export default KelolaBeranda;