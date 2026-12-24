import { hitungAnalitik } from './analitikPublikasi';

const d = (s) => ({ seconds: Math.floor(new Date(s).getTime() / 1000) });
const docs = [
  { id: 'a', status: 'approved', prodi: 'Teknokimia Nuklir', jenis_karya: 'Skripsi', created_at: d('2026-01-05'), approved_at: d('2026-01-09'), penulis: [{ nama: 'A', nim: '1' }], judul: 'A' },
  { id: 'b', status: 'approved', prodi: 'elektronika instrumentasi', jenis_karya: 'Jurnal', created_at: d('2026-03-10'), updated_at: d('2026-03-12'), penulis: [{ nama: 'B', nim: '2' }, { nama: 'C', nim: '1' }], judul: 'B', views: 3 },
  { id: 'c', status: 'pending', prodi: 'Elektromekanika', created_at: d('2026-03-01') },
  { id: 'd', status: 'rejected', prodi: 'Elektromekanika', created_at: d('2026-02-01') },
  { id: 'e', status: 'draft', prodi: 'Elektromekanika', created_at: d('2026-02-01') },
];
const publik = [{ id: 'a', views: 10, downloads: 4 }, { id: 'b', views: 1, downloads: 2 }];
const now = new Date('2026-03-20');

test('ringkasan, tanpa draft, counter publik dipakai', () => {
  const r = hitungAnalitik(docs, publik, { sekarang: now });
  expect(r.total).toBe(4);
  expect([r.disetujui, r.menunggu, r.ditolak]).toEqual([2, 1, 1]);
  expect(r.dibaca).toBe(13); expect(r.diunduh).toBe(6);
  expect(r.tingkatPersetujuan).toBeCloseTo(2 / 3);
  expect(r.penulisTotal).toBe(3); expect(r.penulisUnik).toBe(2);
});
test('median hari proses hanya dari approved_at asli', () => {
  const r = hitungAnalitik(docs, publik, { sekarang: now });
  expect(r.jumlahDataProses).toBe(1); expect(r.medianHariProses).toBeCloseTo(4);
});
test('deret bulanan tanpa bolong dan kumulatif', () => {
  const r = hitungAnalitik(docs, publik, { sekarang: now });
  expect(r.bulan.map((b) => b.key)).toEqual(['2026-01', '2026-02', '2026-03']);
  expect(r.bulan[2].kumulatif).toBe(2);
  expect(r.bulan[1].diajukan).toBe(1);
});
test('prodi dinormalkan, filter prodi dan rentang', () => {
  const r = hitungAnalitik(docs, publik, { sekarang: now });
  expect(r.perProdi.map((p) => p.nama).sort()).toEqual(['Elektromekanika', 'Elektronika Instrumentasi', 'Teknokimia Nuklir']);
  expect(hitungAnalitik(docs, publik, { sekarang: now, prodi: 'Elektromekanika' }).total).toBe(2);
  expect(hitungAnalitik(docs, publik, { sekarang: now, bulanTerakhir: 1 }).total).toBe(2);
  expect(r.antreanLama).toBe(1);
  expect(r.terbanyakDibaca[0].id).toBe('a');
});
