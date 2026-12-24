// Judul, deskripsi, dan canonical per halaman untuk SPA. Tanpa ini semua rute memakai <title>/<canonical> dari index.html
// (canonical "/" di semua halaman membuat Google menganggap semua halaman = beranda).
export const SITE_ORIGIN = 'https://bem-poltek.web.app';
export const SITE_NAME = 'BEM Poltek Nuklir';

const clip = (s: string, n: number): string => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};

const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string): void => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
};

export interface PageMeta { title: string; description?: string; path?: string; image?: string }

export function setPageMeta({ title, description, path, image }: PageMeta): void {
  if (typeof document === 'undefined') return;
  const full = title === SITE_NAME || title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  document.title = full;
  setMeta('meta[property="og:title"]', 'property', 'og:title', full);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', full);
  if (description) {
    const d = clip(description, 160);
    setMeta('meta[name="description"]', 'name', 'description', d);
    setMeta('meta[property="og:description"]', 'property', 'og:description', d);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', d);
  }
  if (image && /^https:\/\//.test(image)) {
    setMeta('meta[property="og:image"]', 'property', 'og:image', image);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', image);
  }
  const p = path === undefined ? window.location.pathname : path;
  const url = `${SITE_ORIGIN}${p === '/' ? '/' : p.replace(/\/+$/, '')}`;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
  link.href = url;
  setMeta('meta[property="og:url"]', 'property', 'og:url', url);
}

// Halaman publik tanpa pengatur judul sendiri. (Halaman yang memasang judulnya sendiri: Cara Memilih, Direktori, Profil
// Organisasi, Detail Publikasi.)
export const ROUTE_META: Record<string, PageMeta> = {
  '/': { title: 'BEM Poltek Nuklir — Badan Eksekutif Mahasiswa Politeknik Teknologi Nuklir Indonesia', description: 'Situs resmi BEM Poltek Nuklir (Yogyakarta): berita, pengumuman, layanan mahasiswa, e-voting pemilihan, dan repositori karya ilmiah mahasiswa.' },
  '/tentang': { title: 'Tentang Kami', description: 'Visi, misi, dan profil BEM Politeknik Teknologi Nuklir Indonesia (Poltek Nuklir), Yogyakarta.' },
  '/struktur': { title: 'Struktur Organisasi', description: 'Struktur kabinet dan pengurus BEM Politeknik Teknologi Nuklir Indonesia.' },
  '/layanan': { title: 'Layanan Mahasiswa', description: 'Layanan BEM Poltek Nuklir untuk mahasiswa: pengajuan, peminjaman, aspirasi, dan administrasi kegiatan.' },
  '/berita': { title: 'Berita', description: 'Berita dan kabar terbaru kegiatan BEM dan kampus Politeknik Teknologi Nuklir Indonesia.' },
  '/pengumuman': { title: 'Pengumuman', description: 'Pengumuman resmi BEM dan kampus Politeknik Teknologi Nuklir Indonesia.' },
  '/dokumen': { title: 'Dokumen', description: 'Dokumen publik BEM Politeknik Teknologi Nuklir Indonesia: peraturan, panduan, dan arsip kegiatan.' },
  '/kalender': { title: 'Kalender Kegiatan', description: 'Kalender kegiatan dan agenda BEM Politeknik Teknologi Nuklir Indonesia.' },
  '/publikasi': { title: 'Repositori Karya Mahasiswa', description: 'Repositori karya ilmiah mahasiswa Politeknik Teknologi Nuklir Indonesia: jurnal, karya tulis, dan penelitian yang dapat dibaca terbuka.' },
  '/publikasi/panduan': { title: 'Panduan Publikasi Karya', description: 'Panduan mengunggah karya ilmiah ke repositori mahasiswa Politeknik Teknologi Nuklir Indonesia.' },
  '/publikasi/kebijakan': { title: 'Kebijakan Publikasi', description: 'Kebijakan akses terbuka dan embargo repositori karya mahasiswa Politeknik Teknologi Nuklir Indonesia.' },
  '/publikasi/bantuan': { title: 'Pusat Bantuan Publikasi', description: 'Pertanyaan yang sering diajukan seputar repositori karya mahasiswa Politeknik Teknologi Nuklir Indonesia.' },
  '/kebijakan-privasi': { title: 'Kebijakan Privasi', description: 'Data apa yang disimpan portal BEM Poltek Nuklir, untuk apa, dan cara meminta koreksi atau penghapusan data Anda.' },
  '/terms': { title: 'Syarat & Ketentuan', description: 'Syarat dan ketentuan penggunaan portal BEM Poltek Nuklir.' },
  '/keterbukaan-informasi/anggaran': { title: 'Transparansi Anggaran', description: 'Keterbukaan informasi anggaran BEM Politeknik Teknologi Nuklir Indonesia.' },
  '/keterbukaan-informasi/program-kerja': { title: 'Program Kerja', description: 'Daftar dan status program kerja BEM dan organisasi mahasiswa Politeknik Teknologi Nuklir Indonesia.' },
  '/keterbukaan-informasi/inventaris': { title: 'Inventaris Aset', description: 'Daftar inventaris aset BEM Politeknik Teknologi Nuklir Indonesia.' },
  '/keterbukaan-informasi/risalah-rapat': { title: 'Risalah Rapat', description: 'Risalah rapat BEM Politeknik Teknologi Nuklir Indonesia yang dibuka untuk umum.' },
  '/login': { title: 'Masuk', description: 'Masuk ke portal BEM Poltek Nuklir untuk layanan mahasiswa, e-voting, dan repositori karya.' },
  '/register': { title: 'Daftar Akun', description: 'Buat akun mahasiswa Politeknik Teknologi Nuklir Indonesia untuk memakai layanan portal BEM.' },
  '/forgot-password': { title: 'Lupa Kata Sandi', description: 'Atur ulang kata sandi akun portal BEM Poltek Nuklir lewat email.' },
  '/publikasi/kontak': { title: 'Kontak Publikasi', description: 'Hubungi pengelola repositori karya mahasiswa Politeknik Teknologi Nuklir Indonesia.' },
};
