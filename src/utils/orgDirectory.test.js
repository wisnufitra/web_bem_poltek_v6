import {
  DEFAULT_FILTERS, parseDirectoryQuery, serializeDirectoryQuery, isDefaultFilters, hasNarrowingFilter,
  buildOrgView, getSections, initialsOf, resolveContacts, buildDirectoryEntries, filterEntries, categoryCounts, sortEntries, popularTags,
} from './orgDirectory';

// Dirangkai agar tidak terbaca lint sebagai skema skrip (isinya sama dengan serangan aslinya).
const JS_URL = ['java', 'script:alert(1)'].join('');
const NOW = new Date('2026-11-02T10:00:00');

const FULL = {
  id: 'ukm-robot', nama: 'UKM Robotika', kategori: 'UKM', deskripsi: 'Klub robot kampus',
  tagline: 'Merakit masa depan', tentang: 'T'.repeat(120), visi: 'Visi besar', misi: ['Satu', 'Dua'],
  logo: 'https://x.example/logo.png', banner: 'https://x.example/banner.png', tahunBerdiri: 2015, tags: ['robot', 'teknologi'],
  email: 'Robot@Poltek.AC.ID', whatsapp: '0812-3456-7890', alamat: 'Gedung B', jadwalKegiatan: 'Jumat 16.00', pembinaNama: 'Pak Budi',
  sosial: { instagram: '@ukmrobot', tiktok: 'ukmrobot' },
  programUnggulan: [{ judul: 'Kontes Robot', deskripsi: 'Tahunan' }],
  prestasi: [
    { judul: 'Juara 2', tahun: 2021, tingkat: 'Nasional', deskripsi: '' },
    { judul: 'Juara 1', tahun: 2024, tingkat: 'Kampus', deskripsi: '' },
    { judul: 'Tanpa tahun', tahun: null, tingkat: 'Daerah', deskripsi: '' },
  ],
  rekrutmen: { buka: true, judul: 'Open Recruitment', deskripsi: 'Daftar!', tautan: 'https://forms.example/x', batas: '2026-12-31' },
  galeriFoto: ['https://x.example/1.jpg', JS_URL],
};
const LEGACY = { id: 'hima-lama', nama: 'HIMA Lama', kategori: 'HIMA', deskripsi: 'Himpunan lama', kontak: '0812 111 2222', sosmed: 'https://instagram.com/hima_lama', logo: '', galeriFoto: [] };

describe('query URL', () => {
  test('bawaan: kosong tidak menulis apa pun; urutan balik', () => {
    expect(serializeDirectoryQuery(DEFAULT_FILTERS)).toBe('');
    expect(parseDirectoryQuery('')).toEqual(DEFAULT_FILTERS);
    expect(parseDirectoryQuery(null)).toEqual(DEFAULT_FILTERS);
  });

  test('bolak-balik semua filter', () => {
    const f = { kategori: 'UKM', q: 'robot kampus', buka: true, tag: 'teknologi', urut: 'lengkap' };
    const s = serializeDirectoryQuery(f);
    expect(s).toBe('kategori=UKM&q=robot+kampus&buka=1&tag=teknologi&urut=lengkap');
    expect(parseDirectoryQuery(`?${s}`)).toEqual(f);
    expect(parseDirectoryQuery(new URLSearchParams(s))).toEqual(f);
  });

  test('nilai tak dikenal jatuh ke bawaan, kategori huruf kecil diterima', () => {
    expect(parseDirectoryQuery('kategori=XYZ&urut=acak&buka=ya').kategori).toBe('ALL');
    expect(parseDirectoryQuery('kategori=XYZ&urut=acak&buka=ya').urut).toBe('nama');
    expect(parseDirectoryQuery('kategori=XYZ&urut=acak&buka=ya').buka).toBe(false);
    expect(parseDirectoryQuery('kategori=dpm').kategori).toBe('DPM');
  });

  test('pencarian dipangkas dan karakter kontrol dibuang; spasi saja tidak menjadi filter', () => {
    expect(parseDirectoryQuery(`q=${'a'.repeat(500)}`).q).toHaveLength(100);
    expect(parseDirectoryQuery('q=a%00b').q).toBe('a b');
    expect(serializeDirectoryQuery({ q: '   ' })).toBe('');
    expect(isDefaultFilters({ ...DEFAULT_FILTERS, q: '  ' })).toBe(true);
    expect(isDefaultFilters({ ...DEFAULT_FILTERS, urut: 'buka' })).toBe(false);
    expect(hasNarrowingFilter({ ...DEFAULT_FILTERS, urut: 'buka' })).toBe(false);
    expect(hasNarrowingFilter({ ...DEFAULT_FILTERS, buka: true })).toBe(true);
  });
});

describe('buildOrgView', () => {
  test('dokumen lama minimal: tanpa bagian kosong, kontak lama jadi WhatsApp, sosmed jadi Instagram', () => {
    const v = buildOrgView(LEGACY, NOW);
    expect(v.nama).toBe('HIMA Lama');
    expect(v.blurb).toBe('Himpunan lama');
    expect(v.contacts.waHref).toBe('https://wa.me/628121112222');
    expect(v.social.map((s) => s.id)).toEqual(['instagram']);
    expect(v.rekrutmen.open).toBe(false);
    const sec = getSections(v);
    expect(sec).toEqual({ tentang: true, visi: false, program: false, prestasi: false, daftar: false, galeri: false, kontak: true });
  });

  test('dokumen kosong total tidak melempar galat dan tidak punya bagian', () => {
    const v = buildOrgView({}, NOW);
    expect(Object.values(getSections(v)).some(Boolean)).toBe(false);
    expect(buildOrgView(null, NOW).nama).toBe('');
    expect(buildOrgView('bukan objek', NOW).tags).toEqual([]);
  });

  test('dokumen lengkap: prestasi menurun menurut tahun, URL berbahaya dibuang, e-mail dinormalkan', () => {
    const v = buildOrgView(FULL, NOW);
    expect(v.prestasi.map((p) => p.judul)).toEqual(['Juara 1', 'Juara 2', 'Tanpa tahun']);
    expect(v.galeri).toEqual(['https://x.example/1.jpg']);
    expect(v.contacts.email).toBe('robot@poltek.ac.id');
    expect(v.contacts.emailHref).toBe('mailto:robot@poltek.ac.id');
    expect(v.contacts.waHref).toBe('https://wa.me/6281234567890');
    expect(v.blurb).toBe('Merakit masa depan');
    expect(v.rekrutmen.open).toBe(true);
    expect(v.tahunBerdiri).toBe(2015);
    expect(Object.values(getSections(v)).every(Boolean)).toBe(true);
  });

  test('tautan berskema berbahaya tidak lolos ke banner/logo/pendaftaran/sosial', () => {
    const v = buildOrgView({ id: 'x', nama: 'X', banner: JS_URL, logo: JS_URL, rekrutmen: { buka: true, tautan: JS_URL, deskripsi: 'ok' }, sosial: { instagram: JS_URL, website: JS_URL } }, NOW);
    expect(v.banner).toBe('');
    expect(v.logo).toBe('');
    expect(v.rekrutmen.tautan).toBe('');
    expect(v.social).toEqual([]);
  });

  test('pendaftaran lewat batas tidak lagi terbuka', () => {
    const v = buildOrgView({ id: 'x', rekrutmen: { buka: true, deskripsi: 'a', batas: '2026-10-01' } }, NOW);
    expect(v.rekrutmen.buka).toBe(true);
    expect(v.rekrutmen.open).toBe(false);
    expect(getSections(v).daftar).toBe(false);
  });

  test('kontak lama berisi e-mail atau teks bebas', () => {
    expect(resolveContacts({ kontak: 'Humas@Poltek.ac.id' }).email).toBe('humas@poltek.ac.id');
    const t = resolveContacts({ kontak: 'Hubungi sekretariat lantai 2' });
    expect(t.other).toBe('Hubungi sekretariat lantai 2');
    expect(t.waHref).toBe('');
  });
});

describe('initialsOf', () => {
  test('dua huruf pertama dari dua kata pertama; cadangan B', () => {
    expect(initialsOf('Himpunan Mahasiswa Teknik')).toBe('HM');
    expect(initialsOf('robotika')).toBe('R');
    expect(initialsOf('  ')).toBe('B');
    expect(initialsOf(undefined)).toBe('B');
  });
});

describe('daftar: filter, hitungan, urutan, tag', () => {
  const A = { id: 'a', nama: 'Alfa', kategori: 'BEM', deskripsi: 'eksekutif', tags: ['kampus'] };
  const B = { id: 'b', nama: 'beta Robot', kategori: 'UKM', deskripsi: 'klub', tags: ['teknologi', 'kampus'], rekrutmen: { buka: true, deskripsi: 'ayo' } };
  const C = { id: 'c', nama: 'Charlie', kategori: 'UKM', deskripsi: 'seni', tagline: 'Seni dan budaya', programUnggulan: [{ judul: 'Pentas Robot' }] };
  const D = { id: 'd', nama: 'Delta', kategori: 'LAIN', deskripsi: 'kategori tak dikenal' };
  const entries = buildDirectoryEntries([C, D, B, A, null, 'x', { nama: 'tanpa id' }], NOW);
  const f = (o) => ({ ...DEFAULT_FILTERS, ...o });

  test('entri tanpa id atau bukan objek dibuang', () => { expect(entries).toHaveLength(4); });

  test('filter kategori, pencarian (nama/program/tagline/tag), pendaftaran, tag', () => {
    expect(filterEntries(entries, f({ kategori: 'UKM' })).map((e) => e.id).sort()).toEqual(['b', 'c']);
    expect(filterEntries(entries, f({ q: 'robot' })).map((e) => e.id).sort()).toEqual(['b', 'c']);
    expect(filterEntries(entries, f({ q: 'ROBOT klub' })).map((e) => e.id)).toEqual(['b']);
    expect(filterEntries(entries, f({ q: 'budaya' })).map((e) => e.id)).toEqual(['c']);
    expect(filterEntries(entries, f({ q: 'teknologi' })).map((e) => e.id)).toEqual(['b']);
    expect(filterEntries(entries, f({ buka: true })).map((e) => e.id)).toEqual(['b']);
    expect(filterEntries(entries, f({ tag: 'KAMPUS' })).map((e) => e.id).sort()).toEqual(['a', 'b']);
    expect(filterEntries(entries, f({ kategori: 'BEM', buka: true }))).toEqual([]);
    expect(filterEntries(entries, f({ kategori: 'UKM' }), true)).toHaveLength(4);
  });

  test('hitungan kategori mengikuti filter lain tetapi mengabaikan kategori terpilih; kategori kosong bernilai 0', () => {
    expect(categoryCounts(entries, DEFAULT_FILTERS)).toEqual({ ALL: 4, BEM: 1, DPM: 0, MM: 0, HIMA: 0, UKM: 2 });
    expect(categoryCounts(entries, f({ kategori: 'BEM', q: 'robot' }))).toEqual({ ALL: 2, BEM: 0, DPM: 0, MM: 0, HIMA: 0, UKM: 2 });
  });

  test('urutan nama (tidak peka huruf), terlengkap, pendaftaran dibuka dulu', () => {
    expect(sortEntries(entries, 'nama').map((e) => e.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(sortEntries(entries, 'buka')[0].id).toBe('b');
    const lengkap = sortEntries(entries, 'lengkap');
    expect(lengkap[0].percent).toBeGreaterThanOrEqual(lengkap[3].percent);
    expect(entries.map((e) => e.id)).toEqual(['c', 'd', 'b', 'a']); // tidak mengubah larik asal
  });

  test('tag populer: terbanyak dulu, seri abjad, dibatasi', () => {
    expect(popularTags(entries)).toEqual([{ tag: 'kampus', count: 2 }, { tag: 'teknologi', count: 1 }]);
    expect(popularTags(entries, 1)).toEqual([{ tag: 'kampus', count: 2 }]);
    expect(popularTags(entries, 0)).toEqual([]);
  });
});
