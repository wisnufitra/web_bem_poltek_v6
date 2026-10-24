import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../firebase/firebaseConfig';
import { DATA_ERROR_EVENT, describeDataError } from '../../utils/snapshotError';

// Banner kecil di pojok kiri bawah saat listener Firestore gagal. Hilang sendiri saat pindah halaman.
// Error 'permission-denied' dalam 6 detik setelah logout diabaikan: itu sisa listener yang sedang ditutup, bukan masalah.
const DataErrorBanner = () => {
  const [message, setMessage] = useState('');
  const ignoreUntil = useRef(0);
  const location = useLocation();

  useEffect(() => {
    let wasSignedIn = false;
    return onAuthStateChanged(auth, (user) => {
      if (!user && wasSignedIn) ignoreUntil.current = Date.now() + 6000;
      wasSignedIn = !!user;
    });
  }, []);

  useEffect(() => {
    const onError = (e) => {
      const code = e.detail && e.detail.code;
      if (code === 'permission-denied' && Date.now() < ignoreUntil.current) return;
      const text = describeDataError(code);
      if (text) setMessage(text);
    };
    window.addEventListener(DATA_ERROR_EVENT, onError);
    return () => window.removeEventListener(DATA_ERROR_EVENT, onError);
  }, []);

  useEffect(() => { setMessage(''); }, [location.pathname]);

  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid="data-error-banner"
      style={{
        position: 'fixed', left: 16, bottom: 16, zIndex: 5500, maxWidth: 'min(420px, calc(100vw - 32px))',
        display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 12,
        background: '#fff7ed', border: '1px solid #fdba74', color: '#7c2d12', boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
        fontSize: '0.88rem', lineHeight: 1.45, fontWeight: 500,
      }}
    >
      <span style={{ flex: 1 }}>{message}</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{ border: 'none', background: '#ea580c', color: '#fff', borderRadius: 8, padding: '6px 10px', fontWeight: 700, cursor: 'pointer', minHeight: 32 }}
      >
        Muat ulang
      </button>
      <button
        type="button"
        onClick={() => setMessage('')}
        aria-label="Tutup pemberitahuan"
        style={{ border: 'none', background: 'transparent', color: '#9a3412', cursor: 'pointer', fontSize: 18, lineHeight: 1, minWidth: 32, minHeight: 32 }}
      >
        ×
      </button>
    </div>
  );
};

export default DataErrorBanner;
