import React, { useState, useEffect } from 'react';
import { validatePassword } from '../utils/passwordPolicy';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db } from '../firebase/firebaseConfig';
import { createUserWithEmailAndPassword, sendEmailVerification, signOut } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

// Import Icons dari Lucide React
import { 
    Eye, EyeOff, User, Hash, Mail, Lock, 
    FileText, AlertCircle, CheckCircle2, ChevronRight, GraduationCap
} from 'lucide-react'; 

import LogoBEM from '../assets/logo-bempoltek.png';

// --- Komponen Password Strength (Diselaraskan dengan AdminProfil) ---
const PasswordStrengthBar = ({ score }) => {
    const getBarColor = () => {
        if (score >= 80) return '#10b981'; // Hijau Aman
        if (score >= 60) return '#3b82f6'; // Biru Kuat
        if (score >= 40) return '#f59e0b'; // Kuning Cukup
        return '#ef4444'; // Merah Lemah
    };
    
    const getStrengthText = () => {
        if (score >= 80) return 'Sangat Kuat (Aman)';
        if (score >= 60) return 'Kuat';
        if (score >= 40) return 'Cukup (Tambah simbol/angka)';
        return 'Lemah (Minimal 8 karakter, huruf + angka)';
    };

    return (
        <div className="password-strength-container">
            <div className="strength-track">
                <div 
                    className="strength-fill" 
                    style={{ 
                        width: `${score}%`, 
                        backgroundColor: getBarColor() 
                    }} 
                />
            </div>
            <span style={{ color: getBarColor() }} className="strength-text">
                {getStrengthText()}
            </span>
        </div>
    );
};

const Register = () => {
    const navigate = useNavigate();
    
    // State
    const [nama, setNama] = useState('');
    const [nim, setNim] = useState('');
    const [prodi, setProdi] = useState(''); // NEW: State untuk Program Studi
    const [email, setEmail] = useState('');
    const [catatan, setCatatan] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [termsAccepted, setTermsAccepted] = useState(false);

    // Efek Samping: Hitung Kekuatan Password
    useEffect(() => {
        let score = 0;
        if (password.length > 5) score += 20;
        if (password.length > 8) score += 20;
        if (/\d/.test(password)) score += 20;
        if (/[A-Z]/.test(password)) score += 20;
        if (/[^A-Za-z0-9]/.test(password)) score += 20;
        setPasswordStrength(score > 100 ? 100 : score);
    }, [password]);

    // Efek Samping: Inject CSS
    useEffect(() => {
        const styleElement = document.createElement("style");
        styleElement.innerHTML = CSS_STYLES;
        document.head.appendChild(styleElement);
        return () => {
            document.head.removeChild(styleElement);
        };
    }, []);

    const handleRegister = async (e) => {
        e.preventDefault();
        
        const pwError = validatePassword(password);
        if (pwError) return setError(pwError);
        if (password !== confirmPassword) return setError('Password konfirmasi tidak cocok.');
        if (!termsAccepted) return setError('Anda harus menyetujui syarat & ketentuan.');
        if (nim.length < 5) return setError('Format NIM tidak valid.');
        if (!prodi.trim()) return setError('Program Studi wajib diisi.');

        setLoading(true);
        setError('');

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // PERBAIKAN (audit menyeluruh 2026-07-30): setDoc di bawah ini bisa gagal secara
            // independen dari createUserWithEmailAndPassword di atas (mis. error jaringan/Firestore
            // sesaat) -- kalau itu terjadi, akun Auth di atas SUDAH terlanjur dibuat tapi tanpa
            // profil Firestore, membuat user terjebak permanen (re-register dengan email yang sama
            // selalu gagal "auth/email-already-in-use", Login.js selalu bilang "data pengguna tidak
            // ditemukan", tanpa jalan keluar self-service). Maka setDoc dibungkus try/catch khusus:
            // kalau gagal, hapus dulu akun Auth yang baru dibuat (bebaskan lagi email itu) sebelum
            // melempar error ke catch block utama, supaya user tinggal coba daftar ulang.
            try {
                // Struktur Data Firestore Tersinkronisasi dengan Profil & Dashboard
                await setDoc(doc(db, 'users', user.uid), {
                    uid: user.uid,
                    namaTampilan: nama,
                    email: user.email,
                    nim: nim,
                    prodi: prodi, // TERSINKRONISASI
                    programStudi: prodi, // Backup compatibility
                    instagram: '', // Siapkan field kosong agar rapi di DB
                    linkedin: '', // Siapkan field kosong agar rapi di DB
                    role_global: 'mahasiswa',
                    registration_note: catatan,
                    assignments: [],
                    foto: '',
                    isVerifiedStudent: false, // Menunggu persetujuan admin jika butuh
                    createdAt: serverTimestamp()
                });
            } catch (profileError) {
                console.error("Gagal membuat profil Firestore, menghapus akun Auth yang orphan:", profileError);
                try {
                    await user.delete();
                } catch (deleteError) {
                    console.error("Gagal menghapus akun Auth orphan:", deleteError);
                }
                throw profileError;
            }

            await sendEmailVerification(user);
            await signOut(auth);

            navigate('/login', {
                state: {
                    successMessage: 'Registrasi Berhasil! Silakan cek email untuk verifikasi akun Anda.'
                }
            });

        } catch (error) {
            console.error("Register Error:", error);
            if (error.code === 'auth/email-already-in-use') setError('Email ini sudah terdaftar di sistem.');
            else if (error.code === 'auth/weak-password') setError('Password terlalu lemah. Gunakan kombinasi huruf dan angka.');
            else setError('Gagal mendaftar. Silakan coba lagi nanti.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="register-card">
                
                {/* Header Section */}
                <div className="card-header">
                    <img src={LogoBEM} alt="Logo BEM" className="logo" />
                    <h1>Bergabung dengan KM Poltek Nuklir</h1>
                    <p>Satu akun untuk seluruh akses layanan kemahasiswaan.</p>
                </div>

                {/* Error Alert */}
                {error && (
                    <div className="alert-box error">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleRegister} className="register-form">
                    
                    {/* Section 1: Identitas */}
                    <div className="form-section">
                        <label className="section-label">Identitas Akademik</label>
                        
                        <div className="input-group mb-16">
                            <div className="input-wrapper">
                                <User size={18} className="input-icon" />
                                <input 
                                    type="text" 
                                    placeholder="Nama Lengkap (Sesuai KTM)" 
                                    value={nama} 
                                    onChange={(e) => setNama(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>

                        <div className="input-grid">
                            <div className="input-group">
                                <div className="input-wrapper">
                                    <Hash size={18} className="input-icon" />
                                    <input 
                                        type="text" 
                                        placeholder="NIM" 
                                        value={nim} 
                                        onChange={(e) => setNim(e.target.value)} 
                                        required 
                                    />
                                </div>
                            </div>
                            <div className="input-group">
                                <div className="input-wrapper">
                                    <GraduationCap size={18} className="input-icon" />
                                    <input 
                                        type="text" 
                                        placeholder="Program Studi" 
                                        value={prodi} 
                                        onChange={(e) => setProdi(e.target.value)} 
                                        required 
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Kredensial */}
                    <div className="form-section">
                        <label className="section-label">Informasi Akun</label>
                        <div className="input-group mb-16">
                            <div className="input-wrapper">
                                <Mail size={18} className="input-icon" />
                                <input 
                                    type="email" 
                                    placeholder="Email Mahasiswa (@gmail.com)" 
                                    value={email} 
                                    onChange={(e) => setEmail(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>
                        
                        <div className="input-grid">
                            <div className="input-group">
                                <div className="input-wrapper">
                                    <Lock size={18} className="input-icon" />
                                    <input 
                                        type={showPassword ? "text" : "password"} 
                                        placeholder="Sandi Baru" 
                                        value={password} 
                                        onChange={(e) => setPassword(e.target.value)} 
                                        required 
                                    />
                                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                            <div className="input-group">
                                <div className="input-wrapper">
                                    <Lock size={18} className="input-icon" />
                                    <input 
                                        type={showConfirmPassword ? "text" : "password"} 
                                        placeholder="Ulangi Sandi" 
                                        value={confirmPassword} 
                                        onChange={(e) => setConfirmPassword(e.target.value)} 
                                        required 
                                    />
                                    <button type="button" className="toggle-password" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                        {password.length > 0 && <PasswordStrengthBar score={passwordStrength} />}
                    </div>

                    {/* Section 3: Request Role (Optional) */}
                    <div className="form-section">
                        <div className="label-with-badge">
                            <label className="section-label">Catatan Kepengurusan</label>
                            <span className="badge-optional">Opsional</span>
                        </div>
                        <div className="textarea-wrapper">
                            <FileText size={18} className="textarea-icon" />
                            <textarea 
                                placeholder="Jika Anda pengurus BEM/HIMA/UKM, tuliskan jabatan Anda untuk diverifikasi Admin. Contoh: 'Saya Kadiv Kominfo BEM 2025'"
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                                rows="3"
                            ></textarea>
                        </div>
                    </div>

                    {/* Terms & Action */}
                    <div className="terms-wrapper">
                        <label className="checkbox-container">
                            <input 
                                type="checkbox" 
                                checked={termsAccepted} 
                                onChange={(e) => setTermsAccepted(e.target.checked)} 
                            />
                            <span className="checkmark">
                                {termsAccepted && <CheckCircle2 size={14} color="white" strokeWidth={3} />}
                            </span>
                            <span className="terms-text">
                                Saya menyetujui <Link to="/terms">Syarat & Ketentuan</Link> sistem.
                            </span>
                        </label>
                    </div>

                    <button 
                        type="submit" 
                        className={`submit-btn ${loading || !termsAccepted ? 'disabled' : ''}`}
                        disabled={loading || !termsAccepted}
                    >
                        {loading ? (
                            'Memproses Registrasi...'
                        ) : (
                            <div className="btn-content">
                                Buat Akun Sekarang <ChevronRight size={18} />
                            </div>
                        )}
                    </button>

                </form>

                <div className="card-footer">
                    <p>Sudah memiliki akun? <Link to="/login">Login di sini</Link></p>
                    <div className="copyright">© 2026 BEM Politeknik Teknologi Nuklir Indonesia</div>
                </div>
            </div>
        </div>
    );
};

// --- CSS STYLES (Modern & Professional) ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    /* Global Reset */
    .register-page {
        min-height: 100vh;
        background-color: #f8fafc;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
        background-size: 24px 24px;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 40px 20px;
        font-family: 'Inter', sans-serif;
        color: #0f172a;
    }

    /* Card */
    .register-card {
        background: #ffffff;
        width: 100%;
        max-width: 550px;
        border-radius: 20px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01);
        border: 1px solid #e2e8f0;
        padding: 40px;
        box-sizing: border-box;
        margin-top: 20px;
    }

    /* Header */
    .card-header { text-align: center; margin-bottom: 32px; }
    .card-header .logo { height: 70px; margin-bottom: 12px; }
    .card-header h1 { font-size: 1.6rem; font-weight: 800; margin: 0 0 8px 0; color: #0f172a; letter-spacing: -0.5px;}
    .card-header p { font-size: 0.95rem; color: #64748b; margin: 0; line-height: 1.5; }

    /* Forms */
    .form-section { margin-bottom: 24px; }
    .section-label { display: block; font-size: 0.8rem; font-weight: 700; color: #475569; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;}
    
    .input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .mb-16 { margin-bottom: 16px; }

    .input-group { position: relative; }
    .input-wrapper, .textarea-wrapper { position: relative; display: flex; align-items: center; }
    
    .input-icon, .textarea-icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    .textarea-icon { top: 14px; }
    
    input, textarea {
        width: 100%;
        padding: 12px 16px 12px 42px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        font-size: 0.95rem;
        font-family: inherit;
        color: #0f172a;
        background-color: #f8fafc;
        transition: all 0.2s ease;
        box-sizing: border-box;
    }
    textarea { resize: vertical; min-height: 80px; }

    input:focus, textarea:focus {
        outline: none; border-color: #2563eb; background-color: #ffffff;
        box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1);
    }
    input::placeholder, textarea::placeholder { color: #94a3b8; }

    .toggle-password {
        position: absolute; right: 8px; background: none; border: none;
        color: #94a3b8; cursor: pointer; padding: 6px; display: flex; align-items: center;
        border-radius: 6px; transition: 0.2s;
    }
    .toggle-password:hover { color: #0f172a; background: #f1f5f9; }

    /* Badge & Terms */
    .label-with-badge { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
    .label-with-badge .section-label { border-bottom: none; padding-bottom: 0; margin-bottom: 0; }
    .badge-optional { font-size: 0.7rem; background-color: #f1f5f9; color: #64748b; padding: 2px 8px; border-radius: 12px; font-weight: 700; border: 1px solid #e2e8f0; }
    
    .checkbox-container { display: flex; align-items: center; cursor: pointer; font-size: 0.9rem; color: #475569; user-select: none; gap: 12px; margin-bottom: 16px; }
    .checkbox-container input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
    .checkmark {
        height: 20px; width: 20px; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 6px;
        flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: all 0.2s;
    }
    .checkbox-container input:checked ~ .checkmark { background-color: #2563eb; border-color: #2563eb; }
    .terms-text a { color: #2563eb; text-decoration: none; font-weight: 600; }
    .terms-text a:hover { text-decoration: underline; }

    /* Password Strength */
    .password-strength-container { margin-top: 10px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .strength-track { flex-grow: 1; height: 5px; background-color: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .strength-fill { height: 100%; border-radius: 3px; transition: width 0.3s ease, background-color 0.3s ease; }
    .strength-text { font-size: 0.7rem; font-weight: 700; min-width: 80px; text-align: right; letter-spacing: 0.5px;}

    /* Alert */
    .alert-box { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 10px; margin-bottom: 24px; font-size: 0.9rem; font-weight: 500;}
    .alert-box.error { background-color: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }

    /* Button */
    .submit-btn {
        width: 100%; padding: 14px; background-color: #2563eb; color: white; border: none; border-radius: 10px;
        font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s;
        box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2); margin-top: 8px;
    }
    .submit-btn:hover:not(.disabled) { background-color: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 12px -1px rgba(37, 99, 235, 0.3); }
    .submit-btn:active:not(.disabled) { transform: translateY(0); }
    .submit-btn.disabled { background-color: #94a3b8; cursor: not-allowed; box-shadow: none; opacity: 0.7; }
    .btn-content { display: flex; align-items: center; justify-content: center; gap: 8px; }

    /* Footer */
    .card-footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #f1f5f9; }
    .card-footer p { color: #64748b; font-size: 0.95rem; margin: 0; }
    .card-footer a { color: #2563eb; font-weight: 700; text-decoration: none; margin-left: 4px;}
    .card-footer a:hover { text-decoration: underline; }
    .copyright { margin-top: 12px; font-size: 0.75rem; color: #94a3b8; }

    /* Mobile Responsive */
    @media (max-width: 640px) {
        .register-page { padding: 16px; }
        .register-card { padding: 24px; border-radius: 16px; }
        .input-grid { grid-template-columns: 1fr; gap: 16px; }
        .card-header h1 { font-size: 1.3rem; }
        .logo { height: 50px; }
        .strength-text { display: none; }
    }
`;

export default Register;