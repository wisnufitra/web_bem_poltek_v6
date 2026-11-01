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

  // ---- pengumuman ----
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const dbx = ctx.firestore();
    // role:'admin' disertakan karena isAdminOnly() GALAT (=> ditolak) bagi admin tanpa kolom role; itu keterbatasan lama, bukan bagian uji ini
    await dbx.doc('users/adminA').set({ role_global: 'admin', role: 'admin' });
    await dbx.doc('users/adminB').set({ role_global: 'admin', role: 'admin' });
    const p = (isPublished, targetType, pembuatUid) => ({ judul: 'J', isi: 'I', isPublished, targetType, pembuatUid, createdAt: new Date() });
    await dbx.doc('pengumuman/umumTerbit').set(p(true, 'umum', 'master'));
    await dbx.doc('pengumuman/umumDraft').set(p(false, 'umum', 'master'));
    await dbx.doc('pengumuman/mhsTerbit').set(p(true, 'mahasiswa', 'master'));
    await dbx.doc('pengumuman/mhsDraft').set(p(false, 'mahasiswa', 'master'));
    await dbx.doc('pengumuman/semuaTerbit').set(p(true, 'semua', 'master'));
    await dbx.doc('pengumuman/pengurusTerbit').set(p(true, 'pengurus', 'master'));
    await dbx.doc('pengumuman/orgTerbit').set(p(true, 'organisasi', 'adminA'));
    await dbx.doc('pengumuman/orgDraftA').set(p(false, 'organisasi', 'adminA'));
  });
  const peng = (db) => db.collection('pengumuman');
  const newOrg = (uid, over = {}) => ({ judul: 'J', isi: 'I', isPublished: true, targetType: 'organisasi', targetEntityIds: ['ukm1'], pembuatUid: uid, createdAt: FV.serverTimestamp(), ...over });

  // baca satu dokumen: tamu
  await check('pengumuman: tamu baca umum terbit -> BERHASIL', () => assertSucceeds(pub().doc('pengumuman/umumTerbit').get()));
  await check('pengumuman: tamu baca umum DRAFT -> DITOLAK', () => assertFails(pub().doc('pengumuman/umumDraft').get()));
  await check('pengumuman: tamu baca mahasiswa terbit -> DITOLAK', () => assertFails(pub().doc('pengumuman/mhsTerbit').get()));
  await check('pengumuman: tamu baca alias lama "semua" -> DITOLAK', () => assertFails(pub().doc('pengumuman/semuaTerbit').get()));
  await check('pengumuman: tamu baca pengurus terbit -> DITOLAK', () => assertFails(pub().doc('pengumuman/pengurusTerbit').get()));
  await check('pengumuman: tamu baca organisasi terbit -> DITOLAK', () => assertFails(pub().doc('pengumuman/orgTerbit').get()));
  // baca satu dokumen: login
  await check('pengumuman: mahasiswa baca mahasiswa terbit -> BERHASIL', () => assertSucceeds(authed('maba1').doc('pengumuman/mhsTerbit').get()));
  await check('pengumuman: mahasiswa baca alias lama "semua" -> BERHASIL', () => assertSucceeds(authed('maba1').doc('pengumuman/semuaTerbit').get()));
  await check('pengumuman: mahasiswa baca umum DRAFT -> DITOLAK', () => assertFails(authed('maba1').doc('pengumuman/umumDraft').get()));
  await check('pengumuman: mahasiswa baca draft orang -> DITOLAK', () => assertFails(authed('maba1').doc('pengumuman/orgDraftA').get()));
  await check('pengumuman: admin baca draft sendiri -> BERHASIL', () => assertSucceeds(authed('adminA').doc('pengumuman/orgDraftA').get()));
  await check('pengumuman: admin baca draft admin lain -> DITOLAK', () => assertFails(authed('adminB').doc('pengumuman/orgDraftA').get()));
  await check('pengumuman: Master baca draft siapa pun -> BERHASIL', () => assertSucceeds(authed('master').doc('pengumuman/orgDraftA').get()));
  await check('pengumuman: Master baca draft sendiri -> BERHASIL', () => assertSucceeds(authed('master').doc('pengumuman/mhsDraft').get()));

  // kueri yang benar-benar dipakai aplikasi
  await check('pengumuman: kueri tamu (terbit+umum, urut createdAt) -> BERHASIL', () => assertSucceeds(peng(pub()).where('isPublished', '==', true).where('targetType', '==', 'umum').orderBy('createdAt', 'desc').limit(100).get()));
  await check('pengumuman: kueri login (terbit, urut createdAt) -> BERHASIL', () => assertSucceeds(peng(authed('maba1')).where('isPublished', '==', true).orderBy('createdAt', 'desc').limit(100).get()));
  await check('pengumuman: kueri Master tanpa filter -> BERHASIL', () => assertSucceeds(peng(authed('master')).orderBy('createdAt', 'desc').get()));
  await check('pengumuman: kueri admin (pembuatUid sendiri) -> BERHASIL', () => assertSucceeds(peng(authed('adminA')).where('pembuatUid', '==', 'adminA').orderBy('createdAt', 'desc').get()));
  // kueri yang bisa mengikutkan dokumen terlarang harus ditolak utuh
  await check('pengumuman: tamu kueri terbit tanpa filter target -> DITOLAK', () => assertFails(peng(pub()).where('isPublished', '==', true).get()));
  await check('pengumuman: tamu kueri umum tanpa filter terbit -> DITOLAK', () => assertFails(peng(pub()).where('targetType', '==', 'umum').get()));
  await check('pengumuman: tamu kueri tanpa filter -> DITOLAK', () => assertFails(peng(pub()).get()));
  await check('pengumuman: mahasiswa kueri tanpa filter -> DITOLAK', () => assertFails(peng(authed('maba1')).get()));
  await check('pengumuman: mahasiswa kueri draft -> DITOLAK', () => assertFails(peng(authed('maba1')).where('isPublished', '==', false).get()));
  await check('pengumuman: admin kueri pembuatUid admin lain -> DITOLAK', () => assertFails(peng(authed('adminB')).where('pembuatUid', '==', 'adminA').get()));

  // tulis
  await check('pengumuman: admin buat untuk organisasi -> BERHASIL', () => assertSucceeds(peng(authed('adminA')).add(newOrg('adminA'))));
  await check('pengumuman: admin buat tipe umum lewat SDK -> DITOLAK', () => assertFails(peng(authed('adminA')).add(newOrg('adminA', { targetType: 'umum' }))));
  await check('pengumuman: admin buat atas nama orang lain -> DITOLAK', () => assertFails(peng(authed('adminA')).add(newOrg('adminB'))));
  await check('pengumuman: mahasiswa buat pengumuman -> DITOLAK', () => assertFails(peng(authed('maba1')).add(newOrg('maba1'))));
  await check('pengumuman: tamu buat pengumuman -> DITOLAK', () => assertFails(peng(pub()).add(newOrg('x'))));
  await check('pengumuman: Master buat tipe pengurus -> BERHASIL', () => assertSucceeds(peng(authed('master')).add(newOrg('master', { targetType: 'pengurus', targetEntityIds: [] }))));
  await check('pengumuman: admin ubah status terbit miliknya -> BERHASIL', () => assertSucceeds(authed('adminA').doc('pengumuman/orgDraftA').update({ isPublished: true })));
  await check('pengumuman: admin ubah target miliknya jadi umum -> DITOLAK', () => assertFails(authed('adminA').doc('pengumuman/orgTerbit').update({ targetType: 'umum' })));
  await check('pengumuman: admin alihkan pembuatUid -> DITOLAK', () => assertFails(authed('adminA').doc('pengumuman/orgTerbit').update({ pembuatUid: 'adminB' })));
  await check('pengumuman: admin ubah milik admin lain -> DITOLAK', () => assertFails(authed('adminB').doc('pengumuman/orgTerbit').update({ judul: 'x' })));
  await check('pengumuman: Master ubah target -> BERHASIL', () => assertSucceeds(authed('master').doc('pengumuman/orgTerbit').update({ targetType: 'pengurus', targetEntityIds: [], targetEntityNames: [] })));
  await check('pengumuman: admin hapus milik admin lain -> DITOLAK', () => assertFails(authed('adminB').doc('pengumuman/orgDraftA').delete()));
  await check('pengumuman: admin hapus miliknya -> BERHASIL', () => assertSucceeds(authed('adminA').doc('pengumuman/orgDraftA').delete()));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
