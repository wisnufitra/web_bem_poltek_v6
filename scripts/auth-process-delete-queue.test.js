// Uji skrip auth-process-delete-queue terhadap emulator Auth + Firestore:  cd scripts && npm run test:queue
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const admin = require('firebase-admin');

const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST, FS_HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!AUTH_HOST || !FS_HOST) { console.error('Jalankan lewat emulator Auth + Firestore.'); process.exit(2); }
admin.initializeApp({ projectId: 'demo-bem' });
const auth = admin.auth(), db = admin.firestore();
const run = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'auth-process-delete-queue.js'), ...a], { env: { ...process.env, GCLOUD_PROJECT: 'demo-bem' }, encoding: 'utf8' });
const ada = async (uid) => { try { await auth.getUser(uid); return true; } catch (e) { return false; } };

(async () => {
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/demo-bem/accounts`, { method: 'DELETE' });
  await fetch(`http://${FS_HOST}/emulator/v1/projects/demo-bem/databases/(default)/documents`, { method: 'DELETE' });

  // antrean kosong
  assert.ok(/Antrean kosong/.test(run().stdout), 'antrean kosong dilaporkan');

  const hapus = await auth.createUser({ email: 'hapus@gmail.com', password: 'Passw0rd123' });
  const daftarUlang = await auth.createUser({ email: 'ulang@gmail.com', password: 'Passw0rd123' });
  const lain = await auth.createUser({ email: 'tidakdiantre@gmail.com', password: 'Passw0rd123' });
  await db.doc(`users/${daftarUlang.uid}`).set({ email: 'ulang@gmail.com', role_global: 'mahasiswa' });   // sudah mendaftar ulang
  await db.doc(`users_directory/${hapus.uid}`).set({ namaTampilan: 'Hapus' });
  await db.doc(`auth_cleanup_queue/${hapus.uid}`).set({ uid: hapus.uid, email: 'hapus@gmail.com' });
  await db.doc(`auth_cleanup_queue/${daftarUlang.uid}`).set({ uid: daftarUlang.uid, email: 'ulang@gmail.com' });
  await db.doc('auth_cleanup_queue/uid-sudah-hilang').set({ uid: 'uid-sudah-hilang', email: 'hilang@gmail.com' });

  // simulasi: tidak mengubah apa pun
  const sim = run();
  assert.ok(/\[hapus\] hapus@gmail.com/.test(sim.stdout) && /\[lewati\] ulang@gmail.com/.test(sim.stdout) && /\[bersih\] hilang@gmail.com/.test(sim.stdout), sim.stdout + sim.stderr);
  assert.ok(await ada(hapus.uid) && (await db.doc(`auth_cleanup_queue/${hapus.uid}`).get()).exists, 'simulasi tidak mengubah apa pun');

  const nyata = run('--yes');
  assert.ok(/1 akun login dihapus, 2 entri dibuang/.test(nyata.stdout), nyata.stdout + nyata.stderr);
  assert.ok(!(await ada(hapus.uid)), 'akun login yang diantrekan terhapus');
  assert.ok(await ada(daftarUlang.uid), 'akun yang profilnya ada lagi TIDAK dihapus');
  assert.ok(await ada(lain.uid), 'akun di luar antrean tidak disentuh');
  assert.ok(!(await db.doc(`users_directory/${hapus.uid}`).get()).exists, 'entri direktori ikut dibuang');
  assert.strictEqual((await db.collection('auth_cleanup_queue').get()).size, 0, 'antrean kosong setelah diproses');

  // pengaman jumlah
  await db.doc('auth_cleanup_queue/a').set({ email: 'a@x.id' }); await db.doc('auth_cleanup_queue/b').set({ email: 'b@x.id' });
  const tolak = run('--yes', '--max=1');
  assert.ok(tolak.status === 1 && /DITOLAK/.test(tolak.stderr), 'melebihi --max ditolak');
  console.log('OK: auth-process-delete-queue');
  process.exit(0);
})().catch((e) => { console.error('GAGAL:', e.message || e); process.exit(1); });
