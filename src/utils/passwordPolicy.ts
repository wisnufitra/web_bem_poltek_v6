// src/utils/passwordPolicy.js
// Tahap 2 keamanan (2026-10-17): sebelumnya klien hanya menuntut >= 6 karakter (batas minimum Firebase) tanpa
// syarat lain, sehingga "123456"/"qwerty" lolos untuk akun yang punya akses admin. Kebijakan di bawah ini
// diterapkan di Register, ganti password (profil), dan reset password. Mengembalikan pesan error atau null.
// CATATAN: ini pemeriksaan sisi klien; untuk menegakkannya di server aktifkan "Password policy" di Firebase
// Console > Authentication > Settings (min 8, huruf & angka).
const COMMON = new Set([
    '12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwertyui', 'qwerty123',
    'iloveyou', '11111111', '00000000', 'abc12345', 'admin123', 'bempoltek', 'poltek123', 'indonesia',
]);

export const validatePassword = (pw: unknown): string | null => {
    if (typeof pw !== 'string' || pw.length < 8) return 'Password minimal 8 karakter.';
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password harus mengandung huruf dan angka.';
    if (COMMON.has(pw.toLowerCase())) return 'Password terlalu umum dan mudah ditebak. Gunakan kombinasi yang lebih unik.';
    if (/^(.)\1+$/.test(pw)) return 'Password tidak boleh terdiri dari satu karakter berulang.';
    return null;
};
