# BEM Poltek Nuklir: Website & Sistem Informasi

Situs resmi BEM Politeknik Teknologi Nuklir Indonesia beserta panel admin dan layanan mahasiswa. Seluruh sistem berjalan di **Firebase paket Spark (gratis, tanpa Cloud Functions)**.

| Area | Isi |
|---|---|
| Portal publik | Beranda, struktur organisasi, berita, pengumuman, dokumen, kalender kegiatan, direktori organisasi, keterbukaan informasi (anggaran, program kerja, inventaris, risalah) |
| **E-Voting v2** | Pengajuan → persetujuan Master → panitia (KPU) → pencoblosan online / TPS kiosk → hasil. Aturan Firestore menjamin satu suara per pemilih secara atomik tanpa server |
| Peminjaman Student Center | Form publik (tanpa login), kalender jadwal, tiket, absensi, panel admin |
| Layanan Berkas KM | Pengajuan berkas, pelacakan status, verifikasi admin |
| Publikasi | Repositori karya ilmiah mahasiswa (unggah, verifikasi, tampil publik) |
| Panel admin | Manajemen pengguna & jabatan, RKT/proker, verifikasi kegiatan, anggaran, aset, risalah, konfigurasi |

## Teknologi
React 19 · **Vite 7** · TypeScript (bertahap) · React Router 7 · Firebase 12.6 (Auth, Firestore, Hosting, App Check) · Google Apps Script sebagai gateway (WhatsApp/AI/unggah Drive) · Jest + Playwright (uji).

## Memulai
Prasyarat: **Node ≥ 20.19** (disarankan 22), Java 21 (hanya untuk emulator/uji), Firebase CLI (`npm i -g firebase-tools`).

```bash
npm install
cp .env.example .env.local     # isi nilai yang dibutuhkan (lihat bagian Konfigurasi)
npm start                      # dev server http://localhost:3000
```

| Perintah | Fungsi |
|---|---|
| `npm start` | Server pengembangan Vite |
| `npm run build` | Build produksi ke `build/` (Vite). `BUILD_PATH=<folder>` untuk keluaran lain |
| `npm run preview` | Menjalankan hasil build secara lokal |
| `npm run lint` | ESLint, **0 peringatan** diwajibkan |
| `npm run typecheck` | `tsc --noEmit` (hanya berkas `.ts/.tsx`; berkas `.js/.jsx` belum diperiksa tipenya) |
| `npm test` / `npm run test:ci` | Tes unit (Jest) |
| `cd tests && npm run rules` | Uji Firestore Security Rules (emulator) |

## Konfigurasi (`.env.local`, tidak pernah di-commit)
Nama variabel tetap `REACT_APP_*`. Lihat [`.env.example`](.env.example): alamat gateway Apps Script (`REACT_APP_GAS_GATEWAY_URL`), kunci situs reCAPTCHA untuk App Check (`REACT_APP_RECAPTCHA_SITE_KEY`). **Token Fonnte dan kunci Gemini tidak pernah boleh ada di kode klien atau Firestore**; keduanya hanya di *Script Properties* Apps Script ([`gas/README.md`](gas/README.md)).

## Struktur
```
src/
  components/      komponen bersama (Navbar, Toast, ConfirmDialog, ErrorBoundary, ...)
  pages/           satu berkas per halaman; *.styles.js = CSS-nya, *.parts.jsx = komponen pendukungnya
  layouts/         AdminLayout (sidebar, konteks peran)
  hooks/           useEventDoc, dll.
  utils/           logika murni, sebagian besar TypeScript (passwordPolicy, scTicket, notify, evotingV2, ...)
  firebase/        konfigurasi Firebase (+ mode emulator untuk uji)
firestore.rules    aturan keamanan: sumber kebenaran akses data
tests/             uji rules, E2E (Playwright), penjelajah rute, uji stabilitas
scripts/           cadangan & pemulihan Firestore
gas/               gateway Google Apps Script
docs/              dokumentasi audit, keamanan, e-voting, cadangan, status
```

### Konvensi
- Berkas yang berisi JSX berekstensi **`.jsx`**; modul logika baru ditulis dalam **`.ts`**.
- CSS halaman disuntik lewat `<InlineCss>` / `createStyleElement()` ([`src/utils/cspSafeStyle.ts`](src/utils/cspSafeStyle.ts)); **jangan** menulis `<style>{...}</style>` atau `document.createElement('style')` langsung: CSP melarang `style-src 'unsafe-inline'`.
- Pemberitahuan memakai `notify()` dan konfirmasi memakai `await confirmAsync()` ([`src/utils/notify.ts`](src/utils/notify.ts)), bukan `alert()`/`confirm()`.
- Setiap `onSnapshot` wajib punya callback error: `reportSnapshotError(error, 'nama/halaman')` ([`src/utils/snapshotError.ts`](src/utils/snapshotError.ts)).
- URL dari data pengguna dibungkus `safeHref()`; HTML dari data disaring `sanitizeHtml()`.
- Mengubah `firestore.rules` **wajib** menjalankan `cd tests && npm run rules`.
- Jangan menaikkan versi paket `firebase` tanpa memeriksa ukuran bundle (pernah +60 kB gzip tanpa manfaat).

## Pengujian
Rincian dan cara menjalankan: [`tests/README.md`](tests/README.md). Ringkas: Jest (unit), 210 skenario rules, alur E-Voting end-to-end (61 langkah), uji stabilitas, uji Tahap 5/6 dan Publikasi, serta penjelajah 80 rute (CSP, galat halaman, luapan layar, aksesibilitas dasar) di ukuran desktop dan ponsel.

## Deploy
```bash
npm run build
firebase deploy --only hosting,firestore:rules --project bem-poltek     # hosting + rules BERSAMAAN
firebase deploy --only firestore:indexes --project bem-poltek           # bila firestore.indexes.json berubah
```
Pakai akun pemilik project `bem-poltek` (`firebase login`). Setelah deploy, uji asap: buka halaman publik, login, dan jalankan `tests/e2e/crawl.js` terhadap `BASE=https://bem-poltek.web.app` (hanya rute publik tanpa login). Cadangkan data sebelum perubahan rules besar: [`docs/BACKUP.md`](docs/BACKUP.md).

## Keamanan
CSP ketat (tanpa `unsafe-inline` untuk skrip maupun gaya), header keamanan penuh, kunci rahasia di luar klien, sanitasi HTML, validasi URL, App Check (siap, belum ditegakkan), kebijakan password, koleksi `users` terkunci (pemilik/admin/panitia). Detail: [`docs/KEAMANAN_TAHAP2.md`](docs/KEAMANAN_TAHAP2.md).

## Dokumentasi
| Berkas | Isi |
|---|---|
| [`docs/STATUS_DAN_RENCANA.md`](docs/STATUS_DAN_RENCANA.md) | Status perbaikan terkini dan sisa pekerjaan |
| [`docs/EVOTING_V2.md`](docs/EVOTING_V2.md) · [`docs/ALUR_EVOTING_AUDIT.md`](docs/ALUR_EVOTING_AUDIT.md) | Model e-voting aman dan audit alurnya |
| [`docs/KEAMANAN_TAHAP2.md`](docs/KEAMANAN_TAHAP2.md) · [`docs/STABILITAS_TAHAP3.md`](docs/STABILITAS_TAHAP3.md) | Pengerasan keamanan dan stabilitas |
| [`docs/BACKUP.md`](docs/BACKUP.md) | Cadangan & pemulihan Firestore (Spark) |
| [`docs/AKUN_DAN_VERIFIKASI_EMAIL.md`](docs/AKUN_DAN_VERIFIKASI_EMAIL.md) | Pendaftaran, verifikasi email, kebijakan akun, panduan Console, skrip admin |
| [`DOKUMENTASI_LMS_POSTER.md`](DOKUMENTASI_LMS_POSTER.md) | Situs LMS Poster yang berbagi project Firebase ini |
