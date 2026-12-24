// Penjelajah tata letak HP dengan EMULASI PERANGKAT SUNGGUHAN (isMobile): mendeteksi halaman yang membuat peramban HP
// melebarkan "layout viewport" (innerWidth > lebar layar), sehingga bilah menu yang menempel di tepi ikut bergeser keluar layar
// (gejala: tombol hamburger hilang). Juga mendeteksi elemen yang melewati tepi layar tetapi DIPOTONG pembungkus overflow hidden
// (tidak terukur oleh scrollWidth biasa) dan hamburger yang tidak terlihat penuh.
// Perlu data kaya: jalankan `node e2e/seed.js && node e2e/seed-organisasi.js && node e2e/seed-rich.js` sebelum ini.
// Pakai: WIDTHS=320,390 AS=master node e2e/crawl-mobile.js     (ROUTES=/a,/b untuk membatasi; AS=tamu untuk tanpa login)
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const WIDTHS = (process.env.WIDTHS || '320,390').split(',').map(Number);
const AS = process.env.AS || 'master';

const PUBLIC = ['/', '/struktur', '/layanan', '/berita', '/pengumuman', '/dokumen', '/tentang', '/kalender', '/publikasi', '/publikasi/bantuan', '/publikasi/panduan',
  '/publikasi/kebijakan', '/publikasi/kontak', '/pinjam-sc', '/keterbukaan-informasi/anggaran', '/keterbukaan-informasi/program-kerja',
  '/keterbukaan-informasi/inventaris', '/keterbukaan-informasi/risalah-rapat', '/login', '/register', '/forgot-password', '/direktori', '/organisasi/hima_elins',
  '/organisasi/hima_tekim', '/organisasi/ukm_kerohanian', '/cara-memilih', '/layanan/berkaskm', '/terms'];
const ADMIN = ['', '/profil', '/histori', '/manajemen-pengguna', '/struktur', '/dokumen', '/layanan', '/kelola-berita', '/kelola-tentang', '/kelola-beranda',
  '/manajemen-voting', '/organisasi', '/berkas', '/anggaran', '/proker', '/risalah-rapat', '/aset-bem', '/kelola-penanggalan', '/peminjaman-sc', '/kelola-publikasi',
  '/publikasi/submit', '/publikasi/riwayat', '/settings', '/pengumuman', '/konfigurasi-sistem', '/perencanaan-rkt', '/perencanaan-rkt/input-program', '/verifikasi-rkt',
  '/config-sistem', '/program-divisi', '/verifikasi-internal', '/verifikasi-eksternal', '/pengajuan-surat', '/konfigurasi-wa', '/pemilihan', '/request-pemilihan',
  '/dashboard-pemilih', '/hasil-pemilihan', '/profil-organisasi'].map((r) => '/admin' + r);
const only = process.env.ROUTES ? process.env.ROUTES.split(',') : null;
const ROUTES = (AS === 'tamu' ? PUBLIC : [...PUBLIC, ...ADMIN]).filter((r) => !only || only.includes(r));

// Dijalankan di dalam halaman: kembalikan ringkasan masalah tata letak untuk lebar layar `w`.
const probe = (w) => {
  const clippedBy = (el) => {
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(hidden|clip)/.test(cs.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= w + 1) return p; }
      if (/(auto|scroll)/.test(cs.overflowX)) return p; // gulir horizontal disengaja
    }
    return null;
  };
  const inFixedChrome = (el) => !!el.closest('.main-navbar, .mobile-menu-container, .admin-sidebar, [role=dialog], .toast, [class*=toast], [class*=Toast], [class*=ambient]');
  const out = { innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, wide: [], clipped: [] };
  const hb = document.querySelector('.mobile-hamburger');
  if (hb) { const b = hb.getBoundingClientRect(); out.hamburgerVisible = b.left >= 0 && b.right <= w + 0.5 && b.width > 0; }
  const seen = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (inFixedChrome(el)) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.right <= w + 2) return;
    const clip = clippedBy(el);
    const key = `${el.tagName}.${String(el.className).slice(0, 30)}`;
    if (seen.has(key)) return;
    seen.add(key);
    const rec = { el: key, right: Math.round(b.right), width: Math.round(b.width) };
    if (clip) { if (/(hidden|clip)/.test(getComputedStyle(clip).overflowX)) out.clipped.push(rec); } else out.wide.push(rec);
  });
  out.wide = out.wide.slice(0, 5); out.clipped = out.clipped.slice(0, 5);
  return out;
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  let problems = 0;
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    if (AS !== 'tamu') {
      await p.goto(BASE + '/login');
      await p.fill('input[type=email]', `${AS}@e2e.test`); await p.fill('input[type=password]', password); await p.click('button[type=submit]');
      await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
    }
    console.log(`\n=== lebar ${width}px, peran ${AS}`);
    for (const r of ROUTES) {
      try {
        await p.goto(BASE + r, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await p.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
        await p.waitForTimeout(1200);
        const res = await p.evaluate(probe, width);
        const flags = [];
        if (res.innerWidth > width + 1) flags.push(`LAYOUT-MELEBAR(${res.innerWidth}px)`);
        if (res.hamburgerVisible === false) flags.push('HAMBURGER-HILANG');
        if (res.wide.length) flags.push('MELUAP:' + res.wide.map((x) => `${x.el}@${x.right}`).join(','));
        if (res.clipped.length) flags.push('TERPOTONG:' + res.clipped.map((x) => `${x.el}@${x.right}`).join(','));
        if (flags.length) { problems++; console.log(`!! ${r}  ${flags.join('  ')}`); }
      } catch (e) { problems++; console.log(`GAGAL ${r}: ${String(e.message).slice(0, 80)}`); }
    }
    await ctx.close();
  }
  console.log(`\n${problems} halaman bermasalah dari ${ROUTES.length * WIDTHS.length} pemeriksaan`);
  await browser.close();
  process.exit(problems ? 1 : 0);
})().catch((e) => { console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
