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
  Maximize,
  Loader2,
} from 'lucide-react';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './KelolaBeranda.styles';
import { Toast } from '../components/common/Toast';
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
        heroTitle: 'Selamat Datang di Website Resmi BEM Poltek Nuklir',
        heroSubtitle: 'Mengabdi dengan Aksi, Berkarya untuk Negeri. Bersama membangun KM Poltek Nuklir yang lebih baik.',
        heroPos: 50, 
        heroZoom: 100,
        videoUrl: 'https://www.youtube.com/embed/gpOL94CNMbw', 
        videoAutoplay: true, 
        mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3953.1075750779455!2d110.4117637!3d-7.7784172!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a5996aaaaaaab%3A0xdd5277d8652c4602!2sIndonesian%20Polytechnic%20of%20Nuclear%20Technology!5e0!3m2!1sen!2sid!4v1759900105221!5m2!1sen!2sid'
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
                showToast('Gagal memuat data. Muat ulang halaman sebelum menyimpan agar isi yang tersimpan tidak tertimpa nilai bawaan.', 'error');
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
                <InlineCss css={INLINE_CSS_1} />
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
            {toast.show && <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false, message: '', type: 'success' })} />}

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
                                <textarea className="sb-textarea no-resize" rows="2" value={formData.heroTitle} onChange={e => setFormData({...formData, heroTitle: e.target.value})} placeholder="e.g. Selamat Datang di BEM Poltek Nuklir..." required></textarea>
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
                                    <input maxLength={500} 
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
                                    <input maxLength={500} 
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
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- STYLESHEET LENGKAP & RAPI ---

export default KelolaBeranda;