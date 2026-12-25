import { namaWilayahDariId } from './wilayahIndonesia';

// Profil kunjungan KASAR dan anonim, dihitung di peramban dari sinyal yang sudah dikirim peramban sendiri.
// Tidak memakai alamat IP, tidak memanggil layanan pihak ketiga, dan hanya disimpan sebagai hitungan per kategori.

export const jenisPerangkat = (ua: string, lebarLayar = 1024): string => {
  const u = ua.toLowerCase();
  if (/ipad|tablet|(android(?!.*mobile))/.test(u)) return 'Tablet';
  if (/mobi|iphone|ipod|android/.test(u) || lebarLayar < 600) return 'Ponsel';
  return 'Komputer';
};

export const jenisPeramban = (ua: string): string => {
  const u = ua.toLowerCase();
  if (/edg\//.test(u)) return 'Edge';
  if (/opr\/|opera/.test(u)) return 'Opera';
  if (/samsungbrowser/.test(u)) return 'Samsung Internet';
  if (/instagram|fban|fbav|line\/|tiktok|musical_ly/.test(u)) return 'Peramban dalam aplikasi';
  if (/firefox|fxios/.test(u)) return 'Firefox';
  if (/chrome|crios/.test(u)) return 'Chrome';
  if (/safari/.test(u)) return 'Safari';
  return 'Lainnya';
};

const WIB = ['Asia/Jakarta', 'Asia/Pontianak'];
export const wilayahDariZonaWaktu = (tz: string): string => {
  if (WIB.includes(tz)) return 'Indonesia - WIB (Sumatera, Jawa, Kalbar, Kalteng)';
  if (tz === 'Asia/Makassar') return 'Indonesia - WITA (Bali, Nusa Tenggara, Kalimantan, Sulawesi)';
  if (tz === 'Asia/Jayapura') return 'Indonesia - WIT (Maluku, Papua)';
  return tz ? `Luar Indonesia (${tz.replace(/_/g, ' ')})` : 'Tidak diketahui';
};

export const bahasaPeramban = (lang: string): string => {
  const l = String(lang || '').toLowerCase();
  if (l.startsWith('id') || l.startsWith('ms')) return 'Indonesia';
  if (l.startsWith('en')) return 'Inggris';
  return l ? 'Lainnya' : 'Tidak diketahui';
};

/** Sumber kunjungan dari `document.referrer` (atau utm_source). `hostSendiri` = host situs ini. */
export const sumberKunjungan = (referrer: string, hostSendiri: string, utm = ''): string => {
  const s = (utm || '').toLowerCase();
  const peta: [RegExp, string][] = [
    [/instagram/, 'Instagram'], [/whatsapp|wa\.me|^wa$/, 'WhatsApp'], [/facebook|fb\.com|^fb$/, 'Facebook'],
    [/tiktok/, 'TikTok'], [/youtube|youtu\.be/, 'YouTube'], [/(^|\.)t\.co$|twitter|(^|\.)x\.com$/, 'X / Twitter'],
    [/telegram|(^|\.)t\.me$/, 'Telegram'], [/linkedin/, 'LinkedIn'],
    [/google|bing|duckduckgo|yahoo|ecosia|baidu|yandex/, 'Mesin pencari'],
    [/polteknuklir|poltek\.ac|brin\.go\.id/, 'Situs kampus'],
  ];
  if (s) for (const [re, n] of peta) if (re.test(s)) return n;
  let host = '';
  try { host = referrer ? new URL(referrer).hostname.toLowerCase() : ''; } catch { host = ''; }
  if (!host || host === hostSendiri) return 'Langsung / tautan pribadi';
  for (const [re, n] of peta) if (re.test(host)) return n;
  return 'Situs lain';
};

// ---- ID ringkas untuk disimpan (ID dokumen tidak boleh memuat spasi/tanda baca) & kebalikannya untuk ditampilkan ----
const idAman = (v: string): string => String(v || '').replace(/[^A-Za-z0-9_.-]/g, '~').slice(0, 80) || 'x';
const DAFTAR: Record<string, string[]> = {
  perangkat: ['Ponsel', 'Komputer', 'Tablet'],
  peramban: ['Chrome', 'Safari', 'Firefox', 'Edge', 'Opera', 'Samsung Internet', 'Peramban dalam aplikasi', 'Lainnya'],
  bahasa: ['Indonesia', 'Inggris', 'Lainnya', 'Tidak diketahui'],
  sumber: ['Instagram', 'WhatsApp', 'Facebook', 'TikTok', 'YouTube', 'X / Twitter', 'Telegram', 'LinkedIn', 'Mesin pencari', 'Situs kampus', 'Langsung / tautan pribadi', 'Situs lain'],
};
export const idWilayah = (tz: string): string => (WIB.includes(tz) ? 'WIB' : tz === 'Asia/Makassar' ? 'WITA' : tz === 'Asia/Jayapura' ? 'WIT' : tz ? `LN.${idAman(tz)}` : 'LN.tidak-diketahui');
export const labelProfil = (kind: string, id: string): string => {
  if (kind === 'lokasi') return namaWilayahDariId(id);
  if (kind === 'wilayah') {
    if (id === 'WIB') return 'Indonesia - WIB (Sumatera, Jawa, Kalbar, Kalteng)';
    if (id === 'WITA') return 'Indonesia - WITA (Bali, Nusa Tenggara, Kalimantan, Sulawesi)';
    if (id === 'WIT') return 'Indonesia - WIT (Maluku, Papua)';
    return id.startsWith('LN.') ? `Luar Indonesia (${id.slice(3).replace(/~/g, '/').replace(/_/g, ' ')})` : id;
  }
  return (DAFTAR[kind] || []).find((l) => idAman(l) === id) || id;
};
