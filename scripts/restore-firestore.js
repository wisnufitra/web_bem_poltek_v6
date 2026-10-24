#!/usr/bin/env node
// Pulihkan cadangan JSON ke Firestore. AMAN SECARA DEFAULT: tanpa --yes hanya mensimulasikan (menampilkan jumlah dokumen).
//
//   node restore-firestore.js backups/2026-10-24T20-00-00                      (simulasi semua koleksi)
//   node restore-firestore.js backups/2026-10-24T20-00-00 --only=dokumen --yes  (tulis koleksi dokumen)
//   Opsi: --project=<id> (default bem-poltek), --emulator=127.0.0.1:8080 (tulis ke emulator, untuk latihan pemulihan)
//
// Dokumen DITIMPA (set) dengan isi cadangan; dokumen yang dibuat setelah cadangan TIDAK dihapus.
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const { makeCodec } = require('./lib/codec');

const argv = process.argv.slice(2);
const dirArg = argv.find((a) => !a.startsWith('--'));
const args = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
if (!dirArg) { console.error('Pemakaian: node restore-firestore.js <folder-cadangan> [--only=a,b] [--yes] [--emulator=host:port]'); process.exit(1); }
if (args.emulator) process.env.FIRESTORE_EMULATOR_HOST = args.emulator;
const projectId = process.env.GCLOUD_PROJECT || args.project || 'bem-poltek';
admin.initializeApp(args.emulator ? { projectId } : { credential: admin.credential.applicationDefault(), projectId });
const db = admin.firestore();
const { decode } = makeCodec(admin.firestore, db);
const only = args.only ? new Set(String(args.only).split(',')) : null;
const real = !!args.yes;

let count = 0;
async function restoreTree(colRef, tree, batchState) {
  for (const [id, entry] of Object.entries(tree)) {
    count++;
    if (real) {
      batchState.batch.set(colRef.doc(id), decode(entry.data));
      if (++batchState.n >= 400) { await batchState.batch.commit(); batchState.batch = db.batch(); batchState.n = 0; }
    }
    if (entry.sub) for (const [subId, subTree] of Object.entries(entry.sub)) await restoreTree(colRef.doc(id).collection(subId), subTree, batchState);
  }
}

(async () => {
  const dir = path.resolve(dirArg);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_'));
  for (const f of files) {
    const id = f.replace(/\.json$/, '');
    if (only && !only.has(id)) continue;
    const before = count;
    const state = { batch: db.batch(), n: 0 };
    await restoreTree(db.collection(id), JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), state);
    if (real && state.n) await state.batch.commit();
    console.log(`${id.padEnd(32)} ${count - before} dokumen ${real ? 'DITULIS' : '(simulasi)'}`);
  }
  console.log(`\n${real ? 'Selesai menulis' : 'SIMULASI selesai (tidak ada yang ditulis; tambahkan --yes untuk menulis)'}: ${count} dokumen.`);
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });
