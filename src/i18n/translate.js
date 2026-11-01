// Inti terjemahan (murni, tanpa React) untuk dwibahasa Indonesia / Inggris.
// Prinsip: bahasa Indonesia adalah SUMBER; kunci yang belum ada di bahasa Inggris jatuh ke Indonesia (bukan kosong / bukan nama kunci).
export const SUPPORTED_LANGS = ['id', 'en'];
export const DEFAULT_LANG = 'id';
export const LANG_STORAGE_KEY = 'bem:lang';

export const normalizeLang = (value) => {
  const v = String(value || '').toLowerCase().slice(0, 2);
  return SUPPORTED_LANGS.includes(v) ? v : DEFAULT_LANG;
};

// {nama} diganti dari vars; placeholder tanpa nilai dibiarkan apa adanya agar kesalahannya terlihat.
export const interpolate = (text, vars) => {
  if (!vars) return text;
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : m));
};

export const translate = (dictionaries, lang, key, vars) => {
  const l = normalizeLang(lang);
  const own = dictionaries[l] && dictionaries[l][key];
  const fallback = dictionaries[DEFAULT_LANG] && dictionaries[DEFAULT_LANG][key];
  const text = own != null && own !== '' ? own : fallback;
  if (text == null) return key;      // kunci tak dikenal: tampilkan kuncinya supaya mudah ketahuan saat pengembangan
  return interpolate(text, vars);
};

// Format tanggal/angka mengikuti bahasa halaman.
const LOCALE = { id: 'id-ID', en: 'en-GB' };
export const localeOf = (lang) => LOCALE[normalizeLang(lang)];
export const formatDate = (value, lang, options = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  if (value == null || value === '') return '';
  const d = value && typeof value.toDate === 'function' ? value.toDate() : (value && value.seconds != null ? new Date(value.seconds * 1000) : new Date(value));
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(localeOf(lang), options);
};
export const formatNumber = (value, lang, options) => Number(value).toLocaleString(localeOf(lang), options);
