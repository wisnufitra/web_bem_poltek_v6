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
import { doc, getDoc, updateDoc } from 'firebase/firestore';

// Icons
import {
    Mail, Lock, Eye, EyeOff, LogIn,
    AlertCircle, CheckCircle2, UserCheck, ArrowUp, RefreshCw
} from 'lucide-react';

import LogoBEM from '../assets/logo-bempoltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';
import { CSS_STYLES } from './Login.styles';
import { ensureOwnDirectoryEntry } from '../utils/userDirectory';
import {
  normalizeEmail, suggestEmail, describeAuthError, resendWithCredentials, cooldownRemaining, startCooldown, RESEND_COOLDOWN_SECONDS,
  resendQuota, recordSend, clearSends, formatWait, RESEND_LIMIT_PER_HOUR, UNVERIFIED_RETENTION_DAYS,
} from '../utils/emailVerification';
import { cancelRegistrationWithCredentials } from '../utils/accountLifecycle';
import { confirmAsync } from '../utils/notify';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  // `?verified=1`: tautan di email verifikasi mengarahkan kembali ke sini setelah berhasil
  const successMessage = location.state?.successMessage
    || (new URLSearchParams(location.search).get('verified') === '1' ? 'Email berhasil diverifikasi. Silakan masuk dengan email dan password Anda.' : undefined);
  const noticeMessage = location.state?.noticeMessage; // mis. keluar otomatis karena tidak aktif

  // --- STATE ---
  const [email, setEmail] = useState(location.state?.prefillEmail || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  // Email belum diverifikasi: tampilkan jalan keluar (kirim ulang) alih-alih jalan buntu
  const [unverified, setUnverified] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendInfo, setResendInfo] = useState('');
  const [resendError, setResendError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!unverified) return undefined;
    const tick = () => setCooldown(cooldownRemaining(email));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [unverified, email]);

  const handleCancelRegistration = async () => {
    if (resendBusy || !password) { if (!password) setResendError('Isi password Anda terlebih dahulu (untuk membuktikan akun ini milik Anda).'); return; }
    const yes = await confirmAsync('Hapus pendaftaran yang belum terverifikasi ini? Akun akan dihapus dan email Anda bebas dipakai mendaftar lagi dari awal.');
    if (!yes) return;
    setResendBusy(true); setResendInfo(''); setResendError('');
    const res = await cancelRegistrationWithCredentials(auth, db, email, password);
    setResendBusy(false);
    if (res.ok) {
      clearSends(email);
      navigate('/register', { state: { notice: 'Pendaftaran sebelumnya sudah dihapus dan email Anda bebas dipakai lagi. Silakan daftar ulang dengan data yang benar.' } });
    } else if (res.code === 'already-verified') {
      setUnverified(false); setError('');
      setResendInfo('Email Anda ternyata sudah terverifikasi, jadi tidak ada yang dihapus. Silakan tekan Masuk Portal.');
    } else {
      setResendError(res.code === 'permission-denied'
        ? 'Akun ini sudah diproses admin sehingga tidak bisa dihapus sendiri. Hubungi admin BEM.'
        : describeAuthError({ code: res.code }).message);
    }
  };

  const handleResendVerification = async () => {
    if (resendBusy || cooldown > 0 || !password) { if (!password) setResendError('Isi password Anda terlebih dahulu, lalu tekan kirim ulang.'); return; }
    const q = resendQuota(email);
    if (q.remaining === 0) { setResendError(`Batas kirim ulang tercapai (${RESEND_LIMIT_PER_HOUR} per jam). Coba lagi dalam ${formatWait(q.resetInSec)}, atau hubungi admin BEM.`); return; }
    setResendBusy(true); setResendInfo(''); setResendError('');
    const res = await resendWithCredentials(auth, email, password);
    setResendBusy(false);
    if (res.status === 'sent') {
      recordSend(email);
      startCooldown(email); setCooldown(RESEND_COOLDOWN_SECONDS);
      setResendInfo('Email verifikasi dikirim ulang. Periksa Kotak Masuk dan juga folder Spam/Promosi (bisa tiba dalam 1-5 menit).');
    } else if (res.status === 'already-verified') {
      setUnverified(false); setError('');
      setResendInfo('Email Anda ternyata sudah terverifikasi. Silakan tekan Masuk Portal.');
    } else {
      const d = describeAuthError({ code: res.code });
      setResendError(d.message);
      if (d.retryable) { startCooldown(email, 120); setCooldown(120); }
    }
  };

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
      if (!location.state?.prefillEmail) setEmail(savedEmail);
      setRemember(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setUnverified(false); setResendInfo(''); setResendError('');

    try {
      // Spasi/huruf besar yang tak sengaja (umum di ponsel) jangan membuat login gagal
      const cleanEmail = normalizeEmail(email);
      // Preferensi "ingat saya" harus ditetapkan SEBELUM sign-in supaya berlaku untuk semua peran
      // (dulu hanya dipanggil di cabang mahasiswa, setelah sesi terlanjur dibuat).
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      // 1. Auth Firebase (Cek Password & Email valid)
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const user = userCredential.user;

      // 2. Cek Verifikasi Email (Wajib di awal)
      if (!user.emailVerified) {
          setError('Email Anda belum diverifikasi. Buka tautan verifikasi di email Anda (cek juga folder Spam/Promosi), atau kirim ulang emailnya di bawah ini.');
          setUnverified(true);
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
        // Email di profil harus sama dengan email akun (berbeda bila pendaftar mengganti alamat saat verifikasi). Tidak memblokir login.
        if (user.email && normalizeEmail(userData.email) !== normalizeEmail(user.email)) {
          updateDoc(userDocRef, { email: user.email }).catch(() => {});
        }

        // "Ingat saya": simpan/hapus email untuk SEMUA peran (dulu hanya dilakukan di cabang mahasiswa, jadi admin/master/panitia
        // tidak pernah diingat emailnya). Password TIDAK pernah disimpan situs: itu tugas pengelola kata sandi browser.
        try {
          if (remember) localStorage.setItem('savedEmail', cleanEmail);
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
        setError('Profil akun ini tidak ditemukan (mungkin sudah dihapus admin atau pendaftarannya tidak selesai). Daftar ulang dengan email dan password yang sama di halaman Daftar Akun untuk melengkapinya.');
        await signOut(auth);
      }

    } catch (error) {
      console.error("Login Error:", error.code);
      if (error.code === 'auth/too-many-requests' || error.code === 'auth/network-request-failed' || error.code === 'auth/user-disabled') {
        setError(describeAuthError(error).message);
      } else {
        const maybe = suggestEmail(email);
        setError('Login gagal. Periksa email dan password.' + (maybe ? ` Periksa juga penulisan email: maksud Anda ${maybe}?` : ''));
      }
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
            <div className="alert-box error" role="alert" data-testid="login-error">
                <AlertCircle size={18} /><span>{error}</span>
            </div>
        )}

        {unverified && (
            <div className="resend-box" data-testid="login-unverified">
                <button type="button" className="resend-btn" onClick={handleResendVerification} disabled={resendBusy || cooldown > 0} data-testid="login-resend">
                    <RefreshCw size={15} className={resendBusy ? 'spin-icon' : ''} />
                    {resendBusy ? 'Mengirim…' : cooldown > 0 ? `Kirim ulang email verifikasi (tunggu ${cooldown} dtk)` : 'Kirim ulang email verifikasi'}
                </button>
                <p className="resend-help">Pakai email dan password yang sama dengan yang Anda ketik di atas. Email tidak kunjung sampai atau salah ketik saat mendaftar? Hapus pendaftaran ini lalu daftar ulang (email Anda langsung bebas dipakai lagi), atau hubungi admin BEM di bempolteknuklir@gmail.com. Pendaftaran yang tidak diverifikasi juga dibersihkan berkala (±{UNVERIFIED_RETENTION_DAYS} hari).</p>
                <button type="button" className="resend-cancel" onClick={handleCancelRegistration} disabled={resendBusy} data-testid="login-cancel-registration">Hapus pendaftaran ini &amp; daftar ulang</button>
                <div aria-live="polite">
                    {resendInfo && <div className="alert-box success" data-testid="login-resend-info"><CheckCircle2 size={18} /><span>{resendInfo}</span></div>}
                    {resendError && <div className="alert-box error" role="alert" data-testid="login-resend-error"><AlertCircle size={18} /><span>{resendError}</span></div>}
                </div>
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