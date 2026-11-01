// Uji e2e: halaman publik "Cara Memilih" (dua bahasa, tab, tanya jawab, tautan) dan sidebar panel setelah login (penanda aktif, pencarian, Enter, Esc, kaki).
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
  const open = async (opts = {}) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 }, ...opts.ctx });
    if (opts.lang) await ctx.addInitScript((l) => { try { localStorage.setItem('bem:lang', l); } catch (e) { /* abaikan */ } }, opts.lang);
    return { ctx, p: await ctx.newPage() };
  };
  const login = async (page, key) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${key}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
  };

  await step('M1 /cara-memilih (Indonesia): judul, 6 langkah, 11 tanya jawab, judul dokumen', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/cara-memilih'); await p.locator('h1').first().waitFor({ timeout: 20000 });
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const steps = await p.locator('.cm-step').count();
    const faq = await p.locator('.cm-faq-item').count();
    const title = await p.title();
    await p.screenshot({ path: __dirname + '/carapilih_id.png' });
    await ctx.close();
    if (h1 !== 'Cara Memilih') throw new Error('h1: ' + h1);
    if (steps !== 6) throw new Error('langkah: ' + steps);
    if (faq !== 11) throw new Error('tanya jawab: ' + faq);
    if (!/^Cara Memilih/.test(title)) throw new Error('title: ' + title);
  });

  await step('M2 tab jalur: daring bawaan, klik TPS menampilkan peringatan, panah kiri/kanan berpindah', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/cara-memilih'); await p.locator('#cm-tab-online').waitFor({ timeout: 20000 });
    const sel0 = await p.locator('#cm-tab-online').getAttribute('aria-selected');
    const items0 = await p.locator('.cm-panel .cm-ol li').count();
    const warn0 = await p.locator('.cm-warn').count();
    await p.locator('#cm-tab-tps').click();
    const sel1 = await p.locator('#cm-tab-tps').getAttribute('aria-selected');
    const items1 = await p.locator('.cm-panel .cm-ol li').count();
    const warn1 = await p.locator('.cm-warn').count();
    await p.locator('#cm-tab-tps').focus();
    await p.keyboard.press('ArrowLeft');
    const back = await p.locator('#cm-tab-online').getAttribute('aria-selected');
    const focused = await p.evaluate(() => document.activeElement && document.activeElement.id);
    await ctx.close();
    if (sel0 !== 'true' || items0 !== 6 || warn0 !== 0) throw new Error(`daring: sel=${sel0} item=${items0} warn=${warn0}`);
    if (sel1 !== 'true' || items1 !== 5 || warn1 !== 1) throw new Error(`TPS: sel=${sel1} item=${items1} warn=${warn1}`);
    if (back !== 'true' || focused !== 'cm-tab-online') throw new Error(`panah kiri: sel=${back} fokus=${focused}`);
  });

  await step('M3 tanya jawab bisa dibuka (klik dan keyboard)', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/cara-memilih'); await p.locator('.cm-faq-item').first().waitFor({ timeout: 20000 });
    const first = p.locator('.cm-faq-item').first();
    await first.locator('summary').click();
    const open1 = await first.evaluate((el) => el.open);
    const second = p.locator('.cm-faq-item').nth(1);
    await second.locator('summary').focus();
    await p.keyboard.press('Enter');
    const open2 = await second.evaluate((el) => el.open);
    const text = (await first.locator('.cm-faq-a').innerText()).trim();
    await ctx.close();
    if (!open1 || !open2) throw new Error(`terbuka: ${open1}/${open2}`);
    if (!/Spam/.test(text)) throw new Error('jawaban pertama tidak memuat saran Spam');
  });

  await step('M4 bahasa Inggris: judul, langkah, tab, alamat situs pada tips; kembali ke Indonesia', async () => {
    const { ctx, p } = await open({ lang: 'en' });
    await p.goto(BASE + '/cara-memilih'); await p.locator('h1').first().waitFor({ timeout: 20000 });
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const step1 = (await p.locator('.cm-step-title').first().innerText()).trim();
    const tab = (await p.locator('#cm-tab-tps').innerText()).trim();
    const tips = await p.locator('.cm-card.is-secure').innerText();
    await p.screenshot({ path: __dirname + '/carapilih_en.png' });
    await p.locator('.desktop-menu .lang-btn[lang=id]').click(); await p.waitForTimeout(300);
    const h1id = (await p.locator('h1').first().innerText()).trim();
    await ctx.close();
    if (h1 !== 'How to Vote' || step1 !== 'Create an account') throw new Error(`EN: "${h1}" / "${step1}"`);
    if (tab !== 'Vote at a polling station') throw new Error('tab EN: ' + tab);
    if (!/127\.0\.0\.1:5055/.test(tips)) throw new Error('alamat situs tidak tampil pada tips');
    if (h1id !== 'Cara Memilih') throw new Error('kembali ke ID: ' + h1id);
  });

  await step('M5 HP 320px: tanpa luapan di kedua bahasa dan kedua tab; bilah bagian tetap menempel saat gulir', async () => {
    for (const lang of ['id', 'en']) {
      const { ctx, p } = await open({ ctx: { viewport: { width: 320, height: 640 } }, lang });
      await p.goto(BASE + '/cara-memilih'); await p.locator('h1').first().waitFor({ timeout: 20000 });
      let over = await overflow(p);
      await p.locator('#cm-tab-tps').click();
      over = Math.max(over, await overflow(p));
      for (let i = 1; i <= 11; i++) { await p.locator('.cm-faq-item').nth(i - 1).locator('summary').click(); }
      over = Math.max(over, await overflow(p));
      await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(300);
      const top = await p.locator('.cm-chips-bar').evaluate((el) => Math.round(el.getBoundingClientRect().top));
      if (lang === 'en') await p.screenshot({ path: __dirname + '/carapilih_en_hp.png' });
      await ctx.close();
      if (over > 1) throw new Error(`${lang}: meluap ${over}px`);
      if (top < 80 || top > 100) throw new Error(`${lang}: bilah tidak menempel (top=${top})`);
    }
  });

  await step('M6 tautan: menu Informasi dan footer menuju /cara-memilih', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/'); await p.locator('.desktop-menu').waitFor({ timeout: 20000 });
    await p.locator('.desktop-menu .nav-dropdown-toggle').click();
    await p.locator('.nav-dropdown-menu a[href="/cara-memilih"]').click();
    await p.waitForURL(/\/cara-memilih/, { timeout: 10000 });
    await p.locator('.cm-title').waitFor({ timeout: 15000 });
    const viaMenu = await p.locator('.cm-title').innerText();
    await p.goto(BASE + '/');
    const footerLinks = await p.locator('footer a[href="/cara-memilih"]').count();
    await ctx.close();
    if (!/Cara Memilih/.test(viaMenu)) throw new Error('lewat menu: ' + viaMenu);
    if (footerLinks < 1) throw new Error('tautan footer tidak ada');
  });

  // ---------- Sidebar setelah login ----------
  await step('N1 sidebar (master): buka lewat tombol Menu, profil + jabatan, Portal E-Voting terbuka & di atas, penanda halaman aktif', async () => {
    const { ctx, p } = await open();
    await login(p, 'master');
    await p.goto(BASE + '/admin/manajemen-pengguna');
    await p.locator('[data-testid=admin-page-title]').waitFor({ timeout: 20000 });
    const title = (await p.locator('[data-testid=admin-page-title]').innerText()).trim();
    const crumb = (await p.locator('.admin-breadcrumb').innerText()).trim();
    const hidden0 = await p.locator('.admin-sidebar').getAttribute('data-open');
    await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450);
    const open1 = await p.locator('.admin-sidebar').getAttribute('data-open');
    const name = (await p.locator('.admin-profile-name').innerText()).trim();
    const role = await p.locator('.admin-role-card').innerText();
    const firstGroup = (await p.locator('.admin-nav-group-label').first().innerText()).trim();
    const portalOpen = await p.locator('.admin-nav-group.featured .admin-nav-submenu').count();
    const activeLink = (await p.locator('.admin-nav-link.active').first().innerText()).trim();
    const footerSite = await p.locator('.admin-footer-link').count();
    await p.screenshot({ path: __dirname + '/sidebar_master.png' });
    await ctx.close();
    if (title !== 'Manajemen Pengguna' || crumb !== 'Master Menu') throw new Error(`header: "${title}" / "${crumb}"`);
    if (hidden0 !== 'false' || open1 !== 'true') throw new Error(`state: ${hidden0} -> ${open1}`);
    if (name !== 'Master Admin' || !/Super Admin/.test(role)) throw new Error(`profil: "${name}" / "${role.replace(/\s+/g, ' ')}"`);
    if (firstGroup !== 'Portal E-Voting' || portalOpen !== 1) throw new Error(`grup pertama: "${firstGroup}" terbuka=${portalOpen}`);
    if (activeLink !== 'Manajemen Pengguna') throw new Error('tautan aktif: ' + activeLink);
    if (footerSite !== 1) throw new Error('tautan Lihat Situs Publik tidak ada');
  });

  await step('N2 pencarian menu: ketik menyaring, Enter membuka hasil pertama dan menutup laci, Esc mengosongkan', async () => {
    const { ctx, p } = await open();
    await login(p, 'master');
    await p.goto(BASE + '/admin');
    await p.locator('[data-testid=admin-page-title]').waitFor({ timeout: 20000 });
    await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450);
    const input = p.locator('.admin-menu-search-input');
    await input.fill('anggaran'); await p.waitForTimeout(200);
    const shown = await p.locator('.admin-nav-link').allInnerTexts();
    await input.press('Escape');
    const cleared = await input.inputValue();
    const stillOpen = await p.locator('.admin-sidebar').getAttribute('data-open');
    await input.fill('tidak-ada-menu-ini'); await p.waitForTimeout(200);
    const empty = await p.locator('.admin-menu-search-empty').count();
    await input.fill('pengguna'); await p.waitForTimeout(200);
    await input.press('Enter');
    await p.waitForURL(/\/admin\/manajemen-pengguna/, { timeout: 10000 });
    await p.waitForTimeout(500);
    const closed = await p.locator('.admin-sidebar').getAttribute('data-open');
    await ctx.close();
    if (!shown.some((s) => /Anggaran/.test(s))) throw new Error('hasil pencarian: ' + shown.join(' | '));
    if (cleared !== '' || stillOpen !== 'true') throw new Error(`Esc: nilai="${cleared}" laci=${stillOpen}`);
    if (empty !== 1) throw new Error('pesan tidak ada hasil tidak tampil');
    if (closed !== 'false') throw new Error('laci tidak menutup setelah Enter');
  });

  await step('N3 mahasiswa: sidebar hanya memuat menu yang berhak; Portal E-Voting terbuka; tanpa luapan di 320px', async () => {
    const { ctx, p } = await open({ ctx: { viewport: { width: 320, height: 640 } } });
    await login(p, 'v1');
    await p.goto(BASE + '/admin/pemilihan');
    await p.locator('.admin-mobile-header').waitFor({ timeout: 20000 });
    await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450);
    const groups = await p.locator('.admin-nav-group-label').allInnerTexts();
    const links = await p.locator('.admin-nav-link').allInnerTexts();
    const over = await overflow(p);
    const sidebarW = await p.locator('.admin-sidebar').evaluate((el) => Math.round(el.getBoundingClientRect().width));
    await p.screenshot({ path: __dirname + '/sidebar_mahasiswa_hp.png' });
    await ctx.close();
    if (groups.some((g) => /Master|Kelola Website|Info Transparansi|Birokrasi/.test(g))) throw new Error('grup terlarang tampil: ' + groups.join(' | '));
    if (!links.some((l) => /Daftar Pemilihan/.test(l)) || !links.some((l) => /Bilik Saya/.test(l))) throw new Error('menu pemilih tidak tampil: ' + links.join(' | '));
    if (over > 1) throw new Error('meluap ' + over + 'px');
    if (sidebarW > 320) throw new Error('lebar sidebar ' + sidebarW);
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
