// Uji e2e Pengumuman (1 Nov 2026): siapa melihat apa (tamu / mahasiswa / Master), draft tidak bocor, kedaluwarsa berlaku sampai akhir hari,
// dan penerbitan ke publik oleh Master wajib lewat dialog konfirmasi. Prasyarat: emulator Auth+Firestore, server statis, `npm run e2e:seed`.
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app');
require('firebase/compat/firestore');
const TS = firebase.firestore.Timestamp;
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');

const results = [];
const step = async (name, fn) => {
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};

const akhirHari = (offsetHari) => { const d = new Date(); d.setDate(d.getDate() + offsetHari); d.setHours(23, 59, 59, 999); return TS.fromDate(d); };
const DOC = (judul, extra) => ({ judul, isi: `Isi ${judul}`, kategori: 'info', isPublished: true, createdAt: TS.now(), pembuatUid: 'seed', pembuat: 'Seed', tautan: null, expiresAt: null, ...extra });

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });
  const withDb = async (fn) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); }); return out; };
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const login = async (page, who) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${who}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
  };
  const judulDiHalaman = async (page) => {
    await page.goto(BASE + '/pengumuman');
    await page.locator('h1').first().waitFor({ timeout: 20000 });
    await page.waitForSelector('article, .pg-empty-state', { timeout: 20000 });
    await page.waitForTimeout(800);
    return page.locator('article h2.pg-card-title').allInnerTexts();
  };

  const IDS = { umumTerbit: 'p_umum_terbit', umumDraft: 'p_umum_draft' };
  await withDb(async (db) => {
    const ref = (id) => db.doc(`pengumuman/${id}`);
    await ref(IDS.umumTerbit).set(DOC('UMUM-TERBIT', { targetType: 'umum' }));
    await ref(IDS.umumDraft).set(DOC('UMUM-DRAFT', { targetType: 'umum', isPublished: false }));
    await ref('p_umum_hari_ini').set(DOC('UMUM-HARI-INI', { targetType: 'umum', expiresAt: akhirHari(0) }));
    await ref('p_umum_lewat').set(DOC('UMUM-KEDALUWARSA', { targetType: 'umum', expiresAt: akhirHari(-1) }));
    await ref('p_mhs').set(DOC('MHS-TERBIT', { targetType: 'mahasiswa' }));
    await ref('p_semua_lama').set(DOC('SEMUA-ALIAS-LAMA', { targetType: 'semua' }));
    await ref('p_pengurus').set(DOC('PENGURUS-TERBIT', { targetType: 'pengurus' }));
    await ref('p_org').set(DOC('ORG-TERBIT', { targetType: 'organisasi', targetEntityIds: ['org_tidak_dimiliki'], targetEntityNames: ['Org Lain'] }));
    await ref('p_tipe_aneh').set(DOC('TIPE-TIDAK-DIKENAL', { targetType: 'rahasia' }));
  });

  const cek = (judul, ada, tidak) => {
    const hilang = ada.filter((j) => !judul.includes(j));
    const bocor = tidak.filter((j) => judul.includes(j));
    if (hilang.length || bocor.length) throw new Error(`seharusnya ada: [${hilang.join(', ')}] | seharusnya TIDAK ada: [${bocor.join(', ')}] | tampil: [${judul.join(', ')}]`);
  };

  await step('P1 tamu (tanpa login): hanya pengumuman umum yang terbit dan belum kedaluwarsa', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const judul = await judulDiHalaman(p);
    const notice = await p.locator('.pg-anon-notice').count();
    const dots = await p.locator('.pg-unread-dot').count();
    await ctx.close();
    cek(judul, ['UMUM-TERBIT', 'UMUM-HARI-INI'], ['UMUM-DRAFT', 'UMUM-KEDALUWARSA', 'MHS-TERBIT', 'SEMUA-ALIAS-LAMA', 'PENGURUS-TERBIT', 'ORG-TERBIT', 'TIPE-TIDAK-DIKENAL']);
    if (!notice) throw new Error('pemberitahuan tamu tidak tampil');
    if (dots) throw new Error('tamu melihat titik "belum dibaca" (' + dots + ')');
  });

  await step('P2 mahasiswa login: umum + semua mahasiswa (+alias lama); bukan pengurus/organisasi lain/draft/kedaluwarsa', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'v1');
    const judul = await judulDiHalaman(p);
    const notice = await p.locator('.pg-anon-notice').count();
    await ctx.close();
    cek(judul, ['UMUM-TERBIT', 'UMUM-HARI-INI', 'MHS-TERBIT', 'SEMUA-ALIAS-LAMA'], ['UMUM-DRAFT', 'UMUM-KEDALUWARSA', 'PENGURUS-TERBIT', 'ORG-TERBIT', 'TIPE-TIDAK-DIKENAL']);
    if (notice) throw new Error('pemberitahuan tamu tampil untuk pengguna login');
  });

  await step('P3 Master: melihat juga pengumuman pengurus dan organisasi, tetap tanpa draft/kedaluwarsa/tipe tak dikenal', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'master');
    const judul = await judulDiHalaman(p);
    await ctx.close();
    cek(judul, ['UMUM-TERBIT', 'MHS-TERBIT', 'PENGURUS-TERBIT', 'ORG-TERBIT'], ['UMUM-DRAFT', 'UMUM-KEDALUWARSA', 'TIPE-TIDAK-DIKENAL']);
  });

  await step('P4 aturan basis data: tamu tidak bisa membaca DRAFT langsung lewat API, tetapi bisa membaca yang terbit', async () => {
    const get = async (id) => (await fetch(`http://127.0.0.1:8090/v1/projects/bem-poltek/databases/(default)/documents/pengumuman/${id}`)).status;
    const draft = await get(IDS.umumDraft);
    const terbit = await get(IDS.umumTerbit);
    const mhs = await get('p_mhs');
    if (draft !== 403) throw new Error('draft umum terbaca tamu, status ' + draft);
    if (mhs !== 403) throw new Error('pengumuman mahasiswa terbaca tamu, status ' + mhs);
    if (terbit !== 200) throw new Error('pengumuman umum terbit TIDAK terbaca tamu, status ' + terbit);
    return `draft=${draft}, mahasiswa=${mhs}, umum-terbit=${terbit}`;
  });

  await step('P5 Master: daftar kelola menampilkan draft dan lencana kedaluwarsa', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await login(p, 'master');
    await p.goto(BASE + '/admin/pengumuman');
    await p.getByText('UMUM-DRAFT').first().waitFor({ timeout: 20000 });
    const teks = await p.locator('.ap-announcement-list').innerText();
    await ctx.close();
    if (!/UMUM-DRAFT/.test(teks)) throw new Error('draft tidak tampil di daftar kelola');
    if (!/Kedaluwarsa/i.test(teks)) throw new Error('lencana kedaluwarsa tidak tampil');
  });

  await step('P6 Master menerbitkan ke publik: wajib lewat dialog konfirmasi; batal = tidak tersimpan; ya = tersimpan umum+terbit', async () => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const p = await ctx.newPage();
    let native = 0; p.on('dialog', (d) => { native++; d.dismiss(); });
    await login(p, 'master');
    await p.goto(BASE + '/admin/pengumuman');
    await p.getByRole('button', { name: /Tambah Pengumuman Baru/ }).click();
    await p.fill('#ap-judul', 'UJI-PUBLIK-BARU');
    await p.fill('#ap-isi', 'Isi uji penerbitan publik.');
    await p.getByRole('radio', { name: /Umum|Publik/ }).first().check({ force: true });
    await p.getByRole('button', { name: /Terbitkan Sekarang/ }).click();
    const dlg = p.getByRole('dialog').first();
    await dlg.waitFor({ timeout: 8000 });
    const ada = async () => withDb(async (db) => (await db.collection('pengumuman').where('judul', '==', 'UJI-PUBLIK-BARU').get()).docs.map((d) => d.data()));
    await dlg.getByRole('button', { name: /Batal/ }).click();
    await p.waitForTimeout(800);
    if ((await ada()).length) throw new Error('tersimpan padahal dialog dibatalkan');
    await p.getByRole('button', { name: /Terbitkan Sekarang/ }).click();
    await p.getByRole('dialog').first().getByRole('button', { name: /Ya, Terbitkan/ }).click();
    await p.waitForTimeout(1800);
    const docs = await ada();
    await ctx.close();
    if (native) throw new Error('memakai dialog bawaan browser (' + native + 'x)');
    if (docs.length !== 1) throw new Error('jumlah dokumen: ' + docs.length);
    const d = docs[0];
    if (d.targetType !== 'umum' || d.isPublished !== true) throw new Error(`targetType=${d.targetType} isPublished=${d.isPublished}`);
    if (d.expiresAt) throw new Error('expiresAt seharusnya kosong');
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
