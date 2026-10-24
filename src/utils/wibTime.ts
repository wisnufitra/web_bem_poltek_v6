// src/utils/wibTime.js
//
// PERBAIKAN BUG (2026-07-27): validasi jam operasional/jam booking Peminjaman Student Center
// sebelumnya mencampur dua basis timezone yang berbeda dalam satu perbandingan -- misalnya
// `new Date().toISOString().split('T')[0]` (SELALU UTC) dibandingkan dengan
// `new Date().getHours()` (SELALU timezone lokal perangkat yang menjalankan kode, browser
// pengguna). Ini membuat perbandingan "hari ini"/"jam sekarang" salah, terutama pada rentang
// 00:00-06:59 WIB (saat itu tanggal UTC masih "kemarin"), dan juga rapuh terhadap perangkat
// yang timezone-nya bukan WIB. Kampus ini selalu beroperasi dengan jam WIB (UTC+7), jadi semua
// validasi jam booking/absensi HARUS memakai WIB secara eksplisit, tidak bergantung pada
// timezone lokal OS/browser pengguna.
//
// Dipakai oleh: FormPeminjamanSC.js, KelolaPeminjamanSC.js, AbsensiSC.js.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Kembalikan Date "semu" yang field getUTC*()-nya sudah merepresentasikan jam WIB saat ini,
 * apa pun timezone lokal perangkat yang menjalankan kode ini (trik umum: geser epoch +7 jam,
 * lalu selalu baca lewat getUTC*() supaya tidak lagi terpengaruh timezone lokal).
 */
export const getWIBNow = (): Date => new Date(Date.now() + WIB_OFFSET_MS);

/** Format tanggal WIB hari ini sebagai "yyyy-MM-dd". */
export const getWIBDateString = (wibShiftedDate: Date = getWIBNow()): string => {
    const y = wibShiftedDate.getUTCFullYear();
    const m = String(wibShiftedDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(wibShiftedDate.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

/**
 * Format Date "lokal" (mis. hasil new Date("2026-10-20T00:00:00") atau setDate()) sebagai "yyyy-MM-dd" memakai
 * getter LOKAL. JANGAN pakai toISOString().split('T')[0] untuk ini: toISOString() selalu UTC, jadi tengah malam
 * WIB (UTC+7) berubah menjadi tanggal SEBELUMNYA (bug rentang tanggal di ProkerDivisi.jsx, 2026-10-21).
 */
export const toLocalDateString = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

/** Format jam:menit WIB saat ini sebagai "HH:mm". */
export const getWIBTimeString = (wibShiftedDate: Date = getWIBNow()): string => {
    const h = String(wibShiftedDate.getUTCHours()).padStart(2, '0');
    const min = String(wibShiftedDate.getUTCMinutes()).padStart(2, '0');
    return `${h}:${min}`;
};

/**
 * Ubah kombinasi tanggal ("yyyy-MM-dd") + jam ("HH:mm") yang SELALU dimaksudkan sebagai WIB
 * (jam operasional kampus) menjadi instant Date yang benar, apa pun timezone lokal perangkat
 * yang menjalankan kode ini (memakai offset +07:00 eksplisit, bukan mengandalkan interpretasi
 * "local time" dari `new Date("yyyy-MM-ddTHH:mm")`).
 */
export const wibDateTimeToInstant = (tanggal: string, waktu: string): Date => new Date(`${tanggal}T${waktu}:00+07:00`);
