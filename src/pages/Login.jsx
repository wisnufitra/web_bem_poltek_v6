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
  resendQuota, recordSend, clearSends, RESEND_LIMIT_PER_HOUR, UNVERIFIED_RETENTION_DAYS,
} from '../utils/emailVerification';
import { cancelRegistrationWithCredentials } from '../utils/accountLifecycle';
import { confirmAsync } from '../utils/notify';
import { useI18n } from '../i18n/I18nProvider';
import { msg, fromAuthError, waitSeconds, renderMsg } from '../utils/authMessages';
import LoginScene from '../components/auth/LoginScene';

// Pemberitahuan dari App.jsx dikirim sebagai teks Indonesia lewat state navigasi; dua teks tetap itu dicocokkan ke kunci kamus
// supaya tampil dalam bahasa yang dipilih. Teks lain tampil apa adanya.
const NOTICE_KEYS = {
  'Anda keluar otomatis karena tidak ada aktivitas selama 15 menit. Silakan login kembali.': 'auth.notice.idle',
  'Anda telah keluar dari tab lain, jadi sesi di tab ini juga diakhiri.': 'auth.notice.otherTab',
};
const noticeRef = (m) => (typeof m === 'string' && NOTICE_KEYS[m] ? msg(NOTICE_KEYS[m]) : m);

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();
  // `?verified=1`: tautan di email verifikasi mengarahkan kembali ke sini setelah berhasil
  const successMessage = location.state?.successMessage
    || (new URLSearchParams(location.search).get('verified') === '1' ? msg('auth.msg.verified') : undefined);
  const noticeMessage = noticeRef(location.state?.noticeMessage); // mis. keluar otomatis karena tidak aktif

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
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [unverified, email]);

  const handleCancelRegistration = async () => {
    if (resendBusy || !password) { if (!password) setResendError(msg('auth.login.needPasswordCancel')); return; }
    // `danger: true` dinyatakan eksplisit (dulu dideteksi dari kata "Hapus" pada teks Indonesia) karena teks bisa berbahasa Inggris.
    const yes = await confirmAsync(t('auth.login.confirmCancel'), {
      danger: true, title: t('auth.confirm.title'), confirmLabel: t('auth.confirm.yes'), cancelLabel: t('auth.confirm.no'),
    });
    if (!yes) return;
    setResendBusy(true); setResendInfo(''); setResendError('');
    const res = await cancelRegistrationWithCredentials(auth, db, email, password);
    setResendBusy(false);
    if (res.ok) {
      clearSends(email);
      navigate('/register', { state: { notice: msg('auth.msg.regDeleted') } });
    } else if (res.code === 'already-verified') {
      setUnverified(false); setError('');
      setResendInfo(msg('auth.login.alreadyVerifiedNoDelete'));
    } else {
      setResendError(res.code === 'permission-denied'
        ? msg('auth.login.cancelForbidden')
        : fromAuthError(describeAuthError({ code: res.code })));
    }
  };

  const handleResendVerification = async () => {
    if (resendBusy || cooldown > 0 || !password) { if (!password) setResendError(msg('auth.login.needPasswordResend')); return; }
    const q = resendQuota(email);
    if (q.remaining === 0) { setResendError(msg('auth.login.resendLimit', { limit: RESEND_LIMIT_PER_HOUR, wait: waitSeconds(q.resetInSec) })); return; }
    setResendBusy(true); setResendInfo(''); setResendError('');
    const res = await resendWithCredentials(auth, email, password);
    setResendBusy(false);
    if (res.status === 'sent') {
      recordSend(email);
      startCooldown(email); setCooldown(RESEND_COOLDOWN_SECONDS);
      setResendInfo(msg('auth.login.resent'));
    } else if (res.status === 'already-verified') {
      setUnverified(false); setError('');
      setResendInfo(msg('auth.login.alreadyVerified'));
    } else {
      const d = describeAuthError({ code: res.code });
      setResendError(fromAuthError(d));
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
          setError(msg('auth.login.unverified'));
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
                setError(msg('auth.login.adminNoPost'));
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
                 setError(msg('auth.login.panitiaNone'));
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
                 setError(msg('auth.login.studentVerify'));
                 await signOut(auth);
            }
        }
        // 5. LAINNYA
        else {
            setError(msg('auth.login.invalidStatus'));
            await signOut(auth);
        }

      } else {
        setError(msg('auth.login.profileMissing'));
        await signOut(auth);
      }

    } catch (error) {
      console.error("Login Error:", error.code);
      if (error.code === 'auth/too-many-requests' || error.code === 'auth/network-request-failed' || error.code === 'auth/user-disabled') {
        setError(fromAuthError(describeAuthError(error)));
      } else {
        const maybe = suggestEmail(email);
        setError(maybe ? msg('auth.login.failedMaybe', { email: maybe }) : msg('auth.login.failed'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page has-scene">
      <LoginScene />
      <div className="login-card">
        
        <div className="card-header">
            <img src={LogoBEM} alt={t('auth.logoAlt')} className="logo" />
            <h1>{t('auth.login.title')}</h1>
            <p>{t('auth.login.subtitle')}</p>
        </div>

        {noticeMessage && (
            <div className="alert-box" role="status" data-testid="login-notice" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }}>
                <AlertCircle size={18} /><span>{renderMsg(t, noticeMessage)}</span>
            </div>
        )}

        {successMessage && (
            <div className="alert-box success">
                <CheckCircle2 size={18} /><span>{renderMsg(t, successMessage)}</span>
            </div>
        )}

        {error && (
            <div className="alert-box error" role="alert" data-testid="login-error">
                <AlertCircle size={18} /><span>{renderMsg(t, error)}</span>
            </div>
        )}

        {unverified && (
            <div className="resend-box" data-testid="login-unverified">
                <button type="button" className="resend-btn" onClick={handleResendVerification} disabled={resendBusy || cooldown > 0} data-testid="login-resend">
                    <RefreshCw size={15} className={resendBusy ? 'spin-icon' : ''} />
                    {resendBusy ? t('auth.sending') : cooldown > 0 ? t('auth.login.resendWait', { n: cooldown }) : t('auth.login.resend')}
                </button>
                <p className="resend-help">{t('auth.login.resendHelp', { days: UNVERIFIED_RETENTION_DAYS })}</p>
                <button type="button" className="resend-cancel" onClick={handleCancelRegistration} disabled={resendBusy} data-testid="login-cancel-registration">{t('auth.login.cancelReg')}</button>
                <div aria-live="polite">
                    {resendInfo && <div className="alert-box success" data-testid="login-resend-info"><CheckCircle2 size={18} /><span>{renderMsg(t, resendInfo)}</span></div>}
                    {resendError && <div className="alert-box error" role="alert" data-testid="login-resend-error"><AlertCircle size={18} /><span>{renderMsg(t, resendError)}</span></div>}
                </div>
            </div>
        )}

        <form onSubmit={handleLogin} className="login-form">

            <div className="form-group">
                <label className="input-label" htmlFor="login-email">{t('auth.login.emailLabel')}</label>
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
                    <label className="input-label" htmlFor="login-password">{t('auth.passwordLabel')}</label>
                </div>
                <div className={`input-wrapper ${loading ? 'disabled' : ''}`}>
                    <Lock size={18} className="input-icon" />
                    <input 
                        id="login-password"
                        name="password"
                        className="has-toggle"
                        type={showPassword ? "text" : "password"} 
                        placeholder={t('auth.login.passwordPlaceholder')}
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        onKeyUp={checkCapsLock} // Cek Capslock saat ngetik
                        onClick={checkCapsLock} // Cek saat klik
                        required 
                        autoComplete="current-password"
                        readOnly={loading}
                    />
                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} disabled={loading} aria-pressed={showPassword} aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}>
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </div>
                
                {/* [BARU] Peringatan CapsLock */}
                {capsLockActive && (
                    <div className="caps-warning">
                        <ArrowUp size={12}/> {t('auth.login.capsOn')}
                    </div>
                )}
            </div>

            <div className="options-row">
                <label className="checkbox-container">
                    <input 
                        type="checkbox" 
                        checked={remember} 
                        aria-describedby="remember-hint"
                        onChange={() => setRemember(!remember)} 
                        disabled={loading}
                    />
                    <span className="checkmark">
                        {remember && <UserCheck size={12} color="white" />}
                    </span>
                    <span className="checkbox-label">{t('auth.login.remember')}</span>
                </label>

                <Link to="/forgot-password" className="forgot-link">
                    {t('auth.login.forgot')}
                </Link>
            </div>

            <p className="remember-hint" id="remember-hint">{t('auth.login.rememberHint')}</p>

            <button 
                type="submit" 
                className={`submit-btn ${loading ? 'loading' : ''}`}
                disabled={loading}
            >
                {loading ? (
                    <div className="btn-content">
                        <span className="spinner"></span> {t('auth.login.processing')}
                    </div>
                ) : (
                    <div className="btn-content">
                        {t('auth.login.submit')} <LogIn size={18} />
                    </div>
                )}
            </button>

        </form>

        <div className="card-footer">
            <p>{t('auth.login.noAccount')}</p>
            <div className="auth-links">
                <Link to="/register">{t('auth.login.register')}</Link>
            </div>
            <div className="copyright">{t('auth.copyright', { year: new Date().getFullYear() })}</div>
        </div>

      </div>
    </div>
  );
};

// --- CSS STYLES ---

export default Login;