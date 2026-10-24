// src/utils/petugasAuth.js
// Akun petugas TPS E-Voting v2 (Tahap 1, 2026-10-17).
//
// SEBELUMNYA: petugas "login" dengan signInAnonymously + hash SHA-256 password yang dicocokkan DI BROWSER
// dari dokumen event (hash terbaca semua pengguna login, tanpa salt, dan disimpan di localStorage); lalu
// browser menulis sendiri users/{uid} {role:'petugas'} -- yang kini memang ditolak firestore.rules.
//
// SEKARANG: tiap petugas adalah akun Firebase Auth email+password SUNGGUHAN (email sintetis
// `<loginId>@petugas.bempolteknuklir.online`; tidak perlu kotak surat nyata). Password diverifikasi oleh
// Firebase Auth (server Google, di-hash/di-salt-kan semestinya) -- tidak ada hash password di Firestore dan
// tidak ada sesi yang disimpan di localStorage. Hak akses petugas = dokumen users/{uid} (role:'petugas',
// eventId, petugasRole) yang HANYA bisa dibuat panitia event itu / Master (lihat firestore.rules).
import { useState, useEffect, useCallback } from 'react';
import { initializeApp, deleteApp } from 'firebase/app';
import {
    getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
    signOut, onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp } from 'firebase/firestore';
import { auth, db, firebaseConfig, maybeConnectAuthEmulator } from '../firebase/firebaseConfig';

export const PETUGAS_EMAIL_DOMAIN = 'petugas.bempolteknuklir.online';
export const petugasEmail = (loginId) => `${String(loginId).trim().toLowerCase()}@${PETUGAS_EMAIL_DOMAIN}`;

const PW_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; // tanpa 0/O/1/l/I
const ID_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

const randomChars = (alphabet, length) => {
    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
};

// Password acak 10 karakter (kriptografis) -- dibuat sistem, ditampilkan sekali ke panitia.
export const generatePetugasPassword = () => randomChars(PW_CHARS, 10);

// loginId = nama pilihan panitia (dibersihkan) + akhiran acak, supaya unik secara global di Firebase Auth
// dan tidak bisa ditebak. Contoh: "meja1" -> "meja1-k3x9".
export const generateLoginId = (baseName) => {
    const clean = String(baseName || 'petugas').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'petugas';
    return `${clean}-${randomChars(ID_CHARS, 4)}`;
};

/**
 * Dipanggil PANITIA/MASTER (sudah login). Membuat akun Auth lewat instance Firebase sekunder supaya sesi
 * panitia sendiri tidak ikut berganti, lalu menulis users/{uid} dan mendaftarkan petugas di event.
 * Mengembalikan { loginId, password, entry } -- password hanya ada di sini; tampilkan sekali ke panitia.
 */
export const createPetugasAccount = async ({ eventId, baseName, petugasRole, nama, penanggungJawab }) => {
    const me = auth.currentUser;
    if (!me) throw new Error('Sesi panitia tidak ditemukan. Silakan login ulang.');

    const loginId = generateLoginId(baseName);
    const password = generatePetugasPassword();

    const secondary = initializeApp(firebaseConfig, `petugas-create-${Date.now()}`);
    let uid;
    try {
        const secAuth = getAuth(secondary);
        maybeConnectAuthEmulator(secAuth); // no-op di produksi; dipakai uji end-to-end dengan emulator
        const cred = await createUserWithEmailAndPassword(secAuth, petugasEmail(loginId), password);
        uid = cred.user.uid;
        await signOut(secAuth);
    } finally {
        await deleteApp(secondary).catch(() => {});
    }

    // Ditulis dengan akun PANITIA (bukan akun petugas) -- itulah yang diizinkan firestore.rules.
    await setDoc(doc(db, 'users', uid), {
        role: 'petugas',
        petugasRole,
        eventId,
        username: loginId,
        nama: nama || loginId,
        createdBy: me.uid,
        createdAt: serverTimestamp(),
    });

    const entry = { id: uid, uid, username: loginId, role: petugasRole, nama: nama || loginId, penanggungJawab: penanggungJawab || '-' };
    await updateDoc(doc(db, 'pemilihan_events', eventId), { petugas: arrayUnion(entry) });
    return { loginId, password, entry };
};

/**
 * Cabut akses petugas: hapus dokumen users/{uid} (akun Auth tanpa dokumen ini tidak punya hak apa pun) dan
 * buang dari daftar petugas event. Tidak bisa "reset password" akun yang sama dari browser, jadi RESET =
 * cabut akun lama + buat akun baru (loginId & password baru).
 */
export const revokePetugasAccount = async (eventId, entry) => {
    if (entry.uid) await deleteDoc(doc(db, 'users', entry.uid));
    await updateDoc(doc(db, 'pemilihan_events', eventId), { petugas: arrayRemove(entry) });
};

const loginErrorMessage = (code) => {
    if (code === 'auth/too-many-requests') return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    if (code === 'auth/network-request-failed') return 'Koneksi bermasalah. Periksa jaringan.';
    return 'Username atau password salah.';
};

/**
 * Hook sesi petugas untuk halaman kiosk. petugasRole: 'registrasi' | 'bilik'.
 * Sesi dipulihkan dari sesi Firebase Auth (bukan localStorage). Akun yang login tapi BUKAN petugas event/peran
 * ini (mis. panitia yang menguji di browser yang sama) tidak dianggap petugas dan TIDAK di-logout.
 */
export const usePetugasSession = (eventId, petugasRole) => {
    const [petugas, setPetugas] = useState(null);
    const [loading, setLoading] = useState(true);

    const readProfile = useCallback(async (user) => {
        const snap = await getDoc(doc(db, 'users', user.uid));
        const d = snap.exists() ? snap.data() : null;
        if (d && d.role === 'petugas' && d.eventId === eventId && d.petugasRole === petugasRole) {
            return { uid: user.uid, username: d.username, nama: d.nama, role: petugasRole };
        }
        return null;
    }, [eventId, petugasRole]);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (user) => {
            if (!user) { setPetugas(null); setLoading(false); return; }
            try { setPetugas(await readProfile(user)); }
            catch (e) { console.error('Gagal membaca profil petugas:', e); setPetugas(null); }
            finally { setLoading(false); }
        });
        return () => unsub();
    }, [readProfile]);

    const login = async (username, password) => {
        try {
            const cred = await signInWithEmailAndPassword(auth, petugasEmail(username), password);
            const profile = await readProfile(cred.user);
            if (!profile) {
                await signOut(auth);
                return { success: false, message: 'Akun ini tidak terdaftar sebagai petugas untuk event/peran ini.' };
            }
            setPetugas(profile);
            return { success: true };
        } catch (error) {
            return { success: false, message: loginErrorMessage(error?.code) };
        }
    };

    const logout = async () => {
        setPetugas(null);
        await signOut(auth);
    };

    return { petugas, loading, login, logout };
};
