import { buatCsv } from './unduhCsv';

test('kutip, koma, pagar, dan baris baru tidak merusak kolom', () => {
  expect(buatCsv([['Ani "Ceria"', 'A, B', 'Ruang #2', 'baris\nkedua']])).toBe('"Ani ""Ceria""","A, B","Ruang #2","baris kedua"');
});

test('sel berbentuk rumus dinetralkan, angka negatif tetap angka', () => {
  expect(buatCsv([['=HYPERLINK("x")', '+62812', -500000, '-2,5', null]])).toBe('"\'=HYPERLINK(""x"")","\'+62812","-500000","-2,5",""');
});
