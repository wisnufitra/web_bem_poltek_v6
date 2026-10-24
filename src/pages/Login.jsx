// src/pages/Login.js

import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut
} from 'firebase/auth';
import { auth, db } from '../firebase/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';

// Icons
import { 
    Mail, Lock, Eye, EyeOff, LogIn, 
    AlertCircle, CheckCircle2, UserCheck, ArrowUp 
} from 'lucide-react';

import LogoBEM from '../assets/logo-bempoltek.png';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.successMessage;
  const noticeMessage = location.state?.noticeMessage; // mis. keluar otomatis karena tidak aktif

  // --- STATE ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  
  // [BARU] State CapsLock
  const [capsLockActive, setCapsLockActive] = useState(false);

  // 1. Inject CSS
  useEffect(() => {
    const styleElement = document.createElement("style");
    styleElement.innerHTML = CSS_STYLES;
    document.head.appendChild(styleElement);
    return () => { document.head.removeChild(styleElement); };
  }, []);

  // 2. Load Saved Email
  useEffect(() => {
    const savedEmail = localStorage.getItem('savedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRemember(true);
    }
  }, []);

  // [BARU] Deteksi Caps Lock
  const checkCapsLock = (event) => {
    if (event.getModifierState('CapsLock')) {
        setCapsLockActive(true);
    } else {
        setCapsLockActive(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Preferensi "ingat saya" harus ditetapkan SEBELUM sign-in supaya berlaku untuk semua peran
      // (dulu hanya dipanggil di cabang mahasiswa, setelah sesi terlanjur dibuat).
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      // 1. Auth Firebase (Cek Password & Email valid)
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Cek Verifikasi Email (Wajib di awal)
      if (!user.emailVerified) {
          setError('Email belum diverifikasi. Silakan cek inbox/spam email Anda.');
          await signOut(auth);
          setLoading(false);
          return;
      }

      // 3. Ambil Data User dari Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        
        // --- LOGIC PENYELARASAN DENGAN USER MANAGEMENT ---
        const role = userData.role_global || 'mahasiswa'; 

        // 1. MASTER
        if (role === 'master') {
            navigate('/admin');
        } 
        // 2. ADMIN (Pengurus)
        else if (role === 'admin') {
            if (userData.assignments && userData.assignments.length > 0) {
                navigate('/admin'); 
            } else {
                setError('Akun memiliki role Admin tetapi tidak memiliki jabatan aktif. Hubungi Master.');
                await signOut(auth);
            }
        } 
        // 3. PANITIA
        else if (role === 'panitia') {
             // BUG FIX (2026-10-21): dulu mensyaratkan field users.eventId (tidak pernah diisi oleh penugasan KPU
             // di AdminMasterVoting -- penugasan ditulis ke `assignments`) lalu mengarahkan ke '/panitia/:eventId'
             // (rute yang TIDAK ADA di App.js). Akibatnya setiap mahasiswa yang ditunjuk Master sebagai KPU gagal
             // login dengan "belum ditugaskan ke event". Sekarang: cari jabatan panitia_voting di assignments dan
             // langsung buka Panel KPU event tersebut.
             const kpu = (userData.assignments || []).find(a => a.entity_id === 'panitia_voting' && a.eventId);
             if (kpu) {
                 navigate(`/admin/evoting/${kpu.eventId}/ringkasan`);
             } else {
                 setError('Akun ini belum ditugaskan sebagai panitia pemilihan. Hubungi Master.');
                 await signOut(auth);
             }
        }
        // 4. MAHASISWA (User Biasa) - [PERBAIKAN UTAMA]
        else if (role === 'mahasiswa') {
            // OPSI: Izinkan masuk asalkan email sudah diverifikasi (dari Auth Firebase)
            // Tidak perlu menunggu 'isVerifiedStudent' dari Admin jika ingin langsung akses dashboard.
            
            if (user.emailVerified) {
                 // Simpan session
                 if (remember) localStorage.setItem('savedEmail', email);
                 else localStorage.removeItem('savedEmail');
                 await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
                 
                 // ARAHKAN KE DASHBOARD MAHASISWA
                 // Pastikan route '/dashboard-mahasiswa' atau '/' sudah dibuat di App.js
                 navigate('/admin'); 
            } else {
                 setError('Mohon verifikasi email institusi Anda terlebih dahulu melalui inbox.');
                 await signOut(auth);
            }
        }
        // 5. LAINNYA
        else {
            setError('Status akun tidak valid.');
            await signOut(auth);
        }

      } else {
        setError('Data pengguna tidak ditemukan di database.');
        await signOut(auth);
      }

    } catch (error) {
      console.error("Login Error:", error.code);
      setError('Login gagal. Periksa email dan password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        
        <div className="card-header">
            <img src={LogoBEM} alt="Logo BEM" className="logo" />
            <h1>Selamat Datang</h1>
            <p>Portal Sistem Manajemen Terintegrasi</p>
        </div>

        {noticeMessage && (
            <div className="alert-box" role="status" data-testid="login-notice" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }}>
                <AlertCircle size={18} /><span>{noticeMessage}</span>
            </div>
        )}

        {successMessage && (
            <div className="alert-box success">
                <CheckCircle2 size={18} /><span>{successMessage}</span>
            </div>
        )}

        {error && (
            <div className="alert-box error">
                <AlertCircle size={18} /><span>{error}</span>
            </div>
        )}

        <form onSubmit={handleLogin} className="login-form">
            
            <div className="form-group">
                <label className="input-label">Email Pribadi</label>
                <div className={`input-wrapper ${loading ? 'disabled' : ''}`}>
                    <Mail size={18} className="input-icon" />
                    <input 
                        type="email" 
                        placeholder="nama@gmail.com" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                        autoComplete="username"
                        disabled={loading} // Disable saat loading
                    />
                </div>
            </div>

            <div className="form-group">
                <div className="label-row">
                    <label className="input-label">Password</label>
                </div>
                <div className={`input-wrapper ${loading ? 'disabled' : ''}`}>
                    <Lock size={18} className="input-icon" />
                    <input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="Masukkan password" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        onKeyUp={checkCapsLock} // Cek Capslock saat ngetik
                        onClick={checkCapsLock} // Cek saat klik
                        required 
                        autoComplete="current-password"
                        disabled={loading}
                    />
                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} disabled={loading}>
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </div>
                
                {/* [BARU] Peringatan CapsLock */}
                {capsLockActive && (
                    <div className="caps-warning">
                        <ArrowUp size={12}/> Caps Lock Menyala
                    </div>
                )}
            </div>

            <div className="options-row">
                <label className="checkbox-container">
                    <input 
                        type="checkbox" 
                        checked={remember} 
                        onChange={() => setRemember(!remember)} 
                        disabled={loading}
                    />
                    <span className="checkmark">
                        {remember && <UserCheck size={12} color="white" />}
                    </span>
                    <span className="checkbox-label">Ingat saya</span>
                </label>
                
                <Link to="/forgot-password" className="forgot-link">
                    Lupa password?
                </Link>
            </div>

            <button 
                type="submit" 
                className={`submit-btn ${loading ? 'loading' : ''}`}
                disabled={loading}
            >
                {loading ? (
                    <div className="btn-content">
                        <span className="spinner"></span> Memproses...
                    </div>
                ) : (
                    <div className="btn-content">
                        Masuk Portal <LogIn size={18} />
                    </div>
                )}
            </button>

        </form>

        <div className="card-footer">
            <p>Belum memiliki akun?</p>
            <div className="footer-links">
                <Link to="/register">Daftar Akun</Link>
            </div>
            <div className="copyright">© {new Date().getFullYear()} BEM Politeknik Teknologi Nuklir Indonesia</div>
        </div>

      </div>
    </div>
  );
};

// --- CSS STYLES ---
const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    .login-page {
        min-height: 100vh;
        background-color: #f8fafc;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
        background-size: 24px 24px;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
        font-family: 'Inter', sans-serif;
        color: #1e293b;
    }

    .login-card {
        background: #ffffff;
        width: 100%;
        max-width: 440px;
        border-radius: 16px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 15px -3px rgba(0, 0, 0, 0.05);
        border: 1px solid #e2e8f0;
        padding: 40px;
        box-sizing: border-box;
        margin-top: 20px;
    }

    .card-header { text-align: center; margin-bottom: 32px; }
    .card-header .logo { height: 70px; margin-bottom: 12px; }
    .card-header h1 { font-size: 1.5rem; font-weight: 700; margin: 0 0 8px 0; color: #0f172a; }
    .card-header p { font-size: 0.95rem; color: #64748b; margin: 0; }

    .alert-box { display: flex; align-items: start; gap: 10px; padding: 12px 16px; border-radius: 8px; margin-bottom: 24px; font-size: 0.9rem; line-height: 1.4; animation: slideDown 0.3s ease; }
    .alert-box.error { background-color: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
    .alert-box.success { background-color: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }

    .form-group { margin-bottom: 20px; position: relative; }
    .input-label { display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 8px; }
    
    .input-wrapper { position: relative; display: flex; align-items: center; }
    .input-wrapper.disabled { opacity: 0.7; pointer-events: none; }

    .input-icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    
    input {
        width: 100%; padding: 12px 16px 12px 44px; border-radius: 8px;
        border: 1px solid #cbd5e0; font-size: 0.95rem; font-family: inherit;
        color: #1e293b; background-color: #f8fafc; transition: all 0.2s ease;
        box-sizing: border-box;
    }
    input:focus { outline: none; border-color: #2563eb; background-color: #ffffff; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1); }
    input::placeholder { color: #94a3b8; }

    .toggle-password { position: absolute; right: 12px; background: none; border: none; color: #64748b; cursor: pointer; padding: 4px; display: flex; align-items: center; }
    .toggle-password:hover { color: #1e293b; }

    .caps-warning {
        position: absolute; right: 0; top: 0;
        font-size: 0.75rem; color: #d97706; background: #fffbeb;
        padding: 2px 8px; border-radius: 4px; border: 1px solid #fcd34d;
        display: flex; align-items: center; gap: 4px; font-weight: 600;
        animation: fadeIn 0.2s ease;
    }

    .options-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; font-size: 0.9rem; }
    .checkbox-container { display: flex; align-items: center; cursor: pointer; user-select: none; gap: 8px; }
    .checkbox-container input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
    .checkmark { height: 16px; width: 16px; background-color: #fff; border: 1px solid #cbd5e0; border-radius: 4px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .checkbox-container input:checked ~ .checkmark { background-color: #2563eb; border-color: #2563eb; }
    .checkbox-label { color: #475569; }
    .forgot-link { color: #2563eb; text-decoration: none; font-weight: 600; font-size: 0.85rem; }
    .forgot-link:hover { text-decoration: underline; }

    .submit-btn {
        width: 100%; padding: 14px; background-color: #2563eb; color: white; border: none; border-radius: 8px;
        font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.2s;
        box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);
    }
    .submit-btn:hover:not(.disabled) { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 6px 8px -1px rgba(37, 99, 235, 0.3); }
    .submit-btn:active:not(.disabled) { transform: translateY(0); }
    .submit-btn.disabled, .submit-btn.loading { background-color: #94a3b8; cursor: not-allowed; box-shadow: none; }
    .btn-content { display: flex; align-items: center; justify-content: center; gap: 8px; }

    /* Spinner Animasi */
    .spinner {
        width: 16px; height: 16px; border: 2px solid #ffffff; border-top: 2px solid transparent;
        border-radius: 50%; animation: spin 0.8s linear infinite;
    }

    .card-footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0; }
    .card-footer p { color: #64748b; font-size: 0.9rem; margin-bottom: 8px; }
    .footer-links { display: flex; justify-content: center; gap: 8px; align-items: center; }
    .footer-links a { color: #2563eb; font-weight: 600; text-decoration: none; font-size: 0.9rem; }
    .divider { color: #cbd5e0; }
    .copyright { margin-top: 20px; font-size: 0.75rem; color: #94a3b8; }

    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    @media (max-width: 640px) {
        .login-card { padding: 24px; }
        .card-header h1 { font-size: 1.25rem; }
        .logo { height: 50px; }
    }
`;

export default Login;