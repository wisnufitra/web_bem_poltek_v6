# Dwibahasa (Indonesia + Inggris)

Status: **fondasi selesai dan teruji (1 Nov 2026)**; halaman diterjemahkan bertahap (lihat bagian Peta peluncuran). Bahasa Indonesia tetap bahasa bawaan dan sumber.

## Cara kerja
- `src/i18n/translate.js`: fungsi murni (`translate`, `interpolate`, `formatDate`, `normalizeLang`). Kunci yang belum ada di Inggris **jatuh ke Indonesia** (tidak pernah kosong), kunci tak dikenal tampil sebagai kuncinya supaya ketahuan.
- `src/i18n/I18nProvider.jsx`: penyedia + hook `useI18n()` yang memberi `{ lang, setLang, t, formatDate, formatNumber }`. Pilihan disimpan di `localStorage` (`bem:lang`), `<html lang>` ikut berubah (pembaca layar, penerjemah browser, mesin pencari). Di luar penyedia (mis. uji komponen) semuanya tetap Indonesia.
- `src/components/LanguageSwitcher.jsx`: tombol **ID | EN** (dipasang di Navbar desktop dan menu geser HP), tombol sungguhan dengan `aria-pressed` dan nama bahasa lengkap sebagai `aria-label`.
- Kamus **per modul**: `src/i18n/locales/id/<modul>.js` dan `.../en/<modul>.js`, didaftarkan di `src/i18n/dictionaries.js`. Satu modul per halaman/area supaya beberapa orang bisa bekerja bersamaan tanpa bentrok.

## Cara menerjemahkan sebuah halaman
1. `const { t, formatDate } = useI18n();` dari `src/i18n/I18nProvider`.
2. Pindahkan setiap teks tampil ke kamus: `t('modul.kunci')`, dengan nilai `t('modul.kunci', { n: 3 })` untuk `{n}`. **Teks Indonesia di kamus harus identik** dengan yang tadinya tertanam (uji e2e dan pengguna bergantung padanya).
3. Atribut yang terlihat pengguna ikut: `aria-label`, `placeholder`, `title`, `alt`.
4. Tanggal lewat `formatDate(nilai, opsi)` (format mengikuti bahasa).
5. Buat modul di dua bahasa, daftarkan di `dictionaries.js`, lalu jalankan `npx jest src/i18n`: uji menjaga kunci Indonesia dan Inggris identik, tidak ada nilai kosong, penanda `{nilai}` sama, setiap modul terdaftar di dua bahasa, dan tidak ada kunci yang saling menimpa.

## Pedoman bahasa Inggris
Alami dan sopan (gaya Inggris/netral), bukan terjemahan kata per kata. Nama diri tetap (BEM, KM, Poltek Nuklir, HIMA, UKM, DPM, KPU, TPS). "KM" (Keluarga Mahasiswa) = *student community/body*. Hindari pluralisasi rumit: pakai bentuk netral atau dua kunci.

## Yang sengaja TIDAK diterjemahkan
- **Konten dinamis dari basis data** (berita, pengumuman, nama kegiatan, profil organisasi): tampil dalam bahasa penulisnya. Bila kelak dibutuhkan, tambahkan kolom `judul_en`/`isi_en` opsional dan pilih berdasarkan `lang` dengan jatuh ke Indonesia.
- **Panel admin/Master** (Manajemen Pengguna, RKT, dsb.): alat internal berbahasa Indonesia.
- Pesan galat teknis dari Firebase (hanya dipetakan ke pesan ramah bila ada).
- Email dari Firebase (isi terkunci oleh Google; lihat `AKUN_DAN_VERIFIKASI_EMAIL.md`).

## Peta peluncuran
| Tahap | Cakupan | Status |
|---|---|---|
| 0 | Fondasi: inti, penyedia, pengalih, kamus umum, uji | selesai |
| 1a | Navbar, Footer, 404, Pengumuman + lonceng | selesai |
| 1b | Beranda, Struktur, Layanan, Berita, Dokumen, Tentang, Terms, Kalender, Organisasi | selesai di kode (uji browser: putaran final3) |
| 1c | Keterbukaan informasi, Pinjam SC, Layanan berkas, Publikasi (kecuali FAQ bawaan Bantuan; KaryaSaya dan PublikasiSubmit ada di tahap 3a) | selesai di kode (uji browser: putaran final3) |
| 2 | Login, Daftar, Lupa Sandi, Cek Email, halaman tautan email (`/auth/action`) | selesai di kode (uji browser: putaran final4, `bahasa-auth.js`) |
| 2b | Halaman publik Cara Memilih (`vote`) | selesai |
| 3a | Area mahasiswa setelah login: kerangka panel (sidebar, header, layar status akun), Profil Saya, Ringkasan (bagian mahasiswa), Daftar Pemilihan, Bilik Utama Saya, Hasil Pemilihan, Ajukan Pemilihan, Karya Tulis Saya, Upload Karya (modul `panel`, `voter`, `karya`) | selesai di kode (uji browser: `bahasa-panel.js`) |
| 3b | Bilik Suara, Login Petugas Bilik, Registrasi TPS, panel KPU/Panitia | BELUM: jalur yang mencatat suara; kerjakan sesudah pemilihan atau dengan persetujuan eksplisit setelah uji alur memilih hijau |
| 4 | Panel admin | tidak direncanakan (internal) |

## Uji
- Unit: `npx jest src/i18n` (kelengkapan kamus, interpolasi, fallback, format tanggal, penyedia, pengalih).
- Browser: `node tests/e2e/bahasa.js` (menu, footer, `lang`, penyimpanan pilihan, Pengumuman, 404, HP).

## Konvensi tambahan dari fase 2 (halaman autentikasi)
- **Pesan di state disimpan sebagai rujukan kamus**, bukan teks: `msg('auth.err.badCredentials')` atau `msg('auth.x', { n: 3 })`, lalu `renderMsg(t, pesan)` saat render (`src/utils/authMessages.js`). Dengan begitu menekan ID/EN saat galat/jeda sedang tampil ikut mengganti bahasanya, tanpa mengosongkan isian atau memicu ulang efek. Teks mentah (string) tetap didukung.
- Lama tunggu: `waitSeconds(detik)` di `vars`, diformat "45 detik"/"45 seconds" saat render (`formatWaitT`).
- Teks dengan tautan/tebal di tengah kalimat: tandai `[[nama]]isi[[/nama]]` di kamus dan gunakan `rich(teks, { nama: <Link .../> })` (`src/utils/richText.jsx`). Penanda tidak tampil di layar.
- Util validasi/galat punya dua jalur: yang lama tetap mengembalikan teks Indonesia (dipakai uji Jest dan pemakai lain), yang baru (`...Key`/`...T`) mengembalikan kunci kamus. Teks Indonesia kedua jalur berasal dari satu kamus.
- `confirmAsync` untuk tindakan berbahaya wajib memberi `danger: true` eksplisit (deteksi regex kata Indonesia tidak berlaku di Inggris).
- `noticeMessage` dari `App.jsx` (keluar otomatis 15 menit, keluar dari tab lain) masih string Indonesia yang dicocokkan persis oleh `Login` ke kunci `auth.notice.idle`/`auth.notice.otherTab`; bila teks itu diubah di `App.jsx`, ubah juga pencocokan di `Login` atau kirim sebagai `{key}`.
- Subjek e-mail verifikasi Firebase tetap Indonesia di kedua bahasa (isi e-mail dikunci Google).
