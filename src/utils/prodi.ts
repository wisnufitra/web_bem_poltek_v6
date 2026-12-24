// Satu-satunya sumber nama program studi Politeknik Teknologi Nuklir Indonesia (hanya 3 prodi).
// Kolom prodi di data (akun, DPT, karya) diketik bebas oleh pengguna sehingga muncul ejaan beragam
// ("Elektro Mekanika", "Elektromekanik", "D3 Elektronika"...). Semua tampilan, pengelompokan, dan filter
// memakai canonicalProdiName() agar variasi itu dianggap prodi yang sama.

export const PRODI_RESMI: readonly string[] = ['Teknokimia Nuklir', 'Elektronika Instrumentasi', 'Elektromekanika'];

const plain = (v: unknown): string =>
  String(v == null ? '' : v).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Kunci huruf saja, tanpa awalan "prodi/program studi/D3/D-III/DIII". */
const letters = (v: unknown): string =>
  plain(v)
    .replace(/\b(program\s*studi|prodi)\b/g, ' ')
    .replace(/\b(d\s*-?\s*(3|iii)|diii)\b/g, ' ')
    .replace(/[^a-z]/g, '');

/** Nama resmi bila `p` adalah salah satu ejaan dari 3 prodi; selain itu null. */
export const resmiProdi = (p: unknown): string | null => {
  const k = letters(p);
  if (!k) return null;
  if (k.startsWith('teknokimia') || k.startsWith('tekimia')) return PRODI_RESMI[0];
  if (k.startsWith('elektronika') || k.startsWith('teknikelektronika')) return PRODI_RESMI[1];
  if (k.startsWith('elektromekani') || k.startsWith('teknikelektromekani') || k.startsWith('elektromekanik')) return PRODI_RESMI[2];
  return null;
};

/** Nama resmi bila dikenali; selain itu teks aslinya dengan spasi dirapikan (kosong tetap kosong). */
export const canonicalProdiName = (p: unknown): string => {
  const known = resmiProdi(p);
  if (known) return known;
  return String(p == null ? '' : p).replace(/\s+/g, ' ').trim();
};

/** Daftar pilihan unik (urutan resmi dulu, lalu nama lain yang bukan variasi 3 prodi). */
export const dedupeProdiList = (list: unknown): string[] => {
  const out: string[] = [];
  const seen = new Set<string>();
  const arr = Array.isArray(list) ? list : [];
  for (const item of [...PRODI_RESMI, ...arr]) {
    const name = canonicalProdiName(item);
    const key = plain(name).replace(/\s+/g, ' ');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
};

export const sameProdi = (a: unknown, b: unknown): boolean =>
  plain(canonicalProdiName(a)).replace(/\s+/g, ' ') === plain(canonicalProdiName(b)).replace(/\s+/g, ' ');
