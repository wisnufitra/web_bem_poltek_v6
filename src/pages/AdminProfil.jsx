import React, { useState, useEffect } from 'react';
import { validatePassword } from '../utils/passwordPolicy';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import { uploadToGoogleDrive } from '../utils/driveUpload';
import Cropper from 'react-easy-crop';

import {
  Camera,
  UserRound,
  GraduationCap,
  Instagram,
  Linkedin,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  KeyRound,
  Trash2,
  Mail,
  Hash,
  ShieldCheck,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { Toast } from '../components/common/Toast';
import ConfirmDialog from '../components/common/ConfirmDialog';

// --- KOMPONEN PASSWORD STRENGTH ---
const PasswordStrengthBar = ({ score }) => {
    const getBarColor = () => {
        if (score >= 80) return '#10b981'; 
        if (score >= 60) return '#3b82f6';
        if (score >= 40) return '#f59e0b'; 
        return '#ef4444'; 
    };
    const getStrengthText = () => {
        if (score >= 80) return 'Sangat Kuat (Aman)';
        if (score >= 60) return 'Kuat';
        if (score >= 40) return 'Cukup (Tambahkan angka/simbol)';
        return 'Lemah (Minimal 6 karakter)';
    };
    return (
        <div className="password-strength">
            <div className="strength-track">
                <div className="strength-fill" style={{ width: `${score}%`, backgroundColor: getBarColor() }} />
            </div>
            <span style={{ color: getBarColor() }}>{getStrengthText()}</span>
        </div>
    );
};

// --- KOMPONEN UTAMA ---
const AdminProfil = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState({ profile: false, password: false, initial: true, photo: false });
    const [notification, setNotification] = useState(null);
    
    // MENYELARASKAN DENGAN ADMIN.JSX: Menggunakan field 'prodi'
    const [profilData, setProfilData] = useState({
        namaTampilan: '', nim: '', prodi: '', foto: '', instagram: '', linkedin: '', role_global: '', isVerifiedStudent: false
    });
    
    const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmNewPassword: '' });
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [modalState, setModalState] = useState({ isOpen: false });

    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

    // --- STATE UNTUK CROPPER FOTO ---
    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [imageSrc, setImageSrc] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [fotoFile, setFotoFile] = useState(null); // File hasil crop, menunggu diupload ke Drive saat submit

    useEffect(() => {
        const styleSheet = document.createElement("style");
        styleSheet.innerText = CSS_STYLES;
        document.head.appendChild(styleSheet);
        return () => { document.head.removeChild(styleSheet); };
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const fetchProfil = async () => {
                    const docRef = doc(db, 'users', currentUser.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        // Mapping backward compatibility jika ada yg masi pake kementerian
                        setProfilData({ 
                            ...data, 
                            email: currentUser.email,
                            prodi: data.prodi || data.programStudi || data.kementerian || ''
                        }); 
                    }
                    setLoading(prev => ({...prev, initial: false}));
                };
                fetchProfil();
            } else {
                navigate('/login');
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    useEffect(() => {
        const pass = passwordData.newPassword;
        let score = 0;
        if (pass.length > 5) score += 20; // Syarat Firebase min 6
        if (pass.length > 8) score += 20;
        if (/\d/.test(pass)) score += 20;
        if (/[A-Z]/.test(pass)) score += 20;
        if (/[^A-Za-z0-9]/.test(pass)) score += 20;
        setPasswordStrength(score > 100 ? 100 : score);
    }, [passwordData.newPassword]);

    const showNotification = (message, type = 'info') => setNotification({ message, type });
    const handleProfilChange = (e) => setProfilData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const handlePasswordChange = (e) => setPasswordData(prev => ({ ...prev, [e.target.name]: e.target.value }));

    // KOMPRESI FOTO OTOMATIS
    const handleFotoChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if(file.size > 2 * 1024 * 1024) {
            showNotification('Ukuran gambar terlalu besar. Maksimal 2MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            setImageSrc(reader.result); // Simpan foto asli ke state
            setCropModalOpen(true);     // Buka modal pemotong
            // Reset zoom & posisi setiap upload foto baru
            setZoom(1);
            setCrop({ x: 0, y: 0 });
        };
    };

    const onCropComplete = (croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    };

    const prosesPotongFoto = async () => {
        setLoading(prev => ({...prev, photo: true}));
        setCropModalOpen(false); // Tutup modal

        const image = new Image();
        image.src = imageSrc;
        image.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Target ukuran akhir 400x400
            canvas.width = 400; 
            canvas.height = 400;

            // Potong sesuai area yang dipilih pengguna
            ctx.drawImage(
                image,
                croppedAreaPixels.x,
                croppedAreaPixels.y,
                croppedAreaPixels.width,
                croppedAreaPixels.height,
                0,
                0,
                400,
                400
            );

            canvas.toBlob((blob) => {
                if (!blob) {
                    showNotification('Gagal memproses potongan foto.', 'error');
                    setLoading(prev => ({...prev, photo: false}));
                    return;
                }
                // Bungkus hasil crop (sudah 400x400) jadi File, simpan lokal dulu.
                // Upload ke Drive baru dilakukan saat klik "Simpan Profil".
                const croppedFile = new File([blob], 'profil.jpg', { type: 'image/jpeg' });
                setFotoFile(croppedFile);
                setProfilData(prev => ({ ...prev, foto: URL.createObjectURL(croppedFile) }));
                setLoading(prev => ({...prev, photo: false}));
            }, 'image/jpeg', 0.8);
        };
    };

    const confirmHapusFoto = () => {
        setModalState({
            isOpen: true, title: 'Hapus Foto Profil?',
            message: 'Foto profil akan dihapus dan dikembalikan ke avatar inisial nama secara permanen.',
            onConfirm: handleHapusFoto, confirmText: 'Hapus Foto'
        });
    };

    const handleHapusFoto = async () => {
        try {
            await updateDoc(doc(db, 'users', user.uid), { foto: '' });
            await logActivity('Menghapus foto profil');
            setProfilData(prev => ({ ...prev, foto: '' }));
            showNotification('Foto profil berhasil dihapus.', 'success');
        } catch (error) { showNotification('Gagal menghapus foto.', 'error'); }
    };

    const handleSimpanProfil = async (e) => {
        e.preventDefault();
        if (!user) return;
        setLoading(prev => ({...prev, profile: true}));

        try {
            // Jika ada foto baru (hasil crop) yang belum diupload, upload ke Drive dulu
            let fotoUrl = profilData.foto;
            if (fotoFile) {
                fotoUrl = await uploadToGoogleDrive(fotoFile, ["Foto_Profil_User", user.uid], true);
            }

            // Kita simpan ke field 'prodi' agar nyambung dengan Dashboard Admin
            await updateDoc(doc(db, 'users', user.uid), {
                namaTampilan: profilData.namaTampilan,
                nim: profilData.nim || '',
                prodi: profilData.prodi || '',
                programStudi: profilData.prodi || '', // Backup
                instagram: profilData.instagram || '',
                linkedin: profilData.linkedin || '',
                foto: fotoUrl
            });
            await logActivity('Memperbarui profil pribadi');
            setProfilData(prev => ({ ...prev, foto: fotoUrl }));
            setFotoFile(null);
            showNotification('Profil berhasil disimpan!', 'success');
        } catch (error) {
            showNotification('Gagal memperbarui profil.', 'error');
        } finally {
            setLoading(prev => ({...prev, profile: false}));
        }
    };

    const handleSimpanPassword = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmNewPassword) {
            return showNotification('Konfirmasi sandi baru tidak cocok.', 'error');
        }
        const pwError = validatePassword(passwordData.newPassword);
        if (pwError) {
            return showNotification(pwError, 'error');
        }
        setLoading(prev => ({...prev, password: true}));
        try {
            const credential = EmailAuthProvider.credential(user.email, passwordData.oldPassword);
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, passwordData.newPassword);
            await logActivity('Mengubah kata sandi akun');
            showNotification('Kata sandi berhasil diperbarui!', 'success');
            setPasswordData({ oldPassword: '', newPassword: '', confirmNewPassword: '' });
        } catch (error) {
            showNotification('Gagal: Pastikan sandi lama Anda masukkan dengan benar.', 'error');
        } finally {
            setLoading(prev => ({...prev, password: false}));
        }
    };

    if (loading.initial) {
        return (
            <div className="loading-page">
                <Loader2 className="spin" size={40} color="#2563eb" />
                <p style={{marginTop: 16}}>Menyiapkan profil Anda...</p>
            </div>
        );
    }

    return (
        <div className="profile-page">
            {notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
            <ConfirmDialog
                open={!!modalState.isOpen}
                title={modalState.title}
                message={modalState.message}
                confirmLabel={modalState.confirmText || 'Konfirmasi'}
                cancelLabel="Batal"
                danger
                onConfirm={() => { modalState.onConfirm(); setModalState({ isOpen: false }); }}
                onCancel={() => setModalState({ isOpen: false })}
            />

            {/* --- MODAL CROPPER FOTO --- */}
            {cropModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content small">
                        <div className="modal-header">
                            <h3>Sesuaikan Foto</h3>
                            <button onClick={() => setCropModalOpen(false)} className="btn-close-modal"><X size={20}/></button>
                        </div>
                        
                        <div className="modal-body" style={{ height: '350px', position: 'relative', padding: 0 }}>
                            {/* Area Cropper */}
                            <Cropper
                                image={imageSrc}
                                crop={crop}
                                zoom={zoom}
                                aspect={1} // Memaksa rasio 1:1 (Persegi)
                                cropShape="round" // Menampilkan panduan lingkaran
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropComplete={onCropComplete}
                            />
                        </div>
                        
                        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
                            <input 
                                type="range" 
                                min={1} 
                                max={3} 
                                step={0.1} 
                                value={zoom} 
                                onChange={(e) => setZoom(e.target.value)} 
                                style={{ width: '50%' }}
                            />
                            <button className="btn-pri" onClick={prosesPotongFoto}>
                                <Save size={16}/> Terapkan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="profile-container">
                <div className="page-header">
                    <div>
                        <h1 className="title">Pengaturan Profil</h1>
                        <p className="subtitle">Kelola informasi publik dan keamanan akun Anda di portal ini.</p>
                    </div>
                </div>

                <div className="profile-grid">
                    {/* --- KOLOM KIRI (ID CARD) --- */}
                    <div className="left-column">
                        <div className="id-card sticky-top">
                            <div className="id-card-header"></div>
                            <div className="id-card-body">
                                <div className="avatar-wrapper">
                                    <img 
                                        src={profilData.foto || `https://ui-avatars.com/api/?name=${(profilData.namaTampilan || 'User').replace(/\s/g, '+')}&background=1e293b&color=fff&size=200`} 
                                        alt="Profil" 
                                        className={loading.photo ? 'img-blur' : ''}
                                    />
                                    {loading.photo && <div className="avatar-loading"><Loader2 className="spin" size={24} color="#fff"/></div>}
                                    <label htmlFor="foto-upload" className="btn-edit-avatar" title="Unggah Foto Baru">
                                        <Camera size={16} />
                                    </label>
                                    <input type="file" id="foto-upload" accept="image/jpeg, image/png, image/webp" onChange={handleFotoChange} style={{display: 'none'}} />
                                </div>
                                
                                <h2>{profilData.namaTampilan || 'Nama Anda'}</h2>
                                <p className="text-nim">{profilData.nim || 'NIM Tidak Terdata'}</p>
                                
                                <div className="status-badges">
                                    <span className="badge-role"><ShieldCheck size={14}/> {profilData.role_global?.toUpperCase() || 'MAHASISWA'}</span>
                                    {/* Indikator Verifikasi dari Admin.jsx */}
                                    {!profilData.isVerifiedStudent && (
                                        <div className="alert-unverified">
                                            <AlertCircle size={14}/> Belum Terverifikasi
                                        </div>
                                    )}
                                </div>

                                {profilData.foto && (
                                    <button type="button" onClick={confirmHapusFoto} className="btn-remove-photo">
                                        <Trash2 size={14} /> Hapus Foto
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* --- KOLOM KANAN (FORM) --- */}
                    <div className="right-column">
                        <form onSubmit={handleSimpanProfil}>
                            
                            {/* CARD: INFORMASI DASAR */}
                            <div className="content-card">
                                <div className="card-heading">
                                    <h3>Informasi Dasar</h3>
                                    <p>Data identitas utama yang akan ditampilkan di sistem.</p>
                                </div>
                                <div className="card-body">
                                    <div className="form-group disabled">
                                        <label>Email Institusi (Auth)</label>
                                        <div className="input-box">
                                            <Mail className="icon" size={18} />
                                            <input type="email" value={profilData.email || ''} disabled title="Email otentikasi tidak dapat diubah" />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Nama Lengkap <span className="req">*</span></label>
                                        <div className="input-box">
                                            <UserRound className="icon" size={18} />
                                            <input name="namaTampilan" value={profilData.namaTampilan} onChange={handleProfilChange} required placeholder="Masukkan nama lengkap sesuai KTM" />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Nomor Induk Mahasiswa</label>
                                            <div className="input-box">
                                                <Hash className="icon" size={18} />
                                                <input name="nim" value={profilData.nim} onChange={handleProfilChange} placeholder="Contoh: 01200000" />
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>Program Studi</label>
                                            <div className="input-box">
                                                <GraduationCap className="icon" size={18} />
                                                <input name="prodi" value={profilData.prodi} onChange={handleProfilChange} placeholder="Contoh: Elektronika Instrumentasi" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* CARD: SOSIAL MEDIA */}
                            <div className="content-card mt-24">
                                <div className="card-heading">
                                    <h3>Sosial Media Profesional</h3>
                                    <p>Tautan ini dapat dilihat oleh Reviewer atau Kabinet BEM.</p>
                                </div>
                                <div className="card-body form-row">
                                    <div className="form-group" style={{marginBottom: 0}}>
                                        <label>Instagram Username</label>
                                        <div className="input-box">
                                            <Instagram className="icon" size={18} />
                                            <input name="instagram" value={profilData.instagram} onChange={handleProfilChange} placeholder="@username_anda" />
                                        </div>
                                    </div>
                                    <div className="form-group" style={{marginBottom: 0}}>
                                        <label>LinkedIn Username</label>
                                        <div className="input-box">
                                            <Linkedin className="icon" size={18} />
                                            <input name="linkedin" value={profilData.linkedin} onChange={handleProfilChange} placeholder="id-linkedin-anda" />
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer">
                                    <button type="submit" className="btn-primary" disabled={loading.profile}>
                                        {loading.profile ? <><Loader2 className="spin" size={18}/> Menyimpan...</> : <><Save size={18}/> Simpan Profil</>}
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* CARD: KEAMANAN AKUN */}
                        <form onSubmit={handleSimpanPassword}>
                            <div className="content-card border-danger mt-24">
                                <div className="card-heading bg-danger-light">
                                    <h3 style={{color: '#991b1b', display:'flex', alignItems:'center', gap:8}}><KeyRound size={20}/> Keamanan Akun</h3>
                                    <p style={{color: '#b91c1c'}}>Perbarui kata sandi secara berkala untuk mencegah kebocoran data.</p>
                                </div>
                                <div className="card-body">
                                    <div className="form-group">
                                        <label>Kata Sandi Saat Ini <span className="req">*</span></label>
                                        <div className="input-box">
                                            <LockKeyhole className="icon" size={18} />
                                            <input type={showOldPassword ? "text" : "password"} name="oldPassword" value={passwordData.oldPassword} onChange={handlePasswordChange} required placeholder="Ketik sandi yang Anda gunakan untuk login" />
                                            <button type="button" onClick={() => setShowOldPassword(!showOldPassword)} className="btn-eye">{showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                        </div>
                                    </div>
                                    
                                    <div className="form-row">
                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>Kata Sandi Baru <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showNewPassword ? "text" : "password"} name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} required placeholder="Minimal 6 karakter" />
                                                <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="btn-eye">{showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                            </div>
                                            {passwordData.newPassword.length > 0 && <PasswordStrengthBar score={passwordStrength} />}
                                        </div>

                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>Ulangi Sandi Baru <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showConfirmNewPassword ? "text" : "password"} name="confirmNewPassword" value={passwordData.confirmNewPassword} onChange={handlePasswordChange} required placeholder="Ketik ulang sandi baru" />
                                                <button type="button" onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)} className="btn-eye">{showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                            </div>
                                            {passwordData.confirmNewPassword && passwordData.newPassword !== passwordData.confirmNewPassword && (
                                                <span style={{fontSize: '0.75rem', color: '#ef4444', fontWeight: 600, display: 'block', marginTop: '6px'}}>Kata sandi tidak cocok!</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer bg-danger-light" style={{borderTop: '1px solid #fecaca'}}>
                                    <button type="submit" className="btn-danger" disabled={loading.password}>
                                        {loading.password ? <><Loader2 className="spin" size={18}/> Memproses...</> : 'Ganti Kata Sandi'}
                                    </button>
                                </div>
                            </div>
                        </form>

                    </div>
                </div>
            </div>
        </div>
    );
};

// --- CSS STYLES ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

    .profile-page { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #f8fafc; min-height: calc(100vh - 88px); padding: 40px 20px; color: #0f172a; }
    .loading-page { height: 70vh; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #64748b; font-weight: 600; font-size: 1.1rem;}
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }

    .profile-container { max-width: 1100px; margin: 0 auto; }
    .page-header { margin-bottom: 32px; }
    .title { font-size: 2.2rem; font-weight: 800; margin: 0 0 8px 0; color: #0f172a; letter-spacing: -0.5px; }
    .subtitle { font-size: 1.05rem; color: #64748b; margin: 0; }

    /* GRID LAYOUT */
    .profile-grid { display: flex; flex-direction: column; gap: 32px; }
    @media (min-width: 900px) {
        .profile-grid { display: grid; grid-template-columns: 320px 1fr; align-items: start; gap: 40px; }
        .sticky-top { position: sticky; top: 110px; }
    }

    .mt-24 { margin-top: 24px; }

    /* ID CARD (LEFT COLUMN) */
    .id-card { background: white; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); text-align: center; transition: 0.3s; }
    .id-card:hover { box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border-color: #cbd5e1; }
    .id-card-header { height: 120px; background: linear-gradient(135deg, #2563eb, #1e40af); }
    .id-card-body { padding: 0 24px 32px; position: relative; margin-top: -60px; }
    
    .avatar-wrapper { position: relative; width: 120px; height: 120px; margin: 0 auto 16px; border-radius: 50%; border: 4px solid white; background: white; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    .avatar-wrapper img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; transition: 0.3s; }
    .avatar-wrapper .img-blur { filter: blur(2px) grayscale(50%); }
    .avatar-loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.4); border-radius: 50%; }
    
    .btn-edit-avatar { position: absolute; bottom: 4px; right: 4px; background: #2563eb; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
    .btn-edit-avatar:hover { background: #1d4ed8; transform: scale(1.1); }
    
    .id-card-body h2 { font-size: 1.4rem; font-weight: 800; margin: 0; color: #0f172a; line-height: 1.2; }
    .text-nim { color: #64748b; font-size: 0.95rem; margin: 4px 0 20px; font-family: monospace; font-weight: 600; letter-spacing: 1px; }
    
    .status-badges { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 24px; }
    .badge-role { display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; color: #475569; padding: 6px 16px; border-radius: 20px; font-size: 0.75rem; font-weight: 800; border: 1px solid #e2e8f0; letter-spacing: 0.5px; }
    .alert-unverified { display: inline-flex; align-items: center; gap: 6px; background: #fffbeb; color: #d97706; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; border: 1px solid #fde68a; }

    .btn-remove-photo { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; padding: 12px; background: white; color: #ef4444; border: 1px dashed #fca5a5; border-radius: 12px; font-weight: 700; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; }
    .btn-remove-photo:hover { background: #fef2f2; border-color: #ef4444; }

    /* CONTENT CARDS (RIGHT COLUMN) */
    .right-column { display: flex; flex-direction: column; }
    .content-card { background: white; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); overflow: hidden; transition: 0.3s; }
    .content-card:hover { border-color: #cbd5e1; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
    .content-card.border-danger { border-color: #fecaca; }
    .content-card.border-danger:hover { border-color: #fca5a5; }
    
    .card-heading { padding: 24px 32px; border-bottom: 1px solid #f1f5f9; }
    .card-heading.bg-danger-light { background: #fef2f2; border-bottom-color: #fecaca; }
    .card-heading h3 { margin: 0 0 6px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
    .card-heading p { margin: 0; font-size: 0.95rem; color: #64748b; line-height: 1.5; }
    
    .card-body { padding: 32px; }
    .card-footer { padding: 20px 32px; background: #f8fafc; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; }

    /* FORMS */
    .form-row { display: grid; grid-template-columns: 1fr; gap: 24px; }
    @media (min-width: 640px) { .form-row { grid-template-columns: 1fr 1fr; } }
    
    .form-group { margin-bottom: 24px; }
    .form-group label { display: block; margin-bottom: 10px; font-size: 0.9rem; font-weight: 700; color: #1e293b; }
    .req { color: #ef4444; }
    
    .input-box { position: relative; display: flex; align-items: center; }
    .input-box .icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; }
    .input-box input { width: 100%; padding: 14px 16px 14px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; background: #fff; transition: all 0.2s; outline: none; box-sizing: border-box;}
    .input-box input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); background: #f8fafc; }
    .input-box input::placeholder { color: #94a3b8; }
    
    .form-group.disabled .input-box input { background: #f1f5f9; color: #64748b; cursor: not-allowed; border-color: #e2e8f0; font-weight: 600;}
    
    .btn-eye { position: absolute; right: 12px; background: none; border: none; color: #94a3b8; cursor: pointer; padding: 6px; display: flex; align-items: center; border-radius: 8px; transition: 0.2s;}
    .btn-eye:hover { color: #0f172a; background: #f1f5f9; }

    /* BUTTONS */
    .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 14px 28px; background: #2563eb; color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 6px rgba(37, 99, 235, 0.2); }
    .btn-primary:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 12px rgba(37, 99, 235, 0.3); }
    .btn-primary:disabled { background: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; }

    .btn-danger { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 14px 28px; background: #ef4444; color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 6px rgba(239, 68, 68, 0.2); }
    .btn-danger:hover:not(:disabled) { background: #dc2626; transform: translateY(-2px); box-shadow: 0 6px 12px rgba(239, 68, 68, 0.3); }
    .btn-danger:disabled { background: #fca5a5; cursor: not-allowed; box-shadow: none; transform: none; }

    /* PASSWORD STRENGTH */
    .password-strength { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
    .strength-track { height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .strength-fill { height: 100%; border-radius: 3px; transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.4s; }
    .password-strength span { font-size: 0.75rem; font-weight: 800; text-align: right; text-transform: uppercase; letter-spacing: 0.5px;}

    /* TOAST MODERN (TOP RIGHT) */
    .toast-modern { position: fixed; top: 30px; right: 30px; background: white; padding: 16px 20px 16px 16px; border-radius: 16px; display: flex; align-items: flex-start; gap: 14px; z-index: 10000; box-shadow: 0 15px 35px -5px rgba(0,0,0,0.15); animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1); border-left: 6px solid; max-width: 350px; }
    .toast-modern.success { border-left-color: #10b981; }
    .toast-modern.error { border-left-color: #ef4444; }
    .toast-icon { padding: 4px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
    .toast-modern.success .toast-icon { background: #dcfce7; color: #16a34a; }
    .toast-modern.error .toast-icon { background: #fee2e2; color: #dc2626; }
    .toast-content { display: flex; flex-direction: column; gap: 4px; padding-right: 12px;}
    .toast-title { font-weight: 800; font-size: 0.95rem; color: #0f172a; }
    .toast-msg { font-size: 0.85rem; color: #475569; line-height: 1.4; }
    .toast-close { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0; display: flex; align-items: center; }
    .toast-close:hover { color: #0f172a; }

    /* MODAL */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px); animation: fadeIn 0.2s ease; padding: 20px;}
    .modal-content { background: white; width: 100%; max-width: 450px; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: zoomIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .modal-header { padding: 20px 28px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; background: #f8fafc; }
    .modal-header h3 { margin: 0; font-size: 1.2rem; color: #0f172a; font-weight: 800; }
    .btn-close { background: white; border: 1px solid #e2e8f0; width: 32px; height: 32px; border-radius: 50%; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .btn-close:hover { background: #fee2e2; color: #ef4444; border-color: #fca5a5; transform: rotate(90deg);}
    .modal-body { padding: 28px; color: #475569; font-size: 1rem; line-height: 1.6; }
    .modal-body p { margin: 0; }
    .modal-footer { padding: 20px 28px; display: flex; justify-content: flex-end; gap: 16px; background: #f8fafc; border-top: 1px solid #f1f5f9; }
    
    .btn-secondary { padding: 12px 24px; background: white; color: #475569; border: 1px solid #cbd5e1; border-radius: 12px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-size: 0.95rem;}
    .btn-secondary:hover { background: #f1f5f9; color: #0f172a; border-color: #94a3b8; }

    /* ANIMATIONS */
    @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes zoomIn { from { transform: scale(0.95) translateY(10px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
`;

export default AdminProfil;