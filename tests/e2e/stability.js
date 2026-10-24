// Uji stabilitas Tahap 3 di browser nyata: kebocoran listener saat logout, logout otomatis (multi-aktivitas), kiosk, ChunkLoadError.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const ONLY = (process.env.ONLY || 'S1,S2,S3,S4,S5,S6').split(',');
const results = [];
const step = async (name, fn) => {
  if (!ONLY.some(p => name.startsWith(p))) return;
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); }
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const login = async (page, key) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${key}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
  };

  // ---------- S1: kebocoran listener Firestore setelah logout ----------
  await step('S1 logout dari panel admin tidak meninggalkan listener yang error (permission-denied)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const leaks = [];
    let loggedOut = false;
    page.on('console', (m) => {
      if (loggedOut && /Missing or insufficient permissions|permission-denied|Uncaught Error in snapshot listener/i.test(m.text())) leaks.push(m.text().slice(0, 140));
    });
    await login(page, 'master');
    await page.goto(BASE + '/admin');
    await page.waitForTimeout(3000);
    loggedOut = true;
    await page.locator('.admin-mobile-header button').first().click();   // buka sidebar (hamburger)
    await page.getByRole('button', { name: /Logout/ }).first().click();
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await page.waitForTimeout(4000);
    await ctx.close();
    if (leaks.length) throw new Error(`${leaks.length} error listener setelah logout, mis.: ${leaks[0]}`);
    return 'tidak ada error listener setelah logout';
  });

  // ---------- S2/S3/S4: logout otomatis dengan jam palsu ----------
  const withClock = async (fn) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.clock.install();
    try { return await fn(page, ctx); } finally { await ctx.close(); }
  };
  await step('S2 diam 16 menit -> logout otomatis + pesan di halaman login (bukan alert)', () => withClock(async (page) => {
    let dialogs = 0; page.on('dialog', (d) => { dialogs++; d.accept(); });
    await login(page, 'v1');
    await page.goto(BASE + '/admin/dashboard-pemilih');
    await page.waitForTimeout(1500);
    await page.clock.fastForward('16:00');
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await page.getByTestId('login-notice').waitFor();
    if (dialogs) throw new Error('masih memakai alert()');
  }));
  await step('S3 aktivitas di menit ke-10 menunda logout (16 menit tidak logout, 26 menit logout)', () => withClock(async (page) => {
    await login(page, 'v1');
    await page.goto(BASE + '/admin/dashboard-pemilih');
    await page.waitForTimeout(1500);
    await page.clock.fastForward('10:00');
    await page.mouse.move(120, 140); await page.mouse.move(200, 220);   // aktivitas pengguna
    await page.clock.fastForward('06:00');
    await page.waitForTimeout(800);
    if (/\/login/.test(page.url())) throw new Error('keluar padahal ada aktivitas 6 menit lalu');
    await page.clock.fastForward('10:00');
    await page.waitForURL(/\/login/, { timeout: 15000 });
  }));
  await step('S4 aktivitas SENTUH/SCROLL (tanpa mouse/keyboard) juga dihitung', () => withClock(async (page) => {
    await login(page, 'v1');
    await page.goto(BASE + '/admin/dashboard-pemilih');
    await page.waitForTimeout(1500);
    await page.clock.fastForward('12:00');
    await page.evaluate(() => { window.dispatchEvent(new Event('touchstart')); document.dispatchEvent(new Event('scroll')); window.scrollBy(0, 50); });
    await page.clock.fastForward('06:00');
    await page.waitForTimeout(800);
    if (/\/login/.test(page.url())) throw new Error('sentuhan/scroll tidak dihitung sebagai aktivitas');
  }));
  await step('S5 layar kiosk/bilik (/voting, /evoting) TIDAK di-logout otomatis', () => withClock(async (page) => {
    await login(page, 'v1');
    await page.goto(BASE + '/voting/tidak-ada');
    await page.waitForTimeout(1500);
    await page.clock.fastForward('20:00');
    await page.waitForTimeout(1000);
    if (/\/login/.test(page.url())) throw new Error('kiosk ikut ter-logout');
  }));

  // ---------- S6: ChunkLoadError ----------
  await step('S6 chunk gagal dimuat (deploy baru) -> layar pemulihan, bukan layar putih; reload manual pulih', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    await page.waitForTimeout(3000);
    let blocked = 0;
    // Vite: aset ber-hash ada di /assets/. Blokir semua JS kecuali berkas utama (yang dirujuk index.html), meniru deploy baru yang
    // menghapus potongan kode lama. Perilaku yang diharapkan: SATU reload otomatis (vite:preloadError), lalu layar pemulihan.
    const mainSrc = await page.evaluate(() => document.querySelector('script[type=module][src]').src);
    const chunkRe = /\/assets\/[^/]+\.js(\?.*)?$/;
    const blocker = (route) => { if (route.request().url() === mainSrc) route.continue(); else { blocked++; route.abort(); } };
    await page.route(chunkRe, blocker);
    let navs = 0;
    page.on('framenavigated', (fr) => { if (fr === page.mainFrame()) navs++; });
    await page.locator('nav a[href="/berita"], a[href="/berita"]').first().click();
    await page.getByTestId('error-boundary').waitFor({ timeout: 20000 });
    const text = await page.getByTestId('error-boundary').innerText();
    if (!/Versi terbaru situs tersedia|kesalahan/.test(text)) throw new Error('teks fallback tak sesuai: ' + text.slice(0, 80));
    await page.unroute(chunkRe, blocker);
    const autoReloads = navs;
    await page.getByRole('button', { name: 'Muat Ulang Halaman' }).click();
    await page.waitForTimeout(3500);
    if (await page.getByTestId('error-boundary').count()) throw new Error('masih error setelah reload manual');
    const kids = await page.evaluate(() => document.getElementById('root').children.length);
    await ctx.close();
    if (autoReloads > 2) throw new Error('reload otomatis lebih dari sekali (loop?): ' + autoReloads + ' navigasi');
    return `chunk diblokir ${blocked}x; navigasi sebelum pemulihan ${autoReloads}; setelah muat ulang halaman normal (root=${kids})`;
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter(r => r.includes(' ok ')).length} ok, ${results.filter(r => r.includes('FAIL')).length} gagal`);
  await browser.close();
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
