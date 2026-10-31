#!/usr/bin/env node
// Bersihkan pendaftaran yang TIDAK PERNAH diverifikasi emailnya. Menghapus akun login (Firebase Auth) + profil (users) + entri
// direktori nama (users_directory) agar email itu bebas dipakai mendaftar lagi. Paket Spark tidak punya Cloud Functions/jadwal, jadi
// skrip ini dijalankan admin berkala (mis. seminggu sekali; lihat docs/AKUN_DAN_VERIFIKASI_EMAIL.md untuk penjadwalan Windows).
//
//   cd scripts && npm install
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"
//   node auth-cleanup-unverified.js                  SIMULASI: tampilkan yang akan dihapus (tidak ada yang berubah)
//   node auth-cleanup-unverified.js --list           sama, dengan daftar email tiap akun
//   node auth-cleanup-unverified.js --yes            hapus sungguhan
//   Opsi: --days=7 (batas umur; selaras dengan UNVERIFIED_RETENTION_DAYS di src/utils/emailVerification.ts), --max=200 (batas jumlah
//         per jalan, pengaman), --project=<id>, --emulator=127.0.0.1:9099 --firestore-emulator=127.0.0.1:8090 (latihan)
//
// YANG TIDAK PERNAH DISENTUH: akun yang emailnya sudah terverifikasi; mahasiswa yang sudah DISETUJUI admin (isVerifiedStudent);
// pemegang jabatan (assignments); semua peran selain mahasiswa (admin, master, panitia, peserta poster, petugas); akun tanpa email
// (anonim/kios). Cadangkan dulu bila ragu (docs/BACKUP.md).
const admin = require('firebase-admin');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
if (args.emulator) process.env.FIREBASE_AUTH_EMULATOR_HOST = args.emulator;
if (args['firestore-emulator']) process.env.FIRESTORE_EMULATOR_HOST = args['firestore-emulator'];
const projectId = process.env.GCLOUD_PROJECT || args.project || 'bem-poltek';
const emulator = !!process.env.FIREBASE_AUTH_EMULATOR_HOST;
admin.initializeApp(emulator ? { projectId } : { credential: admin.credential.applicationDefault(), projectId });
const auth = admin.auth();
const db = admin.firestore();
const real = !!args.yes;
const days = args.days === undefined ? 7 : Number(args.days);
const maxPerRun = args.max === undefined ? 200 : Number(args.max);
if (!(days >= 0) || !(maxPerRun > 0)) { console.error('--days harus >= 0 dan --max > 0'); process.exit(1); }

const wib = (ms) => new Date(ms + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);

(async () => {
  const cutoff = Date.now() - days * 86400e3;
  const everyone = [];
  let token;
  do { const page = await auth.listUsers(1000, token); everyone.push(...page.users); token = page.pageToken; } while (token);

  const skipped = { 'tanpa email (anonim/kios)': 0, 'email sudah terverifikasi': 0, [`belum ${days} hari`]: 0, 'sudah disetujui admin': 0, 'punya jabatan': 0, 'peran selain mahasiswa': 0 };
  const candidates = [];
  for (const u of everyone) {
    if (!u.email) { skipped['tanpa email (anonim/kios)']++; continue; }
    if (u.emailVerified) { skipped['email sudah terverifikasi']++; continue; }
    if (Date.parse(u.metadata.creationTime) > cutoff) { skipped[`belum ${days} hari`]++; continue; }
    const snap = await db.doc(`users/${u.uid}`).get();
    if (snap.exists) {
      const d = snap.data();
      if (d.role_global !== 'mahasiswa' || d.role) { skipped['peran selain mahasiswa']++; continue; }
      if (d.isVerifiedStudent === true) { skipped['sudah disetujui admin']++; continue; }
      if (Array.isArray(d.assignments) && d.assignments.length) { skipped['punya jabatan']++; continue; }
    }
    candidates.push({ uid: u.uid, email: u.email, created: Date.parse(u.metadata.creationTime), hasProfile: snap.exists });
  }

  console.log(`Akun diperiksa: ${everyone.length}. Batas umur: ${days} hari.`);
  console.log('Dilewati:'); Object.entries(skipped).forEach(([k, n]) => console.log(`  ${k}: ${n}`));
  console.log(`\nKandidat dihapus (email belum terverifikasi, belum disetujui, tanpa jabatan): ${candidates.length}`);
  if (args.list || !real) candidates.sort((a, b) => a.created - b.created).forEach((c) => console.log(`  ${wib(c.created)} WIB  ${c.email}${c.hasProfile ? '' : '  (tanpa profil)'}`));

  if (!real) { console.log('\nSIMULASI: tidak ada yang dihapus. Tambahkan --yes untuk menghapus.'); return; }
  if (candidates.length > maxPerRun) { console.error(`\nDITOLAK: ${candidates.length} kandidat melebihi batas --max=${maxPerRun}. Periksa daftar dengan --list; bila memang benar, jalankan lagi dengan --max=${candidates.length}.`); process.exit(1); }

  let deleted = 0;
  for (const c of candidates) {
    try {
      await db.doc(`users/${c.uid}`).delete();
      await db.doc(`users_directory/${c.uid}`).delete();
      await auth.deleteUser(c.uid);
      deleted++;
    } catch (e) { console.error(`  gagal ${c.email}: ${e.code || e.message}`); }
  }
  console.log(`\nSELESAI: ${deleted} dari ${candidates.length} akun dihapus. Emailnya kini bebas dipakai mendaftar lagi.`);
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });
