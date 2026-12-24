// src/utils/orgProfileForm.js
// Logika murni (tanpa React/Firebase) untuk halaman pengelola "Profil Organisasi" (src/pages/admin/ProfilOrganisasiAdmin.jsx):
// bentuk isian formulir, deteksi perubahan, pengelompokan penulisan, dan pesan galat per kolom.
// Kontrak data tetap di src/utils/orgProfile.ts (sanitizeOrgProfile, validateOrgProfile, ORG_LIMITS, ORG_PROFILE_FIELDS).
import { ORG_LIMITS, ORG_PROFILE_FIELDS, SOCIAL_KEYS, sanitizeOrgProfile, validateOrgProfile } from './orgProfile';

export const META_FIELDS = ['profilDiperbaruiPada', 'profilDiperbaruiOleh'];
// Kolom yang dikirim ke Firestore (tanpa meta, yang ditambahkan tiap penulisan).
export const CONTENT_FIELDS = ORG_PROFILE_FIELDS.filter((f) => !META_FIELDS.includes(f));

// Aturan Firestore dibatasi 1000 ekspresi per permintaan, sehingga daftar besar tidak boleh ditulis bersamaan dalam satu
// updateDoc. Daftar besar masing-masing satu penulisan sendiri; sisanya satu penulisan. Uji: tests/rules/tahap7.rules.test.js ("terburuk").
const BIG_LISTS = ['galeriFoto', 'programUnggulan', 'prestasi'];
export const WRITE_GROUPS = [
    ...BIG_LISTS.map((f) => ({ id: f, fields: [f] })),
    { id: 'inti', fields: CONTENT_FIELDS.filter((f) => !BIG_LISTS.includes(f)) },
];

const isDict = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const s = (v) => (typeof v === 'string' ? v : '');
let seq = 0;
const nextKey = () => `k${++seq}`;

// Dokumen Firestore (mentah) -> bentuk formulir. Tidak memangkas apa pun (isian terlalu panjang dari data lama tetap terlihat).
export const docToForm = (doc) => {
    const d = isDict(doc) ? doc : {};
    const so = isDict(d.sosial) ? d.sosial : {};
    const sosial = {};
    SOCIAL_KEYS.forEach((k) => { sosial[k] = s(so[k]); });
    // Kolom lama `sosmed` (satu tautan Instagram) ditampilkan di kolom Instagram bila kolom barunya masih kosong.
    if (!sosial.instagram && s(d.sosmed).trim()) sosial.instagram = s(d.sosmed).trim();
    const rk = isDict(d.rekrutmen) ? d.rekrutmen : {};
    const list = (v) => (Array.isArray(v) ? v : []);
    return {
        deskripsi: s(d.deskripsi), logo: s(d.logo), kontak: s(d.kontak), sosmed: s(d.sosmed),
        galeriFoto: list(d.galeriFoto).filter((u) => typeof u === 'string'),
        tagline: s(d.tagline), tentang: s(d.tentang), visi: s(d.visi), misi: list(d.misi).filter((x) => typeof x === 'string'),
        banner: s(d.banner), tahunBerdiri: d.tahunBerdiri === null || d.tahunBerdiri === undefined ? '' : String(d.tahunBerdiri),
        pembinaNama: s(d.pembinaNama), email: s(d.email), whatsapp: s(d.whatsapp), alamat: s(d.alamat), jadwalKegiatan: s(d.jadwalKegiatan),
        sosial,
        programUnggulan: list(d.programUnggulan).filter(isDict).map((p) => ({ _k: nextKey(), judul: s(p.judul), deskripsi: s(p.deskripsi) })),
        prestasi: list(d.prestasi).filter(isDict).map((p) => ({
            _k: nextKey(), judul: s(p.judul), tahun: p.tahun === null || p.tahun === undefined ? '' : String(p.tahun), tingkat: s(p.tingkat), deskripsi: s(p.deskripsi),
        })),
        rekrutmen: { buka: rk.buka === true, judul: s(rk.judul), deskripsi: s(rk.deskripsi), tautan: s(rk.tautan), batas: s(rk.batas) },
        tags: list(d.tags).filter((x) => typeof x === 'string'),
    };
};

export const newProgram = () => ({ _k: nextKey(), judul: '', deskripsi: '' });
export const newPrestasi = () => ({ _k: nextKey(), judul: '', tahun: '', tingkat: '', deskripsi: '' });

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Kolom (di antara CONTENT_FIELDS) yang nilainya BERBEDA setelah dibersihkan. Nilai yang dikembalikan adalah nilai bersih siap simpan.
export const changedFields = (base, form, nowYear) => {
    const a = sanitizeOrgProfile(base, nowYear);
    const b = sanitizeOrgProfile(form, nowYear);
    const out = {};
    CONTENT_FIELDS.forEach((f) => { if (!same(a[f], b[f])) out[f] = b[f]; });
    return out;
};

export const isDirty = (base, form, nowYear) => Object.keys(changedFields(base, form, nowYear)).length > 0;

// Rencana penulisan: satu entri per kelompok yang berisi perubahan ({ id, fields, data }). `sosmed` (kolom lama, satu tautan
// Instagram) dikosongkan bila kolom `sosial` ditulis dan Instagram dikosongkan, supaya tautan lama tidak muncul kembali.
export const planWrites = (base, form, nowYear) => {
    const changed = changedFields(base, form, nowYear);
    const clean = sanitizeOrgProfile(form, nowYear);
    const baseSosmed = s(isDict(base) ? base.sosmed : '').trim();
    if (changed.sosial && !clean.sosial.instagram && baseSosmed) changed.sosmed = '';
    return WRITE_GROUPS
        .map((g) => {
            const fields = g.fields.filter((f) => f in changed);
            const data = {};
            fields.forEach((f) => { data[f] = changed[f]; });
            return { id: g.id, fields, data };
        })
        .filter((w) => w.fields.length > 0);
};

const MESSAGES = {
    email: 'Format e-mail tidak valid (contoh: nama@poltek.ac.id).',
    whatsapp: 'Nomor WhatsApp harus 9 sampai 20 angka (boleh diawali +).',
    url: 'Tautan harus diawali http:// atau https://.',
    tahun: `Isi tahun antara ${ORG_LIMITS.tahunMin} dan tahun ini.`,
    rekrutmen: 'Pendaftaran dibuka: isi tautan formulir atau keterangan pendaftaran.',
    'terlalu-panjang': 'Terlalu panjang; persingkat teks ini.',
};

// Galat per kolom: { kolom: pesan }. Gabungan validateOrgProfile (kontrak bersama) dan pemeriksaan butir daftar yang tak punya judul.
export const fieldErrors = (form, nowYear) => {
    const out = {};
    // `sosmed` (kolom lama) tidak punya kolom isian di halaman, jadi isinya yang tidak berawalan http tidak boleh memblokir penyimpanan.
    validateOrgProfile({ ...form, sosmed: '' }, nowYear).forEach((i) => { if (!out[i.field]) out[i.field] = MESSAGES[i.code] || 'Isian tidak valid.'; });
    (form.programUnggulan || []).forEach((p, i) => {
        if (!String(p.judul || '').trim() && String(p.deskripsi || '').trim()) out[`programUnggulan.${i}`] = 'Judul program wajib diisi.';
    });
    (form.prestasi || []).forEach((p, i) => {
        const adaIsi = String(p.deskripsi || '').trim() || String(p.tahun || '').trim() || String(p.tingkat || '').trim();
        if (!String(p.judul || '').trim() && adaIsi) out[`prestasi.${i}`] = 'Judul prestasi wajib diisi.';
        const th = String(p.tahun || '').trim();
        if (th && (!Number.isInteger(Number(th)) || Number(th) < ORG_LIMITS.tahunMin || Number(th) > (nowYear || new Date().getFullYear()) + 1)) out[`prestasi.${i}`] = out[`prestasi.${i}`] || 'Tahun prestasi tidak valid.';
    });
    return out;
};

// Bagian formulir tempat setiap butir kelengkapan (kunci dari profileCompleteness().missing) diisi.
export const SECTION_OF = {
    logo: 'identitas', banner: 'identitas', deskripsi: 'tentang', tagline: 'tentang', tentang: 'tentang', visi: 'visi', misi: 'visi',
    kontak: 'kontak', sosial: 'kontak', alamat: 'kontak', programUnggulan: 'program', galeriFoto: 'galeri',
};
export const MISSING_LABEL = {
    logo: 'Logo', banner: 'Banner', deskripsi: 'Deskripsi singkat', tagline: 'Tagline', tentang: 'Tentang (min. 80 karakter)', visi: 'Visi', misi: 'Misi',
    kontak: 'E-mail atau WhatsApp', sosial: 'Media sosial', programUnggulan: 'Program unggulan', galeriFoto: 'Galeri foto', alamat: 'Alamat sekretariat',
};

// Bagian yang memuat galat (untuk dibuka dan digulir otomatis saat simpan ditolak).
export const SECTION_OF_ERROR = (key) => {
    const k = key.split('.')[0];
    if (['logo', 'banner'].includes(k)) return 'identitas';
    if (['deskripsi', 'tentang', 'tahunBerdiri'].includes(k)) return 'tentang';
    if (['email', 'whatsapp', 'sosmed', 'alamat'].includes(k)) return 'kontak';
    if (k === 'programUnggulan') return 'program';
    if (k === 'prestasi') return 'prestasi';
    if (k === 'rekrutmen') return 'rekrutmen';
    return 'tentang';
};

export const moveItem = (arr, index, dir) => {
    const j = index + dir;
    if (index < 0 || j < 0 || j >= arr.length) return arr;
    const next = arr.slice();
    [next[index], next[j]] = [next[j], next[index]];
    return next;
};

// Penambahan tag dari teks mentah (pisah koma/Enter): huruf kecil, dipangkas, tanpa duplikat, dibatasi.
export const addTags = (tags, raw) => {
    const have = new Set(tags);
    const out = tags.slice();
    String(raw || '').split(',').map((t) => t.trim().toLowerCase().slice(0, ORG_LIMITS.tagItem)).filter(Boolean).forEach((t) => {
        if (!have.has(t) && out.length < ORG_LIMITS.tags) { have.add(t); out.push(t); }
    });
    return out;
};
