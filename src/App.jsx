// src/App.js
import React, { useEffect, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, Outlet, useLocation } from "react-router-dom";
import { auth } from "./firebase/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import PelacakKunjungan from "./components/PelacakKunjungan";
import PermintaanLokasi from "./components/PermintaanLokasi";
import ErrorBoundary from "./components/ErrorBoundary";
import RouteMeta from "./components/common/RouteMeta";
import { I18nProvider } from "./i18n/I18nProvider";
import LoadingSpinner from "./components/LoadingSpinner";
import NotifyHost from "./components/common/NotifyHost";
import DataErrorBanner from "./components/common/DataErrorBanner";

import LayananBerkasLayout from './components/layanan-berkas/LayananBerkasLayout';
import PortalLayanan from './components/layanan-berkas/PortalLayanan';
import FormPengajuan from './components/layanan-berkas/FormPengajuan';
import LacakStatus from './components/layanan-berkas/LacakStatus';
import AdminBerkas from './components/layanan-berkas/AdminBerkas';
import AdminKelolaForm from './pages/AdminKelolaForm';
import Terms from './pages/Terms';
import PrivacyPolicy from './pages/PrivacyPolicy';
import AdminLayout, { useAdmin } from "./layouts/AdminLayout";

import { listenForAuthChange } from "./utils/authSync";

// NOTE: chart.js TIDAK diimpor secara eager di sini. Setiap halaman yang
// memakainya (AdminAnggaran, AdminAset, AdminProker, AdminRisalah,
// PublicTransparencyPage) sudah lazy-loaded di bawah dan masing-masing
// meng-import & meregistrasi chart.js sendiri, supaya chart.js tidak ikut
// masuk ke chunk utama.

const Beranda = lazy(() => import('./pages/Beranda'));
const Layanan = lazy(() => import('./pages/Layanan'));
const Struktur = lazy(() => import('./pages/Struktur'));
const Dokumen = lazy(() => import('./pages/Dokumen'));
const Tentang = lazy(() => import('./pages/Tentang'));
const Berita = lazy(() => import('./pages/Berita'));
const Pengumuman = lazy(() => import('./pages/Pengumuman'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Register = lazy(() => import('./pages/Register'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminProfil = lazy(() => import('./pages/AdminProfil'));
const AdminHistori = lazy(() => import('./pages/AdminHistori'));
const AdminStruktur = lazy(() => import('./pages/AdminStruktur'));
const AdminDokumen = lazy(() => import('./pages/AdminDokumen'));
const AdminLayanan = lazy(() => import('./pages/AdminLayanan'));
const KelolaBerita = lazy(() => import('./pages/KelolaBerita'));
const DetailBerita = lazy(() => import('./pages/DetailBerita')); // <--- TAMBAHKAN INI
const KelolaTentang = lazy(() => import('./pages/KelolaTentang'));
const KelolaBeranda = lazy(() => import('./pages/KelolaBeranda'));
const DaftarPemilihan = lazy(() => import('./pages/DaftarPemilihan'));
const RequestPemilihan = lazy(() => import('./pages/RequestPemilihan'));
const AdminMasterVoting = lazy(() => import('./pages/AdminMasterVoting'));
const DashboardPemilih = lazy(() => import('./pages/DashboardPemilih'));
const BilikSuara = lazy(() => import('./pages/BilikSuara'));
const HasilPemilihan = lazy(() => import('./pages/HasilPemilihan'));
const PanitiaRingkasan = lazy(() => import('./pages/panitia/PanitiaRingkasan'));
const PanitiaPengaturan = lazy(() => import('./pages/panitia/PanitiaPengaturan'));
const PanitiaKelolaKandidat = lazy(() => import('./pages/panitia/PanitiaKelolaKandidat'));
const PanitiaKelolaPemilih = lazy(() => import('./pages/panitia/PanitiaKelolaPemilih'));
const RegistrasiPage = lazy(() => import('./pages/panitia/RegistrasiPage'));
const BilikLogin = lazy(() => import('./pages/panitia/BilikLogin'));

const AdminAnggaran = lazy(() => import('./pages/admin/AdminAnggaran'));
const AdminProker = lazy(() => import('./pages/admin/AdminProker'));
const AdminRisalah = lazy(() => import('./pages/admin/AdminRisalah'));
const AdminAset = lazy(() => import('./pages/admin/AdminAset'));

const PublikasiHome = lazy(() => import('./pages/publikasi/PublikasiHome'));
const PublikasiDetail = lazy(() => import('./pages/publikasi/PublikasiDetail'));
const PublikasiSubmit = lazy(() => import('./pages/publikasi/PublikasiSubmit'));
const AdminPublikasi = lazy(() => import('./pages/admin/AdminPublikasi'));
const KaryaSaya = lazy(() => import('./pages/publikasi/KaryaSaya')); // New Pindahan
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminPengumuman = lazy(() => import('./pages/admin/AdminPengumuman'));
const KelolaPublikasiInfo = lazy(() => import('./pages/admin/KelolaPublikasiInfo'));
const AdminPublikasiAnalitik = lazy(() => import('./pages/admin/AdminPublikasiAnalitik'));
const AdminMonitoring = lazy(() => import('./pages/admin/AdminMonitoring'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const PublikasiHelpCenter = lazy(() => import('./pages/publikasi/PublikasiHelpCenter'));
const PublikasiPanduan = lazy(() => import('./pages/publikasi/PublikasiPanduan'));
const PublikasiKebijakan = lazy(() => import('./pages/publikasi/PublikasiKebijakan'));
const PublikasiKontak = lazy(() => import('./pages/publikasi/PublikasiKontak'));
const PublikasiStatus = lazy(() => import('./pages/publikasi/PublikasiStatus'));

const PublicTransparencyPage = lazy(() => import('./pages/PublicTransparencyPage')); 
const PublicProkerPage = lazy(() => import('./pages/PublicProkerPage')); 
const DetailAset = lazy(() => import('./pages/DetailAset'));
const PublicRisalahPage = lazy(() => import('./pages/PublicRisalahPage')); 
const PublicAsetPage = lazy(() => import('./pages/PublicAsetPage')); 

const AdminOrganisasi = lazy(() => import('./pages/AdminOrganisasi'));
const ProfilOrganisasiAdmin = lazy(() => import('./pages/admin/ProfilOrganisasiAdmin'));
const DaftarOrganisasi = lazy(() => import('./pages/DaftarOrganisasi'));
const ProfilOrganisasi = lazy(() => import('./pages/ProfilOrganisasi'));

const FormPeminjamanSC = lazy(() => import('./pages/FormPeminjamanSC'));
const HalamanSuksesSC = lazy(() => import('./pages/HalamanSukses'));
const KelolaPeminjamanSC = lazy(() => import('./pages/KelolaPeminjamanSC'));
const AdminPeminjamanSC = lazy(() => import('./pages/admin/AdminPeminjamanSC'));
const AbsensiSC = lazy(() => import('./pages/AbsensiSC'));

const KelolaPenanggalan = lazy(() => import('./pages/admin/KelolaPenanggalan'));
const AuthActionHandler = lazy(() => import('./pages/AuthActionHandler'));

const SettingsAdmin = lazy(() => import('./pages/admin/SettingsAdmin'));
const RktPengajuan = lazy(() => import('./pages/admin/manajemen-rkt/RktPengajuan'));
const RktProgramList = lazy(() => import('./pages/admin/manajemen-rkt/RktProgramList'));
const RktVerifikasi = lazy(() => import('./pages/admin/manajemen-rkt/RktVerifikasi'));
const SystemConfig = lazy(() => import('./pages/admin/master/SystemConfig'));
const ProkerDivisi = lazy(() => import('./pages/admin/activity/ProkerDivisi'));
const VerifikasiInternal = lazy(() => import ('./pages/admin/activity/VerifikasiInternal'));
const VerifikasiEksternal = lazy(() => import ('./pages/admin/activity/VerifikasiEksternal'));
const PengajuanSurat = lazy(() => import ('./pages/admin/activity/PengajuanSurat'));
const WhatsappConfig = lazy(() => import('./pages/admin/WhatsappConfig'));

const KalenderPublik = lazy(() => import ('./pages/public/KalenderPublik'));
const CaraMemilih = lazy(() => import('./pages/CaraMemilih'));

const NotFound = lazy(() => import('./pages/NotFound'));

const PublicTransparencyLayout = () => (
    <div className="public-transparency-layout">
        <Outlet />
    </div>
);

// PERBAIKAN (audit menyeluruh 2026-07-30): rute-rute admin di bawah "/admin" hanya digerbang
// oleh AdminLayout secara kasar (status akses 'ok'/'pending'/'denied' -- dipenuhi oleh SIAPA
// SAJA admin/master/mahasiswa terverifikasi/panitia). Rute-rute yang seharusnya khusus Master
// dulu HANYA disembunyikan dari menu sidebar untuk role selain Master, TANPA guard di level
// rute itu sendiri -- mahasiswa terverifikasi yang tahu/menebak URL langsung (mis.
// /admin/manajemen-pengguna) tetap bisa membuka & merender komponennya secara penuh (contoh
// nyata: UserManagement.jsx yang menampilkan seluruh direktori user -- email, NIM, status
// verifikasi -- karena getDocs(collection(db,'users')) memang sengaja bisa dibaca semua user
// login untuk keperluan lain seperti lookup DPT). RequireRole menutup celah ini dengan
// mengecek role_global dari context yang sama dipakai AdminLayout (useAdmin()) sebelum
// merender komponen halaman -- dipasang di rute-rute yang terbukti hanya digerbang isMaster
// pada logika visibilitas sidebar di AdminLayout.jsx (bukan tebakan di luar itu).
const RequireRole = ({ roles, children }) => {
    const { profil } = useAdmin();
    if (!roles.includes(profil?.role_global)) {
        return (
            <div style={{ padding: 40, textAlign: 'center' }}>
                Akses ditolak — halaman ini khusus untuk role: {roles.join('/')}.
            </div>
        );
    }
    return children;
};

// Logout otomatis karena tidak aktif (Tahap 3, 2026-10-21). Perbaikan dari versi lama:
//  - listener sebelumnya TIDAK pernah benar-benar dilepas (resetIdleTimer dibuat ulang tiap render, jadi
//    removeEventListener tidak cocok) dan clearTimeout dipanggil di SETIAP gerak mouse;
//  - hanya mouse/keyboard -> pengguna ponsel yang hanya scroll/sentuh dianggap diam dan dikeluarkan;
//  - tiap tab punya timer sendiri -> bekerja aktif di tab A, tab B yang diam mengeluarkan SELURUH sesi.
//    Sekarang aktivitas dari tab mana pun dicatat di localStorage dan ikut dihitung;
//  - alert() blocking diganti pesan di halaman login.
const IDLE_TIMEOUT = 15 * 60 * 1000;
const ACTIVITY_KEY = 'bem_last_activity';
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
const ACTIVITY_OPTS = { passive: true, capture: true };

const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let timer = null;
    let lastWrite = 0;
    let running = false;

    const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(check, ms); };

    const check = () => {
      let lastOtherTab = 0;
      try { lastOtherTab = Number(localStorage.getItem(ACTIVITY_KEY)) || 0; } catch (e) { /* abaikan */ }
      const idleFor = Date.now() - Math.max(lastOtherTab, lastWrite);
      if (idleFor < IDLE_TIMEOUT) { schedule(IDLE_TIMEOUT - idleFor + 500); return; }

      // E-Voting v2: layar kiosk TPS (petugas registrasi/bilik) memang bisa diam >15 menit di antara pemilih,
      // dan perangkat itu dijaga petugas -- jangan logout otomatis di sana, supaya antrian tidak terputus.
      const onKioskScreen = /^\/(evoting|voting)\//.test(window.location.pathname);
      if (auth.currentUser && !onKioskScreen) {
        signOut(auth).then(() => {
          navigate('/login', { state: { noticeMessage: 'Anda keluar otomatis karena tidak ada aktivitas selama 15 menit. Silakan login kembali.' } });
        });
      }
    };

    const markActivity = () => {
      const now = Date.now();
      if (now - lastWrite < 5000) return; // throttle: cukup tiap 5 detik
      lastWrite = now;
      try { localStorage.setItem(ACTIVITY_KEY, String(now)); } catch (e) { /* abaikan */ }
      schedule(IDLE_TIMEOUT);
    };

    const start = () => {
      if (running) return;
      running = true;
      lastWrite = 0;
      markActivity();
      ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, markActivity, ACTIVITY_OPTS));
    };
    const stop = () => {
      running = false;
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, markActivity, ACTIVITY_OPTS));
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => { if (user) start(); else stop(); });
    return () => { unsubscribe(); stop(); };
  }, [navigate]);

  // Logout di tab lain -> tab ini ikut keluar (komputer bersama). Layar kiosk TPS (/voting, /evoting) dikecualikan:
  // di sana petugas bisa sedang melayani pemilih.
  useEffect(() => listenForAuthChange(() => {
    if (/^\/(evoting|voting)\//.test(window.location.pathname)) return;
    if (!auth.currentUser) return;
    signOut(auth).then(() => {
      navigate('/login', { state: { noticeMessage: 'Anda telah keluar dari tab lain, jadi sesi di tab ini juga diakhiri.' } });
    });
  }), [navigate]);

  return (
    <main style={{ flex: 1, paddingTop: "65px" }}>
      <RouteMeta />
      <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Rute Publik */}
          <Route path="/" element={<Beranda />} />
          <Route path="/struktur" element={<Struktur />} />
          <Route path="/layanan" element={<Layanan />} />
          <Route path="/berita" element={<Berita />} />
          <Route path="/berita/:id" element={<DetailBerita />} />
          <Route path="/pengumuman" element={<Pengumuman />} />
          <Route path="/dokumen" element={<Dokumen />} />
          <Route path="/tentang" element={<Tentang />} />

          <Route path="/kalender" element={<KalenderPublik />} />
          <Route path="/cara-memilih" element={<CaraMemilih />} />

          {/* >>> RUTE BARU: PUBLIKASI KARYA TULIS <<< */}
          <Route path="/publikasi" element={<PublikasiHome />} />
          <Route path="/publikasi/:id" element={<PublikasiDetail />} />
          {/*<Route path="/publikasi/submit" element={<PublikasiSubmit />} /> */}
          <Route path="/publikasi/bantuan" element={<PublikasiHelpCenter />} />
          <Route path="/publikasi/panduan" element={<PublikasiPanduan />} />
          <Route path="/publikasi/kebijakan" element={<PublikasiKebijakan />} />
          <Route path="/publikasi/kontak" element={<PublikasiKontak />} />
          <Route path="/publikasi/status/:id" element={<PublikasiStatus />} />
          {/* ---------------------------------------- */}
          
          {/*Rute untuk Peminjaman Student Center*/}
          <Route path="/pinjam-sc" element={<FormPeminjamanSC />} />
          <Route path="/pinjam-sc/sukses" element={<HalamanSuksesSC />} />
          <Route path="/pinjam-sc/kelola" element={<KelolaPeminjamanSC />} />
          <Route path="/pinjam-sc/absensi" element={<AbsensiSC />} />

          {/* >>> RUTE KETERBUKAAN INFORMASI BERLAPIS (NESTED) <<< */}
          <Route path="/keterbukaan-informasi" element={<PublicTransparencyLayout />}>
              {/* Rute Index (Default) mengarahkan ke Anggaran */}
              <Route index element={<Navigate to="anggaran" replace />} />
              {/* Modul Anggaran (Gunakan PublicTransparencyPage sebagai konten Anggaran) */}
              <Route path="anggaran" element={<PublicTransparencyPage />} />
              <Route path="program-kerja" element={<PublicProkerPage />} />
              <Route path="inventaris" element={<PublicAsetPage />} />
              <Route path="inventaris/:assetId" element={<DetailAset />} />
              <Route path="risalah-rapat" element={<PublicRisalahPage />} />
          </Route>
          {/* -------------------------------------------------- */}

          {/* Rute Autentikasi */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Rute Admin Utama */}
          <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Admin />} />
              <Route path="/admin/profil" element={<AdminProfil />} />
              <Route path="/admin/histori" element={<RequireRole roles={['master']}><AdminHistori /></RequireRole>} />
              <Route path="/admin/manajemen-pengguna" element={<RequireRole roles={['master']}><UserManagement /></RequireRole>} />
              {/* "Verifikasi User Lama" (KelolaAdmin) DINONAKTIFKAN 31 Okt 2026: bekerja pada kolom `role` lama (tombol Setujui menulis role:'admin',
                  yang di firestore.rules berarti hak admin penuh) dan error untuk akun modern yang tidak punya kolom itu. Alamat lama dan alamat
                  "verifikasi-pengguna" dialihkan ke satu halaman: Manajemen Pengguna. */}
              <Route path="/admin/kelola-admin" element={<Navigate to="/admin/manajemen-pengguna" replace />} />
              <Route path="/admin/verifikasi-pengguna" element={<Navigate to="/admin/manajemen-pengguna" replace />} />
              <Route path="/admin/struktur" element={<AdminStruktur />} />
              <Route path="/admin/dokumen" element={<AdminDokumen />} />
              <Route path="/admin/layanan" element={<AdminLayanan />} />
              <Route path="/admin/kelola-berita" element={<KelolaBerita />} />
              <Route path="/admin/kelola-tentang" element={<KelolaTentang />} />
              <Route path="/admin/kelola-beranda" element={<KelolaBeranda />} />
              <Route path="/admin/manajemen-voting" element={<RequireRole roles={['master']}><AdminMasterVoting /></RequireRole>} />
              <Route path="/admin/organisasi" element={<RequireRole roles={['master']}><AdminOrganisasi /></RequireRole>} />
              <Route path="/admin/profil-organisasi" element={<RequireRole roles={['master', 'admin']}><ProfilOrganisasiAdmin /></RequireRole>} />
              <Route path="/admin/berkas" element={<AdminBerkas />} />
              <Route path="/admin/kelola-form-berkas" element={<AdminKelolaForm />} />
              <Route path="/admin/anggaran" element={<AdminAnggaran />} />
              <Route path="/admin/proker" element={<AdminProker />} />
              <Route path="/admin/risalah-rapat" element={<AdminRisalah />} />
              <Route path="/admin/aset-bem" element={<AdminAset />} />
              <Route path="/admin/kelola-penanggalan" element={<KelolaPenanggalan />} />
              <Route path="/admin/peminjaman-sc" element={<AdminPeminjamanSC />} />
              <Route path="kelola-publikasi" element={<RequireRole roles={['master']}><AdminPublikasi /></RequireRole>} />
              <Route path="monitoring" element={<RequireRole roles={['master']}><AdminMonitoring /></RequireRole>} />
              <Route path="analitik-publikasi" element={<RequireRole roles={['master']}><AdminPublikasiAnalitik /></RequireRole>} />
              <Route path="publikasi/submit" element={<PublikasiSubmit />} />
              <Route path="publikasi/riwayat" element={<KaryaSaya />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="kelola-publikasi-info" element={<RequireRole roles={['master']}><KelolaPublikasiInfo /></RequireRole>} />
              <Route path="pengumuman" element={<AdminPengumuman />} />
              <Route path="konfigurasi-sistem" element={<RequireRole roles={['master']}><SettingsAdmin /></RequireRole>} />
              <Route path="perencanaan-rkt" element={<RktPengajuan />} />
              <Route path="perencanaan-rkt/input-program" element={<RktProgramList />} />
              <Route path="verifikasi-rkt" element={<RktVerifikasi />} />
              <Route path="config-sistem" element={<RequireRole roles={['master']}><SystemConfig /></RequireRole>} />
              <Route path="program-divisi" element={<ProkerDivisi />} />
              <Route path="verifikasi-internal" element={<VerifikasiInternal />} />
              <Route path="verifikasi-eksternal" element={<VerifikasiEksternal />} />
              <Route path="/admin/pengajuan-surat" element={<PengajuanSurat />} />
              <Route path="/admin/konfigurasi-wa" element={<RequireRole roles={['master']}><WhatsappConfig /></RequireRole>} />
              {/* Rute Panitia E-Voting*/}
              <Route path="evoting/:eventId/ringkasan" element={<PanitiaRingkasan />} />
              <Route path="evoting/:eventId/pengaturan" element={<PanitiaPengaturan />} />
              <Route path="evoting/:eventId/kandidat" element={<PanitiaKelolaKandidat />} />
              <Route path="evoting/:eventId/pemilih" element={<PanitiaKelolaPemilih />} />
              {/* Rute E-Voting */}
              <Route path="pemilihan" element={<DaftarPemilihan />} />
              <Route path="request-pemilihan" element={<RequestPemilihan />} />
              <Route path="dashboard-pemilih" element={<DashboardPemilih />} />
              <Route path="hasil-pemilihan" element={<HasilPemilihan />} /> 
              <Route path="hasil-pemilihan/:eventId" element={<HasilPemilihan />} />
          </Route>

          <Route path="/voting/:eventId" element={<BilikSuara />} />
          <Route path="/evoting/:eventId/registrasi" element={<RegistrasiPage />} />
          <Route path="/evoting/:eventId/bilik-login" element={<BilikLogin />} />

          <Route path="/direktori" element={<DaftarOrganisasi />} />
          <Route path="/organisasi/:orgId" element={<ProfilOrganisasi />} />
          
          {/* --- RUTE LAINNYA --- */}
          <Route path="/layanan/berkaskm" element={<LayananBerkasLayout />}>
              <Route index element={<PortalLayanan />} /> 
              <Route path="ajukan" element={<FormPengajuan />} /> 
              <Route path="lacak" element={<LacakStatus />} /> 
          </Route>
          
          <Route path="/auth/action" element={<AuthActionHandler />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/kebijakan-privasi" element={<PrivacyPolicy />} />

          {/* Rute Catch-All: HARUS selalu di posisi paling akhir */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
    </main>
  );
}

const AppWrapper = () => {
  const location = useLocation();
  
  const isPanitiaArea = location.pathname.startsWith('/panitia');

  // TAMBAHAN: Deteksi area bilik suara e-voting yang butuh fullscreen
  const isVotingArea = location.pathname.startsWith('/voting') || location.pathname.startsWith('/evoting');

  // Gabungkan semua kondisi
  const hideGlobalNavFooter = isPanitiaArea || isVotingArea;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Tampilkan Navbar Utama BEM HANYA JIKA bukan di area Panitia/E-Voting */}
      {!hideGlobalNavFooter && <Navbar />}
      
      <ScrollToTop /> 
      <PelacakKunjungan />
      <PermintaanLokasi />
      
      {/* Jangan beri padding top jika tidak pakai Navbar Global */}
      <div style={hideGlobalNavFooter ? {flex: 1} : {}}>
        <AppContent />
      </div>

      {!hideGlobalNavFooter && <Footer />}

      {/* Host notifikasi (toast + dialog konfirmasi) dan banner error data: satu kali untuk seluruh aplikasi */}
      <NotifyHost />
      <DataErrorBanner />
    </div>
  );
};

function App() {
  return (
    <I18nProvider>
      <Router>
        <AppWrapper />
      </Router>
    </I18nProvider>
  );
}

export default App;