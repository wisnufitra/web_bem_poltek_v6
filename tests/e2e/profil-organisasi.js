// Uji e2e: halaman pengelola "Profil Organisasi" (/admin/profil-organisasi) untuk admin organisasi dan Master.
// Prasyarat: emulator Auth+Firestore (aturan proyek, termasuk match /organisasi versi baru), server statis, `npm run e2e:seed`, lalu seed tambahan.
//
// KEBUTUHAN SEED (tests/e2e/seed-organisasi.js, disediakan oleh pemilik proyek; dijalankan SETELAH seed.js dan harus MENAMBAH, bukan menghapus, isi uids.json):
//   - users/{uid}: kunci 'hima' -> hima@e2e.test, sandi sama dengan uids.json.password,
//       { role_global: 'admin', namaTampilan: 'Admin Hima', email, isVerifiedStudent: true,
//         assignments: [{ entity_id: 'hima_elins', entity_name: 'HIMA Elins', position: 'Ketua', division: 'Inti', role: 'ketua' }],
//         assignedEntityIds: ['hima_elins'] }       (akun Auth dengan email terverifikasi, seperti seed.js)
//   - organisasi/hima_elins : { nama: 'HIMA Elins', kategori: 'HIMA', deskripsi: '', logo: '', adminUID: '', kontak: '', sosmed: '', galeriFoto: [] }
//       (dokumen gaya lama TANPA kolom profil baru; tagline sengaja belum ada)
//   - organisasi/ukm_seni   : { nama: 'UKM Seni', kategori: 'UKM', deskripsi: '', logo: '', adminUID: '', kontak: '', sosmed: '', galeriFoto: [] }
//   - uids.json harus memuat kunci 'master' (sudah ada) dan 'v1' (mahasiswa biasa, sudah ada di seed.js).
// Skrip ini mengubah organisasi/hima_elins (tagline); jalankan ulang seed untuk mengembalikannya.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const TAGLINE = `Tagline uji ${Date.now()}`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const open = async (opts = {}) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 }, ...opts.ctx });
    return { ctx, p: await ctx.newPage() };
  };
  const login = async (page, key) => {
    await page.goto(BASE + '/login');
    await page.fill('input[type=email]', `${key}@e2e.test`);
    await page.fill('input[type=password]', password);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
  };
  const bukaHalaman = async (p) => {
    await p.goto(BASE + '/admin/profil-organisasi');
    await p.locator('.po-page').waitFor({ timeout: 20000 });
    await p.locator('.po-savebar').waitFor({ timeout: 20000 });
  };
  const menuTexts = async (p) => {
    await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450);
    return (await p.locator('.admin-nav-link').allInnerTexts()).map((s) => s.trim());
  };

  await step('Q1 menu "Profil Organisasi" tampil untuk admin hima, tepat sesudah Profil Saya di antara alat admin; tidak tampil untuk mahasiswa biasa', async () => {
    const a = await open();
    await login(a.p, 'hima');
    await a.p.goto(BASE + '/admin');
    await a.p.locator('[data-testid=admin-page-title]').waitFor({ timeout: 20000 });
    const linksHima = await menuTexts(a.p);
    await a.ctx.close();
    const b = await open();
    await login(b.p, 'v1');
    await b.p.goto(BASE + '/admin/pemilihan');
    await b.p.locator('.admin-mobile-header').waitFor({ timeout: 20000 });
    const linksV1 = await menuTexts(b.p);
    await b.ctx.close();
    if (!linksHima.includes('Profil Organisasi')) throw new Error('menu tidak ada untuk hima: ' + linksHima.join(' | '));
    if (linksHima.indexOf('Profil Saya') < 0 || linksHima.indexOf('Profil Organisasi') < linksHima.indexOf('Profil Saya')) throw new Error('urutan menu: ' + linksHima.join(' | '));
    if (linksV1.includes('Profil Organisasi')) throw new Error('menu tampil untuk mahasiswa biasa');
  });

  await step('Q2 mahasiswa biasa yang membuka alamat langsung ditolak halaman', async () => {
    const { ctx, p } = await open();
    await login(p, 'v1');
    await p.goto(BASE + '/admin/profil-organisasi');
    await p.locator('.admin-content').waitFor({ timeout: 20000 });
    await p.waitForTimeout(800);
    const txt = await p.locator('.admin-content').innerText();
    const ada = await p.locator('.po-page').count();
    await ctx.close();
    if (ada) throw new Error('halaman pengelola ter-render untuk mahasiswa biasa');
    if (!/Akses ditolak/.test(txt)) throw new Error('pesan penolakan tidak tampil: ' + txt.slice(0, 120));
  });

  await step('Q3 halaman memuat organisasi admin hima (HIMA Elektronika Instrumentasi), lencana kategori, meter kelengkapan, tanpa pilihan organisasi lain', async () => {
    const { ctx, p } = await open();
    await login(p, 'hima');
    await bukaHalaman(p);
    const title = (await p.locator('.po-title').innerText()).trim();
    const badge = (await p.locator('.po-badge').innerText()).trim();
    const pct = await p.locator('.po-bar').getAttribute('aria-valuenow');
    const selects = await p.locator('#po-org-select').count();
    const body = await p.locator('.po-page').innerText();
    const publik = await p.locator('a:has-text("Lihat Halaman Publik")').getAttribute('href');
    const state = (await p.locator('.po-state').innerText()).trim();
    await ctx.close();
    if (title !== 'HIMA Elektronika Instrumentasi') throw new Error('judul: ' + title);
    if (badge !== 'HIMA') throw new Error('lencana: ' + badge);
    if (pct === null || Number.isNaN(Number(pct)) || Number(pct) < 0 || Number(pct) > 100) throw new Error('kelengkapan tak wajar: ' + pct);
    if (selects !== 0) throw new Error('admin satu organisasi tidak boleh melihat pilihan organisasi');
    if (/UKM Seni dan Budaya/.test(body)) throw new Error('nama organisasi lain bocor di halaman');
    if (publik !== '/organisasi/hima_elins') throw new Error('tautan publik: ' + publik);
    if (!/Semua perubahan tersimpan/.test(state)) throw new Error('keadaan awal: ' + state);
  });

  await step('Q4 isi tagline lalu Simpan berhasil; setelah muat ulang nilainya bertahan; Simpan nonaktif lagi', async () => {
    const { ctx, p } = await open();
    await login(p, 'hima');
    await bukaHalaman(p);
    const save = p.getByRole('button', { name: 'Simpan', exact: true });
    const awalNonaktif = await save.isDisabled();
    await p.getByLabel('Tagline', { exact: true }).fill(TAGLINE);
    const aktif = !(await save.isDisabled());
    const stateDirty = (await p.locator('.po-state').innerText()).trim();
    await save.click();
    await p.waitForFunction(() => /Semua perubahan tersimpan/.test((document.querySelector('.po-state') || {}).textContent || ''), null, { timeout: 20000 });
    await p.reload();
    await p.locator('.po-savebar').waitFor({ timeout: 20000 });
    const nilai = await p.getByLabel('Tagline', { exact: true }).inputValue();
    const diperbarui = await p.locator('.po-head .po-sub').last().innerText();
    await ctx.close();
    if (!awalNonaktif) throw new Error('Simpan aktif padahal tidak ada perubahan');
    if (!aktif || !/belum disimpan/.test(stateDirty)) throw new Error('Simpan tidak aktif setelah mengetik: ' + stateDirty);
    if (nilai !== TAGLINE) throw new Error('nilai tidak bertahan: ' + nilai);
    if (!/Terakhir diperbarui/.test(diperbarui)) throw new Error('keterangan pembaruan tak tampil: ' + diperbarui);
  });

  await step('Q5 tagline muncul di halaman publik /organisasi/hima_elins (tanpa login)', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/organisasi/hima_elins');
    await p.waitForFunction((t) => document.body.innerText.includes(t), TAGLINE, { timeout: 20000 });
    await ctx.close();
  });

  await step('Q6 isian tidak valid (e-mail salah) ditolak dengan galat per kolom dan tidak menulis ke Firestore', async () => {
    const { ctx, p } = await open();
    await login(p, 'hima');
    await bukaHalaman(p);
    await p.locator('#po-sec-kontak .po-sec-toggle').click();
    await p.getByLabel('E-mail', { exact: true }).fill('bukan-email');
    await p.getByRole('button', { name: 'Simpan', exact: true }).click();
    await p.locator('.po-error').first().waitFor({ timeout: 10000 });
    const galat = (await p.locator('.po-error').first().innerText()).trim();
    const stillDirty = /belum disimpan/.test(await p.locator('.po-state').innerText());
    await p.reload();
    await p.locator('.po-savebar').waitFor({ timeout: 20000 });
    await p.locator('#po-sec-kontak .po-sec-toggle').click();
    const emailTersimpan = await p.getByLabel('E-mail', { exact: true }).inputValue();
    await ctx.close();
    if (!/e-mail/i.test(galat)) throw new Error('pesan galat: ' + galat);
    if (!stillDirty) throw new Error('keadaan berubah menjadi tersimpan padahal galat');
    if (emailTersimpan === 'bukan-email') throw new Error('nilai tidak valid tertulis ke Firestore');
  });

  await step('Q7 perubahan belum disimpan: mengeklik menu memunculkan peringatan; "Tetap di sini" bertahan, "Tinggalkan" berpindah', async () => {
    const { ctx, p } = await open();
    await login(p, 'hima');
    await bukaHalaman(p);
    await p.getByLabel('Tagline', { exact: true }).fill('perubahan belum disimpan');
    await p.locator('.admin-mobile-header button').first().click(); await p.waitForTimeout(450);
    await p.locator('.admin-nav-link', { hasText: 'Profil Saya' }).first().click();
    await p.getByRole('button', { name: 'Tetap di sini' }).waitFor({ timeout: 8000 });
    await p.getByRole('button', { name: 'Tetap di sini' }).click();
    await p.waitForTimeout(300);
    const masihDi = new URL(p.url()).pathname;
    const teks = await p.getByLabel('Tagline', { exact: true }).inputValue();
    await p.locator('.admin-nav-link', { hasText: 'Profil Saya' }).first().click().catch(() => {});
    await p.getByRole('button', { name: 'Tinggalkan' }).waitFor({ timeout: 8000 });
    await p.getByRole('button', { name: 'Tinggalkan' }).click();
    await p.waitForURL(/\/admin\/profil$/, { timeout: 10000 });
    await ctx.close();
    if (masihDi !== '/admin/profil-organisasi') throw new Error('berpindah padahal memilih tetap: ' + masihDi);
    if (teks !== 'perubahan belum disimpan') throw new Error('isian hilang: ' + teks);
  });

  await step('Q8 Master: bisa memilih organisasi mana pun (HIMA Elektronika Instrumentasi dan UKM Seni dan Budaya), judul mengikuti pilihan', async () => {
    const { ctx, p } = await open();
    await login(p, 'master');
    await bukaHalaman(p);
    const opts = await p.locator('#po-org-select option').allInnerTexts();
    await p.selectOption('#po-org-select', 'ukm_seni');
    await p.waitForFunction(() => (document.querySelector('.po-title') || {}).textContent === 'UKM Seni dan Budaya', null, { timeout: 15000 });
    await p.selectOption('#po-org-select', 'hima_elins');
    await p.waitForFunction(() => (document.querySelector('.po-title') || {}).textContent === 'HIMA Elektronika Instrumentasi', null, { timeout: 15000 });
    await ctx.close();
    if (!opts.some((o) => /HIMA Elektronika Instrumentasi/.test(o)) || !opts.some((o) => /UKM Seni dan Budaya/.test(o))) throw new Error('pilihan: ' + opts.join(' | '));
  });

  await step('Q9 Master menyimpan profil organisasi lain (UKM Seni dan Budaya) -> berhasil', async () => {
    const { ctx, p } = await open();
    await login(p, 'master');
    await bukaHalaman(p);
    await p.selectOption('#po-org-select', 'ukm_seni');
    await p.waitForFunction(() => (document.querySelector('.po-title') || {}).textContent === 'UKM Seni dan Budaya', null, { timeout: 15000 });
    await p.getByLabel('Tagline', { exact: true }).fill('Tagline dari Master');
    await p.getByRole('button', { name: 'Simpan', exact: true }).click();
    await p.waitForFunction(() => /Semua perubahan tersimpan/.test((document.querySelector('.po-state') || {}).textContent || ''), null, { timeout: 20000 });
    await ctx.close();
  });

  await step('Q10 HP 320px: semua bagian dibuka tanpa luapan mendatar; bilah simpan terlihat di dasar layar; target sentuh >= 44px', async () => {
    const { ctx, p } = await open({ ctx: { viewport: { width: 320, height: 640 } } });
    await login(p, 'hima');
    await bukaHalaman(p);
    const toggles = p.locator('.po-sec-toggle');
    const n = await toggles.count();
    for (let i = 0; i < n; i++) {
      const t = toggles.nth(i);
      if ((await t.getAttribute('aria-expanded')) !== 'true') await t.click();
    }
    // tambah satu butir tiap daftar supaya baris, tombol ikon, dan kartu ikut terukur
    for (const label of ['Tambah misi', 'Tambah program', 'Tambah prestasi']) await p.getByRole('button', { name: label }).click();
    await p.getByLabel('Tambah tag', { exact: true }).fill('riset, robotika');
    // Koma pada isian tag sudah menambahkan chip sendiri; tombol Tambah mungkin nonaktif (draf kosong), jadi opsional.
    await p.getByRole('button', { name: 'Tambah', exact: true }).first().click({ timeout: 1500 }).catch(() => {});
    const over = await overflow(p);
    const kecil = await p.evaluate(() => Array.from(document.querySelectorAll('.po-page button, .po-page .po-btn, .po-page select, .po-page input:not([type=file]):not([type=checkbox])'))
      .filter((el) => el.offsetParent !== null).map((el) => ({ h: el.getBoundingClientRect().height, c: el.className, t: (el.textContent || el.getAttribute('aria-label') || '').slice(0, 24) }))
      .filter((x) => x.h < 43.5 && !/po-chip-x|po-miss/.test(x.c)));
    const bar = await p.locator('.po-savebar').evaluate((el) => { const r = el.getBoundingClientRect(); return { bottom: Math.round(r.bottom), vh: window.innerHeight }; });
    await p.screenshot({ path: __dirname + '/profil_organisasi_hp.png', fullPage: false });
    await ctx.close();
    if (over > 1) throw new Error('meluap ' + over + 'px');
    if (kecil.length) throw new Error('target sentuh < 44px: ' + JSON.stringify(kecil.slice(0, 4)));
    if (Math.abs(bar.bottom - bar.vh) > 2) throw new Error('bilah simpan tidak menempel di dasar: ' + JSON.stringify(bar));
  });

  await step('Q11 aturan Firestore (REST + token Auth emulator): hima boleh ubah tagline hima_elins, DITOLAK untuk ukm_seni, nama, dan kategori; mahasiswa biasa ditolak', async () => {
    const signIn = async (key) => {
      const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: `${key}@e2e.test`, password, returnSecureToken: true }),
      }).then((x) => x.json());
      if (!r.idToken) throw new Error('masuk REST gagal untuk ' + key + ': ' + JSON.stringify(r).slice(0, 120));
      return r.idToken;
    };
    const patch = async (token, id, field, value) => {
      const r = await fetch(`http://127.0.0.1:8090/v1/projects/bem-poltek/databases/(default)/documents/organisasi/${id}?updateMask.fieldPaths=${field}`, {
        method: 'PATCH', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { [field]: { stringValue: value } } }),
      });
      return r.status;
    };
    const hima = await signIn('hima');
    const v1 = await signIn('v1');
    const got = {
      hima_sendiri: await patch(hima, 'hima_elins', 'tagline', TAGLINE),
      hima_lain: await patch(hima, 'ukm_seni', 'tagline', 'bajakan'),
      hima_nama: await patch(hima, 'hima_elins', 'nama', 'Nama Baru'),
      hima_kategori: await patch(hima, 'hima_elins', 'kategori', 'BEM'),
      hima_kolom_asing: await patch(hima, 'hima_elins', 'kolomBaru', 'x'),
      mhs: await patch(v1, 'hima_elins', 'tagline', 'bajakan'),
    };
    if (got.hima_sendiri !== 200) throw new Error('admin sendiri seharusnya 200: ' + JSON.stringify(got));
    for (const k of ['hima_lain', 'hima_nama', 'hima_kategori', 'hima_kolom_asing', 'mhs']) if (got[k] !== 403) throw new Error(`${k} seharusnya 403: ` + JSON.stringify(got));
    return JSON.stringify(got);
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
