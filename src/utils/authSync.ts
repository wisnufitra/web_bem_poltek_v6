// src/utils/authSync.ts
//
// Sinkronisasi logout antar-tab. BroadcastChannel TIDAK tersedia di Safari < 15.4 dan beberapa WebView:
// dulu `new BroadcastChannel(...)` dijalankan saat modul diimpor (top-level) sehingga di browser itu seluruh
// aplikasi gagal dimuat (layar putih). Sekarang dibuat malas + dijaga; tanpa dukungan, sinkronisasi antar-tab
// dilewati tanpa efek lain.
let authChannel: BroadcastChannel | null = null;
const getChannel = (): BroadcastChannel | null => {
    if (authChannel) return authChannel;
    if (typeof BroadcastChannel === 'undefined') return null;
    try { authChannel = new BroadcastChannel('auth-channel'); } catch (e) { authChannel = null; }
    return authChannel;
};

/**
 * Memberi tahu tab lain bahwa pengguna KELUAR (logout eksplisit lewat tombol Logout).
 * Hanya logout yang disiarkan: login memakai sesi per-tab sehingga tab lain tidak perlu tahu.
 */
export const broadcastAuthChange = (status: 'login' | 'logout'): void => {
    if (status !== 'logout') return;
    const ch = getChannel();
    if (ch) ch.postMessage('logout');
};

/**
 * Mendengarkan logout dari tab lain. `onRemoteLogout` dipanggil di tab ini (tab pengirim tidak menerima pesannya sendiri).
 * Dulu: setiap pesan memuat-ulang halaman dan fungsi pengirim tidak pernah dipanggil di mana pun (fitur mati).
 * Mengembalikan fungsi pembersih.
 */
export const listenForAuthChange = (onRemoteLogout?: () => void): (() => void) => {
    const ch = getChannel();
    if (!ch || typeof onRemoteLogout !== 'function') return () => {};
    const handler = (event: MessageEvent): void => { if (event.data === 'logout') onRemoteLogout(); };
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
};
