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
import { createStyleElement } from '../utils/cspSafeStyle';
import { CSS_STYLES } from './Login.styles';
import { ensureOwnDirectoryEntry } from '../utils/userDirectory';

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
    const styleElement = createStyleElement();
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
        ensureOwnDirectoryEntry(user.uid, userData.namaTampilan); // direktori nama: sembuhkan akun lama, tidak memblokir login

        // "Ingat saya": simpan/hapus email untuk SEMUA peran (dulu hanya dilakukan di cabang mahasiswa, jadi admin/master/panitia
        // tidak pernah diingat emailnya). Password TIDAK pernah disimpan situs: itu tugas pengelola kata sandi browser.
        try {
          if (remember) localStorage.setItem('savedEmail', email);
          else localStorage.removeItem('savedEmail');
        } catch (e) { /* penyimpanan diblokir: abaikan */ }
        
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
                 // (persistensi sesi sudah ditetapkan sebelum sign-in; email diingat di atas)
                 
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
                <label className="input-label" htmlFor="login-email">Email Pribadi</label>
                <div className={`input-wrapper ${loading ? 'disabled' : ''}`}>
                    <Mail size={18} className="input-icon" />
                    <input maxLength={254} 
                        id="login-email"
                        name="email"
                        type="email" 
                        placeholder="nama@gmail.com" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        required 
                        autoComplete="username"
                        readOnly={loading} // readOnly (bukan disabled) agar pengelola kata sandi browser tetap menangkap isian saat submit
                    />
                </div>
            </div>

            <div className="form-group">
                <div className="label-row">
                    <label className="input-label" htmlFor="login-password">Password</label>
                </div>
                <div className={`input-wrapper ${loading ? 'disabled' : ''}`}>
                    <Lock size={18} className="input-icon" />
                    <input 
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"} 
                        placeholder="Masukkan password" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        onKeyUp={checkCapsLock} // Cek Capslock saat ngetik
                        onClick={checkCapsLock} // Cek saat klik
                        required 
                        autoComplete="current-password"
                        readOnly={loading}
                    />
                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} disabled={loading} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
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

export default Login;