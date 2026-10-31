import { validateField, validateRegistration, firstInvalidField, passwordChecks, cleanNim, cleanName } from './registerValidation';

const ok = { nama: 'Budi Santoso', nim: '2300123', prodi: 'Teknokimia Nuklir', email: 'budi@gmail.com', password: 'Passw0rd123', confirmPassword: 'Passw0rd123', terms: true };

test('isian yang benar lolos tanpa error', () => {
  expect(validateRegistration(ok)).toEqual({});
  expect(firstInvalidField({})).toBeNull();
});

test('nama: kosong, pendek, hanya angka, tanpa huruf', () => {
  expect(validateField('nama', { ...ok, nama: '  ' })).toMatch(/wajib/);
  expect(validateField('nama', { ...ok, nama: 'Al' })).toMatch(/pendek/);
  expect(validateField('nama', { ...ok, nama: '12345' })).toMatch(/huruf/);
  expect(validateField('nama', { ...ok, nama: 'Siti  Nur   Aini' })).toBeNull();
  expect(cleanName('  Siti   Nur ')).toBe('Siti Nur');
});

test('NIM: dibersihkan lalu diperiksa panjang, karakter, dan angka', () => {
  expect(cleanNim(' 23 00 123 ')).toBe('2300123');
  expect(validateField('nim', { ...ok, nim: '123' })).toMatch(/pendek/);
  expect(validateField('nim', { ...ok, nim: '1'.repeat(21) })).toMatch(/panjang/);
  expect(validateField('nim', { ...ok, nim: 'ABCDEF' })).toMatch(/angka/);
  expect(validateField('nim', { ...ok, nim: '23#0123' })).toMatch(/hanya boleh/);
  expect(validateField('nim', { ...ok, nim: '2300.123' })).toBeNull();
});

test('email: spasi dan huruf besar dimaafkan, format salah ditolak', () => {
  expect(validateField('email', { ...ok, email: '  Budi@Gmail.com ' })).toBeNull();
  expect(validateField('email', { ...ok, email: 'budi@gmail' })).toMatch(/Format/);
  expect(validateField('email', { ...ok, email: '' })).toMatch(/wajib/);
});

test('password dan konfirmasi', () => {
  expect(validateField('password', { ...ok, password: 'abc' })).toMatch(/8 karakter/);
  expect(validateField('password', { ...ok, password: 'hurufsaja' })).toMatch(/huruf dan angka/);
  expect(validateField('confirmPassword', { ...ok, confirmPassword: 'Beda12345' })).toMatch(/tidak cocok/);
  expect(passwordChecks('abc1').map((c) => c.ok)).toEqual([false, true, true]);
});

test('semua error terkumpul dan isian pertama yang salah dipilih sesuai urutan formulir', () => {
  const errors = validateRegistration({ ...ok, nim: '1', email: 'x', terms: false });
  expect(Object.keys(errors).sort()).toEqual(['email', 'nim', 'terms']);
  expect(firstInvalidField(errors)).toBe('nim');
});
