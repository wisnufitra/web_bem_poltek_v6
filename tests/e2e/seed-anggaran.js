// Data uji ANGGARAN realistis untuk halaman Transparansi Anggaran (nama program panjang). Jalankan sesudah seed.js.
// Menambah data anggaran realistis ke emulator (TIDAK menghapus data lain).
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  const programs = [
    ['Pelatihan Kepemimpinan Mahasiswa Tingkat Dasar dan Lanjutan Se-Poltek Nuklir', 'BEM KM Poltek Nuklir', 'Selesai', 25000000, 22500000, 21800000],
    ['Seminar Nasional Keselamatan Reaktor dan Pemanfaatan Teknologi Nuklir untuk Kesehatan', 'HIMA Elektronika Instrumentasi', 'Berjalan', 18000000, 15000000, 6000000],
    ['Lomba Karya Tulis Ilmiah dan Inovasi Teknologi Mahasiswa Tahun 2026', 'HIMA Teknokimia Nuklir', 'Disetujui', 12000000, 10000000, 0],
    ['Bakti Sosial dan Pengabdian Masyarakat Desa Binaan di Sekitar Kampus', 'UKM Kerohanian', 'SPJ Masuk', 8000000, 8000000, 7950000],
    ['Pekan Olahraga dan Seni Antar Program Studi', 'BEM KM Poltek Nuklir', 'Perencanaan', 30000000, 0, 0],
    ['Studi Banding ke Fasilitas Reaktor Riset Bandung dan Yogyakarta', 'HIMA Elektronika Instrumentasi', 'Dibatalkan', 40000000, 0, 0],
  ];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    let i = 0;
    for (const [namaProgram, ormawa, status, totalDiajukan, totalAnggaran, real] of programs) {
      await db.doc(`anggaran_program/p${++i}`).set({ namaProgram, ormawa, status, tahun: 2026, totalDiajukan, totalAnggaran, totalRealisasi: real,
        linkSPJ: status === 'SPJ Masuk' || status === 'Selesai' ? 'https://drive.google.com/file/d/xyz/view' : '',
        rincianPengeluaran: real ? [{ uraian: 'Konsumsi peserta dan panitia selama kegiatan', jumlah: Math.round(real * 0.4) }, { uraian: 'Honor narasumber dan sertifikat', jumlah: Math.round(real * 0.35) }, { uraian: 'Sewa perlengkapan dan dokumentasi', jumlah: Math.round(real * 0.25) }] : [] });
    }
    await db.doc('standar_biaya/sbm2026').set({ tahun: 2026, rincianSbm: [
      { kategori: 'Konsumsi', rincian: 'Makan siang peserta dan panitia (nasi kotak standar)', satuan: 'orang/kali', harga: 25000 },
      { kategori: 'Konsumsi', rincian: 'Snack kegiatan dan minuman kemasan', satuan: 'orang/kali', harga: 12000 },
      { kategori: 'Honorarium', rincian: 'Narasumber internal kampus', satuan: 'jam', harga: 300000 },
      { kategori: 'Honorarium', rincian: 'Narasumber eksternal tingkat nasional', satuan: 'jam', harga: 1000000 },
      { kategori: 'Perlengkapan', rincian: 'Sewa sound system dan perlengkapan panggung', satuan: 'paket/hari', harga: 1500000 },
    ] });
  });
  await env.cleanup();
  console.log('data anggaran ditambahkan');
})();
