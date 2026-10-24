# Status Perbaikan & Rencana Lanjutan

Diperiksa ulang pada 24 Okt 2026 dengan cara yang bisa diulang: build produksi, lint, tes unit, uji rules, alur e-voting di browser nyata (emulator), dan **penjelajah rute** (`tests/e2e/crawl.js`) yang membuka 80 rute (36 publik + 44 admin) di layar desktop (1280 px) dan ponsel (390 px), mencatat pelanggaran CSP, error halaman, layar putih, teks "memuat" yang macet, luapan horizontal, gambar rusak, tombol tanpa label, dan target sentuh kecil.

> **PENTING: belum ada satu pun perbaikan yang tayang.** Semua ada di folder proyek (belum di-commit, belum di-deploy). Situs publik `bem-poltek.web.app` masih menjalankan kode awal, termasuk kebocoran kunci dan rules lama. Deploy adalah langkah pertama (lihat Tahap D di bawah).

## 1. Sudah diperbaiki dan diuji

| Tahap | Isi | Bukti |
|---|---|---|
| 0 Darurat | Token Fonnte & kunci Gemini dikeluarkan dari kode klien → gateway Apps Script (verifikasi ID token Firebase, peran, batas laju). Rantai data pribadi peminjaman SC dipisah (`peminjamanSC` privat, `peminjamanSC_public` tanpa PII, kode tiket acak). `.gitignore`, `.env.example`; berkas rahasia diarsipkan | rules 156 skenario |
| 1 E-voting | Model v2 murni-rules: 1 suara per pemilih secara atomik, DPT, hitung suara slot tetap, token kiosk sekali pakai, petugas = akun Firebase Auth nyata (tanpa hash di dokumen) | rules + E2E A–H |
| 2 Keamanan | CSP & header keamanan, service worker aman, DOMPurify, `safeHref`, App Check (siap, belum aktif), kebijakan password, rules koleksi `histori`/`pemilihan_requests`/`poster_*` | CSP 18 rute, 0 pelanggaran |
| 3 Stabilitas | Kebocoran listener `AdminLayout`, logout otomatis ditulis ulang, ErrorBoundary + pemulihan ChunkLoadError, crash Safari lama, bug tanggal UTC/WIB, `console.log` produksi | E2E S1–S6, unit |
| Bug khusus | Persetujuan Master tidak bisa diklik (overlay `ConfirmDialog`), KPU salah arah setelah login, pelacakan & alasan penolakan pengajuan, hasil seri, label terpotong, dll. (`docs/ALUR_EVOTING_AUDIT.md`) | tes regresi + E2E |
| 4 Kebersihan (bagian 1) | 7 file kode mati + 5 aset tak terpakai (±2,4 MB) diarsipkan; **143 peringatan ESLint → 0**; 4 dependensi tak terpakai dibuang; bug nyata yang ikut ketemu (di bawah) | build "Compiled successfully", bundle utama 238 kB tetap |

Bug nyata yang ditemukan lewat pembersihan lint (bukan sekadar kosmetik):
- `ProkerDivisi`: kunci style `emptyState` ganda, yang kedua menimpa yang pertama → kartu "Tidak Ada Kegiatan" tampil seperti teks chat. Dipisah (`chatEmpty`).
- `KelolaBerita`: tombol AI (Rapikan Teks/Ide Judul/Ringkasan WA) bisa diklik berulang saat menunggu; sekarang dinonaktifkan + label "Memproses…".
- `AdminDokumen`: kategori default dibaca dari state basi di dalam callback listener; sekarang memakai bentuk fungsional.
- `FormPeminjamanSC`: efek cek ketersediaan membaca `formData` utuh; dependensinya dirapikan.
- `AdminStruktur` (alat pembersih NIM publik): penghitung di dalam closure dalam loop → dihitung eksplisit.
- Logout seluler `Navbar` memakai `href="#"`; sekarang `href="/login"`.

Hasil uji terbaru (kode saat ini): lint 0 · build OK · Jest 4 suite/12 tes · alur e-voting **A–H 60/60** · stabilitas **S1–S6 6/6** · penjelajah rute 80 rute, **0 crash, 0 layar putih, 0 pelanggaran CSP**. (Uji rules tidak dijalankan ulang hari ini karena `firestore.rules` tidak berubah sejak 156/156 lulus.)

## 2. Belum diperbaiki (temuan, urut prioritas)

### A. Fungsi yang macet / rapuh
| # | Temuan | Bukti | Dampak |
|---|---|---|---|
| A1 | Halaman panitia e-voting **macet di spinner selamanya** bila event tidak ditemukan atau izin dicabut: Ringkasan ("Menginisialisasi Pusat Kendali…"), Pengaturan ("Memuat konfigurasi…"), Kandidat ("Mengambil data kandidat…") | crawl (desktop & ponsel), kode `PanitiaRingkasan.jsx:74` | Tautan lama/panitia yang dicabut mengira situs rusak |
| A2 | **83 dari 105** `onSnapshot` tanpa handler error | pemindai statis | Izin ditolak/offline → spinner abadi atau layar kosong |
| A3 | Modal "Informasi Peminjaman" di `/pinjam-sc` **muncul di setiap kunjungan dan kosong** bila konfigurasi info belum diisi | crawl + `FormPeminjamanSC.js:135` | Kesan pertama pemohon publik rusak |
| A4 | **16 berkas** memakai `getDocs` tanpa `limit()` | pemindai | Kuota Spark 50 rb baca/hari cepat habis saat data bertambah |
| A5 | `broadcastAuthChange` tidak pernah dipanggil | kode | Login/logout antar-tab tidak sinkron (sengaja belum diaktifkan, perlu desain agar layar kiosk aman) |
| A6 | Koleksi `users` terbaca semua akun login (nama, NIM, email) → DPT bukan rahasia | rules | Privasi mahasiswa; butuh pola publik/privat seperti `peminjamanSC_public` |
| A7 | `jspdf` 3.x: advisory critical di `npm audit` | audit | Perlu jsPDF 4 (API berubah) |
| A8 | App Check belum ditegakkan; `lms-poster` memakai project Firebase yang sama | dok Tahap 2 | Bot bisa memanggil Firestore langsung |

### B. UI / UX
| # | Temuan | Bukti |
|---|---|---|
| B1 | Ponsel: `/berita` meluap **+145 px**, `/pengumuman` **+86 px** (deret chip filter melebihi lebar layar) | crawl 390 px |
| B2 | Panel admin di ponsel: kartu grafik Anggaran **terpotong di sisi kanan**; header `program-divisi` menumpuk vertikal (hamburger, judul, lonceng); dua bilah atas (navbar publik + header admin) memakan ±150 px layar | tangkapan layar |
| B3 | Judul header admin **selalu "Dashboard"** di setiap halaman | tangkapan layar |
| B4 | Keadaan kosong di Anggaran: ikon besar hitam & teks polos (tidak terstyle) | tangkapan layar |
| B5 | **129** `alert()`/`confirm()` (84 + 35) menggantikan toast/dialog | pemindai |
| B6 | Aksesibilitas: tombol ikon tanpa label di **hampir semua halaman** (hamburger/lonceng), 6–7 target sentuh <30 px per halaman (**43** di `/pinjam-sc`), 4 `<img>` tanpa `alt`, hanya 12 `aria-`/`role`, 309 dari 310 input tanpa `maxLength`, 6 `onKeyPress` (usang) | crawl + pemindai |
| B7 | Performa gambar: **72 dari 73** `<img>` tanpa `loading="lazy"`; `logo-brin.png` 320 kB | pemindai |
| B8 | Ikon PWA 192 & 512 menunjuk berkas yang sama | `manifest.json` |

### C. Kualitas kode
| # | Temuan |
|---|---|
| C1 | CSP masih `style-src 'unsafe-inline'`: **75** `<style>` di JSX (51 berkas) + ±25 modul yang menyuntik `<style>` lewat `document.createElement` |
| C2 | 15 berkas >800 baris (terbesar `ProkerDivisi` 2718, `VerifikasiEksternal` 1688, `AdminPublikasi` 1628) |
| C3 | 114 pemakaian `key={index}` pada daftar yang bisa berubah urutan |
| C4 | `PasswordStrengthBar` ditulis dua kali (Register, AdminProfil) |

### D. Belum bisa saya verifikasi
Halaman dengan data nyata (uji memakai database kosong, jadi tabel/grafik berisi belum dilihat), gateway Apps Script & Fonnte/Gemini (butuh kunci Anda), unggah Drive (skrip upload tidak ada di repo), pengiriman email, App Check sungguhan.

### E. Tindakan Anda (tidak bisa saya kerjakan dari sini)
1. **Deploy**: `npm run build` lalu `firebase deploy --only hosting,firestore:rules --project bem-poltek` (hosting + rules bersamaan), dari akun pemilik project.
2. Putar (rotasi) kunci Gemini & Fonnte yang pernah bocor; hapus berkas `env` di arsip.
3. Pasang gateway Apps Script (`gas/README.md`) dan isi `.env.local`.
4. Jalankan "Terbitkan Ulang Kode Tiket" (SC) dan tombol upgrade untuk event e-voting lama.
5. App Check: pantau dulu, jangan *Enforce* sebelum `lms-poster` ikut memakainya; matikan provider Anonymous; batasi API key ke domain.
6. `git commit` (repo masih tanpa commit pertama).

## 3. Rencana tahap berikutnya

| Tahap | Isi | Ukuran |
|---|---|---|
| **D — Tayang** | Commit, build, deploy hosting+rules, langkah E1–E6, uji asap di produksi | kecil, **paling mendesak** |
| **5 — Ketahanan & kuota** | A1 (state "tidak ditemukan/akses ditolak" di semua halaman panitia), A2 (handler error + pesan di 83 listener, dikerjakan per halaman), A3 (modal info hanya bila ada isi), A4 (`limit()`/paginasi), B5 (alert→toast per halaman) | sedang |
| **5B — UI/UX & aksesibilitas** | B1–B4 (luapan ponsel, grafik terpotong, header admin menumpuk, judul halaman admin dinamis, empty state), B6 (label tombol ikon, target sentuh ≥40 px, alt, aria), B7 (lazy-load + kompres logo), B8 (ikon PWA) | sedang |
| **4B — Kebersihan lanjutan** | C1 (komponen `InlineCss` berbasis CSSOM agar CSP bisa menghapus `'unsafe-inline'`; sudah ada alat uji `crawl.js` + `shotdiff.js` untuk membuktikan tampilan tidak berubah), C2 (pecah 5 berkas terbesar), C3, C4 | besar, berisiko visual → wajib lewat `shotdiff` |
| **6 — Privasi & infrastruktur** | A5, A6 (kunci `users` + tampilan publik terbatas), A7 (jsPDF 4), CI (lint+tes+build), migrasi CRA→Vite, TypeScript bertahap, cadangan Firestore terjadwal | besar |

Urutan yang saya sarankan: **D → 5 → 5B → 4B → 6**. Alasan: D membuat semua perbaikan keamanan benar-benar melindungi; 5 dan 5B menyentuh hal yang paling sering terlihat pengguna; 4B paling berisiko sehingga dikerjakan terakhir dengan alat banding tangkapan layar.

## 4. Menjalankan ulang pemeriksaan hari ini
`tests/README.md` bagian 4: `npm run e2e:crawl` (semua rute, desktop) dan `VIEWPORT=390x844 npm run e2e:crawl` (ponsel); `npm run e2e:shotdiff -- shots_a shots_b` membandingkan dua jalannya.
