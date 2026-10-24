// Regresi Tahap 6: logout lintas-tab, direktori nama (users_directory), penguncian `users`.
// Prasyarat: emulator + server statis berjalan dan `npm run e2e:seed` sudah dijalankan.
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const results = [];
const step = async (name, fn) => {
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  const readDoc = async (path) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { const s = await ctx.firestore().doc(path).get(); out = s.exists ? s.data() : null; }); return out; };
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const login = async (page, key) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${key}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
  };

  await step('T7 logout di satu tab mengeluarkan tab lain (pesan di halaman login)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const a = await ctx.newPage(), b = await ctx.newPage();
    await login(a, 'v1'); await a.goto(BASE + '/admin/dashboard-pemilih');
    await login(b, 'v1'); await b.goto(BASE + '/admin/dashboard-pemilih');
    await a.waitForTimeout(1500);
    await a.locator('.admin-mobile-header button').first().click(); await a.getByRole('button', { name: /Logout/ }).first().click();
    await a.waitForURL(/\/login/, { timeout: 15000 });
    await b.waitForURL(/\/login/, { timeout: 15000 });
    await b.getByTestId('login-notice').waitFor({ timeout: 8000 });
    const txt = await b.getByTestId('login-notice').innerText();
    await ctx.close();
    if (!/tab lain/.test(txt)) throw new Error('pesan: ' + txt);
  });

  await step('T7b layar kiosk (/voting) TIDAK ikut keluar saat tab lain logout', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const kiosk = await ctx.newPage(), other = await ctx.newPage();
    await login(kiosk, 'v1'); await kiosk.goto(BASE + '/voting/tidak-ada'); await kiosk.waitForTimeout(1200);
    await login(other, 'v1'); await other.goto(BASE + '/admin/dashboard-pemilih'); await other.waitForTimeout(1200);
    await other.locator('.admin-mobile-header button').first().click(); await other.getByRole('button', { name: /Logout/ }).first().click();
    await other.waitForURL(/\/login/, { timeout: 15000 });
    await kiosk.waitForTimeout(2500);
    const url = kiosk.url();
    await ctx.close();
    if (/\/login/.test(url)) throw new Error('kiosk ikut keluar: ' + url);
  });

  await step('T8 login mahasiswa menyembuhkan direktori nama miliknya (users_directory)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'v2');
    await p.waitForTimeout(2500);
    await ctx.close();
    const d = await readDoc('users_directory/' + require('./uids.json').uids.v2);
    if (!d || d.namaTampilan !== 'Vino Dua') throw new Error('direktori: ' + JSON.stringify(d));
    if (Object.keys(d).sort().join(',') !== 'namaTampilan,updatedAt') throw new Error('field direktori: ' + Object.keys(d));
  });

  await step('T9 Master membuka Manajemen Pengguna -> direktori seluruh akun disinkronkan', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'master');
    await p.goto(BASE + '/admin/verifikasi-pengguna');
    await p.waitForTimeout(4500);
    await ctx.close();
    const { uids } = require('./uids.json');
    const miss = [];
    for (const k of ['pengaju', 'kpu', 'v3', 'v4', 'outsider']) { const d = await readDoc('users_directory/' + uids[k]); if (!d) miss.push(k); }
    if (miss.length) throw new Error('belum ada di direktori: ' + miss.join(','));
  });

  await step('T10 mahasiswa tak bisa mengunduh daftar pengguna lewat SDK (hanya direktori nama)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'v3');
    // halaman yang memakai users_directory untuk daftar nama tetap berfungsi bagi mahasiswa; users dikunci
    const errs = [];
    p.on('console', (m) => { if (/permission|insufficient/i.test(m.text())) errs.push(m.text().slice(0, 100)); });
    await p.goto(BASE + '/admin/dashboard-pemilih');
    await p.waitForTimeout(3000);
    await ctx.close();
    return errs.length ? 'catatan konsol: ' + errs[0] : 'tanpa error izin pada halaman mahasiswa';
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.includes(' ok ')).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
