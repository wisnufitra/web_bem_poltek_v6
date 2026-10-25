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
import { createStyleElement } from '../utils/cspSafeStyle';
import PasswordStrengthBar from '../components/PasswordStrengthBar';
import { CSS_STYLES } from './AdminProfil.styles';
import { writeDirectoryEntry } from '../utils/userDirectory';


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
        const styleSheet = createStyleElement();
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
            await writeDirectoryEntry(user.uid, profilData.namaTampilan);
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
                            <button aria-label="Tutup" onClick={() => setCropModalOpen(false)} className="btn-close-modal"><X size={20}/></button>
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
                                    <img loading="lazy" decoding="async" 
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
                                            <input maxLength={254} type="email" value={profilData.email || ''} disabled title="Email otentikasi tidak dapat diubah" />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Nama Lengkap <span className="req">*</span></label>
                                        <div className="input-box">
                                            <UserRound className="icon" size={18} />
                                            <input maxLength={300} name="namaTampilan" value={profilData.namaTampilan} onChange={handleProfilChange} required placeholder="Masukkan nama lengkap sesuai KTM" />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Nomor Induk Mahasiswa</label>
                                            <div className="input-box">
                                                <Hash className="icon" size={18} />
                                                <input maxLength={300} name="nim" value={profilData.nim} onChange={handleProfilChange} placeholder="Contoh: 01200000" />
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>Program Studi</label>
                                            <div className="input-box">
                                                <GraduationCap className="icon" size={18} />
                                                <input maxLength={300} name="prodi" value={profilData.prodi} onChange={handleProfilChange} placeholder="Contoh: Elektronika Instrumentasi" />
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
                                            <input maxLength={300} name="instagram" value={profilData.instagram} onChange={handleProfilChange} placeholder="@username_anda" />
                                        </div>
                                    </div>
                                    <div className="form-group" style={{marginBottom: 0}}>
                                        <label>LinkedIn Username</label>
                                        <div className="input-box">
                                            <Linkedin className="icon" size={18} />
                                            <input maxLength={500} name="linkedin" value={profilData.linkedin} onChange={handleProfilChange} placeholder="id-linkedin-anda" />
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
                                            <button type="button" onClick={() => setShowOldPassword(!showOldPassword)} className="btn-eye" aria-label={showOldPassword ? 'Sembunyikan password lama' : 'Tampilkan password lama'}>{showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                        </div>
                                    </div>
                                    
                                    <div className="form-row">
                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>Kata Sandi Baru <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showNewPassword ? "text" : "password"} name="newPassword" value={passwordData.newPassword} onChange={handlePasswordChange} required placeholder="Minimal 6 karakter" />
                                                <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="btn-eye" aria-label={showNewPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'}>{showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                            </div>
                                            {passwordData.newPassword.length > 0 && <PasswordStrengthBar score={passwordStrength} className="password-strength" textClassName="" />}
                                        </div>

                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>Ulangi Sandi Baru <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showConfirmNewPassword ? "text" : "password"} name="confirmNewPassword" value={passwordData.confirmNewPassword} onChange={handlePasswordChange} required placeholder="Ketik ulang sandi baru" />
                                                <button type="button" onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)} className="btn-eye" aria-label={showConfirmNewPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}>{showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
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

export default AdminProfil;