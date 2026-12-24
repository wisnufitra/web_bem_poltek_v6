// src/utils/orgProfile.ts
// KONTRAK DATA profil organisasi (koleksi `organisasi/{orgId}`), dipakai bersama oleh:
//   - halaman publik Direktori + Profil Organisasi (membaca),
//   - halaman pengelola "Profil Organisasi" untuk admin organisasi (menulis),
//   - firestore.rules (daftar kolom yang boleh diubah admin organisasi = ORG_PROFILE_FIELDS; diuji agar tidak menyimpang).
// Semua kolom BARU bersifat opsional: dokumen lama tanpa kolom ini tetap tampil normal (kompatibel mundur).
import { safeHref } from './safeUrl';

// Urutan tampil kategori di direktori. `kategori` di data: BEM = eksekutif, DPM = legislatif, MM = yudikatif.
export const ORG_CATEGORY_ORDER = ['BEM', 'DPM', 'MM', 'HIMA', 'UKM'] as const;
export type OrgCategory = typeof ORG_CATEGORY_ORDER[number];
export const isKnownCategory = (k: unknown): k is OrgCategory => typeof k === 'string' && (ORG_CATEGORY_ORDER as readonly string[]).includes(k);

export const ORG_LIMITS = {
    deskripsi: 300, tagline: 120, tentang: 3000, visi: 600, misi: 10, misiItem: 300, banner: 500, logo: 500,
    pembinaNama: 120, email: 120, whatsapp: 20, alamat: 300, jadwalKegiatan: 200, kontak: 200,
    sosialItem: 200, programUnggulan: 8, programJudul: 100, programDeskripsi: 300,
    prestasi: 20, prestasiJudul: 150, prestasiDeskripsi: 300, rekrutmenJudul: 100, rekrutmenDeskripsi: 400, rekrutmenTautan: 500,
    tags: 8, tagItem: 24, galeri: 24, tahunMin: 1900,
} as const;

export const SOCIAL_KEYS = ['instagram', 'tiktok', 'youtube', 'linkedin', 'facebook', 'x', 'website'] as const;
export type SocialKey = typeof SOCIAL_KEYS[number];
export const PRESTASI_TINGKAT = ['Kampus', 'Daerah', 'Nasional', 'Internasional'] as const;

// Kolom yang BOLEH diubah admin organisasi lewat halaman pengelola (tidak termasuk nama, kategori, adminUID: itu hak Master).
export const ORG_PROFILE_FIELDS = [
    'deskripsi', 'logo', 'kontak', 'sosmed', 'galeriFoto',
    'tagline', 'tentang', 'visi', 'misi', 'banner', 'tahunBerdiri', 'pembinaNama', 'email', 'whatsapp', 'alamat', 'jadwalKegiatan',
    'sosial', 'programUnggulan', 'prestasi', 'rekrutmen', 'tags',
    'profilDiperbaruiPada', 'profilDiperbaruiOleh',
] as const;

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v: unknown, maxItems: number, maxLen: number): string[] =>
    (Array.isArray(v) ? v : []).map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems);
// Hanya URL http(s) yang disimpan untuk gambar/tautan; selain itu dikosongkan (isian pengguna tidak dipercaya).
const urlOnly = (v: unknown, max: number): string => {
    const s = str(v, max);
    return /^https?:\/\//i.test(s) ? s : '';
};

export interface OrgProfileInput { [key: string]: unknown }

// Membersihkan isian profil: hanya kolom ORG_PROFILE_FIELDS (kecuali meta), dipangkas, bertipe benar, daftar tanpa isian kosong.
export const sanitizeOrgProfile = (input: unknown, nowYear = new Date().getFullYear()): Dict => {
    const x: Dict = isDict(input) ? input : {};
    const out: Dict = {};
    out.deskripsi = str(x.deskripsi, ORG_LIMITS.deskripsi);
    out.logo = urlOnly(x.logo, ORG_LIMITS.logo);
    out.kontak = str(x.kontak, ORG_LIMITS.kontak);
    out.sosmed = urlOnly(x.sosmed, ORG_LIMITS.sosialItem);
    out.galeriFoto = (Array.isArray(x.galeriFoto) ? x.galeriFoto : []).map((u) => urlOnly(u, ORG_LIMITS.banner)).filter(Boolean).slice(0, ORG_LIMITS.galeri);
    out.tagline = str(x.tagline, ORG_LIMITS.tagline);
    out.tentang = str(x.tentang, ORG_LIMITS.tentang);
    out.visi = str(x.visi, ORG_LIMITS.visi);
    out.misi = strList(x.misi, ORG_LIMITS.misi, ORG_LIMITS.misiItem);
    out.banner = urlOnly(x.banner, ORG_LIMITS.banner);
    const th = Number(x.tahunBerdiri);
    out.tahunBerdiri = Number.isInteger(th) && th >= ORG_LIMITS.tahunMin && th <= nowYear ? th : null;
    out.pembinaNama = str(x.pembinaNama, ORG_LIMITS.pembinaNama);
    out.email = str(x.email, ORG_LIMITS.email).toLowerCase();
    out.whatsapp = str(x.whatsapp, ORG_LIMITS.whatsapp).replace(/[^\d+]/g, '');
    out.alamat = str(x.alamat, ORG_LIMITS.alamat);
    out.jadwalKegiatan = str(x.jadwalKegiatan, ORG_LIMITS.jadwalKegiatan);

    const so: Dict = isDict(x.sosial) ? x.sosial : {};
    const sosial: Record<string, string> = {};
    SOCIAL_KEYS.forEach((k) => { const v = str(so[k], ORG_LIMITS.sosialItem); if (v) sosial[k] = v; });
    out.sosial = sosial;

    out.programUnggulan = (Array.isArray(x.programUnggulan) ? x.programUnggulan : []).filter(isDict)
        .map((p) => ({ judul: str(p.judul, ORG_LIMITS.programJudul), deskripsi: str(p.deskripsi, ORG_LIMITS.programDeskripsi) }))
        .filter((p) => p.judul).slice(0, ORG_LIMITS.programUnggulan);

    out.prestasi = (Array.isArray(x.prestasi) ? x.prestasi : []).filter(isDict).map((p) => {
        const y = Number(p.tahun);
        const tingkat = (PRESTASI_TINGKAT as readonly string[]).includes(String(p.tingkat)) ? String(p.tingkat) : '';
        return { judul: str(p.judul, ORG_LIMITS.prestasiJudul), tahun: Number.isInteger(y) && y >= ORG_LIMITS.tahunMin && y <= nowYear + 1 ? y : null, tingkat, deskripsi: str(p.deskripsi, ORG_LIMITS.prestasiDeskripsi) };
    }).filter((p) => p.judul).slice(0, ORG_LIMITS.prestasi);

    const rk: Dict = isDict(x.rekrutmen) ? x.rekrutmen : {};
    const batas = str(rk.batas, 10);
    out.rekrutmen = {
        buka: rk.buka === true,
        judul: str(rk.judul, ORG_LIMITS.rekrutmenJudul),
        deskripsi: str(rk.deskripsi, ORG_LIMITS.rekrutmenDeskripsi),
        tautan: urlOnly(rk.tautan, ORG_LIMITS.rekrutmenTautan),
        batas: /^\d{4}-\d{2}-\d{2}$/.test(batas) ? batas : '',
    };

    const seen = new Set<string>();
    out.tags = strList(x.tags, ORG_LIMITS.tags * 2, ORG_LIMITS.tagItem).map((t) => t.toLowerCase())
        .filter((t) => (seen.has(t) ? false : (seen.add(t), true))).slice(0, ORG_LIMITS.tags);
    return out;
};

export interface OrgProfileIssue { field: string; code: 'email' | 'whatsapp' | 'url' | 'tahun' | 'rekrutmen' | 'terlalu-panjang' }

// Validasi isian MENTAH dari formulir (sebelum dibersihkan) supaya pengguna diberi tahu, bukan dipangkas diam-diam.
export const validateOrgProfile = (input: unknown, nowYear = new Date().getFullYear()): OrgProfileIssue[] => {
    const x: Dict = isDict(input) ? input : {};
    const issues: OrgProfileIssue[] = [];
    const email = typeof x.email === 'string' ? x.email.trim() : '';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) issues.push({ field: 'email', code: 'email' });
    const wa = typeof x.whatsapp === 'string' ? x.whatsapp.replace(/[^\d+]/g, '') : '';
    if (wa && (wa.length < 9 || wa.length > ORG_LIMITS.whatsapp)) issues.push({ field: 'whatsapp', code: 'whatsapp' });
    const urlFields: Array<[string, unknown]> = [['logo', x.logo], ['banner', x.banner], ['sosmed', x.sosmed]];
    urlFields.forEach(([f, v]) => { if (typeof v === 'string' && v.trim() && !/^https?:\/\//i.test(v.trim())) issues.push({ field: f, code: 'url' }); });
    const th = x.tahunBerdiri;
    if (th !== undefined && th !== null && String(th).trim() !== '') {
        const n = Number(th);
        if (!Number.isInteger(n) || n < ORG_LIMITS.tahunMin || n > nowYear) issues.push({ field: 'tahunBerdiri', code: 'tahun' });
    }
    if (typeof x.tentang === 'string' && x.tentang.length > ORG_LIMITS.tentang) issues.push({ field: 'tentang', code: 'terlalu-panjang' });
    if (typeof x.deskripsi === 'string' && x.deskripsi.length > ORG_LIMITS.deskripsi) issues.push({ field: 'deskripsi', code: 'terlalu-panjang' });
    const rk: Dict = isDict(x.rekrutmen) ? x.rekrutmen : {};
    if (rk.buka === true) {
        const tautan = typeof rk.tautan === 'string' ? rk.tautan.trim() : '';
        const ket = typeof rk.deskripsi === 'string' ? rk.deskripsi.trim() : '';
        if (!tautan && !ket) issues.push({ field: 'rekrutmen', code: 'rekrutmen' });
        if (tautan && !/^https?:\/\//i.test(tautan)) issues.push({ field: 'rekrutmen.tautan', code: 'url' });
    }
    return issues;
};

// Pendaftaran dianggap terbuka bila saklar menyala dan batas tanggal (hari itu penuh) belum lewat. `now` boleh disuntik untuk uji.
export const isRecruitmentOpen = (rekrutmen: unknown, now: Date = new Date()): boolean => {
    if (!isDict(rekrutmen) || rekrutmen.buka !== true) return false;
    const batas = typeof rekrutmen.batas === 'string' ? rekrutmen.batas : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(batas)) return true;
    const end = new Date(`${batas}T23:59:59`);
    return Number.isNaN(end.getTime()) ? true : now.getTime() <= end.getTime();
};

export const whatsappLink = (nomor: unknown): string => {
    const d = String(nomor || '').replace(/\D/g, '');
    if (d.length < 9) return '';
    return `https://wa.me/${d.startsWith('0') ? `62${d.slice(1)}` : d}`;
};

const handleOf = (v: string) => v.trim().replace(/^@/, '');
// URL penuh http(s) dipertahankan; nilai berskema lain (javascript:, data:, ...) atau handle tidak wajar ditolak (kosong).
const asUrl = (v: string, base: string): string => {
    const t = v.trim();
    if (/^https?:\/\//i.test(t)) return safeHref(t);
    if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return '';
    const h = handleOf(t);
    return /^[\w.\-/]{1,100}$/.test(h) ? `${base}${h}` : '';
};

export interface SocialLink { id: SocialKey; url: string; label: string }
// Daftar tautan sosial siap tampil (urutan tetap). Menerima `sosial` (baru) dan `sosmed` (lama, Instagram) sebagai cadangan.
export const buildSocialLinks = (org: unknown): SocialLink[] => {
    const o: Dict = isDict(org) ? org : {};
    const so: Dict = isDict(o.sosial) ? o.sosial : {};
    const raw: Record<string, string> = {};
    SOCIAL_KEYS.forEach((k) => { const v = typeof so[k] === 'string' ? (so[k] as string).trim() : ''; if (v) raw[k] = v; });
    if (!raw.instagram && typeof o.sosmed === 'string' && o.sosmed.trim()) raw.instagram = o.sosmed.trim();
    const bases: Record<SocialKey, string> = {
        instagram: 'https://instagram.com/', tiktok: 'https://www.tiktok.com/@', youtube: 'https://www.youtube.com/@',
        linkedin: 'https://www.linkedin.com/company/', facebook: 'https://www.facebook.com/', x: 'https://x.com/', website: 'https://',
    };
    const out: SocialLink[] = [];
    SOCIAL_KEYS.forEach((k) => {
        const v = raw[k];
        if (!v) return;
        const url = k === 'website' && !/^[a-z][a-z0-9+.-]*:/i.test(v)
            ? (/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v) ? safeHref(`https://${v}`) : '')
            : asUrl(v, bases[k]);
        if (url && url !== '#') out.push({ id: k, url, label: handleOf(v).replace(/^https?:\/\/(www\.)?/i, '').slice(0, 40) });
    });
    return out;
};

export interface Completeness { percent: number; filled: number; total: number; missing: string[] }
// Skor kelengkapan profil untuk pengelola (dorongan mengisi) dan untuk urutan "terlengkap" di direktori.
export const profileCompleteness = (org: unknown): Completeness => {
    const o: Dict = isDict(org) ? org : {};
    const checks: Array<[string, boolean]> = [
        ['logo', !!str(o.logo, 600)], ['banner', !!str(o.banner, 600)], ['deskripsi', !!str(o.deskripsi, 400)], ['tagline', !!str(o.tagline, 200)],
        ['tentang', str(o.tentang, 4000).length >= 80], ['visi', !!str(o.visi, 700)], ['misi', Array.isArray(o.misi) && o.misi.length > 0],
        ['kontak', !!(str(o.email, 200) || str(o.whatsapp, 40) || str(o.kontak, 300))], ['sosial', buildSocialLinks(o).length > 0],
        ['programUnggulan', Array.isArray(o.programUnggulan) && o.programUnggulan.length > 0],
        ['galeriFoto', Array.isArray(o.galeriFoto) && o.galeriFoto.length > 0], ['alamat', !!str(o.alamat, 400)],
    ];
    const filled = checks.filter(([, ok]) => ok).length;
    return { percent: Math.round((filled / checks.length) * 100), filled, total: checks.length, missing: checks.filter(([, ok]) => !ok).map(([k]) => k) };
};

// Teks gabungan huruf kecil untuk pencarian direktori (nama, tagline, deskripsi, tag, program unggulan).
export const orgSearchText = (org: unknown): string => {
    const o: Dict = isDict(org) ? org : {};
    const parts: string[] = [o.nama, o.tagline, o.deskripsi, o.kategori].map((v) => (typeof v === 'string' ? v : ''));
    if (Array.isArray(o.tags)) parts.push(...o.tags.filter((t): t is string => typeof t === 'string'));
    if (Array.isArray(o.programUnggulan)) o.programUnggulan.forEach((p) => { if (isDict(p) && typeof p.judul === 'string') parts.push(p.judul); });
    return parts.join(' ').toLowerCase();
};
