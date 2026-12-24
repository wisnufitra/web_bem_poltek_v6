// Uji e2e: halaman publik Direktori Organisasi (/direktori) dan Profil Organisasi (/organisasi/:orgId).
// Prasyarat: emulator Auth+Firestore, server statis (port 5055), dan seed organisasi (tests/e2e/seed-organisasi.js).
//
// YANG DIBUTUHKAN DARI SEED (tidak memakai ID tetap; semua penyeleksi berbasis peran/teks/kelas):
//   1. Koleksi `organisasi` berisi minimal satu organisasi untuk SETIAP kategori: BEM, DPM, MM, HIMA, UKM.
//   2. Organisasi-organisasi itu berprofil LENGKAP: tagline, tentang (>= 80 huruf), visi, misi[], programUnggulan[],
//      prestasi[], email/whatsapp, sosial{...}, tags[], dan bernama berbeda satu sama lain.
//   3. Minimal SATU organisasi dengan rekrutmen.buka = true (tanpa batas atau batas di masa depan) dan minimal satu
//      organisasi yang pendaftarannya TIDAK dibuka (supaya filter "Pendaftaran anggota dibuka" mempersempit hasil).
//   4. Minimal SATU organisasi LAMA berkolom minimal (hanya nama, kategori, deskripsi, logo kosong; tanpa kolom baru)
//      supaya terlihat bahwa dokumen lama tidak menampilkan bagian kosong. Total organisasi >= 6.
//   5. Minimal satu organisasi punya tag (tags[]) sehingga deretan chip tag muncul.
// Semua uji hanya membaca; tidak ada yang menulis ke basis data.
const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:5055';
const results = [];
const step = async (name, fn) => {
  try { const n = await fn(); results.push(`  ok    ${name}${n ? '  -> ' + n : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const CATS = ['BEM', 'DPM', 'MM', 'HIMA', 'UKM'];
const CARD = 'article.org-card';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const open = async (opts = {}) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 }, ...opts.ctx });
    if (opts.lang) await ctx.addInitScript((l) => { try { localStorage.setItem('bem:lang', l); } catch (e) { /* abaikan */ } }, opts.lang);
    return { ctx, p: await ctx.newPage() };
  };
  const gotoDir = async (p, qs = '') => {
    await p.goto(`${BASE}/direktori${qs}`);
    await p.getByRole('tab').first().waitFor({ timeout: 20000 });
    await p.locator(`${CARD}, .do-state`).first().waitFor({ timeout: 20000 });
  };
  const names = (p) => p.locator(`${CARD} h3`).allInnerTexts();
  // Jeda singkat: URL berubah lebih dulu, tampilan menyusul satu render kemudian.
  const selectedTab = async (p) => { await p.waitForTimeout(350); return p.locator('[role=tab][aria-selected=true]').first().getAttribute('id'); };

  await step('D1 judul, ringkasan jumlah, enam chip kategori (Semua + BEM/DPM/MM/HIMA/UKM) dengan jumlah', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const count = (await p.locator('.do-count').innerText()).trim();
    const tabs = await p.getByRole('tab').allInnerTexts();
    const ids = await p.getByRole('tab').evaluateAll((els) => els.map((e) => e.id));
    const cards = await p.locator(CARD).count();
    const title = await p.title();
    await p.screenshot({ path: __dirname + '/direktori_desktop.png' });
    await ctx.close();
    if (h1 !== 'Direktori UKM & Ormawa') throw new Error('h1: ' + h1);
    if (!/^\d+ organisasi$/.test(count)) throw new Error('ringkasan: ' + count);
    if (tabs.length !== 6) throw new Error('jumlah chip: ' + tabs.length + ' -> ' + tabs.join(' | '));
    if (ids.join(',') !== ['ALL', ...CATS].map((k) => 'do-tab-' + k).join(',')) throw new Error('urutan chip: ' + ids.join(','));
    if (!tabs.every((t) => /\d/.test(t))) throw new Error('chip tanpa jumlah: ' + tabs.join(' | '));
    if (cards < 6) throw new Error('kartu: ' + cards);
    if (!/^Direktori UKM & Ormawa \| BEM Poltek Nuklir$/.test(title)) throw new Error('title: ' + title);
  });

  await step('D2 setiap kategori dapat dipilih dan hanya menampilkan kategorinya (lencana); URL ikut ?kategori=', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const out = [];
    for (const k of CATS) {
      await p.locator('#do-tab-' + k).click();
      await p.waitForURL((u) => u.searchParams.get('kategori') === k);
      const shown = await p.locator(CARD).count();
      const badges = await p.locator(`${CARD} .org-card-badges .org-badge:first-child`).allInnerTexts();
      const sel = await p.locator('#do-tab-' + k).getAttribute('aria-selected');
      const countTxt = (await p.locator('#do-tab-' + k + ' .do-tab-count').innerText()).trim();
      if (sel !== 'true') throw new Error(k + ': tidak terpilih');
      if (shown < 1) throw new Error(k + ': tidak ada kartu (seed harus punya satu per kategori)');
      if (String(shown) !== countTxt) throw new Error(`${k}: jumlah chip ${countTxt} != kartu ${shown}`);
      if (new Set(badges).size !== 1) throw new Error(k + ': lencana campur: ' + [...new Set(badges)].join(' | '));
      out.push(`${k}=${shown}`);
    }
    await ctx.close();
    return out.join(' ');
  });

  await step('D3 pencarian: cocok nama, tidak peka huruf, hasil diumumkan (aria-live), tidak ada hasil -> keadaan kosong + atur ulang', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const all = await names(p);
    const target = all[all.length - 1];
    const word = target.split(/\s+/).sort((a, b) => b.length - a.length)[0];
    const box = p.getByRole('textbox', { name: 'Cari organisasi' });
    await box.fill(word.toUpperCase());
    await p.waitForFunction((w) => /Organisasi ditampilkan/.test(document.querySelector('.do-results').textContent), word);
    const found = await names(p);
    const status = await p.locator('.do-results').getAttribute('aria-live');
    await p.waitForURL((u) => (u.searchParams.get('q') || '').toLowerCase() === word.toLowerCase());
    await box.fill('zzqxjw-tidak-ada');
    await p.locator('.do-state').waitFor();
    const emptyTxt = (await p.locator('.do-state').innerText()).trim();
    const resetVisible = await p.getByRole('button', { name: /Atur ulang filter/ }).isVisible();
    await p.getByRole('button', { name: /Atur ulang filter/ }).click();
    await p.locator(CARD).first().waitFor();
    const after = await names(p);
    const boxVal = await box.inputValue();
    await ctx.close();
    if (!found.includes(target)) throw new Error(`"${word}" tidak menemukan "${target}": ${found.join(' | ')}`);
    if (found.length > all.length) throw new Error('hasil lebih banyak dari total');
    if (status !== 'polite') throw new Error('aria-live: ' + status);
    if (!/Tidak ada organisasi yang cocok/.test(emptyTxt)) throw new Error('keadaan kosong: ' + emptyTxt);
    if (!resetVisible) throw new Error('tombol atur ulang tidak tampil');
    if (after.length !== all.length || boxVal !== '') throw new Error(`setelah reset: ${after.length}/${all.length}, kotak="${boxVal}"`);
  });

  await step('D4 filter "Pendaftaran anggota dibuka": semua kartu berlencana; mempersempit; ?buka=1; reset', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const before = await p.locator(CARD).count();
    await p.getByRole('checkbox', { name: 'Pendaftaran anggota dibuka' }).check();
    await p.waitForURL((u) => u.searchParams.get('buka') === '1');
    const after = await p.locator(CARD).count();
    const badged = await p.locator(`${CARD} .org-open-badge`).count();
    await p.getByRole('button', { name: /Atur ulang filter/ }).click();
    await p.waitForURL((u) => !u.searchParams.has('buka'));
    await p.waitForTimeout(500);
    const restored = await p.locator(CARD).count();
    const checked = await p.getByRole('checkbox', { name: 'Pendaftaran anggota dibuka' }).isChecked();
    await ctx.close();
    if (after < 1) throw new Error('tidak ada organisasi dengan pendaftaran dibuka (seed)');
    if (after >= before) throw new Error(`tidak mempersempit: ${before} -> ${after}`);
    if (badged !== after) throw new Error(`lencana ${badged} != kartu ${after}`);
    if (restored !== before || checked) throw new Error(`reset: ${restored}/${before} dicentang=${checked}`);
  });

  await step('D5 urutan: Nama A-Z naik; "Pendaftaran dibuka dulu" menaruh berlencana di depan; ?urut= di URL', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const az = await names(p);
    const sorted = [...az].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base', numeric: true }));
    await p.locator('#do-sort-select').selectOption('buka');
    await p.waitForURL((u) => u.searchParams.get('urut') === 'buka');
    await p.waitForTimeout(500); // URL berubah lebih dulu daripada DOM; tunggu daftar selesai diurutkan
    const flags = await p.locator(CARD).evaluateAll((els) => els.map((e) => !!e.querySelector('.org-open-badge')));
    await p.locator('#do-sort-select').selectOption('lengkap');
    await p.waitForURL((u) => u.searchParams.get('urut') === 'lengkap');
    const lengkap = await p.locator(CARD).count();
    await ctx.close();
    if (az.join('|') !== sorted.join('|')) throw new Error('bukan A-Z: ' + az.join(' | '));
    const firstFalse = flags.indexOf(false);
    if (firstFalse !== -1 && flags.slice(firstFalse).includes(true)) throw new Error('urutan buka tidak mengelompok: ' + flags.join(','));
    if (!flags[0]) throw new Error('kartu pertama tidak berpendaftaran terbuka');
    if (lengkap !== az.length) throw new Error('jumlah berubah saat mengurutkan');
  });

  await step('D6 sinkronisasi URL: tautan langsung memulihkan status; tombol Kembali memulihkan chip sebelumnya; muat ulang tetap', async () => {
    const { ctx, p } = await open();
    await gotoDir(p, '?kategori=UKM&buka=1&urut=lengkap');
    const sel0 = await selectedTab(p);
    const chk0 = await p.getByRole('checkbox', { name: 'Pendaftaran anggota dibuka' }).isChecked();
    const sort0 = await p.locator('#do-sort-select').inputValue();
    await p.getByRole('button', { name: /Atur ulang filter/ }).click();
    await p.waitForURL((u) => u.search === '');
    await p.waitForTimeout(500);
    const selReset = await selectedTab(p);
    await p.locator('#do-tab-HIMA').click();
    await p.waitForURL((u) => u.searchParams.get('kategori') === 'HIMA');
    await p.locator('#do-tab-DPM').click();
    await p.waitForURL((u) => u.searchParams.get('kategori') === 'DPM');
    await p.goBack();
    await p.waitForURL((u) => u.searchParams.get('kategori') === 'HIMA');
    const selBack = await selectedTab(p);
    await p.reload();
    await p.getByRole('tab').first().waitFor();
    const selReload = await selectedTab(p);
    await p.goto(`${BASE}/direktori?kategori=BUKAN&urut=acak&q=${'x'.repeat(300)}`);
    await p.getByRole('tab').first().waitFor();
    const selBad = await selectedTab(p);
    const qLen = (await p.getByRole('textbox', { name: 'Cari organisasi' }).inputValue()).length;
    await ctx.close();
    if (sel0 !== 'do-tab-UKM' || !chk0 || sort0 !== 'lengkap') throw new Error(`tautan langsung: ${sel0} ${chk0} ${sort0}`);
    if (selReset !== 'do-tab-ALL') throw new Error('setelah reset: ' + selReset);
    if (selBack !== 'do-tab-HIMA') throw new Error('Kembali: ' + selBack);
    if (selReload !== 'do-tab-HIMA') throw new Error('muat ulang: ' + selReload);
    if (selBad !== 'do-tab-ALL' || qLen > 100) throw new Error(`query rusak: ${selBad}, panjang q=${qLen}`);
  });

  await step('D7 chip kategori dapat dioperasikan keyboard: panah memindah fokus, Enter memilih, hanya satu tab dalam urutan Tab', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    await p.locator('#do-tab-ALL').focus();
    await p.keyboard.press('ArrowRight');
    const f1 = await p.evaluate(() => document.activeElement.id);
    await p.keyboard.press('End');
    const f2 = await p.evaluate(() => document.activeElement.id);
    await p.keyboard.press('Enter');
    await p.waitForURL((u) => u.searchParams.get('kategori') === 'UKM');
    const sel = await selectedTab(p);
    const tabbable = await p.getByRole('tab').evaluateAll((els) => els.filter((e) => e.tabIndex === 0).length);
    const panelLabel = await p.getByRole('tabpanel').getAttribute('aria-labelledby');
    await ctx.close();
    if (f1 !== 'do-tab-BEM' || f2 !== 'do-tab-UKM') throw new Error(`fokus: ${f1} / ${f2}`);
    if (sel !== 'do-tab-UKM' || tabbable !== 1 || panelLabel !== 'do-tab-UKM') throw new Error(`pilihan=${sel} tabbable=${tabbable} panel=${panelLabel}`);
  });

  await step('D8 kartu: tombol Lihat Profil, ikon sosial berlabel (maks 3), maks 3 tag; chip tag menyaring', async () => {
    const { ctx, p } = await open();
    await gotoDir(p);
    const stats = await p.locator(CARD).evaluateAll((els) => els.map((e) => ({
      profile: !!e.querySelector('a[href^="/organisasi/"]'),
      social: e.querySelectorAll('.org-social-link').length,
      unlabeled: Array.from(e.querySelectorAll('.org-social-link')).filter((a) => !a.getAttribute('aria-label')).length,
      tags: e.querySelectorAll('.org-tag').length,
    })));
    if (!stats.every((s) => s.profile)) throw new Error('ada kartu tanpa tautan profil');
    if (stats.some((s) => s.social > 3 || s.tags > 3 || s.unlabeled)) throw new Error('batas/label dilanggar: ' + JSON.stringify(stats.find((s) => s.social > 3 || s.tags > 3 || s.unlabeled)));
    if (!stats.some((s) => s.social > 0)) throw new Error('tidak ada kartu dengan ikon sosial (seed)');
    const chip = p.locator('.do-tagchip').first();
    await chip.waitFor({ timeout: 5000 });
    const total = stats.length;
    await chip.click();
    await p.waitForURL((u) => !!u.searchParams.get('tag'));
    const pressed = await chip.getAttribute('aria-pressed');
    const filtered = await p.locator(CARD).count();
    await ctx.close();
    if (pressed !== 'true') throw new Error('chip tag tidak aria-pressed');
    if (filtered < 1 || filtered > total) throw new Error(`hasil tag: ${filtered}/${total}`);
  });

  await step('P1 profil lengkap (urut Terlengkap): hero, bilah anchor hanya bagian yang ada, tiap anchor menuju bagian nyata, judul dokumen', async () => {
    const { ctx, p } = await open();
    await gotoDir(p, '?urut=lengkap');
    const name = (await p.locator(`${CARD} h3`).first().innerText()).trim();
    await p.locator(CARD).first().getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.waitForURL(/\/organisasi\//);
    // Halaman profil dimuat lazy: tunggu sampai h1-nya benar-benar nama organisasi (bukan h1 direktori yang masih tampil sesaat).
    await p.waitForFunction((n) => { const h = document.querySelector('h1'); return !!h && h.innerText.trim() === n; }, name, { timeout: 20000 });
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const title = await p.title();
    const navLinks = await p.locator('.po-nav-link').evaluateAll((els) => els.map((a) => ({ t: a.textContent, id: (a.getAttribute('href') || '').slice(1) })));
    const missing = await p.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), navLinks.map((l) => l.id));
    const sections = await p.locator('section.po-section').count();
    const emptySections = await p.locator('section.po-section').evaluateAll((els) => els.filter((s) => s.innerText.trim().split('\n').length < 2 && !s.querySelector('img, button, a')).length);
    const share = await p.getByRole('button', { name: 'Bagikan' }).count();
    await p.screenshot({ path: __dirname + '/profil_desktop.png', fullPage: true });
    await ctx.close();
    if (h1 !== name) throw new Error(`h1 "${h1}" != nama kartu "${name}"`);
    if (title !== `${name} | BEM Poltek Nuklir`) throw new Error('title: ' + title);
    if (navLinks.length < 4) throw new Error('bilah anchor terlalu sedikit: ' + navLinks.map((l) => l.t).join(','));
    if (missing.length) throw new Error('anchor tanpa bagian: ' + missing.join(','));
    if (navLinks.length !== sections) throw new Error(`anchor ${navLinks.length} != bagian ${sections}`);
    if (emptySections) throw new Error('bagian kosong dirender: ' + emptySections);
    if (share !== 1) throw new Error('tombol Bagikan: ' + share);
    return navLinks.map((l) => l.t).join(',');
  });

  await step('P2 profil dengan pendaftaran dibuka: kotak pendaftaran + tombol Daftar; organisasi lama (minimal) tanpa bagian kosong', async () => {
    const { ctx, p } = await open();
    await gotoDir(p, '?buka=1');
    await p.locator(CARD).first().getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.waitForURL(/\/organisasi\//);
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    const join = await p.locator('#po-daftar').count();
    const joinBtn = await p.locator('.po-actions a, .po-actions button').filter({ hasText: /^\s*Daftar\s*$/ }).count();
    const badge = await p.locator('.po-hero .org-open-badge').count();
    // organisasi lama: terakhir pada urutan Terlengkap
    await gotoDir(p, '?urut=lengkap');
    const total = await p.locator(CARD).count();
    await p.locator(CARD).nth(total - 1).getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.waitForURL(/\/organisasi\//);
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    await p.waitForTimeout(800);
    const sections = await p.locator('section.po-section').count();
    const emptySections = await p.locator('section.po-section').evaluateAll((els) => els.filter((s) => s.innerText.trim().split('\n').length < 2 && !s.querySelector('img, button, a')).length);
    const over = await overflow(p);
    await ctx.close();
    if (!join || !badge) throw new Error(`kotak pendaftaran=${join} lencana=${badge}`);
    if (!joinBtn) throw new Error('tombol aksi cepat Daftar tidak ada');
    if (emptySections) throw new Error('organisasi lama menampilkan bagian kosong: ' + emptySections);
    if (over > 1) throw new Error('meluap ' + over + 'px');
    return `bagian organisasi terminim=${sections}`;
  });

  await step('P3 galeri dan struktur (bila ada) membuka dialog; Esc menutup; profil tak dikenal -> halaman tidak ditemukan', async () => {
    const { ctx, p } = await open();
    await p.goto(BASE + '/organisasi/id-yang-pasti-tidak-ada-123');
    await p.locator('h1').first().waitFor({ timeout: 20000 });
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const back = await p.getByRole('link', { name: /Kembali ke Direktori/ }).count();
    const title = await p.title();
    await gotoDir(p, '?urut=lengkap');
    await p.locator(CARD).first().getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    await p.waitForTimeout(1000);
    const thumbs = p.locator('.po-thumb');
    let dialog = 'tanpa galeri';
    if (await thumbs.count()) {
      await thumbs.first().click();
      const open1 = await p.getByRole('dialog').count();
      await p.keyboard.press('Escape');
      const open2 = await p.getByRole('dialog').count();
      dialog = `galeri: buka=${open1} setelah Esc=${open2}`;
      if (open1 !== 1 || open2 !== 0) throw new Error(dialog);
    }
    const members = p.locator('.po-member');
    if (await members.count()) {
      await members.first().click();
      const open1 = await p.getByRole('dialog').count();
      const nim = await p.getByRole('dialog').innerText();
      await p.keyboard.press('Escape');
      const open2 = await p.getByRole('dialog').count();
      dialog += ` anggota: buka=${open1} setelah Esc=${open2}`;
      if (open1 !== 1 || open2 !== 0) throw new Error(dialog);
      if (/\bNIM\b/i.test(nim)) throw new Error('NIM tampil di dialog anggota');
    }
    await ctx.close();
    if (h1 !== 'Organisasi Tidak Ditemukan' || !back) throw new Error(`tidak ditemukan: h1="${h1}" tautan kembali=${back}`);
    if (!/^Organisasi Tidak Ditemukan \| BEM Poltek Nuklir$/.test(title)) throw new Error('title: ' + title);
    return dialog;
  });

  await step('R1 tanpa luapan horizontal di 320px: direktori, direktori terfilter, profil lengkap, profil minimal; chip bergulir', async () => {
    const { ctx, p } = await open({ ctx: { viewport: { width: 320, height: 640 } } });
    await gotoDir(p);
    const o1 = await overflow(p);
    const scrollable = await p.locator('.do-tabs').evaluate((el) => el.scrollWidth > el.clientWidth);
    const colsOne = await p.locator(CARD).evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    await p.screenshot({ path: __dirname + '/direktori_hp.png' });
    await p.goto(`${BASE}/direktori?kategori=UKM&buka=1&urut=lengkap&q=a`);
    await p.getByRole('tab').first().waitFor();
    await p.waitForTimeout(600);
    const o2 = await overflow(p);
    await p.goto(`${BASE}/direktori?urut=lengkap`);
    await p.locator(CARD).first().waitFor({ timeout: 20000 });
    await p.locator(CARD).first().getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    await p.waitForTimeout(800);
    const o3 = await overflow(p);
    const navScroll = await p.locator('.po-nav-list').count() ? await p.locator('.po-nav-list').evaluate((el) => el.scrollWidth >= el.clientWidth) : true;
    await p.screenshot({ path: __dirname + '/profil_hp.png', fullPage: true });
    await p.goto(`${BASE}/direktori?urut=lengkap`);
    await p.locator(CARD).first().waitFor({ timeout: 20000 });
    const total = await p.locator(CARD).count();
    await p.locator(CARD).nth(total - 1).getByRole('link', { name: 'Lihat Profil', exact: false }).click();
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    await p.waitForTimeout(800);
    const o4 = await overflow(p);
    await ctx.close();
    if (o1 > 1 || o2 > 1 || o3 > 1 || o4 > 1) throw new Error(`luapan px: direktori=${o1} terfilter=${o2} profil=${o3} minimal=${o4}`);
    if (!scrollable) throw new Error('deretan chip kategori tidak bergulir di 320px');
    if (colsOne !== 1) throw new Error('kartu tidak satu kolom di 320px: kolom=' + colsOne);
    if (!navScroll) throw new Error('bilah anchor');
  });

  await step('R2 target sentuh >= 44px untuk chip kategori, Lihat Profil, kotak cari, centang, pilihan urut (HP)', async () => {
    const { ctx, p } = await open({ ctx: { viewport: { width: 360, height: 740 }, hasTouch: true } });
    await gotoDir(p);
    const small = await p.evaluate(() => {
      const sel = ['.do-tab', `.org-card a.org-btn`, '.do-input', '.do-check', '.do-select', '.do-tagchip', '.org-social-link'];
      const bad = [];
      sel.forEach((s) => document.querySelectorAll(s).forEach((el) => { const r = el.getBoundingClientRect(); if (r.height < 43.5 || (r.width < 43.5 && s !== '.do-tab')) bad.push(`${s}:${Math.round(r.width)}x${Math.round(r.height)}`); }));
      return bad.slice(0, 5);
    });
    await ctx.close();
    if (small.length) throw new Error('target kecil: ' + small.join(', '));
  });

  await step('L1 bahasa Inggris: judul, chip "All", label filter, ringkasan; profil memakai label Inggris', async () => {
    const { ctx, p } = await open({ lang: 'en' });
    await gotoDir(p);
    const h1 = (await p.locator('h1').first().innerText()).trim();
    const allTab = (await p.locator('#do-tab-ALL').innerText()).trim();
    const count = (await p.locator('.do-count').innerText()).trim();
    const hasCheckbox = await p.getByRole('checkbox', { name: 'Member registration open' }).count();
    const hasSearch = await p.getByRole('textbox', { name: 'Search organisations' }).count();
    const cardBtn = await p.locator(CARD).first().getByRole('link', { name: /View profile of/ }).count();
    await p.locator(CARD).first().getByRole('link', { name: /View profile of/ }).click();
    await p.locator('.po-hero').waitFor({ timeout: 20000 });
    const back = await p.getByRole('link', { name: 'Back to Directory' }).count();
    const lang = await p.evaluate(() => document.documentElement.lang);
    await ctx.close();
    if (h1 !== 'Student Organisations Directory') throw new Error('h1: ' + h1);
    if (!/^All\s*\d+$/.test(allTab)) throw new Error('chip semua: ' + JSON.stringify(allTab));
    if (!/^\d+ organisations?$/.test(count)) throw new Error('ringkasan: ' + count);
    if (!hasCheckbox || !hasSearch || !cardBtn) throw new Error(`label Inggris: cek=${hasCheckbox} cari=${hasSearch} kartu=${cardBtn}`);
    if (!back || lang !== 'en') throw new Error(`profil: kembali=${back} lang=${lang}`);
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e.message.split('\n')[0]); process.exit(2); });
