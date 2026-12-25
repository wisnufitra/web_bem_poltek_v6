import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth } from '../firebase/firebaseConfig';
import { reportSnapshotError } from './snapshotError';

// Satu langganan Firestore BERSAMA untuk daftar pengumuman terbit (maks. 30), dipakai semua lonceng notifikasi.
// Dulu setiap <NotificationBell> membuka langganannya sendiri (3 sekaligus di panel admin: navbar + 2 di layout) dan
// langganan itu dilepas-pasang ulang setiap parent render ulang (prop `profil` selalu objek baru) -> tiap kali membaca
// hingga 30 dokumen. Pada kuota Spark (50.000 baca/hari) itu pemborosan besar, terutama saat banyak pemilih login bersamaan.

export type PengumumanDoc = { id: string } & Record<string, unknown>;
type Listener = (docs: PengumumanDoc[]) => void;

const GRACE_MS = 15000;                 // tahan langganan sebentar setelah pemakai terakhir pergi (pindah halaman = pasang ulang)

const listeners = new Set<Listener>();
let unsubscribe: Unsubscribe | null = null;
let latest: PengumumanDoc[] | null = null;
let closeTimer: ReturnType<typeof setTimeout> | null = null;

let authWatcher: (() => void) | null = null;

const stopNow = (): void => {
  if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  latest = null;
};

// Aturan Firestore mewajibkan login untuk daftar ini: begitu sesi berakhir, langganan harus ditutup SEKETIKA (tanpa masa tenggang),
// kalau tidak, server menolaknya dan muncul galat izin. Bila pengguna login lagi sementara masih ada lonceng terpasang, buka lagi.
const watchAuth = (): void => {
  if (authWatcher) return;
  authWatcher = onAuthStateChanged(auth, (user) => {
    if (!user) { stopNow(); listeners.forEach((fn) => fn([])); }
    else if (listeners.size > 0 && !unsubscribe) start();
  });
};

const start = (): void => {
  if (!auth.currentUser) return;
  const q = query(collection(db, 'pengumuman'), where('isPublished', '==', true), orderBy('createdAt', 'desc'), limit(30));
  unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      latest = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      listeners.forEach((fn) => fn(latest as PengumumanDoc[]));
    },
    (error) => reportSnapshotError(error, 'utils/pengumumanFeed')
  );
};

export const subscribePengumuman = (fn: Listener): (() => void) => {
  if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
  watchAuth();
  listeners.add(fn);
  if (latest) fn(latest);
  if (!unsubscribe) start();
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0 && !closeTimer) {
      closeTimer = setTimeout(() => {
        closeTimer = null;
        if (listeners.size === 0 && unsubscribe) { unsubscribe(); unsubscribe = null; latest = null; }
      }, GRACE_MS);
    }
  };
};

// ---------------------------------------------------------------------------------------------------------------------
// Aturan tampil pengumuman, SATU sumber untuk halaman /pengumuman dan lonceng.
// ---------------------------------------------------------------------------------------------------------------------

const MS_PER_HARI = 86400000;

const akhirHari = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

// Timestamp Firestore / objek {seconds} / Date / string / angka -> milidetik. Tidak terbaca (termasuk serverTimestamp yang
// belum dikonfirmasi server, nilainya null) -> null.
export const pengumumanToMillis = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const seconds = (value as { seconds?: unknown }).seconds;
  if (typeof seconds === 'number') return seconds * 1000;
  const ms = value instanceof Date ? value.getTime() : new Date(value as string | number).getTime();
  return Number.isNaN(ms) ? null : ms;
};

// Selisih HARI KALENDER (waktu setempat), bukan kelipatan 24 jam: terbit kemarin pukul 23.00 tetap "kemarin" pagi ini.
export const hariKalenderSejak = (value: unknown, now: number = Date.now()): number | null => {
  const ms = pengumumanToMillis(value);
  if (ms === null) return null;
  const awalHari = (t: number): number => new Date(t).setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((awalHari(now) - awalHari(ms)) / MS_PER_HARI));
};

export const formatTanggalPengumuman = (value: unknown, fallback = 'Tanggal tidak tersedia'): string => {
  const ms = pengumumanToMillis(value);
  if (ms === null) return fallback;
  return new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Nilai <input type="date"> ("yyyy-mm-dd") -> AKHIR hari itu di zona waktu lokal. `new Date('yyyy-mm-dd')` dibaca sebagai
// tengah malam UTC (07.00 WIB), sehingga pengumuman dulu hilang pagi hari pada tanggal kedaluwarsanya.
export const tanggalKeAkhirHari = (tanggal: unknown): Date | null => {
  const m = typeof tanggal === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal) : null;
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Batas berlaku efektif. Dokumen lama tersimpan tepat pada tengah malam UTC (lihat di atas), nilai yang tidak mungkin dihasilkan
// tanggalKeAkhirHari (selalu berdetik :59), jadi aman dikenali dan tetap berlaku sampai akhir tanggal yang dimaksud pembuatnya.
export const pengumumanExpiresMs = (expiresAt: unknown): number | null => {
  const ms = pengumumanToMillis(expiresAt);
  if (ms === null) return null;
  return ms % MS_PER_HARI === 0 ? akhirHari(new Date(ms)) : ms;
};

export const isPengumumanKedaluwarsa = (item: Record<string, unknown>, now: number = Date.now()): boolean => {
  const ms = pengumumanExpiresMs(item.expiresAt);
  return ms !== null && ms < now;
};

export type PembacaPengumuman = {
  uid?: unknown;
  role?: unknown;
  role_global?: unknown;
  assignments?: unknown;
};

// Siapa melihat apa (null = tamu):
//   umum                 semua orang, termasuk tamu
//   mahasiswa / semua    semua akun login ('semua' = alias lama 'mahasiswa', dokumen lama tetap berlaku)
//   pengurus             role admin, panitia, master
//   organisasi           pemegang jabatan di organisasi tujuan
// Master dan pembuat dokumen selalu melihat miliknya / semuanya, kecuali yang sudah kedaluwarsa.
// PERHATIAN: ini penyaringan TAMPILAN. Kueri login membaca semua dokumen terbit, jadi firestore.rules tidak dapat menegakkan
// pembatasan 'pengurus'/'organisasi' antar-akun login. Jangan pakai pengumuman untuk informasi rahasia.
export const isPengumumanTampil = (
  item: PengumumanDoc,
  pembaca: PembacaPengumuman | null | undefined,
  now: number = Date.now()
): boolean => {
  if (isPengumumanKedaluwarsa(item, now)) return false;
  const target = item.targetType;
  if (target === 'umum') return true;
  if (!pembaca) return false;
  if (target === 'mahasiswa' || target === 'semua') return true;
  if (target !== 'pengurus' && target !== 'organisasi') return false;   // tipe tidak dikenal: sembunyikan, juga dari Master

  const peran = [pembaca.role, pembaca.role_global];
  if (peran.includes('master') || (!!pembaca.uid && item.pembuatUid === pembaca.uid)) return true;
  if (target === 'pengurus') return peran.includes('admin') || peran.includes('panitia');
  if (target === 'organisasi') {
    const targetIds: unknown[] = Array.isArray(item.targetEntityIds)
      ? item.targetEntityIds
      : (item.targetEntityId ? [item.targetEntityId] : []);
    const assignments: unknown[] = Array.isArray(pembaca.assignments) ? pembaca.assignments : [];
    const milikPembaca = assignments.map((a) => (a as { entity_id?: unknown } | null)?.entity_id).filter(Boolean);
    return targetIds.some((id) => milikPembaca.includes(id));
  }
  return false;
};

// Penanda "sudah dibaca" antar-komponen. Navbar membaca profil sekali saja (getDoc), jadi tanpa ini angka di lonceng tetap
// sama setelah pengumuman dibaca, sampai halaman dimuat ulang.
const EVENT_DIBACA = 'app:pengumuman-dibaca';

export const umumkanPengumumanDibaca = (id: string): void => {
  window.dispatchEvent(new CustomEvent(EVENT_DIBACA, { detail: { id } }));
};

export const subscribePengumumanDibaca = (fn: (id: string) => void): (() => void) => {
  const handler = (e: Event): void => fn((e as CustomEvent<{ id: string }>).detail.id);
  window.addEventListener(EVENT_DIBACA, handler);
  return () => window.removeEventListener(EVENT_DIBACA, handler);
};

// Dipakai tes
export const __resetPengumumanFeedForTests = (): void => {
  stopNow();
  listeners.clear();
  if (authWatcher) { authWatcher(); authWatcher = null; }
};
