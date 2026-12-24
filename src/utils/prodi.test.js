import { canonicalProdiName, dedupeProdiList, sameProdi, resmiProdi } from './prodi';

describe('prodi', () => {
  test('berbagai ejaan elektromekanika disatukan', () => {
    for (const v of ['Elektro Mekanika', 'Elektromekanik', 'elektromekanika', 'D3 Elektromekanika', 'Prodi Elektro-Mekanika'])
      expect(canonicalProdiName(v)).toBe('Elektromekanika');
  });
  test('ejaan lain dari dua prodi lainnya', () => {
    expect(canonicalProdiName(' teknokimia  nuklir ')).toBe('Teknokimia Nuklir');
    expect(canonicalProdiName('D-III Teknokimia')).toBe('Teknokimia Nuklir');
    expect(canonicalProdiName('Elektronika Instrumentasi')).toBe('Elektronika Instrumentasi');
    expect(canonicalProdiName('Elektronika')).toBe('Elektronika Instrumentasi');
  });
  test('tak dikenal dipertahankan, kosong tetap kosong', () => {
    expect(canonicalProdiName('  Akuntansi   Negara ')).toBe('Akuntansi Negara');
    expect(canonicalProdiName(null)).toBe('');
    expect(resmiProdi('Akuntansi')).toBeNull();
  });
  test('daftar pilihan unik dan sameProdi', () => {
    expect(dedupeProdiList(['Teknokimia Nuklir', 'Elektronika Instrumentasi', 'Elektromekanik', 'Elektro Mekanika'])).toEqual(['Teknokimia Nuklir', 'Elektronika Instrumentasi', 'Elektromekanika']);
    expect(sameProdi('Elektro Mekanika', 'Elektromekanika')).toBe(true);
    expect(sameProdi('Teknokimia Nuklir', 'Elektromekanika')).toBe(false);
  });
});
