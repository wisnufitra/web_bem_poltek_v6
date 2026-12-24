// Gambar berita lama disimpan langsung di dokumen Firestore sebagai data-URL base64 (sampai ±1 MB per berita, mendekati batas 1 MiB).
// Berita baru sudah diunggah ke Drive. Helper ini memindahkan sisa gambar lama ke Drive dan memperkecil ukuran kartu.

export const isDataImage = (v: unknown): v is string => typeof v === 'string' && v.startsWith('data:image/');

/** Jumlah gambar base64 dalam satu daftar gambar berita. */
export const countDataImages = (list: unknown): number => (Array.isArray(list) ? list.filter(isDataImage).length : 0);

/** Perkiraan ukuran (byte) gambar base64 pada daftar. */
export const dataImageBytes = (list: unknown): number =>
  Array.isArray(list) ? list.filter(isDataImage).reduce((n, s) => n + s.length, 0) : 0;

/** data:image/jpeg;base64,... -> Blob (tanpa fetch, supaya CSP connect-src tidak ikut campur). */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body = ''] = dataUrl.split(',');
  const mime = (/data:([^;]+)/.exec(head) || [])[1] || 'image/jpeg';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Gambar Drive disimpan dengan `sz=w1920`; kartu hanya ±360 px. Perkecil permintaannya (tanpa menyentuh data tersimpan).
 * Hanya mengubah thumbnail Drive; URL lain dikembalikan apa adanya.
 */
export function cardImage(url: string | undefined, width = 640): string {
  if (!url || typeof url !== 'string') return url || '';
  if (!/^https:\/\/drive\.google\.com\/thumbnail\?/.test(url)) return url;
  return /([?&])sz=w\d+/.test(url) ? url.replace(/([?&])sz=w\d+/, `$1sz=w${width}`) : `${url}&sz=w${width}`;
}
