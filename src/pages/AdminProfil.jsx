import React, { useState, useEffect, useMemo } from 'react';
import { validatePasswordKey } from '../utils/passwordPolicy';
import { useI18n } from '../i18n/I18nProvider';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import { useAdmin } from '../layouts/AdminLayout';
import { pisahPenugasan, gabungRiwayat } from '../utils/jabatan';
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
import { cleanNim } from '../utils/registerValidation';
import { canonicalProdiName } from '../utils/prodi';


// --- KOMPONEN UTAMA ---
const AdminProfil = () => {
    const navigate = useNavigate();
    const { t, formatDate } = useI18n();
    const { sysConfig } = useAdmin() || {};
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState({ profile: false, password: false, initial: true, photo: false });
    const [notification, setNotification] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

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
                    try {
                        const docRef = doc(db, 'users', currentUser.uid);
                        const docSnap = await getDoc(docRef);
                        if (docSnap.exists()) {
                            const data = docSnap.data();
                            // Mapping backward compatibility jika ada yg masi pake kementerian.
                            // Kolom teks dinormalkan ke '' agar input tidak berpindah dari tak-terkontrol ke terkontrol.
                            setProfilData({
                                ...data,
                                namaTampilan: data.namaTampilan || '',
                                nim: data.nim || '',
                                foto: data.foto || '',
                                instagram: data.instagram || '',
                                linkedin: data.linkedin || '',
                                email: currentUser.email,
                                prodi: data.prodi || data.programStudi || data.kementerian || ''
                            });
                        }
                        setLoadFailed(false);
                    } catch (error) {
                        // Dulu tanpa try/catch: bila pembacaan gagal, layar "Menyiapkan profil Anda..." tidak pernah selesai.
                        console.error('Gagal memuat profil:', error);
                        setLoadFailed(true);
                    } finally {
                        setLoading(prev => ({...prev, initial: false}));
                    }
                };
                fetchProfil();
            } else {
                navigate('/login');
            }
        });
        return () => unsubscribe();
    }, [navigate, reloadTick]);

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

    // `message` = kunci kamus (diterjemahkan saat render, jadi ikut berganti bila bahasa diganti saat toast tampil).
    const showNotification = (message, type = 'info', vars) => setNotification({ message, type, vars });
    const handleProfilChange = (e) => setProfilData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const handlePasswordChange = (e) => setPasswordData(prev => ({ ...prev, [e.target.name]: e.target.value }));

    // KOMPRESI FOTO OTOMATIS
    const handleFotoChange = (e) => {
        const file = e.target.files[0];
        // kosongkan input agar memilih berkas yang sama dua kali tetap memicu perubahan
        e.target.value = '';
        if (!file) return;

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            showNotification('panel.profile.msg.photoFormat', 'error');
            return;
        }
        if(file.size > 2 * 1024 * 1024) {
            showNotification('panel.profile.msg.photoSize', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => showNotification('panel.profile.msg.photoRead', 'error');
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
        // area potong belum dihitung (gambar belum selesai dimuat): jangan lanjut agar tidak error
        if (!croppedAreaPixels) {
            showNotification('panel.profile.msg.cropNotReady', 'error');
            return;
        }
        setLoading(prev => ({...prev, photo: true}));
        setCropModalOpen(false); // Tutup modal

        const image = new Image();
        image.onerror = () => {
            showNotification('panel.profile.msg.cropFail', 'error');
            setLoading(prev => ({...prev, photo: false}));
        };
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
                    showNotification('panel.profile.msg.cropFail', 'error');
                    setLoading(prev => ({...prev, photo: false}));
                    return;
                }
                // Bungkus hasil crop (sudah 400x400) jadi File, simpan lokal dulu.
                // Upload ke Drive baru dilakukan saat klik "Simpan Profil".
                const croppedFile = new File([blob], 'profil.jpg', { type: 'image/jpeg' });
                setFotoFile(croppedFile);
                setProfilData(prev => {
                    if (prev.foto && prev.foto.startsWith('blob:')) URL.revokeObjectURL(prev.foto);
                    return { ...prev, foto: URL.createObjectURL(croppedFile) };
                });
                setLoading(prev => ({...prev, photo: false}));
            }, 'image/jpeg', 0.8);
        };
    };

    const confirmHapusFoto = () => {
        setModalState({
            // title/message/confirmText = kunci kamus, diterjemahkan saat render
            isOpen: true, title: 'panel.profile.deletePhotoTitle',
            message: 'panel.profile.deletePhotoMessage',
            onConfirm: handleHapusFoto, confirmText: 'panel.profile.removePhoto'
        });
    };

    const handleHapusFoto = async () => {
        try {
            await updateDoc(doc(db, 'users', user.uid), { foto: '' });
            await logActivity('Menghapus foto profil');
            // juga buang foto baru yang belum disimpan, supaya tidak terunggah diam-diam pada "Simpan Profil" berikutnya
            setFotoFile(null);
            setProfilData(prev => {
                if (prev.foto && prev.foto.startsWith('blob:')) URL.revokeObjectURL(prev.foto);
                return { ...prev, foto: '' };
            });
            showNotification('panel.profile.msg.photoDeleted', 'success');
        } catch (error) { showNotification('panel.profile.msg.photoDeleteFail', 'error'); }
    };

    const handleSimpanProfil = async (e) => {
        e.preventDefault();
        if (!user || loading.profile) return;

        // Validasi sisi klien (rules hanya membatasi KOLOM yang boleh diubah, bukan isinya)
        const nama = (profilData.namaTampilan || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
        const nim = cleanNim(profilData.nim || '');
        const prodi = canonicalProdiName((profilData.prodi || '').replace(/\s+/g, ' ').trim());
        const instagram = (profilData.instagram || '').trim();
        const linkedin = (profilData.linkedin || '').trim();
        if (nama.length < 3) return showNotification('panel.profile.msg.nameShort', 'error');
        if (!/\p{L}/u.test(nama)) return showNotification('panel.profile.msg.nameLetters', 'error');
        if (nama.length > 120) return showNotification('panel.profile.msg.nameLong', 'error');
        // NIM boleh kosong (akun admin/panitia); bila diisi harus wajar
        if (nim && (nim.length > 24 || !/^[A-Z0-9./-]+$/.test(nim))) {
            return showNotification('panel.profile.msg.nimInvalid', 'error');
        }
        if (prodi.length > 100) return showNotification('panel.profile.msg.prodiLong', 'error');
        if (instagram && (/\s/.test(instagram) || instagram.length > 100)) {
            return showNotification('panel.profile.msg.instagramInvalid', 'error');
        }
        if (linkedin && (/\s/.test(linkedin) || linkedin.length > 200)) {
            return showNotification('panel.profile.msg.linkedinInvalid', 'error');
        }

        setLoading(prev => ({...prev, profile: true}));

        let stage = 'simpan';
        try {
            // Jika ada foto baru (hasil crop) yang belum diupload, upload ke Drive dulu
            let fotoUrl = profilData.foto;
            if (fotoFile) {
                stage = 'unggah';
                fotoUrl = await uploadToGoogleDrive(fotoFile, ["Foto_Profil_User", user.uid], true);
                stage = 'simpan';
            }

            // Kita simpan ke field 'prodi' agar nyambung dengan Dashboard Admin.
            // Semua kolom di bawah ada dalam daftar putih update-sendiri di firestore.rules.
            await updateDoc(doc(db, 'users', user.uid), {
                namaTampilan: nama,
                nim,
                prodi,
                programStudi: prodi, // Backup
                instagram,
                linkedin,
                foto: fotoUrl
            });
            await writeDirectoryEntry(user.uid, nama);
            await logActivity('Memperbarui profil pribadi');
            setProfilData(prev => {
                if (prev.foto && prev.foto.startsWith('blob:') && prev.foto !== fotoUrl) URL.revokeObjectURL(prev.foto);
                return { ...prev, namaTampilan: nama, nim, prodi, instagram, linkedin, foto: fotoUrl };
            });
            setFotoFile(null);
            showNotification('panel.profile.msg.saved', 'success');
        } catch (error) {
            if (stage === 'unggah') {
                showNotification('panel.profile.msg.uploadFailed', 'error');
            } else if (error && error.code === 'permission-denied') {
                showNotification('panel.profile.msg.permissionDenied', 'error');
            } else {
                showNotification('panel.profile.msg.saveFailed', 'error');
            }
        } finally {
            setLoading(prev => ({...prev, profile: false}));
        }
    };

    const handleSimpanPassword = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmNewPassword) {
            return showNotification('panel.profile.msg.confirmMismatch', 'error');
        }
        const pwErrorKey = validatePasswordKey(passwordData.newPassword);
        if (pwErrorKey) {
            return showNotification(pwErrorKey, 'error');
        }
        if (passwordData.newPassword === passwordData.oldPassword) {
            return showNotification('panel.profile.msg.passwordSame', 'error');
        }
        if (!user || !user.email) return showNotification('panel.profile.msg.noPassword', 'error');
        setLoading(prev => ({...prev, password: true}));
        try {
            const credential = EmailAuthProvider.credential(user.email, passwordData.oldPassword);
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, passwordData.newPassword);
            await logActivity('Mengubah kata sandi akun');
            showNotification('panel.profile.msg.passwordChanged', 'success');
            setPasswordData({ oldPassword: '', newPassword: '', confirmNewPassword: '' });
        } catch (error) {
            const code = error && error.code;
            if (code === 'auth/too-many-requests') showNotification('panel.profile.msg.tooManyRequests', 'error');
            else if (code === 'auth/network-request-failed') showNotification('panel.profile.msg.network', 'error');
            else if (code === 'auth/weak-password') showNotification('panel.profile.msg.weakPassword', 'error');
            else if (code === 'auth/requires-recent-login') showNotification('panel.profile.msg.recentLogin', 'error');
            else showNotification('panel.profile.msg.wrongCurrent', 'error');
        } finally {
            setLoading(prev => ({...prev, password: false}));
        }
    };

    const riwayatJabatan = useMemo(() => {
        const { aktif, arsip } = pisahPenugasan(profilData?.assignments, sysConfig?.activePeriod);
        return gabungRiwayat({ assignments: aktif, assignmentsArsip: arsip, riwayat_jabatan: profilData?.riwayat_jabatan });
    }, [profilData, sysConfig]);

    if (loading.initial) {
        return (
            <div className="loading-page" role="status">
                <Loader2 className="spin" size={40} color="#2563eb" />
                <p style={{marginTop: 16}}>{t('panel.profile.preparing')}</p>
            </div>
        );
    }

    if (loadFailed) {
        return (
            <div className="loading-page" role="alert">
                <AlertCircle size={40} color="#d97706" />
                <p style={{marginTop: 16, textAlign: 'center', padding: '0 16px'}}>{t('panel.profile.loadFailed')}</p>
                <button type="button" className="btn-primary" style={{marginTop: 8}} onClick={() => { setLoadFailed(false); setLoading(prev => ({...prev, initial: true})); setReloadTick(n => n + 1); }}>{t('common.retry')}</button>
            </div>
        );
    }

    // Lencana peran: kode peran yang dikenal diterjemahkan (id: MAHASISWA/PANITIA/ADMIN/MASTER, sama seperti sebelumnya);
    // nilai lain tampil apa adanya dalam huruf kapital.
    const ROLE_BADGE_KEYS = { mahasiswa: 'panel.profile.role.mahasiswa', panitia: 'panel.profile.role.panitia', admin: 'panel.profile.role.admin', master: 'panel.profile.role.master' };
    const roleBadgeKey = ROLE_BADGE_KEYS[String(profilData.role_global || '').toLowerCase()];
    const roleBadge = roleBadgeKey ? t(roleBadgeKey) : (profilData.role_global?.toUpperCase() || t('panel.profile.role.mahasiswa'));

    return (
        <div className="profile-page">
            {notification && <Toast message={t(notification.message, notification.vars)} type={notification.type} onClose={() => setNotification(null)} />}
            <ConfirmDialog
                open={!!modalState.isOpen}
                title={modalState.title ? t(modalState.title) : modalState.title}
                message={modalState.message ? t(modalState.message) : modalState.message}
                confirmLabel={modalState.confirmText ? t(modalState.confirmText) : t('panel.profile.confirm')}
                cancelLabel={t('common.cancel')}
                danger
                onConfirm={() => { modalState.onConfirm(); setModalState({ isOpen: false }); }}
                onCancel={() => setModalState({ isOpen: false })}
            />

            {/* --- MODAL CROPPER FOTO --- */}
            {cropModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content small">
                        <div className="modal-header">
                            <h3>{t('panel.profile.adjustPhoto')}</h3>
                            <button aria-label={t('common.close')} onClick={() => setCropModalOpen(false)} className="btn-close-modal"><X size={20}/></button>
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
                                aria-label={t('panel.profile.zoomPhoto')}
                                onChange={(e) => setZoom(Number(e.target.value))}
                                style={{ width: '50%' }}
                            />
                            <button className="btn-pri" onClick={prosesPotongFoto}>
                                <Save size={16}/> {t('panel.profile.apply')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="profile-container">
                <div className="page-header">
                    <div>
                        <h1 className="title">{t('panel.profile.title')}</h1>
                        <p className="subtitle">{t('panel.profile.subtitle')}</p>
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
                                        alt={t('panel.profile.photoAlt')}
                                        className={loading.photo ? 'img-blur' : ''}
                                    />
                                    {loading.photo && <div className="avatar-loading"><Loader2 className="spin" size={24} color="#fff"/></div>}
                                    <label htmlFor="foto-upload" className="btn-edit-avatar" title={t('panel.profile.uploadNewPhoto')}>
                                        <Camera size={16} />
                                    </label>
                                    <input type="file" id="foto-upload" accept="image/jpeg, image/png, image/webp" onChange={handleFotoChange} style={{display: 'none'}} />
                                </div>
                                
                                <h2>{profilData.namaTampilan || t('panel.profile.yourName')}</h2>
                                <p className="text-nim">{profilData.nim || t('panel.profile.nimMissing')}</p>

                                <div className="status-badges">
                                    <span className="badge-role"><ShieldCheck size={14}/> {roleBadge}</span>
                                    {/* Indikator Verifikasi dari Admin.jsx */}
                                    {/* hanya akun mahasiswa yang menunggu persetujuan; admin/Master/panitia tidak */}
                                    {profilData.role_global === 'mahasiswa' && !profilData.isVerifiedStudent && (
                                        <div className="alert-unverified">
                                            <AlertCircle size={14}/> {t('panel.profile.awaitingApproval')}
                                        </div>
                                    )}
                                </div>

                                {profilData.foto && (
                                    <button type="button" onClick={confirmHapusFoto} className="btn-remove-photo">
                                        <Trash2 size={14} /> {t('panel.profile.removePhoto')}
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
                                    <h3>{t('panel.profile.basicInfo')}</h3>
                                    <p>{t('panel.profile.basicInfoDesc')}</p>
                                </div>
                                <div className="card-body">
                                    <div className="form-group disabled">
                                        <label>{t('panel.profile.emailLabel')}</label>
                                        <div className="input-box">
                                            <Mail className="icon" size={18} />
                                            <input maxLength={254} type="email" value={profilData.email || ''} disabled title={t('panel.profile.emailLocked')} />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>{t('panel.profile.fullName')} <span className="req">*</span></label>
                                        <div className="input-box">
                                            <UserRound className="icon" size={18} />
                                            <input maxLength={120} name="namaTampilan" value={profilData.namaTampilan} onChange={handleProfilChange} required placeholder={t('panel.profile.fullNamePlaceholder')} />
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>{t('panel.profile.nimLabel')}</label>
                                            <div className="input-box">
                                                <Hash className="icon" size={18} />
                                                <input maxLength={300} name="nim" value={profilData.nim} onChange={handleProfilChange} placeholder={t('panel.profile.nimPlaceholder')} />
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('panel.profile.prodiLabel')}</label>
                                            <div className="input-box">
                                                <GraduationCap className="icon" size={18} />
                                                <input maxLength={300} name="prodi" value={profilData.prodi} onChange={handleProfilChange} placeholder={t('panel.profile.prodiPlaceholder')} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* CARD: SOSIAL MEDIA */}
                            <div className="content-card mt-24">
                                <div className="card-heading">
                                    <h3>{t('panel.profile.socialTitle')}</h3>
                                    <p>{t('panel.profile.socialDesc')}</p>
                                </div>
                                <div className="card-body form-row">
                                    <div className="form-group" style={{marginBottom: 0}}>
                                        <label>Instagram Username</label>
                                        <div className="input-box">
                                            <Instagram className="icon" size={18} />
                                            <input maxLength={300} name="instagram" value={profilData.instagram} onChange={handleProfilChange} placeholder={t('panel.profile.instagramPlaceholder')} />
                                        </div>
                                    </div>
                                    <div className="form-group" style={{marginBottom: 0}}>
                                        <label>LinkedIn Username</label>
                                        <div className="input-box">
                                            <Linkedin className="icon" size={18} />
                                            <input maxLength={500} name="linkedin" value={profilData.linkedin} onChange={handleProfilChange} placeholder={t('panel.profile.linkedinPlaceholder')} />
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer">
                                    <button type="submit" className="btn-primary" disabled={loading.profile}>
                                        {loading.profile ? <><Loader2 className="spin" size={18}/> {t('panel.profile.saving')}</> : <><Save size={18}/> {t('panel.profile.saveProfile')}</>}
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* CARD: RIWAYAT JABATAN (aktif + yang sudah berakhir/dicabut) */}
                        <div className="content-card mt-24">
                            <div className="card-heading">
                                <h3 style={{display:'flex', alignItems:'center', gap:8}}><ShieldCheck size={20}/> {t('panel.profile.history.title')}</h3>
                                <p>{t('panel.profile.history.desc')}</p>
                            </div>
                            <div className="card-body">
                                {riwayatJabatan.length === 0 ? (
                                    <p style={{color:'#64748b', margin:0}}>{t('panel.profile.history.empty')}</p>
                                ) : (
                                    <ol style={{listStyle:'none', margin:0, padding:0, display:'grid', gap:10}}>
                                        {riwayatJabatan.map((j, i) => (
                                            <li key={`${j.entity_id}-${j.period}-${j.position}-${i}`} style={{display:'flex', justifyContent:'space-between', gap:12, flexWrap:'wrap', padding:'12px 14px', border:'1px solid #e2e8f0', borderRadius:12, background: j.status === 'aktif' ? '#f0fdf4' : '#f8fafc'}}>
                                                <div style={{minWidth:0}}>
                                                    <strong style={{display:'block', color:'#0f172a'}}>{j.position || '-'}</strong>
                                                    <span style={{color:'#475569', fontSize:'0.9rem'}}>{[j.division, j.entity_name].filter(Boolean).join(' • ')}</span>
                                                    <span style={{display:'block', color:'#64748b', fontSize:'0.82rem', marginTop:2}}>
                                                        {j.period ? t('panel.profile.history.period', { period: j.period }) : ''}
                                                        {j.assignedAt ? ` • ${t('panel.profile.history.since', { date: formatDate(j.assignedAt, { day: 'numeric', month: 'short', year: 'numeric' }) })}` : ''}
                                                        {j.endedAt ? ` • ${t('panel.profile.history.until', { date: formatDate(j.endedAt, { day: 'numeric', month: 'short', year: 'numeric' }) })}` : ''}
                                                    </span>
                                                </div>
                                                <span style={{alignSelf:'center', fontSize:'0.78rem', fontWeight:700, padding:'4px 10px', borderRadius:999, background: j.status === 'aktif' ? '#dcfce7' : (j.status === 'dicabut' ? '#fee2e2' : '#e2e8f0'), color: j.status === 'aktif' ? '#166534' : (j.status === 'dicabut' ? '#991b1b' : '#475569')}}>
                                                    {t(j.status === 'aktif' ? 'panel.profile.history.active' : (j.status === 'dicabut' ? 'panel.profile.history.revoked' : 'panel.profile.history.ended'))}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </div>

                        {/* CARD: KEAMANAN AKUN */}
                        <form onSubmit={handleSimpanPassword}>
                            <div className="content-card border-danger mt-24">
                                <div className="card-heading bg-danger-light">
                                    <h3 style={{color: '#991b1b', display:'flex', alignItems:'center', gap:8}}><KeyRound size={20}/> {t('panel.profile.securityTitle')}</h3>
                                    <p style={{color: '#b91c1c'}}>{t('panel.profile.securityDesc')}</p>
                                </div>
                                <div className="card-body">
                                    <div className="form-group">
                                        <label>{t('panel.profile.currentPassword')} <span className="req">*</span></label>
                                        <div className="input-box">
                                            <LockKeyhole className="icon" size={18} />
                                            <input type={showOldPassword ? "text" : "password"} name="oldPassword" value={passwordData.oldPassword} onChange={handlePasswordChange} required placeholder={t('panel.profile.currentPasswordPlaceholder')} />
                                            <button type="button" onClick={() => setShowOldPassword(!showOldPassword)} className="btn-eye" aria-label={showOldPassword ? t('panel.profile.hideCurrent') : t('panel.profile.showCurrent')}>{showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                        </div>
                                    </div>
                                    
                                    <div className="form-row">
                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>{t('panel.profile.newPassword')} <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showNewPassword ? "text" : "password"} name="newPassword" autoComplete="new-password" value={passwordData.newPassword} onChange={handlePasswordChange} required placeholder={t('panel.profile.newPasswordPlaceholder')} />
                                                <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="btn-eye" aria-label={showNewPassword ? t('panel.profile.hideNew') : t('panel.profile.showNew')}>{showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                            </div>
                                            {passwordData.newPassword.length > 0 && <PasswordStrengthBar score={passwordStrength} className="password-strength" textClassName="" texts={{ great: t('auth.strength.great'), strong: t('auth.strength.strong'), fair: t('auth.strength.fair'), weak: t('auth.strength.weak') }} />}
                                        </div>

                                        <div className="form-group" style={{marginBottom: 0}}>
                                            <label>{t('panel.profile.repeatPassword')} <span className="req">*</span></label>
                                            <div className="input-box">
                                                <LockKeyhole className="icon" size={18} />
                                                <input type={showConfirmNewPassword ? "text" : "password"} name="confirmNewPassword" value={passwordData.confirmNewPassword} onChange={handlePasswordChange} required placeholder={t('panel.profile.repeatPasswordPlaceholder')} />
                                                <button type="button" onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)} className="btn-eye" aria-label={showConfirmNewPassword ? t('panel.profile.hideConfirm') : t('panel.profile.showConfirm')}>{showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                                            </div>
                                            {passwordData.confirmNewPassword && passwordData.newPassword !== passwordData.confirmNewPassword && (
                                                <span style={{fontSize: '0.75rem', color: '#ef4444', fontWeight: 600, display: 'block', marginTop: '6px'}}>{t('panel.profile.passwordMismatch')}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="card-footer bg-danger-light" style={{borderTop: '1px solid #fecaca'}}>
                                    <button type="submit" className="btn-danger" disabled={loading.password}>
                                        {loading.password ? <><Loader2 className="spin" size={18}/> {t('panel.profile.processing')}</> : t('panel.profile.changePassword')}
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