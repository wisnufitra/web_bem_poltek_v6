# Manajemen Kegiatan: alur birokrasi dan hak akses per jabatan

Dibuat 23 Desember 2026 dari pembacaan kode (`AdminLayout.jsx`, halaman `manajemen-rkt/*`, `activity/*`, `firestore.rules`) dan data
struktur organisasi yang tersimpan di `master_metadata/organization_structure`. Ini kondisi **saat ini**, bukan rancangan.

## 1. Cara sistem mengenali "jabatan"
- Akun punya `role_global`: `master`, `admin` (punya jabatan), atau `mahasiswa` (tanpa jabatan).
- Jabatan disimpan sebagai **penugasan**: organisasi (`entity_id`), **divisi**, dan **posisi**. Satu orang bisa punya beberapa penugasan dan memilih satu aktif lewat pengalih peran di header. Menu dan hak mengikuti penugasan yang sedang aktif.
- Divisi dan posisi dipilih dari daftar di Master (bukan ketik bebas), tetapi **hak aksesnya ditentukan dengan mencocokkan potongan kata** pada teks itu (mis. divisi mengandung "keuangan" dianggap bendahara). Tidak ada tabel peran yang tegas.

## 2. Alur birokrasi (empat jalur)

### A. RKT (Rencana Kerja Tahunan), per organisasi
1. Organisasi mengunggah RKT (PDF) dan usulan anggaran di **Perencanaan RKT**. Status `PENDING_REVIEW`. Tidak bisa pengajuan pertama bila saklar tutup atau lewat tenggat. Revisi tetap boleh.
2. **Verifikasi RKT** berurutan (urutan benar-benar ditegakkan): **Dagri BEM → Sekjen BEM → Bendahara (Keuangan) BEM → Banggar DPM**. Keuangan dan Banggar wajib mengisi nominal yang disetujui. Menolak wajib beri alasan.
3. Semua setuju: `APPROVED`, dan nominal Banggar menjadi **batas anggaran akhir**. Ada aksi "Cabut Persetujuan".

### B. Program kerja dan jadwal (setelah RKT sah)
1. Organisasi memasukkan program (**Input Program**) selama saklar terbuka; total dibatasi batas anggaran akhir. Setiap program ditugaskan ke satu **divisi penanggung jawab**.
2. Jadwal diajukan ke **Dagri** (`WAITING_DAGRI`) di **Kelola Penanggalan**; radar bentrok membandingkan dengan acara yang sudah disahkan. Hasil: `APPROVED_DAGRI`, `REJECTED_DAGRI`, atau perubahan jadwal (`WAITING_RESCHEDULE_DAGRI`). Dagri bisa membuka kunci jadwal untuk diperbaiki.

### C. Proposal dan LPJ kegiatan (per program, oleh divisi)
1. **Pengajuan Kegiatan** (divisi penanggung jawab): isi proposal, RAB, jadwal, panitia, dokumen. `DRAFT` lalu `WAITING_INTERNAL`.
2. **Verifikasi Internal** (organisasi sendiri): tiga suara, **Ketua, Sekretaris, Bendahara**. Satu menolak jadi `REVISION_INTERNAL`; ketiganya setuju jadi `WAITING_KM` (WA otomatis ke tahap eksternal).
3. **Verifikasi Eksternal**: empat peninjau wajib, **Dagri, Sekjen, Keuangan BEM, Banggar DPM** (tanpa urutan). Satu menolak: `REVISION_KM`. Semua setuju: `APPROVED`. Sekjen BEM juga yang menentukan apakah kegiatan wajib LPJ.
4. Kegiatan berlangsung. Divisi mengunggah **LPJ** dan realisasi anggaran (`COMPLETED`, sub-status `WAITING_REVIEW`).
5. LPJ melewati **tiga suara internal** lagi, lalu `WAITING_KM_LPJ` dan **empat peninjau eksternal**. Semua setuju: `DONE`. Revisi eksternal mengembalikan ke `REVISION_LPJ_EXTERNAL` dan mereset persetujuan.

### D. Surat lainnya
Pengurus mana pun membuat surat dengan lampiran dan memilih **tujuan** (Dagri, Sekjen, Keuangan BEM, Banggar). Tiap tujuan menjawab (setuju/tolak/catatan + lampiran) di **Verifikasi Eksternal**. Peninjau hanya melihat surat yang ditujukan ke perannya.

(Layanan Berkas/SI-BERKAS dinonaktifkan, digantikan jalur C.)

## 3. Matriks: siapa melihat dan melakukan apa (kondisi sekarang)

| Jabatan (penugasan aktif) | Menu Manajemen Kegiatan yang tampil | Bisa melakukan |
|---|---|---|
| Mahasiswa tanpa jabatan | Tidak ada | Hanya portal mahasiswa |
| Anggota/pengurus organisasi mana pun (termasuk Anggota Divisi) | Perencanaan RKT, Pengajuan Kegiatan, Pengajuan Surat | Ajukan RKT, input program, ajukan proposal/LPJ divisinya, kirim surat. **Tidak ada pembeda ketua vs anggota.** |
| Ketua/Wakil/Presiden, Sekretaris, Bendahara, atau divisi Keuangan/Sekjen (organisasi apa pun) | + Verifikasi Internal | Memberi suara internal (sudah dibatasi, lihat bagian 6) |
| BEM Pusat, divisi Dalam Negeri | + Verifikasi RKT, Verifikasi Eksternal, Kelola Penanggalan | Tahap Dagri di RKT, proposal, LPJ, surat; mengesahkan jadwal |
| BEM Pusat, Sekretaris Jendral | + Verifikasi RKT, Verifikasi Eksternal, Risalah, Form Berkas | Tahap Sekjen; menentukan wajib LPJ |
| BEM Pusat, Kementerian Keuangan atau Bendahara | + Verifikasi RKT, Verifikasi Eksternal, Anggaran, Aset | Tahap Bendahara/Keuangan |
| DPM Pusat, Badan Anggaran, Pimpinan, atau Ketua/Wakil | + Verifikasi RKT, Verifikasi Eksternal | Tahap Banggar |
| BEM Pusat (siapa saja) | + Kelola Proker publik | Mengelola program kerja publik |
| Master | Semua | Semua tahap (mengganti peran) |
| Panitia voting | Menu kegiatan disembunyikan | Hanya e-voting |

## 4. Temuan (dari kode dan data nyata)
1. **Hak internal terlalu longgar.** Peran internal ditentukan dari gabungan posisi + divisi. Akibatnya:
   - Anggota biasa di divisi "Kementerian Keuangan" (BEM) atau "Divisi Keuangan" (Hima TKN) terbaca sebagai **Bendahara** dan bisa memberi suara bendahara; begitu pula divisi "Sekretaris Jendral" untuk suara sekretaris.
   - Posisi **"Ketua Divisi"** dan **"Wakil Ketua"** terbaca sebagai **Ketua organisasi**.
   - Posisi ganda seperti **Sekretaris I/II dan Bendahara I/II** (Hima, UKM) memakai satu slot yang sama: suara yang terakhir menimpa.
2. **Ejaan data.** UKM PMK memiliki posisi "**Bedahara**": tidak dikenali sebagai bendahara, sehingga persetujuan internalnya bisa macet. Ada juga "Kementrian", "Sekretaris Jendral" (ejaan "Jenderal" di berkas lain), dan spasi berlebih.
3. **Empat salinan aturan peran** yang tidak seragam: `AdminLayout`, `RktVerifikasi`, `VerifikasiEksternal`, `VerifikasiInternal` (satu yang rapi dan teruji ada di `utils/berkasRoles.ts`, tetapi hanya dipakai untuk Berkas). Nama kunci pun beda (`bem_keu` vs `bem_bendahara`). `VerifikasiEksternal` **tidak memeriksa organisasi**: divisi bernama "Keuangan" di HIMA atau UKM mana pun terbaca sebagai peninjau eksternal Keuangan, dan nama organisasi berawalan "dpm" langsung jadi Banggar.
4. **Server tidak membedakan jabatan.** Aturan Firestore hanya memeriksa organisasi: anggota organisasi mana pun boleh mengubah dokumen RKT/proposal/surat organisasinya, dan penugasan BEM Pusat boleh mengubah milik organisasi lain. Pembatasan "hanya Sekjen yang boleh X" hanya ada di tampilan.
5. **Menu tidak dijaga di tingkat rute.** Hanya halaman Master yang dibungkus pengaman rute; halaman verifikasi dijaga di dalam halaman masing-masing.
6. **Pengajuan RKT/proposal tidak mengecek jabatan.** Anggota biasa bisa mengirim atas nama organisasi.
7. Tidak ada surat masuk/keluar bernomor, arsip, atau disposisi lintas jabatan selain kolom di proposal (belum ada "e-office" sebagai satu modul).

## 5. Usulan arah (belum dikerjakan)
- **Satu sumber peran**: tabel tegas jabatan → peran (Ketua, Wakil, Sekretaris, Bendahara, Kepala Divisi, Anggota; plus peran peninjau Dagri/Sekjen/Keuangan/Banggar), memakai id tetap, bukan pencocokan kata. Semua halaman membaca satu fungsi (seperti `berkasRoles.ts`).
- **Slot jabatan**: pemegang Sekretaris I/II dan Bendahara I/II bisa sama-sama berwenang, tetapi suara dicatat per orang dan syarat "satu dari tiap peran".
- **Menu per jabatan** lewat tabel itu (mis. Anggota: hanya lihat; Kepala Divisi: ajukan proposal divisi; Ketua/Sekretaris/Bendahara: verifikasi internal; peninjau: verifikasi eksternal).
- **Modul e-office** di dalam Manajemen Kegiatan: surat keluar/masuk bernomor, disposisi, arsip per periode, memakai jalur D sebagai dasar.
- Pembatasan server per jabatan baru bisa tegas bila memakai Custom Claims (butuh Cloud Functions, di luar Spark). Alternatif di Spark: simpan peran di dokumen profil yang hanya Master tulis dan cek di rules lewat `get()`.

## 6. Perubahan yang sudah dikerjakan (23 Desember 2026, belum di-deploy saat dokumen ini ditulis)
Aturan peran kini satu sumber: `src/utils/jabatan.ts` (teruji, 39 tes). Menu, Verifikasi Internal, Verifikasi RKT, Verifikasi Eksternal, dan halaman pengajuan membacanya.

**Tingkat jabatan** dibaca dari posisi: Ketua, Wakil (Wakil Ketua/Presiden), Sekretaris, Bendahara, Kepala (Ketua Divisi, Menteri, Wakil Menteri, Koordinator), Anggota. Salah ketik umum ("Bedahara") ditoleransi.

| Aturan baru | Efek |
|---|---|
| Ketua/Wakil = **pimpinan** | Mengisi semua slot verifikasi internal (Ketua, Sekretaris, Bendahara). Menyetujui = ketiganya terisi sekaligus, tercatat "keputusan pimpinan" dengan namanya; menolak = kembali ke revisi. Melihat dan bertindak atas program/proposal **semua divisi** organisasinya (audit ke bawah). Di BEM Pusat mengisi tahap Dagri, Sekjen, Keuangan; di DPM Pusat tahap Banggar. |
| Slot internal | Slot Bendahara dipegang posisi Bendahara **dan seluruh anggota divisi Keuangan**; slot Sekretaris dipegang posisi Sekretaris **dan seluruh anggota divisi Sekretariat/Sekretaris Jendral**; slot Ketua hanya Ketua/Wakil (pimpinan). "Ketua Divisi" tidak dianggap Ketua organisasi. Sekretaris I/II dan Bendahara I/II: salah satunya cukup. |
| Peninjau eksternal dicek organisasinya | Hanya penugasan aktif di BEM Pusat/DPM Pusat. Divisi "Keuangan" di HIMA/UKM tidak lagi terbaca sebagai peninjau. |
| Pengajuan butuh jabatan | RKT, program, proposal, LPJ, jadwal, dan surat hanya bisa dikirim Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi. Anggota biasa melihat dengan pita pemberitahuan. (Atur di `bolehMengajukan`.) |
| Jabatan terikat periode | Penugasan hanya aktif bila labelnya sama dengan periode aktif (label kosong dianggap aktif). Begitu periode diganti, jabatan lama langsung tidak dipakai. |
| Arsip otomatis | Saat Master mengganti periode, jabatan lama dipindah ke `riwayat_jabatan`, akun tanpa jabatan tersisa kembali menjadi mahasiswa, dan hak server (`assignedEntityIds`) dihitung ulang. Pratinjau jumlahnya tampil di dialog; ada peringatan bila belum ada jabatan periode baru. Tombol "Arsipkan jabatan lama sekarang" mengulang bila perlu. |
| Riwayat jabatan | Profil (Admin → Profil) menampilkan jabatan aktif, berakhir, dan dicabut. Mencabut jabatan manual juga masuk riwayat. Master melihatnya di drawer pengguna. |

Yang sengaja **tidak** dibangun: nomor surat, surat masuk/keluar, disposisi. Pembatasan per jabatan di server tetap per organisasi (butuh Custom Claims untuk lebih dari itu).

Temuan 1, 2, 3, 6 di bagian 4 sudah ditangani; temuan 4 (server) dan 5 (rute) tetap berlaku.
