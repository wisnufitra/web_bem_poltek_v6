import { jenisPerangkat, jenisPeramban, wilayahDariZonaWaktu, sumberKunjungan, bahasaPeramban } from './profilPengunjung';

test('perangkat & peramban', () => {
  expect(jenisPerangkat('Mozilla/5.0 (Linux; Android 13; SM-A52) Chrome/120 Mobile Safari/537')).toBe('Ponsel');
  expect(jenisPerangkat('Mozilla/5.0 (iPad; CPU OS 16_0)')).toBe('Tablet');
  expect(jenisPerangkat('Mozilla/5.0 (Windows NT 10.0; Win64) Chrome/120', 1440)).toBe('Komputer');
  expect(jenisPeramban('Mozilla/5.0 Chrome/120 Safari/537 Edg/120')).toBe('Edge');
  expect(jenisPeramban('Mozilla/5.0 Chrome/120 Safari/537')).toBe('Chrome');
  expect(jenisPeramban('Mozilla/5.0 (iPhone) AppleWebKit Version/16 Safari/604 Instagram 300')).toBe('Peramban dalam aplikasi');
});
test('wilayah dari zona waktu', () => {
  expect(wilayahDariZonaWaktu('Asia/Jakarta')).toMatch(/WIB/);
  expect(wilayahDariZonaWaktu('Asia/Makassar')).toMatch(/WITA/);
  expect(wilayahDariZonaWaktu('Asia/Jayapura')).toMatch(/WIT/);
  expect(wilayahDariZonaWaktu('Europe/London')).toBe('Luar Indonesia (Europe/London)');
});
test('sumber kunjungan', () => {
  expect(sumberKunjungan('', 'bem-poltek.web.app')).toBe('Langsung / tautan pribadi');
  expect(sumberKunjungan('https://bem-poltek.web.app/berita', 'bem-poltek.web.app')).toBe('Langsung / tautan pribadi');
  expect(sumberKunjungan('https://l.instagram.com/?u=x', 'bem-poltek.web.app')).toBe('Instagram');
  expect(sumberKunjungan('https://www.google.com/', 'bem-poltek.web.app')).toBe('Mesin pencari');
  expect(sumberKunjungan('https://contoh.org/', 'bem-poltek.web.app')).toBe('Situs lain');
  expect(sumberKunjungan('', 'x', 'whatsapp')).toBe('WhatsApp');
  expect(bahasaPeramban('id-ID')).toBe('Indonesia');
});
