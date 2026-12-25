// Satu cara mengunduh CSV untuk seluruh situs: setiap sel dikutip (kutip di dalam digandakan), sel yang bisa dibaca Excel
// sebagai rumus diberi apostrof, dan berkas dibuat lewat Blob (data: URI terpotong pada karakter '#').
import { csvCell } from './dptTools';

const ANGKA = /^-?\d+([.,]\d+)?$/; // angka (termasuk negatif) tidak boleh berubah jadi teks

const sel = (v: unknown): string =>
  typeof v === 'number' || (typeof v === 'string' && ANGKA.test(v)) ? `"${v}"` : csvCell(v);

export const buatCsv = (baris: unknown[][]): string => baris.map((r) => r.map(sel).join(',')).join('\r\n');

export const unduhCsv = (nama: string, baris: unknown[][]): void => {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + buatCsv(baris)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
