import { collection, doc, getDoc, getDocs, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

// Direktori NAMA (users_directory/{uid} = { namaTampilan, updatedAt }). Koleksi `users` sudah tidak bisa dibaca mahasiswa biasa
// (berisi NIM, email, HP, role); fitur "pilih nama anggota" memakai direktori ini yang hanya memuat nama.
// Tanpa Cloud Functions (paket Spark), direktori disinkronkan dari klien pada tiga titik: daftar akun, login, ubah nama;
// ditambah rekonsiliasi akun lama oleh admin di halaman Manajemen Pengguna.

const cleanName = (name: unknown): string => String(name == null ? '' : name).trim().slice(0, 120);
const codeOf = (e: unknown): string | undefined => (e as { code?: string } | null)?.code;

// Tulis langsung (dipakai saat daftar & ubah nama). Tidak pernah melempar: direktori bukan jalur kritis.
export const writeDirectoryEntry = async (uid: string | undefined, namaTampilan: unknown): Promise<boolean> => {
  try {
    const nama = cleanName(namaTampilan);
    if (!uid || !nama) return false;
    await setDoc(doc(db, 'users_directory', uid), { namaTampilan: nama, updatedAt: serverTimestamp() });
    return true;
  } catch (e) { console.warn('Direktori nama gagal disinkronkan:', codeOf(e)); return false; }
};

// Dipakai saat login: tulis hanya bila belum ada / namanya berbeda (1 pembacaan, jarang menulis).
export const ensureOwnDirectoryEntry = async (uid: string | undefined, namaTampilan: unknown): Promise<boolean> => {
  try {
    const nama = cleanName(namaTampilan);
    if (!uid || !nama) return false;
    const ref = doc(db, 'users_directory', uid);
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data().namaTampilan === nama) return false;
    await setDoc(ref, { namaTampilan: nama, updatedAt: serverTimestamp() });
    return true;
  } catch (e) { console.warn('Direktori nama gagal disinkronkan:', codeOf(e)); return false; }
};

// Rekonsiliasi oleh admin: samakan direktori dengan daftar akun (docSnaps hasil getDocs(collection(db,'users'))).
export const reconcileUserDirectory = async (userDocSnaps: QueryDocumentSnapshot<DocumentData>[]): Promise<number> => {
  const dirSnap = await getDocs(collection(db, 'users_directory'));
  const dir = new Map<string, unknown>(dirSnap.docs.map((d) => [d.id, d.data().namaTampilan]));
  const todo: Array<[string, string]> = [];
  userDocSnaps.forEach((d) => {
    const nama = cleanName(d.data().namaTampilan);
    if (nama && dir.get(d.id) !== nama) todo.push([d.id, nama]);
  });
  for (let i = 0; i < todo.length; i += 400) {
    const batch = writeBatch(db);
    todo.slice(i, i + 400).forEach(([uid, nama]) => batch.set(doc(db, 'users_directory', uid), { namaTampilan: nama, updatedAt: serverTimestamp() }));
    await batch.commit();
  }
  return todo.length;
};
