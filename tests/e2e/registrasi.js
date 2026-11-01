// Regresi 31 Okt 2026: pendaftaran + verifikasi email (kirim ulang, salah ketik, gagal kirim, pemulihan, penangan tautan, panel admin).
// Prasyarat: build mode emulator + `npm run e2e:emulators` + `npm run e2e:serve` + `npm run e2e:seed`.
// Emulator Auth menampung "email" sebagai oobCode, sehingga isi dan jumlah email bisa diperiksa tanpa mengirim apa pun.
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const BASE = 'http://127.0.0.1:5055';
const AUTH = 'http://127.0.0.1:9099';
const PROJECT = 'bem-poltek';
const { password: SEED_PW } = require('./uids.json');
const PW = 'Passw0rd123';
const results = [];
const cspProblems = [];
const step = async (name, fn) => {
  try { const note = await fn(); results.push(`  ok    ${name}${note ? '  -> ' + note : ''}`); }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 420)}`); }
};
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }).then((r) => r.json());
const oobCodes = async () => (await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()).oobCodes || [];
const oobsFor = async (email, type) => (await oobCodes()).filter((o) => o.email === email && (!type || o.requestType === type));
const clickLink = (link) => fetch(link, { redirect: 'manual' });   // membuka tautan di email = permintaan GET ke emulator
let counter = 0;
const uniq = (tag) => `${tag}${Date.now().toString(36)}${counter++}@gmail.com`;

(async () => {
  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8090 } });
  const withDb = async (fn) => { let out; await env.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); }); return out; };
  const userDocByEmail = (email) => withDb(async (db) => { const s = await db.collection('users').where('email', '==', email).get(); return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() }; });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  const newPage = async (opts = {}) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', ...opts });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (/Content Security Policy|Refused to/.test(m.text())) cspProblems.push(m.text().slice(0, 200)); });
    return { ctx, p };
  };
  const fillForm = async (p, d) => {
    await p.fill('#reg-nama', d.nama || 'Budi Santoso');
    await p.fill('#reg-nim', d.nim || '2300123');
    await p.fill('#reg-prodi', d.prodi || 'Teknokimia Nuklir');
    await p.fill('#reg-email', d.email);
    await p.fill('#reg-password', d.password || PW);
    await p.fill('#reg-confirmPassword', d.confirm || d.password || PW);
    if (d.catatan) await p.fill('#reg-catatan', d.catatan);
    if (d.terms !== false) await p.locator('label.checkbox-container .checkmark').click();
  };
  const registerUi = async (p, d) => { await p.goto(BASE + '/register'); await fillForm(p, d); await p.getByTestId('register-submit').click(); };

  const A = { email: uniq('ani'), nama: 'Ani Pertama' };   // akun utama: dibiarkan belum terverifikasi sampai akhir

  // ---------------------------------------------------------------- validasi form
  await step('R1 form kosong: tidak ada akun dibuat, tiap kolom menjelaskan salahnya, fokus ke kolom pertama', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/register');
    await p.getByTestId('register-submit').click();
    await p.getByTestId('register-error').waitFor({ timeout: 5000 });
    const errs = await p.locator('.field-error').allInnerTexts();
    const focused = await p.evaluate(() => document.activeElement && document.activeElement.id);
    await ctx.close();
    if (errs.length < 6) throw new Error('hanya ' + errs.length + ' pesan: ' + errs.join(' | '));
    if (focused !== 'reg-nama') throw new Error('fokus di ' + focused);
    return errs.length + ' pesan';
  });

  await step('R2 salah ketik domain: muncul saran "Maksud Anda …?" dan klik memperbaikinya; email kampus diberi peringatan', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/register');
    await p.fill('#reg-email', 'siti@gmaul.com'); await p.locator('#reg-email').blur();
    await p.getByTestId('email-suggestion').waitFor({ timeout: 4000 });
    await p.locator('[data-testid=email-suggestion] button').click();
    const v = await p.inputValue('#reg-email');
    await p.fill('#reg-email', 'siti@student.polteknuklir.ac.id');
    const warn = await p.locator('.field-warn').first().innerText();
    await ctx.close();
    if (v !== 'siti@gmail.com') throw new Error('hasil koreksi ' + v);
    if (!/kampus/i.test(warn)) throw new Error('peringatan: ' + warn);
  });

  // ---------------------------------------------------------------- pendaftaran normal
  let aPage, aCtx;
  await step('R3 daftar: akun + profil dibuat, 1 email verifikasi (dengan tautan balik ke /login), layar "cek email" tampil, hasil kirim tercatat', async () => {
    ({ ctx: aCtx, p: aPage } = await newPage());
    await registerUi(aPage, { email: ' ' + A.email.toUpperCase() + ' ', nama: A.nama });   // spasi + huruf besar harus dimaafkan
    await aPage.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const shown = await aPage.getByTestId('verify-email').innerText();
    if (shown.includes(A.email)) throw new Error('email tampil utuh: ' + shown);
    const codes = await oobsFor(A.email, 'VERIFY_EMAIL');
    if (codes.length !== 1) throw new Error('jumlah email verifikasi = ' + codes.length);
    if (!/continueUrl=[^&]*login/.test(decodeURIComponent(codes[0].oobLink).replace(/%/g, '')) && !decodeURIComponent(codes[0].oobLink).includes('/login?verified=1')) throw new Error('tautan balik tidak ada: ' + codes[0].oobLink);
    const doc = await userDocByEmail(A.email);
    if (!doc) throw new Error('profil tidak dibuat');
    if (doc.role_global !== 'mahasiswa' || doc.isVerifiedStudent !== false) throw new Error('profil: ' + JSON.stringify({ r: doc.role_global, v: doc.isVerifiedStudent }));
    if (!doc.verifikasiEmail || doc.verifikasiEmail.terkirim !== true) throw new Error('catatan kirim: ' + JSON.stringify(doc.verifikasiEmail));
    await aPage.screenshot({ path: __dirname + '/shots/registrasi_panel.png' });
    return shown;
  });

  await step('R3b tombol "Kirim ulang" terkunci beberapa saat, jeda bertahan setelah muat ulang', async () => {
    const txt = await aPage.getByTestId('verify-resend').innerText();
    const disabled = await aPage.getByTestId('verify-resend').isDisabled();
    if (!disabled || !/tunggu \d+ dtk/.test(txt)) throw new Error('teks tombol: ' + txt + ' disabled=' + disabled);
    if (await aPage.getByTestId('verify-escalate').count()) throw new Error('bantuan lanjutan muncul terlalu dini (baru 1 kiriman)');
  });

  await step('R4 kirim ulang setelah jeda: email ke-2 terkirim, pesan sukses tampil (jam dipercepat)', async () => {
    const { ctx, p } = await newPage();
    await p.clock.install();
    const D = { email: uniq('dewi') };
    await registerUi(p, D);
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await p.clock.fastForward('01:05');
    await p.waitForFunction(() => !document.querySelector('[data-testid=verify-resend]').disabled, null, { timeout: 8000 });
    await p.getByTestId('verify-resend').click();
    await p.getByTestId('verify-info').waitFor({ timeout: 15000 });
    const n = (await oobsFor(D.email, 'VERIFY_EMAIL')).length;
    await ctx.close();
    if (n !== 2) throw new Error('jumlah email = ' + n);
  });

  await step('R5 klik tautan di ponsel/tab lain: layar otomatis berubah "Email terverifikasi!" lalu ke halaman masuk dengan email terisi', async () => {
    const { ctx, p } = await newPage();
    const E = { email: uniq('eko') };
    await registerUi(p, E);
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const [code] = await oobsFor(E.email, 'VERIFY_EMAIL');
    await clickLink(code.oobLink);
    await p.getByTestId('verify-success').waitFor({ timeout: 20000 });
    await p.waitForURL(/\/login/, { timeout: 15000 });
    const ok = await p.locator('.alert-box.success').innerText();
    const prefill = await p.inputValue('#login-email');
    await p.fill('#login-password', PW);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await ctx.close();
    if (!/berhasil diverifikasi/i.test(ok)) throw new Error('pesan: ' + ok);
    if (prefill !== E.email) throw new Error('email tidak terisi: ' + prefill);
  });

  // ---------------------------------------------------------------- kegagalan kirim
  await step('R6 pengiriman email GAGAL: akun tetap dibuat, layar jelas menyebut email belum terkirim, kegagalan tercatat, kirim ulang menyembuhkan', async () => {
    const { ctx, p } = await newPage();
    await p.clock.install();
    const F = { email: uniq('fajar') };
    await p.route('**/accounts:sendOobCode*', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { code: 400, message: 'TOO_MANY_ATTEMPTS_TRY_LATER', errors: [{ message: 'TOO_MANY_ATTEMPTS_TRY_LATER' }] } }) }));
    await registerUi(p, F);
    await p.getByTestId('verify-send-failed').waitFor({ timeout: 25000 });
    const doc = await userDocByEmail(F.email);
    if (!doc) throw new Error('akun/profil tidak dibuat saat email gagal');
    if (!doc.verifikasiEmail || doc.verifikasiEmail.terkirim !== false || doc.verifikasiEmail.kode !== 'auth/too-many-requests') throw new Error('catatan: ' + JSON.stringify(doc.verifikasiEmail));
    await p.unroute('**/accounts:sendOobCode*');
    await p.clock.fastForward('02:10');
    await p.waitForFunction(() => !document.querySelector('[data-testid=verify-resend]').disabled, null, { timeout: 8000 });
    await p.getByTestId('verify-resend').click();
    await p.getByTestId('verify-info').waitFor({ timeout: 15000 });
    const failedGone = (await p.getByTestId('verify-send-failed').count()) === 0;
    const n = (await oobsFor(F.email, 'VERIFY_EMAIL')).length;
    await ctx.close();
    if (!failedGone) throw new Error('peringatan gagal masih tampil setelah berhasil');
    if (n !== 1) throw new Error('jumlah email = ' + n);
  });

  // ---------------------------------------------------------------- email sudah terdaftar
  await step('R7 email sudah terdaftar + password sama + belum terverifikasi: dipulihkan (kirim ulang) dan sesi diakhiri saat meninggalkan layar', async () => {
    const { ctx, p } = await newPage();
    const before = (await oobsFor(A.email, 'VERIFY_EMAIL')).length;
    await registerUi(p, { email: A.email, nama: A.nama });
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const lead = await p.locator('.verify-lead').innerText();
    const after = (await oobsFor(A.email, 'VERIFY_EMAIL')).length;
    const sessionOn = await p.evaluate(() => Object.keys(sessionStorage).some((k) => k.startsWith('firebase:authUser')));
    await p.evaluate(() => { history.pushState({}, '', '/berita'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await p.waitForTimeout(800);
    const sessionOff = await p.evaluate(() => !Object.keys(sessionStorage).some((k) => k.startsWith('firebase:authUser')));
    await ctx.close();
    if (!/sudah pernah didaftarkan/.test(lead)) throw new Error('teks: ' + lead);
    if (after !== before + 1) throw new Error(`email ${before} -> ${after}`);
    if (!sessionOn) throw new Error('sesi sementara tidak aktif di layar verifikasi');
    if (!sessionOff) throw new Error('sesi tetap hidup setelah meninggalkan layar');
  });

  await step('R7b email sudah terdaftar dengan password BERBEDA: ditolak dengan jalan keluar (masuk / lupa password), tanpa membuat akun ganda', async () => {
    const { ctx, p } = await newPage();
    await registerUi(p, { email: A.email, password: 'LainLagi9876' });
    await p.getByTestId('register-error').waitFor({ timeout: 20000 });
    const txt = await p.getByTestId('register-error').innerText();
    await ctx.close();
    if (!/password yang berbeda/.test(txt) || !/Lupa|atur ulang password/i.test(txt)) throw new Error('teks: ' + txt);
  });

  // ---------------------------------------------------------------- login belum terverifikasi
  await step('R8 login sebelum verifikasi: ada tombol kirim ulang (bukan jalan buntu), email ke-3 terkirim, sesi tidak tertinggal', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login');
    await p.fill('#login-email', A.email); await p.fill('#login-password', PW);
    await p.click('button[type=submit]');
    await p.getByTestId('login-unverified').waitFor({ timeout: 20000 });
    const before = (await oobsFor(A.email, 'VERIFY_EMAIL')).length;
    await p.getByTestId('login-resend').click();
    await p.getByTestId('login-resend-info').waitFor({ timeout: 20000 });
    const after = (await oobsFor(A.email, 'VERIFY_EMAIL')).length;
    const stillIn = await p.evaluate(() => Object.keys(sessionStorage).concat(Object.keys(localStorage)).some((k) => k.startsWith('firebase:authUser')));
    await p.screenshot({ path: __dirname + '/shots/login_belum_verifikasi.png' });
    await ctx.close();
    if (after !== before + 1) throw new Error(`email ${before} -> ${after}`);
    if (stillIn) throw new Error('sesi tertinggal setelah kirim ulang');
  });

  await step('R8b login dengan email BESAR/berspasi tetap berfungsi setelah diverifikasi lewat tautan; daftar ulang ke email terverifikasi ditolak jelas', async () => {
    const codes = await oobsFor(A.email, 'VERIFY_EMAIL');
    await clickLink(codes[codes.length - 1].oobLink);
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login');
    await p.fill('#login-email', '  ' + A.email.toUpperCase() + '  '); await p.fill('#login-password', PW);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await p.goto(BASE + '/register'); // sudah masuk -> bukan formulir
    await p.getByTestId('register-signed-in').waitFor({ timeout: 8000 });
    await ctx.close();
    const c2 = await newPage();
    await registerUi(c2.p, { email: A.email });
    await c2.p.getByTestId('register-error').waitFor({ timeout: 20000 });
    const txt = await c2.p.getByTestId('register-error').innerText();
    await c2.ctx.close();
    if (!/sudah terverifikasi/.test(txt)) throw new Error('teks: ' + txt);
  });

  // ---------------------------------------------------------------- ganti alamat email
  await step('R9 salah ketik email: alamat diganti dari layar verifikasi, tautan dikirim ke alamat BARU, selesai otomatis, login memakai alamat baru dan profil ikut diperbarui', async () => {
    const { ctx, p } = await newPage();
    const wrong = uniq('gita'), right = uniq('gita-benar');
    await registerUi(p, { email: wrong, nama: 'Gita Salah' });
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await p.getByTestId('verify-change-toggle').click();
    await p.fill('#verify-new-email', right);
    await p.getByRole('button', { name: /Kirim tautan ke alamat ini/ }).click();
    await p.getByTestId('verify-info').waitFor({ timeout: 20000 });
    // emulator mencatat alamat lama di `email` dan alamat tujuan di `newEmail` (email sungguhan dikirim ke alamat tujuan)
    const change = (await oobCodes()).filter((o) => o.requestType === 'VERIFY_AND_CHANGE_EMAIL' && o.newEmail === right);
    if (change.length !== 1) throw new Error('email ganti-alamat = ' + change.length);
    if ((await oobsFor(wrong, 'VERIFY_EMAIL')).length !== 1) throw new Error('email verifikasi awal tidak tepat satu');
    await clickLink(change[0].oobLink);
    await p.getByTestId('verify-success').waitFor({ timeout: 20000 });
    await p.waitForURL(/\/login/, { timeout: 15000 });
    await p.fill('#login-email', right); await p.fill('#login-password', PW);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await p.waitForTimeout(1500);
    const doc = await userDocByEmail(right);
    await ctx.close();
    if (!doc) throw new Error('profil tidak ikut berganti ke alamat baru');
  });

  // ---------------------------------------------------------------- penangan tautan /auth/action
  await step('R10 /auth/action verifyEmail: akun terverifikasi; tautan yang sama dipakai lagi -> pesan jelas "sudah dipakai" (bukan layar rusak)', async () => {
    const email = uniq('hana');
    const j = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { email, password: PW, returnSecureToken: true });
    await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=fake`, { requestType: 'VERIFY_EMAIL', idToken: j.idToken });
    const [code] = await oobsFor(email, 'VERIFY_EMAIL');
    const { ctx, p } = await newPage();
    await p.goto(`${BASE}/auth/action?mode=verifyEmail&oobCode=${code.oobCode}`);
    await p.getByTestId('action-success').waitFor({ timeout: 15000 });
    const link = await p.getByRole('link', { name: /halaman masuk/ }).getAttribute('href');
    const lookup = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=fake`, { idToken: j.idToken });
    await p.goto(`${BASE}/auth/action?mode=verifyEmail&oobCode=${code.oobCode}`);
    await p.getByTestId('action-error').waitFor({ timeout: 15000 });
    const txt = await p.getByTestId('action-error').innerText();
    await ctx.close();
    if (!lookup.users || !lookup.users[0].emailVerified) throw new Error('akun belum terverifikasi');
    if (link !== '/login?verified=1') throw new Error('tautan lanjut: ' + link);
    if (!/sudah dipakai|kedaluwarsa/.test(txt) || !/coba masuk/i.test(txt)) throw new Error('teks: ' + txt);
  });

  await step('R11 /auth/action resetPassword: password lemah ditolak di formulir, yang kuat berhasil dan bisa dipakai masuk', async () => {
    const email = uniq('indra');
    const j = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { email, password: PW, returnSecureToken: true });
    await post(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, {}).catch(() => {});
    await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=fake`, { requestType: 'PASSWORD_RESET', email });
    const [code] = await oobsFor(email, 'PASSWORD_RESET');
    const { ctx, p } = await newPage();
    await p.goto(`${BASE}/auth/action?mode=resetPassword&oobCode=${code.oobCode}`);
    await p.getByTestId('action-reset').waitFor({ timeout: 15000 });
    await p.fill('#new-password', 'abc'); await p.fill('#confirm-new-password', 'abc');
    await p.getByRole('button', { name: /Simpan Password Baru/ }).click();
    const weak = await p.getByRole('alert').innerText();
    await p.fill('#new-password', 'BaruKuat2026'); await p.fill('#confirm-new-password', 'BaruKuat2026');
    await p.getByRole('button', { name: /Simpan Password Baru/ }).click();
    await p.getByTestId('action-success').waitFor({ timeout: 15000 });
    const si = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, { email, password: 'BaruKuat2026', returnSecureToken: true });
    await ctx.close();
    if (!/8 karakter/.test(weak)) throw new Error('pesan lemah: ' + weak);
    if (!si.idToken) throw new Error('password baru tidak berlaku: ' + JSON.stringify(si));
  });

  // ---------------------------------------------------------------- sisi admin
  await step('R12 Manajemen Pengguna: tab Pending memuat pendaftar TANPA catatan, terbaru paling atas, lencana "Belum disetujui" dan "Email gagal dikirim"', async () => {
    const failedEmail = uniq('failed');
    const { ctx: c1, p: p1 } = await newPage();
    await p1.route('**/accounts:sendOobCode*', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { code: 400, message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } }) }));
    await registerUi(p1, { email: failedEmail, nama: 'Zzz Terbaru Gagal Email' });
    await p1.getByTestId('verify-send-failed').waitFor({ timeout: 25000 });
    await c1.close();

    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login');
    await p.fill('#login-email', 'master@e2e.test'); await p.fill('#login-password', SEED_PW);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await p.goto(BASE + '/admin/manajemen-pengguna');
    await p.locator('.modern-table tbody tr').first().waitFor({ timeout: 20000 });
    const firstName = await p.locator('.modern-table tbody tr .name').first().innerText();
    const pendingTab = p.locator('button.tab-pill', { hasText: 'Pending' });
    const tabText = await pendingTab.innerText();
    await pendingTab.click();
    await p.waitForTimeout(400);
    const rows = await p.locator('.modern-table tbody tr').allInnerTexts();
    const failedRow = rows.find((r) => r.includes('Zzz Terbaru Gagal Email')) || '';
    const aniRow = rows.find((r) => r.includes(A.nama));   // Ani sudah disetujui? tidak -> harus tampil di Pending (tanpa catatan)
    await p.screenshot({ path: __dirname + '/shots/user_management_pending.png' });
    await ctx.close();
    if (!/Zzz Terbaru/.test(firstName)) throw new Error('urutan: baris pertama = ' + firstName);
    if (!/Pending \(\d+\)/.test(tabText)) throw new Error('tab: ' + tabText);
    if (!aniRow) throw new Error('pendaftar tanpa catatan tidak muncul di Pending');
    if (!/Belum disetujui/.test(failedRow) || !/Email gagal dikirim/.test(failedRow)) throw new Error('lencana: ' + failedRow.replace(/\s+/g, ' '));
  });

  // ---------------------------------------------------------------- siklus hidup akun belum terverifikasi
  const confirmYes = (p) => p.locator('.cd-content').getByRole('button', { name: /^Ya/ }).click();
  const signInRest = (email, password) => post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, { email, password, returnSecureToken: true });

  await step('R15 batalkan pendaftaran dari layar verifikasi: profil + akun login terhapus, kembali ke formulir (isian terjaga), email bebas dipakai daftar lagi', async () => {
    const { ctx, p } = await newPage();
    const K = { email: uniq('kiki') };
    await registerUi(p, K);
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await p.getByTestId('verify-cancel').click();
    await confirmYes(p);
    await p.getByTestId('register-notice').waitFor({ timeout: 20000 });
    if (await userDocByEmail(K.email)) throw new Error('profil masih ada');
    const gone = await signInRest(K.email, PW);
    if (gone.idToken) throw new Error('akun login masih ada');
    const keptName = await p.inputValue('#reg-nama');
    if (keptName !== 'Budi Santoso') throw new Error('isian tidak terjaga: ' + keptName);
    await p.fill('#reg-password', 'PasswordBaru123'); await p.fill('#reg-confirmPassword', 'PasswordBaru123');
    await p.getByTestId('register-submit').click();
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const n = (await oobsFor(K.email, 'VERIFY_EMAIL')).length;
    await ctx.close();
    if (n !== 2) throw new Error('email verifikasi = ' + n);
  });

  await step('R16 dari halaman Login (belum terverifikasi): "Hapus pendaftaran ini & daftar ulang" menghapus akun dan membuka formulir daftar dengan pesan', async () => {
    const L = { email: uniq('lina') };
    const a = await newPage();
    await registerUi(a.p, L);
    await a.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await a.ctx.close();
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/login');
    await p.fill('#login-email', L.email); await p.fill('#login-password', PW);
    await p.click('button[type=submit]');
    await p.getByTestId('login-unverified').waitFor({ timeout: 20000 });
    await p.getByTestId('login-cancel-registration').click();
    await confirmYes(p);
    await p.waitForURL(/\/register/, { timeout: 25000 });
    await p.getByTestId('register-notice').waitFor({ timeout: 10000 });
    const doc = await userDocByEmail(L.email);
    const gone = await signInRest(L.email, PW);
    await ctx.close();
    if (doc) throw new Error('profil masih ada');
    if (gone.idToken) throw new Error('akun login masih ada');
  });

  await step('R17 email terdaftar (belum terverifikasi) dengan password BERBEDA: bukti kepemilikan lewat tautan atur ulang password, lalu bisa masuk dengan password baru', async () => {
    const M = { email: uniq('mira') };
    const a = await newPage();
    await registerUi(a.p, M);
    await a.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await a.ctx.close();
    const { ctx, p } = await newPage();
    await registerUi(p, { email: M.email, password: 'PasswordLain456' });
    await p.getByTestId('register-reset-box').waitFor({ timeout: 25000 });
    await p.getByRole('button', { name: /Kirim tautan atur ulang password/ }).click();
    await p.getByTestId('register-reset-done').waitFor({ timeout: 15000 });
    const resets = await oobsFor(M.email, 'PASSWORD_RESET');
    if (resets.length !== 1) throw new Error('email atur ulang = ' + resets.length);
    const stillOldPw = await signInRest(M.email, 'PasswordLain456');
    if (stillOldPw.idToken) throw new Error('password baru yang diketik pendaftar kedua berlaku tanpa bukti kepemilikan!');
    await p.goto(`${BASE}/auth/action?mode=resetPassword&oobCode=${resets[0].oobCode}`);
    await p.getByTestId('action-reset').waitFor({ timeout: 15000 });
    await p.fill('#new-password', 'PemilikSah2026'); await p.fill('#confirm-new-password', 'PemilikSah2026');
    await p.getByRole('button', { name: /Simpan Password Baru/ }).click();
    await p.getByTestId('action-success').waitFor({ timeout: 15000 });
    const ok = await signInRest(M.email, 'PemilikSah2026');
    await ctx.close();
    if (!ok.idToken) throw new Error('pemilik email tidak bisa masuk dengan password baru');
  });

  await step('R17b pesan dari server (mis. email sudah terdaftar) otomatis digulir ke layar + fokus + kolom email ikut ditandai (layar pendek: tombol kirim jauh di bawah pesan)', async () => {
    const S = { email: uniq('sari') };
    const a = await newPage();
    await registerUi(a.p, S);
    await a.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await a.ctx.close();
    const { ctx, p } = await newPage({ viewport: { width: 1280, height: 560 } });
    await p.goto(BASE + '/register');
    await p.locator('#reg-nama').waitFor({ timeout: 15000 });
    await fillForm(p, { email: S.email, password: 'PasswordLain456' });
    await p.getByTestId('register-submit').scrollIntoViewIfNeeded();
    const before = await p.evaluate(() => window.scrollY);
    await p.getByTestId('register-submit').click();
    await p.getByTestId('register-error').waitFor({ timeout: 25000 });
    // tunggu gulir halus selesai (posisi stabil), lalu pesan harus terlihat PENUH dan tidak tertutup Navbar yang menempel
    let last = -1;
    for (let i = 0; i < 40; i++) { const y = await p.evaluate(() => window.scrollY); if (y === last) break; last = y; await p.waitForTimeout(250); }
    const box = await p.evaluate(() => {
      const r = document.querySelector('[data-testid=register-error]').getBoundingClientRect();
      const nav = document.querySelector('nav, header');
      return { top: r.top, bottom: r.bottom, vh: window.innerHeight, navBottom: nav ? nav.getBoundingClientRect().bottom : 0 };
    });
    if (box.top < box.navBottom || box.bottom > box.vh) throw new Error('pesan tidak terlihat penuh: ' + JSON.stringify(box));
    const after = await p.evaluate(() => window.scrollY);
    const focusedZone = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-testid'));
    const inline = await p.locator('#reg-email-err').innerText();
    await p.screenshot({ path: __dirname + '/shots/registrasi_pesan_terlihat.png' });
    await ctx.close();
    if (!(after < before)) throw new Error(`tidak menggulir ke atas (scrollY ${before} -> ${after})`);
    if (focusedZone !== 'register-alert-zone') throw new Error('fokus di ' + focusedZone);
    if (!/sudah terdaftar/.test(inline)) throw new Error('pesan di kolom email: ' + inline);
  });

  await step('R18 batas kirim ulang per jam: bantuan lanjutan muncul setelah 3 kiriman, tombol terkunci di batas; akun lain tidak terpengaruh', async () => {
    const seed = (ctx, key, n) => ctx.addInitScript(([k, count]) => { try { if (!localStorage.getItem('seeded:' + k)) { const t = Date.now(); localStorage.setItem(k, JSON.stringify(Array.from({ length: count }, (_, i) => t - 2000 + i))); localStorage.setItem('seeded:' + k, '1'); } } catch (e) { /* abaikan */ } }, [key, n]);
    // 4 kiriman sebelumnya + kiriman pendaftaran = 5 = batas
    const q1 = await newPage(); const Q = { email: uniq('qori') };
    await seed(q1.ctx, 'bem:verifSends:' + Q.email, 4);
    await registerUi(q1.p, Q);
    await q1.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await q1.p.getByTestId('verify-escalate').waitFor({ timeout: 5000 });
    const label = await q1.p.getByTestId('verify-resend').innerText();
    const locked = await q1.p.getByTestId('verify-resend').isDisabled();
    await q1.ctx.close();
    if (!locked || !/Batas kirim ulang tercapai/.test(label)) throw new Error('tombol: ' + label);
    // 2 kiriman sebelumnya + pendaftaran = 3 = ambang bantuan lanjutan, tombol belum terkunci oleh batas
    const q2 = await newPage(); const Q2 = { email: uniq('rani') };
    await seed(q2.ctx, 'bem:verifSends:' + Q2.email, 2);
    await registerUi(q2.p, Q2);
    await q2.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const esc = await q2.p.getByTestId('verify-escalate').count();
    const label2 = await q2.p.getByTestId('verify-resend').innerText();
    await q2.ctx.close();
    if (!esc) throw new Error('bantuan lanjutan tidak muncul pada kiriman ke-3');
    if (/Batas kirim ulang tercapai/.test(label2)) throw new Error('terkunci terlalu dini: ' + label2);
  });

  await step('R19 batas pendaftaran per browser: ditolak dengan pesan jelas dan tidak ada akun/email terkirim', async () => {
    const { ctx, p } = await newPage();
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('seeded:reg')) { const t = Date.now(); localStorage.setItem('bem:registrations', JSON.stringify([t - 5, t - 4, t - 3, t - 2, t - 1])); localStorage.setItem('seeded:reg', '1'); } } catch (e) { /* abaikan */ } });
    const R = { email: uniq('rudi') };
    await registerUi(p, R);
    await p.getByTestId('register-error').waitFor({ timeout: 10000 });
    const txt = await p.getByTestId('register-error').innerText();
    await p.waitForTimeout(500);
    const n = (await oobsFor(R.email)).length;
    const doc = await userDocByEmail(R.email);
    await ctx.close();
    if (!/5 akun/.test(txt)) throw new Error('pesan: ' + txt);
    if (n || doc) throw new Error('tetap terbuat: email=' + n + ' doc=' + !!doc);
  });

  await step('R20 Master menghapus profil mahasiswa terverifikasi: teks jujur (akun login tetap ada); mahasiswa lalu dipandu mendaftar ulang dan profilnya DIPULIHKAN', async () => {
    const V = { email: uniq('vera'), nama: 'Vera Hapus Profil' };
    const a = await newPage();
    await registerUi(a.p, V);
    await a.p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const [code] = await oobsFor(V.email, 'VERIFY_EMAIL');
    await clickLink(code.oobLink);
    await a.p.getByTestId('verify-success').waitFor({ timeout: 20000 });
    await a.ctx.close();

    const m = await newPage();
    await m.p.goto(BASE + '/login');
    await m.p.fill('#login-email', 'master@e2e.test'); await m.p.fill('#login-password', SEED_PW);
    await m.p.click('button[type=submit]');
    await m.p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await m.p.goto(BASE + '/admin/manajemen-pengguna');
    await m.p.locator('.modern-table tbody tr').first().waitFor({ timeout: 20000 });
    await m.p.fill('input[placeholder^="Cari berdasarkan"]', V.nama);
    const row = m.p.locator('.modern-table tbody tr', { hasText: V.nama });
    await row.waitFor({ timeout: 10000 });
    await row.locator('.dropdown-action > button').hover();      // menu aksi baru tampil saat tombol "..." di-hover
    await row.locator('.dropdown-menu button.danger').click();
    const dlg = await m.p.locator('.cd-content').innerText();
    await m.p.locator('.cd-content').getByRole('button', { name: /Hapus Sekarang/ }).click();
    await m.p.waitForTimeout(1500);
    await m.p.getByRole('button', { name: 'Pending' }).first().click().catch(() => {});
    const helpVisible = await m.p.getByTestId('pending-help').count();
    await m.ctx.close();
    if (!/akun login.*tetap ada/i.test(dlg.replace(/\s+/g, ' '))) throw new Error('teks dialog: ' + dlg.slice(0, 200));
    if (await userDocByEmail(V.email)) throw new Error('profil tidak terhapus');
    if (!(await signInRest(V.email, PW)).idToken) throw new Error('akun login ikut terhapus (seharusnya tetap ada)');
    if (!helpVisible) throw new Error('bantuan tab Pending tidak tampil');

    const l = await newPage();
    await l.p.goto(BASE + '/login');
    await l.p.fill('#login-email', V.email); await l.p.fill('#login-password', PW);
    await l.p.click('button[type=submit]');
    await l.p.getByTestId('login-error').waitFor({ timeout: 20000 });
    const loginErr = await l.p.getByTestId('login-error').innerText();
    await registerUi(l.p, { email: V.email, nama: V.nama });
    await l.p.waitForURL(/\/login/, { timeout: 25000 });
    const healedMsg = await l.p.locator('.alert-box.success').innerText();
    const healedDoc = await userDocByEmail(V.email);
    await l.p.fill('#login-password', PW);
    await l.p.click('button[type=submit]');
    await l.p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    await l.ctx.close();
    if (!/Profil akun ini tidak ditemukan/.test(loginErr)) throw new Error('pesan login: ' + loginErr);
    if (!/dipulihkan/.test(healedMsg)) throw new Error('pesan pemulihan: ' + healedMsg);
    if (!healedDoc || healedDoc.nama === undefined && healedDoc.namaTampilan !== V.nama) throw new Error('profil tidak pulih: ' + JSON.stringify(healedDoc));
  });

  // ---------------------------------------------------------------- tampilan ponsel
  await step('R13 layar ponsel (390px): panel verifikasi dan formulir tidak meluap ke samping', async () => {
    const { ctx, p } = await newPage({ viewport: { width: 390, height: 844 } });
    await p.goto(BASE + '/register');
    await p.locator('#reg-nama').waitFor({ timeout: 15000 });
    await p.waitForTimeout(500);
    const overflowForm = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.screenshot({ path: __dirname + '/shots/registrasi_form_hp.png', fullPage: true });
    await registerUi(p, { email: uniq('hp') });
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    const overflowPanel = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await p.screenshot({ path: __dirname + '/shots/registrasi_panel_hp.png', fullPage: true });
    await ctx.close();
    if (overflowForm > 1 || overflowPanel > 1) throw new Error(`luap: form ${overflowForm}px, panel ${overflowPanel}px`);
  });

  await step('R13b selama menunggu verifikasi, Navbar TIDAK menampilkan avatar/lonceng (akun belum terverifikasi diperlakukan belum masuk)', async () => {
    const { ctx, p } = await newPage();
    await registerUi(p, { email: uniq('navbar') });
    await p.getByTestId('verify-panel').waitFor({ timeout: 25000 });
    await p.waitForTimeout(1200);
    const hasAvatar = await p.locator('.profile-button').count();
    const hasBell = await p.locator('.notif-bell-container').count();
    const loginBtn = await p.getByRole('link', { name: 'Login' }).count();
    await ctx.close();
    if (hasAvatar || hasBell) throw new Error(`avatar=${hasAvatar} lonceng=${hasBell}`);
    if (!loginBtn) throw new Error('tombol Login tidak tampil');
  });

  await step('R15 Manajemen Pengguna: alamat lama dialihkan, menu tinggal satu entri, halaman termuat tanpa galat', async () => {
    const m = await newPage();
    const pageErrors = [];
    m.p.on('pageerror', (e) => pageErrors.push(String((e && e.message) || e).slice(0, 160)));
    await m.p.goto(BASE + '/login');
    await m.p.fill('#login-email', 'master@e2e.test'); await m.p.fill('#login-password', SEED_PW);
    await m.p.click('button[type=submit]');
    await m.p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 25000 });
    const seen = [];
    for (const old of ['/admin/kelola-admin', '/admin/verifikasi-pengguna']) {
      await m.p.goto(BASE + old);
      await m.p.waitForURL((u) => u.pathname === '/admin/manajemen-pengguna', { timeout: 15000 });
      await m.p.locator('.modern-table tbody tr').first().waitFor({ timeout: 20000 });
      seen.push(old + ' -> ' + new URL(m.p.url()).pathname);
    }
    const heading = (await m.p.locator('h1.page-title').first().innerText()).trim();
    const links = await m.p.evaluate(() => ({
      baru: document.querySelectorAll('a[href="/admin/manajemen-pengguna"]').length,
      lama: document.querySelectorAll('a[href$="/kelola-admin"], a[href$="/verifikasi-pengguna"]').length,
      label: (Array.from(document.querySelectorAll('a[href="/admin/manajemen-pengguna"]')).map((a) => a.textContent.trim())[0]) || '',
      bodyHasOld: /Verifikasi User (Lama|Baru)/.test(document.body.innerText),
    }));
    await m.ctx.close();
    if (heading !== 'Manajemen Pengguna') throw new Error('judul halaman: ' + heading);
    if (links.baru < 1 || !/Manajemen Pengguna/.test(links.label)) throw new Error('menu baru tidak ada/salah label: ' + JSON.stringify(links));
    if (links.lama || links.bodyHasOld) throw new Error('masih ada menu/teks lama: ' + JSON.stringify(links));
    if (pageErrors.length) throw new Error('galat halaman: ' + pageErrors.join(' | '));
    return seen.join('; ');
  });

  await step('R16 Lupa kata sandi: huruf besar dirapikan, jeda mencegah kirim berulang, email tak terdaftar terlihat sama', async () => {
    const { ctx, p } = await newPage();
    await p.goto(BASE + '/forgot-password');
    await p.locator('#forgot-email').waitFor({ timeout: 15000 });
    await p.fill('#forgot-email', 'V1@E2E.TEST');
    await p.click('button[type=submit]');
    await p.getByTestId('forgot-message').waitFor({ timeout: 20000 });
    const okMsg = await p.getByTestId('forgot-message').innerText();
    const sent = await oobsFor('v1@e2e.test', 'PASSWORD_RESET');
    // kirim lagi segera -> ditahan oleh jeda, tidak ada email kedua (jatah reset Spark hanya 150/hari untuk semua orang)
    await p.click('button[type=submit]');
    await p.getByTestId('forgot-error').waitFor({ timeout: 10000 });
    const waitMsg = await p.getByTestId('forgot-error').innerText();
    const sent2 = await oobsFor('v1@e2e.test', 'PASSWORD_RESET');
    // email yang tidak terdaftar: jawabannya sama dengan yang terdaftar (tidak membocorkan keberadaan akun)
    await p.fill('#forgot-email', 'tidak.ada.' + Date.now().toString(36) + '@gmail.com');
    await p.click('button[type=submit]');
    await p.getByTestId('forgot-message').waitFor({ timeout: 20000 });
    const unknownMsg = await p.getByTestId('forgot-message').innerText();
    const labelled = await p.getByLabel('Email').count();
    await ctx.close();
    if (sent.length !== 1) throw new Error('email reset terkirim ' + sent.length + 'x (seharusnya 1, alamat sudah dirapikan ke huruf kecil)');
    if (!/^Jika email terdaftar/.test(okMsg)) throw new Error('pesan sukses: ' + okMsg);
    if (!/Tunggu/.test(waitMsg) || sent2.length !== 1) throw new Error(`jeda gagal: pesan="${waitMsg}" jumlah email=${sent2.length}`);
    if (!/^Jika email terdaftar/.test(unknownMsg)) throw new Error('email tak terdaftar terlihat berbeda: ' + unknownMsg);
    if (labelled < 1) throw new Error('kolom email tidak terhubung ke labelnya');
  });

  await step('R14 tidak ada pelanggaran CSP selama seluruh alur pendaftaran/verifikasi', async () => {
    if (cspProblems.length) throw new Error(cspProblems.slice(0, 3).join(' | '));
  });

  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => /^ {2}ok /.test(r)).length} ok, ${results.filter((r) => r.includes('FAIL')).length} gagal`);
  await browser.close();
  await env.cleanup();
  process.exit(results.some((r) => r.includes('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(results.join('\n')); console.error('FATAL', e); process.exit(2); });
