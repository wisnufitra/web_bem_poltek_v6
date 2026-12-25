// Pencatat anonim harian (koleksi `stat_harian`): satu dokumen per (jenis, item, hari), hanya angka -- tanpa identitas
// pengunjung, tanpa cookie. Dipakai grafik tren di /admin/monitoring. Gagal diam-diam (tidak boleh mengganggu halaman).
import { doc, setDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

export type JenisHit = 'berita' | 'dokumen' | 'karya' | 'halaman' | 'sesi' | 'wilayah' | 'perangkat' | 'peramban' | 'sumber' | 'bahasa' | 'lokasi';

/** Tanggal dalam zona WIB sebagai yyyymmdd. */
export const tanggalWib = (d: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).replace(/-/g, '');

/** ID item aman untuk ID dokumen (tanpa '/'), maksimal 80 karakter. */
export const idItemAman = (v: string): string => String(v || '').replace(/[^A-Za-z0-9_.-]/g, '~').slice(0, 80) || 'x';

/** Bagian situs (segmen pertama URL, lihat rute di App.jsx) yang tidak dihitung: admin, akun, dan pemungutan suara. */
export const HALAMAN_TANPA_PELACAKAN = ['admin', 'login', 'register', 'forgot-password', 'auth', 'panitia', 'voting', 'evoting'];

const sudah = new Set<string>();
/** Pengunjung meminta tidak dilacak (DNT / Global Privacy Control): tidak ada hitungan yang dikirim. */
export const dntAktif = (): boolean => typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true);

/** Catat satu hit. `sekaliPerSesi` mencegah hitungan ganda saat halaman dibuka ulang di tab/sesi yang sama. */
export function catatHit(kind: JenisHit, itemId: string, field: 'views' | 'downloads' = 'views', sekaliPerSesi = true): void {
  try {
    if (dntAktif()) return;
    const id = idItemAman(itemId);
    const tanggal = tanggalWib();
    const kunci = `${kind}_${id}_${tanggal}_${field}`;
    if (sekaliPerSesi) {
      if (sudah.has(kunci)) return;
      sudah.add(kunci);
      try { // bertahan selama tab/sesi yang sama walau halaman dimuat ulang
        if (sessionStorage.getItem('hit:' + kunci)) return;
        sessionStorage.setItem('hit:' + kunci, '1');
      } catch { /* sessionStorage tidak tersedia */ }
    }
    void setDoc(doc(db, 'stat_harian', `${kind}_${id}_${tanggal}`), { kind, itemId: id, tanggal, [field]: increment(1) }, { merge: true }).catch(() => {});
  } catch { /* abaikan */ }
}
