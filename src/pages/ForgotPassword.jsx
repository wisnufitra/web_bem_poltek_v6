// src/pages/ForgotPassword.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../firebase/firebaseConfig';
import { sendPasswordResetEmail } from 'firebase/auth';
import LogoBEM from '../assets/logo-bempoltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';
import { normalizeEmail, isPlausibleEmail, suggestEmail, describeAuthError, cooldownRemaining, startCooldown } from '../utils/emailVerification';
import { styles } from './ForgotPassword.styles';
import { useI18n } from '../i18n/I18nProvider';
import { msg, fromAuthError, waitSeconds, renderMsg } from '../utils/authMessages';
import LoginScene from '../components/auth/LoginScene';

const ForgotPassword = () => {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    // Spasi/huruf besar yang tak sengaja (umum di ponsel) dirapikan dulu. Jeda 60 dtk per alamat: paket Spark hanya menyediakan
    // 150 email reset per HARI untuk seluruh pengguna, jadi tombol yang ditekan berulang tidak boleh menghabiskannya.
    const clean = normalizeEmail(email);
    if (!isPlausibleEmail(clean)) { setError(msg('auth.err.invalidEmail')); return; }
    const wait = cooldownRemaining('reset:' + clean);
    if (wait > 0) {
      setError(msg('auth.forgot.wait', { wait: waitSeconds(wait) }));
      return;
    }
    setLoading(true);

    // PERBAIKAN (audit menyeluruh 2026-07-30): pre-check fetchSignInMethodsForEmail dulu dipakai
    // untuk menampilkan "email belum terdaftar" sebelum kirim reset. Tapi di project Firebase
    // dengan Email Enumeration Protection aktif (default project baru), fetchSignInMethodsForEmail
    // SELALU mengembalikan array kosong terlepas dari akun itu ada atau tidak -- akibatnya SEMUA
    // percobaan reset password (termasuk untuk user yang benar-benar terdaftar) akan selalu
    // dianggap "belum terdaftar" dan email reset TIDAK PERNAH benar-benar dikirim, tanpa error yang
    // terlihat. Pre-check ini dihapus: langsung panggil sendPasswordResetEmail dan selalu tampilkan
    // pesan sukses netral, tanpa membocorkan lewat UI apakah email itu terdaftar atau tidak (ini
    // juga jadi solusi standar untuk isu enumeration protection di atas).
    const neutral = () => {
      const maybe = suggestEmail(clean);
      startCooldown('reset:' + clean);
      setMessage(maybe ? msg('auth.forgot.sentMaybe', { email: maybe }) : msg('auth.forgot.sent'));
    };
    try {
      await sendPasswordResetEmail(auth, clean);
      neutral();
    } catch (err) {
      console.error("Reset error:", err.code);
      // Email yang tidak terdaftar harus terlihat SAMA dengan yang terdaftar (tidak membocorkan keberadaan akun), apa pun setelan
      // Email Enumeration Protection di Console. Galat jaringan/kuota dijelaskan apa adanya agar pengguna tahu harus menunggu.
      if (err.code === 'auth/user-not-found') neutral();
      else if (err.code === 'auth/invalid-email') setError(msg('auth.err.invalidEmail'));
      else if (describeAuthError(err).retryable) setError(fromAuthError(describeAuthError(err)));
      else setError(msg('auth.forgot.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page} className="has-scene">
      <LoginScene />
      <div style={styles.container}>
        <div style={styles.logoWrapper}>
          <img src={LogoBEM} alt={t('auth.logoAlt')} style={{ height: "70px" }} />
        </div>
        <h1 style={styles.heading}>{t('auth.forgot.title')}</h1>
        <p style={styles.subHeading}>
          {t('auth.forgot.subtitle')}
        </p>

        {message && <p style={styles.successText} role="status" data-testid="forgot-message">{renderMsg(t, message)}</p>}
        {error && <p style={styles.errorText} role="alert" data-testid="forgot-error">{renderMsg(t, error)}</p>}

        <form onSubmit={handleReset} style={styles.form}>
          <label style={styles.label} htmlFor="forgot-email">{t('auth.forgot.emailLabel')}</label>
          <div style={styles.inputContainer}>
            <svg style={styles.inputIcon} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            <input maxLength={254}
              id="forgot-email"
              name="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mahasiswa@polteknuklir.ac.id"
              required
            />
          </div>

          <button
            type="submit"
            style={loading ? styles.disabledButton : styles.button}
            disabled={loading}
            className="login-button"
          >
            {loading ? t('auth.forgot.sending') : t('auth.forgot.submit')}
          </button>
        </form>

        <p style={styles.footerText}>
          <Link to="/login" style={styles.link}>{t('auth.forgot.back')}</Link>
        </p>

        <p style={styles.copyrightText}>
          {t('auth.copyright', { year: new Date().getFullYear() })}
        </p>
      </div>
    </div>
  );
};

// Styles diselaraskan dengan halaman Login

const styleSheet = createStyleElement();
styleSheet.innerHTML = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  
  input:focus {
    outline: none;
    border-color: #2563eb;
    background-color: #ffffff;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
  .login-button {
      transition: background-color 0.2s ease-in-out, transform 0.1s ease-in-out;
  }
  .login-button:hover {
    background-color: #1d4ed8;
  }
  .login-button:active {
    transform: scale(0.98);
  }
  a[style*="color: '#1d4ed8'"]:hover {
    text-decoration: underline;
  }
`;
document.head.appendChild(styleSheet);

export default ForgotPassword;

