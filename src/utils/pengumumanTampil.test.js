import {
  isPengumumanTampil, pengumumanExpiresMs, tanggalKeAkhirHari, formatTanggalPengumuman, isPengumumanKedaluwarsa,
} from './pengumumanFeed';

jest.mock('../firebase/firebaseConfig', () => ({ db: {}, auth: {} }));
jest.mock('firebase/auth', () => ({ onAuthStateChanged: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), query: jest.fn(), where: jest.fn(), orderBy: jest.fn(), limit: jest.fn(), onSnapshot: jest.fn(),
}));

const mhs = { uid: 'u1', role_global: 'mahasiswa', assignments: [] };
const admin = { uid: 'a1', role_global: 'admin', assignments: [{ entity_id: 'ukm1' }] };
const panitia = { uid: 'p1', role_global: 'panitia', assignments: [] };
const master = { uid: 'm1', role_global: 'master', assignments: [] };

test('tamu hanya melihat tipe umum', () => {
  expect(isPengumumanTampil({ id: 'a', targetType: 'umum' }, null)).toBe(true);
  for (const t of ['mahasiswa', 'semua', 'pengurus', 'organisasi']) {
    expect(isPengumumanTampil({ id: 'a', targetType: t, targetEntityIds: ['ukm1'] }, null)).toBe(false);
  }
});

test('mahasiswa melihat umum, mahasiswa, dan alias lama semua, tetapi bukan pengurus/organisasi lain', () => {
  expect(isPengumumanTampil({ targetType: 'umum' }, mhs)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'mahasiswa' }, mhs)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'semua' }, mhs)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'pengurus' }, mhs)).toBe(false);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: ['ukm1'] }, mhs)).toBe(false);
});

test('pengurus: admin, panitia, master; organisasi: pemegang jabatan, Master, pembuat', () => {
  expect(isPengumumanTampil({ targetType: 'pengurus' }, admin)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'pengurus' }, panitia)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'pengurus' }, master)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: ['ukm1'] }, admin)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: ['ukm2'] }, admin)).toBe(false);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityId: 'ukm1' }, admin)).toBe(true);   // bentuk lama
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: ['ukm2'] }, master)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: ['ukm2'], pembuatUid: 'a1' }, admin)).toBe(true);
  expect(isPengumumanTampil({ targetType: 'organisasi', targetEntityIds: [], pembuatUid: 'x' }, admin)).toBe(false);
});

test('tipe tidak dikenal tidak tampil', () => {
  expect(isPengumumanTampil({ targetType: 'aneh' }, master)).toBe(false);
});

test('kedaluwarsa: akhir hari setempat, bukan 00.00 UTC', () => {
  const batas = tanggalKeAkhirHari('2026-11-03');
  expect(batas.getFullYear()).toBe(2026);
  expect(batas.getMonth()).toBe(10);
  expect(batas.getDate()).toBe(3);
  expect(batas.getHours()).toBe(23);
  expect(batas.getMinutes()).toBe(59);
  expect(tanggalKeAkhirHari('')).toBeNull();
  expect(tanggalKeAkhirHari('bukan tanggal')).toBeNull();

  const siang = new Date(2026, 10, 3, 12, 0, 0).getTime();
  const malam = new Date(2026, 10, 3, 23, 30, 0).getTime();
  const besok = new Date(2026, 10, 4, 0, 1, 0).getTime();
  const item = { expiresAt: { seconds: Math.floor(batas.getTime() / 1000) } };
  expect(isPengumumanKedaluwarsa(item, siang)).toBe(false);
  expect(isPengumumanKedaluwarsa(item, malam)).toBe(false);
  expect(isPengumumanKedaluwarsa(item, besok)).toBe(true);
});

test('dokumen lama (tengah malam UTC) tetap berlaku sampai akhir tanggalnya', () => {
  const lama = { seconds: Date.UTC(2026, 10, 3) / 1000 };
  const ms = pengumumanExpiresMs(lama);
  expect(new Date(ms).getHours()).toBe(23);
  expect(new Date(ms).getDate()).toBe(new Date(Date.UTC(2026, 10, 3)).getDate());
  expect(isPengumumanKedaluwarsa({ expiresAt: lama }, Date.UTC(2026, 10, 3, 5))).toBe(false);
});

test('tanpa batas atau nilai rusak: tidak kedaluwarsa', () => {
  expect(isPengumumanKedaluwarsa({})).toBe(false);
  expect(isPengumumanKedaluwarsa({ expiresAt: null })).toBe(false);
  expect(isPengumumanKedaluwarsa({ expiresAt: 'bukan tanggal' })).toBe(false);
});

test('formatTanggalPengumuman memakai fallback untuk nilai kosong/rusak', () => {
  expect(formatTanggalPengumuman(null)).toBe('Tanggal tidak tersedia');
  expect(formatTanggalPengumuman(undefined, '-')).toBe('-');
  expect(formatTanggalPengumuman({ seconds: Date.UTC(2026, 10, 3, 5) / 1000 })).toMatch(/2026/);
});
