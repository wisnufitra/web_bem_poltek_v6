import {
  ORG_CATEGORY_ORDER, ORG_LIMITS, ORG_PROFILE_FIELDS, isKnownCategory, sanitizeOrgProfile, validateOrgProfile,
  isRecruitmentOpen, whatsappLink, buildSocialLinks, profileCompleteness, orgSearchText,
} from './orgProfile';

// Dirangkai agar tidak terbaca lint sebagai skema skrip (isinya sama dengan serangan aslinya).
const JS_URL = ['java', 'script:alert(1)'].join('');

describe('orgProfile: kategori', () => {
  test('lima kategori dikenal, urutan tetap, selain itu tidak dikenal', () => {
    expect(ORG_CATEGORY_ORDER).toEqual(['BEM', 'DPM', 'MM', 'HIMA', 'UKM']);
    expect(isKnownCategory('HIMA')).toBe(true);
    expect(isKnownCategory('hima')).toBe(false);
    expect(isKnownCategory(undefined)).toBe(false);
  });
});

describe('sanitizeOrgProfile', () => {
  test('masukan bukan objek menghasilkan profil kosong yang aman', () => {
    const r = sanitizeOrgProfile(null);
    expect(r.tagline).toBe('');
    expect(r.misi).toEqual([]);
    expect(r.tahunBerdiri).toBeNull();
    expect(r.rekrutmen).toEqual({ buka: false, judul: '', deskripsi: '', tautan: '', batas: '' });
  });

  test('hanya kolom profil yang keluar (nama/kategori/adminUID tidak ikut)', () => {
    const r = sanitizeOrgProfile({ nama: 'X', kategori: 'BEM', adminUID: 'u1', tagline: 'Halo' });
    expect(Object.keys(r).every((k) => ORG_PROFILE_FIELDS.includes(k))).toBe(true);
    expect(r).not.toHaveProperty('nama');
    expect(r).not.toHaveProperty('kategori');
    expect(r).not.toHaveProperty('adminUID');
  });

  test('teks dipangkas ke batas, URL non-http dibuang, daftar dibersihkan', () => {
    const r = sanitizeOrgProfile({
      tagline: ` ${'a'.repeat(500)} `, logo: JS_URL, banner: 'https://x.example/b.png', sosmed: 'ftp://x',
      misi: ['  satu  ', '', 'dua', 'x'.repeat(900)], galeriFoto: ['https://a/1.jpg', 'data:image/png;base64,AAA', '', 'http://b/2.jpg'],
    });
    expect(r.tagline).toHaveLength(ORG_LIMITS.tagline);
    expect(r.logo).toBe('');
    expect(r.banner).toBe('https://x.example/b.png');
    expect(r.sosmed).toBe('');
    expect(r.misi).toEqual(['satu', 'dua', 'x'.repeat(ORG_LIMITS.misiItem)]);
    expect(r.galeriFoto).toEqual(['https://a/1.jpg', 'http://b/2.jpg']);
  });

  test('jumlah item dibatasi: misi, program unggulan, prestasi, tag, galeri', () => {
    const r = sanitizeOrgProfile({
      misi: Array.from({ length: 30 }, (_, i) => `m${i}`),
      programUnggulan: Array.from({ length: 30 }, (_, i) => ({ judul: `p${i}`, deskripsi: 'd' })),
      prestasi: Array.from({ length: 50 }, (_, i) => ({ judul: `h${i}`, tahun: 2024 })),
      tags: Array.from({ length: 30 }, (_, i) => `t${i}`),
      galeriFoto: Array.from({ length: 60 }, (_, i) => `https://x/${i}.jpg`),
    });
    expect(r.misi).toHaveLength(ORG_LIMITS.misi);
    expect(r.programUnggulan).toHaveLength(ORG_LIMITS.programUnggulan);
    expect(r.prestasi).toHaveLength(ORG_LIMITS.prestasi);
    expect(r.tags).toHaveLength(ORG_LIMITS.tags);
    expect(r.galeriFoto).toHaveLength(ORG_LIMITS.galeri);
  });

  test('program tanpa judul dibuang; prestasi: tingkat tak dikenal dikosongkan, tahun di luar batas jadi null', () => {
    const r = sanitizeOrgProfile({
      programUnggulan: [{ judul: '', deskripsi: 'x' }, { judul: 'Pelatihan', deskripsi: 'ok' }],
      prestasi: [{ judul: 'Juara 1', tahun: '2025', tingkat: 'Nasional' }, { judul: 'Lama', tahun: 1800, tingkat: 'Dunia' }, { judul: '' }],
    }, 2026);
    expect(r.programUnggulan).toEqual([{ judul: 'Pelatihan', deskripsi: 'ok' }]);
    expect(r.prestasi).toEqual([
      { judul: 'Juara 1', tahun: 2025, tingkat: 'Nasional', deskripsi: '' },
      { judul: 'Lama', tahun: null, tingkat: '', deskripsi: '' },
    ]);
  });

  test('tahun berdiri, e-mail, WhatsApp, tag unik huruf kecil', () => {
    const r = sanitizeOrgProfile({ tahunBerdiri: '2015', email: '  Info@HIMA.Example ', whatsapp: '0812-3456 7890', tags: ['Olahraga', 'olahraga', ' Seni ', ''] }, 2026);
    expect(r.tahunBerdiri).toBe(2015);
    expect(r.email).toBe('info@hima.example');
    expect(r.whatsapp).toBe('081234567890');
    expect(r.tags).toEqual(['olahraga', 'seni']);
    expect(sanitizeOrgProfile({ tahunBerdiri: 2999 }, 2026).tahunBerdiri).toBeNull();
    expect(sanitizeOrgProfile({ tahunBerdiri: 'abc' }, 2026).tahunBerdiri).toBeNull();
  });

  test('rekrutmen: tanggal batas harus YYYY-MM-DD, tautan harus http(s)', () => {
    const ok = sanitizeOrgProfile({ rekrutmen: { buka: true, judul: 'Open Recruitment', tautan: 'https://forms.gle/x', batas: '2026-12-31' } });
    expect(ok.rekrutmen).toMatchObject({ buka: true, tautan: 'https://forms.gle/x', batas: '2026-12-31' });
    const bad = sanitizeOrgProfile({ rekrutmen: { buka: 'ya', tautan: JS_URL, batas: '31/12/2026' } });
    expect(bad.rekrutmen).toMatchObject({ buka: false, tautan: '', batas: '' });
  });

  test('idempoten: membersihkan hasil bersih tidak mengubahnya', () => {
    const once = sanitizeOrgProfile({ tagline: 'x', misi: ['a'], tags: ['Seni'], sosial: { instagram: '@hima' }, tahunBerdiri: 2010 }, 2026);
    expect(sanitizeOrgProfile(once, 2026)).toEqual(once);
  });
});

describe('validateOrgProfile', () => {
  test('profil kosong atau wajar tidak bermasalah', () => {
    expect(validateOrgProfile({}, 2026)).toEqual([]);
    expect(validateOrgProfile({ email: 'a@b.co', whatsapp: '081234567890', tahunBerdiri: 2010, logo: 'https://x/y.png' }, 2026)).toEqual([]);
  });
  test('mendeteksi e-mail, WhatsApp, URL, tahun, dan panjang yang salah', () => {
    const codes = validateOrgProfile({ email: 'salah', whatsapp: '123', logo: 'ftp://x', tahunBerdiri: 3000, tentang: 'x'.repeat(4000) }, 2026).map((i) => `${i.field}:${i.code}`);
    expect(codes).toEqual(expect.arrayContaining(['email:email', 'whatsapp:whatsapp', 'logo:url', 'tahunBerdiri:tahun', 'tentang:terlalu-panjang']));
  });
  test('rekrutmen dibuka wajib punya tautan atau keterangan', () => {
    expect(validateOrgProfile({ rekrutmen: { buka: true } }).map((i) => i.code)).toContain('rekrutmen');
    expect(validateOrgProfile({ rekrutmen: { buka: true, tautan: 'https://forms.gle/x' } })).toEqual([]);
    expect(validateOrgProfile({ rekrutmen: { buka: true, deskripsi: 'DM kami' } })).toEqual([]);
    expect(validateOrgProfile({ rekrutmen: { buka: false } })).toEqual([]);
  });
});

describe('isRecruitmentOpen', () => {
  const rek = (batas) => ({ buka: true, batas });
  test('saklar mati atau data tidak sah: tertutup', () => {
    expect(isRecruitmentOpen(undefined)).toBe(false);
    expect(isRecruitmentOpen({ buka: false, batas: '2099-01-01' })).toBe(false);
    expect(isRecruitmentOpen('ya')).toBe(false);
  });
  test('tanpa batas: terbuka; batas hari ini masih terbuka sampai akhir hari; lewat: tertutup', () => {
    expect(isRecruitmentOpen({ buka: true })).toBe(true);
    expect(isRecruitmentOpen(rek('2026-11-03'), new Date('2026-11-03T15:00:00'))).toBe(true);
    expect(isRecruitmentOpen(rek('2026-11-03'), new Date('2026-11-04T00:00:01'))).toBe(false);
  });
});

describe('tautan: whatsappLink dan buildSocialLinks', () => {
  test('nomor 08.. menjadi 62.., terlalu pendek menghasilkan kosong', () => {
    expect(whatsappLink('0812-3456-7890')).toBe('https://wa.me/6281234567890');
    expect(whatsappLink('+62 812 3456 7890')).toBe('https://wa.me/6281234567890');
    expect(whatsappLink('123')).toBe('');
  });
  test('handle menjadi URL platform, URL penuh dipertahankan, skema berbahaya dibuang', () => {
    const l = buildSocialLinks({ sosial: { instagram: '@hima.elins', tiktok: 'himaelins', youtube: 'https://youtube.com/@x', website: 'hima.example.ac.id', facebook: JS_URL } });
    const by = Object.fromEntries(l.map((s) => [s.id, s.url]));
    expect(by.instagram).toBe('https://instagram.com/hima.elins');
    expect(by.tiktok).toBe('https://www.tiktok.com/@himaelins');
    expect(by.youtube).toBe('https://youtube.com/@x');
    expect(by.website).toBe('https://hima.example.ac.id');
    expect(by.facebook).toBeUndefined();
  });
  test('kolom lama sosmed dipakai sebagai Instagram bila sosial.instagram kosong', () => {
    expect(buildSocialLinks({ sosmed: 'https://instagram.com/ukm_seni' }).map((s) => s.id)).toEqual(['instagram']);
    expect(buildSocialLinks({ sosmed: '@ukm', sosial: { instagram: '@baru' } })[0].url).toBe('https://instagram.com/baru');
    expect(buildSocialLinks(null)).toEqual([]);
  });
});

describe('profileCompleteness dan orgSearchText', () => {
  test('profil kosong 0 persen, profil lengkap 100 persen', () => {
    expect(profileCompleteness({}).percent).toBe(0);
    const lengkap = {
      logo: 'https://x/l.png', banner: 'https://x/b.png', deskripsi: 'Himpunan mahasiswa.', tagline: 'Berkarya', tentang: 'x'.repeat(120), visi: 'Visi', misi: ['m'],
      email: 'a@b.co', sosial: { instagram: '@a' }, programUnggulan: [{ judul: 'P', deskripsi: '' }], galeriFoto: ['https://x/1.jpg'], alamat: 'Sekretariat',
    };
    const c = profileCompleteness(lengkap);
    expect(c.percent).toBe(100);
    expect(c.missing).toEqual([]);
  });
  test('daftar kolom yang masih kosong dilaporkan', () => {
    expect(profileCompleteness({ logo: 'https://x/l.png' }).missing).toEqual(expect.arrayContaining(['banner', 'tentang', 'visi']));
  });
  test('teks pencarian memuat nama, tagline, tag, dan judul program (huruf kecil)', () => {
    const t = orgSearchText({ nama: 'HIMA Elins', tagline: 'Berkarya Bersama', tags: ['Robotik'], programUnggulan: [{ judul: 'Workshop Arduino' }] });
    expect(t).toContain('hima elins');
    expect(t).toContain('robotik');
    expect(t).toContain('workshop arduino');
  });
});
