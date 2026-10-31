import { normalizeEmail, isPlausibleEmail } from './emailVerification';
import { validatePassword } from './passwordPolicy';

// Validasi form pendaftaran (murni, tanpa Firebase) supaya aturannya bisa diuji dan dipakai ulang oleh tampilan.

export type RegisterField = 'nama' | 'nim' | 'prodi' | 'email' | 'password' | 'confirmPassword' | 'terms';
export type FieldErrors = Partial<Record<RegisterField, string>>;

export interface RegisterInput {
  nama: string; nim: string; prodi: string; email: string; password: string; confirmPassword: string; terms: boolean;
}

// urutan tampil di formulir: dipakai untuk memfokuskan isian pertama yang salah
export const FIELD_ORDER: RegisterField[] = ['nama', 'nim', 'prodi', 'email', 'password', 'confirmPassword', 'terms'];

export const cleanName = (v: string): string => v.normalize('NFKC').replace(/\s+/g, ' ').trim();
export const cleanNim = (v: string): string => v.normalize('NFKC').replace(/\s+/g, '').toUpperCase();

export const validateField = (field: RegisterField, input: RegisterInput): string | null => {
  switch (field) {
    case 'nama': {
      const n = cleanName(input.nama);
      if (!n) return 'Nama lengkap wajib diisi.';
      if (n.length < 3) return 'Nama terlalu pendek. Tulis nama lengkap sesuai KTM.';
      if (!/\p{L}.*\p{L}/u.test(n)) return 'Nama harus berisi huruf.';
      if (/^\d+$/.test(n)) return 'Nama tidak boleh hanya angka.';
      return null;
    }
    case 'nim': {
      const n = cleanNim(input.nim);
      if (!n) return 'NIM wajib diisi.';
      if (n.length < 5) return 'NIM terlalu pendek (minimal 5 karakter).';
      if (n.length > 20) return 'NIM terlalu panjang (maksimal 20 karakter).';
      if (!/^[A-Z0-9./-]+$/.test(n)) return 'NIM hanya boleh berisi angka dan huruf.';
      if (!/\d/.test(n)) return 'NIM harus mengandung angka.';
      return null;
    }
    case 'prodi':
      return cleanName(input.prodi).length < 2 ? 'Program studi wajib diisi.' : null;
    case 'email': {
      const e = normalizeEmail(input.email);
      if (!e) return 'Email wajib diisi.';
      if (!isPlausibleEmail(e)) return 'Format email belum benar. Contoh: namaanda@gmail.com';
      return null;
    }
    case 'password':
      return input.password ? validatePassword(input.password) : 'Password wajib diisi.';
    case 'confirmPassword':
      if (!input.confirmPassword) return 'Ulangi password Anda.';
      return input.confirmPassword !== input.password ? 'Konfirmasi password tidak cocok.' : null;
    case 'terms':
      return input.terms ? null : 'Anda harus menyetujui Syarat & Ketentuan.';
    default:
      return null;
  }
};

export const validateRegistration = (input: RegisterInput): FieldErrors => {
  const errors: FieldErrors = {};
  FIELD_ORDER.forEach((f) => { const m = validateField(f, input); if (m) errors[f] = m; });
  return errors;
};

export const firstInvalidField = (errors: FieldErrors): RegisterField | null => FIELD_ORDER.find((f) => errors[f]) || null;

// Syarat password yang ditampilkan sebagai daftar centang (selaras dengan passwordPolicy)
export const passwordChecks = (pw: string): Array<{ ok: boolean; label: string }> => [
  { ok: pw.length >= 8, label: 'Minimal 8 karakter' },
  { ok: /[A-Za-z]/.test(pw), label: 'Mengandung huruf' },
  { ok: /\d/.test(pw), label: 'Mengandung angka' },
];
