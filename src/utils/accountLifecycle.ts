import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import type { Auth, User } from 'firebase/auth';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import { normalizeEmail } from './emailVerification';

// Pembatalan pendaftaran oleh pemiliknya sendiri. Dipakai saat email verifikasi tak kunjung sampai atau alamat salah ketik dan
// pengguna ingin mendaftar ulang dari awal. Yang dihapus: profil (users), entri direktori nama, lalu akun login (Auth), sehingga
// email itu bebas dipakai lagi. Hanya berhasil untuk mahasiswa yang BELUM disetujui admin (aturan Firestore menolak sisanya).

const codeOf = (e: unknown): string => (e as { code?: string } | null)?.code || 'unknown';

export type CancelResult = { ok: true } | { ok: false; code: string };

export const cancelOwnRegistration = async (db: Firestore, user: User): Promise<CancelResult> => {
  try {
    // Profil dulu (butuh sesi), akun login terakhir. Bila langkah profil ditolak (mis. sudah disetujui), akun login TIDAK disentuh.
    const profileRef = doc(db, 'users', user.uid);
    if ((await getDoc(profileRef)).exists()) await deleteDoc(profileRef);
    try { await deleteDoc(doc(db, 'users_directory', user.uid)); } catch (e) { /* direktori bukan jalur kritis */ }
    await user.delete();
    return { ok: true };
  } catch (e) {
    return { ok: false, code: codeOf(e) };
  }
};

export type CancelWithCredentialsResult = CancelResult | { ok: false; code: 'already-verified' };

// Dari halaman Login (belum punya sesi): masuk dengan email+password yang diketik, batalkan HANYA bila email belum terverifikasi.
export const cancelRegistrationWithCredentials = async (auth: Auth, db: Firestore, rawEmail: string, password: string): Promise<CancelWithCredentialsResult> => {
  let cred;
  try { cred = await signInWithEmailAndPassword(auth, normalizeEmail(rawEmail), password); } catch (e) { return { ok: false, code: codeOf(e) }; }
  if (cred.user.emailVerified) {
    try { await signOut(auth); } catch (e) { /* abaikan */ }
    return { ok: false, code: 'already-verified' };
  }
  const res = await cancelOwnRegistration(db, cred.user);
  if (!res.ok) { try { await signOut(auth); } catch (e) { /* abaikan */ } }
  return res;
};
