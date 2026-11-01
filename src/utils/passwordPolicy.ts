// src/utils/passwordPolicy.js
// Tahap 2 keamanan (2026-10-17): sebelumnya klien hanya menuntut >= 6 karakter (batas minimum Firebase) tanpa
// syarat lain, sehingga "123456"/"qwerty" lolos untuk akun yang punya akses admin. Kebijakan di bawah ini
// diterapkan di Register, ganti password (profil), dan reset password. Mengembalikan pesan error atau null.
// CATATAN: ini pemeriksaan sisi klien; untuk menegakkannya di server aktifkan "Password policy" di Firebase
// Console > Authentication > Settings (min 8, huruf & angka).
import { dictionaries } from '../i18n/dictionaries';
import { translate } from '../i18n/translate';

const COMMON = new Set([
    '12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwertyui', 'qwerty123',
    'iloveyou', '11111111', '00000000', 'abc12345', 'admin123', 'bempoltek', 'poltek123', 'indonesia',
]);

// Versi kunci kamus (src/i18n/locales/<bahasa>/auth.js): tampilan menerjemahkannya saat render supaya ikut berganti bahasa.
export const validatePasswordKey = (pw: unknown): string | null => {
    if (typeof pw !== 'string' || pw.length < 8) return 'auth.pw.min';
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'auth.pw.letterDigit';
    if (COMMON.has(pw.toLowerCase())) return 'auth.pw.common';
    if (/^(.)\1+$/.test(pw)) return 'auth.pw.repeat';
    return null;
};

// Versi teks Indonesia (dipakai halaman admin/profil dan uji yang sudah ada).
export const validatePassword = (pw: unknown): string | null => {
    const key = validatePasswordKey(pw);
    return key ? translate(dictionaries, 'id', key) : null;
};
