// Penanganan error listener Firestore (onSnapshot) yang seragam.
// Tanpa handler error, listener yang ditolak (izin/koneksi/kuota) berhenti DIAM-DIAM: halaman macet di spinner
// atau kosong tanpa penjelasan. Setiap listener sekarang memanggil reportSnapshotError(error, label) di callback
// error-nya; DataErrorBanner (di App) menampilkan pesan yang bisa dipahami pengguna.

export const DATA_ERROR_EVENT = 'app:data-error';

export const reportSnapshotError = (error: unknown, label = 'listener'): void => {
  const err = error as { code?: string; message?: string } | null | undefined;
  const code = (err && err.code) || 'unknown';
  console.error(`[Firestore] ${label} gagal (${code}):`, (err && err.message) || error);
  try {
    window.dispatchEvent(new CustomEvent(DATA_ERROR_EVENT, { detail: { code, label } }));
  } catch (e) { /* lingkungan tanpa window/CustomEvent: cukup dicatat di konsol */ }
};

// Pesan untuk pengguna per kode error Firestore; null = tidak perlu ditampilkan.
export const describeDataError = (code?: string): string | null => {
  switch (code) {
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Koneksi ke server data bermasalah, sebagian data mungkin belum termuat. Periksa internet Anda lalu muat ulang.';
    case 'permission-denied':
      return 'Anda tidak memiliki izin untuk melihat sebagian data di halaman ini. Coba login ulang atau hubungi admin.';
    case 'resource-exhausted':
      return 'Kuota harian layanan data sedang habis, sebagian data tidak dapat ditampilkan. Coba lagi besok atau hubungi admin.';
    case 'failed-precondition':
      return 'Sebagian data belum dapat ditampilkan karena konfigurasi basis data belum lengkap. Hubungi admin.';
    case 'unauthenticated':
      return 'Sesi Anda berakhir. Silakan login kembali.';
    default:
      return null;
  }
};
