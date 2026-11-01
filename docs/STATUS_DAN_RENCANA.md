# Status Perbaikan & Sisa Pekerjaan

Diperbarui **24 Okt 2026**. Semua tahap yang direncanakan (D → 5 → 5B → 4B → 6) sudah dikerjakan, diuji, dan di-deploy ke `bem-poltek.web.app`. Dokumen ini jujur tentang apa yang **terbukti**, apa yang **belum bisa saya periksa**, dan apa yang **masih tugas pemilik situs**.

## 1. Yang sudah dikerjakan

| Tahap | Isi | Bukti |
|---|---|---|
| 0–3 (sebelumnya) | Kunci rahasia keluar dari klien, data pribadi SC dipisah, e-voting v2 murni-rules, CSP & header, stabilitas (listener, logout otomatis, ErrorBoundary) | rules, E2E, `docs/*` |
| **D, tayang** | Commit git, deploy hosting + rules, uji asap produksi | produksi: 21 rute publik 0 masalah (desktop & ponsel) |
| **Publikasi kosong** | Halaman `/publikasi` kosong karena cermin `repository_public` tidak pernah terisi untuk karya lama. Panel *Verifikasi Publikasi* kini menyembuhkan otomatis (tambah yang hilang, isi `updated_at`, buang salinan usang, tanpa membocorkan email/HP) | `tests/e2e/publikasi.js` 5/5 |
| **5 Ketahanan & kuota** | Handler error di **83** listener + banner pesan data; halaman panitia tak lagi macet di spinner (`useEventDoc`); modal info SC hanya bila ada isi & sekali per sesi; kalender SC hanya membaca ±1 bulan; batas baca Berita/Pengumuman; statistik admin pakai `count`; **120** `alert()/confirm()` → `notify()/confirmAsync()` | `tests/e2e/tahap5.js` 11/11 |
| **5B UI/UX & aksesibilitas** | Luapan ponsel `/berita` `/pengumuman` (akar: `flex-wrap` + `column`); panel admin ponsel (grafik Anggaran, editor Struktur, header Penanggalan, header ProkerDivisi yang rusak oleh CSS global); judul header admin dinamis; empty state; `aria-label` **124** tombol ikon; lazy-load **57** gambar; `maxLength` **236** input; target sentuh; ikon PWA benar; logo BRIN 320→51 kB; Toast bersama (14 salinan dihapus, jenis pesan ditebak) | crawl ponsel: **0 luapan**; target sentuh kecil 6–7 → 1 per halaman |
| **4B Kebersihan & CSP** | `style-src` **tanpa `'unsafe-inline'`** (lembar gaya bentukan + shim `createElement('style')` + `onclone` html2canvas; font via `<link>`; `react-hot-toast` dibuang); 65 berkas CSS dipindah ke `*.styles.js`, komponen ke `*.parts.jsx` (ProkerDivisi 2718→~1500 baris, VerifikasiInternal 1344→~700); `PasswordStrengthBar` disatukan (pesan "min 6" yang usang diperbaiki) | 80 rute **0 pelanggaran CSP**; drag-and-drop, unduh tiket, unduh PDF tetap berfungsi |
| **6 Privasi & infrastruktur** | Koleksi `users` hanya terbaca pemilik/admin/panitia (dulu semua akun login); `users_directory` (nama saja) untuk fitur pilih-anggota; logout lintas-tab (kiosk dikecualikan); jsPDF 4.2.1; CI GitHub Actions; skrip cadangan/pemulihan Firestore; **migrasi CRA → Vite 7** (build 2 mnt → 21 dtk); **TypeScript bertahap** (11 modul `utils` + `tsc` di CI); `npm audit` **69 → 4** | rules 189; E2E Tahap 6 5/5; PDF valid; piksel build Vite = CRA |

## 2. Hasil uji terbaru (kode saat ini)
- **Lint** 0 peringatan · **`tsc`** 0 galat · **Jest** 7 suite / **40** tes
- **Firestore Rules**: 75 + 33 + 48 + 33 = **189** skenario, 0 gagal
- **E2E (emulator, header produksi/CSP ketat)**: alur e-voting **61** langkah · Tahap 5 **11** · Tahap 6 **5** · Publikasi **5** · stabilitas **6** (S6: tepat satu reload otomatis lalu layar pemulihan) · penjelajah **80 rute**: sebagai Master, mahasiswa, dan panitia di build sebelum migrasi Vite; setelah migrasi sebagai Master (desktop, tanpa pelanggaran CSP) dan publik di produksi (desktop & ponsel)
- **Perbandingan piksel** CRA vs Vite: identik (≤0,006%) kecuali `/pinjam-sc` (1,1%, kalender bergantung tanggal)
- **Bundel utama** 198 kB brotli (233 gzip), `index.html` tanpa skrip/gaya inline

## 2b. Pembaruan 25 Okt 2026 (menjelang pemilihan)
- **Perbaikan kuota:** lonceng notifikasi dulu terpasang 3× (navbar + 2 di layout admin) dan langganannya dipasang ulang tiap parent render ulang (hingga 30 baca setiap kali). Kini satu langganan bersama (`src/utils/pengumumanFeed.ts`, 3 tes unit).
- **Aksesibilitas:** 3 tombol ikon terakhir diberi label (lihat-password di Profil, saklar Setting Rakor, tampilan kalender); hamburger admin 44×44 px; kotak centang admin 24 px; angka tanggal kalender SC ≥24 px.
- **Ditunda sampai SESUDAH pemilihan** (menyentuh kerangka layout yang juga dipakai panel KPU): menyatukan dua bilah atas panel admin.
- **Baca [`CHECKLIST_PEMILIHAN.md`](CHECKLIST_PEMILIHAN.md):** kuota Spark diperkirakan habis di kisaran 450–700 pemilih daring per hari; disarankan Blaze sementara dengan batas anggaran, dan *code freeze* mulai H-3.

## 2c. Pembaruan 31 Okt 2026: registrasi, verifikasi email, pengelolaan pengguna
- **Temuan:** 35 mahasiswa mendaftar dalam 30 menit dan tak satu pun terverifikasi (sejak Agustus 0 dari 37; sebelumnya ±91-95%). Penyebab pengiriman belum bisa dipastikan dari kode (CSP sudah dibuktikan bukan penyebab); kode lama membuat pendaftar buntu apa pun penyebabnya.
- **Dikerjakan:** formulir daftar bertaraf tinggi (validasi per kolom, saran salah-ketik email, syarat password), layar "Cek email" (kirim ulang berjeda, batas 5/jam, ganti alamat, batalkan & daftar ulang, otomatis berubah saat tautan diklik), pemulihan untuk email yang sudah terdaftar, halaman Login dengan kirim ulang, halaman tautan email `/auth/action` berbahasa Indonesia, Manajemen Pengguna (Pending benar, terbaru dulu, lencana, dialog hapus yang jujur), aturan Firestore pembatalan pendaftaran, skrip admin `auth-email-status.js` dan `auth-cleanup-unverified.js`.
- **Uji:** Jest 11 suite / 81 tes; rules 75+33+48+45 = **201**; E2E `registrasi.js` **24** langkah; regresi flow 61, tahap5 11, tahap6 5, tahap7 8, stabilitas 6, publikasi 5; skrip admin diuji di emulator.
- **Baca [`AKUN_DAN_VERIFIKASI_EMAIL.md`](AKUN_DAN_VERIFIKASI_EMAIL.md):** kebijakan, panduan Console (domain pengirim sendiri, authorized domains, template), uji sendiri, runbook.

## 2d. Audit keamanan 31 Okt 2026 (malam): login, daftar, lupa sandi, Manajemen Pengguna, e-voting
- **Temuan penting (diperbaiki di `firestore.rules`, menunggu deploy):** aturan `create` pada `users` tidak membatasi kolom selain `role`/`eventId`, sehingga akun baru bisa menanam `isVerifiedStudent:true` (lolos gerbang "mahasiswa disetujui" dan masuk daftar kandidat DPT tanpa persetujuan admin/KPU) serta `panitiaVotingEventIds`/`assignedEntityIds`/`kementerian`/`petugasRole`/`createdBy` lewat SDK langsung. Kini ditolak; `isVerifiedStudent:false` atau tanpa kolom itu (yang ditulis `Register.jsx`) tetap boleh. 9 skenario uji ditambahkan: rules **75+33+48+54 = 210**; sebelum perbaikan 7 skenario serangan lolos.
- **Perbaikan lain (lokal, menunggu deploy):** (a) halaman "Verifikasi User Lama" (`KelolaAdmin.jsx`) **dinonaktifkan**: menulis kolom `role` lama (tombol Setujui = `role:'admin'` = hak admin penuh di rules) dan error untuk akun modern; menu kini satu entri **Manajemen Pengguna** (`/admin/manajemen-pengguna`; alamat lama dialihkan); (b) pengaman peran di Manajemen Pengguna (`src/utils/roleSafety.ts`): memberi/mencabut jabatan tidak lagi menimpa peran **Master** dan **KPU** (`panitia`) dan jabatan `panitia_voting` tidak bisa dicabut dari situ; (c) Lupa Kata Sandi: email dirapikan, jeda 60 detik per alamat (jatah reset Spark hanya 150/hari), email tak terdaftar terlihat sama dengan yang terdaftar, label/aria, tahun hak cipta dinamis. Uji: Jest 85, e2e `registrasi.js` R15 (pengalihan + menu) dan R16 (lupa sandi).
- **Sisa risiko yang diketahui, TIDAK diubah menjelang pemilihan:** (1) DPT (nama/email/NIM) terbaca akun login non-anonim mana pun (lihat `EVOTING_V2.md`, "Batasan"); (2) provider *Anonymous* masih aktif padahal kode tidak memakainya; (3) entri `histori` bisa dikirim dengan `oleh`/`email` bebas oleh akun login mana pun (log audit bisa dipalsukan/dibanjiri; hanya admin yang membaca); (4) kerahasiaan suara level aplikasi, bukan kriptografis.
- **Sudah diperiksa dan aman:** login memberi pesan galat seragam; email belum terverifikasi ditolak sesudah sandi benar; admin tanpa jabatan ditolak; lupa sandi memberi pesan netral (tidak membocorkan keberadaan akun); koleksi sensitif (`users`, `voters`, `pemilihan_events`, `kiosk_tokens`, `submissions`, data LMS Poster, dll.) tertutup untuk tamu tanpa login; aturan suara: satu pemilih satu suara, +1 per batch atomik, slot aktif saja, token kiosk sekali pakai.

## 3. Yang masih menjadi tugas Anda (tidak bisa saya kerjakan)
1. **Fitur WhatsApp (Fonnte) dan tombol AI (Gemini) saat ini tidak berfungsi di produksi.** Sejak kunci dikeluarkan dari klien, keduanya butuh gateway Apps Script: pasang sesuai [`gas/README.md`](../gas/README.md), isi `REACT_APP_GAS_GATEWAY_URL` di `.env.local`, lalu build & deploy ulang.
2. **Putar (rotasi) kunci Gemini & Fonnte** yang pernah bocor, dan hapus berkas `env` di folder arsip.
3. **Halaman `/publikasi` masih kosong di produksi** (dicek 25 Okt 2026: `repository_public` berisi 0 dokumen) karena karya lama belum pernah disalin. Dua cara: (a) login sebagai Master dan buka *Verifikasi Publikasi* (penyalinan otomatis, banner hijau "Halaman publik disinkronkan: N karya ditampilkan"), atau (b) skrip `scripts/sync-publikasi.js` dengan kunci akun layanan ([BACKUP.md](BACKUP.md) menjelaskan membuat kuncinya): `node sync-publikasi.js` (simulasi) lalu `node sync-publikasi.js --yes`.
   Tambahan: **Masuk sebagai Master** lalu buka sekali: *Verifikasi Publikasi* (mengisi halaman `/publikasi`) dan *Manajemen Pengguna* (mengisi direktori nama). Tanpa itu halaman Publikasi tetap kosong dan daftar nama anggota di Program Kerja baru terisi saat tiap akun login.
4. **E-voting lama**: event yang dibuat sebelum model v2 harus di-upgrade lewat banner di *Pengaturan* agar bisa menerima suara.
5. **Peminjaman SC**: jalankan "Terbitkan Ulang Kode Tiket" bila masih ada booking lama.
6. **Cek situs LMS Poster** (memakai project Firebase yang sama): koleksi `users` kini terkunci. Menurut dokumentasinya, peserta hanya membaca dokumennya sendiri sehingga aman, tetapi saya tidak punya kodenya untuk menguji. Bila ada yang rusak, kembalikan aturan lama dari git (`git log -- firestore.rules`).
7. **App Check**: pantau dulu di Console, jangan *Enforce* sebelum LMS Poster ikut memakainya. Matikan provider **Anonymous**, batasi API key ke domain, aktifkan password policy di Authentication.
8. **Cadangan**: belum ada cadangan terjadwal. Buat kunci akun layanan dan jalankan skrip pertama kali ([`docs/BACKUP.md`](BACKUP.md)), idealnya sebelum perubahan rules berikutnya.
9. Hapus folder liar `C:\c` (±140 MB, sisa kekeliruan path saya saat uji; sistem memblokir saya menghapusnya).

## 4. Batasan & temuan yang sengaja tidak diubah
- `npm audit`: tersisa **4** temuan, semuanya `@grpc/grpc-js` di dalam paket `firebase` (jalur kode khusus Node, tidak dikirim ke browser). `firebase` sengaja dikunci 12.6.0 (versi lebih baru +60 kB gzip tanpa manfaat keamanan di browser).
- `style-src-attr 'unsafe-inline'` dan `blob:` di CSP tetap ada: yang pertama untuk atribut `style` dari pustaka/HTML, yang kedua hanya untuk cadangan browser lama (Safari < 16.4, Firefox < 101) yang tak mendukung lembar gaya bentukan. Elemen `<style>` inline sudah dilarang.
- **DPT** (daftar nama pemilih) masih berada di dokumen event dan terbaca pemilih terdaftar mana pun; koleksi `users` (NIM/email/HP) sudah terkunci, tetapi memisahkan DPT sepenuhnya butuh rancangan terpisah.
- `key={index}` pada 114 daftar: hampir semuanya daftar baca-saja atau input terkontrol (tak merusak data), tidak diubah.
- TypeScript baru mencakup 11 modul `utils`; berkas `.js/.jsx` belum diperiksa tipenya (`checkJs: false`). Migrasi komponen dilakukan bertahap.
- **Belum terlihat**: halaman dengan data produksi nyata (uji memakai database kosong/seed), serta gateway/WhatsApp/AI/unggah Drive/email (butuh kunci Anda).
- Jaringan pada mesin pengujian saya sangat fluktuatif (unduhan berkas yang sama 1,4 dtk ↔ 8,9 dtk), jadi angka kecepatan muat di produksi dari sana tidak bisa dijadikan patokan.

## 5. Menjalankan ulang pemeriksaan
`README.md` (perintah dasar) · `tests/README.md` (rules, alur e-voting, stabilitas, Tahap 5/6, penjelajah rute & banding piksel) · `docs/BACKUP.md`.
