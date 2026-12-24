#!/usr/bin/env node
// Salin karya yang DISETUJUI dari `repository` (privat) ke cermin publik `repository_public` yang dibaca halaman /publikasi.
// Perlu dijalankan sekali untuk karya lama yang disetujui sebelum cermin ada (alternatif tanpa membuka panel admin).
// Aman: tanpa --yes hanya SIMULASI. Hanya field non-PII (daftar PUBLIC_MIRROR_FIELDS, sama dengan AdminPublikasi.jsx dan firestore.rules);
// email_kontak, no_wa, uploader_uid, dst. TIDAK pernah disalin. Idempotent. Salinan yang karyanya tidak lagi disetujui ikut dihapus.
//
//   cd scripts && npm install
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"; node sync-publikasi.js          (simulasi)
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"; node sync-publikasi.js --yes    (tulis)
//   Opsi: --project=<id>, --emulator=127.0.0.1:8080 (latihan ke emulator)
const admin = require('firebase-admin');

const PUBLIC_MIRROR_FIELDS = [
  'judul', 'judul_en', 'abstrak', 'abstrak_en', 'jenis_karya', 'jenis_karya_lainnya',
  'bidang', 'bidang_lainnya', 'bahasa', 'pendanaan', 'doi', 'dataset_link', 'referensi',
  'tanggal_publikasi', 'prodi', 'kata_kunci', 'penulis', 'kontributor',
  'file_url', 'file_view_url', 'file_type', 'file_size', 'cover_url', 'status',
  'created_at', 'updated_at', 'submission_id', 'views', 'downloads',
  'nama_konferensi', 'penerbit', 'visibilitas',
];

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
if (args.emulator) process.env.FIRESTORE_EMULATOR_HOST = args.emulator;
const projectId = process.env.GCLOUD_PROJECT || args.project || 'bem-poltek';
admin.initializeApp(args.emulator || process.env.FIRESTORE_EMULATOR_HOST ? { projectId } : { credential: admin.credential.applicationDefault(), projectId });
const db = admin.firestore();
const real = !!args.yes;

// Aturan yang SAMA dengan src/utils/publikasiMirror.ts (jaga keduanya tetap serupa):
//  - hanya karya Embargoed yang tidak membawa tautan berkas ke cermin publik ("Internal Campus" = hanya mahasiswa yang boleh mengunggah, tetap terbuka dibaca);
//  - views/downloads tidak diturunkan (ambil yang terbesar antara cermin sekarang dan salinan privat).
const OPEN = 'Open Access';
const isLocked = (v) => v === 'Embargoed';
const pubVis = (v) => (isLocked(v) ? 'Embargoed' : OPEN);
const toPublic = (data, existing) => {
  const out = {};
  PUBLIC_MIRROR_FIELDS.forEach((k) => { if (data[k] !== undefined) out[k] = data[k]; });
  out.visibilitas = pubVis(data.visibilitas);
  if (isLocked(out.visibilitas)) { delete out.file_url; delete out.file_view_url; }
  ['views', 'downloads'].forEach((k) => {
    const a = Number(existing && existing[k]), b = Number(data[k]);
    if ((existing && existing[k] !== undefined) || data[k] !== undefined) out[k] = Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
  });
  if (!out.updated_at) out.updated_at = data.created_at || admin.firestore.Timestamp.now();   // halaman publik mengurutkan dengan updated_at
  return out;
};
const sudahSinkron = (m, data) => {
  if (!m || m.status !== 'approved' || !m.updated_at) return false;
  if (m.visibilitas !== pubVis(data.visibilitas)) return false;
  if (isLocked(data.visibilitas) && (m.file_url || m.file_view_url)) return false;
  return true;
};

(async () => {
  const [repoSnap, mirrorSnap] = await Promise.all([db.collection('repository').get(), db.collection('repository_public').get()]);
  const mirror = new Map(mirrorSnap.docs.map((d) => [d.id, d.data()]));
  const approved = repoSnap.docs.filter((d) => d.data().status === 'approved');
  const statuses = {};
  repoSnap.docs.forEach((d) => { const s = d.data().status || '(kosong)'; statuses[s] = (statuses[s] || 0) + 1; });
  console.log(`repository: ${repoSnap.size} dokumen; status: ${JSON.stringify(statuses)}`);
  console.log(`repository_public saat ini: ${mirror.size} dokumen`);

  let batch = db.batch(), n = 0, tambah = 0, buang = 0, sama = 0;
  const flush = async () => { if (real && n) { await batch.commit(); batch = db.batch(); n = 0; } };
  for (const d of approved) {
    const m = mirror.get(d.id);
    if (sudahSinkron(m, d.data())) { sama++; continue; }
    tambah++;
    if (real) { batch.set(db.collection('repository_public').doc(d.id), toPublic(d.data(), m)); if (++n >= 400) await flush(); }
  }
  const approvedIds = new Set(approved.map((d) => d.id));
  const lewatiHapus = repoSnap.size === 0 && mirror.size > 0;   // pengaman: repository terbaca kosong -> jangan hapus cermin
  if (lewatiHapus) console.log('PERHATIAN: repository terbaca kosong; tidak ada cermin yang dihapus.');
  for (const id of mirror.keys()) {
    if (approvedIds.has(id) || lewatiHapus) continue;
    buang++;
    if (real) { batch.delete(db.collection('repository_public').doc(id)); if (++n >= 400) await flush(); }
  }
  await flush();
  console.log(`\n${real ? 'SELESAI' : 'SIMULASI (tidak ada yang ditulis; tambahkan --yes)'}: disalin/diperbaiki ${tambah}, sudah sinkron ${sama}, dibuang ${buang}.`);
  if (!approved.length) console.log('PERHATIAN: tidak ada dokumen berstatus "approved". Lihat sebaran status di atas: bila karya lama memakai nilai status lain, kabari pengembang sebelum menyalin.');
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });

