// Tahap 6: privasi koleksi `users` + direktori nama `users_directory`.
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app');
require('firebase/compat/firestore');
const FV = firebase.firestore.FieldValue;

const RULES = path.resolve(process.env.RULES_PATH);
let testEnv, pass = 0, fail = 0;
const results = [];
async function check(name, fn) {
  try { await fn(); pass++; results.push(`  ok   ${name}`); }
  catch (e) { fail++; results.push(`  FAIL ${name}\n       ${String(e.message || e).split('\n')[0]}`); }
}
const authed = (uid) => testEnv.authenticatedContext(uid, { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
const pub = () => testEnv.unauthenticatedContext().firestore();

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem6',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master', namaTampilan: 'Master', nim: '0', email: 'm@x' });
    await db.doc('users/admin').set({ role_global: 'admin', namaTampilan: 'Admin', nim: '1', email: 'a@x' });
    await db.doc('users/panitia').set({ role_global: 'panitia', namaTampilan: 'Panitia', nim: '2', email: 'p@x' });
    await db.doc('users/mhs1').set({ role_global: 'mahasiswa', namaTampilan: 'Mhs Satu', nim: '3', email: 'm1@x', isVerifiedStudent: true });
    await db.doc('users/mhs2').set({ role_global: 'mahasiswa', namaTampilan: 'Mhs Dua', nim: '4', email: 'm2@x', isVerifiedStudent: true });
    await db.doc('users/maba').set({ role_global: 'peserta_poster', namaTampilan: 'Maba', nim: '5', email: 'b@x' });
    await db.doc('users_directory/mhs2').set({ namaTampilan: 'Mhs Dua' });
  });

  // ---- baca dokumen users ----
  await check('users: mahasiswa membaca dokumennya sendiri -> BERHASIL', () => assertSucceeds(authed('mhs1').doc('users/mhs1').get()));
  await check('users: mahasiswa membaca dokumen mahasiswa LAIN (NIM/email) -> DITOLAK', () => assertFails(authed('mhs1').doc('users/mhs2').get()));
  await check('users: mahasiswa membaca dokumen admin -> DITOLAK', () => assertFails(authed('mhs1').doc('users/admin').get()));
  await check('users: peserta poster membaca dokumen orang lain -> DITOLAK', () => assertFails(authed('maba').doc('users/mhs1').get()));
  await check('users: peserta poster membaca dokumennya sendiri -> BERHASIL', () => assertSucceeds(authed('maba').doc('users/maba').get()));
  await check('users: tanpa login -> DITOLAK', () => assertFails(pub().doc('users/mhs1').get()));
  await check('users: admin membaca dokumen siapa pun -> BERHASIL', () => assertSucceeds(authed('admin').doc('users/mhs1').get()));
  await check('users: master membaca dokumen siapa pun -> BERHASIL', () => assertSucceeds(authed('master').doc('users/mhs2').get()));
  await check('users: panitia membaca dokumen mahasiswa -> BERHASIL', () => assertSucceeds(authed('panitia').doc('users/mhs1').get()));

  // ---- daftar users ----
  await check('users: mahasiswa melist seluruh koleksi -> DITOLAK', () => assertFails(authed('mhs1').collection('users').get()));
  await check('users: mahasiswa melist hanya yang terverifikasi -> DITOLAK', () => assertFails(authed('mhs1').collection('users').where('isVerifiedStudent', '==', true).get()));
  await check('users: peserta poster melist -> DITOLAK', () => assertFails(authed('maba').collection('users').get()));
  await check('users: admin melist -> BERHASIL', () => assertSucceeds(authed('admin').collection('users').get()));
  await check('users: master melist -> BERHASIL', () => assertSucceeds(authed('master').collection('users').get()));
  await check('users: panitia melist mahasiswa terverifikasi (penyusunan DPT) -> BERHASIL', () => assertSucceeds(authed('panitia').collection('users').where('isVerifiedStudent', '==', true).get()));
  await check('users: tanpa login melist -> DITOLAK', () => assertFails(pub().collection('users').get()));
  await check('users: akun tanpa dokumen users (mis. anonim) melist -> DITOLAK', () => assertFails(authed('hantu').collection('users').get()));

  // ---- direktori nama ----
  await check('direktori: mahasiswa membaca direktori -> BERHASIL', () => assertSucceeds(authed('mhs1').collection('users_directory').get()));
  await check('direktori: peserta poster membaca direktori -> BERHASIL', () => assertSucceeds(authed('maba').doc('users_directory/mhs2').get()));
  await check('direktori: tanpa login -> DITOLAK', () => assertFails(pub().collection('users_directory').get()));
  await check('direktori: pemilik menulis namanya sendiri -> BERHASIL', () => assertSucceeds(authed('mhs1').doc('users_directory/mhs1').set({ namaTampilan: 'Mhs Satu', updatedAt: FV.serverTimestamp() })));
  await check('direktori: pemilik menulis di dokumen orang lain -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs2').set({ namaTampilan: 'Palsu' })));
  await check('direktori: menambah field NIM/email -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs1').set({ namaTampilan: 'x', nim: '3' })));
  await check('direktori: nama kosong -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs1').set({ namaTampilan: '' })));
  await check('direktori: nama 121 karakter -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs1').set({ namaTampilan: 'x'.repeat(121) })));
  await check('direktori: nama bukan string -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs1').set({ namaTampilan: 123 })));
  await check('direktori: tanpa login menulis -> DITOLAK', () => assertFails(pub().doc('users_directory/x').set({ namaTampilan: 'x' })));
  await check('direktori: admin menulis entri akun lain (rekonsiliasi) -> BERHASIL', () => assertSucceeds(authed('admin').doc('users_directory/mhs2').set({ namaTampilan: 'Mhs Dua', updatedAt: FV.serverTimestamp() })));
  await check('direktori: mahasiswa menghapus entri orang lain -> DITOLAK', () => assertFails(authed('mhs1').doc('users_directory/mhs2').delete()));
  await check('direktori: pemilik menghapus entrinya -> BERHASIL', () => assertSucceeds(authed('mhs1').doc('users_directory/mhs1').delete()));

  // ---- jalur lain yang bergantung pada users tetap jalan ----
  await check('users: self-register mahasiswa tetap jalan', () => assertSucceeds(authed('baru').doc('users/baru').set({ role_global: 'mahasiswa', namaTampilan: 'Baru', assignments: [] })));
  await check('users: pemilik mengubah nama profilnya tetap jalan', () => assertSucceeds(authed('mhs1').doc('users/mhs1').update({ namaTampilan: 'Mhs Satu B' })));
  await check('users: pemilik menaikkan role sendiri tetap DITOLAK', () => assertFails(authed('mhs1').doc('users/mhs1').update({ role_global: 'master' })));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
