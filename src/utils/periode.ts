// Periode akademik/kepengurusan berformat "2026/2027" (tahun kedua = tahun pertama + 1).
// Sumber kebenaran tetap `master_metadata/system_config.activePeriod`; helper ini hanya cadangan saat dokumen itu
// belum terbaca/belum ada, supaya tidak ada tahun yang dikunci mati di kode (dulu "2025/2026" di belasan tempat).

/** Periode berdasarkan tanggal: tahun ajaran baru dihitung mulai Juli (Jan-Jun masih tahun ajaran sebelumnya). */
export function periodeDariTanggal(tanggal: Date = new Date()): string {
  const y = tanggal.getFullYear();
  const awal = tanggal.getMonth() >= 6 ? y : y - 1;
  return `${awal}/${awal + 1}`;
}

/** Periode aktif dari konfigurasi sistem; jatuh ke perkiraan berdasarkan tanggal bila belum ada. */
export function periodeAktifDari(sysConfig?: { activePeriod?: unknown } | null): string {
  const p = typeof sysConfig?.activePeriod === 'string' ? sysConfig.activePeriod.trim() : '';
  return p || periodeDariTanggal();
}

/** Valid bila "YYYY/YYYY" dan tahun kedua = tahun pertama + 1. */
export function periodeValid(p: unknown): boolean {
  const m = /^(\d{4})\/(\d{4})$/.exec(String(p ?? '').trim());
  return !!m && Number(m[2]) === Number(m[1]) + 1;
}

/** Periode sesudahnya: "2026/2027" -> "2027/2028" ('' bila tidak valid). */
export function periodeBerikutnya(p: string): string {
  if (!periodeValid(p)) return '';
  const a = Number(p.trim().slice(0, 4)) + 1;
  return `${a}/${a + 1}`;
}
