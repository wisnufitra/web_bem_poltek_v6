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

// Dipakai tes
export const __resetPengumumanFeedForTests = (): void => {
  stopNow();
  listeners.clear();
  if (authWatcher) { authWatcher(); authWatcher = null; }
};
