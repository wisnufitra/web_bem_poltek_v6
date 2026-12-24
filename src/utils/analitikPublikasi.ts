// Agregasi data monitoring repository karya (halaman /admin/analitik-publikasi). Murni (tanpa Firebase) agar bisa diuji.
import { canonicalProdiName } from './prodi';

type Waktu = { toDate?: () => Date; seconds?: number } | Date | string | number | null | undefined;
export interface DokKarya {
  id: string; status?: string; prodi?: string; jenis_karya?: string; bidang?: string; judul?: string;
  visibilitas?: string; views?: number; downloads?: number; penulis?: { nama?: string; nim?: string }[];
  created_at?: Waktu; updated_at?: Waktu; approved_at?: Waktu; submission_id?: string;
}
export interface Penghitung { id: string; views?: number; downloads?: number }

export const keTanggal = (v: Waktu): Date | null => {
  if (!v) return null;
  let d: Date;
  if (typeof v === 'object' && 'toDate' in v && typeof v.toDate === 'function') d = v.toDate();
  else if (typeof v === 'object' && 'seconds' in v && typeof v.seconds === 'number') d = new Date(v.seconds * 1000);
  else d = new Date(v as string | number | Date);
  return isNaN(d.getTime()) ? null : d;
};

export const kunciBulan = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const labelBulan = (k: string): string => { const [y, m] = k.split('-'); return `${NAMA_BULAN[Number(m) - 1]} ${y.slice(2)}`; };
export const tanggalPengesahan = (d: DokKarya): Date | null => keTanggal(d.approved_at) || keTanggal(d.updated_at);

export interface Filter { prodi?: string; bulanTerakhir?: number | null; sekarang?: Date }

const hitungKelompok = (docs: DokKarya[], ambil: (d: DokKarya) => string, tampil: (d: DokKarya) => { v: number; u: number }) => {
  const peta = new Map<string, { nama: string; total: number; disetujui: number; dibaca: number; diunduh: number }>();
  for (const d of docs) {
    const nama = ambil(d) || 'Tidak diisi';
    const r = peta.get(nama) || { nama, total: 0, disetujui: 0, dibaca: 0, diunduh: 0 };
    r.total += 1;
    if (d.status === 'approved') { r.disetujui += 1; const t = tampil(d); r.dibaca += t.v; r.diunduh += t.u; }
    peta.set(nama, r);
  }
  return [...peta.values()].sort((a, b) => b.total - a.total || b.dibaca - a.dibaca);
};

export function hitungAnalitik(docsMentah: DokKarya[], publik: Penghitung[], filter: Filter = {}) {
  const sekarang = filter.sekarang || new Date();
  const hit = new Map(publik.map((p) => [p.id, p]));
  const angka = (d: DokKarya) => {
    const p = hit.get(d.id);
    return { v: Math.max(Number(p?.views) || 0, Number(d.views) || 0), u: Math.max(Number(p?.downloads) || 0, Number(d.downloads) || 0) };
  };
  const batas = filter.bulanTerakhir ? new Date(sekarang.getFullYear(), sekarang.getMonth() - filter.bulanTerakhir + 1, 1) : null;
  const docs = docsMentah.filter((d) => {
    if (d.status === 'draft') return false;
    if (filter.prodi && canonicalProdiName(d.prodi) !== filter.prodi) return false;
    if (batas) { const t = keTanggal(d.created_at); if (!t || t < batas) return false; }
    return true;
  });
  const disetujui = docs.filter((d) => d.status === 'approved');
  const menunggu = docs.filter((d) => d.status === 'pending');
  const ditolak = docs.filter((d) => d.status === 'rejected');

  let dibaca = 0, diunduh = 0;
  for (const d of disetujui) { const a = angka(d); dibaca += a.v; diunduh += a.u; }

  const hari: number[] = [];
  for (const d of disetujui) {
    const a = keTanggal(d.created_at), b = keTanggal(d.approved_at); // hanya yang punya tanggal pengesahan asli
    if (a && b && b >= a) hari.push((b.getTime() - a.getTime()) / 864e5);
  }
  hari.sort((x, y) => x - y);
  const median = hari.length ? (hari.length % 2 ? hari[(hari.length - 1) / 2] : (hari[hari.length / 2 - 1] + hari[hari.length / 2]) / 2) : null;

  const nim = new Set<string>();
  let penulisTotal = 0;
  for (const d of disetujui) for (const p of d.penulis || []) { penulisTotal += 1; if (p?.nim) nim.add(String(p.nim)); }

  // Deret waktu bulanan (diajukan vs disetujui) tanpa bulan bolong.
  const diajukan = new Map<string, number>(), sah = new Map<string, number>();
  const semuaBulan: string[] = [];
  for (const d of docs) {
    const t = keTanggal(d.created_at); if (t) { const k = kunciBulan(t); diajukan.set(k, (diajukan.get(k) || 0) + 1); semuaBulan.push(k); }
    if (d.status === 'approved') { const t2 = tanggalPengesahan(d); if (t2) { const k = kunciBulan(t2); sah.set(k, (sah.get(k) || 0) + 1); semuaBulan.push(k); } }
  }
  const bulan: { key: string; label: string; diajukan: number; disetujui: number; kumulatif: number }[] = [];
  if (semuaBulan.length) {
    semuaBulan.sort();
    const [y0, m0] = semuaBulan[0].split('-').map(Number);
    const akhir = kunciBulan(sekarang) > semuaBulan[semuaBulan.length - 1] ? kunciBulan(sekarang) : semuaBulan[semuaBulan.length - 1];
    let y = y0, m = m0, kum = 0;
    for (let i = 0; i < 600; i++) {
      const k = `${y}-${String(m).padStart(2, '0')}`;
      kum += sah.get(k) || 0;
      bulan.push({ key: k, label: labelBulan(k), diajukan: diajukan.get(k) || 0, disetujui: sah.get(k) || 0, kumulatif: kum });
      if (k >= akhir) break;
      m += 1; if (m > 12) { m = 1; y += 1; }
    }
  }

  const urut = (arr: DokKarya[], f: 'v' | 'u') => [...arr].map((d) => ({ d, ...angka(d) })).filter((x) => x[f] > 0).sort((a, b) => b[f] - a[f]).slice(0, 10)
    .map((x) => ({ id: x.d.id, judul: x.d.judul || '-', prodi: canonicalProdiName(x.d.prodi), dibaca: x.v, diunduh: x.u, slug: x.d.submission_id || x.d.id }));

  return {
    total: docs.length, disetujui: disetujui.length, menunggu: menunggu.length, ditolak: ditolak.length,
    dibaca, diunduh,
    rasioUnduh: dibaca ? diunduh / dibaca : 0,
    rataBaca: disetujui.length ? dibaca / disetujui.length : 0,
    tingkatPersetujuan: disetujui.length + ditolak.length ? disetujui.length / (disetujui.length + ditolak.length) : null,
    medianHariProses: median, jumlahDataProses: hari.length,
    antreanLama: menunggu.filter((d) => { const t = keTanggal(d.created_at); return !!t && (sekarang.getTime() - t.getTime()) / 864e5 > 7; }).length,
    openAccess: disetujui.filter((d) => !d.visibilitas || /open/i.test(d.visibilitas)).length,
    terbatas: disetujui.filter((d) => d.visibilitas && !/open/i.test(d.visibilitas)).length,
    penulisTotal, penulisUnik: nim.size,
    bulan,
    perProdi: hitungKelompok(docs, (d) => canonicalProdiName(d.prodi), angka),
    perJenis: hitungKelompok(docs, (d) => String(d.jenis_karya || '').trim(), angka),
    perBidang: hitungKelompok(docs, (d) => String(d.bidang || '').trim(), angka).slice(0, 8),
    terbanyakDibaca: urut(disetujui, 'v'),
    terbanyakDiunduh: urut(disetujui, 'u'),
  };
}
