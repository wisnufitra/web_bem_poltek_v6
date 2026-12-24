import { periodeDariTanggal, periodeAktifDari, periodeValid, periodeBerikutnya } from './periode';

describe('periode akademik', () => {
  test('berganti tahun ajaran mulai Juli', () => {
    expect(periodeDariTanggal(new Date(2026, 5, 30))).toBe('2025/2026');
    expect(periodeDariTanggal(new Date(2026, 6, 1))).toBe('2026/2027');
    expect(periodeDariTanggal(new Date(2026, 11, 23))).toBe('2026/2027');
    expect(periodeDariTanggal(new Date(2027, 0, 5))).toBe('2026/2027');
  });
  test('periodeAktifDari memakai konfigurasi bila ada', () => {
    expect(periodeAktifDari({ activePeriod: ' 2030/2031 ' })).toBe('2030/2031');
    expect(periodeAktifDari({ activePeriod: '' })).toMatch(/^\d{4}\/\d{4}$/);
    expect(periodeAktifDari(null)).toMatch(/^\d{4}\/\d{4}$/);
  });
  test('validasi & periode berikutnya', () => {
    expect(periodeValid('2026/2027')).toBe(true);
    expect(periodeValid('2026/2028')).toBe(false);
    expect(periodeValid('2026')).toBe(false);
    expect(periodeBerikutnya('2026/2027')).toBe('2027/2028');
    expect(periodeBerikutnya('abc')).toBe('');
  });
});
