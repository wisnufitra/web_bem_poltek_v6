// Regresi: halaman /publikasi kosong karena cermin repository_public tidak pernah terisi untuk karya yang
// disetujui sebelum cermin ada. Panel admin kini menyembuhkan otomatis.
// Prasyarat: emulator + server statis berjalan dan `npm run e2e:seed` sudah dijalankan.
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const results = [];
const step = async (name, fn) => {
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); }
};
const ts = (iso) => ({ __ts: iso });

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  // ctx.firestore() memakai SDK compat -> Timestamp harus dari compat juga
  const firebaseCompat = require('firebase/compat/app'); require('firebase/compat/firestore');
  const Timestamp = (firebaseCompat.default || firebaseCompat).firestore.Timestamp;
  const base = (judul, extra) => ({
    judul, abstrak: 'Abstrak ' + judul, jenis_karya: 'Skripsi', bidang: 'Instrumentasi', bahasa: 'Indonesia',
    prodi: 'Elektronika Instrumentasi', penulis: [{ nama: 'Ani Penulis', nim: '2200001' }], kata_kunci: ['nuklir'],
    submission_id: 'SUB-' + judul.replace(/\W+/g, '').slice(0, 6), tanggal_publikasi: '2025-05-01',
    file_url: 'https://drive.example/file', views: 0, downloads: 0,
    email_kontak: 'rahasia@example.com', no_wa: '08123456789', uploader_uid: 'u-seed', ...extra,
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('repository/a').set(base('Karya Disetujui Lengkap', { status: 'approved', created_at: Timestamp.fromDate(new Date('2025-05-01')), updated_at: Timestamp.fromDate(new Date('2025-05-02')) }));
    await db.doc('repository/b').set(base('Karya Lama Tanpa UpdatedAt', { status: 'approved', created_at: Timestamp.fromDate(new Date('2024-03-01')) }));
    await db.doc('repository/e').set(base('Karya Embargo Terkunci', { status: 'approved', visibilitas: 'Embargoed', file_view_url: 'https://drive.example/view', created_at: Timestamp.fromDate(new Date('2025-04-01')), updated_at: Timestamp.fromDate(new Date('2025-04-02')) }));
    await db.doc('repository/c').set(base('Karya Masih Pending', { status: 'pending', created_at: Timestamp.fromDate(new Date('2025-06-01')) }));
    await db.doc('repository_public/stale').set({ judul: 'Salinan Usang', status: 'approved', updated_at: Timestamp.now(), submission_id: 'SUB-STALE' });
  });
  // withSecurityRulesDisabled tidak mengembalikan nilai callback -> tampung lewat closure
  const readMirror = async () => {
    let out = {};
    await env.withSecurityRulesDisabled(async (ctx) => {
      const snap = await ctx.firestore().collection('repository_public').get();
      out = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    });
    return out;
  };
  const consoleLog = [];

  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const visit = async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(BASE + '/publikasi');
    await page.waitForTimeout(5000);
    const text = await page.evaluate(() => document.body.innerText);
    await ctx.close();
    return text;
  };

  await step('P1 sebelum disembuhkan: pengunjung tidak melihat karya disetujui, hanya salinan usang', async () => {
    const t = await visit();
    if (/Karya Disetujui Lengkap|Karya Lama Tanpa UpdatedAt/.test(t)) throw new Error('karya sudah tampil sebelum sinkronisasi (uji tidak valid)');
    if (!/Salinan Usang/.test(t)) throw new Error('salinan usang tidak tampil: halaman tidak memuat cermin');
  });

  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const admin = await ctx.newPage();
  admin.on('console', (m) => consoleLog.push(m.type() + ': ' + m.text().slice(0, 200)));
  admin.on('pageerror', (e) => consoleLog.push('pageerror: ' + e.message.slice(0, 200)));
  await step('P2 Master membuka panel Verifikasi Publikasi -> banner sinkronisasi muncul', async () => {
    await admin.goto(BASE + '/login');
    await admin.fill('input[type=email]', 'master@e2e.test');
    await admin.fill('input[type=password]', password);
    await admin.click('button[type=submit]');
    await admin.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await admin.goto(BASE + '/admin/kelola-publikasi');
    const banner = await admin.getByRole('status').filter({ hasText: 'disinkronkan' }).first().innerText({ timeout: 20000 }).catch(async (e) => {
      const m = await readMirror();
      throw new Error('banner tak muncul; isi cermin=' + Object.keys(m).join(',') + '; konsol=' + consoleLog.filter((l) => !/Service Worker/.test(l)).slice(-3).join(' // '));
    });
    if (!/3 karya diperbarui/.test(banner) || !/1 salinan usang dihapus/.test(banner)) throw new Error('isi banner: ' + banner);
    return banner;
  });
  await step('P3 DB: cermin berisi a, b, e (dengan updated_at), tanpa c & salinan usang, tanpa data pribadi; karya Embargo tanpa tautan berkas', async () => {
    const m = await readMirror();
    const ids = Object.keys(m).sort().join(',');
    if (ids !== 'a,b,e') throw new Error('isi cermin: ' + ids);
    if (!m.b.updated_at) throw new Error('b tanpa updated_at');
    if (m.e.visibilitas !== 'Embargoed' || 'file_url' in m.e || 'file_view_url' in m.e) throw new Error('karya Embargo membocorkan tautan berkas: ' + JSON.stringify(m.e));
    for (const id of ['a', 'b', 'e']) for (const f of ['email_kontak', 'no_wa', 'uploader_uid']) if (f in m[id]) throw new Error(`${id} membocorkan ${f}`);
  });
  await step('P4 pengunjung kini melihat kedua karya, tidak melihat yang pending/usang', async () => {
    const t = await visit();
    for (const j of ['Karya Disetujui Lengkap', 'Karya Lama Tanpa UpdatedAt']) if (!t.includes(j)) throw new Error('tidak tampil: ' + j);
    if (/Karya Masih Pending|Salinan Usang/.test(t)) throw new Error('data yang tidak semestinya tampil');
    if (!/\b3\s*Dokumen/.test(t)) throw new Error('statistik tidak menunjukkan 3 dokumen');
  });
  await step('P4b halaman detail karya Embargo: ada keterangan terkunci, tanpa tombol unduh dan tanpa pratinjau', async () => {
    const c2 = await browser.newContext({ serviceWorkers: 'block' });
    const pg = await c2.newPage();
    await pg.goto(BASE + '/publikasi/' + encodeURIComponent('SUB-KaryaE'));
    await pg.waitForTimeout(4500);
    const t = await pg.evaluate(() => document.body.innerText);
    const iframes = await pg.locator('iframe').count();
    await c2.close();
    if (!/embargo/i.test(t)) throw new Error('keterangan embargo tidak tampil: ' + t.slice(0, 200));
    if (/Unduh/i.test(t) && /Unduh Naskah|Download Full/i.test(t)) throw new Error('tombol unduh masih tampil');
    if (iframes) throw new Error('pratinjau PDF masih tampil');
  });
  await step('P5 idempoten: membuka panel lagi tidak menulis ulang / tidak memunculkan banner', async () => {
    await admin.goto(BASE + '/admin/kelola-publikasi');
    await admin.waitForTimeout(4000);
    if (await admin.getByRole('status').filter({ hasText: 'disinkronkan' }).count()) throw new Error('banner muncul lagi');
  });
  await ctx.close();

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.includes(' ok ')).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
