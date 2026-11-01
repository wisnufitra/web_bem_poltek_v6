// Uji e2e dwibahasa untuk area setelah login: sidebar, judul header, halaman pemilih, Profil, Karya Saya.
// Fokus: bahasa Inggris tampil, ganti bahasa tidak merusak halaman, tidak ada luapan di HP, pencarian menu mengikuti bahasa tampil.
// Prasyarat: emulator Auth+Firestore, server statis, `npm run e2e:seed`.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const open = async (lang, viewport = { width: 1366, height: 900 }) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport });
    if (lang) await ctx.addInitScript((l) => { try { localStorage.setItem('bem:lang', l); } catch (e) { /* abaikan */ } }, lang);
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 160)));
    return { ctx, p, errors };
  };
  const login = async (page, key) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${key}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
  };
  const openMenu = async (p) => { await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450); };
  const title = async (p) => { await p.locator('[data-testid=admin-page-title]').waitFor({ timeout: 20000 }); return (await p.locator('[data-testid=admin-page-title]').innerText()).trim(); };

  await step('P1 mahasiswa (Inggris): sidebar, judul header, dan portal pemilihan berbahasa Inggris', async () => {
    const { ctx, p, errors } = await open('en');
    await login(p, 'v1');
    await p.goto(BASE + '/admin/pemilihan');
    const t1 = await title(p);
    await p.getByText('Official Election Portal').first().waitFor({ timeout: 20000 });
    await openMenu(p);
    const groups = await p.locator('.admin-nav-group-label').allInnerTexts();
    const links = await p.locator('.admin-nav-link').allInnerTexts();
    await p.screenshot({ path: __dirname + '/panel_en_mahasiswa.png' });
    await ctx.close();
    if (t1 !== 'Elections') throw new Error('judul header: ' + t1);
    if (!groups.some((g) => g === 'E-Voting Portal')) throw new Error('grup: ' + groups.join(' | '));
    for (const need of ['Elections', 'My Booth', 'Election Results', 'My Profile']) if (!links.some((l) => l.trim() === need)) throw new Error(`menu "${need}" tidak ada: ` + links.join(' | '));
    if (errors.length) throw new Error('galat halaman: ' + errors[0]);
  });

  await step('P2 ganti ke Indonesia di halaman yang sama: judul header, menu, dan portal ikut berganti tanpa muat ulang', async () => {
    const { ctx, p, errors } = await open('en');
    await login(p, 'v1');
    await p.goto(BASE + '/admin/pemilihan');
    await title(p);
    await p.getByText('Official Election Portal').first().waitFor({ timeout: 20000 });
    await p.locator('.desktop-menu .lang-btn[lang=id]').click(); await p.waitForTimeout(500);
    const t2 = await title(p);
    const hasId = await p.getByText('Portal Pemilihan Resmi').count();
    await openMenu(p);
    const links = await p.locator('.admin-nav-link').allInnerTexts();
    await ctx.close();
    if (t2 !== 'Daftar Pemilihan') throw new Error('judul header: ' + t2);
    if (hasId < 1) throw new Error('judul portal tidak berganti');
    if (!links.some((l) => l.trim() === 'Bilik Saya')) throw new Error('menu Indonesia: ' + links.join(' | '));
    if (errors.length) throw new Error('galat halaman: ' + errors[0]);
  });

  await step('P3 halaman pemilih lain dan Profil (Inggris): Bilik Utama Saya, Hasil, Profil tanpa galat', async () => {
    const { ctx, p, errors } = await open('en');
    await login(p, 'v1');
    const seen = [];
    for (const [route, expectTitle, expectBody] of [
      ['/admin/dashboard-pemilih', 'My Booth', 'My Voter Dashboard'],
      ['/admin/hasil-pemilihan', 'Election Results', null],
      ['/admin/profil', 'My Profile', null],
    ]) {
      await p.goto(BASE + route);
      const t = await title(p);
      if (t !== expectTitle) throw new Error(`${route}: judul "${t}" (harus "${expectTitle}")`);
      if (expectBody) await p.getByText(expectBody).first().waitFor({ timeout: 20000 });
      await p.waitForTimeout(800);
      seen.push(route.split('/').pop());
    }
    await ctx.close();
    if (errors.length) throw new Error('galat halaman: ' + errors[0]);
    return seen.join(', ');
  });

  await step('P4 HP 320px (Inggris): halaman pemilih, Profil, Karya Saya, dan laci menu tanpa luapan', async () => {
    const { ctx, p } = await open('en', { width: 320, height: 640 });
    await login(p, 'v1');
    const worst = [];
    for (const route of ['/admin/pemilihan', '/admin/dashboard-pemilih', '/admin/hasil-pemilihan', '/admin/profil', '/admin/publikasi/riwayat', '/admin/publikasi/submit']) {
      await p.goto(BASE + route);
      await title(p); await p.waitForTimeout(1200);
      const over = await overflow(p);
      if (over > 1) worst.push(`${route} ${over}px`);
    }
    await p.goto(BASE + '/admin/pemilihan'); await title(p);
    await openMenu(p);
    const overMenu = await overflow(p);
    const sideW = await p.locator('.admin-sidebar').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    const clipped = await p.locator('.admin-nav-link').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    await p.screenshot({ path: __dirname + '/panel_en_hp.png' });
    await ctx.close();
    if (worst.length) throw new Error('meluap: ' + worst.join(', '));
    if (overMenu > 1 || sideW > 320) throw new Error(`laci menu: luapan=${overMenu} lebar=${sideW}`);
    if (clipped) throw new Error(clipped + ' tautan menu terpotong');
  });

  await step('P5 master (Inggris): menu Master, judul header, pencarian memakai teks yang tampil dan Enter membuka halamannya', async () => {
    const { ctx, p, errors } = await open('en');
    await login(p, 'master');
    await p.goto(BASE + '/admin/manajemen-pengguna');
    const t = await title(p);
    const crumb = (await p.locator('.admin-breadcrumb').innerText()).trim();
    await openMenu(p);
    const groups = await p.locator('.admin-nav-group-label').allInnerTexts();
    const input = p.locator('.admin-menu-search-input');
    await input.fill('activity'); await p.waitForTimeout(200);
    const shown = await p.locator('.admin-nav-link').allInnerTexts();
    await input.fill('users'); await p.waitForTimeout(200);
    await input.press('Enter');
    await p.waitForURL(/\/admin\/manajemen-pengguna/, { timeout: 10000 });
    await p.screenshot({ path: __dirname + '/panel_en_master.png' });
    await ctx.close();
    if (t !== 'User Management' || crumb !== 'Master Menu') throw new Error(`header: "${t}" / "${crumb}"`);
    if (!groups.includes('Master Menu') || !groups.includes('E-Voting Portal')) throw new Error('grup: ' + groups.join(' | '));
    if (!shown.some((s) => /Activity Log/.test(s))) throw new Error('pencarian "activity": ' + shown.join(' | '));
    if (errors.length) throw new Error('galat halaman: ' + errors[0]);
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
