// Pengaturan KPU setelah SUARA PERTAMA masuk (jalankan sesudah flow.js bagian A-E, sebelum event diarsipkan):
// kontrol yang dikunci firestore.rules harus nonaktif + dijelaskan untuk KPU, dan tetap bebas untuk Master. Juga menangkap Ringkasan KPU di HP.
const { chromium } = require('playwright-core');
const fs = require('fs');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const state = JSON.parse(fs.readFileSync(__dirname + '/state.json', 'utf8'));
const results = [];
const step = async (name, fn) => { try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); } catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n')[0].slice(0, 400)}`); } };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const open = async (who, w = 1366, h = 900) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/login'); await p.fill('input[type=email]', `${who}@e2e.test`); await p.fill('input[type=password]', password); await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    return { ctx, p };
  };
  const dis = (p, sel) => p.locator(sel).first().isDisabled();
  await step('K1 KPU sesudah suara pertama: jadwal, mode TPS, dan kotak kosong terkunci + ada penjelasan', async () => {
    const { ctx, p } = await open('kpu');
    await p.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
    await p.locator('#offlineToggle').first().waitFor({ state: 'attached', timeout: 20000 });
    await p.waitForTimeout(800);
    const r = { jadwal: await dis(p, 'input[type=datetime-local]'), tps: await dis(p, '#offlineToggle'), abstain: await dis(p, '#abstainToggle'), note: await p.getByTestId('jadwal-terkunci').count(), teksTps: await p.getByText(/mode ini terkunci/).count() };
    await p.screenshot({ path: __dirname + '/pengaturan_kpu_terkunci.png', fullPage: true });
    await ctx.close();
    if (!r.jadwal || !r.tps || !r.abstain) throw new Error('kontrol belum terkunci: ' + JSON.stringify(r));
    if (!r.note || !r.teksTps) throw new Error('penjelasan tidak tampil: ' + JSON.stringify(r));
  });
  await step('K2 KPU: "Paksa Buka" nonaktif setelah bilik dibuka, tetapi "Paksa Tutup" tetap tersedia', async () => {
    const { ctx, p } = await open('kpu');
    await p.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
    await p.getByRole('button', { name: /Paksa Buka/ }).waitFor({ timeout: 20000 });
    const buka = await p.getByRole('button', { name: /Paksa Buka/ }).isDisabled();
    const tutup = await p.getByRole('button', { name: /Paksa Tutup/ }).isDisabled();
    await ctx.close();
    if (!buka) throw new Error('Paksa Buka masih aktif');
    if (tutup) throw new Error('Paksa Tutup ikut terkunci (seharusnya tetap tersedia)');
  });
  await step('K3 Master: kontrol yang sama tetap bebas', async () => {
    const { ctx, p } = await open('master');
    await p.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
    await p.locator('#offlineToggle').first().waitFor({ state: 'attached', timeout: 20000 });
    await p.waitForTimeout(800);
    const r = { jadwal: await dis(p, 'input[type=datetime-local]'), tps: await dis(p, '#offlineToggle'), abstain: await dis(p, '#abstainToggle') };
    await ctx.close();
    if (r.jadwal || r.tps || r.abstain) throw new Error('Master ikut terkunci: ' + JSON.stringify(r));
  });
  await step('K4 Ringkasan KPU di HP (390px): tanpa luapan dan tanpa galat halaman', async () => {
    const { ctx, p } = await open('kpu', 390, 844);
    const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 140)));
    await p.goto(`${BASE}/admin/evoting/${state.eventId}/ringkasan`);
    await p.waitForTimeout(3500);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.screenshot({ path: __dirname + '/ringkasan_kpu_hp.png', fullPage: true });
    await ctx.close();
    if (over > 1) throw new Error('luapan ' + over + 'px');
    if (errs.length) throw new Error(errs.join(' | '));
  });
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
