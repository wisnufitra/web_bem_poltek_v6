// src/utils/scTicket.js
// Pembuat kode tiket & ID publik untuk Peminjaman Student Center.
//
// Tahap 0 keamanan (2026-10-17): kode tiket lama `SC-XXXX` (4 karakter dari Math.random, ~1,7 juta
// kemungkinan) bisa ditebak lewat brute-force, padahal kode tiket adalah SATU-SATUNYA "kunci"
// untuk membuka dokumen privat `peminjamanSC` (nama PIC, nomor HP). Sekarang:
//   - kode tiket = `SC-` + 8 karakter dari crypto.getRandomValues (32^8 ~ 1,1 triliun kemungkinan),
//     alfabet tanpa karakter membingungkan (0/O, 1/I) supaya tetap mudah diketik ulang;
//   - dokumen publik `peminjamanSC_public` TIDAK LAGI memakai ID = kode tiket, tapi `publicId` acak
//     terpisah yang disimpan di dokumen privat. Karena kalender publik boleh di-list siapa saja,
//     ID publik yang sama dengan kode tiket sama saja membocorkan kunci ke dokumen privat.

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 karakter (256 % 32 === 0 -> tanpa bias)

export const TICKET_PREFIX = 'SC-';
export const TICKET_BODY_LENGTH = 8;
// Panjang minimum kode tiket valid -- harus sama dengan batas `bookingId.size() >= 11` di firestore.rules.
export const MIN_TICKET_LENGTH = TICKET_PREFIX.length + TICKET_BODY_LENGTH;

const randomString = (length: number): string => {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
    return out;
};

export const generateTicketCode = (): string => TICKET_PREFIX + randomString(TICKET_BODY_LENGTH);

// 20 karakter x 5 bit = 100 bit entropi -- tidak bisa ditebak/di-brute-force.
export const generatePublicId = (): string => randomString(20);

// ID dokumen di `peminjamanSC_public` untuk sebuah booking. Booking lama (sebelum Tahap 0) belum
// punya `publicId`, jadi jatuh kembali ke kode tiketnya (skema lama) sampai dijalankan tombol
// "Terbitkan Ulang Kode Tiket" di dasbor admin.
export const publicIdOf = (booking: { publicId?: string; ticketCode?: string; id?: string }): string | undefined => booking.publicId || booking.ticketCode || booking.id;

export const normalizeTicketCode = (value?: string | null): string => (value || '').trim().toUpperCase();
