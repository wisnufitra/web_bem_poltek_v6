// Uji putaran-penuh cadangan -> hapus -> pulihkan terhadap emulator Firestore (jalankan lewat emulators:exec, lihat package.json).
//   cd scripts && npm install && npm run test:roundtrip
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const admin = require('firebase-admin');
const { makeCodec } = require('./lib/codec');

if (!process.env.FIRESTORE_EMULATOR_HOST) { console.error('Jalankan lewat emulator (FIRESTORE_EMULATOR_HOST belum di-set).'); process.exit(2); }
admin.initializeApp({ projectId: 'demo-bem' });
const db = admin.firestore();
const { encode } = makeCodec(admin.firestore, db);
const run = (script, ...a) => spawnSync(process.execPath, [path.join(__dirname, script), ...a], { env: { ...process.env, GCLOUD_PROJECT: 'demo-bem' }, encoding: 'utf8' });

(async () => {
  const T = admin.firestore.Timestamp;
  await db.doc('dokumen/d1').set({ judul: 'Satu', urutan: 1, aktif: true, kosong: null, tag: ['a', { dalam: T.fromMillis(1700000000123) }], waktu: T.fromMillis(1730000000456), lokasi: new admin.firestore.GeoPoint(-6.2, 106.8), ref: db.doc('dokumen/d2'), biner: Buffer.from([1, 2, 3, 255]) });
  await db.doc('dokumen/d2').set({ judul: 'Dua' });
  await db.doc('dokumen/d1/komentar/k1').set({ isi: 'sub-koleksi', at: T.fromMillis(1) });
  await db.doc('pemilihan_events/e1').set({ namaEvent: 'Pemira' });   // dokumen induk harus ada agar sub-koleksinya terdaftar
  await db.doc('pemilihan_events/e1/hasil/suara').set({ suara: { k1: 2, abstain: 0 }, total: 2 });
  await db.doc('users/u1').set({ namaTampilan: 'Budi', role_global: 'mahasiswa' });

  const snapshot = async () => {
    const out = {};
    const walk = async (col, prefix) => { for (const d of (await col.get()).docs) { out[prefix + d.id] = JSON.stringify(encode(d.data())); for (const s of await d.ref.listCollections()) await walk(s, prefix + d.id + '/' + s.id + '/'); } };
    for (const c of await db.listCollections()) await walk(c, c.id + '/');
    return out;
  };
  const before = await snapshot();
  assert.ok(Object.keys(before).length >= 6, 'data awal tidak terbentuk');

  // 1) hitung saja: tidak membuat berkas
  const cnt = run('backup-firestore.js', '--hitung');
  assert.strictEqual(cnt.status, 0, cnt.stderr);
  assert.match(cnt.stdout, /dokumen\s+2/);

  // 2) cadangan
  const bk = run('backup-firestore.js');
  assert.strictEqual(bk.status, 0, bk.stderr + bk.stdout);
  const root = path.join(__dirname, 'backups');
  const dir = path.join(root, fs.readdirSync(root).sort().pop());
  assert.ok(fs.existsSync(path.join(dir, 'dokumen.json')) && fs.existsSync(path.join(dir, '_ringkasan.json')));
  const ringkas = JSON.parse(fs.readFileSync(path.join(dir, '_ringkasan.json'), 'utf8'));
  assert.ok(ringkas.totalDokumen >= 6, 'ringkasan: ' + ringkas.totalDokumen);

  // 3) hapus semuanya
  for (const c of await db.listCollections()) await db.recursiveDelete(c);
  assert.strictEqual(Object.keys(await snapshot()).length, 0, 'penghapusan gagal');

  // 4) simulasi (tanpa --yes): tidak menulis
  const dry = run('restore-firestore.js', dir, '--emulator=' + process.env.FIRESTORE_EMULATOR_HOST);
  assert.strictEqual(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /SIMULASI/);
  assert.strictEqual(Object.keys(await snapshot()).length, 0, 'simulasi menulis data!');

  // 5) pulihkan sungguhan, dan isinya harus identik (termasuk Timestamp, GeoPoint, referensi, biner, sub-koleksi)
  const rs = run('restore-firestore.js', dir, '--yes', '--emulator=' + process.env.FIRESTORE_EMULATOR_HOST);
  assert.strictEqual(rs.status, 0, rs.stderr + rs.stdout);
  const after = await snapshot();
  assert.deepStrictEqual(after, before);

  // 6) --only hanya memulihkan koleksi yang diminta
  await db.recursiveDelete(db.collection('users'));
  const one = run('restore-firestore.js', dir, '--yes', '--only=users', '--emulator=' + process.env.FIRESTORE_EMULATOR_HOST);
  assert.strictEqual(one.status, 0, one.stderr);
  assert.ok((await db.doc('users/u1').get()).exists);

  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`putaran-penuh cadangan/pemulihan: lulus (${Object.keys(before).length} dokumen identik)`);
})().then(() => process.exit(0)).catch((e) => { console.error('GAGAL:', e.message || e); process.exit(1); });
