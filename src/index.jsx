import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { installUnsafeLinkGuard } from './utils/safeUrl';
import ErrorBoundary from './components/ErrorBoundary';
import { installStyleTagShim } from './utils/cspSafeStyle';

// Pustaka pihak ketiga yang menyuntik <style> (mis. drag-and-drop) tetap bergaya di bawah CSP ketat
installStyleTagShim();

// Lapisan terakhir melawan <a href="javascript:..."> (pelengkap CSP & safeHref per-komponen)
installUnsafeLinkGuard();

// Vite: bila potongan kode (chunk) halaman gagal dimuat -- biasanya karena deploy baru menghapus berkas ber-hash lama yang
// masih dirujuk tab yang terbuka -- muat ulang SEKALI secara otomatis. Bila sudah pernah (flag sama dengan ErrorBoundary),
// biarkan galat naik ke ErrorBoundary yang menampilkan layar pemulihan, bukan loop reload.
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem('chunk_reload_done')) return;
    sessionStorage.setItem('chunk_reload_done', '1');
  } catch (e) { return; }
  event.preventDefault();
  window.location.reload();
});

// Produksi: console.log dimatikan (dulu mencetak nomor tujuan WhatsApp, hasil debug, dsb. ke konsol pengunjung).
// console.error/warn tetap hidup untuk diagnosis.
if (process.env.NODE_ENV === 'production') {
  // eslint-disable-next-line no-console
  console.log = () => {};
}

// Flag "sudah reload otomatis karena chunk lama" dihapus setelah halaman benar-benar stabil, supaya deploy
// berikutnya boleh memicu reload otomatis lagi (lihat ErrorBoundary).
window.addEventListener('load', () => {
  setTimeout(() => { try { sessionStorage.removeItem('chunk_reload_done'); } catch (e) { /* abaikan */ } }, 8000);
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

// Registrasi service worker. Dulu inline di public/index.html; dipindah ke sini supaya Content-Security-Policy
// bisa melarang skrip inline (script-src tanpa 'unsafe-inline'). Hanya di produksi.
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/sw.js`)
      .catch((err) => console.warn('ServiceWorker gagal didaftarkan: ', err));
  });
}
