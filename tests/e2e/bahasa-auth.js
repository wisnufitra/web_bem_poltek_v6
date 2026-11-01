// Uji e2e dwibahasa untuk halaman autentikasi: Login, Daftar, Lupa Sandi.
// Fokus: teks berganti bahasa, isian TIDAK hilang saat berganti bahasa, pesan galat yang sedang tampil ikut berganti.
// Prasyarat: emulator Auth+Firestore, server statis, `npm run e2e:seed`.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const setLang = (p, code) => p.locator(`.desktop-menu .lang-btn[lang=${code}]`).click();

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const newPage = async (lang) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 } });
    if (lang) await ctx.addInitScript((l) => { try { localStorage.setItem('bem:lang', l); } catch (e) { /* abaikan */ } }, lang);
    return { ctx, p: await ctx.newPage() };
  };

  await step('A1 Login: Indonesia bawaan, Inggris saat dipilih', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login'); await p.locator('h1').first().waitFor({ timeout: 20000 });
    const idTitle = (await p.locator('h1').first().innerText()).trim();
    const idBtn = (await p.locator('button[type=submit]').first().innerText()).trim();
    await setLang(p, 'en'); await p.waitForTimeout(300);
    const enTitle = (await p.locator('h1').first().innerText()).trim();
    const enBtn = (await p.locator('button[type=submit]').first().innerText()).trim();
    await p.screenshot({ path: __dirname + '/bahasa_login_en.png' });
    await ctx.close();
    if (idTitle !== 'Selamat Datang' || idBtn !== 'Masuk Portal') throw new Error(`Indonesia: "${idTitle}" / "${idBtn}"`);
    if (enTitle !== 'Welcome' || enBtn !== 'Log in to the Portal') throw new Error(`Inggris: "${enTitle}" / "${enBtn}"`);
  });

  await step('A2 Login: isian email+sandi bertahan saat ganti bahasa; galat yang tampil ikut berganti', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login'); await p.locator('#login-email').waitFor({ timeout: 20000 });
    await p.fill('#login-email', 'tidak.ada@example.com');
    await p.fill('#login-password', 'SalahSekali123!');
    await p.locator('button[type=submit]').first().click();
    await p.locator('[data-testid=login-error]').waitFor({ timeout: 20000 });
    const errId = (await p.locator('[data-testid=login-error]').innerText()).trim();
    await setLang(p, 'en'); await p.waitForTimeout(400);
    const errEn = (await p.locator('[data-testid=login-error]').innerText()).trim();
    const email = await p.inputValue('#login-email');
    const pass = await p.inputValue('#login-password');
    await ctx.close();
    if (email !== 'tidak.ada@example.com' || pass !== 'SalahSekali123!') throw new Error(`isian hilang: "${email}" / "${pass.length} karakter"`);
    if (!errId || !errEn) throw new Error('galat tidak tampil');
    if (errId === errEn) throw new Error('galat tidak berganti bahasa: ' + errId);
    return `${errId.slice(0, 40)} | ${errEn.slice(0, 40)}`;
  });

  await step('A3 Daftar: Inggris; isian bertahan saat ganti bahasa; galat validasi ikut berganti', async () => {
    const { ctx, p } = await newPage('en');
    await p.goto(BASE + '/register'); await p.locator('h1').first().waitFor({ timeout: 20000 });
    const title = (await p.locator('h1').first().innerText()).trim();
    await p.fill('#reg-nama', 'Budi Santoso');
    await p.fill('#reg-nim', '2410001');
    await p.fill('#reg-email', 'bukan-email');
    await p.locator('#reg-nama').click();
    await p.locator('#reg-email').blur();
    await p.waitForTimeout(400);
    const before = await p.locator('.field-error, [role=alert]').allInnerTexts();
    await setLang(p, 'id'); await p.waitForTimeout(400);
    const after = await p.locator('.field-error, [role=alert]').allInnerTexts();
    const nama = await p.inputValue('#reg-nama');
    const nim = await p.inputValue('#reg-nim');
    const mail = await p.inputValue('#reg-email');
    const titleId = (await p.locator('h1').first().innerText()).trim();
    await p.screenshot({ path: __dirname + '/bahasa_register_id.png' });
    await ctx.close();
    if (title !== 'Join KM Poltek Nuklir') throw new Error('judul Inggris: ' + title);
    if (titleId !== 'Bergabung dengan KM Poltek Nuklir') throw new Error('judul Indonesia: ' + titleId);
    if (nama !== 'Budi Santoso' || nim !== '2410001' || mail !== 'bukan-email') throw new Error(`isian hilang: ${nama} / ${nim} / ${mail}`);
    if (before.join('|') === after.join('|') && before.length) throw new Error('galat validasi tidak berganti bahasa: ' + before.join('|'));
    return `galat sebelum=${before.length} sesudah=${after.length}`;
  });

  await step('A4 Lupa sandi: Inggris dan kembali ke Indonesia', async () => {
    const { ctx, p } = await newPage('en');
    await p.goto(BASE + '/forgot-password'); await p.locator('h2').first().waitFor({ timeout: 20000 });
    const en = (await p.locator('h2').first().innerText()).trim();
    const enBtn = (await p.locator('button[type=submit]').first().innerText()).trim();
    await setLang(p, 'id'); await p.waitForTimeout(300);
    const id = (await p.locator('h2').first().innerText()).trim();
    await ctx.close();
    if (en !== 'Forgot Password' || enBtn !== 'Send Reset Link') throw new Error(`Inggris: "${en}" / "${enBtn}"`);
    if (!id || id === en) throw new Error('tidak kembali ke Indonesia: ' + id);
  });

  await step('A5 HP 320px: Login Inggris tanpa luapan', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('bem:lang', 'en'); } catch (e) { /* abaikan */ } });
    const p = await ctx.newPage();
    for (const route of ['/login', '/register', '/forgot-password']) {
      await p.goto(BASE + route); await p.waitForTimeout(1200);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 1) { await ctx.close(); throw new Error(`${route} meluap ${over}px`); }
    }
    await ctx.close();
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
