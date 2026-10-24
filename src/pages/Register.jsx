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
import { createStyleElement } from '../utils/cspSafeStyle';
import PasswordStrengthBar from '../components/PasswordStrengthBar';
import { CSS_STYLES } from './Register.styles';
import { writeDirectoryEntry } from '../utils/userDirectory';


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
        const styleElement = createStyleElement();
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
                writeDirectoryEntry(user.uid, nama); // direktori nama (tidak memblokir pendaftaran)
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
                                <input maxLength={300} 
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
                                    <input maxLength={300} 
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
                                    <input maxLength={300} 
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
                                <input maxLength={254} 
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
                                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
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
                                    <button type="button" className="toggle-password" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}>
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

export default Register;