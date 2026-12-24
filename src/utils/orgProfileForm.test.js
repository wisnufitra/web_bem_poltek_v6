import { ORG_LIMITS, ORG_PROFILE_FIELDS } from './orgProfile';
import {
  CONTENT_FIELDS, WRITE_GROUPS, docToForm, changedFields, isDirty, planWrites, fieldErrors, moveItem, addTags, newProgram, newPrestasi, SECTION_OF, MISSING_LABEL,
} from './orgProfileForm';

const NOW = 2026;
const lama = { nama: 'HIMA Elins', kategori: 'HIMA', deskripsi: 'Himpunan', logo: '', adminUID: '', kontak: 'lama@x.id', sosmed: 'https://instagram.com/hima', galeriFoto: [] };

describe('orgProfileForm: kelompok penulisan', () => {
  test('kelompok menutup SEMUA kolom isi tepat satu kali dan tidak memuat nama/kategori/adminUID', () => {
    const semua = WRITE_GROUPS.flatMap((g) => g.fields);
    expect([...semua].sort()).toEqual([...CONTENT_FIELDS].sort());
    expect(new Set(semua).size).toBe(semua.length);
    ['nama', 'kategori', 'adminUID', 'id'].forEach((k) => expect(semua).not.toContain(k));
    semua.forEach((f) => expect(ORG_PROFILE_FIELDS).toContain(f));
  });
  test('daftar besar masing-masing punya kelompok sendiri', () => {
    ['galeriFoto', 'programUnggulan', 'prestasi'].forEach((f) => expect(WRITE_GROUPS.find((g) => g.fields.includes(f)).fields).toEqual([f]));
  });
});

describe('docToForm / deteksi perubahan', () => {
  test('dokumen lama tanpa kolom baru menghasilkan formulir lengkap dan tidak dianggap berubah', () => {
    const f = docToForm(lama);
    expect(f.misi).toEqual([]);
    expect(f.rekrutmen).toEqual({ buka: false, judul: '', deskripsi: '', tautan: '', batas: '' });
    expect(f.tahunBerdiri).toBe('');
    expect(isDirty(f, docToForm(lama), NOW)).toBe(false);
  });
  test('sosmed lama tampil di kolom Instagram', () => {
    expect(docToForm(lama).sosial.instagram).toBe('https://instagram.com/hima');
  });
  test('masukan bukan objek tidak menggagalkan', () => {
    expect(docToForm(null).tags).toEqual([]);
    expect(docToForm('x').galeriFoto).toEqual([]);
  });
  test('hanya kolom yang berubah (setelah dibersihkan) terdeteksi; spasi ujung bukan perubahan', () => {
    const base = docToForm(lama);
    const form = { ...base, tagline: '  Halo  ', deskripsi: 'Himpunan   '.trim() };
    expect(Object.keys(changedFields(base, form, NOW))).toEqual(['tagline']);
    expect(changedFields(base, { ...base, tagline: '   ' }, NOW)).toEqual({});
  });
  test('data lama yang lebih panjang dari batas tidak dianggap perubahan bila tidak disentuh', () => {
    const panjang = { ...lama, deskripsi: 'x'.repeat(900), kontak: 'k'.repeat(300) };
    const base = docToForm(panjang);
    expect(isDirty(base, { ...base }, NOW)).toBe(false);
    const ubah = changedFields(base, { ...base, tagline: 'baru' }, NOW);
    expect(Object.keys(ubah)).toEqual(['tagline']);
  });
});

describe('planWrites', () => {
  test('tanpa perubahan: tidak ada penulisan', () => {
    const base = docToForm(lama);
    expect(planWrites(base, base, NOW)).toEqual([]);
  });
  test('perubahan terpisah dalam kelompok berbeda menjadi penulisan berbeda, hanya kolom yang berubah', () => {
    const base = docToForm(lama);
    const form = { ...base, tagline: 'Halo', galeriFoto: ['https://a.test/1.jpg'], prestasi: [{ ...newPrestasi(), judul: 'Juara', tahun: '2024', tingkat: 'Nasional' }] };
    const plan = planWrites(base, form, NOW);
    expect(plan.map((w) => w.id)).toEqual(['galeriFoto', 'prestasi', 'inti']);
    expect(plan.find((w) => w.id === 'inti').data).toEqual({ tagline: 'Halo' });
    expect(plan.find((w) => w.id === 'galeriFoto').data).toEqual({ galeriFoto: ['https://a.test/1.jpg'] });
    expect(plan.find((w) => w.id === 'prestasi').data.prestasi).toEqual([{ judul: 'Juara', tahun: 2024, tingkat: 'Nasional', deskripsi: '' }]);
  });
  test('tidak pernah menyertakan nama, kategori, adminUID, atau kolom di luar daftar', () => {
    const base = docToForm(lama);
    const form = { ...base, nama: 'Palsu', kategori: 'BEM', adminUID: 'x', tagline: 'a', email: 'A@B.CO' };
    const keys = planWrites(base, form, NOW).flatMap((w) => Object.keys(w.data));
    expect(keys.sort()).toEqual(['email', 'tagline']);
    keys.forEach((k) => expect(ORG_PROFILE_FIELDS).toContain(k));
  });
  test('mengosongkan Instagram yang berasal dari kolom lama sosmed ikut mengosongkan sosmed', () => {
    const base = docToForm(lama);
    const form = { ...base, sosial: { ...base.sosial, instagram: '' } };
    const plan = planWrites(base, form, NOW);
    expect(plan).toHaveLength(1);
    expect(plan[0].data).toEqual({ sosial: {}, sosmed: '' });
  });
  test('mengubah Instagram menjadi nilai lain tidak menyentuh sosmed', () => {
    const base = docToForm(lama);
    const form = { ...base, sosial: { ...base.sosial, instagram: 'hima_baru' } };
    expect(planWrites(base, form, NOW)[0].data).toEqual({ sosial: { instagram: 'hima_baru' } });
  });
  test('setiap penulisan memuat nilai yang sudah dibersihkan dan sesuai batas', () => {
    const base = docToForm(lama);
    const form = { ...base, tagline: 't'.repeat(500), tags: ['A', 'a', 'B'], misi: ['  satu  ', '', 'dua'] };
    const [w] = planWrites(base, form, NOW);
    expect(w.data.tagline).toHaveLength(ORG_LIMITS.tagline);
    expect(w.data.tags).toEqual(['a', 'b']);
    expect(w.data.misi).toEqual(['satu', 'dua']);
  });
});

describe('fieldErrors', () => {
  const base = docToForm(lama);
  test('formulir bersih tanpa galat', () => { expect(fieldErrors(base, NOW)).toEqual({}); });
  test('galat dari kontrak bersama diberi pesan Indonesia per kolom', () => {
    const e = fieldErrors({ ...base, email: 'bukan-email', whatsapp: '12', logo: 'ftp://x', tahunBerdiri: '1800' }, NOW);
    expect(Object.keys(e).sort()).toEqual(['email', 'logo', 'tahunBerdiri', 'whatsapp']);
    expect(e.email).toMatch(/e-mail/i);
  });
  test('kolom lama sosmed yang bukan URL (tanpa kolom isian) tidak memblokir penyimpanan', () => {
    expect(fieldErrors(docToForm({ ...lama, sosmed: '@hima_elins' }), NOW)).toEqual({});
  });
  test('pendaftaran dibuka tanpa tautan/keterangan ditolak; dengan keterangan lolos', () => {
    expect(fieldErrors({ ...base, rekrutmen: { ...base.rekrutmen, buka: true } }, NOW).rekrutmen).toMatch(/Pendaftaran/);
    expect(fieldErrors({ ...base, rekrutmen: { ...base.rekrutmen, buka: true, deskripsi: 'Daftar di sekretariat' } }, NOW)).toEqual({});
  });
  test('butir program/prestasi tanpa judul tetapi berisi hal lain dilaporkan, butir kosong total diabaikan', () => {
    const f = { ...base, programUnggulan: [{ ...newProgram(), deskripsi: 'x' }, newProgram()], prestasi: [{ ...newPrestasi(), tahun: '2024' }, newPrestasi(), { ...newPrestasi(), judul: 'J', tahun: '1800' }] };
    const e = fieldErrors(f, NOW);
    expect(e['programUnggulan.0']).toMatch(/Judul/);
    expect(e['programUnggulan.1']).toBeUndefined();
    expect(e['prestasi.0']).toMatch(/Judul/);
    expect(e['prestasi.1']).toBeUndefined();
    expect(e['prestasi.2']).toMatch(/Tahun/);
  });
});

describe('alat daftar', () => {
  test('moveItem menukar tetangga dan menjaga batas', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    const arr = ['a', 'b'];
    expect(moveItem(arr, 0, -1)).toBe(arr);
    expect(moveItem(arr, 1, 1)).toBe(arr);
  });
  test('addTags: koma memisah, huruf kecil, tanpa duplikat, dibatasi jumlah dan panjang', () => {
    expect(addTags([], 'Riset, riset , Robotika,')).toEqual(['riset', 'robotika']);
    const penuh = Array.from({ length: ORG_LIMITS.tags }, (_, i) => `t${i}`);
    expect(addTags(penuh, 'baru')).toEqual(penuh);
    expect(addTags([], 'x'.repeat(100))[0]).toHaveLength(ORG_LIMITS.tagItem);
  });
  test('setiap butir kelengkapan yang mungkin kosong punya bagian dan label', () => {
    Object.keys(MISSING_LABEL).forEach((k) => expect(SECTION_OF[k]).toBeTruthy());
  });
});
