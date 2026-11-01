// Uji e2e dwibahasa (Indonesia / Inggris): pengalih ID|EN di Navbar, atribut <html lang>, penyimpanan pilihan, dan halaman yang sudah diterjemahkan.
// Prasyarat: emulator Auth+Firestore, server statis, `npm run e2e:seed`.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const htmlLang = (p) => p.evaluate(() => document.documentElement.lang);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });

  await step('B1 bawaan Indonesia: menu, lang=id, tombol ID aktif', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 800 } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.locator('.desktop-menu').waitFor({ timeout: 20000 });
    const menu = await p.locator('.desktop-menu').innerText();
    const lang = await htmlLang(p);
    const idAktif = await p.locator('.desktop-menu .lang-btn[lang=id]').getAttribute('aria-pressed');
    await ctx.close();
    if (!/Beranda/.test(menu) || !/Pengumuman/.test(menu)) throw new Error('menu bukan Indonesia: ' + menu.replace(/\s+/g, ' ').slice(0, 120));
    if (lang !== 'id') throw new Error('lang=' + lang);
    if (idAktif !== 'true') throw new Error('tombol ID tidak aktif');
  });

  await step('B2 klik EN: menu, footer, dan lang berubah ke Inggris; pilihan tersimpan setelah muat ulang', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 800 } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.locator('.desktop-menu').waitFor({ timeout: 20000 });
    await p.locator('.desktop-menu .lang-btn[lang=en]').click();
    await p.waitForTimeout(400);
    const menu = await p.locator('.desktop-menu').innerText();
    const footer = await p.locator('footer').innerText();
    const lang = await htmlLang(p);
    await p.reload(); await p.locator('.desktop-menu').waitFor({ timeout: 20000 });
    const menu2 = await p.locator('.desktop-menu').innerText();
    const lang2 = await htmlLang(p);
    const stored = await p.evaluate(() => localStorage.getItem('bem:lang'));
    await p.screenshot({ path: __dirname + '/bahasa_en_beranda.png' });
    await ctx.close();
    if (!/Home/.test(menu) || !/Announcements/.test(menu) || /Beranda/.test(menu)) throw new Error('menu belum Inggris: ' + menu.replace(/\s+/g, ' ').slice(0, 140));
    if (!/Quick Links/.test(footer) || !/Contact Us/.test(footer)) throw new Error('footer belum Inggris');
    if (lang !== 'en' || lang2 !== 'en') throw new Error(`lang=${lang}/${lang2}`);
    if (!/Home/.test(menu2)) throw new Error('pilihan tidak bertahan setelah muat ulang');
    if (stored !== 'en') throw new Error('localStorage=' + stored);
  });

  await step('B3 halaman Pengumuman (tamu) dan 404 mengikuti bahasa; kembali ke ID berfungsi', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('bem:lang', 'en'); } catch (e) { /* abaikan */ } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/pengumuman'); await p.locator('h1').first().waitFor({ timeout: 20000 });
    await p.waitForTimeout(1200);
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const placeholder = await p.locator('input[type=text]').first().getAttribute('placeholder');
    const filters = await p.locator('.pg-filter-container').innerText();
    await p.goto(BASE + '/halaman-tidak-ada'); await p.locator('.nf-title').waitFor({ timeout: 15000 });
    const nf = (await p.locator('.nf-title').innerText()).trim();
    await p.locator('.desktop-menu .lang-btn[lang=id]').click(); await p.waitForTimeout(300);
    const nfId = (await p.locator('.nf-title').innerText()).trim();
    await ctx.close();
    if (h1 !== 'Announcement Board') throw new Error('judul: ' + h1);
    if (!/Search announcement/.test(placeholder || '')) throw new Error('placeholder: ' + placeholder);
    if (!/All/.test(filters) || !/Important/.test(filters)) throw new Error('filter: ' + filters.replace(/\s+/g, ' '));
    if (nf !== 'Page Not Found') throw new Error('404 Inggris: ' + nf);
    if (nfId !== 'Halaman Tidak Ditemukan') throw new Error('404 kembali ke ID: ' + nfId);
  });

  await step('B4 HP (390px): tombol bahasa ada di menu geser, bisa dipakai, tanpa luapan', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/'); await p.locator('.mobile-hamburger').waitFor({ timeout: 20000 });
    await p.locator('.mobile-hamburger').click(); await p.waitForTimeout(500);
    await p.locator('.mobile-lang .lang-btn[lang=en]').click(); await p.waitForTimeout(300);
    const links = await p.locator('.mobile-menu-container').innerText();
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.screenshot({ path: __dirname + '/bahasa_en_hp.png' });
    await ctx.close();
    if (!/Home/.test(links) || !/Announcements/.test(links)) throw new Error('menu HP belum Inggris: ' + links.replace(/\s+/g, ' ').slice(0, 120));
    if (over > 1) throw new Error('luapan ' + over + 'px');
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
