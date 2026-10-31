// Uji skrip auth-email-status terhadap emulator Auth:  cd scripts && npm run test:auth
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const admin = require('firebase-admin');

const HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST;
if (!HOST) { console.error('Jalankan lewat emulator Auth (FIREBASE_AUTH_EMULATOR_HOST).'); process.exit(2); }
admin.initializeApp({ projectId: 'demo-bem' });
const auth = admin.auth();
const run = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'auth-email-status.js'), ...a], { env: { ...process.env, GCLOUD_PROJECT: 'demo-bem' }, encoding: 'utf8' });

(async () => {
  await fetch(`http://${HOST}/emulator/v1/projects/demo-bem/accounts`, { method: 'DELETE' });
  const mk = (email, extra) => auth.createUser({ email, password: 'Passw0rd123', ...extra });
  await mk('sudah@gmail.com', { emailVerified: true });
  const a = await mk('belum1@gmail.com');
  await mk('belum2@polteknuklir.ac.id');
  await auth.createUser({}); // akun tanpa email (anonim/kios): harus diabaikan

  // 1) laporan
  const rep = run();
  assert.strictEqual(rep.status, 0, rep.stderr + rep.stdout);
  assert.match(rep.stdout, /berpassword: 3/);
  assert.match(rep.stdout, /Terverifikasi: 1; BELUM: 2/);
  assert.match(rep.stdout, /gmail\.com: 1/);
  assert.match(rep.stdout, /polteknuklir\.ac\.id: 1/);

  // 2) daftar + tautan
  const list = run('--list');
  assert.match(list.stdout, /belum1@gmail\.com/);
  assert.ok(!/sudah@gmail\.com/.test(list.stdout), 'akun terverifikasi tidak boleh ikut daftar');
  const links = run('--links');
  assert.match(links.stdout, /oobCode=/, 'tautan verifikasi harus dicetak');
  assert.match(links.stdout, /mode=verifyEmail/);

  // 3) simulasi tidak mengubah apa pun
  const dry = run('--verify=belum1@gmail.com');
  assert.match(dry.stdout, /SIMULASI/);
  assert.strictEqual((await auth.getUser(a.uid)).emailVerified, false, 'simulasi mengubah data!');

  // 4) tulis nyata, hanya yang diminta
  const real = run('--verify=belum1@gmail.com,tidakada@x.id', '--yes');
  assert.strictEqual(real.status, 0, real.stderr);
  assert.match(real.stdout, /MENANDAI 1 akun/);
  assert.match(real.stdout, /Dilewati.*tidakada@x\.id/);
  assert.strictEqual((await auth.getUser(a.uid)).emailVerified, true);
  assert.strictEqual((await auth.getUserByEmail('belum2@polteknuklir.ac.id')).emailVerified, false, 'akun lain tersentuh!');

  // 5) --verify-all wajib --since
  const noSince = run('--verify-all', '--yes');
  assert.notStrictEqual(noSince.status, 0);
  assert.match(noSince.stderr, /--since/);
  const all = run('--verify-all', '--since=2020-01-01', '--yes');
  assert.match(all.stdout, /MENANDAI 1 akun/);
  assert.strictEqual((await auth.getUserByEmail('belum2@polteknuklir.ac.id')).emailVerified, true);
  console.log('auth-email-status: lulus (laporan, daftar, tautan, simulasi, tulis terbatas, pengaman --since)');
})().then(() => process.exit(0)).catch((e) => { console.error('GAGAL:', e.message || e); process.exit(1); });
