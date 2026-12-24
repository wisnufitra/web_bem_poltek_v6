// Tahap 8 (Des 2026): cermin publik Publikasi (`repository_public`) dan Pengajuan Berkas KM (`submissions`).
//  - penghitung views/downloads publik hanya boleh naik tepat 1; kolom `visibilitas` boleh ada di cermin;
//  - daftar semua pengajuan berkas (nama + kontak pengaju) hanya Master / admin BEM Pusat / admin DPM Pusat.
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

const tiket = (id, extra = {}) => ({
  ticketId: id, namaKegiatan: 'Seminar', penyelenggara: 'HIMA', currentStatus: 'Diajukan',
  verifiers: { sekjend: { status: 'menunggu' }, kemendagri: { status: 'menunggu' }, kemenkeu: { status: 'menunggu' }, banggar: { status: 'menunggu' } },
  ...extra,
});

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem8',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master', namaTampilan: 'Master', email: 'm@x' });
    await db.doc('users/adminBem').set({ role_global: 'admin', namaTampilan: 'Admin BEM', email: 'b@x', assignedEntityIds: ['bem_pusat'] });
    await db.doc('users/adminDpm').set({ role_global: 'admin', namaTampilan: 'Admin DPM', email: 'd@x', assignedEntityIds: ['dpm_pusat'] });
    await db.doc('users/adminHima').set({ role_global: 'admin', namaTampilan: 'Admin HIMA', email: 'h@x', assignedEntityIds: ['hima_elins'] });
    await db.doc('users/mhs').set({ role_global: 'mahasiswa', namaTampilan: 'Mhs', email: 'mh@x', isVerifiedStudent: true });
    await db.doc('repository_public/p1').set({ judul: 'Karya', status: 'approved', updated_at: new Date(), views: 10, downloads: 4 });
    await db.doc('repository_public/p0').set({ judul: 'Karya baru', status: 'approved', updated_at: new Date() });
    await db.doc('submissions/BEM-2026-AAAAAAAA').set(tiket('BEM-2026-AAAAAAAA'));
  });

  // ---- repository_public: penghitung ----
  const rp = (db, id) => db.doc(`repository_public/${id}`);
  await check('cermin: publik membaca karya', () => assertSucceeds(rp(pub(), 'p1').get()));
  await check('cermin: publik menaikkan views +1 -> BERHASIL', () => assertSucceeds(rp(pub(), 'p1').update({ views: inc(1) })));
  await check('cermin: publik menaikkan downloads +1 -> BERHASIL', () => assertSucceeds(rp(pub(), 'p1').update({ downloads: inc(1) })));
  await check('cermin: publik menaikkan views dan downloads sekaligus +1 -> BERHASIL', () => assertSucceeds(rp(pub(), 'p1').update({ views: inc(1), downloads: inc(1) })));
  await check('cermin: penghitung pertama pada karya tanpa views (+1) -> BERHASIL', () => assertSucceeds(rp(pub(), 'p0').update({ views: inc(1) })));
  await check('cermin: views +5 -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ views: inc(5) })));
  await check('cermin: views diisi angka sembarang 999999 -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ views: 999999 })));
  await check('cermin: views dikurangi -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ views: inc(-3) })));
  await check('cermin: downloads +2 -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ downloads: inc(2) })));
  await check('cermin: views +1 tetapi downloads +9 -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ views: inc(1), downloads: inc(9) })));
  await check('cermin: publik mengubah kolom lain (judul) -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ judul: 'Diretas' })));
  await check('cermin: publik menyelundupkan kolom lain bersama views -> DITOLAK', () => assertFails(rp(pub(), 'p1').update({ views: inc(1), status: 'approved', file_url: 'https://jahat' })));
  await check('cermin: mahasiswa login tetap tunduk pada batas +1 -> views +7 DITOLAK', () => assertFails(rp(authed('mhs'), 'p1').update({ views: inc(7) })));

  // ---- repository_public: visibilitas ----
  const isi = (extra = {}) => ({ judul: 'Terkunci', status: 'approved', updated_at: new Date(), visibilitas: 'Embargoed', ...extra });
  await check('cermin: Master menulis dengan kolom visibilitas -> BERHASIL', () => assertSucceeds(rp(authed('master'), 'k1').set(isi())));
  await check('cermin: admin menulis dengan kolom di luar daftar (email_kontak) -> DITOLAK', () => assertFails(rp(authed('adminBem'), 'k2').set(isi({ email_kontak: 'rahasia@x.id' }))));
  await check('cermin: publik membuat dokumen -> DITOLAK', () => assertFails(rp(pub(), 'k3').set(isi())));
  await check('cermin: Master menimpa views dengan angka lain (sinkronisasi) -> BERHASIL', () => assertSucceeds(rp(authed('master'), 'p1').set(isi({ views: 100, downloads: 50 }))));
  await check('cermin: hanya admin yang menghapus', async () => {
    await assertFails(rp(pub(), 'k1').delete());
    await assertSucceeds(rp(authed('master'), 'k1').delete());
  });

  // ---- submissions (Pengajuan Berkas KM) ----
  const sub = (db) => db.collection('submissions');
  await check('berkas: publik membaca SATU tiket yang diketahui -> BERHASIL', () => assertSucceeds(authed('mhs').doc('submissions/BEM-2026-AAAAAAAA').get()));
  await check('berkas: publik tanpa login membaca satu tiket -> BERHASIL', () => assertSucceeds(pub().doc('submissions/BEM-2026-AAAAAAAA').get()));
  await check('berkas: publik mendaftar semua pengajuan -> DITOLAK', () => assertFails(sub(pub()).get()));
  await check('berkas: mahasiswa mendaftar semua pengajuan -> DITOLAK', () => assertFails(sub(authed('mhs')).get()));
  await check('berkas: admin HIMA mendaftar semua pengajuan -> DITOLAK (dulu BERHASIL)', () => assertFails(sub(authed('adminHima')).get()));
  await check('berkas: admin BEM Pusat mendaftar semua pengajuan -> BERHASIL', () => assertSucceeds(sub(authed('adminBem')).get()));
  await check('berkas: admin DPM Pusat mendaftar semua pengajuan -> BERHASIL', () => assertSucceeds(sub(authed('adminDpm')).get()));
  await check('berkas: Master mendaftar semua pengajuan -> BERHASIL', () => assertSucceeds(sub(authed('master')).orderBy('ticketId').get()));
  await check('berkas: publik membuat pengajuan baru yang sah -> BERHASIL', () => assertSucceeds(pub().doc('submissions/BEM-2026-BBBBBBBB').set(tiket('BEM-2026-BBBBBBBB', { kontak: 'a@x.id', proposal: 'https://drive/x' }))));
  await check('berkas: pengajuan dengan 41 kolom -> DITOLAK', () => {
    const banyak = {}; for (let i = 0; i < 40; i++) banyak['k' + i] = 'x';
    return assertFails(pub().doc('submissions/BEM-2026-CCCCCCCC').set(tiket('BEM-2026-CCCCCCCC', banyak)));
  });
  await check('berkas: pengajuan langsung berstatus Disetujui -> DITOLAK', () => assertFails(pub().doc('submissions/BEM-2026-DDDDDDDD').set(tiket('BEM-2026-DDDDDDDD', { currentStatus: 'Disetujui' }))));
  await check('berkas: admin HIMA mengubah status verifikasi -> DITOLAK', () => assertFails(authed('adminHima').doc('submissions/BEM-2026-AAAAAAAA').update({ currentStatus: 'Disetujui' })));
  await check('berkas: admin BEM Pusat memperbarui verifikasi -> BERHASIL', () => assertSucceeds(authed('adminBem').doc('submissions/BEM-2026-AAAAAAAA').update({ 'verifiers.sekjend': { status: 'diverifikasi', catatan: '' }, currentStatus: 'Dalam Proses Verifikasi' })));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
