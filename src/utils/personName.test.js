import { tidyName } from './personName';

test('huruf besar/kecil semua dirapikan, campuran dibiarkan', () => {
  expect(tidyName('INDAH RAMADANI')).toBe('Indah Ramadani');
  expect(tidyName('ayu ghani utami')).toBe('Ayu Ghani Utami');
  expect(tidyName('Muhammad Ghazy Alhusna')).toBe('Muhammad Ghazy Alhusna');
  expect(tidyName('  asyifa   nayla  adiazza ')).toBe('Asyifa Nayla Adiazza');
});
test('gelar bertitik tidak dirusak; tanda hubung dan apostrof', () => {
  expect(tidyName('Erwin Fakhrurozi, S.T., M.M.')).toBe('Erwin Fakhrurozi, S.T., M.M.');
  expect(tidyName('ISMAIL, S.SI., M.SI.')).toBe('Ismail, S.SI., M.SI.');
  expect(tidyName("SITI NUR-AINI D'ARC")).toBe("Siti Nur-Aini D'Arc");
});
test('nilai kosong aman', () => { expect(tidyName(null)).toBe(''); expect(tidyName(undefined)).toBe(''); expect(tidyName('')).toBe(''); });
