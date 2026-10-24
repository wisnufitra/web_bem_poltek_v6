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
    projectId: 'demo-bem2',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master' });
    await db.doc('users/panitia').set({ role_global: 'panitia' });
    await db.doc('users/maba1').set({ role_global: 'peserta_poster' });
    await db.doc('users/maba2').set({ role_global: 'peserta_poster' });
    await db.doc('poster_submissions/s1').set({ userId: 'maba1', tugasId: 't' });
    await db.doc('poster_submissions/s2').set({ userId: 'maba2', tugasId: 't' });
    await db.doc('poster_forum/f1').set({ judul: 'J', isi: 'I', penulisId: 'maba1', replies: [], createdAt: new Date() });
    await db.doc('poster_forms/form1').set({ title: 'F', isActive: true, targetRole: 'all', fields: [] });
    await db.doc('poster_form_responses/form1_maba2').set({ formId: 'form1', userId: 'maba2', answers: {} });
    await db.doc('poster_audit_logs/a1').set({ actionType: 'UMUM', details: 'x' });
  });

  // ---- histori ----
  const log = (over = {}) => ({ action: 'Login', oleh: 'Budi', email: 'b@x', uid: 'maba1', timestamp: FV.serverTimestamp(), ...over });
  await check('histori: log atas nama sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('histori').add(log())));
  await check('histori: log atas nama uid orang lain -> DITOLAK', () => assertFails(authed('maba1').collection('histori').add(log({ uid: 'maba2' }))));
  await check('histori: field liar -> DITOLAK', () => assertFails(authed('maba1').collection('histori').add(log({ role: 'master' }))));
  await check('histori: tanpa login -> DITOLAK', () => assertFails(pub().collection('histori').add(log())));

  // ---- pemilihan_requests ----
  const req = (over = {}) => ({ ormawa: 'HIMA', namaEvent: 'Pemira', deskripsi: 'd', fileSuratUrl: '', status: 'menunggu', diajukanPada: FV.serverTimestamp(), diajukanOleh: 'a@b', pengajuId: 'maba1', namaPengaju: 'A', ...over });
  await check('pemilihan_requests: pengaju login valid -> BERHASIL', () => assertSucceeds(authed('maba1').collection('pemilihan_requests').add(req())));
  await check('pemilihan_requests: tanpa login -> DITOLAK', () => assertFails(pub().collection('pemilihan_requests').add(req())));
  await check('pemilihan_requests: pengajuId palsu -> DITOLAK', () => assertFails(authed('maba1').collection('pemilihan_requests').add(req({ pengajuId: 'maba2' }))));
  await check('pemilihan_requests: status langsung "disetujui" -> DITOLAK', () => assertFails(authed('maba1').collection('pemilihan_requests').add(req({ status: 'disetujui' }))));
  await check('pemilihan_requests: nama event 500 karakter -> DITOLAK', () => assertFails(authed('maba1').collection('pemilihan_requests').add(req({ namaEvent: 'x'.repeat(500) }))));

  // pengaju membaca pengajuan sendiri (status/alasan), bukan milik orang lain
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const dbx = ctx.firestore();
    await dbx.doc('pemilihan_requests/rA').set({ pengajuId: 'maba1', status: 'ditolak', alasanPenolakan: 'x' });
    await dbx.doc('pemilihan_requests/rB').set({ pengajuId: 'maba2', status: 'menunggu' });
  });
  await check('pemilihan_requests: pengaju query pengajuan sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('pemilihan_requests').where('pengajuId', '==', 'maba1').get()));
  await check('pemilihan_requests: pengaju baca pengajuan orang lain -> DITOLAK', () => assertFails(authed('maba1').doc('pemilihan_requests/rB').get()));
  await check('pemilihan_requests: pengaju list SEMUA pengajuan -> DITOLAK', () => assertFails(authed('maba1').collection('pemilihan_requests').get()));
  await check('pemilihan_requests: pengaju mengubah status sendiri -> DITOLAK', () => assertFails(authed('maba1').doc('pemilihan_requests/rA').update({ status: 'disetujui' })));
  await check('pemilihan_requests: Master menandai disetujui -> BERHASIL', () => assertSucceeds(authed('master').doc('pemilihan_requests/rB').update({ status: 'disetujui', eventId: 'e1' })));
  await check('pemilihan_requests: Master list semua -> BERHASIL', () => assertSucceeds(authed('master').collection('pemilihan_requests').get()));

  // ---- poster_submissions ----
  await check('submissions: maba buat tugas atas nama sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('poster_submissions').add({ userId: 'maba1', tugasId: 't2' })));
  await check('submissions: maba buat tugas atas nama orang lain -> DITOLAK', () => assertFails(authed('maba1').collection('poster_submissions').add({ userId: 'maba2', tugasId: 't2' })));
  await check('submissions: maba query tugas sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('poster_submissions').where('userId', '==', 'maba1').get()));
  await check('submissions: maba baca tugas orang lain -> DITOLAK', () => assertFails(authed('maba1').doc('poster_submissions/s2').get()));
  await check('submissions: maba list SEMUA tugas -> DITOLAK', () => assertFails(authed('maba1').collection('poster_submissions').get()));
  await check('submissions: panitia list semua -> BERHASIL', () => assertSucceeds(authed('panitia').collection('poster_submissions').get()));
  await check('submissions: maba hapus tugas sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').doc('poster_submissions/s1').delete()));

  // ---- poster_forum ----
  const thread = (over = {}) => ({ judul: 'J', isi: 'I', penulisId: 'maba1', replies: [], createdAt: FV.serverTimestamp(), ...over });
  await check('forum: thread baru atas nama sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('poster_forum').add(thread())));
  await check('forum: thread atas nama orang lain -> DITOLAK', () => assertFails(authed('maba1').collection('poster_forum').add(thread({ penulisId: 'maba2' }))));
  await check('forum: thread dengan balasan palsu -> DITOLAK', () => assertFails(authed('maba1').collection('poster_forum').add(thread({ replies: [{ pengirimId: 'maba2', teks: 'x' }] }))));
  await check('forum: tambah 1 balasan atas nama sendiri (arrayUnion) -> BERHASIL', () => assertSucceeds(authed('maba2').doc('poster_forum/f1').update({ replies: FV.arrayUnion({ pengirim: 'B', pengirimId: 'maba2', teks: 'halo', waktu: new Date().toISOString() }) })));
  await check('forum: balasan atas nama orang lain -> DITOLAK', () => assertFails(authed('maba2').doc('poster_forum/f1').update({ replies: FV.arrayUnion({ pengirim: 'A', pengirimId: 'maba1', teks: 'palsu', waktu: new Date().toISOString() }) })));
  await check('forum: ubah judul thread orang lain -> DITOLAK', () => assertFails(authed('maba2').doc('poster_forum/f1').update({ judul: 'diretas' })));
  await check('forum: timpa seluruh replies -> DITOLAK', () => assertFails(authed('maba2').doc('poster_forum/f1').update({ replies: [] })));
  await check('forum: maba hapus thread -> DITOLAK', () => assertFails(authed('maba1').doc('poster_forum/f1').delete()));
  await check('forum: panitia hapus thread -> BERHASIL', () => assertSucceeds(authed('panitia').doc('poster_forum/f1').delete()));

  // ---- poster_forms ----
  await check('forms: maba baca form aktif -> BERHASIL', () => assertSucceeds(authed('maba1').collection('poster_forms').where('isActive', '==', true).get()));
  await check('forms: maba membuat form -> DITOLAK', () => assertFails(authed('maba1').collection('poster_forms').add({ title: 'x' })));
  await check('forms: maba menghapus form -> DITOLAK', () => assertFails(authed('maba1').doc('poster_forms/form1').delete()));
  await check('forms: panitia membuat form -> BERHASIL', () => assertSucceeds(authed('panitia').collection('poster_forms').add({ title: 'x' })));

  // ---- poster_form_responses ----
  await check('responses: maba kirim jawaban (ID formId_uid) -> BERHASIL', () => assertSucceeds(authed('maba1').doc('poster_form_responses/form1_maba1').set({ formId: 'form1', userId: 'maba1', answers: { a: 1 } })));
  await check('responses: ID tidak cocok pola -> DITOLAK', () => assertFails(authed('maba1').doc('poster_form_responses/acak').set({ formId: 'form1', userId: 'maba1', answers: {} })));
  await check('responses: kirim atas nama orang lain -> DITOLAK', () => assertFails(authed('maba1').doc('poster_form_responses/form1_maba2').set({ formId: 'form1', userId: 'maba2', answers: {} })));
  await check('responses: maba query jawaban sendiri -> BERHASIL', () => assertSucceeds(authed('maba1').collection('poster_form_responses').where('userId', '==', 'maba1').get()));
  await check('responses: maba baca jawaban orang lain -> DITOLAK', () => assertFails(authed('maba1').doc('poster_form_responses/form1_maba2').get()));
  await check('responses: maba menimpa jawaban sendiri (edit) -> DITOLAK', () => assertFails(authed('maba1').doc('poster_form_responses/form1_maba1').set({ formId: 'form1', userId: 'maba1', answers: { a: 2 } })));
  await check('responses: panitia query per form -> BERHASIL', () => assertSucceeds(authed('panitia').collection('poster_form_responses').where('formId', '==', 'form1').get()));

  // ---- poster_audit_logs ----
  await check('audit: maba menulis log -> DITOLAK', () => assertFails(authed('maba1').collection('poster_audit_logs').add({ actionType: 'UMUM', details: 'x' })));
  await check('audit: maba membaca log -> DITOLAK', () => assertFails(authed('maba1').collection('poster_audit_logs').get()));
  await check('audit: panitia menulis log -> BERHASIL', () => assertSucceeds(authed('panitia').collection('poster_audit_logs').add({ actionType: 'UMUM', details: 'x' })));
  await check('audit: panitia membaca log -> BERHASIL', () => assertSucceeds(authed('panitia').collection('poster_audit_logs').get()));
  await check('audit: panitia menghapus log -> DITOLAK', () => assertFails(authed('panitia').doc('poster_audit_logs/a1').delete()));
  await check('audit: Master menghapus log -> BERHASIL', () => assertSucceeds(authed('master').doc('poster_audit_logs/a1').delete()));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
