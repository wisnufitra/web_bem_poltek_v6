// Uji skrip auth-cleanup-unverified terhadap emulator Auth + Firestore:  cd scripts && npm run test:cleanup
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const admin = require('firebase-admin');

const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST, FS_HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!AUTH_HOST || !FS_HOST) { console.error('Jalankan lewat emulator Auth + Firestore.'); process.exit(2); }
admin.initializeApp({ projectId: 'demo-bem' });
const auth = admin.auth(), db = admin.firestore();
const run = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'auth-cleanup-unverified.js'), ...a], { env: { ...process.env, GCLOUD_PROJECT: 'demo-bem' }, encoding: 'utf8' });
const exists = async (uid) => { try { await auth.getUser(uid); return true; } catch (e) { return false; } };

(async () => {
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/demo-bem/accounts`, { method: 'DELETE' });
  await fetch(`http://${FS_HOST}/emulator/v1/projects/demo-bem/databases/(default)/documents`, { method: 'DELETE' });
  const mk = async (email, extra, profile) => {
    const u = await auth.createUser({ email, password: 'Passw0rd123', ...extra });
    if (profile) {
      await db.doc(`users/${u.uid}`).set({ email, ...profile });
      await db.doc(`users_directory/${u.uid}`).set({ namaTampilan: email });
    }
    return u.uid;
  };
  const baru = await mk('baru@gmail.com', {}, { role_global: 'mahasiswa', isVerifiedStudent: false, assignments: [] });
  const baru2 = await mk('baru2@gmail.com', {}, { role_global: 'mahasiswa' });                       // profil minimal, tanpa field lain
  const yatim = await mk('yatim@gmail.com', {}, null);                                                  // akun login tanpa profil
  const disetujui = await mk('disetujui@gmail.com', {}, { role_global: 'mahasiswa', isVerifiedStudent: true, assignments: [] });
  const berjabatan = await mk('berjabatan@gmail.com', {}, { role_global: 'mahasiswa', isVerifiedStudent: false, assignments: [{ entity_id: 'x' }] });
  const poster = await mk('poster@gmail.com', {}, { role_global: 'peserta_poster', assignments: [] });
  const adminAcc = await mk('admin@gmail.com', {}, { role_global: 'admin', assignments: [] });
  const verified = await mk('verified@gmail.com', { emailVerified: true }, { role_global: 'mahasiswa', isVerifiedStudent: false, assignments: [] });
  const anon = (await auth.createUser({})).uid;

  // 1) umur: semua akun baru dibuat -> dengan batas 1 hari tidak ada kandidat
  const young = run('--days=1');
  assert.match(young.stdout, /Kandidat dihapus.*: 0/, young.stdout);

  // 2) simulasi: kandidat benar, tidak ada yang berubah
  const dry = run('--days=0');
  assert.strictEqual(dry.status, 0, dry.stderr + dry.stdout);
  assert.match(dry.stdout, /Kandidat dihapus.*: 3/);
  assert.match(dry.stdout, /baru@gmail\.com/); assert.match(dry.stdout, /baru2@gmail\.com/); assert.match(dry.stdout, /yatim@gmail\.com.*tanpa profil/);
  for (const keep of ['disetujui', 'berjabatan', 'poster', 'adminAcc', 'verified']) assert.ok(!dry.stdout.includes(keep === 'adminAcc' ? 'admin@gmail.com' : keep + '@gmail.com'), keep + ' tidak boleh jadi kandidat');
  for (const uid of [baru, baru2, yatim]) assert.ok(await exists(uid), 'simulasi menghapus akun!');

  // 3) pengaman --max
  const capped = run('--days=0', '--yes', '--max=2');
  assert.notStrictEqual(capped.status, 0);
  assert.match(capped.stderr, /melebihi batas --max=2/);
  assert.ok(await exists(baru), '--max gagal melindungi');

  // 4) hapus sungguhan: hanya yang tepat
  const real = run('--days=0', '--yes');
  assert.strictEqual(real.status, 0, real.stderr + real.stdout);
  assert.match(real.stdout, /3 dari 3 akun dihapus/);
  for (const uid of [baru, baru2, yatim]) assert.ok(!(await exists(uid)), 'kandidat tidak terhapus');
  for (const uid of [disetujui, berjabatan, poster, adminAcc, verified, anon]) assert.ok(await exists(uid), 'akun yang harus aman ikut terhapus: ' + uid);
  assert.ok(!(await db.doc(`users/${baru}`).get()).exists, 'profil tidak ikut terhapus');
  assert.ok(!(await db.doc(`users_directory/${baru}`).get()).exists, 'direktori tidak ikut terhapus');
  assert.ok((await db.doc(`users/${disetujui}`).get()).exists, 'profil mahasiswa disetujui ikut terhapus!');

  // 5) idempoten
  assert.match(run('--days=0', '--yes').stdout, /: 0/);
  console.log('auth-cleanup-unverified: lulus (umur, simulasi, pengaman --max, hanya kandidat tepat yang terhapus beserta profilnya, idempoten)');
})().then(() => process.exit(0)).catch((e) => { console.error('GAGAL:', e.message || e); process.exit(1); });
