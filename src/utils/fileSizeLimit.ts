// src/utils/fileSizeLimit.js

// PERBAIKAN (audit menyeluruh 2026-07-30): konstanta batas ukuran file upload diekstrak
// ke sini supaya RktPengajuan.jsx dan ProkerDivisi.jsx tidak masing-masing punya angka
// 10MB sendiri yang bisa drift beda di kemudian hari. Batas ini penting karena
// uploadToGoogleDrive() (src/utils/driveUpload.js) meng-encode seluruh file jadi base64
// di browser lalu POST ke webhook Google Apps Script tanpa chunking -- ada batas nyata
// pada ukuran payload & waktu eksekusi GAS.
export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export const isFileSizeOk = (file?: { size: number } | null): boolean => !!file && file.size <= MAX_UPLOAD_SIZE_BYTES;
