import React from 'react';

// Indikator kekuatan password (satu-satunya; dulu ditulis dua kali di Register & AdminProfil dengan pesan yang berbeda,
// yang di AdminProfil masih menyebut "Minimal 6 karakter" padahal kebijakan sekarang minimal 8 + huruf & angka).
// `className`/`textClassName` menyesuaikan dengan CSS halaman pemakai; skor 0-100 dari utils/passwordPolicy.
// `texts` (opsional) = { great, strong, fair, weak } untuk halaman yang sudah dwibahasa; tanpa itu teks Indonesia bawaan dipakai.
const DEFAULT_TEXTS = { great: 'Sangat Kuat (Aman)', strong: 'Kuat', fair: 'Cukup (Tambah simbol/angka)', weak: 'Lemah (Minimal 8 karakter, huruf + angka)' };
const PasswordStrengthBar = ({ score, className = 'password-strength-container', textClassName = 'strength-text', texts = DEFAULT_TEXTS }) => {
    const color = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#ef4444';
    const text = score >= 80 ? texts.great
        : score >= 60 ? texts.strong
        : score >= 40 ? texts.fair
        : texts.weak;
    return (
        <div className={className} role="status" aria-live="polite">
            <div className="strength-track">
                <div className="strength-fill" style={{ width: `${score}%`, backgroundColor: color }} />
            </div>
            <span style={{ color }} className={textClassName || undefined}>{text}</span>
        </div>
    );
};

export default PasswordStrengthBar;
