# Daftar kerja lanjutan (disusun Minggu 1 Nov 2026 siang; untuk dikerjakan sore)

Pemilihan: **Selasa 3 Nov 2026**. Keadaan: situs produksi masih commit `149f927` (31 Okt). **Semua perubahan di bawah masih LOKAL, belum commit, belum deploy.** Tidak ada yang tayang tanpa persetujuan pemilik situs.

Urutan kerja yang disarankan: **A (verifikasi) → B (selesaikan sisa agen secukupnya) → keputusan deploy (G) → tugas pemilik (E) → sisanya sesudah pemilihan.**

## A. Verifikasi yang WAJIB sebelum apa pun tayang
1. Jalankan ulang, pada build yang memuat perbaikan terakhir (build lama `build_reg3` belum memuatnya):
   - `cd tests && npm run rules` (target: semua lulus; skenario baru "KPU di DPT bisa mencoblos" dan "K2 sah: sebelum ada suara, KPU menyiapkan kandidat" belum pernah dijalankan);
   - e2e e-voting `flow.js` (target **61 langkah**; sebelum perbaikan 20 langkah gagal karena aturan terlalu cepat mengunci kandidat/mode TPS; `flow.js` sudah diubah supaya Master menyalakan mode TPS lewat DB sebelum F1);
   - e2e `tahap5.js` (T4 sudah disesuaikan ke tombol "Ya, Hapus");
   - lalu `registrasi`, `tahap6`, `tahap7`, `stability`, `publikasi` (putaran terakhir lulus semua).
2. `npm run lint` (0 peringatan), `npm run typecheck`, `npm run test:ci` (terakhir 110 tes lulus). Jalankan lagi setelah perubahan apa pun.
3. **Tinjau tangkapan layar yang berubah** (`scratchpad/final1`, perbandingan terhadap keadaan sebelum agen bekerja). Di 320 px, 26 halaman melewati ambang 0,3%; di 768 px, 23. Sebagian disengaja (halaman yang diperbaiki), tetapi **buka satu per satu dan pastikan tidak ada yang rusak**, terutama yang berubah besar: `admin` (34%), `keterbukaan-informasi/program-kerja` (15%), `admin/dashboard-pemilih` (14%), `konfigurasi-sistem` (11%), `admin/layanan` (11%), `konfigurasi-wa` (11%), `admin/histori` (9%), `admin/struktur` (8%), `pinjam-sc/sukses` (8%), `verifikasi-internal` (8%), `request-pemilihan` (7%), `manajemen-pengguna` (7%), `pengumuman` (3%), `kalender` (2%), dan di 768 px `perencanaan-rkt` (7%), `root` (5%), `pinjam-sc` (5%). Hasil 1920 px belum selesai dibaca.
4. Kekhawatiran khusus dari perubahan agen (periksa tampilannya, build tidak memperingatkan): kelas pembungkus CSS baru (mis. `.daftar-page`) harus terpasang di SEMUA cabang render (memuat/kosong/galat); `DetailModal` di `AdminPublikasi.jsx` dipindah keluar komponen (pastikan semua props terkirim); `PanitiaKelolaPemilih` ditulis ulang besar (alur C7 e-voting "masukkan semua ke DPT" lulus di putaran terakhir, tetapi UI barunya belum dilihat).

## B. Pekerjaan agen yang belum selesai (agen dihentikan 1 Nov sekitar 11.25 karena batas sesi; hasil tersimpan di berkas)
Selesai dan sudah dilaporkan: **pengumuman**, **panel admin/Master**, **audit keamanan e-voting** (hanya membaca).

| Agen | Sudah | Belum / terpotong |
|---|---|---|
| DPT dan panel panitia | `PanitiaKelolaPemilih` (+ `src/utils/dptTools.ts` dan uji) dinyatakan selesai dan lolos lint | `PanitiaKelolaKandidat` baru mulai; **belum ditinjau:** `PanitiaPengaturan`, `PanitiaRingkasan`, `AdminMasterVoting` |
| Halaman publik inti | sebagian kecil (Beranda, Berita, Dokumen, Struktur, DetailBerita, KalenderPublik, BeritaTerbaru berubah) | berhenti tepat saat "Beranda edits"; luapan `/kalender` 68 px di 320 dan 28 px di 360 **SUDAH hilang** (crawl 1 Nov sore: 0 luapan di semua ukuran); Navbar/Footer/index.css/Tentang/Layanan/Terms/NotFound belum jelas |
| Layanan publik dan publikasi | sebagian (FormPeminjamanSC, PublicAsetPage/Proker/Risalah, AbsensiSC, HalamanSukses, DetailAset berubah; combobox diperbaiki manual) | terpotong; luapan `/keterbukaan-informasi/inventaris` 16 px di 320 **SUDAH hilang**; layanan berkas (Portal/Form/Lacak) dan halaman `publikasi/*` belum jelas |
| Area setelah login | `DaftarPemilihan`, `DashboardPemilih`, `HasilPemilihan`, `RequestPemilihan` berubah (pelingkupan CSS, keadaan galat/kosong) | terhenti di tengah `DashboardPemilih`; `AdminLayout` (sidebar HP), `Admin.jsx` (dasbor macet "Memuat Dashboard..."?), `AdminProfil` belum |
| RKT dan kegiatan | `VerifikasiEksternal`, `RktPengajuan`, `RktVerifikasi(.parts)`, `AdminPublikasi`, `VerifikasiInternal`, `PengajuanSurat`, `RktProgramList` berubah | terpotong; **3 baris rusak karena backtick dimakan shell sudah saya perbaiki**; periksa `/admin/perencanaan-rkt/input-program` ("Memuat Data Program Kerja..." saat dibuka mahasiswa: macet selamanya?) |

Cara melanjutkan: kirim pesan ke agen yang sama (kerjanya tersimpan) atau kerjakan langsung. **Hati-hati:** agen menulis lewat shell dan pernah merusak backtick; setelah tiap sesi agen jalankan lint + `git diff` untuk pola ``` `n ``` dan `${` di luar backtick.

Daftar berkas yang agen panel admin laporkan **belum ditinjau mendalam** (hanya galat/aria/modal/CSS): `AdminAnggaran(.parts)`, `AdminAset`, `AdminPeminjamanSC(.parts)`, `KelolaPenanggalan` (alur verifikasi Dagri), `KelolaPublikasiInfo`, `KelolaPeminjamanSC`, `AdminBerkas`, `AdminRisalah`, `AdminProker`, `KelolaBerita` (form/unggah), `AdminStruktur` (form anggota). Esc penutup modal baru ada di Manajemen Pengguna dan `AdminOrganisasi`. Kueri `AdminOrganisasi` memakai `where("role_global","in",["admin","master"])`: perlu dicoba di emulator.

## C. Belum dikerjakan sama sekali
1. **Dua bahasa (Indonesia + Inggris).** Belum dimulai. Perlu kerangka terjemahan (kamus + penyimpan pilihan bahasa + tombol pengalih), teks Inggris yang baik. Usulan: pisah, jangan sebelum pemilihan selesai; mulai dari halaman publik dan alur login/daftar.
2. **Uji e2e pengumuman di browser**: tamu hanya melihat yang terbit dan publik, draft tak terlihat, Master membuat/menerbitkan/mengedit, kedaluwarsa akhir hari, tipe `pengurus`. Data seed uji tidak memuat pengumuman (hanya keadaan kosong yang terlihat di tangkapan layar).
3. **Kalimat petunjuk di layar "Cek email"** bahwa halaman konfirmasi Google berbahasa Inggris (opsi "deploy + petunjuk"): belum dibuat.
4. (Luapan layar `/kalender` dan `/keterbukaan-informasi/inventaris` sudah teratasi.) Satu "tombol-ikon-tanpa-label" muncul di Manajemen Pengguna: cari tombolnya lewat Playwright. Catatan "target-kecil" (tombol sentuh <30 px) di tabel Manajemen Pengguna dan beberapa halaman: sifatnya saran.
5. Perbandingan 1920 px dan tinjauan visual belum dibaca.
6. Perbaikan UI/UX halaman publik (usulan sebelum audit: inkonsistensi tanggal, pesan kosong Pengumuman, hitungan Kontributor, dll.): sebagian ditangani agen, belum diverifikasi.

## D. Keamanan: diperbaiki lokal vs sengaja ditunda
**Diperbaiki lokal (menunggu deploy, semuanya diuji emulator):**
- `users` create: tak bisa menanam `isVerifiedStudent:true` atau kolom hak istimewa saat daftar.
- `users` update oleh panitia: tak bisa menulis `role`, `role_global:'panitia'`, `panitiaVotingEventIds`, `isVerifiedStudent`, `assignments` pada akun lain (dulu panitia mana pun bisa menjadikan akun lain Master lewat `{role:'master'}`); klausa admin diberi daftar tolak yang sama.
- Event berjalan: setelah mulai, panitia tak bisa mengubah `tanggalMulai`, memperpanjang `tanggalSelesai`, membuka ulang bilik, mengurangi `pemilihUids`; `kandidat`/`slotAktif`/`allowAbstain`/`isOfflineMode` terkunci setelah **suara pertama**.
- `hasil`: hanya Master dan panitia event; pemilih baru bisa membaca setelah diterbitkan **dan** bilik tutup.
- `pengumuman`: draft tak terbaca tamu/mahasiswa; admin non-Master tak bisa membuat tipe `umum`.
- Manajemen Pengguna: pengaman peran Master/KPU (`roleSafety`); halaman lama "Verifikasi User Lama" dinonaktifkan.

**Ditunda sampai sesudah pemilihan (risiko mengubahnya sekarang lebih besar):**
- DPT (nama/email/NIM di array `pemilih`) terbaca akun login non-anonim mana pun → pindah ke subkoleksi privat.
- `kiosk_tokens` `get`/`list` tidak dibatasi per event; suara pecahan (0,5 + 0,5); `email_verified` tidak diperiksa di jalur suara; `histori` bisa dipalsukan; `assignedEntityIds` bisa ditulis admin pada akun lain.
- `isAdminOnly()` galat bagi admin tanpa kolom `role` (bug lama): admin modern tidak bisa membuat pengumuman; **jangan diperbaiki dulu**, itu memperluas hak admin.
- Anonimitas suara hanya level aplikasi (`lastVote.uid` berubah bersama hasil); kuras kuota Spark secara sengaja.
- Perbarui `docs/EVOTING_V2.md`: klaim "panitia tidak bisa mengubah/mencabut setelah mulai" kini benar untuk aturan baru, tetapi harus disinkronkan dengan kenyataan setelah deploy; tambahkan butir audit ke `CHECKLIST_PEMILIHAN.md`.

## E. Tugas pemilik (Console, Hostinger, operasional)
1. **Email uji `+uji1`** (Inbox atau Spam, SPF/DKIM/DMARC, klik tautan), sebelum menekan **Apply Custom Domain** (berlaku untuk seluruh proyek; cara membatalkan tidak terdokumentasi). Domain `bempolteknuklir.site` sudah *Verification complete*.
2. Simpan template **reset password**: From `reset`, logo `https://bem-poltek.web.app/logo-bempoltek2.png` (+ gaya `.header img` lebar), © 2026, tautan Website ke `https://bem-poltek.web.app/`, Sender name `BEM Poltek Nuklir`.
3. **Project settings → Public-facing name** = `BEM Poltek Nuklir`.
4. Hosting: tambah `www.bempolteknuklir.site` sebagai pengalihan (saat ini `www` memberi galat sertifikat).
5. DNS Hostinger: rekor `_dmarc` (`v=DMARC1; p=none;`); perpanjangan otomatis, 2FA, kunci domain.
6. **Matikan provider Anonymous** (Authentication → Sign-in method); kode tidak memakainya. Tes sesudahnya: login mahasiswa dan login petugas TPS.
7. **Blaze + budget alert** sebelum hari-H (serangan kuota Spark); pertimbangkan App Check (uji dulu).
8. Periksa koleksi `users` di Console untuk kolom `role` bernilai `master`/`admin`/`petugas`, `role_global` panitia/admin/master yang tidak dikenal, dan `panitiaVotingEventIds` mencurigakan (mendeteksi eskalasi yang mungkin sudah terjadi).
9. DPT: bandingkan jumlah `pemilihUids` dengan daftar resmi; cari NIM/email ganda; pastikan semua anggota DPT berstatus disetujui dan email terverifikasi; **pastikan semua anggota KPU sudah berstatus disetujui sebelum ditunjuk** (tab Pending tidak mengurus akun berperan KPU).
10. Cadangan data sebelum bilik dibuka (`docs/BACKUP.md`); gladi bersih di hari LAIN dari pemilihan (**1 Nov atau 2 Nov sebelum ±14.00 WIB**); Master menetapkan status `selesai` tepat saat jendela ditutup.
11. Umumkan ke mahasiswa: pakai Gmail pribadi, cek Spam/Promosi, tombol "Kirim ulang"; setujui pendaftar baru dan susun DPT (Manajemen Pengguna → Pending).
12. Formulir **Email delivery help** Firebase (isi sudah disiapkan; kirim setelah email uji supaya ada tanggal/jam kirim); tanya syarat membuka kunci Action URL kustom (`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`).
13. Lama: pasang gateway Apps Script (WA Fonnte dan AI Gemini mati di produksi sampai itu), rotasi kunci bocor, hapus folder liar `C:\c`, situs LMS Poster di domain mati.
14. Jangan jalankan `auth-cleanup-unverified.js --yes` sebelum hasil diumumkan.

## F. Keputusan yang menunggu pemilik
- **Deploy sebagai pengecualian code freeze**: semua perubahan lokal (aturan Firestore + hosting) sekaligus, atau hanya yang kritis (aturan + perbaikan Register)? Rekomendasi: aturan + semua yang lulus uji penuh, setelah bagian A selesai.
- Sertakan "petunjuk" halaman Google berbahasa Inggris atau tidak.
- Dwibahasa: sebelum atau sesudah pemilihan (rekomendasi: sesudah).

## G. Rencana deploy (setelah A lulus dan ada persetujuan)
1. `npm run build` produksi → commit (dengan trailer Co-Authored-By) → `npx --no-install firebase deploy --only hosting,firestore:rules --project bem-poltek` (aturan dan hosting bersamaan).
2. Uji asap produksi tanpa membuat akun: rute utama, `/pengumuman` sebagai tamu, `/admin/manajemen-pengguna` (pengalihan), probe anonim koleksi sensitif tetap 403 (`scratchpad/probe-firestore.js`).
3. Pengembalian bila ada masalah: deploy ulang aturan dan situs dari commit `149f927`.

## H. Catatan perkembangan 1 Nov sore
- **Uji kompatibilitas versi TAYANG (commit 149f927) terhadap aturan BARU** (dibangun dan diuji dengan skrip ujinya sendiri): pendaftaran 24/24, Tahap 6 5/5, Tahap 7 8/8; e-voting 51/61, semua kegagalan ada di blok TPS (F1-F10, G5) karena skrip lama menyalakan mode TPS lewat KPU sesudah suara online, yang kini sengaja hanya boleh Master. Blok A-E dan G1-G4 lulus. Jadi menayangkan ATURAN SAJA aman bagi pemilih, KPU, dan alur online.
- Hasil pada build baru: e-voting 61/61 (dengan F1 disesuaikan: Master menyalakan TPS lewat DB), pengumuman 6/6, pendaftaran 27/27, Tahap 7 8/8, aturan 283 skenario.
- Paket tampilan Login/Daftar/Lupa Sandi **sudah dikerjakan** (disetujui pemilik): Lupa Sandi disamakan dengan Login; ruang kanan untuk ikon mata; jarak NIM/Program studi tidak dobel; `aria-pressed`; petunjuk "Ingat saya". Menunggu hasil e2e.
- Hasil uji penuh terakhir: aturan 283 skenario lulus; Tahap 5 11/11, pendaftaran 27/27, Tahap 6 5/5, Tahap 7 8/8, stabilitas 6/6, publikasi 5/5; e-voting: 61 langkah dengan perbaikan F1 (Master menyalakan mode TPS lewat DB) sedang diuji ulang.
- Dokumen diperbarui: `CHECKLIST_PEMILIHAN.md` (bagian 2b), `EVOTING_V2.md` (kunci setelah mulai).

## I. Tinjauan visual 1 Nov sore (sebelum deploy gabungan)
- Ditinjau langsung (tangkapan layar sebelum/sesudah agen bekerja): /admin (34% hanyalah tangkapan lama saat masih "Memuat Dashboard..."), arsip program kerja, dasbor pemilih, konfigurasi sistem/WA, layanan, log audit, struktur, Pinjam SC (tiket), request pemilihan, manajemen pengguna (HP + desktop), kalender, organisasi, verifikasi internal/publikasi, Beranda 768 (keadaan kosong berita kini jelas), perencanaan RKT 768, pinjam-sc 768, Login/Lupa Sandi/Daftar (320 + 1920). **Tidak ada regresi ditemukan.**
- Halaman DPT baru (Verifikasi Pemilih) diperiksa di desktop/tablet/HP: ringkasan, per-prodi, peringatan akun perlu dicek, ekspor CSV, kunci pencabutan setelah bilik dibuka; tanpa luapan dan tanpa galat halaman. Sidebar admin HP (Master dan mahasiswa) bekerja, tertutup = inert.
- Catatan kecil: kolom tanggal kedua di Log Audit mepet tepi kartu di 320 px; daftar menu Master di HP tertutup sebagian oleh tombol Logout saat belum digulir (bisa digulir).
- **Belum ditinjau:** halaman Pengaturan/Ringkasan KPU dan Master E-Voting dari sisi tampilan baru, Admin dasbor lanjutan, AdminProfil, halaman publik inti sisa (Navbar/Footer/Tentang/Layanan/Terms), layanan berkas dan publikasi, sisa halaman RKT.

## J. Halaman publik inti + dwibahasa (1 Nov malam)
- Agen 3 selesai (kode saja, belum diuji browser): luapan /kalender 320/360 diperbaiki; tautan mati `/pemilihan` -> `/admin/pemilihan` (Beranda, Navbar); banner pemilihan Beranda menunggu login pulih; DetailBerita tidak lagi gagal karena penambahan `views` ditolak rule; Struktur memakai `getDoc` satu dokumen (bukan `getDocs master_metadata`); Navbar: breakpoint desktop 1280px, menu geser inert saat tertutup, lonceng di HP; LoadingSpinner tidak lagi menutupi Navbar. Teks Indonesia yang sengaja berubah: "Hot" -> "Populer", alt "Loading..." -> "Memuat halaman...", placeholder Direktori/Dokumen, "BARU" tanpa emoji, Terms h2 -> h1.
- Modul kamus: common, nav, footer, pengumuman, home, news, documents, services, structure, about, terms, calendar, directory, misc. Rencana dan konvensi: `docs/DWIBAHASA.md`; uji browser: `tests/e2e/bahasa.js`.
- Tautan Direktori ditambahkan ke menu Informasi (desktop + HP), karena `/direktori` sebelumnya tidak terhubung ke mana pun.
- DITUNDA sesudah pemilihan: `<main paddingTop:65px>` di App.jsx vs Navbar 88px (menggeser semua halaman 23px; perlu audit tiap halaman, AdminLayout, NotFound); rules `views` berita untuk tamu (hitungan "Dilihat" berita kini gagal senyap); kelas CSS global bocor (`.modal-overlay`, `.page-title`, `.stat-card` di StrukturPublic.css dan EventDetailModal.css) perlu audit sebelum di-scope; tombol hapus pencarian Layanan 28px.

## K. Layanan publik + Publikasi (agen 4, 1 Nov malam; kode saja, belum diuji browser saat ditulis)
- Modul kamus baru: disclosure, booking, berkas, publikasi (id + en). Pemeriksa `check-keys` (799 kunci statis) tidak menemukan kunci yang hilang.
- Bug nyata yang diperbaiki: listener `onSnapshot` Publikasi bocor (kuota baca); filter dan tautan Bantuan hilang di HP; pesan "Sedang Diverifikasi" menyesatkan untuk ID tak dikenal; QR kini lokal (`qrcode.react`, tidak memanggil api.qrserver.com) dan meng-encode ID ber-"/"; tombol "Edit" karya Approved (selalu ditolak aturan) diganti "Ajukan koreksi"; `PublikasiSubmit` tidak lagi mengirim kolom terlarang saat "Lanjut Edit Form"; terjemahan MyMemory >500 karakter tidak lagi menyimpan pesan galat sebagai abstrak; Inventaris meluap 16px di 320; balapan permintaan filter Inventaris; cek ketersediaan SC yang gagal tidak lagi tampil "Jadwal sudah terisi"; tanggal lampau ditolak di form SC; ID tiket berkas kini `BEM-<tahun>-<8 karakter acak>` (aturan `submissions` hanya mensyaratkan `ticketId == submissionId`, jadi aman).
- **PERLU KEPUTUSAN PEMILIK (privasi, bukan urgent untuk 3 Nov):** cermin `repository_public` tidak membawa `visibilitas`, jadi karya Embargo/Internal Campus tetap membuka `file_url` ke publik. Usul: `AdminPublikasi`/`sync-publikasi` tidak menyalin `file_url`/`file_view_url` bila `visibilitas != 'Open Access'`.
- Usul aturan (DITUNDA, perlu uji emulator): `risalah_rapat` dan `inventaris_aset` memakai `isPublished == true || isAdmin()`; untuk tamu, `isAdmin()` dievaluasi dengan `request.auth` null. Perilaku hasil tetap benar (ditolak untuk draft), tetapi lebih rapi bila `(request.auth != null && isAdmin())`.
- PEMILIK harus cek: e-mail/WhatsApp bawaan halaman Kontak Publikasi (`bem@polteknuklir.ac.id`, `6285161924113`) masih aktif atau tidak.
- Belum diterjemahkan ke Inggris (sengaja): FAQ bawaan Bantuan (18 butir, dicocokkan lewat kata kunci Indonesia), KaryaSaya, PublikasiSubmit, dokumen cetak resmi (tanda terima/LoA), konten dinamis Firestore.
- Belum ada indeks komposit untuk kombinasi filter Inventaris (kondisi + lokasi); bila Firestore menolak, halaman menampilkan "kurangi filter".

## L. Halaman "Cara Memilih" + sidebar panel (1 Nov malam)
- **/cara-memilih** (publik, dwibahasa, statis; tidak membaca Firestore): hero + CTA, bilah bagian lengket, pemberitahuan jadwal, 6 langkah (buat akun, verifikasi e-mail, persetujuan, DPT, bilik, hasil), tab jalur Daring/TPS (WAI-ARIA tabs, panah kiri/kanan), persiapan + keamanan, 11 tanya jawab (`<details>`), bantuan. Teks UI dikutip persis dari layar pemilih (Daftar Pemilihan, "Masuk Bilik Suara", "Kirim Suara", "Ya, Kunci Suara", "Proses Berhasil!", "Masukkan Kode Token", dll.); bila teks layar itu berubah, perbarui `src/i18n/locales/{id,en}/vote.js`. Tautan ada di menu Informasi (desktop + HP), footer, dan banner pemilihan Beranda. File: `src/pages/CaraMemilih.jsx/.styles.js`.
- **PERLU DIPASTIKAN PEMILIK:** isi panduan menyebut hal-hal yang dikonfirmasi dari kode/dokumen (jalur daring vs TPS, token 6 digit, sesi 15 menit, kunci suara tak bisa dibatalkan, hasil hanya jumlah suara). Pembaca harus mencocokkan dengan kebijakan panitia: apakah KTM diminta di TPS (ditulis "siapkan KTM atau identitas lain yang diminta petugas"), dan jalur mana yang dipakai pada 3 Nov (panduan menyuruh pemilih mengikuti pengumuman panitia, jadi UMUMKAN jalurnya di Papan Pengumuman).
- **Sidebar panel setelah login** (`src/layouts/AdminLayout.jsx`): tetap laci dengan tombol Menu di semua ukuran layar (keputusan pemilik sebelumnya). Baru: kartu profil (nama, e-mail), kartu jabatan aktif ringkas (pengalih jabatan bila punya lebih dari satu), Portal E-Voting ditaruh paling atas dan terbuka (Panel KPU lebih dulu saat berperan sebagai panitia), penanda halaman aktif (garis biru) dan titik pada grup tertutup yang berisi halaman aktif, remah roti grup di header, tombol "Menu" berlabel di layar lebar, pencarian menu dengan Enter (buka hasil pertama) dan Esc (kosongkan), target sentuh 44px, gulir tipis, "Lihat Situs Publik" di kaki. Logika hak akses menu TIDAK diubah (satu fungsi `isItemVisible` untuk tampilan dan pencarian). Uji: `tests/e2e/cara-memilih.js` (M1–M6, N1–N3).

## M. Dwibahasa area login + tinjauan visual (1–2 Nov malam)
- Modul kamus baru: `voter` (Daftar Pemilihan, Bilik Utama Saya, Hasil, Ajukan Pemilihan; 137 kunci), `panel` (sidebar, header, layar status akun, Profil Saya, Ringkasan bagian mahasiswa; ±218 kunci), `karya` (Karya Tulis Saya, Upload Karya; 231 kunci). Total kamus 1.783 kunci id = en. Peta: `docs/DWIBAHASA.md` tahap 3a.
- SENGAJA BELUM diterjemahkan (tahap 3b): Bilik Suara, Login Petugas Bilik, Registrasi TPS, panel KPU/Panitia (jalur yang mencatat suara), blok Ringkasan admin/ormawa/Master, seluruh halaman admin lain, komponen bersama `ConfirmDialog`/`Toast` (teks internal "Tutup", "Memproses..."), dokumen cetak (tanda terima, LoA, berita acara).
- Tinjauan visual halaman penuh (HP 390, tablet 768, laptop 1366; Indonesia dan Inggris) dilakukan dengan skrip tangkapan layar berpotongan. Perbaikan hasilnya: lonceng ganda di HP (header panel dihapus; lonceng bilah situs selalu ada), tombol menu panel memakai ikon panel samping + label "Menu" (dulu mirip tombol menu situs), kartu "form belum tersedia" Layanan Berkas menempel tepi layar, kartu jabatan mahasiswa tampil "Mahasiswa" (dulu "Guest" + baris strip), Portal E-Voting dipindah tepat sesudah Ringkasan/Profil (dulu terdorong ke bawah oleh menu admin pada Master), lokator `flow.js` C2 (remah roti kini memuat teks yang sama dengan nama grup).
- Temuan agen KaryaSaya/PublikasiSubmit (belum diperbaiki, tidak ada perubahan logika): (1) modal Edit KaryaSaya: peran pembimbing baru bernilai 'Pembimbing' yang bukan opsi `<select>`; (2) modal klaim memakai `profil.namaTampilan` tanpa `?.`; (3) efek inisialisasi PublikasiSubmit bergantung pada objek `profil` (bisa menimpa isian bila identitas objek berganti); (4) `handleArrayChange` memutasi state langsung; (5) `URL.createObjectURL` dibuat tiap render tanpa `revokeObjectURL`. Semuanya sesudah pemilihan.
- Catatan kecil: toast "Direktori nama disinkronkan" di Manajemen Pengguna sempat menutupi tombol Logout sidebar di HP (hilang sendiri).

## N. UI HP panel + Direktori/Profil Organisasi + pengelola profil (2 Nov, LOKAL, BELUM dideploy)
- **Hamburger hilang di Transparansi Anggaran (HP):** akar masalah = kolom grid `1fr` tidak boleh lebih sempit dari isinya; nama program panjang (`nowrap`) dan kartu ringkasan melebarkan tata letak (layout viewport) sampai 760px/367px, sehingga bilah menu yang menempel di tepi ikut keluar layar. Diperbaiki di `PublicTransparencyPage.css` (`minmax(0,1fr)`, `min-width:0`, nama program boleh turun baris). **Pelajaran:** halaman kosong tidak memicunya dan metrik `scrollWidth` buta pada konten yang dipotong; pakai `tests/e2e/crawl-mobile.js` (emulasi HP sungguhan, data kaya dari `seed-rich.js`, `seed-organisasi.js`, `seed-anggaran.js`).
- **Panel KPU + Manajemen E-Voting Master di HP** (hanya CSS + className; logika/teks tak berubah): Ringkasan, Pengaturan (kartu terpotong di tepi kanan), Kelola Kandidat, Pemilih, Master Voting. Jarak sisi `.admin-content` di HP 10-12px; `.admin-main-container{min-width:0}`.
- **Direktori** (`/direktori`): 5 kategori (BEM/DPM/MM/HIMA/UKM + Semua) dengan jumlah, pencarian, filter "pendaftaran dibuka", urutan, tag, status filter di URL, kartu kaya. **Profil** (`/organisasi/:id`): hero, aksi cepat, bagian dinamis, galeri, struktur, kontak. Kontrak data: `src/utils/orgProfile.ts`; logika: `src/utils/orgDirectory.ts`.
- **Pengelola profil** (`/admin/profil-organisasi`, menu "Profil Organisasi"): admin tiap organisasi mengisi profilnya sendiri. **Perubahan ATURAN `organisasi`** (admin organisasi boleh update kolom profil saja, dengan batas ukuran; create/delete tetap Master): uji aturan `tests/rules/tahap7.rules.test.js` (127 skenario) + semua uji lama hijau. Karena batas 1000 ekspresi aturan, penyimpanan ditulis dalam 4 kelompok (bisa sebagian; pesan galat menyebut yang sudah tersimpan).
- **TEMUAN, belum dikerjakan:** (1) `AdminStruktur` hanya bisa dibuka Master/BEM Pusat, jadi admin HIMA/UKM belum bisa mengelola struktur kabinet dan anggotanya sendiri; (2) aturan `kabinet/**` = `isAdmin()` (admin mana pun bisa menulis kabinet organisasi mana pun); perbaikan benar = halaman struktur per organisasi + aturan `kabinet` dibatasi `orgId`. Keduanya satu paket, sesudah pemilihan.
- **JANGAN deploy bagian aturan + Direktori sebelum hasil pemilihan diumumkan** (code freeze); CSS HP panel KPU/Master dan perbaikan Anggaran boleh didorong lebih awal bila pemilik setuju dan putaran uji penuh hijau.

## O. Perbaikan Publikasi + Berkas KM (13 Des 2026, LOKAL, BELUM commit/deploy)
- **Publikasi "kadang muncul, kadang tidak"**: `reconcilePublicMirror` (AdminPublikasi) menghapus semua cermin `repository_public` bila kueri `repository` gagal (daftar kosong) dan menghapus karya tanpa `created_at`. Kini membaca ulang SELURUH `repository` sendiri; bila gagal tidak menghapus apa pun; bila terbaca kosong tidak menghapus cermin. `syncPublicMirror` tidak lagi menurunkan views/downloads. Logika murni di `src/utils/publikasiMirror.ts` (+ `.test.js`); `scripts/sync-publikasi.js` memakai aturan yang sama.
- **Privasi `visibilitas`**: karya Embargoed/Internal Campus tidak lagi membawa `file_url`/`file_view_url` ke cermin publik; halaman detail menampilkan keterangan terkunci (kunci i18n `publikasi.restrictedEmbargo/Internal`). Kolom `visibilitas` ditambahkan ke daftar putih aturan `repository_public`. **PENTING: deploy hosting + `firestore:rules` BERSAMAAN** (klien baru menulis `visibilitas`; aturan lama menolaknya).
- **Aturan**: `repository_public` penghitung views/downloads hanya boleh naik tepat 1; `submissions` `list` hanya Master/admin BEM Pusat/admin DPM Pusat (dulu `isAdmin()`), `create` dibatasi <= 40 kolom. Uji: `tests/rules/tahap8.rules.test.js` (31 skenario; ikut `npm run rules`).
- **Berkas KM**: halaman kini berjudul "Verifikasi Berkas KM" (sama dengan menu) dengan penjelasan SI-BERKAS; menu dipindah ke grup Manajemen Kegiatan dan hanya tampil untuk Master + verifikator (`src/utils/berkasRoles.ts`: Sekjen/Dagri/Keuangan harus di `bem_pusat`, Banggar di `dpm_pusat`); halaman memakai profil dari AdminLayout (tanpa auth sendiri) dan tidak memuat daftar bila tak berhak. Uji e2e `tests/e2e/berkas.js` (B1-B4).
- Dihapus (kode mati): `KelolaAdmin.jsx` (+styles), `ImageSlider.jsx`. `.gitignore` kini mengabaikan `firestore-debug.log` (dua berkas log lama MASIH terlacak: `git rm --cached scripts/firestore-debug.log tests/firestore-debug.log`).
- **Belum dikerjakan**: `PUBLIKASI_GAS_API_KEY` masih tertanam di klien (perlu dipindah ke gateway Apps Script lalu diganti); notifikasi status ke pengaju Berkas; keputusan menyatukan SI-BERKAS dengan alur Pengajuan Kegiatan; kolom form Berkas yang janggal ("Template Surat Permohonan", "SK Narasumber", semua kolom berkas tidak wajib).

## P. RENCANA audit bug menyeluruh (disusun 17 Des 2026, DIJEDA atas permintaan pemilik; lanjutkan hanya bila pemilik memerintah)
Permintaan: cek seluruh sistem, terutama Publikasi dan Administrasi. Status: baru tahap 1 (baca kode) sebagian; tidak ada perubahan kode, tidak ada proses uji yang menyala.

**Tahap 1: Putaran uji otomatis penuh** (belum dijalankan). Skrip siap: `tests/run-suite.sh` (emulator Auth 9199 + Firestore 8090 dengan build `REACT_APP_EMU_FIRESTORE_PORT=8090 REACT_APP_EMU_AUTH_PORT=9199`; menyalin skrip yang menyebut port 9099 ke `*.tmp.js`; reset akun+data sebelum tiap uji; menjalankan flow, stability, tahap5/6/7, publikasi, berkas, pengumuman, pengaturan-kunci, bahasa(+auth,+panel), cara-memilih, direktori, profil-organisasi, registrasi; hasil di `<scratchpad>/suite/_status.txt`). Sebelum menjalankan: (a) bangun ulang bila sumber berubah; (b) mulai emulator dengan config di AKAR proyek (`firebase.e2e.tmp.json`, jalur rules `firestore.rules`; config di tests/e2e gagal "outside of project directory"); (c) mulai server statis `ROOT=<build> npm run e2e:serve`; (d) JANGAN menyentuh emulator proyek lain (`ptni-lms` memakai 8080/9099 secara berkala); (e) fase B: ulangi server dengan header produksi (`FB_JSON=../firebase.json CSP_CONNECT_EXTRA="http://127.0.0.1:* ws://127.0.0.1:*"`) lalu `node e2e/crawl.js` sebagai master dan `AS=v1`, serta `crawl-mobile.js`; (f) selesai: hentikan hanya proses sendiri, hapus `*.tmp.js` dan `firebase.e2e.tmp.json`, `git checkout` log emulator yang terlacak.
Juga jalankan: `npm run lint`, `npm run typecheck`, `npm run test:ci`, uji aturan (`cd tests && npm run rules`, sudah memuat tahap8), `scripts` `test:sync`.

**Tahap 2: Tinjau kode per area** (urutan): Publikasi (`PublikasiSubmit`, `KaryaSaya`, `PublikasiStatus`, `AdminPublikasi` sisa, `KelolaPublikasiInfo`), Administrasi (`UserManagement`, `AdminPengumuman`, `AdminDokumen`, `AdminStruktur`, `KelolaBerita`, `AdminAnggaran/Aset/Proker/Risalah`, `KelolaPenanggalan`, `AdminPeminjamanSC`, RKT + `activity/*`), E-voting (aturan `panitiaLiveEditOk`, `evotingV2.js`), aturan Firestore (cari `isAdmin()` terlalu longgar, `allow read: if true`), pengajuan publik (Berkas, Pinjam SC), akun (Register/Login/AuthAction), dan pemeriksaan data produksi baca-saja via REST (koleksi publik saja).

**Temuan sementara dari bacaan `PublikasiSubmit.jsx` (belum diperbaiki, belum dibuktikan di browser):**
1. `handleSubmit` tidak punya penjaga klik ganda: cek duplikasi (`getDocs`) berjalan SEBELUM overlay pemuatan muncul, jadi dua klik cepat bisa membuat dua dokumen untuk karya baru.
2. `submission_id` baru = `repo.bem/<tanggal>.<4 digit acak>`: hanya 9000 kemungkinan per hari, tabrakan membuat `PublikasiDetail` (kueri `where submission_id`) menampilkan karya yang salah. Perlu ID lebih panjang atau pengecekan keunikan.
3. Berkas Drive yang sudah terunggah menjadi yatim bila `addDoc/updateDoc` gagal sesudahnya.
4. `rejection_reason` lama tidak dibersihkan saat karya ditolak diajukan ulang.
5. Draf di `localStorage` menyimpan email + WhatsApp penulis dan tidak dihapus saat logout (komputer bersama).
6. Kunci publik EmailJS (`service_957o6ud`) tertanam di klien: siapa pun dapat memakai layanan itu untuk mengirim email.
7. Sudah tercatat sebelumnya, masih terbuka: `PUBLIKASI_GAS_API_KEY` di klien, temuan KaryaSaya (§M), notifikasi Berkas, kolom form Berkas yang janggal, `AdminStruktur`/aturan `kabinet`, DPT terbaca akun login mana pun, provider Anonymous aktif.

**Tahap 3: Laporan + perbaikan.** Laporan dikelompokkan Kritis/Tinggi/Sedang/Rendah dengan bukti (uji/baris kode); perbaikan hanya sesudah pemilik menyetujui daftarnya; tiap perbaikan disertai uji; TIDAK ada deploy atau commit tanpa perintah.

**Keadaan repo saat dijeda:** produksi masih commit `848fd9c` (bundle `index--wS_i7ri.js`); ±57 berkas lokal belum commit (Direktori/Profil Organisasi + perbaikan Publikasi/Berkas §O); lint/tsc/Jest 209/aturan 441/e2e publikasi+berkas hijau pada 13 Des.

## Q. Hasil audit dilanjutkan (21 Des 2026)
- **Putaran uji penuh (emulator, build dari pohon kerja terkini) HIJAU:** flow 61, stability 6, tahap5 11, tahap6 5, tahap7 8, publikasi 6, berkas 4, pengumuman 6, bahasa 4, bahasa-auth 5, bahasa-panel 5, cara-memilih 9, profil-organisasi 11, registrasi 27, pengaturan-kunci 4 (HARUS dijalankan sesudah `PARTS=A,B,C,D,E node e2e/flow.js`; gagal bila data dikosongkan), direktori 14 (D5 dulu tidak stabil karena membaca DOM sebelum daftar terurut; diberi jeda 500 ms di `tests/e2e/direktori.js`, 4 putaran bersih). Crawl header produksi: master 82 rute 0 bermasalah, `AS=v1` 82 rute 0 bermasalah.
- **Temuan HP 320px (`crawl-mobile.js`)**: tiga halaman admin elemen terpotong: `/admin/struktur` (`.btn-tambah-anggota`), `/admin/dokumen` (`.btn-secondary`), `/admin/kelola-berita` (bilah tab/cari/urut). Belum diperbaiki. Sekali putaran penuh 320px membuat tab peramban uji mogok ("Page crashed") sesudah ±40 halaman; tidak dapat direproduksi pada urutan yang lebih pendek (kemungkinan memori peramban uji, belum terbukti).
- **Celah dari perbaikan §O:** karya `Internal Campus` kini tak bisa dibuka siapa pun (berkasnya dihapus dari cermin publik, padahal FAQ menjanjikan mahasiswa login bisa). Butuh koleksi terpisah (mis. `repository_internal`, hanya untuk pengguna login terverifikasi) atau keputusan mengubah janji FAQ.
- Ringan: `settings/general` hanya bisa ditulis Master tetapi menu Kelola Layanan tampil untuk semua staf BEM (pesan gagal muncul, tidak crash). Admin organisasi mana pun masih bisa menulis `kabinet`, `pembina`, `pengaturan`, `layanan`, `repository_settings`.
- **Google Scholar (belum dikerjakan, menunggu pilihan pemilik):** situs SPA tanpa tag `citation_*`, `sitemap.xml` mengembalikan app shell, PDF di `drive.google.com`, 4 dari 9 karya berjenis "Karya Ilmiah Populer". Opsi: (1) halaman statis saat build + PDF tetap di Drive, (2) halaman statis + salin PDF ke hosting (rekomendasi; batas Spark 10 GB simpan/360 MB per hari), (3) taruh naskah di Zenodo. Pedoman: https://scholar.google.com/intl/us/scholar/inclusion.html
- `tests/run-suite.sh` memakai jalur scratchpad milik sesi; sesuaikan `SP` sebelum dipakai lagi.


## R. Google Scholar + penampil PDF tanpa Drive (23 Des 2026, lokal, belum commit/deploy)
- "Internal Campus" = hanya mahasiswa Poltek yang boleh mengunggah, terbuka dibaca siapa pun; hanya **Embargoed** yang terkunci (opsi Internal Campus dihapus dari formulir; data lama dinormalkan ke Open Access di cermin).
- `npm run build:site` = `vite build` + `scripts/build-scholar.js`: membaca `repository_public` (REST publik), mengunduh PDF dari Drive ke `build/pdf/<slug>.pdf` (+ `manifest.json`), membuat `build/karya/<slug>/index.html` (tag `citation_*`, Dublin Core, JSON-LD), daftar `/karya/`, `sitemap.xml`. "Karya Ilmiah Populer" tidak diajukan ke Scholar (opsi `--termasuk-populer`), PDF-nya tetap disalin. Cache PDF: `scripts/.scholar-cache` (gitignored).
- Penampil PDF.js (`PdfViewer.jsx`, pdfjs-dist 3.11.174, `isEvalSupported:false`) dipakai bila PDF ada di manifest; bila tidak, kembali ke iframe Drive + penutup pojok. Unduhan memakai salinan Hosting.
- "Karya Saya": tombol + panduan klaim Scholar (`ScholarClaim.jsx`).
- `.github/workflows/scholar-nightly.yml`: deploy hosting tiap malam; baru aktif bila rahasia `FIREBASE_SERVICE_ACCOUNT` dll. dibuat (belum ada remote GitHub di repo ini).
- Deploy pertama: `npm run build:site` lalu `firebase deploy --only hosting,firestore:rules`. Setelah itu kirim `https://bem-poltek.web.app/sitemap.xml` di Google Search Console agar lebih cepat ditemukan.
- Batas Spark: 10 GB penyimpanan, 360 MB transfer/hari (PDF 9 karya sekarang ±12 MB).

## S. Berita ringan, Struktur cepat, Layanan, halaman statis berita (23 Des 2026, lokal)
- Temuan: daftar berita mengunduh 7,2 MB (26 berita; 11 menyimpan gambar base64 di dokumen, terbesar 989 KB dari batas 1 MiB). Berita baru sudah diunggah ke Drive (kompres 1024 px), jadi tidak perlu koleksi ringkas/aturan baru.
- `KelolaBerita.jsx`: panel "Pindahkan gambar lama ke Drive" (hanya `gambarList`, tanggal/penulis tak berubah) + gambar base64 yang tersisa ikut dipindah saat berita diedit. `src/utils/beritaImages.ts` (+tes). Kartu memakai `cardImage()` (Drive `sz=w640`). WAJIB dijalankan sekali oleh Master/BEM Pusat di panel Kelola Berita (belum diuji ujung-ke-ujung karena butuh login + Drive).
- `scripts/build-berita.js` + `scripts/lib/berita.cjs`: `/berita/<slug>/index.html` = salinan index.html dengan tag og/JSON-LD NewsArticle + gambar sampul disalin ke `/img/berita/`; sitemap diperbarui; React tetap mengambil alih. `npm run build:site` kini menjalankan vite + build-scholar + build-berita.
- Struktur: salinan data di localStorage (`struktur_publik_v1`; kunjungan ke-2: 7,4 dtk -> 0,6 dtk), kerangka (skeleton), nama dirapikan (`personName.ts`), label statistik tidak terpotong.
- Layanan: keterangan "Buka formulir" + `aria-haspopup`, tinggi kartu minimum, deskripsi 3 baris.
