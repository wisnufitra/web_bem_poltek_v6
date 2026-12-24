// src/utils/orgDirectory.ts
// Logika murni untuk halaman publik Direktori + Profil Organisasi (tanpa React/Firebase supaya mudah diuji):
//   - model tampil satu organisasi (buildOrgView) dari dokumen `organisasi/{orgId}` lama maupun baru,
//   - penyaringan, urutan, hitungan kategori, tag populer,
//   - serialisasi status filter ke/dari query URL (?kategori=UKM&q=...&buka=1&tag=...&urut=...).
// Semua URL dari data dibersihkan (safeHref / helper orgProfile); NIM anggota tidak pernah disentuh di sini.
import {
    ORG_CATEGORY_ORDER, isKnownCategory, isRecruitmentOpen, buildSocialLinks, whatsappLink, profileCompleteness, orgSearchText, sanitizeOrgProfile,
} from './orgProfile';
import type { OrgCategory, SocialLink } from './orgProfile';
import { safeHref } from './safeUrl';

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max = 5000): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// ---------------------------------------------------------------- filter + query URL

export const SORT_KEYS = ['nama', 'lengkap', 'buka'] as const;
export type SortKey = typeof SORT_KEYS[number];
export type CategoryFilter = 'ALL' | OrgCategory;

export interface DirectoryFilters { kategori: CategoryFilter; q: string; buka: boolean; tag: string; urut: SortKey }
export const DEFAULT_FILTERS: DirectoryFilters = { kategori: 'ALL', q: '', buka: false, tag: '', urut: 'nama' };
export const MAX_QUERY_LENGTH = 100;
export const MAX_TAG_LENGTH = 24;

const clean = (v: string): string => v.replace(/[\u0000-\u001F\u007F]+/g, ' '); // eslint-disable-line no-control-regex

// Membaca query URL menjadi status filter. Nilai tak dikenal jatuh ke bawaan (tautan lama/salah ketik tidak merusak halaman).
export const parseDirectoryQuery = (search: string | URLSearchParams | null | undefined): DirectoryFilters => {
    const sp = typeof search === 'string' ? new URLSearchParams(search) : (search || new URLSearchParams());
    const kat = (sp.get('kategori') || '').trim().toUpperCase();
    const urut = (sp.get('urut') || '').trim().toLowerCase();
    return {
        kategori: isKnownCategory(kat) ? kat : 'ALL',
        q: clean(sp.get('q') || '').slice(0, MAX_QUERY_LENGTH),
        buka: sp.get('buka') === '1',
        tag: clean(sp.get('tag') || '').trim().toLowerCase().slice(0, MAX_TAG_LENGTH),
        urut: (SORT_KEYS as readonly string[]).includes(urut) ? (urut as SortKey) : 'nama',
    };
};

// Kebalikannya: nilai bawaan tidak ditulis supaya tautan tetap pendek. Hasil TANPA tanda tanya di depan.
export const serializeDirectoryQuery = (filters: Partial<DirectoryFilters>): string => {
    const f: DirectoryFilters = { ...DEFAULT_FILTERS, ...filters };
    const sp = new URLSearchParams();
    if (f.kategori !== 'ALL' && isKnownCategory(f.kategori)) sp.set('kategori', f.kategori);
    if (f.q.trim()) sp.set('q', f.q.slice(0, MAX_QUERY_LENGTH));
    if (f.buka) sp.set('buka', '1');
    if (f.tag.trim()) sp.set('tag', f.tag.trim().toLowerCase().slice(0, MAX_TAG_LENGTH));
    if (f.urut !== 'nama' && (SORT_KEYS as readonly string[]).includes(f.urut)) sp.set('urut', f.urut);
    return sp.toString();
};

// Sama dengan bawaan? (spasi di pencarian tidak dihitung sebagai filter aktif)
export const isDefaultFilters = (f: DirectoryFilters): boolean =>
    f.kategori === 'ALL' && !f.q.trim() && !f.buka && !f.tag.trim() && f.urut === 'nama';

// Filter yang mempersempit hasil (urutan tidak dihitung).
export const hasNarrowingFilter = (f: DirectoryFilters): boolean => f.kategori !== 'ALL' || !!f.q.trim() || f.buka || !!f.tag.trim();

// ---------------------------------------------------------------- model tampil

export interface Achievement { judul: string; tahun: number | null; tingkat: string; deskripsi: string }
export interface Program { judul: string; deskripsi: string }
export interface OrgContacts { email: string; emailHref: string; whatsapp: string; waHref: string; other: string }
export interface Recruitment { buka: boolean; open: boolean; judul: string; deskripsi: string; tautan: string; batas: string }

export interface OrgView {
    id: string; nama: string; kategori: string; categoryKnown: boolean;
    deskripsi: string; tagline: string; tentang: string; visi: string; misi: string[];
    banner: string; logo: string; tahunBerdiri: number | null;
    pembinaNama: string; alamat: string; jadwalKegiatan: string;
    tags: string[]; programUnggulan: Program[]; prestasi: Achievement[]; rekrutmen: Recruitment;
    galeri: string[]; social: SocialLink[]; contacts: OrgContacts;
    // Teks ringkas untuk kartu: tagline bila ada, jika tidak deskripsi.
    blurb: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const resolveContacts = (org: unknown, sanitized?: Dict): OrgContacts => {
    const o: Dict = isDict(org) ? org : {};
    const s: Dict = sanitized || sanitizeOrgProfile(o);
    let email = text(s.email, 120);
    if (!EMAIL_RE.test(email)) email = '';
    let whatsapp = text(s.whatsapp, 20);
    let other = '';
    // Kolom lama `kontak` (teks bebas): e-mail -> e-mail, nomor -> WhatsApp, selain itu ditampilkan apa adanya sebagai teks.
    const legacy = text(o.kontak, 200);
    if (legacy) {
        if (EMAIL_RE.test(legacy.toLowerCase())) { if (!email) email = legacy.toLowerCase(); }
        else if (!legacy.includes('@') && whatsappLink(legacy)) { if (!whatsapp) whatsapp = legacy; }
        else other = legacy;
    }
    const waHref = whatsappLink(whatsapp);
    if (!waHref) whatsapp = '';
    return { email, emailHref: email ? safeHref(`mailto:${email}`, '') : '', whatsapp, waHref, other };
};

// Mengubah dokumen mentah (lama atau baru, bisa berisi tipe salah) menjadi model tampil yang bersih dan lengkap.
export const buildOrgView = (org: unknown, now: Date = new Date()): OrgView => {
    const o: Dict = isDict(org) ? org : {};
    const s = sanitizeOrgProfile(o, now.getFullYear());
    const kategori = text(o.kategori, 20);
    const rk = (isDict(s.rekrutmen) ? s.rekrutmen : {}) as Dict;
    const deskripsi = text(o.deskripsi, 3000);
    const tagline = text(s.tagline, 120);
    const prestasi = ((Array.isArray(s.prestasi) ? s.prestasi : []) as Achievement[]).map((p, i) => ({ p, i }))
        .sort((a, b) => ((b.p.tahun ?? -1) - (a.p.tahun ?? -1)) || (a.i - b.i)).map((x) => x.p);
    return {
        id: text(o.id, 200),
        nama: text(o.nama, 200),
        kategori,
        categoryKnown: isKnownCategory(kategori),
        deskripsi,
        tagline,
        tentang: text(s.tentang, 3000),
        visi: text(s.visi, 600),
        misi: (Array.isArray(s.misi) ? s.misi : []) as string[],
        banner: safeHref(s.banner, ''),
        logo: safeHref(s.logo, ''),
        tahunBerdiri: typeof s.tahunBerdiri === 'number' ? s.tahunBerdiri : null,
        pembinaNama: text(s.pembinaNama, 120),
        alamat: text(s.alamat, 300),
        jadwalKegiatan: text(s.jadwalKegiatan, 200),
        tags: (Array.isArray(s.tags) ? s.tags : []) as string[],
        programUnggulan: (Array.isArray(s.programUnggulan) ? s.programUnggulan : []) as Program[],
        prestasi,
        rekrutmen: {
            buka: rk.buka === true,
            open: isRecruitmentOpen(rk, now),
            judul: text(rk.judul, 100),
            deskripsi: text(rk.deskripsi, 400),
            tautan: safeHref(rk.tautan, ''),
            batas: text(rk.batas, 10),
        },
        galeri: ((Array.isArray(s.galeriFoto) ? s.galeriFoto : []) as string[]).map((u) => safeHref(u, '')).filter(Boolean),
        social: buildSocialLinks(o),
        contacts: resolveContacts(o, s),
        blurb: tagline || deskripsi,
    };
};

// Bagian profil yang punya isi (bagian kosong tidak dirender). Struktur kabinet dimuat terpisah (async) sehingga tidak ada di sini.
export interface OrgSections { tentang: boolean; visi: boolean; program: boolean; prestasi: boolean; daftar: boolean; galeri: boolean; kontak: boolean }
export const getSections = (v: OrgView): OrgSections => ({
    tentang: !!(v.tentang || v.deskripsi),
    visi: !!(v.visi || v.misi.length),
    program: v.programUnggulan.length > 0,
    prestasi: v.prestasi.length > 0,
    daftar: v.rekrutmen.open,
    galeri: v.galeri.length > 0,
    kontak: !!(v.alamat || v.jadwalKegiatan || v.pembinaNama || v.contacts.email || v.contacts.waHref || v.contacts.other || v.social.length),
});

// Inisial untuk logo cadangan: huruf pertama dua kata pertama ("Himpunan Mahasiswa Teknik" -> "HM").
export const initialsOf = (nama: unknown): string => {
    const words = (typeof nama === 'string' ? nama : '').trim().split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
    const letters = words.slice(0, 2).map((w) => Array.from(w)[0].toUpperCase()).join('');
    return letters || 'B';
};

// ---------------------------------------------------------------- daftar direktori

export interface DirectoryEntry { id: string; view: OrgView; search: string; open: boolean; percent: number }

export const buildDirectoryEntries = (orgs: unknown[], now: Date = new Date()): DirectoryEntry[] =>
    (Array.isArray(orgs) ? orgs : []).filter(isDict).map((o) => {
        const view = buildOrgView(o, now);
        return { id: view.id, view, search: orgSearchText(o), open: view.rekrutmen.open, percent: profileCompleteness(o).percent };
    }).filter((e) => !!e.id);

const matchesText = (e: DirectoryEntry, q: string): boolean => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return terms.every((t) => e.search.includes(t));
};

// `ignoreCategory`: dipakai untuk hitungan per kategori (jumlah mengikuti pencarian/filter lain, bukan kategori terpilih).
export const filterEntries = (entries: DirectoryEntry[], f: DirectoryFilters, ignoreCategory = false): DirectoryEntry[] =>
    entries.filter((e) => {
        if (!ignoreCategory && f.kategori !== 'ALL' && e.view.kategori !== f.kategori) return false;
        if (f.buka && !e.open) return false;
        if (f.tag.trim() && !e.view.tags.includes(f.tag.trim().toLowerCase())) return false;
        return matchesText(e, f.q);
    });

export type CategoryCounts = Record<CategoryFilter, number>;
export const categoryCounts = (entries: DirectoryEntry[], f: DirectoryFilters): CategoryCounts => {
    const base = filterEntries(entries, f, true);
    const out = { ALL: base.length } as CategoryCounts;
    ORG_CATEGORY_ORDER.forEach((k) => { out[k] = base.filter((e) => e.view.kategori === k).length; });
    return out;
};

const collator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' });
const byName = (a: DirectoryEntry, b: DirectoryEntry): number => {
    if (!a.view.nama !== !b.view.nama) return a.view.nama ? -1 : 1; // tanpa nama di akhir
    return collator.compare(a.view.nama, b.view.nama) || collator.compare(a.id, b.id);
};

export const sortEntries = (entries: DirectoryEntry[], urut: SortKey): DirectoryEntry[] => {
    const list = entries.slice();
    if (urut === 'lengkap') return list.sort((a, b) => (b.percent - a.percent) || byName(a, b));
    if (urut === 'buka') return list.sort((a, b) => (Number(b.open) - Number(a.open)) || byName(a, b));
    return list.sort(byName);
};

// Tag terbanyak dipakai (seri diurut abjad), untuk deretan chip tag.
export const popularTags = (entries: DirectoryEntry[], max = 8): Array<{ tag: string; count: number }> => {
    const counts = new Map<string, number>();
    entries.forEach((e) => e.view.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return Array.from(counts, ([tag, count]) => ({ tag, count }))
        .sort((a, b) => (b.count - a.count) || collator.compare(a.tag, b.tag)).slice(0, Math.max(0, max));
};
