import { wilayahTerdekat, jarakKm, KAMPUS, namaWilayahDariId, bulatkanKoordinat, titikDariId } from './wilayahIndonesia';

test('titik di sekitar kampus -> Sleman/DIY', () => {
  const w = wilayahTerdekat(KAMPUS.lat, KAMPUS.lng);
  expect(w.id.startsWith('DIY-')).toBe(true);
  expect(w.jarakKm).toBeLessThan(15);
});
test('kota besar dipetakan ke wilayah yang masuk akal', () => {
  expect(wilayahTerdekat(-6.2, 106.8).id).toBe('JKT');
  expect(wilayahTerdekat(-8.67, 115.21).id).toBe('BALI');
  expect(wilayahTerdekat(3.6, 98.7).id).toBe('SUMUT');
});
test('luar negeri dipetakan ke negara; Indonesia tetap diprioritaskan', () => {
  expect(wilayahTerdekat(51.5, -0.12).id).toBe('NEG-UK');
  expect(wilayahTerdekat(3.14, 101.69).id).toBe('NEG-MY');
  expect(wilayahTerdekat(1.35, 103.82).id).toBe('NEG-SG');
  expect(wilayahTerdekat(0.9, 104.4).id).toBe('KEPRI');
  expect(wilayahTerdekat(35.7, 139.7).nama).toBe('Jepang');
  expect(titikDariId('NEG-JP').lat).toBeCloseTo(35.68, 1);
});
test('tengah samudra -> LAIN; input tidak valid aman', () => {
  expect(wilayahTerdekat(-40, -100).id).toBe('LAIN');
  expect(wilayahTerdekat(NaN, 10).id).toBe('LAIN');
  expect(namaWilayahDariId('LAIN')).toMatch(/lain/i);
});
test('jarak dan pembulatan', () => {
  expect(jarakKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.2, 0);
  expect(bulatkanKoordinat(-7.77069)).toBe(-7.77);
});
