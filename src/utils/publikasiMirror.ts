// Logika murni untuk cermin publik Publikasi (`repository_public`), dipakai AdminPublikasi.jsx.
// Daftar PUBLIC_MIRROR_FIELDS HARUS sama persis dengan `hasOnly([...])` rule create/update repository_public di
// firestore.rules dan dengan scripts/sync-publikasi.js (dijaga oleh scripts/sync-publikasi.test.js).

export const PUBLIC_MIRROR_FIELDS = [
  'judul', 'judul_en', 'abstrak', 'abstrak_en', 'jenis_karya', 'jenis_karya_lainnya',
  'bidang', 'bidang_lainnya', 'bahasa', 'pendanaan', 'doi', 'dataset_link', 'referensi',
  'tanggal_publikasi', 'prodi', 'kata_kunci', 'penulis', 'kontributor',
  'file_url', 'file_view_url', 'file_type', 'file_size', 'cover_url', 'status',
  'created_at', 'updated_at', 'submission_id', 'views', 'downloads',
  'nama_konferensi', 'penerbit', 'visibilitas',
] as const;

// "Internal Campus" artinya hanya mahasiswa Poltek Nuklir yang boleh MENGUNGGAH; karyanya tetap terbuka dibaca siapa pun.
// Satu-satunya karya yang tautan berkasnya disembunyikan dari cermin publik adalah yang berstatus Embargoed (siapa pun
// tanpa login bisa membaca cermin itu).
const OPEN = 'Open Access';
const LOCKED = 'Embargoed';
const FILE_FIELDS = ['file_url', 'file_view_url'] as const;
// Penghitung dinaikkan pembaca di cermin; salinan di `repository` hanya angka awal yang cepat usang.
const COUNTERS = ['views', 'downloads'] as const;

type Dok = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const isLocked = (v: unknown): boolean => v === LOCKED;
/** Nilai visibilitas yang disimpan di cermin: hanya 'Embargoed' atau 'Open Access'. */
export const publicVisibility = (v: unknown): string => (isLocked(v) ? LOCKED : OPEN);

/** Bentuk isi cermin dari dokumen `repository` yang sudah final. `existing` = cermin yang sekarang (bila ada). */
export function buildPublicMirror(merged: Dok, existing: Dok | null | undefined, now: unknown): Dok {
  const out: Dok = {};
  PUBLIC_MIRROR_FIELDS.forEach((k) => { if (merged[k] !== undefined) out[k] = merged[k]; });
  out.visibilitas = publicVisibility(merged.visibilitas);
  if (isLocked(out.visibilitas)) FILE_FIELDS.forEach((k) => { delete out[k]; });
  // Jangan menurunkan hitungan: ambil yang terbesar antara cermin sekarang dan salinan privat.
  COUNTERS.forEach((k) => {
    const a = Number(existing?.[k]);
    const b = Number(merged[k]);
    const best = Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
    if (existing?.[k] !== undefined || merged[k] !== undefined) out[k] = best;
  });
  // Halaman publik mengurutkan dengan orderBy('updated_at'): dokumen tanpa field ini dikecualikan diam-diam.
  if (!out.updated_at) out.updated_at = merged.created_at || now;
  return out;
}

/** Apakah cermin sudah sesuai dengan dokumen privatnya (tidak perlu ditulis ulang)? */
export function mirrorIsCurrent(mirror: Dok | undefined, repo: Dok): boolean {
  if (!mirror || mirror.status !== 'approved' || !mirror.updated_at) return false;
  const locked = isLocked(repo.visibilitas);
  if (publicVisibility(mirror.visibilitas) !== publicVisibility(repo.visibilitas)) return false;
  if (mirror.visibilitas !== publicVisibility(repo.visibilitas)) return false; // nilai lama (mis. 'Internal Campus') dirapikan
  if (locked && FILE_FIELDS.some((k) => mirror[k])) return false; // bocor: harus ditulis ulang tanpa tautan
  return true;
}

export interface MirrorPlan { toWrite: Dok[]; toDelete: string[]; deleteSkipped: boolean }

/**
 * Rencana penyamaan cermin. `repoDocs` HARUS hasil pembacaan penuh yang berhasil (bukan daftar kosong karena galat).
 * Pengaman: bila `repoDocs` kosong sementara cermin berisi, tidak ada yang dihapus (hampir pasti pembacaan bermasalah).
 */
export function planMirrorSync(repoDocs: Dok[], mirrorById: Map<string, Dok>): MirrorPlan {
  const approved = repoDocs.filter((d) => d.status === 'approved');
  const toWrite = approved.filter((d) => !mirrorIsCurrent(mirrorById.get(d.id), d));
  const approvedIds = new Set(approved.map((d) => d.id));
  const stale = Array.from(mirrorById.keys()).filter((id) => !approvedIds.has(id));
  const deleteSkipped = repoDocs.length === 0 && mirrorById.size > 0;
  return { toWrite, toDelete: deleteSkipped ? [] : stale, deleteSkipped };
}
