# Pengerasan Keamanan — Tahap 2

Semua perubahan kompatibel dengan **Firebase Spark** (tanpa Cloud Functions, tanpa layanan berbayar).

## Yang dikerjakan di kode

| Area | Perubahan | Berkas |
|---|---|---|
| Header keamanan | CSP (tanpa `unsafe-inline`/`unsafe-eval` pada script), HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Referrer/Permissions-Policy, COOP; cache `immutable` untuk `/static/**`, `no-cache` untuk `index.html`/`sw.js` | `firebase.json` |
| Skrip inline dihapus | Registrasi service worker dipindah dari `index.html` ke `src/index.js`; build memakai `INLINE_RUNTIME_CHUNK=false`. Duplikat `<body>` di `index.html` ikut dibereskan | `public/index.html`, `src/index.js`, `package.json` |
| Service worker | Dulu cache-first untuk semua, nama cache tetap → pengunjung lama **tidak pernah** menerima versi/header baru. Sekarang jaringan-dulu untuk HTML, cache-dulu hanya untuk `/static/**` (ber-hash), `skipWaiting` + `clients.claim`, cache lama dihapus | `public/sw.js` |
| XSS tersimpan | `dangerouslySetInnerHTML` (berita, pratinjau, keluaran AI) disaring DOMPurify (whitelist tag, skema tautan http/https/mailto/tel) | `src/utils/sanitizeHtml.js` |
| Tautan berbahaya | 67 `href={...}` di 28 file + 2 `window.open` dibungkus `safeHref()` (menolak `javascript:`/`data:`); pelindung klik global sebagai lapisan terakhir | `src/utils/safeUrl.js`, `src/index.js` |
| App Check | reCAPTCHA v3, aktif hanya bila `REACT_APP_RECAPTCHA_SITE_KEY` diisi | `src/firebase/firebaseConfig.js` |
| Kebijakan password | min 8 karakter + huruf & angka + bukan kata umum, di Daftar / Ganti Password / Reset Password | `src/utils/passwordPolicy.js` |
| Rules Firestore | `histori` (tidak bisa memalsukan pelaku), `pemilihan_requests` (wajib login + bentuk dikunci), `poster_submissions`, `poster_forum`, `poster_forms`, `poster_form_responses`, `poster_audit_logs` (dulu **semua** terbuka untuk setiap user login) — dicocokkan dengan kode `lms-poster` | `firestore.rules` |
| Dependensi | `react-router` (high), `protobufjs` (critical), DOMPurify (moderate) diperbarui. (`firebase` sempat dinaikkan ke 12.19 lalu **dikembalikan ke 12.6.0** di Tahap 3 karena membengkakkan bundle +60 kB tanpa manfaat keamanan di browser) | `package.json` |

## Pengujian yang dijalankan
- **Rules**: 150 skenario di emulator Firestore (75 e-voting + 33 peminjaman SC/WhatsApp + 42 koleksi poster/log), semua lulus.
- **CSP**: 18 rute publik dibuka di Microsoft Edge (headless) dengan header **persis** dari `firebase.json`: semua ter-render, **0 pelanggaran CSP**, `<a href="javascript:…">` tidak dieksekusi.
- Build produksi lulus. **Belum diuji**: halaman admin/login (butuh akun), iframe YouTube/Google Maps/Calendar di halaman yang membutuhkannya, dan App Check sungguhan (butuh site key). Kalau ada sumber yang diblokir CSP, konsol browser menampilkan `Refused to …` — tambahkan domainnya di `firebase.json` (`connect-src`/`frame-src`/`img-src`).

## Langkah di Firebase / Google Console (urutan penting)

1. **Deploy** hosting + `firestore.rules` bersamaan. Pengunjung lama mendapat service worker baru otomatis.
2. **App Check** (gratis):
   1. <https://www.google.com/recaptcha/admin> → buat situs **reCAPTCHA v3**, domain `bempolteknuklir.online`, `bem-poltek.web.app`, `bem-poltek.firebaseapp.com`.
   2. Firebase Console → **App Check → Apps → web app → reCAPTCHA** → isi *secret key*.
   3. Isi `REACT_APP_RECAPTCHA_SITE_KEY` di `.env.local` → build → deploy.
   4. Pantau tab **Metrics** beberapa hari. **Jangan klik *Enforce* dulu.**
   5. `lms-poster` memakai project Firebase yang sama. Jika Firestore di-*enforce* sebelum lms-poster juga memakai App Check, **situs poster akan ditolak**. Pasang App Check di lms-poster dulu, baru enforce.
3. **Authentication → Sign-in method → Anonymous → Disable.** Sudah saya periksa: `lms-poster` tidak memakai `signInAnonymously`, begitu juga kode ini setelah Tahap 1. (`inys-super-app` dan `sialumni` memakai project Firebase lain.)
4. **Authentication → Settings → Password policy**: aktifkan min 8 + huruf & angka agar kebijakan juga ditegakkan server.
5. **Google Cloud Console → Credentials → API key browser** `AIzaSyDWrl…`: batasi *HTTP referrers* ke domain Anda.
6. **HSTS**: `includeSubDomains` ikut berlaku di subdomain `bempolteknuklir.online` (mis. `poster.`). Pastikan semuanya HTTPS (Firebase Hosting default HTTPS).

## Sengaja belum dikerjakan (dan alasannya)

- **Memisahkan DPT ke subkoleksi privat**: kolom `users` bisa dibaca semua user login (nama, NIM, email), jadi DPT privat sendirian hampir tidak menambah privasi. Pekerjaan yang benar adalah mengunci `users` dan memberi tampilan publik terbatas (≈ pola `peminjamanSC_public`) — refactor besar yang menyentuh banyak halaman. Dijadwalkan terpisah.
- **Otorisasi per-jabatan (Sekjen/Dagri/Kemenkeu) di rules**: butuh Custom Claims (Cloud Functions/Blaze). Rules tetap membatasi sampai level organisasi.
- **Upload Drive via Apps Script tanpa login**: pengajuan berkas KM dan check-in SC memang publik. Skrip upload Anda (belum ada di repo) sebaiknya membatasi MIME + ukuran + laju; ikuti pola `gas/Gateway.gs`.
- ~~`style-src 'unsafe-inline'`~~ **Selesai (Tahap 4B, 2026-10-24)**: seluruh penyuntikan `<style>` diganti lembar gaya bentukan yang tidak dikenai CSP (`src/utils/cspSafeStyle.ts`); CSP kini `style-src 'self' blob: fonts.googleapis.com` + `style-src-attr 'unsafe-inline'`.

- ~~`jspdf` 3.x (critical)~~ **Selesai (Tahap 6)**: jsPDF 4.2.1, unduhan Berita Acara PDF diuji end-to-end. ~~Temuan audit ≈100 dari `react-scripts`~~ **Selesai**: migrasi ke Vite; `npm audit` kini 4 temuan (semua `@grpc/grpc-js` di dalam `firebase`, jalur khusus Node).
