import React from 'react';

// Indikator kekuatan password (satu-satunya; dulu ditulis dua kali di Register & AdminProfil dengan pesan yang berbeda,
// yang di AdminProfil masih menyebut "Minimal 6 karakter" padahal kebijakan sekarang minimal 8 + huruf & angka).
// `className`/`textClassName` menyesuaikan dengan CSS halaman pemakai; skor 0-100 dari utils/passwordPolicy.
const PasswordStrengthBar = ({ score, className = 'password-strength-container', textClassName = 'strength-text' }) => {
    const color = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#ef4444';
    const text = score >= 80 ? 'Sangat Kuat (Aman)'
        : score >= 60 ? 'Kuat'
        : score >= 40 ? 'Cukup (Tambah simbol/angka)'
        : 'Lemah (Minimal 8 karakter, huruf + angka)';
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
