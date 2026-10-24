# DOKUMENTASI SISTEM LMS POSTER 2026
## Sub-Website Resmi OSPEK Politeknik Teknologi Nuklir Indonesia

> **Tujuan dokumen ini:** Memberikan gambaran menyeluruh tentang sistem LMS POSTER kepada tim pengembang website utama BEM Poltek, sehingga integrasi, peningkatan, dan kolaborasi antar sistem dapat dilakukan secara maksimal dan terstruktur.

---

## DAFTAR ISI

1. [Gambaran Umum](#1-gambaran-umum)
2. [Tech Stack](#2-tech-stack)
3. [Sistem Role & Autentikasi](#3-sistem-role--autentikasi)
4. [Struktur URL Lengkap](#4-struktur-url-lengkap)
5. [Database Firestore — Semua Collection](#5-database-firestore--semua-collection)
6. [Fitur Per Role (Lengkap)](#6-fitur-per-role-lengkap)
7. [Algoritma Penting](#7-algoritma-penting)
8. [Perbandingan dengan Website Utama](#8-perbandingan-dengan-website-utama)
9. [Titik Integrasi yang Disarankan](#9-titik-integrasi-yang-disarankan)
10. [Rekomendasi Peningkatan](#10-rekomendasi-peningkatan)

---

## 1. GAMBARAN UMUM

LMS POSTER adalah platform digital khusus untuk pengelolaan **Orientasi Studi dan Pengenalan Kampus (OSPEK)** Politeknik Teknologi Nuklir Indonesia, dirancang sebagai sub-website terpisah dari portal utama BEM Poltek.

### Konsep Inti
- **Satu platform, tiga portal**: Maba (peserta), Panitia (pengelola), Admin (kendali penuh)
- **Real-time**: Semua data sinkron langsung via Firebase Firestore `onSnapshot`
- **Role-based access**: Setiap fitur dikunci berdasarkan peran pengguna
- **Self-contained**: Database Firebase terpisah dari website utama BEM

### Alur Utama Sistem

```
PENDAFTARAN → LOGIN → (ROUTING OTOMATIS BERDASARKAN ROLE)
                         ├── Admin → /admin/dashboard
                         ├── Panitia → /panitia/dashboard
                         └── Maba → /maba/dashboard

SELAMA OSPEK:
Panitia input jadwal/materi/tugas → Maba lihat & kerjakan
Maba hadir (scan QR) → Panitia validasi kehadiran
Maba upload tugas → Panitia koreksi & beri nilai
Panitia catat pelanggaran → Sistem kurangi poin
Panitia buat kuis CBT → Maba kerjakan online

AKHIR OSPEK:
Admin eksekusi Sidang Pleno → Sistem kalkulasi otomatis status kelulusan
Admin rilis hasil → Maba lihat status di dashboard
```

---

## 2. TECH STACK

| Kategori | Teknologi | Versi |
|---|---|---|
| Framework | React + Vite | 19.x + 8.x |
| Styling | Tailwind CSS | v4 |
| Backend/Database | Firebase | v12 |
| Auth | Firebase Authentication | — |
| Realtime DB | Firebase Firestore | — |
| File Storage | Firebase Storage | — |
| Routing | React Router DOM | v7 |
| Icons | Lucide React | v1.17 |
| Toast/Notifikasi | React Hot Toast | — |
| Grafik | Recharts | v3 |
| Peta Interaktif | React Leaflet + Leaflet | v5 + v1.9 |
| Export Excel | xlsx (SheetJS) | v0.18 |
| Export PDF | jsPDF + jspdf-autotable | v4 + v5 |
| QR Code Scan | html5-qrcode | — |
| QR Code Generate | react-qr-code | — |
| Anti-Spam | React Google reCAPTCHA | v3 |
| UI Utility | clsx, tailwind-merge | — |

---

## 3. SISTEM ROLE & AUTENTIKASI

### Hierarki Role

```
master (tertinggi, akses total)
  └── admin (kelola sistem POSTER: user, setting, kelulusan)
        └── panitia (kelola operasional: jadwal, tugas, presensi, nilai)
              └── peserta_poster / mahasiswa (peserta OSPEK)
```

### Cara Kerja Autentikasi

1. User login via Firebase Auth (email + password)
2. Setelah login, sistem pasang `onSnapshot` **real-time** ke dokumen `users/{uid}` di Firestore
3. Dari data Firestore, sistem hitung `posterRole` dan `posterDivisi` secara otomatis
4. Jika dokumen user dihapus dari Firestore → auto logout
5. `/redirect-dashboard` mengarahkan user ke dashboard yang sesuai role-nya

### Logika Penentuan Role

```javascript
// Sistem cek assignment di array user.assignments
const posterAssignment = user.assignments.find(a => a.entity_id === 'poster_2026');

if (posterAssignment?.role === 'admin_pusat') → posterRole = 'admin'
if (posterAssignment?.role === 'peserta')     → posterRole = 'peserta_poster'
if (posterAssignment && role lain)            → posterRole = 'panitia'
if (tidak ada assignment poster_2026)         → posterRole = 'peserta_poster' (default)
```

### Struktur Data User (Firestore `users/{uid}`)

```javascript
{
  // Identitas
  uid: "firebase_auth_uid",
  email: "mahasiswa@email.com",
  namaTampilan: "Budi Santoso",
  nim: "202401001",
  
  // Role Global
  role_global: "peserta_poster" | "mahasiswa" | "panitia" | "admin" | "master",
  
  // Penugasan (array, bisa multi-entitas)
  assignments: [
    {
      entity_id: "poster_2026",        // Kode entitas OSPEK
      entity_name: "POSTER 2026",
      role: "admin_pusat" | "peserta" | "[nama_divisi]",
      division: "Pusat" | "Peserta" | "Acara" | "Konsumsi" | dst,
      position: "Super Admin" | "Maba" | "Ketua" | "Anggota",
      type: "kepanitiaan",
      period: "2025/2026",
      assignedAt: "2025-07-01T00:00:00.000Z"
    }
  ],
  
  // Data Maba
  kelompok: "Kelompok 1",
  status_kelulusan: "LULUS" | "LULUS BERSYARAT" | "TIDAK LULUS" | null,
  summary_nilai: 85,              // Nilai akhir terkalkulasi
  summary_kehadiran: 95,          // Persen kehadiran
  summary_poin_minus: 10,         // Total poin pelanggaran
  
  // Sistem
  isVerified: true,
  dibuatPada: Timestamp,
  lastActive: "2025-07-15T10:00:00.000Z",
  read_announcements: ["id_pengumuman_1", "id_pengumuman_2"],  // Untuk badge notif
}
```

### Fitur Impersonasi (Admin melihat sebagai Maba)

Admin dapat masuk sebagai maba untuk memverifikasi tampilan. Mekanisme:
1. Admin klik "Masuk Sebagai" di halaman Manajemen Pengguna
2. Data maba disimpan ke `sessionStorage`
3. Redirect ke `/redirect-dashboard` → otomatis masuk ke area maba
4. Banner kuning muncul di atas halaman: "Mode Penyamaran Aktif"
5. Klik "Keluar Mode Ini" → kembali ke dashboard admin

---

## 4. STRUKTUR URL LENGKAP

### Area Publik
| URL | Halaman |
|---|---|
| `/` | Landing Page POSTER |
| `/login` | Login |
| `/register` | Registrasi (dengan reCAPTCHA, toggle dari admin) |
| `/forgot-password` | Reset Password |
| `/redirect-dashboard` | Router otomatis post-login |

### Area Maba `/maba/*`
*Guard: hanya bisa diakses role `peserta_poster`*

| URL | Halaman | Deskripsi |
|---|---|---|
| `/maba/dashboard` | Dashboard Maba | Status umum, pengumuman terbaru, banner kelulusan |
| `/maba/jadwal` | Jadwal Kegiatan | Timeline rundown OSPEK per hari |
| `/maba/presensi` | Presensi | QR Code pribadi untuk discan panitia |
| `/maba/materi` | Daftar Materi | List modul materi yang dipublish panitia |
| `/maba/materi/:id` | Detail Materi | Konten materi, tombol "Tandai Selesai" |
| `/maba/tugas` | Daftar Tugas | List tugas + status pengumpulan |
| `/maba/tugas/:id` | Upload Tugas | Form upload file/link ke Firestore Storage |
| `/maba/evaluasi` | Daftar Kuis | List kuis CBT yang aktif |
| `/maba/kuis/:quizId` | Pengerjaan Kuis | Antarmuka CBT dengan timer + peta soal |
| `/maba/notifikasi` | Pengumuman | List pengumuman, auto-mark as read |
| `/maba/profil` | Profil | Edit data diri |
| `/maba/nilai` | Buku Nilai | Nilai per komponen (muncul jika direlease admin) |
| `/maba/forum` | Forum Diskusi | Thread diskusi dengan reply |
| `/maba/evaluasi-acara` | Survei Kepuasan | Kuesioner evaluasi acara |
| `/maba/formulir` | Formulir Pendataan | Form dinamis dari panitia (bisa multi-form) |

### Area Panitia `/panitia/*`
*Guard: role `panitia` atau `admin`. Menu difilter oleh Matriks Akses per divisi*

| URL | Halaman | Deskripsi |
|---|---|---|
| `/panitia/dashboard` | Dashboard Panitia | Statistik hari ini, tugas terbaru |
| `/panitia/presensi` | Manajemen Presensi | Scanner QR kamera + input manual, export XLSX/PDF |
| `/panitia/tugas` | Validasi Tugas | Daftar upload maba, approve/reject |
| `/panitia/tugas/penilaian/:id` | Beri Nilai | Input nilai per komponen untuk satu maba |
| `/panitia/nilai` | Manajemen Nilai | CRUD komponen penilaian, toggle publish |
| `/panitia/pengumuman` | Broadcast Pengumuman | Buat/hapus pengumuman ke seluruh maba |
| `/panitia/kedisiplinan` | Kedisiplinan/SPK | Catat pelanggaran, kurangi poin |
| `/panitia/input-nilai` | Buku Nilai Panitia | Input nilai semua maba dalam satu tabel |
| `/panitia/konten` | Manajemen Konten | CRUD jadwal kegiatan dan modul materi |
| `/panitia/cbt` | Manajemen CBT | Buat kuis + soal pilihan ganda |
| `/panitia/evaluasi` | Rekap Evaluasi | Lihat hasil survei kepuasan |
| `/panitia/peserta` | Manajemen Peserta | CRUD kelompok, assign maba ke kelompok |
| `/panitia/rekap-akhir` | Rekap Nilai Akhir | Tabel nilai akhir berbobot, export |
| `/panitia/peta-peserta` | Peta Peserta Live | Peta real-time lokasi semua maba aktif |

### Area Admin `/admin/*`
*Guard: hanya role `admin` atau `master`*

| URL | Halaman | Deskripsi |
|---|---|---|
| `/admin/dashboard` | Dashboard Admin | KPI sistem, radar bottleneck, grafik kehadiran |
| `/admin/pengguna` | Manajemen Pengguna | CRUD role, reset password, impersonate |
| `/admin/matriks-akses` | Matriks Akses | Konfigurasi menu per divisi panitia |
| `/admin/pengaturan` | Pengaturan Sistem | Toggle maintenance/daftar, KKM, link, CRUD divisi |
| `/admin/kelulusan` | Trigger Kelulusan | Eksekusi Sidang Pleno massal |
| `/admin/formulir` | Manajemen Formulir | Buat form dinamis dengan fields kustom |
| `/admin/audit` | Audit Trail | Log 100 aktivitas terakhir panitia/admin |
| `/admin/respon-formulir` | Respon Formulir | Lihat semua jawaban form pendataan |
| `/admin/pusat-lpj` | Pusat LPJ | Export data (maba, panitia) ke CSV |

---

## 5. DATABASE FIRESTORE — SEMUA COLLECTION

> **Firebase Project:** Terpisah dari bem-poltek, dikonfigurasi via environment variables

### Collection `users`
*Digunakan bersama dengan website utama BEM (project Firebase sama)*

```
users/{uid}
  ├── namaTampilan: string
  ├── nim: string
  ├── email: string
  ├── role_global: "peserta_poster" | "mahasiswa" | "panitia" | "admin" | "master"
  ├── assignments: Array<AssignmentObject>
  ├── kelompok: string
  ├── status_kelulusan: string | null
  ├── summary_nilai: number
  ├── summary_kehadiran: number
  ├── summary_poin_minus: number
  ├── isVerified: boolean
  ├── dibuatPada: Timestamp
  ├── lastActive: string (ISO)
  └── read_announcements: string[]
```

### Collection `poster_settings`
*Berisi 2 dokumen utama*

```
poster_settings/global_config
  ├── maintenance_mode: boolean          // Toggle maintenance page
  ├── pendaftaran_buka: boolean          // Toggle tombol register
  ├── kkm_kehadiran: number (default 80) // Minimal % kehadiran untuk lulus
  ├── kkm_nilai: number (default 75)     // Minimal nilai akhir untuk lulus
  ├── max_pelanggaran: number (default 30) // Maks poin minus sebelum tidak lulus
  ├── link_grup_maba: string             // Link WhatsApp grup angkatan
  ├── link_buku_panduan: string          // Link PDF buku panduan OSPEK
  ├── teks_sambutan_maba: string         // Teks sambutan di dashboard maba
  ├── teks_pengumuman: string            // Teks berjalan (ticker) di dashboard maba
  └── isFinalReleased: boolean           // Toggle release hasil yudisium

poster_settings/access_matrix
  └── {divisiId}: string[]               // Array ID menu yang boleh diakses
  // Contoh: { "kx8mNpQ2abc": ["dashboard", "presensi", "tugas"] }
```

### Collection `poster_master_divisi`
```
poster_master_divisi/{id}
  ├── nama: string        // "Divisi Acara", "Divisi SPK", dst
  └── createdAt: Timestamp
```

### Collection `poster_pengumuman`
```
poster_pengumuman/{id}
  ├── judul: string
  ├── isi: string
  ├── kategori: "info" | "peringatan" | "sukses"
  ├── tautan: string (opsional)
  ├── pembuat: string         // namaTampilan panitia
  └── createdAt: Timestamp
```

### Collection `poster_presensi`
```
poster_presensi/{id}
  ├── userId: string
  ├── namaMaba: string
  ├── nim: string
  ├── kelompok: string
  ├── tanggal: string (YYYY-MM-DD)
  ├── waktuHadir: string (HH:MM)
  ├── status: "hadir" | "izin" | "alfa"
  └── dicatatOleh: string     // nama panitia yang scan
```

### Collection `poster_komponen_nilai`
*Definisi tugas/komponen yang dinilai*
```
poster_komponen_nilai/{id}
  ├── namaKomponen: string    // "Esai GBHK", "Video Perkenalan", dst
  ├── bobot: number           // Bobot nilai (untuk weighted average)
  ├── isReleased: boolean     // Apakah nilai komponen ini sudah bisa dilihat maba
  ├── statusTugas: "draft" | "publish"  // Apakah tugas tampil di maba
  ├── deskripsi: string
  ├── deadline: string (ISO)
  └── createdAt: Timestamp
```

### Collection `poster_submissions`
*Upload tugas dari maba*
```
poster_submissions/{id}
  ├── userId: string
  ├── tugasId: string          // ID dari poster_komponen_nilai
  ├── namaMaba: string
  ├── status: "menunggu_validasi" | "sudah_dinilai" | "revisi"
  ├── fileUrl: string          // URL Firebase Storage
  ├── namaFile: string
  ├── tipeFile: string
  ├── nilai: number | null
  ├── catatanPanitia: string
  ├── dikirimPada: Timestamp
  └── dinilaiPada: Timestamp | null
```

### Collection `poster_grades`
*Satu dokumen per userId, berisi semua nilai*
```
poster_grades/{userId}
  ├── scores: { [komponenId]: number }   // Nilai per komponen
  ├── nilaiAkhir: number                 // Nilai akhir kalkulasi
  └── updatedAt: Timestamp
```

### Collection `poster_pelanggaran`
```
poster_pelanggaran/{id}
  ├── userId: string
  ├── namaMaba: string
  ├── nim: string
  ├── kasus: string           // Deskripsi pelanggaran
  ├── poinMinus: number
  ├── dicatatOleh: string
  └── waktuPelanggaran: Timestamp
```

### Collection `poster_jadwal`
```
poster_jadwal/{id}
  ├── tanggal: string (YYYY-MM-DD)
  ├── waktuMulai: string (HH:MM)
  ├── waktuSelesai: string (HH:MM)
  ├── kegiatan: string
  ├── lokasi: string
  ├── pemateri: string
  └── jenis: "offline" | "online"
```

### Collection `poster_materi`
```
poster_materi/{id}
  ├── judul: string
  ├── deskripsi: string
  ├── fileUrl: string | null
  ├── link: string | null
  ├── tanggal: string (YYYY-MM-DD)
  └── createdAt: Timestamp
```

### Collection `poster_quizzes`
```
poster_quizzes/{id}
  ├── judul: string
  ├── deskripsi: string
  ├── durasi: number          // Menit
  ├── status: "draft" | "aktif"
  ├── komponenId: string      // Link ke poster_komponen_nilai
  ├── aturanLokasi: boolean   // Apakah ada pembatasan lokasi
  ├── lokasiTarget: { lat, lng, radius }
  └── createdAt: Timestamp
```

### Collection `poster_questions`
```
poster_questions/{id}
  ├── quizId: string
  ├── teksSoal: string
  ├── opsiA: string
  ├── opsiB: string
  ├── opsiC: string
  ├── opsiD: string
  ├── jawabanBenar: "A" | "B" | "C" | "D"
  └── bobot: number
```

### Collection `poster_attempts`
*Hasil pengerjaan kuis*
```
poster_attempts/{id}
  ├── userId: string
  ├── quizId: string
  ├── jawaban: { [soalId]: "A"|"B"|"C"|"D" }
  ├── nilai: number
  ├── totalSoal: number
  ├── soalBenar: number
  ├── mulaiPada: Timestamp
  └── selesaiPada: Timestamp
```

### Collection `poster_cbt_sessions`
*State sesi kuis yang sedang berjalan (ID: `{uid}_{quizId}`)*
```
poster_cbt_sessions/{uid_quizId}
  ├── userId: string
  ├── quizId: string
  ├── startTime: Timestamp
  ├── jawaban: { [soalId]: string }   // Saved per soal (auto-save)
  └── isCompleted: boolean
```

### Collection `poster_evaluasi`
```
poster_evaluasi/{id}
  ├── userId: string
  ├── waktuIsi: Timestamp
  └── [field jawaban]: any
```

### Collection `poster_forum`
```
poster_forum/{id}
  ├── userId: string
  ├── namaTampilan: string
  ├── kelompok: string
  ├── pesan: string
  ├── createdAt: Timestamp
  └── replies: Array<{
        userId, namaTampilan, kelompok,
        pesan, waktu: string (ISO)
      }>
```

### Collection `poster_forms`
*Form dinamis yang dibuat admin*
```
poster_forms/{id}
  ├── judul: string
  ├── deskripsi: string
  ├── isActive: boolean
  ├── fields: Array<{
        id, label, type: "text"|"textarea"|"select"|"checkbox"|"file",
        required: boolean,
        options: string[] (untuk select)
      }>
  └── createdAt: Timestamp
```

### Collection `poster_form_responses`
```
poster_form_responses/{id}
  ├── formId: string
  ├── userId: string
  ├── namaTampilan: string
  ├── nim: string
  ├── answers: { [fieldId]: any }
  └── createdAt: Timestamp
```

### Collection `poster_locations`
*Lokasi GPS real-time peserta (update tiap pergerakan signifikan)*
```
poster_locations/{userId}
  ├── lat: number
  ├── lng: number
  ├── accuracy: number      // Meter
  ├── lastUpdate: Timestamp
  ├── namaTampilan: string
  ├── nim: string
  ├── kelompok: string
  └── isActive: boolean     // false saat logout/pindah halaman
```

### Collection `poster_audit_logs`
```
poster_audit_logs/{id}
  ├── actionType: "CREATE_DATA" | "UPDATE_DATA" | "DELETE_DATA" | "SYSTEM_SETTING" | "UMUM"
  ├── details: string         // Deskripsi aksi
  ├── targetName: string      // Nama target (dokumen/user yang diaksi)
  ├── actorName: string       // Nama pelaku
  ├── actorRole: string       // Role pelaku
  └── timestamp: Timestamp
```

### Collection `poster_kelompok`
```
poster_kelompok/{id}
  └── namaKelompok: string    // "Kelompok 1", "Gugus A", dst
```

---

## 6. FITUR PER ROLE (LENGKAP)

### 6.1 Admin / Master

#### Dashboard Admin
- Kartu KPI: Total Maba, Total Panitia, Total Admin, Total Divisi, Aktif Hari Ini
- **Radar Bottleneck** (real-time): Tugas yang menunggu validasi + Jumlah pelanggaran tercatat
- Grafik kehadiran per hari (Recharts AreaChart)
- Feed 5 pendaftar terbaru
- Link cepat ke semua modul admin

#### Manajemen Pengguna
- Tabel semua user (dapat difilter: semua/maba/panitia/admin)
- Search by nama/email
- Edit role & divisi inline
- Reset password via Firebase email
- Cabut akses (revoke semua assignment)
- **Impersonate**: masuk sebagai maba untuk debug/verifikasi

#### Matriks Akses Divisi
- Interface visual untuk konfigurasi menu per divisi
- Setiap divisi bisa dicentang/uncentang akses ke 13 menu panitia
- Tersimpan sebagai satu dokumen di `poster_settings/access_matrix`

#### Pengaturan Sistem
- Toggle mode maintenance (semua user kecuali admin diblokir)
- Toggle pendaftaran buka/tutup
- Setting KKM Kehadiran, KKM Nilai, Maksimal Poin Minus
- Input link grup WhatsApp maba & link buku panduan
- Teks sambutan maba & teks berjalan (ticker)
- CRUD master divisi kepanitiaan

#### Trigger Kelulusan (Sidang Pleno)
- Tampilkan preview semua maba dengan data:
  - Persentase kehadiran dari total sesi presensi
  - Nilai akhir berbobot dari semua komponen
  - Total poin pelanggaran
  - Prediksi status: LULUS / LULUS BERSYARAT / TIDAK LULUS
- Satu klik eksekusi → Firestore `writeBatch` update semua user
- Setelah proses: Admin toggle `isFinalReleased` → hasil tampil di dashboard maba

**Algoritma Kelulusan:**
```
status = TIDAK LULUS    jika: kehadiran < KKM_KEHADIRAN
                           ATAU nilai_akhir < KKM_NILAI
                           ATAU poin_minus > MAX_PELANGGARAN

status = LULUS BERSYARAT jika: kehadiran antara (KKM-10) s/d KKM
                            ATAU nilai_akhir antara (KKM-10) s/d KKM
                            ATAU poin_minus antara (MAX-10) s/d MAX

status = LULUS           jika: semua syarat terpenuhi dengan baik
```

**Rumus Nilai Akhir Berbobot:**
```
nilai_akhir = Σ(skor_komponen × bobot_komponen) / Σ(bobot_semua_komponen)
```

#### Manajemen Formulir
- Buat form kustom dengan field type: text, textarea, select, checkbox, file
- Toggle form aktif/nonaktif
- Satu maba hanya bisa mengisi tiap form satu kali

#### Audit Trail
- Log 100 aktivitas terakhir sistem
- Filter by jenis aksi
- Setiap aksi panitia/admin otomatis tercatat

#### Pusat LPJ (Laporan Pertanggungjawaban)
- Export database peserta (maba) ke CSV
- Export database kepanitiaan ke CSV
- (Placeholder: export presensi & nilai — menunggu data terkumpul)

---

### 6.2 Panitia

Menu yang muncul untuk tiap panitia bergantung pada konfigurasi Matriks Akses yang diatur admin.

#### Dashboard Panitia
- Statistik hari ini: total maba, hadir hari ini, tugas menunggu validasi
- Feed 5 tugas terbaru yang masuk
- Akses cepat ke modul-modul

#### Manajemen Presensi
- **Mode Scanner QR**: Aktifkan kamera → scan QR code maba → auto-catat ke Firestore
- **Mode Manual**: Input NIM + tanggal untuk catat kehadiran offline
- Filter per kelompok, per tanggal
- Rekap per kelompok (persentase hadir)
- Export ke XLSX atau PDF (jsPDF + autotable)

#### Validasi Tugas
- List semua submission maba (filter: semua/menunggu/disetujui/revisi)
- Lihat file/link yang diupload
- Approve → status `sudah_dinilai`
- Reject → status `revisi` + catatan koreksi

#### Beri Nilai
- Form input nilai per komponen untuk satu maba
- Langsung update `poster_grades/{userId}`

#### Manajemen Nilai (Komponen Penilaian)
- CRUD komponen nilai (nama tugas, bobot, deadline)
- Toggle `statusTugas` draft/publish (apakah tugas tampil di maba)
- Toggle `isReleased` (apakah nilai komponen ini bisa dilihat maba)
- Toggle `isFinalReleased` global (apakah nilai akhir bisa dilihat maba)

#### Broadcast Pengumuman
- Buat pengumuman dengan kategori (info/peringatan/sukses) + tautan opsional
- Langsung tampil di dashboard maba dan halaman notifikasi
- Sistem badge notifikasi real-time di sidebar maba (titik merah)

#### Kedisiplinan / SPK (Sistem Poin Kedisiplinan)
- Search maba by nama/NIM
- Input form pelanggaran: jenis kasus + poin minus
- Riwayat pelanggaran per maba
- Hapus catatan (jika salah input)
- Data ini mempengaruhi algoritma kelulusan

#### Buku Nilai Panitia
- Tabel semua maba × semua komponen nilai
- Input nilai langsung di tabel (inline editing)
- Simpan semua sekaligus (batch save)

#### Manajemen Konten (Jadwal & Materi)
- **Tab Jadwal**: CRUD sesi kegiatan (tanggal, waktu, lokasi, pemateri, jenis online/offline)
  - Dikelompokkan per tanggal
- **Tab Materi**: CRUD modul materi (judul, deskripsi, file upload / link eksternal)

#### Manajemen CBT (Computer Based Test)
- CRUD bank soal per kuis
- Setiap soal: teks soal + 4 opsi + kunci jawaban + bobot
- Atur durasi, aturan lokasi (GPS radius)
- Aktifkan/nonaktifkan kuis

#### Rekap Evaluasi
- Tabel semua isian kuesioner kepuasan maba
- Export ke CSV

#### Manajemen Peserta
- **Tab Maba**: Lihat semua maba, filter kelompok, edit data
- **Tab Kelompok**: CRUD nama kelompok, assign maba ke kelompok

#### Rekap Nilai Akhir
- Tabel rekap semua maba: nilai tiap komponen + nilai akhir berbobot
- Filter, sort
- Export ke PDF

#### Peta Peserta Live
- Peta interaktif (React Leaflet) yang update real-time
- Marker hijau = maba aktif (lokasi baru < 5 menit)
- Marker abu-abu = maba tidak aktif/offline
- Klik marker → popup info: nama, NIM, kelompok, waktu update terakhir
- Filter per kelompok

---

### 6.3 Maba / Peserta (peserta_poster)

#### Dashboard Maba
- Sapaan + info kelompok
- Teks sambutan dari admin (konfigurasi)
- Teks pengumuman berjalan (CSS ticker, menggantikan `<marquee>`)
- Panel akses cepat: Buku Panduan + Grup WhatsApp
- Kartu pengumuman terbaru
- **Banner Hasil Yudisium** (hanya muncul jika `isFinalReleased=true`):
  - LULUS → card hijau + confetti
  - LULUS BERSYARAT → card kuning
  - TIDAK LULUS → card merah

#### Jadwal Kegiatan
- Kalender multi-hari dengan tab per tanggal
- Indikator status tiap sesi:
  - SEDANG BERLANGSUNG (biru, pulsing) — real-time jam sistem
  - Telah Selesai (abu, coret)
  - Akan Datang (default)
- Tab hari ini otomatis dipilih saat pertama buka

#### Presensi
- Tampilkan QR Code pribadi berisi `uid` maba
- QR di-scan oleh panitia menggunakan kamera di `/panitia/presensi`
- Riwayat kehadiran: list tanggal + status per hari

#### Materi
- List semua materi yang sudah dipublish panitia
- Setiap item: judul, deskripsi, tombol unduh/buka link
- Klik "Tandai Selesai" → progress tersimpan

#### Tugas
- List semua tugas dengan status real-time (belum kumpul / menunggu / disetujui / revisi)
- Countdown deadline jika mendekati batas waktu

#### Upload Tugas
- Upload file (PDF, gambar, dokumen) ke Firebase Storage
- Atau input link URL
- Jika status `revisi`: bisa replace file + lihat catatan koreksi panitia
- Jika status `sudah_dinilai`: tidak bisa edit lagi
- Tombol "Tarik Kembali" jika belum dinilai (hapus submission)

#### Kuis CBT
- Timer countdown (menit:detik)
- Navigasi soal: tombol prev/next + peta soal (grid angka)
- Peta soal: putih (kosong), hijau (terjawab yakin), kuning (ragu-ragu)
- Auto-save jawaban per soal ke Firestore (tidak hilang jika browser crash)
- Tombol "Kumpulkan" → validasi soal belum terjawab → konfirmasi → submit
- Auto-submit saat timer habis

#### Notifikasi / Pengumuman
- List semua pengumuman dari panitia
- Badge "Baru" untuk yang belum dibaca
- Saat buka halaman ini → otomatis semua id pengumuman ditambahkan ke `user.read_announcements`
- Badge merah di sidebar/header hilang setelah membaca

#### Profil
- Edit nama tampilan, NIM
- Lihat kelompok dan status kelulusan
- Statistik: jumlah tugas yang sudah dikumpulkan

#### Buku Nilai
- Tabel nilai per komponen (hanya tampil komponen yang `isReleased=true`)
- Nilai akhir berbobot (hanya tampil jika `isFinalReleased=true`)
- Chart distribusi nilai (Recharts)

#### Forum Diskusi
- Post pertanyaan/diskusi publik
- Reply thread dari maba lain / panitia
- Tampil nama, kelompok, dan waktu tiap balasan

#### Survei Kepuasan
- Form kuesioner acara (skala likert, isian bebas)
- Cek dulu apakah sudah pernah isi — jika sudah, tampil status "Sudah Diisi"

#### Formulir Pendataan
- Form dinamis dari panitia (data diri, data kebutuhan khusus, dll.)
- Bisa ada beberapa form berbeda
- Setiap form hanya bisa diisi sekali per maba

---

## 7. ALGORITMA PENTING

### 7.1 Tracking Lokasi GPS (useLocationTracker)

```javascript
// Hook ini aktif selama maba berada di area maba
navigator.geolocation.watchPosition(
  (position) => {
    // Debounce: hanya update ke Firestore jika > 30 detik dari update terakhir
    // Tulis ke poster_locations/{uid}
    setDoc(locationRef, { lat, lng, accuracy, lastUpdate, isActive: true }, { merge: true })
  },
  (error) => toast.error("Aktifkan GPS untuk fitur lokasi"),
  { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
);
// Cleanup: set isActive: false saat component unmount
```

### 7.2 Kalkulasi Nilai Akhir Berbobot

```javascript
// Dari poster_komponen_nilai: { kompId: { bobot: number } }
// Dari poster_grades/{userId}: { scores: { kompId: number } }

let totalSkor = 0, totalBobot = 0;
Object.entries(grades.scores).forEach(([kompId, skor]) => {
  const bobot = bobotByKomponen[kompId] || 1;
  totalSkor += skor * bobot;
  totalBobot += bobot;
});
const nilaiAkhir = totalBobot > 0 ? Math.round(totalSkor / totalBobot) : 0;
```

### 7.3 Algoritma Kelulusan (Sidang Pleno)

```javascript
// Input per maba:
const persenKehadiran = (jumlahHadir / totalSesiPresensi) * 100;
const nilaiAkhirBerbobot = weightedAverage(grades, bobotKomponen);
const totalPoinMinus = sum(pelanggaran.map(p => p.poinMinus));

// Output:
if (persenKehadiran < KKM_KEHADIRAN || nilaiAkhir < KKM_NILAI || totalPoinMinus > MAX_POIN) {
  status = 'TIDAK LULUS';
} else if (
  persenKehadiran < KKM_KEHADIRAN + 10 ||
  nilaiAkhir < KKM_NILAI + 10 ||
  totalPoinMinus > MAX_POIN - 10
) {
  status = 'LULUS BERSYARAT';
} else {
  status = 'LULUS';
}
```

### 7.4 Sistem Notifikasi Real-Time

```javascript
// Di MabaLayout: onSnapshot ke poster_pengumuman
// Bandingkan dengan user.read_announcements
const hasUnread = snap.docs.some(doc => !user.read_announcements.includes(doc.id));
setHasUnreadNotif(hasUnread);
// Badge merah di ikon bell dan menu "Pengumuman" di sidebar
```

### 7.5 Matriks Akses Divisi

```javascript
// Saat panitia login, PanitiaLayout fetch access_matrix
const matrixData = await getDoc(doc(db, 'poster_settings', 'access_matrix'));
const allowedMenus = matrixData[divisiId] || [];
// Semua 13 menu difilter: hanya tampilkan yang ada di allowedMenus
```

---

## 8. PERBANDINGAN DENGAN WEBSITE UTAMA

| Aspek | LMS POSTER (Sub-website) | BEM Poltek (Website Utama) |
|---|---|---|
| **Tujuan** | Operasional OSPEK | Portal resmi & manajemen BEM |
| **Firebase Project** | Terpisah (env vars) | `bem-poltek` (hardcoded) |
| **Framework Build** | Vite | Create React App |
| **Styling** | Tailwind CSS v4 | CSS modules + inline styles |
| **AI Integration** | Tidak ada | Google Gemini (@google/genai) |
| **Modul E-Voting** | Tidak ada | Ada (pemilihan_events, voters, kiosk) |
| **GPS Tracking** | Ada (Peta Peserta Live) | Tidak ada |
| **CBT / Kuis** | Ada (html5-qrcode + CBT) | Tidak ada |
| **Kalender Interaktif** | Sederhana (jadwal list) | React Big Calendar |
| **Drag & Drop** | Tidak ada | @hello-pangea/dnd |
| **Export** | XLSX + PDF (jsPDF) | PDF (jsPDF + html2canvas) |
| **Fitur Unik LMS** | GPS tracking, Audit Trail, Sidang Pleno Massal, CBT online, Impersonasi | E-Voting, RKT, Transparansi Anggaran, Berkas KM, Publikasi Karya Tulis, Manajemen Proker, Surat Menyurat |
| **Collection users** | `peserta_poster`, `mahasiswa`, `panitia`, `admin`, `master` | Admin, pengurus BEM |
| **Modul POSTER di bem-poltek** | N/A | Ada versi lama di `/poster/*` dan `/admin/poster/*` |

### Catatan Penting: Duplikasi Modul POSTER

Website utama BEM (bem-poltek) sudah memiliki modul POSTER sendiri dalam bentuk:
- `/poster/dashboard`, `/poster/tugas`, `/poster/materi` (maba)
- `/admin/poster/` (admin: KoreksiOnline, GradebookMassal, ScannerTatib, YudisiumPoster)

Ini adalah implementasi **lama/paralel** yang dibangun sebelum LMS POSTER dijadikan sub-website terpisah. Perlu keputusan strategis: tetap paralel, atau redirect ke sub-website.

---

## 9. TITIK INTEGRASI YANG DISARANKAN

### 9.1 Single Sign-On (SSO) via Firebase Auth Bersama
**Potensi:** Karena kedua website menggunakan Firebase Auth, secara teknis memungkinkan untuk berbagi sesi login.

**Tantangan:**
- LMS POSTER menggunakan Firebase project **berbeda** dari bem-poltek
- Untuk SSO, perlu: (a) Gunakan project Firebase yang sama, atau (b) Implementasi token exchange

**Rekomendasi:** Gunakan satu Firebase project untuk keduanya, atau tambahkan link navigasi antar website di navbar masing-masing.

### 9.2 Banner/Widget POSTER di Homepage BEM
**Deskripsi:** Tambahkan widget di halaman utama bem-poltek yang menampilkan info OSPEK aktif:
- Countdown hari H OSPEK
- Link ke LMS POSTER
- Status pendaftaran (buka/tutup) — baca dari `poster_settings/global_config`

### 9.3 Sinkronisasi Data User
**Skenario:** Saat mahasiswa daftar di bem-poltek, otomatis bisa juga daftar ke LMS POSTER.
**Implementasi:** Firebase Function trigger `onCreate` di collection `users` bem-poltek untuk membuat dokumen user di project LMS POSTER.

### 9.4 Publikasi Pengumuman Terpusat
**Potensi:** Pengumuman dari BEM Poltek (bem-poltek) bisa juga tampil di dashboard maba LMS POSTER.
**Implementasi:** Cross-project Firestore read, atau duplikasi otomatis via Cloud Functions.

### 9.5 Kalender Terpadu
**Potensi:** Jadwal kegiatan OSPEK di `poster_jadwal` bisa ditampilkan di `KalenderPublik` bem-poltek.
**Implementasi:** Read dari Firestore LMS POSTER via service account, atau expose API endpoint.

### 9.6 Redirect dari Area POSTER Lama di bem-poltek
**Rekomendasi Segera:** Route `/poster/*` dan `/admin/poster/*` di bem-poltek bisa diarahkan ke sub-website LMS POSTER untuk menghindari duplikasi.

---

## 10. REKOMENDASI PENINGKATAN

### Prioritas Tinggi (Stabilitas & Keamanan)

1. **Unifikasi Firebase Project**
   - Saat ini: LMS POSTER = project berbeda, bem-poltek = `bem-poltek`
   - Risiko: Dua database `users` terpisah, tidak sinkron
   - Solusi: Migrasi ke satu project, atau gunakan Firebase Admin SDK untuk cross-project operation

2. **Firebase Security Rules**
   - Pastikan Firestore Security Rules sudah dikonfigurasi di kedua project
   - Tanpa rules: semua data bisa dibaca/ditulis dari mana saja
   - Contoh rule: maba hanya bisa read/write dokumen miliknya sendiri

3. **Error Boundary React**
   - Tambahkan `<ErrorBoundary>` di level route untuk menangkap crash yang tidak terduga
   - Saat ini jika komponen crash, seluruh halaman blank

4. **Loading Skeleton**
   - Beberapa halaman menampilkan spinner `<Loader2>` — pertimbangkan skeleton loading untuk UX lebih baik

### Prioritas Menengah (Fitur Baru)

5. **Push Notification (Web Push)**
   - Firebase Cloud Messaging (FCM) untuk notifikasi browser saat ada pengumuman baru
   - Maba tidak perlu buka aplikasi untuk tahu ada update

6. **Offline Support (PWA)**
   - Tambahkan Service Worker untuk cache jadwal dan materi
   - Maba bisa akses jadwal meski sinyal buruk saat di lapangan

7. **Dark Mode**
   - Sistem sudah pakai Tailwind — tinggal tambahkan `dark:` variants
   - Berguna untuk maba yang akses malam hari

8. **Multi-Bahasa (i18n)**
   - Jika POSTER menerima mahasiswa asing di masa depan

9. **Export PDF Sertifikat Kelulusan**
   - Saat maba LULUS, bisa generate sertifikat PDF dengan nama + nilai
   - Sudah ada jsPDF sebagai dependency

10. **Notifikasi WhatsApp via API**
    - bem-poltek sudah punya `sendWaNotification.js`
    - Integrasikan ke LMS POSTER untuk kirim WA saat: tugas dinilai, hasil kelulusan rilis

### Prioritas Rendah (Optimasi)

11. **React.lazy() + Suspense**
    - bem-poltek sudah implementasi lazy loading — terapkan di LMS POSTER untuk mengurangi bundle size initial

12. **Pagination / Infinite Scroll**
    - Halaman Audit Trail, Manajemen Pengguna, Validasi Tugas menggunakan `limit(100)` atau lebih
    - Dengan maba 250+ orang, perlu pagination

13. **Cache Strategy Firestore**
    - Beberapa query `getDocs` (bukan `onSnapshot`) dijalankan berulang
    - Tambahkan `enableIndexedDbPersistence()` untuk offline cache

14. **Analytics Dashboard**
    - bem-poltek punya @google/genai dan Chart.js — bisa dimanfaatkan untuk:
      - Prediksi maba yang berisiko tidak lulus
      - Analisis pola waktu upload tugas
      - Korelasi kehadiran vs nilai

---

## KESIMPULAN

LMS POSTER adalah sistem yang **komprehensif dan fungsional** untuk mengelola OSPEK secara digital. Sistem ini mencakup seluruh siklus: dari pendaftaran hingga pengumuman kelulusan, dengan fitur unggulan seperti GPS tracking real-time, CBT online dengan auto-grading, sistem audit trail, dan algoritma kelulusan otomatis.

Untuk integrasi dengan website utama BEM Poltek, langkah terprioritaskan adalah:
1. Keputusan strategis: satu Firebase project atau tetap terpisah
2. SSO atau minimal navigasi antar website yang jelas
3. Hapus/redirect modul POSTER lama di bem-poltek ke sub-website ini
4. Implementasi Firebase Security Rules di kedua sistem

---

*Dokumen dibuat: Juli 2026*
*Versi Sistem: LMS POSTER v1.0 (POSTER 2026)*
*Tech Lead: Tim Pengembang BEM Politeknik Teknologi Nuklir Indonesia*
