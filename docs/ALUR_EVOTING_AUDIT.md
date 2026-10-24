# Audit Alur E-Voting (pengajuan → persetujuan → pencoblosan → pengumuman)

Diaudit dengan membaca seluruh kode alur **dan** menjalankannya di browser sungguhan (Edge) terhadap emulator Auth + Firestore dengan rules proyek. Harness-nya ada di [`tests/`](../tests/README.md).

## Peta alur
1. **Pengaju** (pengurus ormawa, login) → `/admin/request-pemilihan` → mengisi agenda + tautan dokumen legalitas.
2. **Master** → `/admin/manajemen-voting` → tab *Antrean Pengajuan* → *Setujui & Buka Sistem* (pilih mahasiswa sebagai KPU) atau *Tolak*.
3. **KPU/Panitia** → login → langsung ke Panel KPU → atur jadwal, kandidat, DPT, pengumuman, (opsional) mode TPS + akun petugas.
4. **Pemilih** → *Bilik Saya* → *Masuk Bilik Suara* → pilih → kunci suara. (**TPS**: meja registrasi menerbitkan token → laptop bilik memasukkan token → pilih → kunci.)
5. **Pengumuman**: KPU memantau di Ringkasan → mengaktifkan *Keterbukaan Publik* → Master *Tutup & Arsipkan* → pemilih melihat *Hasil Pemilihan*.

## Temuan & perbaikan

| # | Tingkat | Temuan | Perbaikan |
|---|---|---|---|
| 1 | **Kritis** | Modal persetujuan Master tertimpa `ConfirmDialog` ganda → **persetujuan mustahil** | `ConfirmDialog` hanya untuk konfirmasi biasa |
| 2 | **Kritis** | **KPU yang ditunjuk tidak bisa login**: `Login.jsx` mensyaratkan `users.eventId` (tak pernah diisi) lalu mengarah ke rute `/panitia/:id` yang tidak ada | Cari jabatan `panitia_voting` di `assignments` → langsung ke `/admin/evoting/:id/ringkasan` |
| 3 | Tinggi | Pengajuan yang diproses **dihapus** → pengaju tidak pernah tahu disetujui/ditolak | Dokumen dipertahankan dengan `status` (+ alasan); panel **"Pengajuan Anda"** di halaman pengajuan; rules: pengaju boleh membaca miliknya |
| 4 | Sedang | Tolak pengajuan tanpa alasan | Modal alasan penolakan (maks. 500 karakter) |
| 5 | Sedang | `localStorage "ingat saya"` hanya berlaku untuk mahasiswa (dipanggil setelah sesi dibuat) | Persistensi ditetapkan sebelum sign-in untuk semua peran |
| 6 | Sedang | Ringkasan: "Dominasi Sementara" membocorkan nama pemimpin walau hasil *dikunci* | Disembunyikan saat dikunci |
| 7 | Sedang | Ringkasan: panel "Audit Trail" membaca `activity_logs` (tak pernah diisi E-Voting, tanpa filter event → selalu kosong/bocor lintas event) | Feed aktivitas diturunkan dari data pemilihan (waktu suara + token) tanpa identitas pemilih |
| 8 | Rendah | Donut prodi tanpa legenda; kartu "Fokus Mobilisasi" menampilkan "-" & "Defisit N Suara" | Legenda; prodi kosong → "Lainnya"; teks "N pemilih belum memilih (x%)" |
| 9 | Sedang | Hasil imbang menobatkan kandidat urutan pertama sebagai "pemenang" | Banner **Hasil Imbang** |
| 10 | Rendah | Label grafik hasil terpotong ("2 Sua") | Margin kanan grafik diperlebar |
| 11 | Sedang | Tombol/label "Kirim Suara **Enkripsi**", "Keamanan **Enkripsi** Aktif" — tidak ada enkripsi tingkat aplikasi | Diganti "Kirim Suara" / "Sesi Pemungutan Suara Aman" |
| 12 | Rendah | Teks Keterbukaan Publik menyebut "tanpa login" (padahal wajib login); badge status "AKAN-DATANG" | Teks & badge dirapikan |
| 13 | Tinggi (kuota) | Daftar Pemilihan memakai `onSnapshot` seluruh koleksi → setiap suara dibaca ulang oleh semua halaman terbuka (kuota Spark) | Polling 60 dtk saat tab terlihat |
| 14 | Rendah | Nama agenda/deskripsi tanpa batas panjang tapi rules membatasi (200/3000) → galat samar | `maxLength` di input |

## Dikonfirmasi berjalan benar (diuji di browser)
Pengajuan & status; persetujuan + delegasi KPU; login KPU; jadwal; kandidat (slot k1/k2, `slotAktif`); DPT (`pemilihUids` sinkron); pengumuman ke pemilih; pencoblosan online ×3 (hitungan 2/1, total 3); pemilih ganda ditolak; non-DPT ditolak; KPU tak bisa mereset suara setelah bilik dibuka; mode TPS lengkap (akun petugas Firebase Auth, token, login bilik salah/benar, token salah, suara kiosk, token terhapus); hasil tak terlihat sebelum publikasi, pratinjau KPU, publikasi, arsip, hasil final; event lama → v2; Master tambah/cabut panitia; hapus kandidat; cabut pemilih; reset suara sebelum bilik dibuka.

## Catatan yang masih perlu diketahui
- Pratinjau "Pratinjau Publik" & hasil final hanya untuk pengguna login (bukan publik anonim) — sesuai rules `hasil`.
- Pengguna `master` yang ikut masuk DPT (jika punya `isVerifiedStudent`) muncul sebagai prodi "Lainnya".
- Struktur NIM diasumsikan digit ke-3–4 = tahun angkatan (grafik angkatan). Jika format NIM berbeda, grafik angkatan keliru.
- Halaman publik/daftar lain yang masih memakai `onSnapshot` besar: dibereskan di Tahap 5 (optimasi kuota).
