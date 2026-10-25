// Uji skrip sync-publikasi terhadap emulator:  cd scripts && npm run test:sync
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const admin = require('firebase-admin');

if (!process.env.FIRESTORE_EMULATOR_HOST) { console.error('Jalankan lewat emulator.'); process.exit(2); }
admin.initializeApp({ projectId: 'demo-bem' });
const db = admin.firestore();
const T = admin.firestore.Timestamp;
const run = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'sync-publikasi.js'), ...a], { env: { ...process.env, GCLOUD_PROJECT: 'demo-bem' }, encoding: 'utf8' });

const listFrom = (src, startRe) => {
  const m = src.match(startRe); assert.ok(m, 'daftar field tidak ditemukan');
  return [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).sort();
};

(async () => {
  // 0) daftar field tidak boleh menyimpang dari AdminPublikasi.jsx dan firestore.rules (kalau beda, salinan akan DITOLAK rules)
  const mine = listFrom(fs.readFileSync(path.join(__dirname, 'sync-publikasi.js'), 'utf8'), /PUBLIC_MIRROR_FIELDS = \[([\s\S]*?)\];/);
  const jsx = listFrom(fs.readFileSync(path.join(__dirname, '../src/pages/admin/AdminPublikasi.jsx'), 'utf8'), /PUBLIC_MIRROR_FIELDS = \[([\s\S]*?)\];/);
  const rules = listFrom(fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8'), /match \/repository_public\/\{docId\} \{[\s\S]*?hasOnly\(\[([\s\S]*?)\]\)/);
  assert.deepStrictEqual(mine, jsx, 'daftar field skrip != AdminPublikasi.jsx');
  assert.deepStrictEqual(mine, rules, 'daftar field skrip != firestore.rules');

  const base = (judul, extra) => ({ judul, abstrak: 'a', jenis_karya: 'Skripsi', prodi: 'Elins', penulis: [{ nama: 'Ani' }], submission_id: 'S-' + judul, file_url: 'https://x', email_kontak: 'rahasia@x.id', no_wa: '0812', uploader_uid: 'u1', views: 3, ...extra });
  await db.doc('repository/a').set(base('A', { status: 'approved', created_at: T.fromMillis(1700000000000), updated_at: T.fromMillis(1700000001000) }));
  await db.doc('repository/b').set(base('B', { status: 'approved', created_at: T.fromMillis(1600000000000) }));           // tanpa updated_at
  await db.doc('repository/c').set(base('C', { status: 'pending', created_at: T.fromMillis(1) }));
  await db.doc('repository/d').set(base('D', { status: 'rejected', created_at: T.fromMillis(1) }));
  await db.doc('repository_public/usang').set({ judul: 'Usang', status: 'approved', updated_at: T.now() });

  const snap = async () => Object.fromEntries((await db.collection('repository_public').get()).docs.map((d) => [d.id, d.data()]));

  // 1) simulasi: tidak menulis
  const dry = run();
  assert.strictEqual(dry.status, 0, dry.stderr + dry.stdout);
  assert.match(dry.stdout, /SIMULASI/);
  assert.deepStrictEqual(Object.keys(await snap()), ['usang'], 'simulasi menulis!');
  assert.match(dry.stdout, /approved/);

  // 2) tulis
  const real = run('--yes');
  assert.strictEqual(real.status, 0, real.stderr + real.stdout);
  const m = await snap();
  assert.deepStrictEqual(Object.keys(m).sort(), ['a', 'b'], 'isi cermin: ' + Object.keys(m));
  for (const id of ['a', 'b']) {
    for (const f of ['email_kontak', 'no_wa', 'uploader_uid']) assert.ok(!(f in m[id]), `${id} membocorkan ${f}`);
    assert.ok(m[id].updated_at, `${id} tanpa updated_at`);
    assert.strictEqual(m[id].status, 'approved');
  }
  assert.strictEqual(m.b.updated_at.toMillis(), 1600000000000, 'updated_at b harus jatuh ke created_at');

  // 3) idempoten
  const again = run('--yes');
  assert.match(again.stdout, /disalin\/diperbaiki 0, sudah sinkron 2, dibuang 0/);
  console.log('sync-publikasi: lulus (daftar field sama dengan rules, tanpa PII, idempoten)');
})().then(() => process.exit(0)).catch((e) => { console.error('GAGAL:', e.message || e); process.exit(1); });
