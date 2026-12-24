// Sumber tunggal "jabatan -> peran" untuk Manajemen Kegiatan (menu, verifikasi internal/eksternal, pengajuan).
// Dulu tiap halaman mencocokkan potongan kata sendiri-sendiri (divisi berisi "keuangan" = bendahara, "Ketua Divisi" = Ketua
// organisasi, ...). Di sini aturannya satu dan teruji. Alurnya: posisi menentukan TINGKAT (ketua/wakil/sekretaris/bendahara/
// kepala/anggota); divisi Keuangan dan Sekretariat juga memberi hak slot bendahara/sekretaris kepada seluruh anggotanya, di organisasi mana pun,
// divisinya (Sekretariat/Sekretaris Jendral dan Keuangan).
//
// Ketua dan Wakil (Presiden/Wakil Presiden Mahasiswa, Ketua/Wakil Ketua DPM, dst.) = PIMPINAN: boleh melakukan semua yang
// dilakukan bawahannya (mengajukan, memberi suara verifikasi internal atas nama peran mana pun, mengaudit seluruh divisi).

import { periodeValid } from './periode';

export type TingkatJabatan = 'ketua' | 'wakil' | 'sekretaris' | 'bendahara' | 'kepala' | 'anggota';
export type SlotInternal = 'ketua' | 'sekretaris' | 'bendahara';
export type PeranEksternal = 'bem_dagri' | 'bem_sekjen' | 'bem_keu' | 'dpm_banggar';

export interface Penugasan {
  entity_id?: string;
  entity_name?: string;
  type?: string;
  division?: string;
  position?: string;
  period?: string;
  assignedAt?: string;
  [key: string]: unknown;
}

const norm = (v: unknown): string => String(v ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Penugasan sistem (bukan jabatan kepengurusan per periode): tidak ikut diarsipkan saat ganti periode. */
const ENTITAS_SISTEM = ['master', 'panitia_voting', 'poster_2026'];

export const isEntitasSistem = (a?: Penugasan | null): boolean => !!a && (ENTITAS_SISTEM.includes(String(a.entity_id)) || a.role === 'peserta');

/** Tingkat dari teks posisi. Toleran salah ketik umum ("Bedahara", "Sekretaris Jendral/Jenderal"). */
export function tingkatPosisi(position: unknown): TingkatJabatan {
  const p = norm(position);
  if (!p) return 'anggota';
  if (/\banggota\b/.test(p)) return 'anggota';
  if (/\b(sekretaris|sekjen|sekjend|jendral|jenderal)\b/.test(p)) return 'sekretaris';
  if (/\b(bendahara|bedahara|bendahra|bendara)\b/.test(p)) return 'bendahara';
  if (/\bwakil\b/.test(p)) return /\b(menteri|divisi|kepala)\b/.test(p) ? 'kepala' : 'wakil';
  if (/\b(menteri|kepala|koordinator)\b/.test(p) || /\bketua divisi\b/.test(p)) return 'kepala';
  if (/\b(ketua|presiden)\b/.test(p)) return 'ketua';
  return 'anggota';
}

export const tingkatPenugasan = (a?: Penugasan | null): TingkatJabatan => (a && !isEntitasSistem(a) ? tingkatPosisi(a.position) : 'anggota');

/** Ketua atau Wakil organisasi. */
export const isPimpinan = (a?: Penugasan | null): boolean => {
  const t = tingkatPenugasan(a);
  return t === 'ketua' || t === 'wakil';
};

/** Boleh mengajukan (RKT, program, proposal/LPJ, surat) atas nama organisasi: semua tingkat kecuali anggota biasa. */
export const bolehMengajukan = (a?: Penugasan | null): boolean => !!a && !!a.entity_id && !isEntitasSistem(a) && tingkatPenugasan(a) !== 'anggota';

const divisiMengandung = (a: Penugasan, ...kata: string[]): boolean => { const d = norm(a.division); return kata.some((k) => d.includes(k)); };

/** Slot suara verifikasi internal yang boleh diisi pemegang penugasan ini. Pimpinan: ketiganya. */
export function slotInternal(a?: Penugasan | null): Set<SlotInternal> {
  const out = new Set<SlotInternal>();
  if (!a || !a.entity_id || isEntitasSistem(a)) return out;
  if (isPimpinan(a)) { out.add('ketua'); out.add('sekretaris'); out.add('bendahara'); return out; }
  const t = tingkatPosisi(a.position);
  if (t === 'sekretaris') out.add('sekretaris');
  if (t === 'bendahara') out.add('bendahara');
  // Seluruh anggota divisi Keuangan/Bendahara dan Sekretariat/Sekretaris (posisi apa pun, termasuk anggota) ikut berhak memberi
  // suara untuk slot itu; pekerjaan verifikasinya memang dikerjakan bersama di divisi tersebut.
  if (divisiMengandung(a, 'sekretariat', 'sekretaris', 'jendral', 'jenderal', 'sekjen')) out.add('sekretaris');
  if (divisiMengandung(a, 'keuangan', 'bendahara')) out.add('bendahara');
  return out;
}

/** Peran peninjau eksternal (BEM Pusat / DPM Pusat). Pimpinan mengisi semua tahap di lembaganya. */
export function peranEksternal(a?: Penugasan | null): Set<PeranEksternal> {
  const out = new Set<PeranEksternal>();
  if (!a || isEntitasSistem(a)) return out;
  const eid = String(a.entity_id);
  const t = tingkatPosisi(a.position);
  if (eid === 'bem_pusat') {
    if (isPimpinan(a)) { out.add('bem_dagri'); out.add('bem_sekjen'); out.add('bem_keu'); return out; }
    if (divisiMengandung(a, 'dalam negeri', 'dagri')) out.add('bem_dagri');
    if (divisiMengandung(a, 'sekretariat', 'sekretaris', 'jendral', 'jenderal', 'sekjen') || t === 'sekretaris') out.add('bem_sekjen');
    if (divisiMengandung(a, 'keuangan', 'bendahara') || t === 'bendahara') out.add('bem_keu');
  } else if (eid === 'dpm_pusat') {
    if (isPimpinan(a) || divisiMengandung(a, 'anggaran', 'banggar')) out.add('dpm_banggar');
  }
  return out;
}

/** Peran peninjau gabungan dari semua penugasan aktif (untuk menu/akses). */
export function peranEksternalSemua(list?: Array<Penugasan | null> | null): Set<PeranEksternal> {
  const out = new Set<PeranEksternal>();
  (list || []).forEach((a) => peranEksternal(a).forEach((r) => out.add(r)));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Periode jabatan
// ---------------------------------------------------------------------------------------------------------------------

/** Penugasan aktif pada periode aktif. Tanpa label periode (data lama) dan penugasan sistem dianggap aktif. */
export function penugasanAktif(a: Penugasan | null | undefined, periodeAktif?: string | null): boolean {
  if (!a) return false;
  if (!periodeAktif || isEntitasSistem(a)) return true;
  const p = String(a.period ?? '').trim();
  if (!p) return true;
  return p === String(periodeAktif).trim();
}

export function pisahPenugasan(list: unknown, periodeAktif?: string | null): { aktif: Penugasan[]; arsip: Penugasan[] } {
  const aktif: Penugasan[] = [];
  const arsip: Penugasan[] = [];
  (Array.isArray(list) ? list : []).forEach((a) => {
    if (!a || typeof a !== 'object') return;
    (penugasanAktif(a as Penugasan, periodeAktif) ? aktif : arsip).push(a as Penugasan);
  });
  return { aktif, arsip };
}

export interface RiwayatJabatan extends Penugasan { endedAt: string; endedReason: 'periode_berakhir' | 'dicabut' }

export const keRiwayat = (a: Penugasan, alasan: RiwayatJabatan['endedReason'], waktu: string): RiwayatJabatan => ({
  entity_id: a.entity_id || '', entity_name: a.entity_name || '', division: a.division || '', position: a.position || '',
  period: a.period || '', assignedAt: a.assignedAt || '', endedAt: waktu, endedReason: alasan,
});

interface PenggunaMinimal { id: string; role_global?: string; assignments?: unknown; riwayat_jabatan?: unknown; namaTampilan?: string; email?: string }
export interface PerubahanPeriode { uid: string; nama: string; diarsipkan: number; sisa: number; jadiMahasiswa: boolean; update: Record<string, unknown> }

/**
 * Rencana pergantian periode untuk akun-akun yang punya jabatan: jabatan yang periodenya bukan `periodeBaru` dipindah ke
 * `riwayat_jabatan`, assignedEntityIds dihitung ulang dari yang tersisa, dan akun tanpa jabatan tersisa kembali jadi 'mahasiswa'
 * (kecuali peran sistem). Hanya menghitung; penulisan dilakukan pemanggil.
 */
export function rencanaPergantianPeriode(users: PenggunaMinimal[], periodeBaru: string, waktu: string): PerubahanPeriode[] {
  const out: PerubahanPeriode[] = [];
  if (!periodeValid(periodeBaru)) return out;
  users.forEach((u) => {
    if (!u || u.role_global === 'master' || u.role_global === 'panitia') return;
    const { aktif, arsip } = pisahPenugasan(u.assignments, periodeBaru);
    if (arsip.length === 0) return;
    const sisaJabatan = aktif.filter((a) => !isEntitasSistem(a)).length;
    const roleBaru = sisaJabatan === 0 && !aktif.some((a) => a.entity_id === 'panitia_voting') ? 'mahasiswa' : (u.role_global || 'admin');
    const riwayatLama = Array.isArray(u.riwayat_jabatan) ? u.riwayat_jabatan : [];
    out.push({
      uid: u.id, nama: u.namaTampilan || u.email || u.id, diarsipkan: arsip.length, sisa: sisaJabatan, jadiMahasiswa: roleBaru === 'mahasiswa' && u.role_global !== 'mahasiswa',
      update: {
        assignments: aktif,
        assignedEntityIds: Array.from(new Set(aktif.map((a) => a.entity_id).filter(Boolean))),
        role_global: roleBaru,
        riwayat_jabatan: [...riwayatLama, ...arsip.map((a) => keRiwayat(a, 'periode_berakhir', waktu))],
      },
    });
  });
  return out;
}

/** Semua jabatan seorang pengguna untuk tampilan riwayat, terbaru dulu: aktif, arsip yang belum dipindah, dan riwayat tersimpan. */
export function gabungRiwayat(profil: { assignments?: unknown; assignmentsArsip?: unknown; riwayat_jabatan?: unknown } | null | undefined): Array<Penugasan & { status: 'aktif' | 'berakhir' | 'dicabut'; endedAt?: string }> {
  const out: Array<Penugasan & { status: 'aktif' | 'berakhir' | 'dicabut'; endedAt?: string }> = [];
  const ambil = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Penugasan[] : []);
  ambil(profil?.assignments).filter((a) => !isEntitasSistem(a)).forEach((a) => out.push({ ...a, status: 'aktif' }));
  ambil(profil?.assignmentsArsip).filter((a) => !isEntitasSistem(a)).forEach((a) => out.push({ ...a, status: 'berakhir' }));
  ambil(profil?.riwayat_jabatan).forEach((a) => out.push({ ...a, status: a.endedReason === 'dicabut' ? 'dicabut' : 'berakhir', endedAt: String(a.endedAt || '') }));
  const kunci = (x: Penugasan) => String(x.period || '') + '|' + String(x.assignedAt || '');
  return out.sort((a, b) => kunci(b).localeCompare(kunci(a)));
}
