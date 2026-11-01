// Alat murni (tanpa Firebase/React) untuk halaman Manajemen DPT panitia: pencarian, deteksi data bermasalah, ringkasan,
// ekspor CSV yang aman, perkiraan ukuran dokumen Firestore, dan pemeriksaan sinkronisasi pemilih / pemilihUids.

export interface VoterRecord { uid: string; nama?: string; email?: string; nim?: string; prodi?: string }
export type PemilihInfoMap = Record<string, { telahMemilih?: boolean; via?: string } | undefined>;

// ---------- Teks & pencarian ----------

/** Huruf kecil, tanpa aksen, spasi ganda dirapatkan, tepi dipangkas. */
export const normalizeText = (v: unknown): string =>
  String(v == null ? '' : v).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** NIM dibandingkan tanpa spasi/tanda baca dan tanpa beda huruf besar-kecil ("22.0001" sama dengan "220001"). */
export const normalizeNim = (v: unknown): string =>
  String(v == null ? '' : v).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, '');

/** Pencarian: setiap kata kunci (dipisah spasi) harus ada di nama, NIM, email, atau prodi. Kata kunci kosong = cocok semua. */
export const matchesQuery = (rec: Partial<VoterRecord> | null | undefined, query: unknown): boolean => {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;
  if (!rec) return false;
  const nimNorm = normalizeNim(rec.nim).toLowerCase();
  const hay = `${normalizeText(rec.nama)} ${normalizeText(rec.nim)} ${nimNorm} ${normalizeText(rec.email)} ${normalizeText(rec.prodi)}`;
  // Kata kunci berpenanda baca ("22.0001") juga dicocokkan ke NIM yang sudah dibersihkan.
  return tokens.every((t) => hay.includes(t) || (normalizeNim(t).length >= 3 && nimNorm.includes(normalizeNim(t).toLowerCase())));
};

// ---------- Prodi & angkatan ----------

export const KNOWN_PRODI: readonly string[] = ['Teknokimia Nuklir', 'Elektronika Instrumentasi', 'Elektro Mekanika'];

export const isBlankProdi = (p: unknown): boolean => {
  const n = normalizeText(p);
  return n === '' || n === '-';
};

/** Kunci pengelompokan prodi ('' = tanpa prodi). Beda huruf besar/spasi dianggap sama. */
export const prodiKey = (p: unknown): string => (isBlankProdi(p) ? '' : normalizeText(p));

/** Nama prodi yang dirapikan: prodi dikenal memakai ejaan baku, lainnya dipertahankan apa adanya (spasi dirapatkan). */
export const canonicalProdi = (p: unknown, blankLabel = 'Tanpa prodi'): string => {
  if (isBlankProdi(p)) return blankLabel;
  const key = normalizeText(p);
  const known = KNOWN_PRODI.find((k) => normalizeText(k) === key);
  return known || String(p).replace(/\s+/g, ' ').trim();
};

/**
 * Tahun angkatan dari NIM: dua digit pada posisi 2-3 (nim.substring(2, 4)), mis. "2123001" -> "2023". Mengembalikan null untuk NIM yang
 * tidak lazim (bukan 4 angka di awal, terlalu pendek, atau tahun di luar 2000..tahun depan) supaya tidak muncul tahun ngawur.
 */
export const angkatanFromNim = (nim: unknown, now: Date = new Date()): string | null => {
  const n = normalizeNim(nim);
  if (n.length < 5 || !/^\d{4}/.test(n)) return null;
  const year = 2000 + parseInt(n.substring(2, 4), 10);
  if (!(year >= 2000 && year <= now.getFullYear() + 1)) return null;
  return String(year);
};

// ---------- Deteksi data bermasalah ----------

export type IssueCode = 'nim-kosong' | 'nim-ganda' | 'prodi-kosong' | 'email-kosong' | 'nama-kosong' | 'tidak-terverifikasi';

export const ISSUE_LABEL: Record<IssueCode, string> = {
  'nim-kosong': 'Tanpa NIM',
  'nim-ganda': 'NIM ganda',
  'prodi-kosong': 'Tanpa prodi',
  'email-kosong': 'Tanpa email',
  'nama-kosong': 'Tanpa nama',
  'tidak-terverifikasi': 'Akun tak lagi terverifikasi',
};

export interface DuplicateGroup { nim: string; members: VoterRecord[] }
export interface VoterAnalysis {
  /** uid -> daftar masalah (hanya uid yang bermasalah). */
  issues: Record<string, IssueCode[]>;
  /** uid -> akun lain yang NIM-nya sama. */
  duplicateOf: Record<string, VoterRecord[]>;
  duplicateGroups: DuplicateGroup[];
}

/**
 * Periksa sekumpulan akun (kandidat DPT + anggota DPT, satu catatan per uid). `verifiedUids` (opsional) = uid akun yang saat ini
 * isVerifiedStudent; anggota DPT di luar himpunan itu ditandai 'tidak-terverifikasi'. Beri null bila daftar belum/tak bisa dimuat.
 */
export const analyzeVoters = (records: VoterRecord[], verifiedUids: Set<string> | null = null): VoterAnalysis => {
  const byNim = new Map<string, VoterRecord[]>();
  records.forEach((r) => {
    const k = normalizeNim(r.nim);
    if (!k) return;
    const arr = byNim.get(k) || [];
    arr.push(r);
    byNim.set(k, arr);
  });

  const issues: Record<string, IssueCode[]> = {};
  const duplicateOf: Record<string, VoterRecord[]> = {};
  const duplicateGroups: DuplicateGroup[] = [];
  byNim.forEach((members, nim) => {
    if (members.length > 1) {
      duplicateGroups.push({ nim, members });
      members.forEach((m) => { duplicateOf[m.uid] = members.filter((x) => x.uid !== m.uid); });
    }
  });

  records.forEach((r) => {
    const list: IssueCode[] = [];
    const nama = normalizeText(r.nama);
    if (!nama || nama === 'tanpa nama') list.push('nama-kosong');
    if (!normalizeNim(r.nim)) list.push('nim-kosong');
    if (duplicateOf[r.uid]) list.push('nim-ganda');
    if (isBlankProdi(r.prodi)) list.push('prodi-kosong');
    if (!normalizeText(r.email)) list.push('email-kosong');
    if (verifiedUids && !verifiedUids.has(r.uid)) list.push('tidak-terverifikasi');
    if (list.length) issues[r.uid] = list;
  });
  return { issues, duplicateOf, duplicateGroups };
};

/** Ringkas jumlah per jenis masalah dari sekumpulan uid. */
export const countIssues = (uids: string[], issues: Record<string, IssueCode[]>): Partial<Record<IssueCode, number>> => {
  const out: Partial<Record<IssueCode, number>> = {};
  uids.forEach((u) => (issues[u] || []).forEach((c) => { out[c] = (out[c] || 0) + 1; }));
  return out;
};

// ---------- Ringkasan DPT ----------

export interface ProdiSummary { label: string; total: number; sudah: number }
export interface DptSummary { total: number; sudah: number; belum: number; perProdi: ProdiSummary[] }

export const summarizeDpt = (pemilih: VoterRecord[] | null | undefined, pemilihInfo: PemilihInfoMap | null | undefined): DptSummary => {
  const list = Array.isArray(pemilih) ? pemilih : [];
  const info = pemilihInfo || {};
  const groups = new Map<string, ProdiSummary>();
  let sudah = 0;
  list.forEach((p) => {
    const voted = !!info[p.uid]?.telahMemilih;
    if (voted) sudah += 1;
    const key = prodiKey(p.prodi);
    const g = groups.get(key) || { label: canonicalProdi(p.prodi), total: 0, sudah: 0 };
    g.total += 1;
    if (voted) g.sudah += 1;
    groups.set(key, g);
  });
  const perProdi = Array.from(groups.values()).sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  return { total: list.length, sudah, belum: list.length - sudah, perProdi };
};

// ---------- Sinkronisasi pemilih <-> pemilihUids ----------

export interface SyncReport {
  inSync: boolean;
  onlyInPemilih: string[];   // tampil di DPT tetapi TIDAK punya hak pilih di rules (pemilihUids)
  onlyInUids: string[];      // punya hak pilih di rules tetapi tidak tampil di daftar DPT
  duplicateUids: string[];   // uid yang muncul lebih dari sekali di pemilih
  infoMissing: string[];     // di DPT tetapi belum punya pemilihInfo (tidak fatal)
}

export const checkSync = (event: { pemilih?: VoterRecord[]; pemilihUids?: string[]; pemilihInfo?: PemilihInfoMap } | null | undefined): SyncReport => {
  const pemilih = Array.isArray(event?.pemilih) ? (event as { pemilih: VoterRecord[] }).pemilih : [];
  const uids = Array.isArray(event?.pemilihUids) ? (event as { pemilihUids: string[] }).pemilihUids : [];
  const uidSet = new Set(uids);
  const seen = new Set<string>();
  const dup = new Set<string>();
  pemilih.forEach((p) => { if (seen.has(p.uid)) dup.add(p.uid); seen.add(p.uid); });
  const onlyInPemilih = Array.from(seen).filter((u) => !uidSet.has(u));
  const onlyInUids = Array.from(uidSet).filter((u) => !seen.has(u));
  const info = event?.pemilihInfo || {};
  const infoMissing = Array.from(seen).filter((u) => !info[u]);
  return {
    inSync: onlyInPemilih.length === 0 && onlyInUids.length === 0 && dup.size === 0,
    onlyInPemilih, onlyInUids, duplicateUids: Array.from(dup), infoMissing,
  };
};

export interface RepairPlan {
  pemilih: VoterRecord[];     // daftar pemilih baru (duplikat dibuang, yang hanya ada di pemilihUids dipulihkan bila datanya diketahui)
  addUids: string[];          // uid yang ditambahkan ke pemilihUids
  restored: VoterRecord[];    // anggota yang dipulihkan ke daftar pemilih
  unresolved: string[];       // uid di pemilihUids yang datanya tidak diketahui (dibiarkan, hak pilih tidak dicabut)
}

/**
 * Rencana perbaikan yang KONSERVATIF: tidak pernah mencabut hak pilih. Hak pilih (pemilihUids) hanya ditambah; anggota yang punya hak
 * tetapi tak tampil di daftar dipulihkan ke daftar bila datanya ada di `known`; duplikat uid di daftar dibuang.
 */
export const planSyncRepair = (
  event: { pemilih?: VoterRecord[]; pemilihUids?: string[] },
  known: Map<string, VoterRecord>,
): RepairPlan => {
  const seen = new Set<string>();
  const pemilih: VoterRecord[] = [];
  (event.pemilih || []).forEach((p) => { if (!seen.has(p.uid)) { seen.add(p.uid); pemilih.push(p); } });
  const uidSet = new Set(event.pemilihUids || []);
  const addUids = pemilih.filter((p) => !uidSet.has(p.uid)).map((p) => p.uid);
  const restored: VoterRecord[] = [];
  const unresolved: string[] = [];
  uidSet.forEach((u) => {
    if (seen.has(u)) return;
    const rec = known.get(u);
    if (rec) { restored.push(rec); pemilih.push(rec); seen.add(u); } else unresolved.push(u);
  });
  return { pemilih, addUids, restored, unresolved };
};

// ---------- Ukuran dokumen Firestore (batas 1 MiB) ----------

export const DOC_LIMIT_BYTES = 1048576;
export const WARN_RATIO = 0.7;
export const DANGER_RATIO = 0.9;
/** Setelah memilih, pemilihInfo[uid] bertambah {via:'online'|'kiosk'} (~12 byte). */
const VOTE_INFO_EXTRA = 12;

const utf8Len = (s: string): number => {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  return n;
};

/** Perkiraan ukuran nilai menurut aturan penghitungan Firestore (string = byte UTF-8 + 1, angka 8, bool 1, nama field = byte + 1). */
export const estimateValueBytes = (v: unknown): number => {
  if (v == null) return 1;
  switch (typeof v) {
    case 'string': return utf8Len(v) + 1;
    case 'number': return 8;
    case 'boolean': return 1;
    default: break;
  }
  if (Array.isArray(v)) return v.reduce((a: number, x) => a + estimateValueBytes(x), 0);
  const o = v as Record<string, unknown>;
  if (typeof o.toDate === 'function' || ('seconds' in o && 'nanoseconds' in o)) return 16;
  return Object.keys(o).reduce((a, k) => a + utf8Len(k) + 1 + estimateValueBytes(o[k]), 0);
};

export const estimateDocBytes = (event: Record<string, unknown> | null | undefined): number => {
  if (!event) return 0;
  let total = 32 + 70; // overhead dokumen + perkiraan nama dokumen
  Object.keys(event).forEach((k) => { if (k !== 'id') total += utf8Len(k) + 1 + estimateValueBytes(event[k]); });
  return total;
};

/** Tambahan ukuran dokumen bila seorang pemilih masuk DPT (elemen pemilih + pemilihUids + pemilihInfo) dan kelak memilih. */
export const estimateVoterBytes = (v: VoterRecord): number => {
  const el = estimateValueBytes({ uid: v.uid, nama: v.nama || '', email: v.email || '', prodi: v.prodi || '', nim: v.nim || '' });
  const uidEntry = utf8Len(v.uid || '') + 1;
  const infoEntry = utf8Len(v.uid || '') + 1 + estimateValueBytes({ telahMemilih: false });
  return el + uidEntry + infoEntry + VOTE_INFO_EXTRA;
};

export type SizeLevel = 'ok' | 'warn' | 'danger' | 'over';
export interface SizeProjection {
  currentBytes: number; projectedBytes: number; limit: number; ratio: number; level: SizeLevel;
  avgVoterBytes: number; /** perkiraan sisa pemilih yang masih muat (sampai 95% batas) */ roomForMore: number;
}

export const projectDocSize = (event: Record<string, unknown> | null | undefined, extra: VoterRecord[] = []): SizeProjection => {
  const currentBytes = estimateDocBytes(event);
  const projectedBytes = currentBytes + extra.reduce((a, v) => a + estimateVoterBytes(v), 0);
  const ratio = projectedBytes / DOC_LIMIT_BYTES;
  const level: SizeLevel = ratio >= 1 ? 'over' : ratio >= DANGER_RATIO ? 'danger' : ratio >= WARN_RATIO ? 'warn' : 'ok';
  const pemilih = Array.isArray(event?.pemilih) ? (event as { pemilih: VoterRecord[] }).pemilih : [];
  const avgVoterBytes = pemilih.length
    ? Math.round(pemilih.reduce((a, v) => a + estimateVoterBytes(v), 0) / pemilih.length)
    : estimateVoterBytes({ uid: 'x'.repeat(28), nama: 'x'.repeat(24), email: 'x'.repeat(26), prodi: 'Elektronika Instrumentasi', nim: '0000000000' });
  const roomForMore = Math.max(0, Math.floor((DOC_LIMIT_BYTES * 0.95 - projectedBytes) / avgVoterBytes));
  return { currentBytes, projectedBytes, limit: DOC_LIMIT_BYTES, ratio, level, avgVoterBytes, roomForMore };
};

export const formatBytes = (n: number): string => (n >= 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.round(n / 1024)} KB`);

// ---------- Ekspor CSV ----------

/**
 * Sel CSV yang aman: selalu diberi tanda kutip, dan nilai yang diawali = + - @ (atau tab/CR) diberi awalan apostrof supaya
 * Excel/Sheets tidak menjalankannya sebagai rumus (CSV/formula injection).
 */
export const csvCell = (v: unknown): string => {
  let s = String(v == null ? '' : v).replace(/\r\n|\r|\n/g, ' ');
  if (/^[\s]*[=+\-@\t\r ＝＋－＠]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const buildDptCsv = (pemilih: VoterRecord[] | null | undefined, pemilihInfo: PemilihInfoMap | null | undefined): string => {
  const info = pemilihInfo || {};
  const rows = [...(pemilih || [])].sort((a, b) => normalizeText(a.nama).localeCompare(normalizeText(b.nama)));
  const lines = [['Nama', 'NIM', 'Program Studi', 'Email', 'Status'].map(csvCell).join(',')];
  rows.forEach((p) => {
    lines.push([p.nama, p.nim, isBlankProdi(p.prodi) ? '' : p.prodi, p.email, info[p.uid]?.telahMemilih ? 'Sudah memilih' : 'Belum memilih'].map(csvCell).join(','));
  });
  return lines.join('\r\n');
};

/** Nama berkas aman dari nama event, mis. "Pemira HIMA 2026" -> "DPT_Pemira_HIMA_2026_2026-11-01.csv". */
export const dptFileName = (namaEvent: unknown, now: Date = new Date()): string => {
  const slug = String(namaEvent || 'event').normalize('NFKD').replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'event';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `DPT_${slug}_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
};
