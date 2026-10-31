import { sendEmailVerification, signInWithEmailAndPassword, signOut, verifyBeforeUpdateEmail } from 'firebase/auth';
import {
  normalizeEmail, isPlausibleEmail, maskEmail, suggestEmail, isCampusMailDomain, isGmail, describeAuthError,
  buildActionSettings, sendVerification, sendChangeEmailVerification, resendWithCredentials, cooldownRemaining, startCooldown,
  resendQuota, recordSend, clearSends, registrationQuota, recordRegistration, formatWait, RESEND_LIMIT_PER_HOUR, REGISTER_LIMIT_PER_HOUR,
} from './emailVerification';

jest.mock('firebase/auth', () => ({
  sendEmailVerification: jest.fn(), signInWithEmailAndPassword: jest.fn(), signOut: jest.fn(), verifyBeforeUpdateEmail: jest.fn(),
}));

const err = (code) => Object.assign(new Error(code), { code });

describe('penulisan alamat email', () => {
  test('normalizeEmail: huruf kecil, buang spasi dan karakter tak terlihat', () => {
    expect(normalizeEmail('  Budi.Santoso@GMAIL.com ​')).toBe('budi.santoso@gmail.com');
    expect(normalizeEmail(null)).toBe('');
  });
  test('isPlausibleEmail', () => {
    expect(isPlausibleEmail('a@b.co')).toBe(true);
    expect(isPlausibleEmail('a@b')).toBe(false);
    expect(isPlausibleEmail('a b@c.com')).toBe(false);
  });
  test('maskEmail tidak membuka alamat penuh', () => {
    expect(maskEmail('budisantoso@gmail.com')).toBe('b******o@gmail.com');
    expect(maskEmail('ab@gmail.com')).toBe('a*@gmail.com');
  });
  test('suggestEmail: salah ketik yang umum dikoreksi, domain asli tidak diganggu', () => {
    expect(suggestEmail('siti@gmaul.com')).toBe('siti@gmail.com');
    expect(suggestEmail('siti@gmail.con')).toBe('siti@gmail.com');
    expect(suggestEmail('siti@gmial.com')).toBe('siti@gmail.com');
    expect(suggestEmail('siti@yahooo.com')).toBe('siti@yahoo.com');
    expect(suggestEmail('siti@poltek.nuklir.ac')).toBe('siti@polteknuklir.ac.id');
    expect(suggestEmail('siti@gmail.com')).toBeNull();
    expect(suggestEmail('siti@mail.com')).toBeNull();           // domain asli, jaraknya 1 dari gmail.com
    expect(suggestEmail('siti@student.polteknuklir.ac.id')).toBeNull();
    expect(suggestEmail('siti@kantor-saya.co.id')).toBeNull();
    expect(suggestEmail('tanpa-at')).toBeNull();
  });
  test('deteksi domain kampus dan Gmail', () => {
    expect(isCampusMailDomain('a@polteknuklir.ac.id')).toBe(true);
    expect(isCampusMailDomain('a@student.polteknuklir.ac.id')).toBe(true);
    expect(isCampusMailDomain('a@gmail.com')).toBe(false);
    expect(isGmail('A@Gmail.com')).toBe(true);
  });
});

describe('pesan error', () => {
  test('kode dikenal -> pesan Indonesia yang jelas; kode asing tetap menyertakan kodenya', () => {
    expect(describeAuthError(err('auth/too-many-requests'))).toMatchObject({ retryable: true, code: 'auth/too-many-requests' });
    expect(describeAuthError(err('auth/invalid-email')).retryable).toBe(false);
    const unknown = describeAuthError(err('auth/aneh'));
    expect(unknown.message).toMatch(/auth\/aneh/);
    expect(describeAuthError(undefined).code).toBe('unknown');
  });
});

describe('pengiriman email verifikasi', () => {
  const user = { uid: 'u1', emailVerified: false };

  test('buildActionSettings hanya untuk origin http(s)', () => {
    expect(buildActionSettings('https://bem-poltek.web.app')).toEqual({ url: 'https://bem-poltek.web.app/login?verified=1', handleCodeInApp: false });
    expect(buildActionSettings('file://')).toBeUndefined();
    expect(buildActionSettings('')).toBeUndefined();
  });

  test('berhasil: dikirim dengan tautan balik ke /login?verified=1', async () => {
    sendEmailVerification.mockResolvedValue(undefined);
    const r = await sendVerification(user);
    expect(r).toEqual({ ok: true, withContinueUrl: true });
    expect(sendEmailVerification).toHaveBeenCalledWith(user, expect.objectContaining({ url: expect.stringMatching(/\/login\?verified=1$/) }));
  });

  test('domain belum diizinkan: ulangi TANPA tautan balik sehingga email tetap terkirim', async () => {
    sendEmailVerification.mockRejectedValueOnce(err('auth/unauthorized-continue-uri')).mockResolvedValueOnce(undefined);
    const r = await sendVerification(user);
    expect(r).toEqual({ ok: true, withContinueUrl: false });
    expect(sendEmailVerification).toHaveBeenCalledTimes(2);
    expect(sendEmailVerification.mock.calls[1]).toEqual([user]);
  });

  test('kegagalan lain dikembalikan sebagai hasil (tidak pernah melempar)', async () => {
    sendEmailVerification.mockRejectedValue(err('auth/too-many-requests'));
    await expect(sendVerification(user)).resolves.toEqual({ ok: false, code: 'auth/too-many-requests' });
    expect(sendEmailVerification).toHaveBeenCalledTimes(1);
  });

  test('ganti alamat saat daftar: tautan dikirim ke alamat BARU (dinormalkan), dengan cadangan tanpa tautan balik', async () => {
    verifyBeforeUpdateEmail.mockRejectedValueOnce(err('auth/invalid-continue-uri')).mockResolvedValueOnce(undefined);
    await expect(sendChangeEmailVerification(user, ' Baru@Gmail.com ')).resolves.toEqual({ ok: true, withContinueUrl: false });
    expect(verifyBeforeUpdateEmail.mock.calls[0][1]).toBe('baru@gmail.com');
    expect(verifyBeforeUpdateEmail.mock.calls[1]).toEqual([user, 'baru@gmail.com']);
    verifyBeforeUpdateEmail.mockRejectedValue(err('auth/email-already-in-use'));
    await expect(sendChangeEmailVerification(user, 'dipakai@gmail.com')).resolves.toEqual({ ok: false, code: 'auth/email-already-in-use' });
  });

  test('kirim ulang dari halaman Login: masuk, kirim, lalu SELALU keluar lagi', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user });
    sendEmailVerification.mockResolvedValue(undefined);
    signOut.mockResolvedValue(undefined);
    await expect(resendWithCredentials({}, ' Budi@Gmail.com ', 'Passw0rd123')).resolves.toEqual({ status: 'sent' });
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith({}, 'budi@gmail.com', 'Passw0rd123');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  test('kirim ulang: akun sudah terverifikasi -> tidak mengirim, tetap keluar', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user: { emailVerified: true } });
    signOut.mockResolvedValue(undefined);
    await expect(resendWithCredentials({}, 'a@gmail.com', 'x')).resolves.toEqual({ status: 'already-verified' });
    expect(sendEmailVerification).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  test('kirim ulang: password salah -> gagal dengan kode, tanpa melempar', async () => {
    signInWithEmailAndPassword.mockRejectedValue(err('auth/invalid-credential'));
    await expect(resendWithCredentials({}, 'a@gmail.com', 'salah')).resolves.toEqual({ status: 'failed', code: 'auth/invalid-credential' });
    expect(signOut).not.toHaveBeenCalled();
  });

  test('kirim ulang: pengiriman gagal -> status failed dan tetap keluar', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user });
    sendEmailVerification.mockRejectedValue(err('auth/too-many-requests'));
    signOut.mockResolvedValue(undefined);
    await expect(resendWithCredentials({}, 'a@gmail.com', 'x')).resolves.toEqual({ status: 'failed', code: 'auth/too-many-requests' });
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

describe('batas kirim ulang dan batas pendaftaran per browser', () => {
  beforeEach(() => localStorage.clear());
  const H = 3600e3;
  test('resendQuota menghitung kiriman dalam 1 jam terakhir per alamat, dan kedaluwarsa sendiri', () => {
    expect(resendQuota('a@gmail.com', 1000)).toEqual({ used: 0, remaining: 5, resetInSec: 0 });
    recordSend('A@gmail.com', 1000); recordSend('a@gmail.com', 2000); recordSend('a@gmail.com', 3000);
    const q = resendQuota('a@gmail.com', 4000);
    expect(q.used).toBe(3); expect(q.remaining).toBe(2);
    expect(q.resetInSec).toBe(Math.ceil((1000 + H - 4000) / 1000));
    expect(resendQuota('lain@gmail.com', 4000).used).toBe(0);
    expect(resendQuota('a@gmail.com', 1000 + H + 1).used).toBe(2);      // yang pertama sudah lewat 1 jam
    expect(resendQuota('a@gmail.com', 3000 + H + 1).used).toBe(0);
  });
  test('batas habis pada ' + RESEND_LIMIT_PER_HOUR + ' kiriman; clearSends mengosongkan', () => {
    for (let i = 0; i < RESEND_LIMIT_PER_HOUR; i++) recordSend('a@gmail.com', 1000 + i);
    expect(resendQuota('a@gmail.com', 2000).remaining).toBe(0);
    clearSends('a@gmail.com');
    expect(resendQuota('a@gmail.com', 2000).remaining).toBe(RESEND_LIMIT_PER_HOUR);
  });
  test('registrationQuota: batas pembuatan akun per browser per jam', () => {
    for (let i = 0; i < REGISTER_LIMIT_PER_HOUR; i++) recordRegistration(1000 + i);
    expect(registrationQuota(5000).remaining).toBe(0);
    expect(registrationQuota(1000 + H + 10).remaining).toBeGreaterThan(0);
  });
  test('data rusak di penyimpanan tidak membuat error', () => {
    localStorage.setItem('bem:registrations', '{bukan json');
    expect(registrationQuota(1000).used).toBe(0);
  });
  test('formatWait', () => {
    expect(formatWait(45)).toBe('45 detik');
    expect(formatWait(600)).toBe('10 menit');
  });
});

describe('jeda kirim ulang', () => {
  beforeEach(() => sessionStorage.clear());
  test('menghitung sisa detik per alamat dan berakhir sendiri', () => {
    expect(cooldownRemaining('a@gmail.com', 1000)).toBe(0);
    startCooldown('A@gmail.com', 60, 1000);
    expect(cooldownRemaining('a@gmail.com', 1000)).toBe(60);
    expect(cooldownRemaining('a@gmail.com', 31000)).toBe(30);
    expect(cooldownRemaining('a@gmail.com', 61000)).toBe(0);
    expect(cooldownRemaining('lain@gmail.com', 1000)).toBe(0);
  });
});
