#!/usr/bin/env node
// Proses ANTREAN hapus akun login. Saat Master menghapus pengguna di halaman Manajemen Pengguna, profilnya (users) langsung hilang,
// tetapi akun login (Firebase Authentication) tidak bisa dihapus dari browser untuk orang lain dan paket Spark tidak punya Cloud
// Functions. Halaman itu mencatat akun yang perlu dihapus di koleksi `auth_cleanup_queue`; skrip ini (hak admin) menghapusnya
// sehingga email itu bebas dipakai mendaftar lagi.
//
//   cd scripts && npm install
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"
//   node auth-process-delete-queue.js           SIMULASI: tampilkan isi antrean dan yang akan dilakukan (tidak ada yang berubah)
//   node auth-process-delete-queue.js --yes     hapus sungguhan
//   Opsi: --max=200 (pengaman jumlah per jalan), --project=<id>, --emulator=127.0.0.1:9099 --firestore-emulator=127.0.0.1:8090 (latihan)
//
// PENGAMAN: akun yang profilnya SUDAH ADA LAGI (orangnya mendaftar ulang setelah dihapus) tidak dihapus; entri antreannya saja yang
// dibuang. Akun yang sudah tidak ada di Authentication hanya dibuang dari antrean.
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
const maxPerRun = args.max === undefined ? 200 : Number(args.max);
if (!(maxPerRun > 0)) { console.error('--max harus > 0'); process.exit(1); }

(async () => {
  const snap = await db.collection('auth_cleanup_queue').limit(maxPerRun + 1).get();
  if (snap.empty) { console.log('Antrean kosong. Tidak ada yang perlu dihapus.'); return; }
  if (snap.size > maxPerRun) { console.error(`DITOLAK: antrean melebihi --max=${maxPerRun}. Periksa isinya dulu, lalu naikkan --max bila memang benar.`); process.exit(1); }

  const plan = [];
  for (const d of snap.docs) {
    const uid = d.id;
    const email = d.data().email || '(tanpa email)';
    if ((await db.doc(`users/${uid}`).get()).exists) { plan.push({ uid, email, aksi: 'lewati', alasan: 'profilnya ada lagi (mendaftar ulang); hanya entri antrean dibuang' }); continue; }
    try { await auth.getUser(uid); plan.push({ uid, email, aksi: 'hapus', alasan: 'hapus akun login' }); }
    catch (e) {
      if (e.code === 'auth/user-not-found') plan.push({ uid, email, aksi: 'bersih', alasan: 'akun login sudah tidak ada; entri antrean dibuang' });
      else plan.push({ uid, email, aksi: 'galat', alasan: e.code || e.message });
    }
  }

  console.log(`Isi antrean: ${plan.length}`);
  plan.forEach((p) => console.log(`  [${p.aksi}] ${p.email}  (${p.alasan})`));
  if (!real) { console.log('\nSIMULASI: tidak ada yang diubah. Tambahkan --yes untuk menjalankan.'); return; }

  let dihapus = 0, dibuang = 0, gagal = 0;
  for (const p of plan) {
    try {
      if (p.aksi === 'galat') { gagal++; continue; }
      if (p.aksi === 'hapus') { await auth.deleteUser(p.uid); dihapus++; }
      else dibuang++;
      await db.doc(`users_directory/${p.uid}`).delete().catch(() => {});
      await db.doc(`auth_cleanup_queue/${p.uid}`).delete();
    } catch (e) { gagal++; console.error(`  gagal ${p.email}: ${e.code || e.message}`); }
  }
  console.log(`\nSELESAI: ${dihapus} akun login dihapus, ${dibuang} entri dibuang tanpa menghapus akun, ${gagal} gagal. Email yang dihapus kini bebas dipakai mendaftar lagi.`);
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });
