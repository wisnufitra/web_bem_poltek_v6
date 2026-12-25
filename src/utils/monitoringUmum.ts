// Agregasi untuk /admin/monitoring (tab Pengguna, Konten, Peminjaman, Log Admin, Tren). Fungsi murni agar bisa diuji.
import { canonicalProdiName } from './prodi';
import { angkatanFromNim } from './dptTools';
import { penugasanAktif } from './jabatan';
import { keTanggal } from './analitikPublikasi';
import { labelProfil } from './profilPengunjung';
import { normalizeEmail, isPlausibleEmail } from './emailVerification';

type Waktu = Parameters<typeof keTanggal>[0];
type Baris = { nama: string; jumlah: number };

const hitung = (daftar: string[], batas?: number): Baris[] => {
  const m = new Map<string, number>();
  for (const n of daftar) m.set(n, (m.get(n) || 0) + 1);
  const r = [...m.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
  return batas ? r.slice(0, batas) : r;
};
const pad = (n: number) => String(n).padStart(2, '0');
export const kunciHari = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const kunciBulan = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const labelBulan = (k: string) => { const [y, m] = k.split('-'); return `${NAMA_BULAN[Number(m) - 1]} ${y.slice(2)}`; };
export const labelHari = (k: string) => { const [, m, d] = k.split('-'); return `${Number(d)} ${NAMA_BULAN[Number(m) - 1]}`; };
const senin = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

/** Deret N periode terakhir (hari/minggu/bulan) berurutan tanpa bolong; nilai default 0. */
function deret<T extends Record<string, number>>(awalKunci: string[], isi: Map<string, T>, kosong: () => T, label: (k: string) => string) {
  return awalKunci.map((k) => ({ key: k, label: label(k), ...(isi.get(k) || kosong()) }));
}

// ------------------------------------------------------------------ PENGGUNA
export interface Pengguna {
  id: string; email?: string; namaTampilan?: string; role_global?: string; prodi?: string; nim?: string; createdAt?: Waktu; isVerifiedStudent?: boolean;
  assignments?: { entity_id?: string; entity_name?: string; period?: string; role?: string }[];
  verifikasiEmail?: { terkirim?: boolean };
}
export function analitikPengguna(users: Pengguna[], periodeAktif: string | null, sekarang = new Date(), minggu = 12) {
  const mahasiswa = users.filter((u) => u.role_global === 'mahasiswa');
  const awal = senin(sekarang);
  const kunciMinggu: string[] = [];
  for (let i = minggu - 1; i >= 0; i--) { const d = new Date(awal); d.setDate(d.getDate() - i * 7); kunciMinggu.push(kunciHari(d)); }
  const isi = new Map<string, { pendaftar: number }>();
  let tanpaTanggal = 0;
  for (const u of users) {
    const t = keTanggal(u.createdAt); if (!t) { tanpaTanggal++; continue; }
    const k = kunciHari(senin(t));
    if (kunciMinggu.includes(k)) isi.set(k, { pendaftar: (isi.get(k)?.pendaftar || 0) + 1 });
  }
  const jabatan = new Map<string, number>();
  for (const u of users) for (const a of u.assignments || []) {
    if (!a || !a.entity_name || !penugasanAktif(a, periodeAktif)) continue;
    jabatan.set(a.entity_name, (jabatan.get(a.entity_name) || 0) + 1);
  }
  const email = { terkirim: 0, gagal: 0, tidakAda: 0 };
  for (const u of users) { if (!u.verifikasiEmail) email.tidakAda++; else if (u.verifikasiEmail.terkirim) email.terkirim++; else email.gagal++; }
  return {
    total: users.length, mahasiswa: mahasiswa.length,
    mahasiswaTerverifikasi: mahasiswa.filter((u) => u.isVerifiedStudent).length,
    mahasiswaMenunggu: mahasiswa.filter((u) => !u.isVerifiedStudent).length,
    tanpaTanggal, email,
    peran: hitung(users.map((u) => u.role_global || 'tidak diisi')),
    perProdi: hitung(mahasiswa.map((u) => canonicalProdiName(u.prodi) || 'Tidak diisi')),
    perAngkatan: hitung(mahasiswa.map((u) => angkatanFromNim(u.nim, sekarang) || 'Tidak diketahui')).sort((a, b) => a.nama.localeCompare(b.nama)),
    pendaftarMingguan: deret(kunciMinggu, isi, () => ({ pendaftar: 0 }), labelHari),
    pendaftar30Hari: users.filter((u) => { const t = keTanggal(u.createdAt); return !!t && sekarang.getTime() - t.getTime() <= 30 * 864e5; }).length,
    jabatanPerOrganisasi: [...jabatan.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah),
    totalPemegangJabatan: users.filter((u) => (u.assignments || []).some((a) => a && a.entity_name && penugasanAktif(a, periodeAktif))).length,
  };
}

// -------------------------------------------------------------------- KONTEN
export interface ItemKonten { id: string; judul?: string; views?: number; kategori?: string; isPublished?: boolean; waktu?: Waktu }
export function analitikKonten(berita: ItemKonten[], dokumen: ItemKonten[], pengumuman: ItemKonten[], sekarang = new Date(), bulanN = 12) {
  const kunci: string[] = [];
  for (let i = bulanN - 1; i >= 0; i--) kunci.push(kunciBulan(new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1)));
  const isi = new Map<string, { berita: number; pengumuman: number }>();
  const tambah = (arr: ItemKonten[], f: 'berita' | 'pengumuman') => {
    for (const x of arr) { const t = keTanggal(x.waktu); if (!t) continue; const k = kunciBulan(t); if (!kunci.includes(k)) continue; const c = isi.get(k) || { berita: 0, pengumuman: 0 }; c[f] += 1; isi.set(k, c); }
  };
  tambah(berita, 'berita'); tambah(pengumuman, 'pengumuman');
  const top = (arr: ItemKonten[]) => [...arr].filter((x) => (x.views || 0) > 0).sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10).map((x) => ({ id: x.id, judul: x.judul || '-', views: x.views || 0, kategori: x.kategori || '' }));
  const jumlahViews = (arr: ItemKonten[]) => arr.reduce((s, x) => s + (x.views || 0), 0);
  return {
    jumlahBerita: berita.length, jumlahDokumen: dokumen.length, jumlahPengumuman: pengumuman.length,
    beritaDraf: berita.filter((b) => b.isPublished === false).length,
    totalViewsBerita: jumlahViews(berita), totalViewsDokumen: jumlahViews(dokumen),
    beritaTeratas: top(berita), dokumenTeratas: top(dokumen),
    perKategoriBerita: hitung(berita.map((b) => b.kategori || 'Umum')),
    perKategoriDokumen: hitung(dokumen.map((d) => d.kategori || 'Tanpa kategori')),
    perBulan: deret(kunci, isi, () => ({ berita: 0, pengumuman: 0 }), labelBulan),
  };
}

// ---------------------------------------------------------------- PEMINJAMAN
export interface Peminjaman { id: string; tanggal?: string; waktuMulai?: string; waktuSelesai?: string; lokasi?: string; organisasi?: string; nama?: string; status?: string }
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const jam = (s?: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };
export function analitikPeminjaman(list: Peminjaman[]) {
  const perHari = HARI.map((nama) => ({ nama, jumlah: 0 }));
  const perJam = Array.from({ length: 24 }, (_, h) => ({ nama: `${pad(h)}.00`, jumlah: 0 }));
  const perBulan = new Map<string, number>();
  for (const b of list) {
    if (b.status === 'dibatalkan') continue; // pola pemakaian hanya dari peminjaman yang jadi dipakai
    const t = /^\d{4}-\d{2}-\d{2}$/.test(String(b.tanggal || '')) ? new Date(`${b.tanggal}T00:00:00`) : null;
    if (t && !isNaN(t.getTime())) { perHari[(t.getDay() + 6) % 7].jumlah += 1; perBulan.set(kunciBulan(t), (perBulan.get(kunciBulan(t)) || 0) + 1); }
    const a = jam(b.waktuMulai), z = jam(b.waktuSelesai);
    if (a != null && z != null && z > a) for (let h = Math.floor(a); h < Math.ceil(z) && h < 24; h++) perJam[h].jumlah += 1;
  }
  const aktif = list.filter((b) => b.status !== 'dibatalkan');
  const dibatalkan = list.length - aktif.length;
  return {
    total: list.length, aktif: aktif.length, dibatalkan,
    persenBatal: list.length ? dibatalkan / list.length : 0,
    perHari, perJam,
    perBulan: [...perBulan.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, jumlah]) => ({ nama: labelBulan(k), jumlah })),
    peminjamTeratas: hitung(aktif.map((b) => String(b.organisasi || '').trim() || 'Tanpa organisasi'), 10),
    perLokasi: hitung(aktif.map((b) => String(b.lokasi || '').trim() || 'Tidak diisi')),
    jamTersibuk: [...perJam].sort((a, b) => b.jumlah - a.jumlah)[0]?.jumlah ? [...perJam].sort((a, b) => b.jumlah - a.jumlah)[0].nama : null,
    hariTersibuk: [...perHari].sort((a, b) => b.jumlah - a.jumlah)[0]?.jumlah ? [...perHari].sort((a, b) => b.jumlah - a.jumlah)[0].nama : null,
  };
}

// ------------------------------------------------------------------ LOG ADMIN
export interface LogAdmin { id: string; action?: string; oleh?: string; timestamp?: Waktu }
export function analitikLog(logs: LogAdmin[], sekarang = new Date(), hariN = 30) {
  const kunci: string[] = [];
  for (let i = hariN - 1; i >= 0; i--) { const d = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() - i); kunci.push(kunciHari(d)); }
  const isi = new Map<string, { tindakan: number }>();
  const dalam: LogAdmin[] = [];
  for (const l of logs) { const t = keTanggal(l.timestamp); if (!t) continue; const k = kunciHari(t); if (!kunci.includes(k)) continue; dalam.push(l); isi.set(k, { tindakan: (isi.get(k)?.tindakan || 0) + 1 }); }
  const jenis = (a?: string) => { const s = String(a || '').toLowerCase(); const k = ['menambah', 'memperbarui', 'mengubah', 'menghapus', 'menyetujui', 'menolak', 'login'].find((w) => s.startsWith(w)); return k ? k[0].toUpperCase() + k.slice(1) : 'Lainnya'; };
  const perJam = Array.from({ length: 24 }, (_, h) => ({ nama: `${pad(h)}.00`, jumlah: 0 }));
  for (const l of dalam) { const t = keTanggal(l.timestamp); if (t) perJam[t.getHours()].jumlah += 1; }
  return {
    totalDalamRentang: dalam.length, hariN,
    perHari: deret(kunci, isi, () => ({ tindakan: 0 }), labelHari),
    perAdmin: hitung(dalam.map((l) => l.oleh || 'Tidak diketahui'), 12),
    perJenis: hitung(dalam.map((l) => jenis(l.action))),
    perJam,
    adminAktif: new Set(dalam.map((l) => l.oleh || '')).size,
  };
}

// ----------------------------------------------------------------- TREN HARIAN
export interface StatHarian { kind: string; itemId: string; tanggal: string; views?: number; downloads?: number }
const dariYmd = (s: string) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
export function analitikTren(stat: StatHarian[], judul: Record<string, string>, sekarang = new Date(), hariN = 30) {
  const kunci: string[] = [];
  for (let i = hariN - 1; i >= 0; i--) { const d = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() - i); kunci.push(kunciHari(d)); }
  const isi = new Map<string, { berita: number; dokumen: number; karya: number; sesi: number; unduhKarya: number }>();
  const item = new Map<string, { kind: string; id: string; views: number; downloads: number }>();
  const halaman = new Map<string, number>();
  const profil: Record<string, Map<string, number>> = { wilayah: new Map(), lokasi: new Map(), perangkat: new Map(), peramban: new Map(), sumber: new Map(), bahasa: new Map() };
  for (const s of stat) {
    const k = dariYmd(s.tanggal); if (!kunci.includes(k)) continue;
    const c = isi.get(k) || { berita: 0, dokumen: 0, karya: 0, sesi: 0, unduhKarya: 0 };
    const v = Number(s.views) || 0, u = Number(s.downloads) || 0;
    if (s.kind === 'berita') c.berita += v; else if (s.kind === 'dokumen') c.dokumen += v; else if (s.kind === 'karya') { c.karya += v; c.unduhKarya += u; } else if (s.kind === 'sesi') c.sesi += v;
    isi.set(k, c);
    if (profil[s.kind]) profil[s.kind].set(s.itemId, (profil[s.kind].get(s.itemId) || 0) + v);
    if (s.kind === 'halaman') halaman.set(s.itemId, (halaman.get(s.itemId) || 0) + v);
    if (['berita', 'dokumen', 'karya'].includes(s.kind)) { const key = `${s.kind}:${s.itemId}`; const x = item.get(key) || { kind: s.kind, id: s.itemId, views: 0, downloads: 0 }; x.views += v; x.downloads += u; item.set(key, x); }
  }
  const seri = deret(kunci, isi, () => ({ berita: 0, dokumen: 0, karya: 0, sesi: 0, unduhKarya: 0 }), labelHari);
  const jumlah = (f: 'berita' | 'dokumen' | 'karya' | 'sesi' | 'unduhKarya') => seri.reduce((s, x) => s + x[f], 0);
  const teratas = (kind: string) => [...item.values()].filter((x) => x.kind === kind).sort((a, b) => b.views - a.views).slice(0, 8).map((x) => ({ ...x, judul: judul[`${kind}:${x.id}`] || x.id }));
  return {
    hariN, seri, adaData: stat.length > 0,
    totalBerita: jumlah('berita'), totalDokumen: jumlah('dokumen'), totalKarya: jumlah('karya'), totalUnduhKarya: jumlah('unduhKarya'), totalSesi: jumlah('sesi'),
    halamanTeratas: [...halaman.entries()].map(([nama, jumlahHit]) => ({ nama, jumlah: jumlahHit })).sort((a, b) => b.jumlah - a.jumlah).slice(0, 10),
    profil: Object.fromEntries(Object.entries(profil).map(([k, m]) => [k, [...m.entries()].map(([id, jumlahHit]) => ({ id, nama: labelProfil(k, id), jumlah: jumlahHit })).sort((a, b) => b.jumlah - a.jumlah)])) as Record<'wilayah' | 'lokasi' | 'perangkat' | 'peramban' | 'sumber' | 'bahasa', { id: string; nama: string; jumlah: number }[]>,
    beritaTeratas: teratas('berita'), dokumenTeratas: teratas('dokumen'), karyaTeratas: teratas('karya'),
  };
}

// ------------------------------------------------------------------ DAFTAR EMAIL (untuk pengumuman resmi, dikirim BCC)
export interface EmailPenerima { email: string; nama: string; peran: string; prodi: string; angkatan: string }
/** Email unik (huruf kecil, bentuk wajar) dari daftar pengguna. `peran` menyaring: 'semua' | 'mahasiswa' | 'pengurus'. */
export function daftarEmailPengguna(users: Pengguna[], peran: 'semua' | 'mahasiswa' | 'pengurus' = 'semua'): { penerima: EmailPenerima[]; tidakValid: number } {
  const lihat = new Set<string>(); const penerima: EmailPenerima[] = []; let tidakValid = 0;
  for (const u of users) {
    const isMhs = u.role_global === 'mahasiswa';
    if (peran === 'mahasiswa' && !isMhs) continue;
    if (peran === 'pengurus' && isMhs) continue;
    const email = normalizeEmail(u.email);
    if (!isPlausibleEmail(email)) { tidakValid++; continue; }
    if (lihat.has(email)) continue;
    lihat.add(email);
    penerima.push({ email, nama: String(u.namaTampilan || '').trim(), peran: u.role_global || '', prodi: canonicalProdiName(u.prodi || '') || String(u.prodi || ''), angkatan: u.nim ? String(angkatanFromNim(u.nim) || '') : '' });
  }
  penerima.sort((a, b) => a.email.localeCompare(b.email));
  return { penerima, tidakValid };
}
/** Isian "maks. per pesan" -> angka 10..500; kosong atau bukan angka = 90. */
export const rapikanUkuran = (teks: string): number => {
  const n = Math.floor(Number(teks));
  return !teks.trim() || !Number.isFinite(n) || n === 0 ? 90 : Math.min(500, Math.max(10, n));
};

/** Bagi daftar menjadi kelompok berukuran `ukuran` (batas penerima per pesan/hari). */
export const bagiKelompok = <T,>(daftar: T[], ukuran: number): T[][] => {
  const n = Math.max(1, Math.floor(ukuran) || 1); const hasil: T[][] = [];
  for (let i = 0; i < daftar.length; i += n) hasil.push(daftar.slice(i, i + n));
  return hasil;
};
