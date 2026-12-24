import { buildPublicMirror, mirrorIsCurrent, planMirrorSync, isLocked, publicVisibility, PUBLIC_MIRROR_FIELDS } from './publikasiMirror';

const NOW = { now: true };
const repo = (id, extra = {}) => ({
  id, judul: 'J-' + id, status: 'approved', email_kontak: 'rahasia@x.id', no_wa: '0812', uploader_uid: 'u1',
  file_url: 'https://x/f', file_view_url: 'https://x/v', created_at: 'c', views: 3, downloads: 1, ...extra,
});

describe('buildPublicMirror', () => {
  test('tidak pernah membawa data pribadi', () => {
    const m = buildPublicMirror(repo('a'), null, NOW);
    ['email_kontak', 'no_wa', 'uploader_uid', 'rejection_reason', 'id'].forEach((k) => expect(m).not.toHaveProperty(k));
    Object.keys(m).forEach((k) => expect(PUBLIC_MIRROR_FIELDS).toContain(k));
  });
  test('Open Access membawa tautan berkas dan visibilitas dinormalkan', () => {
    const m = buildPublicMirror(repo('a'), null, NOW);
    expect(m.visibilitas).toBe('Open Access');
    expect(m.file_url).toBe('https://x/f');
  });
  test('Embargoed: tautan berkas dibuang', () => {
    const m = buildPublicMirror(repo('a', { visibilitas: 'Embargoed' }), null, NOW);
    expect(m.visibilitas).toBe('Embargoed');
    expect(m).not.toHaveProperty('file_url');
    expect(m).not.toHaveProperty('file_view_url');
  });
  test('Internal Campus (nilai lama): tetap terbuka dibaca siapa pun, tercatat sebagai Open Access', () => {
    const m = buildPublicMirror(repo('a', { visibilitas: 'Internal Campus' }), null, NOW);
    expect(m.visibilitas).toBe('Open Access');
    expect(m.file_url).toBe('https://x/f');
    expect(m.file_view_url).toBe('https://x/v');
  });
  test('hitungan cermin tidak diturunkan oleh salinan privat yang usang', () => {
    const m = buildPublicMirror(repo('a', { views: 3, downloads: 1 }), { views: 40, downloads: 7 }, NOW);
    expect(m.views).toBe(40);
    expect(m.downloads).toBe(7);
  });
  test('tanpa cermin lama memakai angka privat; tanpa angka sama sekali tidak menulis kolom', () => {
    expect(buildPublicMirror(repo('a'), null, NOW).views).toBe(3);
    const m = buildPublicMirror(repo('a', { views: undefined, downloads: undefined }), null, NOW);
    expect(m).not.toHaveProperty('views');
  });
  test('updated_at jatuh ke created_at lalu ke waktu sekarang', () => {
    expect(buildPublicMirror(repo('a', { updated_at: 'u' }), null, NOW).updated_at).toBe('u');
    expect(buildPublicMirror(repo('a'), null, NOW).updated_at).toBe('c');
    expect(buildPublicMirror(repo('a', { created_at: undefined }), null, NOW).updated_at).toBe(NOW);
  });
});

describe('mirrorIsCurrent', () => {
  const ok = { status: 'approved', updated_at: 'u', visibilitas: 'Open Access' };
  test('cermin sehat', () => expect(mirrorIsCurrent(ok, repo('a'))).toBe(true));
  test('cermin lama tanpa visibilitas perlu ditulis ulang (agar field visibilitas terisi)', () => expect(mirrorIsCurrent({ status: 'approved', updated_at: 'u' }, repo('a'))).toBe(false));
  test('tanpa cermin / tanpa updated_at / bukan approved -> perlu ditulis', () => {
    expect(mirrorIsCurrent(undefined, repo('a'))).toBe(false);
    expect(mirrorIsCurrent({ status: 'approved' }, repo('a'))).toBe(false);
    expect(mirrorIsCurrent({ ...ok, status: 'pending' }, repo('a'))).toBe(false);
  });
  test('karya terkunci yang masih membocorkan tautan di cermin lama -> perlu diperbaiki', () => {
    expect(mirrorIsCurrent({ ...ok, file_url: 'https://x/f' }, repo('a', { visibilitas: 'Embargoed' }))).toBe(false);
    expect(mirrorIsCurrent({ status: 'approved', updated_at: 'u', file_url: 'x' }, repo('a', { visibilitas: 'Embargoed' }))).toBe(false);
    expect(mirrorIsCurrent({ ...ok, visibilitas: 'Embargoed' }, repo('a', { visibilitas: 'Embargoed' }))).toBe(true);
  });
  test('karya Internal Campus yang cermin lamanya tanpa tautan (hasil perbaikan sebelumnya) -> ditulis ulang agar terbuka', () => {
    expect(mirrorIsCurrent({ status: 'approved', updated_at: 'u', visibilitas: 'Internal Campus' }, repo('a', { visibilitas: 'Internal Campus' }))).toBe(false);
    expect(mirrorIsCurrent({ ...ok }, repo('a', { visibilitas: 'Internal Campus' }))).toBe(true);
  });
});

describe('planMirrorSync', () => {
  test('menulis yang kurang dan membuang yang usang', () => {
    const mirror = new Map([['a', { status: 'approved', updated_at: 'u', visibilitas: 'Open Access' }], ['usang', { status: 'approved' }]]);
    const plan = planMirrorSync([repo('a'), repo('b'), repo('c', { status: 'pending' })], mirror);
    expect(plan.toWrite.map((d) => d.id)).toEqual(['b']);
    expect(plan.toDelete).toEqual(['usang']);
    expect(plan.deleteSkipped).toBe(false);
  });
  test('PENGAMAN: daftar karya kosong tidak boleh menghapus cermin yang ada', () => {
    const mirror = new Map([['a', { status: 'approved', updated_at: 'u' }], ['b', { status: 'approved', updated_at: 'u' }]]);
    const plan = planMirrorSync([], mirror);
    expect(plan.toDelete).toEqual([]);
    expect(plan.toWrite).toEqual([]);
    expect(plan.deleteSkipped).toBe(true);
  });
  test('cermin kosong dan karya kosong: tidak ada apa-apa', () => {
    expect(planMirrorSync([], new Map())).toEqual({ toWrite: [], toDelete: [], deleteSkipped: false });
  });
  test('karya yang ditarik (pending/rejected) menghapus cermin walau daftar tidak kosong', () => {
    const plan = planMirrorSync([repo('a', { status: 'rejected' })], new Map([['a', { status: 'approved', updated_at: 'u' }]]));
    expect(plan.toDelete).toEqual(['a']);
  });
});

test('isLocked / publicVisibility', () => {
  expect(isLocked(undefined)).toBe(false);
  expect(isLocked('Open Access')).toBe(false);
  expect(isLocked('Internal Campus')).toBe(false);
  expect(isLocked('Embargoed')).toBe(true);
  expect(publicVisibility('Internal Campus')).toBe('Open Access');
  expect(publicVisibility('Embargoed')).toBe('Embargoed');
});
