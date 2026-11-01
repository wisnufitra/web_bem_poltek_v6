import { normalizeEmail, isPlausibleEmail } from './emailVerification';
import { validatePasswordKey } from './passwordPolicy';
import { dictionaries } from '../i18n/dictionaries';
import { translate } from '../i18n/translate';

// Validasi form pendaftaran (murni, tanpa Firebase) supaya aturannya bisa diuji dan dipakai ulang oleh tampilan.
// Aturan menghasilkan KUNCI kamus (src/i18n/locales/<bahasa>/auth.js) agar tampilan menerjemahkannya saat render; fungsi tanpa akhiran
// "Key" mengembalikan teks Indonesia seperti sebelumnya.

export type RegisterField = 'nama' | 'nim' | 'prodi' | 'email' | 'password' | 'confirmPassword' | 'terms';
export type FieldErrors = Partial<Record<RegisterField, string>>;

export interface RegisterInput {
  nama: string; nim: string; prodi: string; email: string; password: string; confirmPassword: string; terms: boolean;
}

// urutan tampil di formulir: dipakai untuk memfokuskan isian pertama yang salah
export const FIELD_ORDER: RegisterField[] = ['nama', 'nim', 'prodi', 'email', 'password', 'confirmPassword', 'terms'];

export const cleanName = (v: string): string => v.normalize('NFKC').replace(/\s+/g, ' ').trim();
export const cleanNim = (v: string): string => v.normalize('NFKC').replace(/\s+/g, '').toUpperCase();

export const validateFieldKey = (field: RegisterField, input: RegisterInput): string | null => {
  switch (field) {
    case 'nama': {
      const n = cleanName(input.nama);
      if (!n) return 'auth.val.nameRequired';
      if (n.length < 3) return 'auth.val.nameShort';
      if (!/\p{L}.*\p{L}/u.test(n)) return 'auth.val.nameLetters';
      if (/^\d+$/.test(n)) return 'auth.val.nameDigits';
      return null;
    }
    case 'nim': {
      const n = cleanNim(input.nim);
      if (!n) return 'auth.val.nimRequired';
      if (n.length < 5) return 'auth.val.nimShort';
      if (n.length > 20) return 'auth.val.nimLong';
      if (!/^[A-Z0-9./-]+$/.test(n)) return 'auth.val.nimChars';
      if (!/\d/.test(n)) return 'auth.val.nimDigit';
      return null;
    }
    case 'prodi':
      return cleanName(input.prodi).length < 2 ? 'auth.val.prodiRequired' : null;
    case 'email': {
      const e = normalizeEmail(input.email);
      if (!e) return 'auth.val.emailRequired';
      if (!isPlausibleEmail(e)) return 'auth.val.emailFormat';
      return null;
    }
    case 'password':
      return input.password ? validatePasswordKey(input.password) : 'auth.val.passwordRequired';
    case 'confirmPassword':
      if (!input.confirmPassword) return 'auth.val.confirmRequired';
      return input.confirmPassword !== input.password ? 'auth.val.confirmMismatch' : null;
    case 'terms':
      return input.terms ? null : 'auth.val.termsRequired';
    default:
      return null;
  }
};

export const validateField = (field: RegisterField, input: RegisterInput): string | null => {
  const key = validateFieldKey(field, input);
  return key ? translate(dictionaries, 'id', key) : null;
};

// Kumpulan kunci kamus per kolom yang salah (kosong bila semua benar).
export const validateRegistrationKeys = (input: RegisterInput): FieldErrors => {
  const errors: FieldErrors = {};
  FIELD_ORDER.forEach((f) => { const k = validateFieldKey(f, input); if (k) errors[f] = k; });
  return errors;
};

export const validateRegistration = (input: RegisterInput): FieldErrors => {
  const errors: FieldErrors = {};
  FIELD_ORDER.forEach((f) => { const m = validateField(f, input); if (m) errors[f] = m; });
  return errors;
};

export const firstInvalidField = (errors: FieldErrors): RegisterField | null => FIELD_ORDER.find((f) => errors[f]) || null;

// Syarat password yang ditampilkan sebagai daftar centang (selaras dengan passwordPolicy). `label` = teks Indonesia, `key` = kunci kamus.
export const passwordChecks = (pw: string): Array<{ ok: boolean; label: string; key: string }> => [
  { ok: pw.length >= 8, key: 'auth.pw.check.min' },
  { ok: /[A-Za-z]/.test(pw), key: 'auth.pw.check.letters' },
  { ok: /\d/.test(pw), key: 'auth.pw.check.digit' },
].map((c) => ({ ...c, label: translate(dictionaries, 'id', c.key) }));
