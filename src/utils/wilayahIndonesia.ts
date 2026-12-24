// Pemetaan koordinat -> "wilayah terdekat" TANPA layanan pihak ketiga: tabel titik acuan (ibu kota provinsi + beberapa kota
// sekitar kampus) dan pencarian titik terdekat. Hasilnya PERKIRAAN (bukan batas administratif resmi).
// Koordinat pengunjung tidak pernah disimpan untuk statistik pengunjung; hanya hitungan per wilayah.

export interface TitikWilayah { id: string; nama: string; lat: number; lng: number }

export const KAMPUS = { lat: -7.7707, lng: 110.414, nama: 'Kampus Poltek Nuklir (Babarsari, Sleman) - perkiraan' };

export const TITIK_WILAYAH: TitikWilayah[] = [
  { id: 'ACEH', nama: 'Aceh', lat: 5.55, lng: 95.32 }, { id: 'SUMUT', nama: 'Sumatera Utara', lat: 3.59, lng: 98.67 },
  { id: 'SUMBAR', nama: 'Sumatera Barat', lat: -0.95, lng: 100.35 }, { id: 'RIAU', nama: 'Riau', lat: 0.53, lng: 101.45 },
  { id: 'KEPRI', nama: 'Kepulauan Riau', lat: 0.92, lng: 104.45 }, { id: 'JAMBI', nama: 'Jambi', lat: -1.61, lng: 103.61 },
  { id: 'BENGKULU', nama: 'Bengkulu', lat: -3.8, lng: 102.26 }, { id: 'SUMSEL', nama: 'Sumatera Selatan', lat: -2.98, lng: 104.76 },
  { id: 'BABEL', nama: 'Kepulauan Bangka Belitung', lat: -2.13, lng: 106.11 }, { id: 'LAMPUNG', nama: 'Lampung', lat: -5.43, lng: 105.26 },
  { id: 'BANTEN', nama: 'Banten', lat: -6.12, lng: 106.15 }, { id: 'JKT', nama: 'DKI Jakarta', lat: -6.21, lng: 106.85 },
  { id: 'JABAR', nama: 'Jawa Barat', lat: -6.92, lng: 107.61 },
  { id: 'JATENG-SMG', nama: 'Jawa Tengah (Semarang)', lat: -6.97, lng: 110.42 }, { id: 'JATENG-SKA', nama: 'Jawa Tengah (Surakarta/Klaten)', lat: -7.6, lng: 110.75 },
  { id: 'JATENG-MGL', nama: 'Jawa Tengah (Magelang)', lat: -7.47, lng: 110.22 }, { id: 'JATENG-PWT', nama: 'Jawa Tengah (Banyumas/Cilacap)', lat: -7.43, lng: 109.24 },
  { id: 'DIY-YK', nama: 'DI Yogyakarta - Kota Yogyakarta', lat: -7.8, lng: 110.37 }, { id: 'DIY-SLM', nama: 'DI Yogyakarta - Sleman', lat: -7.72, lng: 110.36 },
  { id: 'DIY-BTL', nama: 'DI Yogyakarta - Bantul', lat: -7.89, lng: 110.33 }, { id: 'DIY-KP', nama: 'DI Yogyakarta - Kulon Progo', lat: -7.86, lng: 110.16 },
  { id: 'DIY-GK', nama: 'DI Yogyakarta - Gunungkidul', lat: -7.96, lng: 110.6 },
  { id: 'JATIM-SBY', nama: 'Jawa Timur (Surabaya)', lat: -7.25, lng: 112.75 }, { id: 'JATIM-MLG', nama: 'Jawa Timur (Malang/Madiun)', lat: -7.7, lng: 112.3 },
  { id: 'BALI', nama: 'Bali', lat: -8.65, lng: 115.22 }, { id: 'NTB', nama: 'Nusa Tenggara Barat', lat: -8.58, lng: 116.12 },
  { id: 'NTT', nama: 'Nusa Tenggara Timur', lat: -10.18, lng: 123.6 }, { id: 'KALBAR', nama: 'Kalimantan Barat', lat: -0.03, lng: 109.33 },
  { id: 'KALTENG', nama: 'Kalimantan Tengah', lat: -2.21, lng: 113.92 }, { id: 'KALSEL', nama: 'Kalimantan Selatan', lat: -3.32, lng: 114.59 },
  { id: 'KALTIM', nama: 'Kalimantan Timur', lat: -0.5, lng: 117.15 }, { id: 'KALTARA', nama: 'Kalimantan Utara', lat: 2.84, lng: 117.37 },
  { id: 'SULUT', nama: 'Sulawesi Utara', lat: 1.47, lng: 124.84 }, { id: 'GORONTALO', nama: 'Gorontalo', lat: 0.54, lng: 123.06 },
  { id: 'SULTENG', nama: 'Sulawesi Tengah', lat: -0.9, lng: 119.87 }, { id: 'SULBAR', nama: 'Sulawesi Barat', lat: -2.68, lng: 118.89 },
  { id: 'SULSEL', nama: 'Sulawesi Selatan', lat: -5.15, lng: 119.43 }, { id: 'SULTRA', nama: 'Sulawesi Tenggara', lat: -3.97, lng: 122.51 },
  { id: 'MALUKU', nama: 'Maluku', lat: -3.7, lng: 128.18 }, { id: 'MALUT', nama: 'Maluku Utara', lat: 0.74, lng: 127.57 },
  { id: 'PAPUA', nama: 'Papua', lat: -2.53, lng: 140.72 }, { id: 'PAPBAR', nama: 'Papua Barat', lat: -0.86, lng: 134.06 },
];

export const WILAYAH_LAIN = { id: 'LAIN', nama: 'Lokasi lain (belum ada di daftar acuan)' };
const BATAS_KM = 450;

// Titik acuan negara (ibu kota/kota besar) untuk pengunjung di luar Indonesia. Prioritas tetap Indonesia: titik terdekat
// menang, jadi pengunjung di Malaysia/Singapura tidak salah dihitung sebagai Riau/Kepri. Negara luas punya beberapa titik.
export const TITIK_NEGARA: TitikWilayah[] = [
  { id: 'NEG-MY', nama: 'Malaysia', lat: 3.14, lng: 101.69 }, { id: 'NEG-MY-E', nama: 'Malaysia (Sabah/Sarawak)', lat: 1.55, lng: 110.35 },
  { id: 'NEG-SG', nama: 'Singapura', lat: 1.35, lng: 103.82 }, { id: 'NEG-BN', nama: 'Brunei Darussalam', lat: 4.89, lng: 114.94 },
  { id: 'NEG-TL', nama: 'Timor Leste', lat: -8.56, lng: 125.57 }, { id: 'NEG-TH', nama: 'Thailand', lat: 13.76, lng: 100.5 },
  { id: 'NEG-VN', nama: 'Vietnam', lat: 21.03, lng: 105.85 }, { id: 'NEG-VN-S', nama: 'Vietnam (Selatan)', lat: 10.82, lng: 106.63 },
  { id: 'NEG-PH', nama: 'Filipina', lat: 14.6, lng: 120.98 }, { id: 'NEG-KH', nama: 'Kamboja', lat: 11.56, lng: 104.92 },
  { id: 'NEG-MM', nama: 'Myanmar', lat: 16.87, lng: 96.2 }, { id: 'NEG-LA', nama: 'Laos', lat: 17.97, lng: 102.6 },
  { id: 'NEG-CN', nama: 'Tiongkok (Timur)', lat: 31.23, lng: 121.47 }, { id: 'NEG-CN-N', nama: 'Tiongkok (Utara)', lat: 39.9, lng: 116.4 },
  { id: 'NEG-CN-S', nama: 'Tiongkok (Selatan)', lat: 23.13, lng: 113.26 }, { id: 'NEG-HK', nama: 'Hong Kong', lat: 22.32, lng: 114.17 },
  { id: 'NEG-TW', nama: 'Taiwan', lat: 25.03, lng: 121.56 }, { id: 'NEG-JP', nama: 'Jepang', lat: 35.68, lng: 139.69 },
  { id: 'NEG-KR', nama: 'Korea Selatan', lat: 37.57, lng: 126.98 }, { id: 'NEG-IN', nama: 'India (Utara)', lat: 28.61, lng: 77.21 },
  { id: 'NEG-IN-S', nama: 'India (Selatan/Barat)', lat: 19.08, lng: 72.88 }, { id: 'NEG-BD', nama: 'Bangladesh', lat: 23.81, lng: 90.41 },
  { id: 'NEG-PK', nama: 'Pakistan', lat: 33.69, lng: 73.06 }, { id: 'NEG-LK', nama: 'Sri Lanka', lat: 6.93, lng: 79.86 },
  { id: 'NEG-SA', nama: 'Arab Saudi', lat: 24.71, lng: 46.68 }, { id: 'NEG-SA-W', nama: 'Arab Saudi (Makkah/Madinah)', lat: 21.42, lng: 39.83 },
  { id: 'NEG-AE', nama: 'Uni Emirat Arab', lat: 25.2, lng: 55.27 }, { id: 'NEG-QA', nama: 'Qatar', lat: 25.29, lng: 51.53 },
  { id: 'NEG-TR', nama: 'Turki', lat: 39.93, lng: 32.86 }, { id: 'NEG-EG', nama: 'Mesir', lat: 30.04, lng: 31.24 },
  { id: 'NEG-IR', nama: 'Iran', lat: 35.69, lng: 51.39 }, { id: 'NEG-IL', nama: 'Israel/Palestina', lat: 31.77, lng: 35.21 },
  { id: 'NEG-AU', nama: 'Australia (Timur)', lat: -33.87, lng: 151.21 }, { id: 'NEG-AU-S', nama: 'Australia (Selatan)', lat: -37.81, lng: 144.96 },
  { id: 'NEG-AU-B', nama: 'Australia (Barat)', lat: -31.95, lng: 115.86 }, { id: 'NEG-AU-N', nama: 'Australia (Utara)', lat: -12.46, lng: 130.84 },
  { id: 'NEG-NZ', nama: 'Selandia Baru', lat: -41.29, lng: 174.78 }, { id: 'NEG-PG', nama: 'Papua Nugini', lat: -9.44, lng: 147.18 },
  { id: 'NEG-UK', nama: 'Inggris Raya', lat: 51.51, lng: -0.13 }, { id: 'NEG-IE', nama: 'Irlandia', lat: 53.35, lng: -6.26 },
  { id: 'NEG-FR', nama: 'Prancis', lat: 48.86, lng: 2.35 }, { id: 'NEG-DE', nama: 'Jerman', lat: 52.52, lng: 13.4 },
  { id: 'NEG-NL', nama: 'Belanda', lat: 52.37, lng: 4.9 }, { id: 'NEG-BE', nama: 'Belgia', lat: 50.85, lng: 4.35 },
  { id: 'NEG-CH', nama: 'Swiss', lat: 46.95, lng: 7.45 }, { id: 'NEG-AT', nama: 'Austria', lat: 48.21, lng: 16.37 },
  { id: 'NEG-IT', nama: 'Italia', lat: 41.9, lng: 12.5 }, { id: 'NEG-ES', nama: 'Spanyol', lat: 40.42, lng: -3.7 },
  { id: 'NEG-PT', nama: 'Portugal', lat: 38.72, lng: -9.14 }, { id: 'NEG-SE', nama: 'Swedia', lat: 59.33, lng: 18.07 },
  { id: 'NEG-NO', nama: 'Norwegia', lat: 59.91, lng: 10.75 }, { id: 'NEG-FI', nama: 'Finlandia', lat: 60.17, lng: 24.94 },
  { id: 'NEG-DK', nama: 'Denmark', lat: 55.68, lng: 12.57 }, { id: 'NEG-PL', nama: 'Polandia', lat: 52.23, lng: 21.01 },
  { id: 'NEG-CZ', nama: 'Ceko', lat: 50.08, lng: 14.44 }, { id: 'NEG-HU', nama: 'Hungaria', lat: 47.5, lng: 19.04 },
  { id: 'NEG-GR', nama: 'Yunani', lat: 37.98, lng: 23.73 }, { id: 'NEG-RO', nama: 'Rumania', lat: 44.43, lng: 26.1 },
  { id: 'NEG-UA', nama: 'Ukraina', lat: 50.45, lng: 30.52 }, { id: 'NEG-RU', nama: 'Rusia (Barat)', lat: 55.76, lng: 37.62 },
  { id: 'NEG-RU-T', nama: 'Rusia (Siberia)', lat: 55.03, lng: 82.92 }, { id: 'NEG-KZ', nama: 'Kazakhstan', lat: 51.17, lng: 71.43 },
  { id: 'NEG-UZ', nama: 'Uzbekistan', lat: 41.3, lng: 69.24 },
  { id: 'NEG-US', nama: 'Amerika Serikat (Timur)', lat: 38.91, lng: -77.04 }, { id: 'NEG-US-C', nama: 'Amerika Serikat (Tengah)', lat: 41.88, lng: -87.63 },
  { id: 'NEG-US-W', nama: 'Amerika Serikat (Barat)', lat: 37.77, lng: -122.42 }, { id: 'NEG-US-S', nama: 'Amerika Serikat (Selatan)', lat: 29.76, lng: -95.37 },
  { id: 'NEG-US-H', nama: 'Hawaii', lat: 21.31, lng: -157.86 }, { id: 'NEG-CA', nama: 'Kanada (Timur)', lat: 43.65, lng: -79.38 },
  { id: 'NEG-CA-W', nama: 'Kanada (Barat)', lat: 49.28, lng: -123.12 }, { id: 'NEG-MX', nama: 'Meksiko', lat: 19.43, lng: -99.13 },
  { id: 'NEG-BR', nama: 'Brasil', lat: -23.55, lng: -46.63 }, { id: 'NEG-BR-N', nama: 'Brasil (Utara)', lat: -3.12, lng: -60.02 },
  { id: 'NEG-AR', nama: 'Argentina', lat: -34.6, lng: -58.38 }, { id: 'NEG-CL', nama: 'Chili', lat: -33.45, lng: -70.67 },
  { id: 'NEG-CO', nama: 'Kolombia', lat: 4.71, lng: -74.07 }, { id: 'NEG-PE', nama: 'Peru', lat: -12.05, lng: -77.04 },
  { id: 'NEG-ZA', nama: 'Afrika Selatan', lat: -26.2, lng: 28.05 }, { id: 'NEG-NG', nama: 'Nigeria', lat: 6.52, lng: 3.38 },
  { id: 'NEG-KE', nama: 'Kenya', lat: -1.29, lng: 36.82 }, { id: 'NEG-MA', nama: 'Maroko', lat: 33.57, lng: -7.59 },
  { id: 'NEG-ET', nama: 'Ethiopia', lat: 9.03, lng: 38.74 }, { id: 'NEG-GH', nama: 'Ghana', lat: 5.6, lng: -0.19 },
  { id: 'NEG-DZ', nama: 'Aljazair', lat: 36.75, lng: 3.06 }, { id: 'NEG-TZ', nama: 'Tanzania', lat: -6.79, lng: 39.21 },
];

const BATAS_NEGARA_KM = 1500;
const SEMUA_TITIK: { t: TitikWilayah; batas: number }[] = [
  ...TITIK_WILAYAH.map((t) => ({ t, batas: BATAS_KM })), ...TITIK_NEGARA.map((t) => ({ t, batas: BATAS_NEGARA_KM })),
];
/** Koordinat acuan sebuah id wilayah/negara (untuk peta). null bila id tidak dikenal. */
export const titikDariId = (id: string): TitikWilayah | null => SEMUA_TITIK.find((x) => x.t.id === id)?.t || null;

export const jarakKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): number => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
};

export function wilayahTerdekat(lat: number, lng: number): { id: string; nama: string; jarakKm: number } {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { ...WILAYAH_LAIN, jarakKm: 0 };
  let terbaik = SEMUA_TITIK[0], jarak = Infinity;
  for (const x of SEMUA_TITIK) { const d = jarakKm({ lat, lng }, x.t); if (d < jarak) { jarak = d; terbaik = x; } }
  return jarak > terbaik.batas ? { ...WILAYAH_LAIN, jarakKm: jarak } : { id: terbaik.t.id, nama: terbaik.t.nama, jarakKm: jarak };
}

export const namaWilayahDariId = (id: string): string => (id === WILAYAH_LAIN.id ? WILAYAH_LAIN.nama : titikDariId(id)?.nama || id);
/** Pembulatan ~1 km (2 desimal) agar posisi pemilih tidak disimpan setajam GPS aslinya. */
export const bulatkanKoordinat = (n: number): number => Math.round(n * 100) / 100;
