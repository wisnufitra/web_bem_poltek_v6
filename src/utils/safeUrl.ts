// src/utils/safeUrl.js
// Tahap 2 keamanan (2026-10-17): banyak halaman merender URL yang berasal dari Firestore/isian pengguna sebagai
// `<a href={...}>` atau `window.open(...)`. Nilai seperti `javascript:fetch(...)` akan dieksekusi di sesi browser
// siapa pun yang mengkliknya (stored XSS lintas peran). safeHref() hanya meloloskan skema yang aman; selain itu
// mengembalikan `fallback` ('#'). Pelengkap isSafeUrl.js (validasi saat input) -- ini validasi saat TAMPIL.
const SAFE_SCHEME = /^(?:https?:|mailto:|tel:)/i;

export const safeHref = (value: unknown, fallback = '#'): string => {
    if (typeof value !== 'string') return fallback;
    // buang spasi & karakter kontrol yang dipakai untuk menyamarkan skema ("java\tscript:")
    // eslint-disable-next-line no-control-regex
    const v = value.replace(/[\u0000-\u001F\u007F\s]+/g, '').trim();
    if (!v) return fallback;
    if (SAFE_SCHEME.test(v)) return value.trim();
    // tautan internal: "/rute", "#anchor", atau "?query" (bukan "//host" yang berarti protocol-relative)
    if (/^(?:\/(?!\/)|#|\?)/.test(v)) return value.trim();
    return fallback;
};

// window.open yang aman: skema divalidasi dan opener diputus.
export const safeOpen = (url: unknown, target = '_blank'): Window | null => {
    const href = safeHref(url, '');
    if (!href) return null;
    return window.open(href, target, 'noopener,noreferrer');
};

// Pelindung global (dipasang sekali di index.js): kalau ada <a href="javascript:..."> yang lolos dari patch
// per-komponen, klik-nya dibatalkan. Lapisan terakhir di samping CSP (script-src tanpa 'unsafe-inline').
export const installUnsafeLinkGuard = (): void => {
    document.addEventListener('click', (e) => {
        const el = e.target as Element | null;
        const a = el && el.closest ? el.closest('a[href]') : null;
        if (!a) return;
        // eslint-disable-next-line no-control-regex
        const href = (a.getAttribute('href') || '').replace(/[\u0000-\u001F\u007F\s]+/g, '');
        if (/^(?:javascript|data|vbscript):/i.test(href)) {
            e.preventDefault();
            e.stopPropagation();
            console.warn('Tautan berbahaya diblokir:', href.slice(0, 60));
        }
    }, true);
};
