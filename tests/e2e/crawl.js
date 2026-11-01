// Penjelajah semua rute: login sebagai master (hasil seed), buka setiap halaman publik & admin, lalu catat
//  - pelanggaran CSP (event securitypolicyviolation + pesan konsol "Refused to ...")
//  - error halaman (pageerror) dan layar putih (#root kosong)
//  - tangkapan layar ke OUT/<rute>.png  (dibandingkan antar-build dengan shotdiff.js)
// Pakai:  OUT=shots_a node e2e/crawl.js        ROUTES=/,/berita (opsional: batasi rute)
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:5055';
const OUT = path.resolve(process.env.OUT || 'shots_crawl');
const { password } = require('./uids.json');

const PUBLIC = ['/', '/struktur', '/layanan', '/berita', '/pengumuman', '/dokumen', '/tentang', '/kalender',
  '/publikasi', '/publikasi/bantuan', '/publikasi/panduan', '/publikasi/kebijakan', '/publikasi/kontak', '/publikasi/status/tidak-ada',
  '/pinjam-sc', '/pinjam-sc/sukses', '/pinjam-sc/kelola', '/pinjam-sc/absensi',
  '/keterbukaan-informasi/anggaran', '/keterbukaan-informasi/program-kerja', '/keterbukaan-informasi/inventaris', '/keterbukaan-informasi/risalah-rapat',
  '/login', '/register', '/forgot-password', '/direktori', '/cara-memilih', '/layanan/berkaskm', '/layanan/berkaskm/ajukan', '/layanan/berkaskm/lacak',
  '/voting/tidak-ada', '/evoting/tidak-ada/registrasi', '/evoting/tidak-ada/bilik-login', '/auth/action', '/terms', '/halaman-tidak-ada'];
const ADMIN = ['', '/profil', '/histori', '/kelola-admin', '/verifikasi-pengguna', '/manajemen-pengguna', '/struktur', '/dokumen', '/layanan', '/kelola-berita', '/kelola-tentang',
  '/kelola-beranda', '/manajemen-voting', '/organisasi', '/berkas', '/kelola-form-berkas', '/anggaran', '/proker', '/risalah-rapat', '/aset-bem',
  '/kelola-penanggalan', '/peminjaman-sc', '/kelola-publikasi', '/publikasi/submit', '/publikasi/riwayat', '/settings', '/kelola-publikasi-info',
  '/pengumuman', '/konfigurasi-sistem', '/perencanaan-rkt', '/perencanaan-rkt/input-program', '/verifikasi-rkt', '/config-sistem', '/program-divisi',
  '/verifikasi-internal', '/verifikasi-eksternal', '/pengajuan-surat', '/konfigurasi-wa', '/pemilihan', '/request-pemilihan', '/dashboard-pemilih',
  '/hasil-pemilihan', '/evoting/tidak-ada/ringkasan', '/evoting/tidak-ada/pengaturan', '/evoting/tidak-ada/kandidat', '/evoting/tidak-ada/pemilih'].map(r => '/admin' + r);
const only = process.env.ROUTES ? process.env.ROUTES.split(',') : null;
const ROUTES = [...PUBLIC, ...ADMIN].filter(r => !only || only.includes(r));
const slug = (r) => (r === '/' ? 'root' : r.replace(/^\//, '').replace(/[^\w-]+/g, '_'));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: Number((process.env.VIEWPORT || '1280x900').split('x')[0]), height: Number((process.env.VIEWPORT || '1280x900').split('x')[1]) }, hasTouch: !!process.env.VIEWPORT, reducedMotion: 'reduce', locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  await ctx.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI} ${(e.sample || '').slice(0, 60)}`));
  });

  const login = async () => {
    const page = await ctx.newPage();
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${process.env.AS || 'master'}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    return page;
  };
  // Login memakai persistensi SESI (per-tab): rute /admin dibuka di SATU tab yang sudah login, rute publik di tab baru.
  let authPage = null;

  const rows = [];
  for (const route of ROUTES) {
    const needsLogin = route.startsWith('/admin');
    if (needsLogin && !authPage) authPage = await login();
    const page = needsLogin ? authPage : await ctx.newPage();
    const errs = [], csp = new Set(), perms = [];
    const onErr = (e) => errs.push(String(e.message).slice(0, 140));
    const onCon = (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text())) csp.add(m.text().replace(/\s+/g, ' ').slice(0, 170));
      else if (m.type() === 'error' && /Missing or insufficient permissions|permission-denied/i.test(m.text())) perms.push(m.text().slice(0, 140));
    };
    page.on('pageerror', onErr); page.on('console', onCon);
    let note = '', metrics = {};
    try {
      await page.goto(BASE + route, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(4000);
      (await page.evaluate(() => window.__csp || [])).forEach((v) => csp.add(v));
      const kids = await page.evaluate(() => document.getElementById('root')?.children.length ?? -1);
      if (kids < 1) note = 'LAYAR PUTIH';
      metrics = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const txt = document.body.innerText || '';
        const sm = txt.match(/[^\n]*(memuat|menginisialisasi|loading)[^\n]*/i);
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        return {
          overflow: document.documentElement.scrollWidth - vw,
          brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith('data:')).map((i) => i.src.slice(-50)),
          stuck: sm ? sm[0].trim().slice(0, 50) : '',
          tiny: [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select')].filter((e) => vis(e) && (e.getBoundingClientRect().height < 30 || e.getBoundingClientRect().width < 30)).length,
          noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
          iconBtnNoLabel: [...document.querySelectorAll('button')].filter((b) => vis(b) && !(b.innerText || '').trim() && !b.getAttribute('aria-label') && !b.getAttribute('title')).length,
        };
      });
      await page.screenshot({ path: path.join(OUT, slug(route) + '.png'), animations: 'disabled', caret: 'hide' });
    } catch (e) { note = 'ERR ' + String(e.message).slice(0, 80); }
    rows.push({ route, csp: [...csp], errs, perms, note, metrics, finalUrl: page.url().replace(BASE, '') });
    page.off('pageerror', onErr); page.off('console', onCon);
    if (!needsLogin) await page.close();
  }

  let bad = 0;
  for (const r of rows) {
    const m = r.metrics || {};
    const warn = [m.overflow > 1 ? `OVERFLOW+${m.overflow}px` : '', m.brokenImgs?.length ? `gambar-rusak:${m.brokenImgs.length}` : '', m.stuck ? `teks-memuat:"${m.stuck}"` : '', m.tiny > 0 ? `target-kecil:${m.tiny}` : '', m.iconBtnNoLabel > 0 ? `tombol-ikon-tanpa-label:${m.iconBtnNoLabel}` : '', m.noAlt > 0 ? `img-tanpa-alt:${m.noAlt}` : ''].filter(Boolean).join(' ');
    r.warn = warn + (r.perms && r.perms.length ? (warn ? ' ' : '') + `IZIN-DITOLAK:${r.perms.length}` : '');
    const flag = r.note || r.csp.length || r.errs.length;
    if (flag) bad++;
    const redirect = r.finalUrl !== r.route && r.finalUrl.split('?')[0] !== r.route ? `  -> ${r.finalUrl}` : '';
    console.log(`${flag ? 'XX' : 'ok'}  ${r.route}${redirect}${r.note ? '  [' + r.note + ']' : ''}${r.csp.length ? `  CSP x${r.csp.length}: ${r.csp[0]}` : ''}${r.errs.length ? `  err: ${r.errs[0]}` : ''}${r.warn ? '  ! ' + r.warn : ''}`);
  }
  console.log(`\n${rows.length} rute, ${bad} bermasalah, tangkapan di ${OUT}`);
  fs.writeFileSync(path.join(OUT, '_report.json'), JSON.stringify(rows, null, 2));
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
