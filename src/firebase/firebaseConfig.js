// src/firebase/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
// Catatan: proyek ini TIDAK memakai Firebase Storage -- upload file lewat Google Drive
// via Google Apps Script (lihat src/utils/driveUpload.js). storageBucket di config di
// bawah dibiarkan (bagian bawaan project Firebase), tapi getStorage() tidak diinisialisasi.

// Konfigurasi Firebase Anda
// Diekspor supaya panitia bisa membuat akun petugas TPS lewat instance Firebase SEKUNDER
// (src/utils/petugasAuth.js) tanpa menendang sesi login panitia sendiri.
export const firebaseConfig = {
  apiKey: "AIzaSyDWrlhXcPyNmXuC38lYrMfoTLTW5DGYk7w",
  authDomain: "bem-poltek.firebaseapp.com",
  projectId: "bem-poltek",
  storageBucket: "bem-poltek.appspot.com", // Pastikan ini .appspot.com
  messagingSenderId: "671720576339",
  appId: "1:671720576339:web:aedc3fd2f9c7be245e3da6",
  measurementId: "G-RVKCBV4XDP"
};

// 1. Inisialisasi aplikasi Firebase utama
const app = initializeApp(firebaseConfig);

// 1b. Firebase App Check (Tahap 2 keamanan, 2026-10-17) -- gratis di paket Spark. App Check membuktikan bahwa
// permintaan ke Firestore/Auth datang dari APLIKASI web ini (lolos reCAPTCHA v3), bukan dari skrip/bot yang
// hanya memakai apiKey publik. Ini lapisan utama melawan spam pada endpoint yang memang terbuka tanpa login
// (pengajuan berkas KM, peminjaman SC) dan scraping data publik.
// Hanya aktif jika REACT_APP_RECAPTCHA_SITE_KEY diisi -- tanpa itu situs berjalan seperti biasa (aman untuk
// deploy bertahap). PENTING: JANGAN klik "Enforce" di Firebase Console sebelum (a) kunci terisi & terdeploy,
// (b) metrik App Check menunjukkan permintaan terverifikasi, dan (c) situs lms-poster yang memakai project
// Firebase yang sama juga sudah memakai App Check -- kalau tidak, situs itu akan ditolak. Lihat docs/KEAMANAN_TAHAP2.md.
const appCheckSiteKey = process.env.REACT_APP_RECAPTCHA_SITE_KEY;
if (appCheckSiteKey) {
  if (process.env.NODE_ENV !== "production") {
    // Di localhost, token debug dicetak di console; daftarkan di Console > App Check > Apps > Manage debug tokens.
    // eslint-disable-next-line no-restricted-globals
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = process.env.REACT_APP_APPCHECK_DEBUG_TOKEN || true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

// 2. Inisialisasi dan ekspor setiap layanan secara terpisah
// Pola ini lebih aman dan mencegah error inisialisasi.
export const db = getFirestore(app);
export const auth = getAuth(app);
export const analytics = getAnalytics(app);

// Mode emulator lokal untuk pengujian end-to-end (REACT_APP_USE_EMULATORS=true saat build/start). TIDAK aktif di build
// produksi biasa. Lihat docs/ALUR_EVOTING_AUDIT.md.
export const USE_EMULATORS = process.env.REACT_APP_USE_EMULATORS === "true";
const EMU_FS_PORT = Number(process.env.REACT_APP_EMU_FIRESTORE_PORT || 8080);
const EMU_AUTH_PORT = Number(process.env.REACT_APP_EMU_AUTH_PORT || 9099);
export const maybeConnectAuthEmulator = (authInstance) => {
  if (USE_EMULATORS) connectAuthEmulator(authInstance, `http://127.0.0.1:${EMU_AUTH_PORT}`, { disableWarnings: true });
};
if (USE_EMULATORS) {
  connectFirestoreEmulator(db, "127.0.0.1", EMU_FS_PORT);
  maybeConnectAuthEmulator(auth);
}
