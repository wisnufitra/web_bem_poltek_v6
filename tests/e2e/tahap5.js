// Regresi Tahap 5: halaman panitia tidak macet, modal info SC, jendela kalender SC, dialog konfirmasi aplikasi.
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
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  const withDb = async (fn) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); }); return out; };
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });

  // ---------- Panitia: event tidak ditemukan ----------
  const mctx = await browser.newContext({ serviceWorkers: 'block' });
  const master = await mctx.newPage();
  await master.goto(BASE + '/login');
  await master.fill('input[type=email]', 'master@e2e.test');
  await master.fill('input[type=password]', password);
  await master.click('button[type=submit]');
  await master.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
  for (const sub of ['ringkasan', 'pengaturan', 'kandidat', 'pemilih']) {
    await step(`T1 /admin/evoting/<tidak ada>/${sub}: pesan "Event tidak ditemukan", bukan spinner abadi`, async () => {
      await master.goto(`${BASE}/admin/evoting/event-tidak-ada/${sub}`);
      await master.getByRole('alert').filter({ hasText: 'Event tidak ditemukan' }).waitFor({ timeout: 12000 });
      if (!(await master.getByRole('link', { name: 'Kembali ke Dasbor' }).count())) throw new Error('tidak ada tautan kembali');
    });
  }

  // ---------- Modal info SC ----------
  const visitor = async () => { const c = await browser.newContext({ serviceWorkers: 'block' }); return { c, p: await c.newPage() }; };
  await step('T2 /pinjam-sc tanpa konten info: tidak ada modal kosong', async () => {
    const { c, p } = await visitor();
    await p.goto(BASE + '/pinjam-sc'); await p.waitForTimeout(3500);
    const n = await p.locator('.info-modal-overlay').count();
    await c.close();
    if (n) throw new Error('modal tetap muncul padahal konten kosong');
  });
  await withDb((db) => db.doc('pengaturan/formPeminjamanConfig').set({ infoJudul: 'Info Uji', infoKonten: 'Baca aturan dulu ya.', fields: [] }));
  await step('T2b dengan konten info: modal muncul sekali per sesi (tidak muncul lagi setelah ditutup + muat ulang)', async () => {
    const { c, p } = await visitor();
    await p.goto(BASE + '/pinjam-sc');
    await p.locator('.info-modal-overlay', { hasText: 'Baca aturan dulu ya.' }).waitFor({ timeout: 10000 });
    await p.locator('.info-modal-content .close-btn').click();
    await p.waitForTimeout(400);
    await p.reload(); await p.waitForTimeout(3500);
    const n = await p.locator('.info-modal-overlay').count();
    await c.close();
    if (n) throw new Error('modal muncul lagi dalam sesi yang sama');
  });

  // ---------- Jendela kalender SC ----------
  const today = new Date();
  const far = new Date(today.getFullYear(), today.getMonth() + 6, 10);
  const nearDay = new Date(today.getFullYear(), today.getMonth(), Math.min(today.getDate(), 27));
  await withDb(async (db) => {
    const base = { lokasi: 'Ruang Uji', status: 'aktif', waktuMulai: '09:00', waktuSelesai: '10:00', deskripsi: '' };
    await db.doc('peminjamanSC_public/near').set({ ...base, tanggal: ymd(nearDay), organisasi: 'ORG-DEKAT' });
    await db.doc('peminjamanSC_public/far').set({ ...base, tanggal: ymd(far), organisasi: 'ORG-JAUH' });
  });
  await step('T3 kalender SC: booking bulan ini tampil, booking 6 bulan lagi TIDAK dibaca; muncul setelah kalender dinavigasi', async () => {
    const { c, p } = await visitor();
    await p.goto(BASE + '/pinjam-sc'); await p.waitForTimeout(3500);
    await p.locator('.info-modal-overlay .close-btn').click({ timeout: 2000 }).catch(() => {});
    const body = () => p.locator('.rbc-month-view').innerText();
    let t = await body();
    if (!t.includes('ORG-DEKAT')) throw new Error('booking bulan ini tidak tampil');
    if (t.includes('ORG-JAUH')) throw new Error('booking 6 bulan lagi sudah terbaca (jendela tidak membatasi)');
    for (let i = 0; i < 6; i++) { await p.getByRole('button', { name: 'Berikutnya' }).click(); await p.waitForTimeout(250); }
    await p.waitForTimeout(2500);
    t = await body();
    await c.close();
    if (!t.includes('ORG-JAUH')) throw new Error('booking bulan tujuan tidak tampil setelah navigasi');
  });

  // ---------- Dialog konfirmasi aplikasi (pengganti confirm() bawaan) ----------
  await withDb((db) => db.doc('dokumen/dokx').set({ judul: 'Dokumen Uji Hapus', akses: 'publik', kategori: 'Umum', urutan: 1, isPublished: true, tipe: 'link', url: 'https://example.com', views: 0 }));
  const dokExists = () => withDb(async (db) => (await db.doc('dokumen/dokx').get()).exists);
  await step('T4 Hapus dokumen: dialog aplikasi (bukan confirm bawaan) muncul; Batal = data aman; Ya = terhapus', async () => {
    let native = 0; master.on('dialog', (d) => { native++; d.dismiss(); });
    await master.goto(BASE + '/admin/dokumen');
    const del = master.locator('button.btn-act.icon-only.text-red:not([title])').first();
    await del.waitFor({ timeout: 15000 });
    await del.click();
    const dlg = master.locator('[data-notify-confirm]');
    await dlg.getByText('Hapus permanen "Dokumen Uji Hapus"?').waitFor({ timeout: 5000 });
    if (!(await master.getByRole('dialog').count())) throw new Error('dialog tanpa role=dialog');
    await dlg.getByRole('button', { name: 'Batal' }).click();
    await master.waitForTimeout(600);
    if (!(await dokExists())) throw new Error('dokumen terhapus padahal dibatalkan');
    await del.click();
    await dlg.getByRole('button', { name: /^Ya, (lanjutkan|hapus)$/i }).click();
    await master.waitForTimeout(1500);
    if (await dokExists()) throw new Error('dokumen tidak terhapus setelah konfirmasi');
    if (native) throw new Error('masih memakai dialog bawaan browser');
  });
  await step('T4b Esc menutup dialog konfirmasi', async () => {
    await withDb((db) => db.doc('dokumen/doky').set({ judul: 'Dokumen Esc', akses: 'publik', kategori: 'Umum', urutan: 2, isPublished: true, tipe: 'link', url: 'https://example.com', views: 0 }));
    await master.goto(BASE + '/admin/dokumen');
    await master.getByText('Dokumen Esc').first().waitFor({ timeout: 15000 });   // tunggu daftar benar-benar tampil sebelum mengklik
    await master.locator('button.btn-act.icon-only.text-red:not([title])').first().click();
    // pembungkus [data-notify-confirm] tak punya kotak sendiri (isinya position:fixed) -> tunggu isi dialognya
    await master.locator('[data-notify-confirm] .cd-content').waitFor({ timeout: 8000 });
    await master.keyboard.press('Escape');
    await master.locator('[data-notify-confirm]').waitFor({ state: 'detached', timeout: 3000 });
  });

  // ---------- Pustaka pihak ketiga di bawah CSP ketat ----------
  await step('T5 tiket SC dapat diunduh sebagai gambar (html2canvas) di bawah CSP ketat', async () => {
    const { c, p } = await visitor();
    const violations = [];
    p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text().slice(0, 120)); });
    await p.goto(BASE + '/');
    await p.evaluate(() => {
      const state = { usr: { ticketId: 'SC-TESTTIKET', bookingDetails: { organisasi: 'ORG-UJI', lokasi: 'Ruang Uji', tanggal: '1 Januari 2027', waktu: '09:00 - 10:00', namaPic: 'Uji', deskripsi: 'tes' } }, key: 'uji', idx: 1 };
      window.history.pushState(state, '', '/pinjam-sc/sukses');
      window.dispatchEvent(new PopStateEvent('popstate', { state }));
    });
    await p.getByText('SC-TESTTIKET').first().waitFor({ timeout: 10000 });
    const [download] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.locator('button.control-btn.download').click()]);
    const name = download.suggestedFilename();
    await c.close();
    if (name !== 'Tiket-Peminjaman-SC-TESTTIKET.png') throw new Error('nama berkas unduhan: ' + name);
    if (violations.length) throw new Error('pelanggaran CSP: ' + violations[0]);
  });
  await step('T6 drag-and-drop (urut kolom formulir) tetap bergaya & berfungsi di bawah CSP ketat, tanpa pelanggaran', async () => {
    await withDb((db) => db.doc('pengaturan/formPeminjamanConfig').set({ infoKonten: '', fields: [
      { id: 'namaPic', label: 'Nama PIC', type: 'text', order: 1, required: true },
      { id: 'noHp', label: 'Nomor HP', type: 'text', order: 2, required: true },
      { id: 'keperluan', label: 'Keperluan', type: 'text', order: 3, required: false },
    ] }));
    const violations = [];
    master.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text().slice(0, 120)); });
    await master.goto(BASE + '/admin/peminjaman-sc');
    await master.getByRole('button', { name: /Pengaturan/i }).first().click();
    const items = master.locator('[data-rfd-draggable-id]');
    await items.first().waitFor({ timeout: 10000 });
    const order = async () => (await items.allInnerTexts()).map((x) => x.split(String.fromCharCode(10))[0].replace(/[ *]+$/, '').trim());
    const before = await order();
    await master.locator('[data-rfd-drag-handle-draggable-id]').first().focus();
    await master.keyboard.press('Space'); await master.waitForTimeout(250);
    await master.keyboard.press('ArrowDown'); await master.waitForTimeout(400);
    await master.keyboard.press('Space'); await master.waitForTimeout(800);
    const after = await order();
    if (before[0] === after[0]) throw new Error('urutan tidak berubah: ' + before.join(',') + ' -> ' + after.join(','));
    // gaya pustaka harus benar-benar berlaku (cursor grab dari lembar gaya "always")
    const cursor = await master.locator('[data-rfd-drag-handle-draggable-id]').first().evaluate((el) => getComputedStyle(el).cursor);
    if (cursor !== 'grab') throw new Error('gaya pustaka drag tidak berlaku (cursor=' + cursor + ')');
    if (violations.length) throw new Error('pelanggaran CSP: ' + violations[0]);
    return before[0] + ' -> ' + after[0];
  });
  await mctx.close();

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.includes(' ok ')).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
