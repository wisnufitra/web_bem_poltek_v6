// Tahap 9 (Des 2026): penghitung harian anonim `stat_harian` (tren pembaca/kunjungan di /admin/monitoring).
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app');
require('firebase/compat/firestore');

const RULES = path.resolve(process.env.RULES_PATH);
let testEnv, pass = 0, fail = 0;
const results = [];
async function check(name, fn) {
  try { await fn(); pass++; results.push(`  ok   ${name}`); }
  catch (e) { fail++; results.push(`  FAIL ${name}\n       ${String(e.message || e).split('\n')[0]}`); }
}
const authed = (uid) => testEnv.authenticatedContext(uid, { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
const pub = () => testEnv.unauthenticatedContext().firestore();
const inc = (n) => firebase.firestore.FieldValue.increment(n);

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem9',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master', namaTampilan: 'Master', email: 'm@x' });
    await db.doc('users/pan').set({ role_global: 'panitia', panitiaVotingEventIds: { ev1: true }, namaTampilan: 'Pan', email: 'p@x' });
    await db.doc('users/pan2').set({ role_global: 'panitia', panitiaVotingEventIds: { ev2: true }, namaTampilan: 'Pan2', email: 'p2@x' });
    await db.doc('pemilihan_events/ev1').set({ pemilihUids: ['mhs', 'v2'], status: 'berlangsung' });
    await db.doc('users/mhs').set({ role_global: 'mahasiswa', namaTampilan: 'Mhs', email: 'mh@x', isVerifiedStudent: true });
    await db.doc('stat_harian/berita_abc_20261201').set({ kind: 'berita', itemId: 'abc', tanggal: '20261201', views: 5 });
  });

  const baru = { kind: 'berita', itemId: 'xyz', tanggal: '20261202' };
  await check('publik boleh membuat dokumen hari baru dengan hitungan 1', () => assertSucceeds(pub().doc('stat_harian/berita_xyz_20261202').set({ ...baru, views: inc(1) }, { merge: true })));
  await check('publik boleh menaikkan views tepat 1', () => assertSucceeds(pub().doc('stat_harian/berita_abc_20261201').set({ kind: 'berita', itemId: 'abc', tanggal: '20261201', views: inc(1) }, { merge: true })));
  await check('publik TIDAK boleh menaikkan 2', () => assertFails(pub().doc('stat_harian/berita_abc_20261201').update({ views: inc(2) })));
  await check('publik TIDAK boleh menurunkan', () => assertFails(pub().doc('stat_harian/berita_abc_20261201').update({ views: inc(-3) })));
  await check('publik TIDAK boleh membuat dengan hitungan 50', () => assertFails(pub().doc('stat_harian/berita_zzz_20261202').set({ ...baru, itemId: 'zzz', views: 50 })));
  await check('ID dokumen harus cocok dengan isi', () => assertFails(pub().doc('stat_harian/lain_saja').set({ ...baru, views: 1 })));
  await check('jenis profil (wilayah/perangkat/sumber) boleh dibuat', () => assertSucceeds(pub().doc('stat_harian/wilayah_WIB_20261202').set({ kind: 'wilayah', itemId: 'WIB', tanggal: '20261202', views: inc(1) }, { merge: true })));
  await check('jenis di luar daftar ditolak', () => assertFails(pub().doc('stat_harian/rahasia_xyz_20261202').set({ kind: 'rahasia', itemId: 'xyz', tanggal: '20261202', views: 1 })));
  await check('field asing ditolak', () => assertFails(pub().doc('stat_harian/berita_f_20261202').set({ kind: 'berita', itemId: 'f', tanggal: '20261202', views: 1, email: 'a@b' })));
  await check('tidak boleh mengubah field selain views/downloads', () => assertFails(pub().doc('stat_harian/berita_abc_20261201').update({ itemId: 'lain' })));
  await check('publik tidak boleh menghapus', () => assertFails(pub().doc('stat_harian/berita_abc_20261201').delete()));
  await check('publik tidak boleh membaca', () => assertFails(pub().doc('stat_harian/berita_abc_20261201').get()));
  await check('mahasiswa tidak boleh membaca', () => assertFails(authed('mhs').doc('stat_harian/berita_abc_20261201').get()));
  await check('Master boleh membaca', () => assertSucceeds(authed('master').doc('stat_harian/berita_abc_20261201').get()));
  await check('Master boleh query rentang tanggal', () => assertSucceeds(authed('master').collection('stat_harian').where('tanggal', '>=', '20261101').get()));

  const lok = (uid, extra = {}) => ({ uid, lat: -7.77, lng: 110.41, akurasi: 30, wilayah: 'DI Yogyakarta - Sleman', wilayahId: 'DIY-SLM', jarakKampusKm: 0.5, at: firebase.firestore.FieldValue.serverTimestamp(), ...extra });
  await check('pemilih DPT boleh menulis lokasinya sendiri', () => assertSucceeds(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs'))));
  await check('pemilih boleh memperbarui lokasinya sendiri', () => assertSucceeds(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs', { lat: -7.8 }))));
  await check('tidak boleh menulis lokasi atas nama orang lain', () => assertFails(authed('mhs').doc('pemilihan_events/ev1/lokasi/v2').set(lok('v2'))));
  await check('non-DPT tidak boleh menulis lokasi', () => assertFails(authed('pan').doc('pemilihan_events/ev1/lokasi/pan').set(lok('pan'))));
  await check('field asing / koordinat tak valid ditolak', async () => { await assertFails(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs', { pilihan: 'k1' }))); await assertFails(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs', { lat: 200 }))); });
  await check('waktu harus waktu server', () => assertFails(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs', { at: new Date('2020-01-01') }))));
  await check('panitia event ini boleh membaca lokasi', () => assertSucceeds(authed('pan').doc('pemilihan_events/ev1/lokasi/mhs').get()));
  await check('panitia event lain TIDAK boleh membaca', () => assertFails(authed('pan2').doc('pemilihan_events/ev1/lokasi/mhs').get()));
  await check('pemilih lain tidak boleh membaca lokasi', async () => { await assertFails(authed('v2').doc('pemilihan_events/ev1/lokasi/mhs').get()); await assertFails(pub().doc('pemilihan_events/ev1/lokasi/mhs').get()); });
  await check('pemilih boleh membaca lokasinya sendiri (agar tahu sudah terkirim)', () => assertSucceeds(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').get()));
  await check('akurasi harus angka', () => assertFails(authed('mhs').doc('pemilihan_events/ev1/lokasi/mhs').set(lok('mhs', { akurasi: 'x'.repeat(5000) }))));
  await check('Master boleh membaca lokasi', () => assertSucceeds(authed('master').doc('pemilihan_events/ev1/lokasi/mhs').get()));

  console.log(results.join('\n'));
  console.log(`\n${pass} ok, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
