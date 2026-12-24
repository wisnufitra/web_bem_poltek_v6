// "Verifikasi Berkas KM" (/admin/berkas): menu dan halaman hanya untuk Master + verifikator (Sekjen/Dagri/Keuangan BEM Pusat, Banggar DPM).
// Prasyarat: emulator + server statis berjalan dan `npm run e2e:seed` sudah dijalankan.
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const BASE = 'http://127.0.0.1:5055';
const { uids, password } = require('./uids.json');
const results = [];
const step = async (name, fn) => {
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); }
};

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    // v1: admin HIMA berdivisi "Keuangan" (nama divisi mirip verifikator, tetapi BUKAN BEM Pusat) -> tidak boleh
    await db.doc(`users/${uids.v1}`).set({ role_global: 'admin', assignments: [{ entity_id: 'hima_elins', division: 'Keuangan', position: 'Bendahara', role: 'admin' }], assignedEntityIds: ['hima_elins'] }, { merge: true });
    // v2: Sekretaris Jenderal BEM Pusat -> boleh
    await db.doc(`users/${uids.v2}`).set({ role_global: 'admin', assignments: [{ entity_id: 'bem_pusat', division: 'Sekretariat Jenderal', position: 'Staf', role: 'admin' }], assignedEntityIds: ['bem_pusat'] }, { merge: true });
    await db.doc('submissions/BEM-2026-E2ETEST1').set({
      ticketId: 'BEM-2026-E2ETEST1', namaKegiatan: 'Seminar Uji Berkas', penyelenggara: 'HIMA Elins', kontak: 'x@y.id', currentStatus: 'Diajukan',
      verifiers: { sekjend: { status: 'menunggu' }, kemendagri: { status: 'menunggu' }, kemenkeu: { status: 'menunggu' }, banggar: { status: 'menunggu' } },
      createdAt: new Date(), updatedAt: new Date(),
    });
  });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const open = async (email) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', email);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await page.goto(BASE + '/admin/berkas');
    await page.waitForTimeout(4500);
    return { ctx, page, errs };
  };
  // Sidebar = laci (tombol "Menu") dan grupnya tertutup secara bawaan: buka laci, buka grup "Manajemen Kegiatan", hitung tautannya.
  const menuCount = async (page) => {
    await page.locator('button.admin-menu-btn').first().click({ timeout: 8000 });
    await page.waitForTimeout(600);
    const grup = page.locator('button.admin-nav-dropdown-toggle', { hasText: 'Manajemen Kegiatan' });
    if (await grup.count()) { await grup.first().click(); await page.waitForTimeout(500); }
    return page.locator('a.admin-nav-link', { hasText: 'Verifikasi Berkas KM' }).count();
  };

  await step('B1 Master: judul "Verifikasi Berkas KM", penjelasan SI-BERKAS, pengajuan tampil, menu ada', async () => {
    const { ctx, page } = await open('master@e2e.test');
    const t = await page.evaluate(() => document.body.innerText);
    const n = await menuCount(page);
    await ctx.close();
    if (!/Verifikasi Berkas KM/.test(t)) throw new Error('judul tak ada');
    if (/Panel Admin Berkas/.test(t)) throw new Error('judul lama masih tampil');
    if (!/SI-BERKAS/.test(t)) throw new Error('penjelasan SI-BERKAS tak ada');
    if (!/Seminar Uji Berkas/.test(t)) throw new Error('pengajuan tidak tampil');
    if (!/Kelola Form Berkas KM/.test(t)) throw new Error('tautan Kelola Form tak ada untuk Master');
    if (!n) throw new Error('menu sidebar tak ada');
  });
  await step('B2 admin HIMA (divisi Keuangan, bukan BEM Pusat): menu TIDAK ada, halaman memberi penjelasan, tanpa galat izin', async () => {
    const { ctx, page, errs } = await open('v1@e2e.test');
    const t = await page.evaluate(() => document.body.innerText);
    const n = await menuCount(page);
    await ctx.close();
    if (n) throw new Error('menu masih tampil untuk non-verifikator');
    if (!/khusus untuk Master dan verifikator/.test(t)) throw new Error('penjelasan akses tak ada: ' + t.slice(0, 200));
    if (/Seminar Uji Berkas/.test(t)) throw new Error('daftar pengajuan terbaca');
    const izin = errs.filter((e) => /permission|insufficient/i.test(e));
    if (izin.length) throw new Error('galat izin di konsol: ' + izin[0]);
  });
  await step('B3 Sekjen BEM Pusat: menu ada, daftar tampil, detail menampilkan "Tindakan Anda"', async () => {
    const { ctx, page } = await open('v2@e2e.test');
    const n = await menuCount(page);
    await page.goto(BASE + '/admin/berkas');   // tutup laci sidebar yang menutupi daftar
    await page.waitForTimeout(3500);
    await page.getByText('Seminar Uji Berkas').first().click({ timeout: 8000 });
    await page.waitForTimeout(800);
    const t = await page.evaluate(() => document.body.innerText);
    await ctx.close();
    if (!n) throw new Error('menu tak ada untuk Sekjen');
    if (!/Tindakan Anda/.test(t)) throw new Error('bagian tindakan tak muncul');
  });
  await step('B4 mahasiswa biasa: /admin/berkas tidak membaca daftar (penjelasan akses)', async () => {
    const { ctx, page } = await open('outsider@e2e.test');
    const t = await page.evaluate(() => document.body.innerText);
    await ctx.close();
    if (/Seminar Uji Berkas/.test(t)) throw new Error('daftar pengajuan terbaca mahasiswa');
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.includes(' ok ')).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
