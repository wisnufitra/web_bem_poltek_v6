# Pengujian E-Voting & Rules

Terpisah dari dependensi aplikasi (`tests/package.json` sendiri). Butuh **Java 11+** (emulator Firestore) dan browser Chromium/Edge.

```bash
cd tests
npm install
```

## 1. Uji rules Firestore (210 skenario)

```bash
npm run rules
```
Menjalankan emulator Firestore + 5 rangkaian uji: `evoting` (suara, kiosk, token, panitia, petugas), `tahap0` (peminjaman SC, token WhatsApp), `tahap2` (log, pengajuan, koleksi poster), `tahap6` (privasi koleksi `users`, direktori nama), `tahap7` (admin organisasi mengelola profil `organisasi/{id}`: hak per organisasi, kolom terlarang, batas ukuran/tipe, batas 1000 ekspresi), `tahap8` (cermin publik Publikasi: penghitung hanya +1, kolom `visibilitas`; Pengajuan Berkas: daftar hanya verifikator, batas kolom). Wajib dijalankan setiap kali `firestore.rules` diubah.

## 2. Uji alur end-to-end di browser (pengajuan → persetujuan → pencoblosan → hasil)

Memakai emulator Auth + Firestore dan rules proyek, jadi **tidak menyentuh data produksi**.

```bash
# 1) build aplikasi dalam mode emulator (dari akar proyek)
#    PowerShell:
$env:REACT_APP_USE_EMULATORS='true'; $env:REACT_APP_EMU_FIRESTORE_PORT='8090'; $env:BUILD_PATH='C:\temp\build_e2e'; npm run build
#    bash:
REACT_APP_USE_EMULATORS=true REACT_APP_EMU_FIRESTORE_PORT=8090 BUILD_PATH=/tmp/build_e2e npm run build

# 2) di folder tests, jalankan masing-masing di terminal terpisah
npm run e2e:emulators
ROOT=C:\temp\build_e2e npm run e2e:serve        # (bash: ROOT=/tmp/build_e2e npm run e2e:serve)

# 3) isi akun uji lalu jalankan skenario
npm run e2e:seed
npm run e2e:run                                  # semua bagian A-H (61 langkah, termasuk unduh Berita Acara PDF)
PARTS=A,B npm run e2e:run                        # sebagian saja (A..H)
```
Jalur browser default: Microsoft Edge Windows; ganti dengan `BROWSER_PATH=/path/ke/chrome`.

Bagian skenario: **A** pengaju mengajukan · **B** Master menyetujui/menolak · **C** KPU mengatur jadwal, kandidat, DPT, pengumuman · **D** pemilih mencoblos online + penolakan non-DPT/ganda · **E** ringkasan panitia & penguncian · **F** mode TPS (akun petugas, token, bilik, suara kiosk) · **G** publikasi, arsip, pengumuman hasil · **H** event lama → v2, tambah/cabut panitia, hapus kandidat/pemilih, reset suara. Tangkapan layar tiap tahap disimpan di `tests/e2e/shots/`.

## 3. Uji stabilitas (Tahap 3)

```bash
npm run e2e:stability        # S1..S6; ONLY=S2,S6 untuk sebagian
```
Memakai build & emulator yang sama dengan bagian 2 (`npm run e2e:seed` dulu). Isi: **S1** logout tidak meninggalkan listener Firestore yang error · **S2** logout otomatis setelah 15 menit diam (jam palsu Playwright) + pesan di halaman login · **S3** aktivitas menunda logout · **S4** sentuh/scroll dihitung aktif · **S5** layar kiosk/bilik tidak di-logout · **S6** chunk JS gagal dimuat (deploy baru) → layar pemulihan, bukan layar putih.

## 4. Penjelajah rute & banding tampilan (Tahap 4)

```bash
npm run e2e:seed
OUT=shots_a npm run e2e:crawl                       # 80 rute publik+admin, desktop
OUT=shots_m VIEWPORT=390x844 npm run e2e:crawl      # ponsel
npm run e2e:shotdiff -- shots_a shots_b             # % piksel berbeda antar dua jalan (selisih di shots_b/_diff)
```
Server statis menerapkan header **produksi** (`FB_JSON=../firebase.json`) dan `CSP_CONNECT_EXTRA="http://127.0.0.1:* ws://127.0.0.1:*"` hanya untuk mengizinkan emulator. Laporan memuat: pelanggaran CSP, error halaman, layar putih, teks "memuat" yang macet, luapan horizontal, gambar rusak, tombol ikon tanpa label, target sentuh <30 px. Login memakai persistensi sesi (per-tab), jadi semua rute `/admin` dibuka di satu tab.

## 5. Uji Tahap 5, Tahap 6, Publikasi

```bash
npm run e2e:seed && npm run e2e:tahap5       # halaman panitia tak macet, modal SC, kalender SC, dialog konfirmasi, tiket (html2canvas), drag-and-drop di bawah CSP ketat
npm run e2e:seed && npm run e2e:tahap6       # logout lintas-tab, direktori nama, penguncian users
npm run e2e:seed && npm run e2e:publikasi    # regresi halaman Publikasi kosong + karya Embargo terkunci
npm run e2e:seed && npm run e2e:berkas        # Verifikasi Berkas KM: menu/halaman hanya Master + verifikator
```
```bash
npm run e2e:seed && node e2e/registrasi.js   # pendaftaran, verifikasi email, kirim ulang, batal daftar, atur ulang password, panel admin (24 langkah)
```
Emulator Auth menampung email sebagai kode oobCode (GET /emulator/v1/projects/bem-poltek/oobCodes), sehingga isi dan jumlah email bisa diperiksa. Setelah `firestore.rules` berubah, restart emulator.

Semuanya memakai server `e2e:serve` dengan **header produksi** (CSP ketat) sehingga pelanggaran CSP langsung terlihat. `crawl.js` menerima `AS=<akun>` (mis. `AS=v1`) untuk menjelajah sebagai peran lain dan melaporkan galat izin.

Tes unit (Jest, di akar proyek): `npm run test:ci`. Build uji memakai Vite: `REACT_APP_USE_EMULATORS=true REACT_APP_EMU_FIRESTORE_PORT=8090 BUILD_PATH=<folder> npm run build`.
