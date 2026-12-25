// Data uji KAYA untuk halaman publik (judul/nama sangat panjang, banyak item) agar uji tata letak HP menyerupai produksi.
// Mengapa perlu: halaman kosong tidak pernah memicu masalah tata letak yang baru muncul dengan data nyata (mis. daftar program
// Anggaran yang melebarkan halaman hingga tombol menu keluar dari layar HP). Jalankan SESUDAH `node e2e/seed.js` (hanya MENAMBAH data).
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

const LONG = 'Pelatihan Kepemimpinan Mahasiswa Tingkat Dasar dan Lanjutan Se-Politeknik Teknologi Nuklir Indonesia Tahun Akademik 2026/2027';
const PARA = 'Kegiatan ini bertujuan meningkatkan kapasitas pengurus organisasi mahasiswa melalui materi kepemimpinan, manajemen organisasi, komunikasi publik, dan pengelolaan anggaran. Peserta berasal dari seluruh program studi dan unit kegiatan mahasiswa. ';
const url = (t, c = '1e3a8a') => `https://placehold.co/800x500/${c}/ffffff?text=${encodeURIComponent(t)}`;
const day = (n) => new Date(Date.now() - n * 86400000);

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (let i = 1; i <= 8; i++) {
      await db.doc(`berita/b${i}`).set({
        judul: i % 2 ? LONG : `Berita ke-${i}: Mahasiswa Poltek Nuklir Raih Penghargaan Inovasi Teknologi Tingkat Nasional di Bidang Instrumentasi Nuklir`,
        deskripsi: PARA.repeat(2), isi: `<p>${PARA.repeat(4)}</p>`, kategori: i % 3 ? 'Kegiatan' : 'Prestasi', isPublished: true, isPinned: i === 1,
        dibuatPada: day(i), dibuatOleh: 'Humas BEM', views: i * 17, slug: `berita-${i}`, gambarList: [url(`Berita ${i}`)],
      });
    }
    for (let i = 1; i <= 8; i++) {
      await db.doc(`dokumen/d${i}`).set({
        judul: `${i % 2 ? 'Peraturan Keluarga Mahasiswa tentang Penyelenggaraan Pemilihan Raya dan Tata Cara Penetapan Hasil' : 'Pedoman Administrasi dan Persuratan Organisasi Kemahasiswaan'} Nomor ${i}/2026`,
        kategori: i % 2 ? 'Peraturan' : 'Pedoman', link: 'https://drive.google.com/file/d/example/view', iconName: 'FileText', isPublished: true, isPinned: i === 2,
        dibuatPada: day(i * 3), diperbaruiPada: day(i),
      });
    }
    for (let i = 1; i <= 6; i++) {
      await db.doc(`risalah_rapat/r${i}`).set({
        namaRapat: `Rapat Koordinasi Pengurus Harian dan Seluruh Kementerian tentang Evaluasi Program Kerja Semester ${i} dan Penyusunan Rencana Tindak Lanjut`,
        tanggalRapat: `2026-0${i}-1${i}`, notulensi: PARA.repeat(3), hasilKeputusan: `${PARA}\nKeputusan kedua yang cukup panjang untuk menguji pembungkusan teks pada layar sempit.`,
        daftarHadir: 'Ketua BEM\nSekretaris Jenderal\nMenteri Keuangan', actionItems: [{ id: 'a1', tugas: 'Menyusun laporan pertanggungjawaban', penanggungJawab: 'Sekjen', status: 'Belum' }],
        lampiran: [], isPublished: true,
      });
    }
    const status = ['Terlaksana', 'Berjalan', 'Direncanakan', 'Dibatalkan'];
    for (let i = 1; i <= 8; i++) {
      await db.doc(`program_kerja/pk${i}`).set({
        namaProgram: LONG, kementerianPelaksana: 'Kementerian Pengembangan Sumber Daya Mahasiswa dan Kaderisasi', periode: '2025/2026', statusProker: status[i % 4],
        tanggalPelaksanaan: `2026-0${(i % 9) + 1}-15`, deskripsiSingkat: PARA, targetPeserta: 120, jumlahPesertaRealisasi: 98, detailPelaksanaan: PARA,
        capaianKualitatif: PARA, kendala: PARA, saranUmum: PARA, linkLPJ: 'https://drive.google.com/file/d/lpj/view',
      });
    }
    for (let i = 1; i <= 8; i++) {
      await db.doc(`inventaris_aset/a${i}`).set({
        namaAset: `Proyektor Portabel Resolusi Tinggi dengan Layar Tripod dan Perlengkapan Kabel Lengkap Unit ${i}`, kodeAset: `INV-2026-${String(i).padStart(4, '0')}`,
        lokasiPenyimpanan: 'Ruang Sekretariat BEM Gedung Student Center Lantai 2 Sayap Timur', statusKondisi: i % 3 ? 'Baik' : 'Rusak Ringan', dapatDipinjamkan: true,
        statusPeminjaman: 'Tersedia', jumlahAset: i, tanggalPerolehan: '2025-08-17', tipePerolehan: 'Pembelian', images: [url(`Aset ${i}`, '0f766e')], isPublic: true,
      });
    }
    for (let i = 1; i <= 6; i++) {
      await db.doc(`pengumuman/p${i}`).set({
        judul: `Pengumuman Penting ${i}: Jadwal Pemilihan Raya, Tata Cara Pemungutan Suara, dan Persyaratan Pemilih Tetap Keluarga Mahasiswa`,
        isi: PARA.repeat(3), kategori: ['info', 'penting', 'sukses', 'peringatan'][i % 4], targetType: 'umum', createdAt: day(i), isPublished: true, tautan: 'https://example.ac.id/info',
      });
    }
  });
  await env.cleanup();
  console.log('data kaya ditambahkan (berita, dokumen, risalah, proker, aset, pengumuman)');
})().catch((e) => { console.error(e); process.exit(1); });
