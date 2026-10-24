// src/utils/evotingV2.js
// Inti E-Voting v2 (Tahap 1, 2026-10-17). Semua penulisan/pembacaan hitungan suara lewat sini supaya
// halaman-halaman tidak menduplikasi aturan yang HARUS selaras dengan firestore.rules.
//
// Model data:
//   pemilihan_events/{id}              -> data event (kandidat[] dengan `slot`, pemilih[], pemilihUids[],
//                                         pemilihInfo{uid:{telahMemilih,via}}, slotAktif[], lastVote, votingModel:'v2')
//   pemilihan_events/{id}/hasil/suara  -> { suara:{k1..k12,abstain}, total, voteTimestamps[] }
//
// Satu suara = satu batch atomik yang divalidasi firestore.rules (isValidVote + isTallyIncrement):
// tepat +1 pada tepat satu slot aktif, pemilih terdaftar di DPT, belum memilih, bilik sedang buka.
import { db } from '../firebase/firebaseConfig';
import {
    doc, getDoc, setDoc, writeBatch, increment, arrayUnion, deleteField
} from 'firebase/firestore';

export const MAX_KANDIDAT = 12;
export const SLOT_KEYS = Array.from({ length: MAX_KANDIDAT }, (_, i) => `k${i + 1}`);
export const ABSTAIN_KEY = 'abstain';

export const emptySuara = () => {
    const s = {};
    SLOT_KEYS.forEach(k => { s[k] = 0; });
    s[ABSTAIN_KEY] = 0;
    return s;
};

export const emptyHasil = () => ({ suara: emptySuara(), total: 0, voteTimestamps: [] });

export const isV2 = (event) => !!event && event.votingModel === 'v2';

export const hasilRef = (eventId) => doc(db, 'pemilihan_events', eventId, 'hasil', 'suara');

// Slot kosong terendah yang belum dipakai kandidat mana pun (null kalau sudah 12 kandidat).
export const nextFreeSlot = (kandidatList) => {
    const used = new Set((kandidatList || []).map(k => k.slot).filter(Boolean));
    return SLOT_KEYS.find(k => !used.has(k)) || null;
};

// Beri `slot` pada kandidat yang belum punya (urut sesuai array) dan buang field `suara` lama yang
// tidak lagi dipakai (hitungan sekarang ada di dokumen hasil/suara, bukan di array kandidat).
export const assignSlots = (kandidatList) => {
    const result = [];
    (kandidatList || []).forEach(k => {
        const { suara, ...rest } = k; // eslint-disable-line no-unused-vars
        result.push({ ...rest, slot: k.slot || nextFreeSlot(result.concat(kandidatList.filter(x => x.slot))) });
    });
    return result;
};

export const slotAktifOf = (kandidatList) => (kandidatList || []).map(k => k.slot).filter(Boolean);

/**
 * Susun hasil siap tampil dari event + dokumen hasil/suara.
 * - Event v2  : angka dari hasilData.suara[slot] (hasilData null = belum bisa dibaca / belum ada).
 * - Event lama: angka dari kandidat[].suara seperti sebelumnya.
 * Mengembalikan { kandidat:[{...k, suara}], abstain, totalSuara, available }.
 */
export const buildTally = (event, hasilData) => {
    const kandidat = Array.isArray(event?.kandidat) ? event.kandidat : [];
    if (!isV2(event)) {
        const totalKandidat = kandidat.reduce((a, k) => a + (k.suara || 0), 0);
        const voted = Object.values(event?.pemilihInfo || {}).filter(p => p.telahMemilih).length;
        const abstain = event?.allowAbstain && voted > totalKandidat ? voted - totalKandidat : 0;
        return { kandidat: kandidat.map(k => ({ ...k, suara: k.suara || 0 })), abstain, totalSuara: voted, available: true };
    }
    if (!hasilData) {
        return { kandidat: kandidat.map(k => ({ ...k, suara: 0 })), abstain: 0, totalSuara: 0, available: false };
    }
    const s = hasilData.suara || {};
    return {
        kandidat: kandidat.map(k => ({ ...k, suara: k.slot ? (s[k.slot] || 0) : 0 })),
        abstain: s[ABSTAIN_KEY] || 0,
        totalSuara: hasilData.total || 0,
        available: true,
    };
};

/**
 * Catat SATU suara. via: 'online' (pemilih mencoblos sendiri) | 'kiosk' (petugas bilik, wajib kioskToken).
 * `kandidat` = objek kandidat terpilih, atau { id: 'abstain' } untuk kotak kosong.
 * Melempar error dengan pesan ramah kalau ditolak.
 */
export const castVote = async ({ eventId, voterUid, kandidat, via, kioskToken }) => {
    const isAbstain = !kandidat || kandidat.id === 'abstain';
    const slot = isAbstain ? ABSTAIN_KEY : kandidat.slot;
    if (!slot) throw new Error('Kandidat ini belum terdaftar di sistem suara aman. Hubungi panitia.');

    const lastVote = { uid: voterUid, via };
    if (via === 'kiosk') lastVote.token = kioskToken;

    const batch = writeBatch(db);
    batch.update(doc(db, 'pemilihan_events', eventId), {
        [`pemilihInfo.${voterUid}.telahMemilih`]: true,
        [`pemilihInfo.${voterUid}.via`]: via,
        lastVote,
    });
    batch.update(hasilRef(eventId), {
        [`suara.${slot}`]: increment(1),
        total: increment(1),
        voteTimestamps: arrayUnion(new Date().toISOString()),
    });
    if (via === 'kiosk') batch.delete(doc(db, 'kiosk_tokens', kioskToken));

    try {
        await batch.commit();
    } catch (error) {
        if (error?.code === 'permission-denied') {
            throw new Error('Suara ditolak server. Kemungkinan: Anda tidak terdaftar di DPT, sudah memilih, atau bilik belum/sudah ditutup.');
        }
        throw error;
    }
};

/**
 * Reset semua suara (hanya sebelum bilik dibuka untuk panitia; Master kapan saja).
 */
export const resetSuara = async (event) => {
    const batch = writeBatch(db);
    const pemilihUpdates = {};
    Object.keys(event.pemilihInfo || {}).forEach(uid => {
        pemilihUpdates[`pemilihInfo.${uid}.telahMemilih`] = false;
        pemilihUpdates[`pemilihInfo.${uid}.via`] = deleteField();
    });
    batch.update(doc(db, 'pemilihan_events', event.id), { ...pemilihUpdates, lastVote: deleteField() });
    batch.set(hasilRef(event.id), emptyHasil());
    await batch.commit();
};

/**
 * Naikkan event lama ke E-Voting v2: beri slot kandidat, isi pemilihUids & slotAktif, pindahkan
 * hitungan suara lama ke hasil/suara, dan buang data petugas lama (hash password).
 * Aman dijalankan ulang (idempotent). Panitia hanya bisa SEBELUM bilik dibuka (hasil harus nol);
 * Master bisa kapan saja (angka lama ikut dipindahkan).
 */
export const upgradeEventToV2 = async (eventId) => {
    const ref = doc(db, 'pemilihan_events', eventId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Event tidak ditemukan.');
    const ev = { id: snap.id, ...snap.data() };

    const kandidat = assignSlots(ev.kandidat);
    if (kandidat.length > MAX_KANDIDAT) throw new Error(`Maksimal ${MAX_KANDIDAT} kandidat per event.`);

    // Pindahkan hitungan lama (jika ada) ke slot
    const suara = emptySuara();
    let total = 0;
    (ev.kandidat || []).forEach((k, i) => {
        const slot = kandidat[i].slot;
        suara[slot] = k.suara || 0;
        total += k.suara || 0;
    });
    const voted = Object.values(ev.pemilihInfo || {}).filter(p => p.telahMemilih).length;
    if (ev.allowAbstain && voted > total) { suara[ABSTAIN_KEY] = voted - total; total = voted; }

    const existingHasil = await getDoc(hasilRef(eventId));
    const batch = writeBatch(db);
    if (!existingHasil.exists()) {
        batch.set(hasilRef(eventId), {
            suara,
            total,
            voteTimestamps: Array.isArray(ev.voteTimestamps) ? ev.voteTimestamps : [],
        });
    }
    batch.update(ref, {
        votingModel: 'v2',
        kandidat,
        slotAktif: slotAktifOf(kandidat),
        pemilihUids: (ev.pemilih || []).map(p => p.uid).filter(Boolean),
        // petugas lama (login anonim + hash SHA-256) tidak berlaku lagi; buat ulang dari Pengaturan
        petugas: (ev.petugas || []).filter(p => p.uid),
        voteTimestamps: deleteField(),
    });
    await batch.commit();
};

/**
 * Hapus event beserta dokumen hasil (best-effort; subkoleksi tidak ikut terhapus otomatis).
 */
export const deleteHasil = async (eventId) => {
    try { await setDoc(hasilRef(eventId), emptyHasil()); } catch (e) { /* abaikan */ }
};

// Pembantu kecil untuk halaman yang hanya perlu tahu event sudah dimulai atau belum.
export const eventHasStarted = (event, now = new Date()) => {
    if (!event) return false;
    if (event.status === 'berlangsung' || event.status === 'selesai') return true;
    const mulai = event.tanggalMulai?.toDate ? event.tanggalMulai.toDate() : event.tanggalMulai;
    return !!mulai && now >= mulai;
};

// Kandidat dengan suara > 0? (untuk memblokir penghapusan kandidat yang sudah menerima suara)
export const kandidatHasVotes = (kandidat, tally) => {
    const found = tally?.kandidat?.find(k => k.id === kandidat.id);
    return (found?.suara || 0) > 0;
};

