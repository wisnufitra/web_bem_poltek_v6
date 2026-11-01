# Persiapan Pemilihan (E-Voting)

Daftar periksa sebelum, saat, dan sesudah pemilihan. Sistem berjalan di Firebase **Spark**; bagian kuota di bawah adalah risiko terbesar pada hari pemilihan.

## 1. Kuota Firestore pada hari pemilihan (risiko utama)
Batas harian Spark: **50.000 baca**, 20.000 tulis. Kuota di-*reset* tengah malam waktu Pasifik, kira-kira **pukul 14.00–15.00 WIB**. Bila habis, Firestore menolak semua permintaan (`resource-exhausted`) sampai reset: pemilih tidak bisa memilih dan situs publik pun gagal memuat data. Banner di situs akan menampilkan "Kuota harian layanan data sedang habis".

Perkiraan per pemilih daring (satu sesi, setelah perbaikan lonceng notifikasi 25 Okt 2026):

| Langkah | Baca |
|---|---|
| Login, navbar, layout admin (dokumen pengguna, direktori, konfigurasi) | ±5 |
| Pengumuman (satu langganan bersama, maks. 30 dokumen) | ≤30 |
| Daftar pemilihan di Bilik Saya (semua event; dimuat ulang tiap 60 detik saat tab terbuka) | ±10 × 3 = 30 |
| Bilik suara (dokumen event + pembaruan langsung) | 1 + pembaruan |
| **Total** | **±70 baca, ±4 tulis** |

Pembaruan langsung: setiap suara yang masuk memperbarui dokumen event, dan **setiap pemilih yang sedang berada di bilik dikenai 1 baca per suara**. Pemilih serentak membuat angkanya naik kuadratik (100 orang di bilik bersamaan × 100 suara = 10.000 baca).

Rumus kasar: `baca ≈ pemilih × 70 × 1,5 (muat ulang halaman) + pengunjung publik × 20`. Dengan angka itu, **kuota Spark habis di kisaran 450–700 pemilih daring** dalam sehari.

### Keputusan untuk pemilihan 200 pemilih (25 Okt 2026): tetap di Spark
| Komponen | Baca |
|---|---|
| Dasar: 200 pemilih × 70 × 1,5 (muat ulang halaman) | ≈ 21.000 |
| Pembaruan langsung di bilik: 10–20 orang bersamaan × 200 suara | 2.000–4.000 |
| Panel KPU live + pengunjung publik | 2.000–5.000 |
| **Perkiraan wajar** | **25.000–35.000** (batas 50.000) |
| Kasus terburuk: seluruh 200 orang mencoblos serentak dalam hitungan menit | bisa +±20.000 → 45.000–50.000 |

Maka: **Blaze tidak wajib.** Syaratnya:
1. **Jangan memulai semua pemilih serentak.** Bagi jam pemilihan per angkatan/prodi atau jangan umumkan "mulai jam sekian untuk semua" (serentak adalah satu-satunya hal yang membuat kuota tipis).
2. **Gladi bersih dan uji coba dilakukan di hari LAIN**, bukan di hari pemilihan (kuota dihitung per hari).
3. Pantau Firestore → Usage tiap jam. **Bila baca melewati ±30.000 sebelum pemilihan selesai, pindah ke Blaze saat itu juga** (berlaku seketika, tanpa perubahan kode); itu jaring pengaman gratis selama di bawah kuota.
4. Tidak ada perubahan kode pada alur e-voting (pengurangan baca di Bilik Saya tidak perlu dikerjakan dengan angka ini).

**Opsi bila peserta bertambah atau ingin aman penuh:** beralih sementara ke paket **Blaze** (bayar sesuai pemakaian) *hanya selama pemilihan*, dengan batas anggaran. Kuota gratis tetap sama; biaya di atasnya sekitar US$0,06 per 100.000 baca, jadi 2.000 pemilih ≈ beberapa sen. Langkah: Firebase Console → *Usage and billing* → *Modify plan* → Blaze; lalu *Budgets & alerts* dengan batas mis. US$5 dan peringatan di US$1. Perlu kartu pembayaran; bisa kembali ke Spark sesudahnya.

Pemantauan: Firebase Console → Firestore Database → tab **Usage** (baca/tulis hari ini). Pantau tiap jam saat pemilihan; bila baca melewati ±35.000 sebelum tengah hari, siapkan Blaze segera.

Pengurangan baca tambahan yang bisa dikerjakan (menyentuh halaman daftar pemilihan, jadi hanya dengan persetujuan dan sebelum *code freeze*): Bilik Saya cukup membaca event yang memuat pemilih itu (`array-contains uid`), bukan semua event; memperlambat atau menghapus pemuatan ulang 60 detik.

## 2. Dua minggu sampai satu minggu sebelum hari-H
- [ ] **Cadangkan data** ([BACKUP.md](BACKUP.md)).
- [ ] Event sudah memakai **sistem suara aman (v2)**. Event lama tampil banner "Aktifkan Sistem Suara Aman" di *Pengaturan*; event yang sudah berjalan hanya bisa di-upgrade oleh Master.
- [ ] Master telah menyetujui pengajuan, menunjuk panitia (KPU), dan akun panitia punya peran `panitia`.
- [ ] Kandidat lengkap (foto, visi), jadwal dikunci, **DPT** sudah dimasukkan dan dicocokkan dengan data mahasiswa terverifikasi.
- [ ] **Gladi bersih**: buat event uji dengan 3 akun uji (satu di luar DPT), jalankan pemilihan daring dan TPS, lihat hasil, lalu hapus/reset sebelum bilik asli dibuka.
- [ ] Mode **TPS**: akun petugas registrasi dan bilik dibuat (kredensial tampil sekali, catat), perangkat diuji (baterai, jaringan, layar tidak mati sendiri). Layar kiosk **tidak** logout otomatis.
- [ ] Mahasiswa mengetahui cara login dan sudah terverifikasi (`isVerifiedStudent`); siapkan jalur bantuan untuk lupa password.
- [ ] Putuskan soal **Blaze** (bagian 1).

### 2b. Pemeriksaan keamanan sebelum bilik dibuka (audit 1 Nov 2026)
- [ ] Di Firebase Console → Firestore → koleksi `users`: cari akun dengan kolom `role` bernilai `master`, `admin`, atau `petugas` yang tidak dikenal, dan `role_global` `panitia`/`admin`/`master` yang tidak dikenal, serta kolom `panitiaVotingEventIds` yang mencurigakan. Aturan lama mengizinkan panitia menulis kolom `role` pada akun lain; pemeriksaan ini mendeteksi apakah pernah dipakai.
- [ ] **DPT**: jumlah `pemilihUids` sama dengan daftar resmi; tidak ada NIM atau email ganda; setiap anggota DPT berstatus disetujui (`isVerifiedStudent`) dan emailnya terverifikasi. Anggota KPU harus berstatus disetujui **sebelum** ditunjuk (tab Pending hanya mengurus akun berperan mahasiswa). Anggota KPU tetap boleh mencoblos bila namanya di DPT.
- [ ] Pasang **Blaze + budget alert** (bagian 1) dan **matikan provider Anonymous** (kode tidak memakainya); sesudahnya uji login mahasiswa dan login petugas TPS.
- [ ] Master menetapkan status `selesai` tepat saat jendela pemilihan ditutup, lalu baru hasil diterbitkan.
- [ ] **Mode TPS (kiosk) harus dinyalakan dan akun petugas dibuat SEBELUM suara pertama masuk.** Mode TPS menolak jalur online, jadi satu event pada praktiknya online **atau** TPS. Sesudah suara pertama, KPU tidak bisa lagi mengubah mode TPS, kandidat, atau slot (hanya Master). Putuskan mode, siapkan kredensial petugas, dan uji di gladi bersih.
- [ ] Jangan memberi akun panitia event kepada orang yang tidak dipercaya; sesudah suara pertama, hanya Master yang bisa mengubah kandidat atau mode TPS.

## 3. Pembekuan kode (*code freeze*) mulai H-3 sampai hasil diumumkan
- Tidak ada deploy hosting maupun `firestore.rules` kecuali perbaikan darurat.
- Bila terpaksa: jalankan seluruh uji (`npm run test:ci`, `cd tests && npm run rules`, E2E alur e-voting) sebelum deploy.
- Cara membatalkan: hosting → Firebase Console → Hosting → *Release history* → *Rollback*; rules → Firestore → Rules → riwayat versi.

## 4. Hari-H
- [ ] Buka Firestore → Usage di tab terpisah dan pantau.
- [ ] Panitia membuka Panel KPU (ringkasan) dan memantau partisipasi; hasil tetap terkunci sampai penutupan.
- [ ] Masalah umum: "Anda tidak memiliki izin…" (akun belum masuk DPT/belum terverifikasi), "Kuota harian…" (bagian 1), "Token tidak ditemukan" (TPS: token kedaluwarsa atau salah ketik; terbitkan ulang).
- [ ] Jangan ubah DPT, kandidat, atau jadwal sesudah bilik dibuka (sistem memang mengunci sebagian).

## 5. Sesudah pemilihan
- [ ] Master mengarsipkan event (status selesai) dan mencabut wewenang KPU.
- [ ] Hasil dipublikasikan dari Panel KPU; unduh **Berita Acara PDF**.
- [ ] Cadangkan data lagi; kembali ke Spark bila memakai Blaze.
- [ ] Cabut akun petugas TPS.
