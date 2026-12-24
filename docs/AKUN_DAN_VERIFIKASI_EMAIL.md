# Akun, Pendaftaran, dan Verifikasi Email

Dokumen ini menjelaskan: apa yang ditemukan pada 31 Okt 2026, bagaimana sistem pendaftaran bekerja sekarang, kebijakannya (dan alasannya menurut standar umum), langkah di **Firebase Console**, serta cara bertindak bila email tidak sampai.

## 1. Temuan 31 Okt 2026 (bukti, bukan dugaan)

Data dari Firebase Authentication (`firebase auth:export`, hanya dihitung; tidak ada email/hash yang disimpan):

| | Jumlah |
|---|---|
| Akun berpassword | 524 (446 terverifikasi, 78 belum) |
| Okt 2025 – Jan 2026 | ±91–95% pendaftar terverifikasi → **dulu email berfungsi** |
| Agustus – Oktober 2026 | **0 dari 37** terverifikasi |
| 31 Okt 2026, ±15.46–16.18 WIB | **35 pendaftar dalam 30 menit**, semua @gmail.com, 0 terverifikasi |
| Domain @polteknuklir.ac.id | 10 akun, 0 terverifikasi (email kampus sering menahan pesan otomatis) |
| Salah ketik domain (gmaul.com, poltek.nuklir.ac, …) | beberapa |

Yang **sudah diperiksa dan gugur**: CSP/header situs tidak merusak halaman verifikasi Firebase (halaman `bem-poltek.firebaseapp.com/__/auth/action` tidak membawa CSP kita).

Yang **tidak bisa dipastikan dari sini**: apakah email terkirim lalu masuk Spam, atau gagal dikirim. Pada kode lama, kegagalan kirim diam-diam tampil sebagai "Gagal mendaftar" padahal akun sudah dibuat, dan tidak ada tombol kirim ulang, sehingga pendaftar buntu apa pun penyebabnya. Kode baru **mencatat hasil kirim** di profil (`verifikasiEmail`) dan menampilkannya di Manajemen Pengguna (lencana "Email gagal dikirim"), jadi pendaftar berikutnya sudah bisa dibedakan.

Cara paling cepat memastikan penyebabnya: **uji sendiri** (bagian 5).

## 2. Cara kerja sekarang

**Pendaftaran** (`/register`)
1. Validasi per kolom (nama, NIM, prodi, email, password), pesan jelas di bawah kolom, fokus ke kolom salah pertama. Email dinormalkan (spasi/huruf besar dimaafkan) dan salah ketik domain disarankan ("Maksud Anda …@gmail.com?").
2. Akun dibuat, **nama diset** (supaya sapaan email tidak kosong), email verifikasi dikirim (dengan tautan balik ke `/login?verified=1`), lalu profil disimpan beserta **hasil pengiriman**. Pengiriman email yang gagal **tidak** menggagalkan pendaftaran.
3. Layar **"Cek email Anda"**: email disamarkan, langkah 1-2-3, tombol Buka Gmail, **Kirim ulang** (jeda 60 dtk), **Saya sudah klik tautannya**, **Salah alamat email?** (tautan dikirim ke alamat baru), **Batalkan pendaftaran & daftar ulang**. Layar otomatis berubah begitu tautan diklik (di ponsel/tab lain), lalu mengarah ke halaman Login dengan email terisi.
4. Selama menunggu, sesi hanya hidup di tab itu dan **diakhiri** begitu layar ditutup; Navbar memperlakukan akun belum terverifikasi sebagai belum masuk.

**Email sudah terdaftar** (alur daftar ulang)
| Keadaan akun lama | Yang terjadi |
|---|---|
| Sudah terverifikasi, profil ada | "Sudah terdaftar dan terverifikasi" + tautan Masuk / Lupa password |
| Sudah terverifikasi, **profil hilang** (mis. dihapus Master) | Profil **dipulihkan** dari isian + password yang sama, lalu ke Login (status persetujuan perlu diproses ulang admin) |
| Belum terverifikasi, password sama | **Dilanjutkan**: email dikirim ulang, layar "Cek email" |
| Belum terverifikasi, password beda | Ditolak. Bukti kepemilikan **lewat tautan atur ulang password** (hanya pemilik kotak masuk yang bisa). Ini juga mencegah orang mengunci email orang lain dengan mendaftar duluan |

**Login** (`/login`): bila email belum terverifikasi muncul **Kirim ulang email verifikasi** dan **Hapus pendaftaran ini & daftar ulang**; salah ketik domain disarankan; "Profil tidak ditemukan" kini berisi petunjuk.

**Admin/Master** (menu **Manajemen Pengguna**, `/admin/manajemen-pengguna`; alamat lama `/verifikasi-pengguna` dan `/kelola-admin` dialihkan ke sini, dan halaman "Verifikasi User Lama" **dinonaktifkan** 31 Okt 2026 karena menulis kolom `role` lama = hak admin penuh dan error untuk akun modern). Jabatan tidak bisa diberikan atau dicabut lewat halaman ini pada akun **Master** dan **KPU (panitia)**, supaya peran sistemnya tidak tertimpa; jabatan KPU diatur lewat menu Master E-Voting. Urutan terbaru dulu; tab **Pending (N)** = semua mahasiswa belum disetujui (dulu hanya yang mengisi catatan opsional); lencana "Belum disetujui", "Email gagal dikirim", ">7 hari"; teks bantuan; dialog hapus kini jujur (hanya profil yang terhapus, akun login tetap ada).

## 3. Kebijakan dan standar (jawaban atas pertanyaan "apakah ini standar?")

| Topik | Praktik umum (OWASP/NIST, situs besar) | Di sini |
|---|---|---|
| Verifikasi email | Wajib sebelum akun dipercaya | Wajib untuk login |
| Masa berlaku tautan | Singkat; kirim ulang bila kedaluwarsa | Ditentukan Firebase (**tidak didokumentasikan resmi**; sumber sekunder: ±3 hari). Tampilan tidak menyebut angka |
| Kirim ulang | Dibatasi (jeda + batas per jam) | Jeda 60 dtk, **maks. 5/jam** per alamat; setelah 3 kali muncul bantuan lanjutan |
| Email tak kunjung sampai | Beri jalan keluar (ganti alamat, hubungi admin) | Ganti alamat, batalkan & daftar ulang, kontak admin, skrip admin |
| Akun tak terverifikasi | **Kedaluwarsa dan dihapus otomatis** (umumnya 1-7 hari) | ±7 hari lewat `scripts/auth-cleanup-unverified.js` (lihat catatan) |
| Daftar ulang email yang sama | Akun lama **yang belum terverifikasi tidak boleh mengunci** email pemilik sah | Bukti kepemilikan via atur ulang password, atau batalkan sendiri, atau dibersihkan skrip |
| "Kunci per perangkat" | **Bukan** perlindungan nyata (data browser mudah dihapus). Perlindungan nyata di server: batas per IP, CAPTCHA/App Check, verifikasi email | Rem ringan per browser (**5 akun/jam**) untuk salah-klik; batas nyata: Firebase membatasi pembuatan akun **100/jam per IP**; App Check = langkah lanjutan |
| Enumerasi akun | Jangan membocorkan email mana yang terdaftar | Pesan "sudah terdaftar" tetap ada (perlu agar pengguna tahu harus Login); aktifkan *Email enumeration protection* di Console (bagian 4.7) |

**Catatan penting tentang penghapusan otomatis.** Paket Spark tidak punya Cloud Functions atau jadwal di server, jadi penghapusan "otomatis" dilakukan oleh skrip admin yang dijalankan berkala (bagian 6). Karena itu teks di situs berbunyi "dibersihkan berkala (±7 hari)", bukan "otomatis terhapus tepat 7 hari". Bila ingin benar-benar otomatis tanpa Anda menjalankan apa pun, pilihannya: jadwalkan skrip di Windows Task Scheduler (bagian 6), atau pindah ke Blaze + Cloud Functions terjadwal.

**Kebijakan yang dipakai** (ubah di `src/utils/emailVerification.ts`; skrip pembersih memakai `--days`):
`UNVERIFIED_RETENTION_DAYS = 7` · `RESEND_LIMIT_PER_HOUR = 5` · `ESCALATE_AFTER_SENDS = 3` · `REGISTER_LIMIT_PER_HOUR = 5` · jeda kirim ulang 60 dtk.

**Aturan Firestore baru** (`users`): mahasiswa yang **belum disetujui dan tanpa jabatan** boleh menghapus profilnya sendiri (untuk membatalkan pendaftaran). Mahasiswa yang sudah disetujui, pemegang jabatan, admin/master/panitia/petugas/peserta poster **tidak** bisa lewat jalur ini. 12 skenario uji ditambahkan (total rules: **201**).

## 4. Panduan Firebase Console (langkah demi langkah)

Buka https://console.firebase.google.com → proyek **bem-poltek** → **Build → Authentication**.

### 4.1 Authorized domains (wajib dicek)
**Settings → Authorized domains.** Pastikan ada: `bem-poltek.web.app` dan `bem-poltek.firebaseapp.com` (domain `bempolteknuklir.online` sudah tidak aktif, tidak perlu). Bila domain situs yang dipakai pendaftar tidak ada di sini, pengiriman dengan tautan balik ditolak. Kode kami otomatis mengulang tanpa tautan balik supaya email tetap terkirim, tetapi sebaiknya daftar ini lengkap.

### 4.2 Cek kuota dan penggunaan
**Usage** (di Authentication): lihat jumlah email verifikasi dan pendaftaran hari ini. Batas Spark: **1.000 email verifikasi/hari**, **150 reset password/hari**, **100 akun baru/jam per IP** ([sumber](https://firebase.google.com/docs/auth/limits)). Pendaftaran 35 orang dalam 30 menit **tidak** melewati batas itu.

### 4.3 Template email verifikasi
**Templates → Email address verification** (ikon pensil):
- *Sender name* `BEM Poltek Nuklir`, *Subject* sudah Indonesia. Bagus.
- **Isi pesan TERKUNCI** (dikonfirmasi 31 Okt 2026: Console menulis *"To help prevent spam, the message can't be edited on this email template"*; menurut [panduan Firebase](https://support.google.com/firebase/answer/7000714) hanya pesan reset password yang boleh diubah). Yang bisa diubah: *Sender name*, bagian depan alamat *From*, *Reply to*, *Subject*. Teks `…action?mode=action&oobCode=code` di pratinjau hanyalah **contoh** untuk `%LINK%`; email sungguhan berisi tautan asli. Isinya berbahasa Inggris dan halaman konfirmasi Google juga berbahasa Inggris; layar "Cek email" kami menjelaskan hal itu.
- **Reply to** `bem@polteknuklir.ac.id`: pastikan kotak itu benar-benar ada, karena pendaftar bisa membalas ke sana.
- *Nama pengirim di aplikasi:* petunjuk di layar "Cek email" menyebut pengirim **BEM Poltek Nuklir** dan subjek **Konfirmasi Pendaftaran Akun Website BEM Poltek Nuklir**; jangan diubah tanpa menyesuaikan teks itu.
- *Bahasa isi:* Firebase memakai bahasa yang dipilih di Console bila aplikasi tidak menetapkan bahasa; apakah Console proyek ini menyediakan pilihan Indonesia **belum diverifikasi**. Bila diganti, nama pengirim/subjek mungkin tersimpan per bahasa dan harus diisi ulang. Urusan sesudah pemilihan.

### 4.4 Template reset password: tiga perbaikan kecil
Template Anda sudah bagus. Ubah hanya ini:
1. **From** (bagian depan alamat): `Reset_Password` → `reset` (huruf kecil, tanpa garis bawah; lebih aman terhadap penyaring spam). Domain di belakangnya mengikuti pengaturan domain pengirim (bagian 4.5).
2. **Logo**: `https://pbs.twimg.com/profile_images/…jpg` (CDN Twitter/X, sering memblokir pemakaian di email dan bisa kedaluwarsa) → logo yang sama dari situs: `https://bem-poltek.web.app/logo-bempoltek2.png` (versi terang untuk latar gelap; berbentuk lebar, jadi ganti juga gaya `.header img` menjadi `width:260px; max-width:80%; height:auto` tanpa `border-radius`/`border`, dan beri atribut `width="260"` pada tag gambarnya).
3. Footer `© 2025` → `© 2026`.
4. **Tautan "Website"** di footer: `https://bempolteknuklir.online/` (**domain mati**, tautannya rusak) → `https://bem-poltek.web.app/`.
5. *Sender name* disamakan dengan email verifikasi (`BEM Poltek Nuklir`) agar nama pengirim konsisten di kotak masuk.
6. Opsional: tambahkan baris tautan cadangan sebelum `<p class="security-note">`: `<p style="font-size:13px;color:#888;word-break:break-all;">Jika tombol tidak berfungsi, salin alamat ini ke browser Anda:<br>%LINK%<br>Tautan hanya dapat dipakai satu kali.</p>`.

Simpan perubahan template bisa saja ditolak Console dengan `EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED` (lihat 4.6); bila itu terjadi, tinggalkan.

### 4.5 Domain pengirim sendiri: `bempolteknuklir.site` (dibeli 31 Okt 2026, DNS di Hostinger)
**Keadaan 31 Okt 2026 malam:** domain sudah terhubung ke Firebase Hosting (A `199.36.158.100` + TXT `hosting-site=bem-poltek`, sertifikat terbit, `https://bempolteknuklir.site/` dan `/__/auth/action` terlayani), masuk *Authorized domains*, dan seluruh rekor pengirim email (TXT `firebase=bem-poltek`, SPF `include:_spf.firebasemail.com`, CNAME `firebase1/firebase2._domainkey`) terbaca publik; Console menampilkan **Verification complete**. Selama tombol **Apply Custom Domain** belum diklik, email tetap dikirim dari alamat bawaan `…@bem-poltek.firebaseapp.com`. Alamat resmi situs untuk pemilih tetap `bem-poltek.web.app`. Catatan: informasi domain pengirim berlaku untuk **seluruh proyek** (semua template), bukan per template; yang per template hanya bagian depan alamat (`verifikasi`, `reset`).

Yang masih perlu: tambahkan `www.bempolteknuklir.site` di Hosting sebagai pengalihan (saat ini `www` tidak punya sertifikat sendiri sehingga memunculkan peringatan sertifikat), rekor DMARC (TXT `_dmarc` = `v=DMARC1; p=none;`), serta perpanjangan otomatis, autentikasi dua langkah, dan kunci domain di Hostinger.

Langkah umum (sudah dijalankan di atas) ([dokumentasi resmi](https://firebase.google.com/docs/auth/email-custom-domain)): **Templates** → ikon pensil → **customize domain** → isi domain → tambahkan record **TXT dan CNAME** yang ditampilkan di pengelola DNS (hanya satu record SPF `v=spf1…` per domain; gabungkan bila sudah ada) → tunggu **sampai 24 jam** sampai tanda hijau *Verification complete* → **Apply Custom Domain** → ubah *From* ke alamat di domain itu.

**Selama memakai alamat bawaan, kurangi risiko Spam dengan:**
1. Umumkan (WhatsApp/Instagram) sebelum gelombang pendaftaran: "pakai Gmail pribadi, cek folder **Spam/Promosi**, cari kata *BEM Poltek*; bila ada di Spam tekan **Bukan spam**".
2. Layar pendaftaran sudah menampilkan petunjuk itu dan tombol **Kirim ulang**; jangan menyuruh mahasiswa mendaftar berkali-kali.
3. Saat mendesak: skrip `auth-email-status.js --links` (kirim tautan lewat WhatsApp) atau `--verify` (bagian 6).
4. Hindari email kampus (@polteknuklir.ac.id): di data, 10 akun berdomain itu tak ada yang terverifikasi.

### 4.6 Alamat tautan di email → halaman situs sendiri: TIDAK BISA di proyek ini
Tautan di email menuju halaman bawaan Google (`…firebaseapp.com/__/auth/action`, berbahasa Inggris, tampilannya tidak bisa diubah). Situs ini punya halaman sendiri (`/auth/action`, berbahasa Indonesia, pesan "tautan sudah dipakai" yang jelas) dan sudah teruji di emulator, **tetapi Console menolak menyimpannya**: mengisi *customize action URL* dengan `https://bempolteknuklir.site/auth/action` (domain sudah terhubung dan diizinkan) dijawab API dengan `400 INVALID_ARGUMENT: EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED` (terlihat di DevTools → Network → Response; Console sendiri hanya menulis "An error occurred updating action URL"). Itu berarti pengaturan email proyek **dikunci oleh Google** (kondisi persisnya tidak terdokumentasi) dan bukan masalah domain. Jangan dicoba berulang. Pertanyakan syarat pembukaan kuncinya lewat form *Email delivery help* di dukungan Firebase sesudah pemilihan.

### 4.7 Settings lain yang dianjurkan
- **Settings → User actions → Email enumeration protection**: aktif.
- **Settings → Password policy**: minimal 8, wajib huruf + angka (selaras dengan situs).
- **Sign-in method**: *Email/Password* harus aktif. Penyedia *Anonymous* hanya dimatikan bila Anda yakin kios/TPS e-voting tidak memakainya (lihat `CHECKLIST_PEMILIHAN.md`); jangan diubah menjelang pemilihan.
- **App Check**: jangan di-*enforce* sampai situs LMS Poster juga memakainya (lihat `KEAMANAN_TAHAP2.md`).

## 5. Uji sendiri (5 menit) untuk mengetahui apakah email sampai

1. Buka situs di jendela *incognito*, daftar dengan **Gmail Anda sendiri** (boleh `namaanda+uji1@gmail.com`).
2. Catat jam. Lihat **Kotak Masuk, Spam, Promosi, Pembaruan** (cari `verifikasi` atau `BEM`).
3. Bila ada di Spam: buka email → *Laporkan bukan spam*. Itu menandakan masalahnya **reputasi pengirim bawaan**: terapkan mitigasi di 4.5 (umumkan cek Spam, domain pengirim sendiri bila memungkinkan).
4. Bila ada: buka email → ⋮ → **Tampilkan asli** → lihat `SPF`, `DKIM`, `DMARC` harus **PASS**.
5. Bila **tidak ada di mana pun** dalam 10 menit: lihat di Manajemen Pengguna apakah profil memuat "Email gagal dikirim" (kode error tercatat), dan cek 4.1 dan 4.2.
6. Setelah selesai, hapus akun ujinya: halaman Login → masukkan email+password → **Hapus pendaftaran ini & daftar ulang**.

## 6. Operasional (skrip admin)

Prasyarat: `cd scripts && npm install`, kunci akun layanan di luar repo (`docs/BACKUP.md`), lalu di PowerShell `$env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"`.

| Tujuan | Perintah |
|---|---|
| Ringkasan: berapa belum terverifikasi, per hari, per domain | `node auth-email-status.js` |
| Daftar yang belum terverifikasi sejak tanggal | `node auth-email-status.js --list --since=2026-10-31` |
| **Cetak tautan verifikasi** untuk dikirim lewat WhatsApp (kunci: kirim hanya ke pemiliknya) | `node auth-email-status.js --links --since=2026-10-31` |
| Tandai terverifikasi tanpa tautan (jalur terakhir; **cocokkan NIM/KTM dulu**) | `node auth-email-status.js --verify=a@gmail.com,b@gmail.com --yes` |
| Bersihkan akun tak terverifikasi > 7 hari: **simulasi** | `node auth-cleanup-unverified.js` |
| Bersihkan sungguhan | `node auth-cleanup-unverified.js --yes` |

Pembersih **tidak menyentuh**: email terverifikasi, mahasiswa yang sudah disetujui, pemegang jabatan, peran selain mahasiswa, akun tanpa email (kios/anonim). Ada pengaman `--max=200`. Jalankan simulasi dulu beberapa minggu dan cadangkan data sebelum `--yes`.

Penjadwalan mingguan (opsional, Windows; ganti path):
```
schtasks /create /tn "BEM bersihkan akun" /sc weekly /d SUN /st 03:00 /tr "cmd /c cd /d C:\...\bem-poltek\scripts && set GOOGLE_APPLICATION_CREDENTIALS=C:\aman\bem-poltek-sa.json && node auth-cleanup-unverified.js --yes >> cleanup.log 2>&1"
```
(Komputer harus menyala pada jam itu. Disarankan baru dijadwalkan setelah beberapa kali simulasi manual terlihat benar.)

**Runbook "email tidak sampai ke banyak orang"**
1. `node auth-email-status.js` → seberapa parah. 2. Uji sendiri (bagian 5) → Spam atau tidak terkirim. 3. Beri tahu mahasiswa: Login → **Kirim ulang**, cek Spam, atau pakai Gmail pribadi. 4. Mendesak (mis. hari pemilihan): `--links` lalu kirim tautan lewat WhatsApp ke pemiliknya, atau `--verify` setelah mencocokkan NIM. 5. Perbaikan permanen (bila memungkinkan): domain pengirim sendiri, 4.5.

### Antrean hapus akun login (sejak 23 Des 2026)

Menghapus pengguna di **Manajemen Pengguna** menghapus profilnya (`users`, `users_directory`) dan mencatat akunnya di koleksi
`auth_cleanup_queue` (hanya Master yang boleh membaca/menulis; lihat `firestore.rules`). Akun login di Firebase Authentication tidak bisa
dihapus dari browser dan paket Spark tidak punya Cloud Functions, jadi skrip admin yang menghapusnya:

| Perintah (folder `scripts`) | Fungsi |
|---|---|
| `node auth-process-delete-queue.js` | **Simulasi**: tampilkan isi antrean dan yang akan dilakukan |
| `node auth-process-delete-queue.js --yes` | Hapus sungguhan |

Pengaman: akun yang profilnya **ada lagi** (orangnya mendaftar ulang) tidak dihapus, hanya entri antreannya dibuang; `--max=200`
menolak antrean yang tidak wajar besar. Uji: `npm run test:queue`. Aturan Firestore baru harus di-deploy (`firestore:rules`) agar
halaman bisa menulis ke antrean; sebelum itu penghapusan profil tetap berjalan, hanya tanpa pencatatan antrean.

## 7. Pemecahan masalah

| Gejala | Penyebab umum | Tindakan |
|---|---|---|
| "Email sudah terdaftar" saat daftar | Akun lama ada | Ikuti petunjuk di layar (masuk / atur ulang password / batalkan) |
| "Profil akun ini tidak ditemukan" saat login | Profil dihapus Master, pendaftaran terputus | Daftar ulang dengan email+password yang sama (profil dipulihkan) |
| Tautan "sudah dipakai atau kedaluwarsa" padahal belum diklik | Pemindai email (antivirus/kampus) mengklik lebih dulu | Coba **Masuk**; bila gagal, Kirim ulang |
| "Batas kirim ulang tercapai" | 5 kiriman/jam | Tunggu atau hubungi admin (`--links`) |
| Master menghapus pengguna tetapi email masih "terpakai" | Hanya profil yang terhapus; akun login menunggu di antrean `auth_cleanup_queue` | Jalankan `node auth-process-delete-queue.js --yes` (folder `scripts`), atau hapus manual di Console → Authentication |
