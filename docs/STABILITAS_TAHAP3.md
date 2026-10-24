# Stabilitas — Tahap 3

Setiap perbaikan diuji: tes unit (Jest) dan/atau uji browser nyata terhadap emulator (`tests/`). Untuk kebocoran listener, uji dijalankan **dua kali** — di build lama (gagal, bukti bug) dan build baru (lulus).

| # | Masalah (di kode awal) | Dampak | Perbaikan | Bukti |
|---|---|---|---|---|
| 1 | `AdminLayout`: fungsi pembersih `onSnapshot` diletakkan **di dalam** callback `onAuthStateChanged` (return-nya diabaikan Firebase) | Listener profil & konfigurasi **tidak pernah dilepas**: bocor tiap mount, tetap hidup setelah logout → error `permission-denied` + bacaan Firestore sia-sia (kuota Spark) | Unsubscribe disimpan di variabel, dilepas saat user berganti/logout & unmount; ada handler error agar tidak macet di spinner | E2E **S1**: build lama = 1 error listener setelah logout; build baru = 0 |
| 2 | Logout otomatis (`App.js`): `removeEventListener` tidak pernah cocok (fungsi dibuat ulang tiap render), `clearTimeout` di tiap gerak mouse, hanya mouse/keyboard, timer per-tab, `alert()` blocking | Pengguna ponsel (hanya scroll/sentuh) dikeluarkan saat aktif; tab diam mengeluarkan seluruh sesi walau tab lain aktif; listener menumpuk | Ditulis ulang: throttle 5 dtk, event sentuh/scroll, aktivitas lintas-tab via `localStorage`, pesan di halaman login (bukan alert), layar kiosk tetap dikecualikan | E2E **S2–S5** dengan jam palsu (16 mnt diam → keluar; aktivitas di menit 10 menunda; sentuh/scroll dihitung; kiosk tidak keluar) |
| 3 | Tidak ada **Error Boundary** | Satu error render = layar putih total; setelah deploy, tab lama memuat chunk yang sudah hilang (`ChunkLoadError`) → layar putih | `ErrorBoundary` di dua tingkat (aplikasi + per-rute, reset saat pindah halaman); `ChunkLoadError` → reload otomatis **sekali** (anti-loop) lalu layar pemulihan | Unit (4 tes) + E2E **S6** (chunk diblokir → layar pemulihan; reload manual pulih; hanya 1 reload otomatis) |
| 4 | `authSync.js`: `new BroadcastChannel()` dijalankan saat **import** | Di Safari < 15.4 / sebagian WebView **seluruh aplikasi gagal dimuat** | Dibuat malas + dijaga dukungan; listener mengembalikan fungsi pembersih | Unit (2 tes) |
| 5 | `ProkerDivisi.jsx`: rentang tanggal memakai `new Date("…T00:00:00").toISOString().split('T')[0]` | Di WIB **tiap tanggal rentang bergeser 1 hari lebih awal** → radar bentrok jadwal membandingkan tanggal yang salah (RANGE vs SINGLE/SERIES) | `toLocalDateString()` (getter lokal) | Unit (4 tes termasuk lintas-bulan) |
| 6 | Tanggal default form memakai `toISOString()` (UTC): Peminjaman SC (hitung "hari ini"), Anggaran, Aset, Risalah, Publikasi | Pukul 00:00–06:59 WIB tanggal default = **kemarin**; statistik "hari ini" salah | `getWIBDateString()` | Unit (`wibTime`) |
| 7 | `console.log` di produksi (mis. nomor tujuan WhatsApp, hasil debug) | Kebocoran info ke konsol pengunjung | `console.log` dimatikan di build produksi (`error`/`warn` tetap) | Review kode |
| 8 | Halaman login tidak punya tempat untuk pesan non-error (mis. keluar otomatis) | Pesan hanya lewat `alert()` | Banner pemberitahuan (`noticeMessage`) | E2E S2 |

## Koreksi dari Tahap 2: ukuran bundle
Upgrade `firebase` 12.6 → 12.19 (Tahap 2) menaikkan bundle utama dari **235 kB menjadi 295 kB** (gzip): SDK Firestore terbaru memuat mesin regex `re2js` untuk fitur *pipeline* yang tidak dipakai, dan tidak memberi manfaat keamanan di browser (advisory `npm audit` ada di `grpc-js` yang hanya jalan di Node). `firebase` di-pin kembali ke **`12.6.0` (versi persis, tanpa ^)** → bundle utama **238 kB**. Seluruh uji (rules, alur e-voting A–H, stabilitas S1–S6, unit) dijalankan ulang di versi ini dan lulus. Jangan menaikkan versi `firebase` tanpa memeriksa ukuran bundle.

`src/App.test.js` (tes bawaan Create React App yang mencari teks "learn react") sudah gagal sejak kode awal dan tidak menguji apa pun → diarsipkan; tes unit sekarang 4 suite / 12 tes, semuanya lulus.

## Ditemukan tetapi sengaja tidak diubah
- **`broadcastAuthChange` tidak pernah dipanggil** di mana pun → sinkronisasi login/logout antar-tab memang tidak pernah berfungsi. Tidak diaktifkan: akan memuat ulang layar kiosk di tengah pencoblosan bila ada tab lain. Perlu desain terpisah (kecualikan `/voting` & `/evoting`).
- **`alert()`/`confirm()` (±135)**: tidak diganti massal. `alert` sering dipanggil sebelum `reload`/`navigate`; mengubahnya jadi toast non-blocking akan membuat pesan hilang. Dikerjakan per halaman di Tahap 4 bersama pembersihan kode.
- **`onSnapshot` tanpa handler error (±100)**: bila gagal, halaman bisa macet di spinner. Ditangani per halaman di Tahap 5 (optimasi kuota/pembacaan).
- **Ikon PWA**: `manifest.json` menyebut ikon 192 & 512 padahal satu berkas yang sama; perlu aset ikon baru.

## Menjalankan ulang
`npm run test:ci` (unit; sejak Tahap 6 memakai Jest mandiri, bukan react-scripts) · `tests/README.md` (rules, alur e-voting, stabilitas).
