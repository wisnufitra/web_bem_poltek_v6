// Data uji ORGANISASI untuk e2e direktori + profil + pengelola profil. Jalankan SESUDAH `node e2e/seed.js` (seed.js menghapus data;
// skrip ini hanya MENAMBAH dan memperbarui e2e/uids.json dengan akun `hima`).
//
// Yang dibuat:
//   organisasi: bem_pusat (BEM, lengkap), dpm_pusat (DPM, lengkap), mm_poltek (MM, sedang),
//               hima_elins (HIMA, lengkap + pendaftaran DIBUKA sampai 2099-12-31 + kabinet aktif dengan divisi dan anggota),
//               hima_tekim (HIMA, dokumen LAMA: hanya nama/kategori/deskripsi/logo/sosmed),
//               ukm_seni (UKM, sedang, pendaftaran ditutup), ukm_olahraga (UKM, pendaftaran dibuka tetapi batas SUDAH lewat 2020-01-01),
//               ukm_kerohanian (UKM, nama dan deskripsi sangat panjang untuk uji tata letak).
//   pengguna:   hima@e2e.test (admin, jabatan Ketua di hima_elins; assignedEntityIds ['hima_elins'])
// Kata sandi sama dengan seed.js (lihat uids.json).
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const fs = require('fs');
const AUTH = 'http://127.0.0.1:9099';
const PROJECT = 'bem-poltek';
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }).then((r) => r.json());
const img = (txt, c = '1e3a8a') => `https://placehold.co/600x400/${c}/ffffff?text=${encodeURIComponent(txt)}`;

(async () => {
  const idsPath = __dirname + '/uids.json';
  const ids = JSON.parse(fs.readFileSync(idsPath, 'utf8'));
  const PW = ids.password;
  const j = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { email: 'hima@e2e.test', password: PW, returnSecureToken: true });
  if (!j.localId) throw new Error('signUp hima gagal ' + JSON.stringify(j));
  await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: j.localId, emailVerified: true }, { Authorization: 'Bearer owner' });
  ids.uids.hima = j.localId;
  fs.writeFileSync(idsPath, JSON.stringify(ids, null, 2));

  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8090 } });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc(`users/${j.localId}`).set({
      email: 'hima@e2e.test', isVerifiedStudent: true, role_global: 'admin', namaTampilan: 'Hana Ketua HIMA', nim: '2200050', prodi: 'Elektronika Instrumentasi',
      assignments: [{ entity_id: 'hima_elins', entity_name: 'HIMA Elektronika Instrumentasi', division: 'Inti', position: 'Ketua', period: '2026/2027' }],
      assignedEntityIds: ['hima_elins'],
    });

    const lengkap = (nama, kategori, extra = {}) => ({
      nama, kategori, adminUID: '', kontak: '', galeriFoto: [img(`${nama} 1`), img(`${nama} 2`, '0f766e'), img(`${nama} 3`, '9a3412')],
      deskripsi: `${nama} adalah wadah pengembangan minat, bakat, dan kepemimpinan mahasiswa Poltek Nuklir.`,
      logo: img(nama.slice(0, 12), '0f172a'), banner: img(`Banner ${nama}`, '1d4ed8'), tagline: 'Berkarya, bersinergi, dan mengabdi untuk negeri',
      tentang: `${nama} berdiri untuk menghimpun mahasiswa yang memiliki kepedulian terhadap pengembangan diri dan masyarakat. Kegiatan rutin meliputi pelatihan, diskusi, lomba, dan pengabdian masyarakat sepanjang tahun akademik. Seluruh kegiatan dirancang terbuka bagi mahasiswa lintas program studi.`,
      visi: 'Menjadi organisasi mahasiswa yang inklusif, berprestasi, dan berintegritas.',
      misi: ['Menyelenggarakan pelatihan berkala bagi anggota', 'Membangun jejaring dengan alumni dan mitra', 'Mendorong prestasi di tingkat nasional'],
      tahunBerdiri: 2012, pembinaNama: 'Dr. Ir. Sutrisno, M.Si.', email: 'sekretariat@example.ac.id', whatsapp: '081234567890',
      alamat: 'Gedung Student Center lantai 2, Jl. Babarsari, Sleman, DIY', jadwalKegiatan: 'Rapat rutin tiap Jumat pukul 15.30 WIB',
      sosial: { instagram: '@poltek_nuklir', tiktok: 'poltek_nuklir', youtube: 'poltekteknuklir', website: 'polteknuklir.example.ac.id' },
      programUnggulan: [{ judul: 'Pelatihan Kepemimpinan', deskripsi: 'Pelatihan dua hari bagi pengurus dan anggota baru.' }, { judul: 'Lomba Inovasi Teknologi', deskripsi: 'Kompetisi tahunan karya inovasi mahasiswa.' }],
      prestasi: [{ judul: 'Juara 1 Kompetisi Robotik Nasional', tahun: 2025, tingkat: 'Nasional', deskripsi: 'Kategori line follower.' }, { judul: 'Juara 2 Debat Antar Kampus', tahun: 2024, tingkat: 'Daerah', deskripsi: '' }],
      rekrutmen: { buka: false, judul: '', deskripsi: '', tautan: '', batas: '' }, tags: ['kepemimpinan', 'inovasi'], ...extra,
    });

    await db.doc('organisasi/bem_pusat').set(lengkap('BEM KM Poltek Nuklir', 'BEM', { tags: ['eksekutif', 'pelayanan'] }));
    await db.doc('organisasi/dpm_pusat').set(lengkap('DPM KM Poltek Nuklir', 'DPM', { tags: ['legislatif', 'aspirasi'], galeriFoto: [] }));
    await db.doc('organisasi/mm_poltek').set({ nama: 'Mahkamah Mahasiswa Poltek Nuklir', kategori: 'MM', deskripsi: 'Lembaga yudikatif keluarga mahasiswa.', logo: '', adminUID: '', kontak: '', sosmed: '', galeriFoto: [], tagline: 'Menjaga keadilan dan kepastian aturan', visi: 'Peradilan mahasiswa yang adil.', misi: ['Menafsirkan konstitusi KM'] });
    await db.doc('organisasi/hima_elins').set(lengkap('HIMA Elektronika Instrumentasi', 'HIMA', {
      adminUID: j.localId, tags: ['elektronika', 'robotik', 'workshop'],
      rekrutmen: { buka: true, judul: 'Open Recruitment Anggota Baru 2026', deskripsi: 'Terbuka untuk seluruh mahasiswa program studi Elektronika Instrumentasi.', tautan: 'https://forms.gle/example', batas: '2099-12-31' },
    }));
    await db.doc('organisasi/hima_tekim').set({ nama: 'HIMA Teknokimia Nuklir', kategori: 'HIMA', deskripsi: 'Himpunan mahasiswa program studi Teknokimia Nuklir.', logo: '', sosmed: 'https://instagram.com/hima_tekim', adminUID: '', kontak: '', galeriFoto: [] });
    await db.doc('organisasi/ukm_seni').set(lengkap('UKM Seni dan Budaya', 'UKM', { tags: ['seni', 'budaya', 'musik'], galeriFoto: [], prestasi: [], programUnggulan: [{ judul: 'Pentas Seni Tahunan', deskripsi: 'Pertunjukan seni mahasiswa di akhir semester.' }] }));
    await db.doc('organisasi/ukm_olahraga').set(lengkap('UKM Olahraga', 'UKM', {
      tags: ['olahraga', 'futsal'], rekrutmen: { buka: true, judul: 'Seleksi atlet', deskripsi: 'Pendaftaran sudah lewat batas.', tautan: 'https://forms.gle/olahraga', batas: '2020-01-01' },
    }));
    await db.doc('organisasi/ukm_kerohanian').set(lengkap('Unit Kegiatan Mahasiswa Kerohanian dan Pengembangan Karakter Mahasiswa Politeknik Teknologi Nuklir Indonesia', 'UKM', {
      deskripsi: 'Wadah pembinaan kerohanian, akhlak, dan pengembangan karakter mahasiswa melalui kajian rutin, bakti sosial, pelatihan kepemimpinan, dan kegiatan keagamaan lintas agama yang menjunjung toleransi dan kebersamaan di lingkungan kampus.',
      tagline: 'Membangun karakter mulia, menebar manfaat bagi sesama dan lingkungan kampus tercinta', tags: ['kerohanian', 'sosial', 'karakter', 'toleransi'],
    }));

    // Kabinet aktif untuk hima_elins (dibaca halaman profil): subkoleksi divisi berisi anggota.
    const kab = db.collection('kabinet').doc('kab_hima_elins');
    await kab.set({ orgId: 'hima_elins', isActive: true, nama: 'Kabinet Karya 2026/2027', periode: '2026/2027' });
    await kab.collection('divisi').doc('inti').set({ nama: 'Pengurus Inti', orderIndex: 1, anggota: [
      { namaLegacy: 'Hana Ketua HIMA', jabatan: 'Ketua', prodiLegacy: 'Elektronika Instrumentasi', fotoResmi: '', email: 'hana@example.ac.id', deskripsi: 'Memimpin dengan teladan.' },
      { namaLegacy: 'Bayu Sekretaris', jabatan: 'Sekretaris', prodiLegacy: 'Elektronika Instrumentasi', fotoResmi: '' },
    ] });
    await kab.collection('divisi').doc('humas').set({ nama: 'Divisi Hubungan Masyarakat', orderIndex: 2, anggota: [{ namaLegacy: 'Citra Humas', jabatan: 'Koordinator', prodiLegacy: 'Teknokimia Nuklir', fotoResmi: '' }] });
  });
  await env.cleanup();
  console.log('seed organisasi ok (hima uid =', j.localId + ')');
})().catch((e) => { console.error(e); process.exit(1); });
