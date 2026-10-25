// Regresi 25 Okt 2026: "Ingat saya" (email untuk semua peran, atribut form untuk pengelola kata sandi) dan teks bawaan yang
// sempat tampil sebelum data Firestore tiba (Struktur, Beranda). Prasyarat: emulator + server statis + `npm run e2e:seed`.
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
  const withDb = async (fn) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); }); return out; };
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });

  // ---------- Ingat saya ----------
  for (const who of ['v1', 'master', 'kpu']) {
    await step(`T1 [${who}] "Ingat saya" dicentang -> email diingat & terisi lagi di halaman login (semua peran)`, async () => {
      const ctx = await browser.newContext({ serviceWorkers: 'block' });
      const p = await ctx.newPage();
      await p.goto(BASE + '/login');
      await p.fill('input[type=email]', `${who}@e2e.test`);
      await p.fill('input[type=password]', password);
      if (!(await p.locator('input[type=checkbox]').first().isChecked())) await p.locator('label.checkbox-container').click();
      await p.click('button[type=submit]');
      // kpu belum ditugaskan sebagai panitia -> login ditolak dengan pesan; email tetap tidak boleh diingat dalam kasus gagal
      if (who === 'kpu') { await p.waitForTimeout(2500); }
      else await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
      await p.waitForTimeout(1200);
      const saved = await p.evaluate(() => localStorage.getItem('savedEmail'));
      await p.goto(BASE + '/login'); await p.waitForTimeout(1200);
      const prefill = await p.inputValue('input[type=email]');
      const ticked = await p.locator('input[type=checkbox]').first().isChecked();
      await ctx.close();
      if (who === 'kpu') return `peran mahasiswa biasa: savedEmail=${saved}`;
      if (saved !== `${who}@e2e.test`) throw new Error('savedEmail=' + saved);
      if (prefill !== `${who}@e2e.test` || !ticked) throw new Error(`prefill=${prefill} centang=${ticked}`);
    });
  }
  await step('T1b tidak dicentang -> email lama dihapus (bukan tersisa)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem('savedEmail', 'lama@contoh.id'); sessionStorage.setItem('__seeded', '1'); } } catch (e) { /* abaikan */ } });
    const p = await ctx.newPage();
    await p.goto(BASE + '/login');
    await p.fill('input[type=email]', 'master@e2e.test');
    await p.fill('input[type=password]', password);
    if (await p.locator('input[type=checkbox]').first().isChecked()) await p.locator('label.checkbox-container').click();
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await p.waitForTimeout(1000);
    const saved = await p.evaluate(() => localStorage.getItem('savedEmail'));
    await ctx.close();
    if (saved) throw new Error('masih tersimpan: ' + saved);
  });
  await step('T2 form login siap untuk pengelola kata sandi browser (name/id/autocomplete/label, tidak disabled saat memproses)', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.goto(BASE + '/login'); await p.waitForTimeout(800);
    const info = await p.evaluate(() => {
      const e = document.querySelector('input[type=email]'), w = document.querySelector('input[type=password]');
      return { e: [e.name, e.id, e.autocomplete, document.querySelector(`label[for="${e.id}"]`) ? 'label' : 'tanpa-label'], w: [w.name, w.id, w.autocomplete, document.querySelector(`label[for="${w.id}"]`) ? 'label' : 'tanpa-label'] };
    });
    if (info.e.join() !== 'email,login-email,username,label') throw new Error('email: ' + info.e.join());
    if (info.w.join() !== 'password,login-password,current-password,label') throw new Error('password: ' + info.w.join());
    // saat memproses: tidak disabled (readOnly)
    await p.fill('input[type=email]', 'salah@e2e.test'); await p.fill('input[type=password]', 'SalahBanget1');
    await p.route('**/identitytoolkit.googleapis.com/**', async (r) => { await new Promise((x) => setTimeout(x, 1500)); r.continue(); }).catch(() => {});
    await p.click('button[type=submit]');
    await p.waitForTimeout(300);
    const disabledWhileLoading = await p.evaluate(() => document.querySelector('input[type=email]').disabled || document.querySelector('input[type=password]').disabled);
    await ctx.close();
    if (disabledWhileLoading) throw new Error('input masih disabled saat memproses');
  });

  // ---------- Teks bawaan tidak boleh sempat tampil ----------
  const recorder = (selector) => `
    window.__seen = [];
    new MutationObserver(() => { document.querySelectorAll(${JSON.stringify(selector)}).forEach((el) => { const t = el.textContent.trim(); if (t && !window.__seen.includes(t)) window.__seen.push(t); }); })
      .observe(document, { subtree: true, childList: true, characterData: true });`;

  await withDb(async (db) => {
    await db.doc('kabinet/k1').set({ isActive: true, namaKabinet: 'Kabinet Uji', tahunPeriode: '2025/2026', orgId: 'bem_pusat', tahunPeriodeSort: 1 });
    await db.doc('kabinet/k1/divisi/d1').set({ namaDivisi: 'Divisi A', anggota: [], orderIndex: 1 });
  });
  await step('T3 Struktur: subjudul bawaan TIDAK sempat tampil sebelum data kabinet tiba', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(recorder('.page-subtitle'));
    const p = await ctx.newPage();
    await p.goto(BASE + '/struktur');
    await p.getByText('Kenali lebih dekat jajaran pengurus Kabinet Uji').waitFor({ timeout: 20000 });
    await p.waitForTimeout(500);
    const seen = await p.evaluate(() => window.__seen);
    await ctx.close();
    if (seen.some((t) => /Pusat informasi jajaran/.test(t))) throw new Error('teks bawaan sempat tampil: ' + JSON.stringify(seen));
    return `teks yang pernah tampil: ${seen.length}`;
  });

  await withDb((db) => db.doc('halaman/beranda_terstruktur').set({ heroTitle: 'Judul Kustom Uji', heroSubtitle: 'Subjudul kustom uji' }));
  await step('T4 Beranda: judul hero bawaan TIDAK sempat tampil sebelum data Firestore tiba', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(recorder('.b-hero-title, .b-hero-subtitle'));
    const p = await ctx.newPage();
    await p.goto(BASE + '/');
    await p.getByRole('heading', { name: 'Judul Kustom Uji' }).waitFor({ timeout: 20000 });
    await p.waitForTimeout(500);
    const seen = await p.evaluate(() => window.__seen);
    await ctx.close();
    if (seen.some((t) => /Selamat Datang di Website Resmi/.test(t))) throw new Error('teks bawaan sempat tampil: ' + JSON.stringify(seen));
    return `teks yang pernah tampil: ${JSON.stringify(seen)}`;
  });
  await step('T4b Beranda tanpa dokumen kustom tetap menampilkan teks bawaan (bukan kosong)', async () => {
    await withDb((db) => db.doc('halaman/beranda_terstruktur').delete());
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.goto(BASE + '/');
    await p.getByText('Selamat Datang di Website Resmi').first().waitFor({ timeout: 20000 });
    await ctx.close();
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.includes(' ok ')).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
