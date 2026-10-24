// src/utils/gasGateway.js
// Klien tipis untuk "gateway" Google Apps Script (lihat folder gas/).
//
// Tahap 0 keamanan (2026-10-17): kunci rahasia (token Fonnte WhatsApp, kunci Gemini) TIDAK BOLEH ada
// di kode klien maupun di Firestore yang bisa dibaca banyak orang. Paket Firebase Spark tidak punya
// Cloud Functions, jadi rahasia disimpan di Script Properties Google Apps Script (gratis), dan klien
// hanya mengirim permintaan + Firebase ID token miliknya. Skrip memverifikasi ID token itu dan peran
// penggunanya sebelum memakai rahasia.
import { auth } from '../firebase/firebaseConfig';

// URL Web App hasil deploy gas/Gateway.gs. Bukan rahasia (aman ada di bundle), tapi dibaca dari env
// supaya mudah diganti tanpa ubah kode. Isi di file .env.local -- lihat .env.example.
export const GATEWAY_URL = process.env.REACT_APP_GAS_GATEWAY_URL || '';

/**
 * @param {'wa'|'ai'} action
 * @param {object} payload
 * @param {string} [urlOverride] - mis. gas_webhook_url yang tersimpan di konfigurasi WA
 */
export const callGateway = async (action, payload, urlOverride) => {
    const url = urlOverride || GATEWAY_URL;
    if (!url) throw new Error('URL Gateway belum dikonfigurasi (REACT_APP_GAS_GATEWAY_URL).');

    const user = auth.currentUser;
    if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
    const idToken = await user.getIdToken();

    const response = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        // text/plain menghindari preflight CORS (Apps Script tidak menangani OPTIONS)
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, idToken, ...payload }),
    });

    let result;
    try {
        result = await response.json();
    } catch (e) {
        throw new Error('Respons gateway tidak valid.');
    }
    if (result.status !== 'success') throw new Error(result.message || 'Gateway menolak permintaan.');
    return result;
};

/**
 * Minta Gemini lewat gateway. Mengembalikan teks hasil.
 */
export const askGemini = async ({ prompt, systemInstruction, temperature = 0.5 }) => {
    const result = await callGateway('ai', { prompt, systemInstruction, temperature });
    return result.text || '';
};
