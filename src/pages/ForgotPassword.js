// src/pages/ForgotPassword.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../firebase/firebaseConfig';
import { sendPasswordResetEmail } from 'firebase/auth';
import LogoBEM from '../assets/logo-bempoltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';
import { styles } from './ForgotPassword.styles';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    // PERBAIKAN (audit menyeluruh 2026-07-30): pre-check fetchSignInMethodsForEmail dulu dipakai
    // untuk menampilkan "email belum terdaftar" sebelum kirim reset. Tapi di project Firebase
    // dengan Email Enumeration Protection aktif (default project baru), fetchSignInMethodsForEmail
    // SELALU mengembalikan array kosong terlepas dari akun itu ada atau tidak -- akibatnya SEMUA
    // percobaan reset password (termasuk untuk user yang benar-benar terdaftar) akan selalu
    // dianggap "belum terdaftar" dan email reset TIDAK PERNAH benar-benar dikirim, tanpa error yang
    // terlihat. Pre-check ini dihapus: langsung panggil sendPasswordResetEmail dan selalu tampilkan
    // pesan sukses netral, tanpa membocorkan lewat UI apakah email itu terdaftar atau tidak (ini
    // juga jadi solusi standar untuk isu enumeration protection di atas).
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage('Jika email terdaftar di sistem kami, tautan reset password telah dikirim. Silakan cek inbox (dan folder spam) Anda.');
    } catch (err) {
      console.error("Reset error:", err.code);
      setError('Gagal mengirim email. Silakan coba lagi nanti.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.logoWrapper}>
          <img src={LogoBEM} alt="Logo BEM" style={{ height: "70px" }} />
        </div>
        <h2 style={styles.heading}>Lupa Kata Sandi</h2>
        <p style={styles.subHeading}>
          Masukkan email Anda untuk menerima tautan pemulihan.
        </p>

        {message && <p style={styles.successText}>{message}</p>}
        {error && <p style={styles.errorText}>{error}</p>}

        <form onSubmit={handleReset} style={styles.form}>
          <label style={styles.label}>Email</label>
          <div style={styles.inputContainer}>
            <svg style={styles.inputIcon} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            <input maxLength={254}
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
            {loading ? 'Mengirim...' : 'Kirim Tautan Reset'}
          </button>
        </form>

        <p style={styles.footerText}>
          <Link to="/login" style={styles.link}>Kembali ke Login</Link>
        </p>

        <p style={styles.copyrightText}>
          © 2025 BEM Politeknik Teknologi Nuklir Indonesia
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
    border-color: #1d4ed8;
    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2);
  }
  .login-button {
      transition: background-color 0.2s ease-in-out, transform 0.1s ease-in-out;
  }
  .login-button:hover {
    background-color: #1e40af;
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

