// src/utils/sanitizeHtml.js
// Tahap 2 keamanan (2026-10-17): isi berita & keluaran AI dirender dengan dangerouslySetInnerHTML. Tanpa
// sanitasi, satu akun admin yang bocor (atau satu teks AI yang disusupi prompt injection) bisa menyisipkan
// <img onerror=...> / <script> yang berjalan di browser SEMUA pengunjung. DOMPurify membuang semua yang bukan
// whitelist di bawah ini. Tag penekanan sederhana (<b>/<i>) tetap jalan karena fitur "AI Proofread" dan
// editor berita memang memakainya.
import DOMPurify from 'dompurify';

const CONFIG = {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'u', 'br', 'p', 'span', 'a', 'ul', 'ol', 'li', 'blockquote', 'h3', 'h4', 'mark', 'sub', 'sup'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    // hanya http(s)/mailto/tel -- menolak javascript:, data:, vbscript:
    ALLOWED_URI_REGEXP: /^(?:https?|mailto|tel):/i,
};

let hookInstalled = false;
const ensureHook = () => {
    if (hookInstalled) return;
    hookInstalled = true;
    // Tautan di konten selalu buka tab baru tanpa membocorkan window.opener
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        if (node.tagName === 'A') {
            node.setAttribute('target', '_blank');
            node.setAttribute('rel', 'noopener noreferrer');
        }
    });
};

export const sanitizeHtml = (html) => {
    ensureHook();
    return DOMPurify.sanitize(String(html ?? ''), CONFIG);
};
