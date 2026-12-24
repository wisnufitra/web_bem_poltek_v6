# Alur Pergantian Periode Kepengurusan

Dibuat 23 Desember 2026 dari pembacaan kode. Pergantian periode **tidak satu klik**: satu pengaturan (periode aktif)
mengubah banyak halaman sekaligus, sedangkan jabatan, kabinet publik, dan pemilihan harus diganti manual.

## 1. Yang ikut berganti otomatis begitu "Periode Akademik Aktif" diganti
Menu: Admin → **Sistem & Periode** (`/admin/config-sistem`, hanya Master). Nilai disimpan di `master_metadata/system_config.activePeriod`.

| Modul | Perilaku setelah diganti |
|---|---|
| RKT (pengajuan, daftar program, verifikasi) | Mengajukan/melihat RKT periode baru. RKT periode lama masih bisa dibuka lewat **pilihan periode** di Daftar Program dan Verifikasi RKT. |
| Program kerja divisi, proposal kegiatan, pengajuan surat, verifikasi surat internal/eksternal | Hanya menampilkan periode aktif. **Tidak ada pilihan periode lama**: item yang belum selesai di periode lama hilang dari antrean kerja. |
| Dasbor admin (hitungan RKT/program/antrean) | Memakai periode baru. |
| Event pemilihan yang dibuat sesudahnya | Memakai periode baru sebagai label. Event lama tidak berubah. |
| Penugasan jabatan baru (Manajemen Pengguna) | Isian periode bawaan = periode aktif. |

## 2. Yang TIDAK berganti otomatis (harus diurus manual)
- (Diperbarui 23 Des 2026) **Jabatan pengguna kini ikut otomatis**: penugasan yang periodenya bukan periode aktif tidak dipakai lagi, dipindah ke riwayat profil, dan akun tanpa jabatan tersisa kembali menjadi mahasiswa. Beri dulu jabatan periode baru (isi kolom Periode) di Manajemen Pengguna sebelum mengganti periode; jabatan tanpa label periode (data lama) tidak ikut diarsipkan.
- **Struktur kabinet publik**: dibuat di Admin → Struktur (`kabinet`), tampil di web bila `isActive`. Buat kabinet periode baru, isi anggota, lalu **Publikasikan** (otomatis menyembunyikan yang lama).
- **Pemilihan/DPT**: buat event baru dan unggah DPT baru.
- Konten umum (berita, pengumuman, dokumen, karya repositori) tidak terkait periode.

## 3. Urutan yang disarankan
1. **Selesaikan antrean periode lama** (poin 1: proposal, surat, verifikasi). Dialog konfirmasi menampilkan jumlah RKT dan proposal yang masih menunggu.
2. Ekspor/cadangkan bila perlu (RKT lama tetap tersimpan; semua data diberi label periode, tidak ada yang dihapus).
3. Siapkan kabinet baru di Admin → Struktur (belum dipublikasikan).
4. Pastikan akun pengurus baru sudah terdaftar dan terverifikasi emailnya.
5. Ganti **Periode Akademik Aktif** di Sistem & Periode, tekan Simpan, konfirmasi. Perubahan dicatat di Log Audit.
6. (Dilakukan SEBELUM langkah 5) Beri jabatan periode baru di Manajemen Pengguna dengan mengisi kolom Periode, mis. 2026/2027. Jabatan lama tidak perlu dicabut manual: diarsipkan otomatis saat periode diganti.
7. Publikasikan kabinet baru di Admin → Struktur.
8. Atur ulang tenggat RKT dan buka kembali pengajuan RKT/program (saklar di halaman yang sama).
9. Umumkan lewat Pengumuman.

## 4. Catatan teknis
- Format periode wajib `YYYY/YYYY+1` (mis. `2026/2027`); validasinya ada di `src/utils/periode.ts`, juga dipakai form kabinet.
- Bila dokumen konfigurasi belum terbaca, kode memakai perkiraan dari tanggal (tahun ajaran baru mulai Juli), bukan angka yang dikunci mati.
- Pergantian bisa dibatalkan dengan mengembalikan nilai periode; data tidak berubah, hanya filter tampilan.
