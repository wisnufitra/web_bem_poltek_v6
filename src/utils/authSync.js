// src/utils/authSync.js
//
// Sinkronisasi login/logout antar-tab. BroadcastChannel TIDAK tersedia di Safari < 15.4 dan beberapa WebView:
// dulu `new BroadcastChannel(...)` dijalankan saat modul diimpor (top-level) sehingga di browser itu seluruh
// aplikasi gagal dimuat (layar putih). Sekarang dibuat malas + dijaga; tanpa dukungan, sinkronisasi antar-tab
// dilewati tanpa efek lain.
let authChannel = null;
const getChannel = () => {
    if (authChannel) return authChannel;
    if (typeof BroadcastChannel === 'undefined') return null;
    try { authChannel = new BroadcastChannel('auth-channel'); } catch (e) { authChannel = null; }
    return authChannel;
};

/**
 * Mengirim pesan ke semua tab lain bahwa status auth berubah.
 * @param {'login' | 'logout'} status - Status baru.
 */
export const broadcastAuthChange = (status) => {
    const ch = getChannel();
    if (ch) ch.postMessage(status);
};

/**
 * Mendengarkan perubahan auth dari tab lain.
 * Jika ada pesan 'login' atau 'logout', muat ulang halaman.
 * Mengembalikan fungsi pembersih (dulu tidak ada -> listener menumpuk).
 */
export const listenForAuthChange = () => {
    const ch = getChannel();
    if (!ch) return () => {};
    const handler = (event) => {
        if (event.data === 'login' || event.data === 'logout') {
            // Muat ulang halaman untuk mengambil status auth terbaru
            window.location.reload();
        }
    };
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
};
