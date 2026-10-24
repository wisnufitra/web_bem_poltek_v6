import { toLocalDateString, getWIBDateString, wibDateTimeToInstant } from './wibTime';

// Regresi bug rentang tanggal ProkerDivisi: new Date("2026-10-20T00:00:00").toISOString() di WIB menghasilkan "2026-10-19".
test('toLocalDateString mempertahankan tanggal yang dimaksud (tengah malam lokal)', () => {
  expect(toLocalDateString(new Date('2026-10-20T00:00:00'))).toBe('2026-10-20');
  expect(toLocalDateString(new Date('2026-01-01T00:00:00'))).toBe('2026-01-01');
  expect(toLocalDateString(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

test('loop rentang tanggal (pola ProkerDivisi) menghasilkan hari berurutan tanpa geser, melewati pergantian bulan', () => {
  const dates = [];
  const curr = new Date('2026-10-30T00:00:00');
  const end = new Date('2026-11-02T00:00:00');
  while (curr <= end) { dates.push(toLocalDateString(curr)); curr.setDate(curr.getDate() + 1); }
  expect(dates).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
});

test('getWIBDateString memakai UTC+7: 20:00 UTC tanggal 19 sudah tanggal 20 di WIB', () => {
  const wibShifted = new Date(Date.UTC(2026, 9, 19, 20, 0, 0) + 7 * 3600 * 1000);
  expect(getWIBDateString(wibShifted)).toBe('2026-10-20');
});

test('wibDateTimeToInstant selalu +07:00 apa pun zona perangkat', () => {
  expect(wibDateTimeToInstant('2026-10-20', '08:00').toISOString()).toBe('2026-10-20T01:00:00.000Z');
});
