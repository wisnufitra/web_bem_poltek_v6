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
    // pendaftar baru yang belum disetujui (untuk uji pembatalan pendaftaran)
    await db.doc('users/baru1').set({ role_global: 'mahasiswa', namaTampilan: 'Baru Satu', nim: '6', email: 'n1@x', isVerifiedStudent: false, assignments: [] });
    await db.doc('users/baru2').set({ role_global: 'mahasiswa', namaTampilan: 'Baru Dua', nim: '7', email: 'n2@x', isVerifiedStudent: false, assignments: [] });
    await db.doc('users/baru3').set({ role_global: 'mahasiswa', namaTampilan: 'Baru Tiga', nim: '8', email: 'n3@x', isVerifiedStudent: false, assignments: [] });
    await db.doc('users/baru4').set({ role_global: 'mahasiswa', namaTampilan: 'Baru Empat', nim: '9', email: 'n4@x', isVerifiedStudent: false });          // tanpa field assignments
    await db.doc('users/berjabatan').set({ role_global: 'mahasiswa', namaTampilan: 'Berjabatan', nim: '10', email: 'j@x', isVerifiedStudent: false, assignments: [{ entity_id: 'x', role: 'anggota' }] });
    await db.doc('users/petugas1').set({ role: 'petugas', petugasRole: 'bilik', eventId: 'e1', username: 'p1', nama: 'Petugas', createdBy: 'panitia', createdAt: 1 });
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

  await check('users: pendaftar baru menyertakan catatan hasil kirim email verifikasi saat daftar -> BERHASIL', () => assertSucceeds(authed('baru9').doc('users/baru9').set({ role_global: 'mahasiswa', namaTampilan: 'B9', assignments: [], isVerifiedStudent: false, verifikasiEmail: { terkirim: false, kode: 'auth/too-many-requests', at: FV.serverTimestamp() } })));

  // ---- penanaman kolom istimewa saat DAFTAR (audit 31 Okt 2026) ----
  // Daftar kandidat DPT (PanitiaKelolaPemilih) = users dengan isVerifiedStudent==true, dan gerbang "mahasiswa disetujui"
  // (AdminLayout) juga memakai kolom itu. Jadi pendaftar TIDAK boleh membuat profilnya dengan nilai true (lewat SDK langsung).
  const daftarJahat = (uid, extra) => authed(uid).doc(`users/${uid}`).set({ role_global: 'mahasiswa', namaTampilan: 'X', assignments: [], ...extra });
  await check('daftar: menanam isVerifiedStudent:true (melewati persetujuan admin/KPU) -> DITOLAK', () => assertFails(daftarJahat('jahat1', { isVerifiedStudent: true })));
  await check('daftar: menanam panitiaVotingEventIds (delegasi panitia event) -> DITOLAK', () => assertFails(daftarJahat('jahat2', { isVerifiedStudent: false, panitiaVotingEventIds: ['e1'] })));
  await check('daftar: menanam assignedEntityIds (lingkup organisasi admin) -> DITOLAK', () => assertFails(daftarJahat('jahat3', { isVerifiedStudent: false, assignedEntityIds: ['bem_pusat'] })));
  await check('daftar: menanam kementerian (kolom lama berhak istimewa) -> DITOLAK', () => assertFails(daftarJahat('jahat4', { isVerifiedStudent: false, kementerian: 'Kementerian Pemuda dan Olahraga (PORA)' })));
  await check('daftar: menanam petugasRole/createdBy -> DITOLAK', () => assertFails(daftarJahat('jahat5', { isVerifiedStudent: false, petugasRole: 'bilik', createdBy: 'master' })));
  await check('daftar: peserta poster menanam isVerifiedStudent:true -> DITOLAK', () => assertFails(authed('jahat6').doc('users/jahat6').set({ role_global: 'peserta_poster', namaTampilan: 'X', isVerifiedStudent: true, assignments: [{ entity_id: 'poster_2026', role: 'peserta' }] })));
  await check('daftar: peserta poster mendaftar normal tetap -> BERHASIL', () => assertSucceeds(authed('maba2').doc('users/maba2').set({ role_global: 'peserta_poster', namaTampilan: 'Maba Dua', assignments: [{ entity_id: 'poster_2026', role: 'peserta' }] })));
  await check('daftar: tanpa kolom isVerifiedStudent sama sekali tetap -> BERHASIL', () => assertSucceeds(authed('baru10').doc('users/baru10').set({ role_global: 'mahasiswa', namaTampilan: 'B10', assignments: [] })));
  await check('daftar: setelah batal-daftar lalu daftar ulang dengan isVerifiedStudent:true -> DITOLAK', async () => { await authed('baru5').doc('users/baru5').set({ role_global: 'mahasiswa', namaTampilan: 'B5', assignments: [], isVerifiedStudent: false }); await authed('baru5').doc('users/baru5').delete(); await assertFails(daftarJahat('baru5', { isVerifiedStudent: true })); });

  // ---- pembatalan pendaftaran oleh pemilik (mahasiswa belum disetujui) ----
  await check('batal daftar: mahasiswa BELUM disetujui menghapus profilnya sendiri -> BERHASIL', () => assertSucceeds(authed('baru1').doc('users/baru1').delete()));
  await check('batal daftar: tanpa field assignments sama sekali tetap bisa -> BERHASIL', () => assertSucceeds(authed('baru4').doc('users/baru4').delete()));
  await check('batal daftar: menghapus profil ORANG LAIN -> DITOLAK', () => assertFails(authed('baru2').doc('users/baru3').delete()));
  await check('batal daftar: mahasiswa yang SUDAH disetujui -> DITOLAK', () => assertFails(authed('mhs1').doc('users/mhs1').delete()));
  await check('batal daftar: mahasiswa yang sudah punya jabatan -> DITOLAK', () => assertFails(authed('berjabatan').doc('users/berjabatan').delete()));
  await check('batal daftar: peserta poster -> DITOLAK', () => assertFails(authed('maba').doc('users/maba').delete()));
  await check('batal daftar: panitia -> DITOLAK', () => assertFails(authed('panitia').doc('users/panitia').delete()));
  await check('batal daftar: petugas TPS menghapus dokumennya sendiri -> DITOLAK', () => assertFails(authed('petugas1').doc('users/petugas1').delete()));
  await check('batal daftar: admin (bukan master) menghapus pendaftar -> DITOLAK (tetap hanya Master)', () => assertFails(authed('admin').doc('users/baru2').delete()));
  await check('batal daftar: master menghapus pendaftar -> BERHASIL', () => assertSucceeds(authed('master').doc('users/baru2').delete()));
  await check('batal daftar: tanpa login -> DITOLAK', () => assertFails(pub().doc('users/baru3').delete()));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
