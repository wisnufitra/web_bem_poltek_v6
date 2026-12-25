import { daftarEmailPengguna, bagiKelompok, analitikPengguna, analitikKonten, analitikPeminjaman, analitikLog, analitikTren , rapikanUkuran } from './monitoringUmum';

const ts = (s) => ({ seconds: Math.floor(new Date(s).getTime() / 1000) });
const now = new Date('2026-12-23T10:00:00');

test('pengguna: mingguan, angkatan, prodi, jabatan periode aktif', () => {
  const r = analitikPengguna([
    { id: '1', role_global: 'mahasiswa', prodi: 'Teknokimia Nuklir', nim: '2122001', createdAt: ts('2026-12-22'), isVerifiedStudent: true, verifikasiEmail: { terkirim: true } },
    { id: '2', role_global: 'mahasiswa', prodi: 'elektronika instrumentasi', nim: '2123002', createdAt: ts('2026-12-01'), verifikasiEmail: { terkirim: false } },
    { id: '3', role_global: 'admin', createdAt: ts('2025-01-01'), assignments: [{ entity_name: 'HIMA', period: '2026/2027' }, { entity_name: 'DPM', period: '2025/2026' }] },
  ], '2026/2027', now);
  expect(r.mahasiswa).toBe(2); expect(r.mahasiswaTerverifikasi).toBe(1);
  expect(r.perAngkatan.map((x) => x.nama)).toEqual(['2022', '2023']);
  expect(r.pendaftarMingguan).toHaveLength(12);
  expect(r.pendaftarMingguan[11].pendaftar).toBe(1);
  expect(r.jabatanPerOrganisasi).toEqual([{ nama: 'HIMA', jumlah: 1 }]);
  expect(r.email).toEqual({ terkirim: 1, gagal: 1, tidakAda: 1 });
});
test('konten: top views dan posting per bulan', () => {
  const r = analitikKonten([{ id: 'a', judul: 'A', views: 5, waktu: ts('2026-12-02') }, { id: 'b', views: 9, waktu: ts('2026-11-02'), isPublished: false }], [{ id: 'd', views: 3 }], [{ id: 'p', waktu: ts('2026-12-10') }], now);
  expect(r.beritaTeratas[0].id).toBe('b'); expect(r.beritaDraf).toBe(1);
  const des = r.perBulan[r.perBulan.length - 1]; expect([des.berita, des.pengumuman]).toEqual([1, 1]);
});
test('peminjaman: hari, jam, batal tidak dihitung pola', () => {
  const r = analitikPeminjaman([
    { id: '1', tanggal: '2026-12-21', waktuMulai: '09:00', waktuSelesai: '11:00', organisasi: 'HIMA', status: 'aktif' },
    { id: '2', tanggal: '2026-12-21', waktuMulai: '10:00', waktuSelesai: '12:00', organisasi: 'HIMA', status: 'aktif' },
    { id: '3', tanggal: '2026-12-22', waktuMulai: '10:00', waktuSelesai: '12:00', organisasi: 'UKM', status: 'dibatalkan' },
  ]);
  expect(r.hariTersibuk).toBe('Senin'); expect(r.jamTersibuk).toBe('10.00');
  expect(r.persenBatal).toBeCloseTo(1 / 3); expect(r.peminjamTeratas[0]).toEqual({ nama: 'HIMA', jumlah: 2 });
});
test('log: per hari dan per admin', () => {
  const r = analitikLog([{ id: '1', oleh: 'A', action: 'Menghapus x', timestamp: ts('2026-12-23T09:00:00') }, { id: '2', oleh: 'A', action: 'Menambahkan y', timestamp: ts('2026-12-20T09:00:00') }, { id: '3', oleh: 'B', action: 'Login', timestamp: ts('2026-01-01') }], now);
  expect(r.totalDalamRentang).toBe(2); expect(r.perAdmin[0]).toEqual({ nama: 'A', jumlah: 2 }); expect(r.perHari).toHaveLength(30);
});
test('profil pengunjung dari tren', () => {
  const r = analitikTren([{ kind: 'wilayah', itemId: 'WITA', tanggal: '20261223', views: 3 }, { kind: 'wilayah', itemId: 'LN.Europe~London', tanggal: '20261223', views: 1 }, { kind: 'sumber', itemId: 'Langsung_~_tautan~pribadi', tanggal: '20261223', views: 2 }, { kind: 'perangkat', itemId: 'Ponsel', tanggal: '20261223', views: 5 }], {}, now);
  expect(r.profil.wilayah[0].nama).toMatch(/WITA/); expect(r.profil.wilayah[1].nama).toBe('Luar Indonesia (Europe/London)');
  expect(r.profil.perangkat[0]).toEqual({ id: 'Ponsel', nama: 'Ponsel', jumlah: 5 });
});
test('tren harian', () => {
  const r = analitikTren([{ kind: 'berita', itemId: 'x', tanggal: '20261223', views: 4 }, { kind: 'sesi', itemId: 'semua', tanggal: '20261223', views: 9 }, { kind: 'halaman', itemId: 'berita', tanggal: '20261222', views: 2 }, { kind: 'karya', itemId: 'k', tanggal: '20261223', views: 1, downloads: 1 }], { 'berita:x': 'Judul X' }, now);
  expect(r.totalBerita).toBe(4); expect(r.totalSesi).toBe(9); expect(r.totalUnduhKarya).toBe(1);
  expect(r.beritaTeratas[0].judul).toBe('Judul X'); expect(r.halamanTeratas[0]).toEqual({ nama: 'berita', jumlah: 2 });
});
test('daftar email: unik, huruf kecil, buang yang tidak valid, saring peran', () => {
  const u = [
    { id: '1', email: ' Budi@Gmail.com ', namaTampilan: 'Budi', role_global: 'mahasiswa', nim: '2123001' },
    { id: '2', email: 'budi@gmail.com', role_global: 'mahasiswa' },
    { id: '3', email: 'salah-ketik', role_global: 'mahasiswa' },
    { id: '4', email: 'adm@polteknuklir.ac.id', role_global: 'admin' },
  ];
  const semua = daftarEmailPengguna(u);
  expect(semua.penerima.map((p) => p.email)).toEqual(['adm@polteknuklir.ac.id', 'budi@gmail.com']);
  expect(semua.tidakValid).toBe(1);
  expect(semua.penerima[1].angkatan).toBe('2023');
  expect(daftarEmailPengguna(u, 'mahasiswa').penerima).toHaveLength(1);
  expect(daftarEmailPengguna(u, 'pengurus').penerima[0].email).toBe('adm@polteknuklir.ac.id');
});
test('bagiKelompok membagi sesuai ukuran', () => {
  expect(bagiKelompok([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  expect(bagiKelompok([], 3)).toEqual([]);
});

test('rapikanUkuran: kosong/tidak wajar kembali ke 90, selalu di antara 10 dan 500', () => {
  expect(rapikanUkuran('')).toBe(90);
  expect(rapikanUkuran('abc')).toBe(90);
  expect(rapikanUkuran('50')).toBe(50);
  expect(rapikanUkuran('3')).toBe(10);
  expect(rapikanUkuran('-20')).toBe(10);
  expect(rapikanUkuran('9999')).toBe(500);
});
