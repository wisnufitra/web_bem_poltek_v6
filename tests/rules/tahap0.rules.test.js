const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

const RULES = path.resolve(process.env.RULES_PATH);
let testEnv, pass = 0, fail = 0;
const results = [];
async function check(name, fn) {
  try { await fn(); pass++; results.push(`  ok   ${name}`); }
  catch (e) { fail++; results.push(`  FAIL ${name}\n       ${String(e.message || e).split('\n')[0]}`); }
}
const authed = (uid) => testEnv.authenticatedContext(uid, { email_verified: true, firebase: { sign_in_provider: 'password' } }).firestore();
const pub = () => testEnv.unauthenticatedContext().firestore();

const NEW_TICKET = 'SC-ABCD2345';
const OLD_TICKET = 'SC-AB12';
const PUBID = 'p'.repeat(20);

const privBooking = (over = {}) => ({ ticketCode: NEW_TICKET, publicId: PUBID, status: 'aktif', nama: 'Budi', kontak: '0812', tanggal: '2026-12-01', waktuMulai: '09:00', waktuSelesai: '10:00', lokasi: 'Aula', organisasi: 'HIMA', ...over });
const pubBooking = (over = {}) => ({ tanggal: '2026-12-01', waktuMulai: '09:00', waktuSelesai: '10:00', lokasi: 'Aula', status: 'aktif', organisasi: 'HIMA', deskripsi: 'rapat', ...over });

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem0',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master' });
    await db.doc('users/admin1').set({ role_global: 'admin' });
    await db.doc('users/kemenpora').set({ role_global: 'admin', kementerian: 'Kementerian Pemuda dan Olahraga (PORA)' });
    await db.doc('users/u1').set({ role_global: 'mahasiswa' });
    await db.doc(`peminjamanSC/${NEW_TICKET}`).set(privBooking());
    await db.doc(`peminjamanSC/${OLD_TICKET}`).set(privBooking({ ticketCode: OLD_TICKET }));
    await db.doc(`peminjamanSC_public/${PUBID}`).set(pubBooking());
    await db.doc('master_metadata/whatsapp_config').set({ wa_dagri: '0812345', fonnte_token: 'RAHASIA' });
    await db.doc('master_metadata/organization_structure').set({ entities: {} });
  });

  // ---- peminjamanSC (privat) ----
  await check('publik get dokumen privat dengan tiket baru (>=11) -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC/${NEW_TICKET}`).get()));
  await check('publik get dokumen privat dengan tiket LAMA (4 karakter) -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC/${OLD_TICKET}`).get()));
  await check('admin tetap bisa get tiket lama', () => assertSucceeds(authed('admin1').doc(`peminjamanSC/${OLD_TICKET}`).get()));
  await check('publik LIST dokumen privat -> DITOLAK', () => assertFails(pub().collection('peminjamanSC').get()));
  await check('admin list dokumen privat -> BERHASIL', () => assertSucceeds(authed('admin1').collection('peminjamanSC').get()));
  await check('publik membuat booking baru yang valid -> BERHASIL', () => assertSucceeds(pub().doc('peminjamanSC/SC-ZZZZ9999').set(privBooking({ ticketCode: 'SC-ZZZZ9999' }))));
  await check('publik membuat booking dengan ID pendek -> DITOLAK', () => assertFails(pub().doc('peminjamanSC/SC-1').set(privBooking({ ticketCode: 'SC-1' }))));
  await check('publik membuat booking status "selesai" -> DITOLAK', () => assertFails(pub().doc('peminjamanSC/SC-YYYY8888').set(privBooking({ ticketCode: 'SC-YYYY8888', status: 'selesai' }))));
  await check('publik membuat booking tanpa publicId -> DITOLAK', () => assertFails(pub().doc('peminjamanSC/SC-XXXX7777').set((() => { const d = privBooking({ ticketCode: 'SC-XXXX7777' }); delete d.publicId; return d; })())));
  await check('publik membuat booking dengan ticketCode != ID dokumen -> DITOLAK', () => assertFails(pub().doc('peminjamanSC/SC-WWWW6666').set(privBooking({ ticketCode: 'SC-OTHER000' }))));
  await check('publik reschedule via tiket (tanggal/jam) -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC/${NEW_TICKET}`).update({ tanggal: '2026-12-02', waktuMulai: '10:00', waktuSelesai: '11:00' })));
  await check('publik batalkan via tiket -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC/${NEW_TICKET}`).update({ status: 'dibatalkan' })));
  await check('publik ubah nama peminjam -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC/${NEW_TICKET}`).update({ nama: 'hack' })));
  await check('publik hapus booking -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC/${NEW_TICKET}`).delete()));
  await check('admin (admin biasa, non-PORA) membuat booking status "dibatalkan" (alat rekey) -> BERHASIL', () => assertSucceeds(authed('admin1').doc('peminjamanSC/SC-REKEY1111').set(privBooking({ ticketCode: 'SC-REKEY1111', status: 'dibatalkan' }))));

  // ---- peminjamanSC_public ----
  await check('publik membaca/list kalender publik -> BERHASIL', () => assertSucceeds(pub().collection('peminjamanSC_public').where('status', '==', 'aktif').get()));
  await check('publik membuat dok publik baru (ID acak 20, aktif) -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC_public/${'q'.repeat(20)}`).set(pubBooking())));
  await check('publik membuat dok publik dengan ID pendek (= kode tiket lama) -> DITOLAK', () => assertFails(pub().doc('peminjamanSC_public/SC-AB12').set(pubBooking())));
  await check('publik membuat dok publik dengan field PII -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC_public/${'r'.repeat(20)}`).set(pubBooking({ nama: 'Budi' }))));
  await check('publik membuat dok publik status "dibatalkan" -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC_public/${'s'.repeat(20)}`).set(pubBooking({ status: 'dibatalkan' }))));
  await check('publik reschedule dok publik (tanggal/jam) -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC_public/${PUBID}`).update({ tanggal: '2026-12-03' })));
  await check('publik batalkan dok publik -> BERHASIL', () => assertSucceeds(pub().doc(`peminjamanSC_public/${PUBID}`).update({ status: 'dibatalkan' })));
  await check('publik menimpa lokasi/organisasi/deskripsi dok publik -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC_public/${PUBID}`).update({ lokasi: 'Lain', organisasi: 'X', deskripsi: 'spam' })));
  await check('publik set status ke nilai aneh -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC_public/${PUBID}`).update({ status: 'hapus' })));
  await check('Kemenpora ubah semua field dok publik -> BERHASIL', () => assertSucceeds(authed('kemenpora').doc(`peminjamanSC_public/${PUBID}`).update({ lokasi: 'Lain', deskripsi: 'ok' })));
  await check('Kemenpora hapus dok publik -> BERHASIL', () => assertSucceeds(authed('kemenpora').doc(`peminjamanSC_public/${'q'.repeat(20)}`).delete()));
  await check('publik hapus dok publik -> DITOLAK', () => assertFails(pub().doc(`peminjamanSC_public/${PUBID}`).delete()));

  // ---- WhatsApp config ----
  await check('publik membaca whatsapp_config (token Fonnte) -> DITOLAK', () => assertFails(pub().doc('master_metadata/whatsapp_config').get()));
  await check('mahasiswa login membaca whatsapp_config -> DITOLAK', () => assertFails(authed('u1').doc('master_metadata/whatsapp_config').get()));
  await check('admin membaca whatsapp_config -> BERHASIL', () => assertSucceeds(authed('admin1').doc('master_metadata/whatsapp_config').get()));
  await check('Master menulis whatsapp_config -> BERHASIL', () => assertSucceeds(authed('master').doc('master_metadata/whatsapp_config').set({ wa_dagri: '08' })));
  await check('admin menulis whatsapp_config -> DITOLAK', () => assertFails(authed('admin1').doc('master_metadata/whatsapp_config').set({ wa_dagri: '08' })));
  await check('publik tetap bisa membaca organization_structure -> BERHASIL', () => assertSucceeds(pub().doc('master_metadata/organization_structure').get()));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
