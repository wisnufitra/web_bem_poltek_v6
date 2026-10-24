import { db, auth } from '../firebase/firebaseConfig';
import { collection, addDoc, serverTimestamp, getDoc, doc } from 'firebase/firestore';

export const logActivity = async (action) => {
  const user = auth.currentUser;
  if (!user) return;

  let adminName = user.email;
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      adminName = userDocSnap.data().kementerian || userDocSnap.data().namaTampilan || user.email;
    }
  } catch (error) {
    console.error("Gagal mengambil profil admin untuk log:", error);
  }

  try {
    const historiCollectionRef = collection(db, 'histori');
    await addDoc(historiCollectionRef, {
      action: action,
      oleh: adminName,
      // PERBAIKAN (audit menyeluruh 2026-07-30, temuan Sedang): sebelumnya dokumen histori
      // TIDAK PERNAH punya field `email`/`uid` sama sekali -- panel "Riwayat Aktivitas" per-user
      // di UserManagement.jsx query where('email','==',...) selalu kosong karena field yang
      // dicari memang tidak pernah ditulis di sini. `email` ditambahkan supaya query itu
      // benar-benar cocok; `uid` ditambahkan sekalian sebagai identitas yang lebih stabil
      // (email user bisa berubah, uid tidak) untuk kebutuhan query serupa di masa depan.
      email: user.email,
      uid: user.uid,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error("Gagal mencatat aktivitas:", error);
  }
};
