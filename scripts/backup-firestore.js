#!/usr/bin/env node
// Cadangan seluruh Firestore ke berkas JSON (paket Spark tidak punya ekspor terjadwal; `gcloud firestore export` butuh Blaze).
//
//   cd scripts && npm install
//   (PowerShell)  $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-serviceaccount.json"; node backup-firestore.js
//   (bash)        GOOGLE_APPLICATION_CREDENTIALS=/aman/sa.json node backup-firestore.js --skip=histori,poster_audit_logs
//
// Hasil: backups/<tanggal-waktu>/<koleksi>.json  (+ _ringkasan.json). Folder backups/ diabaikan git: ISINYA DATA PRIBADI,
// simpan di tempat aman dan jangan diunggah ke repositori publik.
// KUOTA: setiap dokumen = 1 pembacaan (Spark: 50.000/hari). Cek jumlah dokumen dulu dengan --hitung.
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const { makeCodec } = require('./lib/codec');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
const projectId = process.env.GCLOUD_PROJECT || args.project || 'bem-poltek';
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId });
const db = admin.firestore();
const { encode } = makeCodec(admin.firestore, db);
const skip = new Set(String(args.skip || '').split(',').filter(Boolean));
const only = args.only ? new Set(String(args.only).split(',')) : null;

let totalDocs = 0;
async function dumpCollection(colRef, into) {
  const snap = await colRef.get();
  for (const d of snap.docs) {
    totalDocs++;
    const entry = { data: encode(d.data()) };
    const subs = await d.ref.listCollections();
    if (subs.length) {
      entry.sub = {};
      for (const s of subs) { entry.sub[s.id] = {}; await dumpCollection(s, entry.sub[s.id]); }
    }
    into[d.id] = entry;
  }
}

(async () => {
  const roots = (await db.listCollections()).map((c) => c.id).filter((id) => !skip.has(id) && (!only || only.has(id)));
  if (args.hitung) {
    for (const id of roots) { const c = await db.collection(id).count().get(); console.log(`${id.padEnd(32)} ${c.data().count}`); }
    console.log('(hanya hitungan; tidak ada berkas dibuat)');
    return;
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const dir = path.join(__dirname, 'backups', stamp);
  fs.mkdirSync(dir, { recursive: true });
  const summary = { projectId, dibuat: new Date().toISOString(), koleksi: {} };
  for (const id of roots) {
    const before = totalDocs;
    const out = {};
    await dumpCollection(db.collection(id), out);
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(out));
    summary.koleksi[id] = totalDocs - before;
    console.log(`${id.padEnd(32)} ${totalDocs - before} dokumen`);
  }
  summary.totalDokumen = totalDocs;
  fs.writeFileSync(path.join(dir, '_ringkasan.json'), JSON.stringify(summary, null, 2));
  console.log(`\nSelesai: ${totalDocs} dokumen -> ${dir}`);
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });
