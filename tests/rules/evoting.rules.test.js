const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const firebase = require('firebase/compat/app');
require('firebase/compat/firestore');

const RULES = path.resolve(process.env.RULES_PATH);
const FV = firebase.firestore.FieldValue;
const TS = firebase.firestore.Timestamp;

let testEnv;
let pass = 0, fail = 0;
const results = [];

async function check(name, fn) {
  try { await fn(); pass++; results.push(`  ok   ${name}`); }
  catch (e) { fail++; results.push(`  FAIL ${name}\n       ${String(e.message || e).split('\n')[0]}`); }
}

const ZERO = { k1: 0, k2: 0, k3: 0, k4: 0, k5: 0, k6: 0, k7: 0, k8: 0, k9: 0, k10: 0, k11: 0, k12: 0, abstain: 0 };
const past = () => TS.fromMillis(Date.now() - 3600 * 1000);
const future = () => TS.fromMillis(Date.now() + 3600 * 1000);

const authed = (uid, extra = {}) => testEnv.authenticatedContext(uid, { email_verified: true, firebase: { sign_in_provider: 'password' }, ...extra }).firestore();
const anon = (uid) => testEnv.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();

function eventDoc(over = {}) {
  return {
    namaEvent: 'Pemira', votingModel: 'v2', status: 'otomatis',
    tanggalMulai: past(), tanggalSelesai: future(),
    pemilihUids: ['u1', 'u2'],
    pemilih: [{ uid: 'u1', nama: 'A' }, { uid: 'u2', nama: 'B' }],
    pemilihInfo: { u1: { telahMemilih: false }, u2: { telahMemilih: false } },
    kandidat: [{ id: 1, nama: 'X', slot: 'k1' }, { id: 2, nama: 'Y', slot: 'k2' }],
    slotAktif: ['k1', 'k2'], allowAbstain: true, isOfflineMode: false, publishResults: false,
    ...over,
  };
}
const hasilDoc = () => ({ suara: { ...ZERO }, total: 0, voteTimestamps: [] });

async function seed() {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const users = {
      master: { role_global: 'master' },
      panitia1: { role_global: 'panitia', panitiaVotingEventIds: ['e1', 'e_off', 'e_future', 'e_ended'] },
      panitia2: { role_global: 'panitia', panitiaVotingEventIds: ['e2'] },
      u1: { role_global: 'mahasiswa' }, u2: { role_global: 'mahasiswa' }, u3: { role_global: 'mahasiswa' },
      bilik1: { role: 'petugas', eventId: 'e_off', petugasRole: 'bilik' },
      reg1: { role: 'petugas', eventId: 'e_off', petugasRole: 'registrasi' },
      bilikOther: { role: 'petugas', eventId: 'e2', petugasRole: 'bilik' },
      adminX: { role_global: 'admin' },
      // admin yang dokumennya MEMUAT kolom role (mis. disetujui lewat halaman lama): isAdminOnly() bernilai benar, jadi klausa admin pada users/update berlaku
      adminLegacy: { role_global: 'admin', role: 'admin' },
    };
    for (const [id, d] of Object.entries(users)) await db.doc(`users/${id}`).set(d);
    await db.doc('pemilihan_events/e1').set(eventDoc());
    await db.doc('pemilihan_events/e1/hasil/suara').set(hasilDoc());
    await db.doc('pemilihan_events/e_off').set(eventDoc({ isOfflineMode: true }));
    await db.doc('pemilihan_events/e_off/hasil/suara').set(hasilDoc());
    await db.doc('pemilihan_events/e_closed').set(eventDoc({ status: 'selesai' }));
    await db.doc('pemilihan_events/e_closed/hasil/suara').set(hasilDoc());
    await db.doc('pemilihan_events/e_future').set(eventDoc({ status: 'akan datang', tanggalMulai: future(), tanggalSelesai: TS.fromMillis(Date.now() + 7200 * 1000) }));
    await db.doc('pemilihan_events/e_future/hasil/suara').set(hasilDoc());
    { const d = eventDoc(); delete d.votingModel; await db.doc('pemilihan_events/e_legacy').set(d); }
    // event yang jendelanya sudah lewat tetapi belum berstatus 'selesai' (dipakai skenario audit 1 Nov 2026)
    await db.doc('pemilihan_events/e_ended').set(eventDoc({ status: 'otomatis', tanggalMulai: TS.fromMillis(Date.now() - 7200 * 1000), tanggalSelesai: TS.fromMillis(Date.now() - 3600 * 1000) }));
    await db.doc('pemilihan_events/e_ended/hasil/suara').set(hasilDoc());
  });
}

// Satu suara = batch atomik: event + hasil (+ hapus token untuk kiosk)
function voteBatch(db, eventId, v, slot, via, token, opts = {}) {
  const b = db.batch();
  const ev = db.doc(`pemilihan_events/${eventId}`);
  const hs = db.doc(`pemilihan_events/${eventId}/hasil/suara`);
  const lastVote = { uid: opts.lastVoteUid || v, via };
  if (token) lastVote.token = token;
  b.update(ev, {
    [`pemilihInfo.${v}.telahMemilih`]: true,
    [`pemilihInfo.${v}.via`]: via,
    lastVote,
    ...(opts.extraEvent || {}),
  });
  if (!opts.skipHasil) {
    b.update(hs, opts.hasilUpdate || {
      [`suara.${slot}`]: FV.increment(opts.inc || 1),
      total: FV.increment(1),
      voteTimestamps: FV.arrayUnion(new Date().toISOString() + Math.random()),
    });
  }
  if (token && !opts.keepToken) b.delete(db.doc(`kiosk_tokens/${token}`));
  return b;
}

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });

  // ---------------- ONLINE VOTING ----------------
  await seed();
  await check('pemilih DPT mencoblos online -> BERHASIL', () => assertSucceeds(voteBatch(authed('u1'), 'e1', 'u1', 'k1', 'online').commit()));
  await check('  ...suara tercatat di hasil (k1=1,total=1)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const s = (await ctx.firestore().doc('pemilihan_events/e1/hasil/suara').get()).data();
      if (s.suara.k1 !== 1 || s.total !== 1) throw new Error('hasil salah ' + JSON.stringify(s));
    });
  });
  await check('pemilih yang sama mencoblos LAGI -> DITOLAK (vote ganda)', () => assertFails(voteBatch(authed('u1'), 'e1', 'u1', 'k2', 'online').commit()));
  await check('pemilih kedua boleh mencoblos abstain', () => assertSucceeds(voteBatch(authed('u2'), 'e1', 'u2', 'abstain', 'online').commit()));

  await seed();
  await check('bukan DPT (u3) mencoblos -> DITOLAK', () => assertFails(voteBatch(authed('u3'), 'e1', 'u3', 'k1', 'online').commit()));
  await check('u1 mencoblos atas nama u2 -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e1', 'u2', 'k1', 'online').commit()));
  await check('suara +2 pada satu slot -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e1', 'u1', 'k1', 'online', null, { inc: 2 }).commit()));
  await check('slot tak aktif (k5) -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e1', 'u1', 'k5', 'online').commit()));
  await check('event update TANPA hasil -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e1', 'u1', 'k1', 'online', null, { skipHasil: true }).commit()));
  await check('hasil +1 TANPA event update (stuffing) -> DITOLAK', () => assertFails(
    authed('u1').doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k1': FV.increment(1), total: FV.increment(1), voteTimestamps: FV.arrayUnion('x') })));
  await check('hasil: kurangi slot lain sambil tambah (sum tetap +1) -> DITOLAK', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k2': 5, total: 5 }); });
    const dbx = authed('u1');
    const b = dbx.batch();
    b.update(dbx.doc('pemilihan_events/e1'), { 'pemilihInfo.u1.telahMemilih': true, 'pemilihInfo.u1.via': 'online', lastVote: { uid: 'u1', via: 'online' } });
    b.update(dbx.doc('pemilihan_events/e1/hasil/suara'), { 'suara.k1': 1, 'suara.k2': 4, total: 6, voteTimestamps: FV.arrayUnion('y') });
    await assertFails(b.commit());
  });
  await check('field tambahan di event (ubah namaEvent) -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e1', 'u1', 'k1', 'online', null, { extraEvent: { namaEvent: 'diubah' } }).commit()));
  await check('pemilih menulis suara via kandidat[] lama -> DITOLAK', () => assertFails(authed('u1').doc('pemilihan_events/e1').update({ kandidat: [{ id: 1, nama: 'X', suara: 999 }] })));
  await check('event sudah selesai -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e_closed', 'u1', 'k1', 'online').commit()));
  await check('event belum dimulai -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e_future', 'u1', 'k1', 'online').commit()));
  await check('event legacy (bukan v2) -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e_legacy', 'u1', 'k1', 'online').commit()));
  await check('mode offline (TPS) menolak jalur online -> DITOLAK', () => assertFails(voteBatch(authed('u1'), 'e_off', 'u1', 'k1', 'online').commit()));
  await check('akun anonim (uid asing) mencoblos -> DITOLAK', () => assertFails(voteBatch(anon('anonX'), 'e1', 'anonX', 'k1', 'online').commit()));
  await check('akun anonim yang uid-nya kebetulan di DPT -> DITOLAK (provider anonim)', () => assertFails(voteBatch(anon('u1'), 'e1', 'u1', 'k1', 'online').commit()));
  await check('tanpa login mencoblos -> DITOLAK', () => assertFails(voteBatch(testEnv.unauthenticatedContext().firestore(), 'e1', 'u1', 'k1', 'online').commit()));

  // status dipaksa 'berlangsung' (override panitia) -> bilik terbuka walau di luar jadwal
  await seed();
  await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e_future').update({ status: 'berlangsung' }); });
  await check('status dipaksa "berlangsung" -> BERHASIL (cermin logika klien)', () => assertSucceeds(voteBatch(authed('u1'), 'e_future', 'u1', 'k1', 'online').commit()));

  // ---------------- KIOSK ----------------
  await seed();
  const mkToken = async (code, voterUid, over = {}) => testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`kiosk_tokens/${code}`).set({ token: code, eventId: 'e_off', voterUid, expiredAtTs: future(), expiredAt: new Date(Date.now() + 3e5).toISOString(), ...over });
  });
  await mkToken('111111', 'u1');
  await check('petugas bilik + token valid + token dihapus -> BERHASIL', () => assertSucceeds(voteBatch(authed('bilik1', {}), 'e_off', 'u1', 'k2', 'kiosk', '111111').commit()));
  await mkToken('222222', 'u2');
  await check('petugas bilik TANPA menghapus token -> DITOLAK', () => assertFails(voteBatch(authed('bilik1'), 'e_off', 'u2', 'k1', 'kiosk', '222222', { keepToken: true }).commit()));
  await check('token milik u2 dipakai untuk u1 (sudah vote) -> DITOLAK', () => assertFails(voteBatch(authed('bilik1'), 'e_off', 'u1', 'k1', 'kiosk', '222222').commit()));
  await mkToken('333333', 'u2', { expiredAtTs: TS.fromMillis(Date.now() - 1000) });
  await check('token kedaluwarsa -> DITOLAK', () => assertFails(voteBatch(authed('bilik1'), 'e_off', 'u2', 'k1', 'kiosk', '333333').commit()));
  await mkToken('444444', 'u2');
  await check('petugas REGISTRASI mencoba mencoblos -> DITOLAK', () => assertFails(voteBatch(authed('reg1'), 'e_off', 'u2', 'k1', 'kiosk', '444444').commit()));
  await check('petugas bilik event LAIN -> DITOLAK', () => assertFails(voteBatch(authed('bilikOther'), 'e_off', 'u2', 'k1', 'kiosk', '444444').commit()));
  await check('pemilih biasa memakai jalur kiosk -> DITOLAK', () => assertFails(voteBatch(authed('u2'), 'e_off', 'u2', 'k1', 'kiosk', '444444').commit()));
  await check('petugas bilik langsung ubah event (bukan suara) -> DITOLAK', () => assertFails(authed('bilik1').doc('pemilihan_events/e_off').update({ namaEvent: 'x' })));
  await check('petugas bilik menulis hasil langsung -> DITOLAK', () => assertFails(authed('bilik1').doc('pemilihan_events/e_off/hasil/suara').update({ 'suara.k1': FV.increment(1), total: FV.increment(1), voteTimestamps: FV.arrayUnion('z') })));

  // ---------------- TOKEN ----------------
  await seed();
  const tokenData = (over = {}) => ({ token: '555555', eventId: 'e_off', voterUid: 'u1', voterName: 'A', voterProdi: 'X', booth: 1, createdAt: FV.serverTimestamp(), expiredAt: 'iso', expiredAtTs: TS.fromMillis(Date.now() + 5 * 60 * 1000), createdBy: 'reg1', ...over });
  await check('petugas registrasi membuat token -> BERHASIL', () => assertSucceeds(authed('reg1').doc('kiosk_tokens/555555').set(tokenData())));
  await check('petugas registrasi menimpa token yg ada -> DITOLAK', () => assertFails(authed('reg1').doc('kiosk_tokens/555555').set(tokenData({ voterUid: 'u2' }))));
  await check('petugas bilik membuat token -> DITOLAK', () => assertFails(authed('bilik1').doc('kiosk_tokens/666666').set(tokenData({ token: '666666' }))));
  await check('token untuk non-DPT -> DITOLAK', () => assertFails(authed('reg1').doc('kiosk_tokens/777777').set(tokenData({ token: '777777', voterUid: 'u3' }))));
  await check('token umur > 10 menit -> DITOLAK', () => assertFails(authed('reg1').doc('kiosk_tokens/888888').set(tokenData({ token: '888888', expiredAtTs: TS.fromMillis(Date.now() + 3600 * 1000) }))));
  await check('petugas bilik membaca token (get) -> BERHASIL', () => assertSucceeds(authed('bilik1').doc('kiosk_tokens/555555').get()));
  await check('petugas bilik membaca token yg tak ada -> BERSIH (bukan error izin)', () => assertSucceeds(authed('bilik1').doc('kiosk_tokens/000000').get()));
  await check('pemilih biasa membaca token -> DITOLAK', () => assertFails(authed('u1').doc('kiosk_tokens/555555').get()));
  await check('registrasi list token event sendiri -> BERHASIL', () => assertSucceeds(authed('reg1').collection('kiosk_tokens').where('eventId', '==', 'e_off').get()));

  // ---------------- PANITIA ----------------
  await seed();
  await check('panitia ubah event sebelum mulai (pemilihInfo bebas) -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('pemilihan_events/e_future').update({ 'pemilihInfo.u1.telahMemilih': false, namaEvent: 'ok' })));
  await check('panitia ubah event BERJALAN: ubah nama -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('pemilihan_events/e1').update({ namaEvent: 'Baru', pengumuman: { teks: 'hi' } })));
  await check('panitia event berjalan: tambah pemilih baru -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('pemilihan_events/e1').update({ pemilihUids: ['u1', 'u2', 'u3'], 'pemilihInfo.u3': { telahMemilih: false } })));
  await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e1').update({ 'pemilihInfo.u2.telahMemilih': true }); });
  await check('panitia event berjalan: reset status memilih -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e1').update({ 'pemilihInfo.u2.telahMemilih': false })));
  await check('panitia event berjalan: hapus pemilihInfo -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e1').update({ 'pemilihInfo.u2': FV.delete() })));
  await check('panitia event berjalan: tulis lastVote -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e1').update({ lastVote: { uid: 'u1', via: 'online' } })));
  await check('panitia event berjalan: ganti votingModel -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e1').update({ votingModel: 'v1' })));
  await check('panitia ubah hasil event berjalan (forge) -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k1': 500, total: 500 })));
  await check('panitia reset hasil SEBELUM mulai -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('pemilihan_events/e_future/hasil/suara').set(hasilDoc())));
  await check('panitia set hasil non-nol sebelum mulai -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e_future/hasil/suara').set({ suara: { ...ZERO, k1: 9 }, total: 9, voteTimestamps: [] })));
  await check('panitia event LAIN ubah event -> DITOLAK', () => assertFails(authed('panitia2').doc('pemilihan_events/e1').update({ namaEvent: 'hack' })));
  await check('panitia ubah event yang sudah selesai -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/e_closed').update({ namaEvent: 'hack' })));
  await check('Master ubah hasil (koreksi darurat) -> BERHASIL', () => assertSucceeds(authed('master').doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k1': 3, total: 3 })));
  await check('mahasiswa biasa ubah event -> DITOLAK', () => assertFails(authed('u3').doc('pemilihan_events/e1').update({ namaEvent: 'hack' })));
  await check('mahasiswa buat hasil di event -> DITOLAK', () => assertFails(authed('u3').doc('pemilihan_events/e_legacy/hasil/suara').set(hasilDoc())));

  // ---------------- BACA ----------------
  await seed();
  await check('pemilih login membaca event -> BERHASIL', () => assertSucceeds(authed('u1').doc('pemilihan_events/e1').get()));
  await check('akun ANONIM membaca event (DPT) -> DITOLAK', () => assertFails(anon('anon1').doc('pemilihan_events/e1').get()));
  await check('tanpa login membaca event -> DITOLAK', () => assertFails(testEnv.unauthenticatedContext().firestore().doc('pemilihan_events/e1').get()));
  await check('pemilih membaca hasil sebelum dipublikasikan -> DITOLAK', () => assertFails(authed('u1').doc('pemilihan_events/e1/hasil/suara').get()));
  await check('panitia event membaca hasil -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('pemilihan_events/e1/hasil/suara').get()));
  await check('panitia event lain membaca hasil -> DITOLAK', () => assertFails(authed('panitia2').doc('pemilihan_events/e1/hasil/suara').get()));
  await check('admin organisasi (pratinjau) membaca hasil saat bilik buka -> DITOLAK (audit 1 Nov: hasil real-time hanya Master/panitia event)', () => assertFails(authed('adminX').doc('pemilihan_events/e1/hasil/suara').get()));
  await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e_closed').update({ publishResults: true }); });
  await check('pemilih membaca hasil SETELAH dipublikasikan dan bilik tutup -> BERHASIL', () => assertSucceeds(authed('u1').doc('pemilihan_events/e_closed/hasil/suara').get()));

  // ---------------- AKUN PETUGAS (users) ----------------
  await seed();
  const petugasDoc = (over = {}) => ({ role: 'petugas', petugasRole: 'bilik', eventId: 'e_off', username: 'tps1-ab12', nama: 'TPS1', createdBy: 'panitia1', createdAt: FV.serverTimestamp(), ...over });
  await check('panitia event membuat dokumen petugas -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('users/newPet').set(petugasDoc())));
  await check('panitia event LAIN membuat petugas utk event ini -> DITOLAK', () => assertFails(authed('panitia2').doc('users/newPet2').set(petugasDoc({ createdBy: 'panitia2' }))));
  await check('mahasiswa membuat petugas utk dirinya sendiri -> DITOLAK', () => assertFails(authed('u3').doc('users/u3').set({ role: 'petugas', petugasRole: 'bilik', eventId: 'e_off', createdBy: 'u3' })));
  await check('mahasiswa membuat petugas utk orang lain -> DITOLAK', () => assertFails(authed('u3').doc('users/zzz').set(petugasDoc({ createdBy: 'u3' }))));
  await check('panitia menambah field liar (role_global master) -> DITOLAK', () => assertFails(authed('panitia1').doc('users/evil').set(petugasDoc({ role_global: 'master' }))));
  await check('panitia membuat petugas dengan createdBy palsu -> DITOLAK', () => assertFails(authed('panitia1').doc('users/evil2').set(petugasDoc({ createdBy: 'master' }))));
  await check('self-register tetap jalan (mahasiswa)', () => assertSucceeds(authed('newUser').doc('users/newUser').set({ role_global: 'mahasiswa', email: 'a@b.c' })));
  await check('self-register dengan role petugas -> DITOLAK', () => assertFails(authed('newUser2').doc('users/newUser2').set({ role_global: 'mahasiswa', role: 'petugas', eventId: 'e_off' })));
  await check('panitia mencabut petugas event sendiri -> BERHASIL', () => assertSucceeds(authed('panitia1').doc('users/bilik1').delete()));
  await check('panitia mencabut petugas event lain -> DITOLAK', () => assertFails(authed('panitia1').doc('users/bilikOther').delete()));
  await check('panitia menghapus user biasa -> DITOLAK', () => assertFails(authed('panitia1').doc('users/u1').delete()));

  // ---------------- MASTER ----------------
  await seed();
  await check('Master membuat event + hasil -> BERHASIL', async () => {
    const db = authed('master');
    const b = db.batch();
    b.set(db.doc('pemilihan_events/baru'), eventDoc());
    b.set(db.doc('pemilihan_events/baru/hasil/suara'), hasilDoc());
    await assertSucceeds(b.commit());
  });
  await check('panitia membuat event -> DITOLAK', () => assertFails(authed('panitia1').doc('pemilihan_events/baru2').set(eventDoc())));

  // ---------------- ESKALASI PERAN, KUNCI PANITIA, HASIL (audit keamanan 1 Nov 2026) ----------------
  // Sebelum perbaikan, skenario "DITOLAK" di bagian ini LOLOS (itulah bukti lubangnya). Skenario "BERHASIL" memastikan alur sah tetap jalan.
  const fresh = async () => { await seed(); };
  const A = () => authed('adminLegacy');
  const AX = () => authed('adminX');
  const P = () => authed('panitia1');
  const on = (fn) => async () => { await fresh(); return fn(); };

  // K1: admin/panitia menulis kolom istimewa pada akun orang lain
  await check('K1 admin menulis role:"master" ke akun lain -> DITOLAK', on(() => assertFails(A().doc('users/u3').update({ role: 'master' }))));
  await check('K1 admin menulis panitiaVotingEventIds ke akun lain -> DITOLAK', on(() => assertFails(A().doc('users/u3').update({ role_global: 'panitia', panitiaVotingEventIds: ['e1'] }))));
  await check('K1 admin menjadikan akun lain petugas bilik (role/eventId/petugasRole) -> DITOLAK', on(() => assertFails(A().doc('users/u3').update({ role: 'petugas', eventId: 'e_off', petugasRole: 'bilik' }))));
  await check('K1 panitia menulis role:"master" ke akun lain -> DITOLAK', on(() => assertFails(P().doc('users/u3').update({ role: 'master' }))));
  await check('K1 panitia menaikkan akun lain jadi panitia (role_global) -> DITOLAK', on(() => assertFails(P().doc('users/u3').update({ role_global: 'panitia', panitiaVotingEventIds: ['e1'] }))));
  await check('K1 panitia menyetujui mahasiswa (isVerifiedStudent) -> DITOLAK', on(() => assertFails(P().doc('users/u3').update({ isVerifiedStudent: true }))));
  await check('K1 rantai: akun yang dinaikkan lewat kolom role tidak bisa menulis hasil -> DITOLAK', on(async () => {
    await A().doc('users/u3').update({ role: 'master' }).catch(() => {});
    await assertFails(authed('u3').doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k1': 999, total: 999 }));
  }));
  await check('K1 sah: admin menyetujui mahasiswa (isVerifiedStudent:true) -> BERHASIL', on(() => assertSucceeds(A().doc('users/u3').update({ isVerifiedStudent: true }))));
  await check('K1 sah: admin memberi jabatan (role_global admin + assignments + assignedEntityIds) -> BERHASIL', on(() => assertSucceeds(A().doc('users/u3').update({ role_global: 'admin', isVerifiedStudent: true, assignments: [{ entity_id: 'bem_pusat', position: 'Anggota' }], assignedEntityIds: ['bem_pusat'] }))));
  await check('K1 sah: admin menyunting profil (nama/NIM/prodi) -> BERHASIL', on(() => assertSucceeds(A().doc('users/u3').update({ namaTampilan: 'Baru', nim: '99', prodi: 'Teknokimia Nuklir' }))));
  await check('K1 sah: panitia menulis kolom kelompok pada peserta poster -> BERHASIL', on(() => assertSucceeds(P().doc('users/u3').update({ kelompok: 'A' }))));
  await check('K1 sah: Master menulis panitiaVotingEventIds (delegasi KPU) -> BERHASIL', on(() => assertSucceeds(authed('master').doc('users/u3').update({ role_global: 'panitia', panitiaVotingEventIds: ['e1'] }))));

  // K2: panitia membatalkan kunci "setelah mulai"
  const suaraMasuk = () => testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e1').update({ lastVote: { uid: 'u1', via: 'online' }, 'pemilihInfo.u1.telahMemilih': true, 'pemilihInfo.u1.via': 'online' }); });
  await check('K2 sah: sebelum ada suara, KPU menyiapkan kandidat dan mode TPS walau jadwal sudah lewat -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e1').update({ kandidat: [{ id: 1, nama: 'X2', slot: 'k1' }, { id: 2, nama: 'Y', slot: 'k2' }], isOfflineMode: true, slotAktif: ['k1', 'k2', 'k3'] }))));
  await check('K2 panitia memundurkan tanggalMulai event berjalan -> DITOLAK', on(() => assertFails(P().doc('pemilihan_events/e1').update({ tanggalMulai: future(), status: 'otomatis' }))));
  await check('K2 panitia membuka ulang bilik sesudah jendela tutup (status berlangsung) -> DITOLAK', on(() => assertFails(P().doc('pemilihan_events/e_ended').update({ status: 'berlangsung' }))));
  await check('K2 panitia memperpanjang tanggalSelesai sesudah mulai -> DITOLAK', on(() => assertFails(P().doc('pemilihan_events/e_ended').update({ tanggalSelesai: future() }))));
  await check('K2 panitia menukar slot kandidat sesudah mulai -> DITOLAK', async () => { await fresh(); await suaraMasuk(); await assertFails(P().doc('pemilihan_events/e1').update({ kandidat: [{ id: 1, nama: 'X', slot: 'k2' }, { id: 2, nama: 'Y', slot: 'k1' }] })); });
  await check('K2 panitia menambah slotAktif sesudah mulai -> DITOLAK', async () => { await fresh(); await suaraMasuk(); await assertFails(P().doc('pemilihan_events/e1').update({ slotAktif: ['k1', 'k2', 'k5'] })); });
  await check('K2 panitia mencabut pemilih dari pemilihUids sesudah mulai -> DITOLAK', on(() => assertFails(P().doc('pemilihan_events/e1').update({ pemilihUids: FV.arrayRemove('u2') }))));
  await check('K2 panitia mengganti isOfflineMode sesudah mulai -> DITOLAK', async () => { await fresh(); await suaraMasuk(); await assertFails(P().doc('pemilihan_events/e1').update({ isOfflineMode: true })); });
  await check('K2 sah: KPU menyalakan Keterbukaan Publik (publishResults) saat bilik buka -> BERHASIL, tetapi pemilih belum bisa membaca hasil', on(async () => {
    await assertSucceeds(P().doc('pemilihan_events/e1').update({ publishResults: true }));
    await assertFails(authed('u1').doc('pemilihan_events/e1/hasil/suara').get());
  }));
  await check('K2 rantai: panitia memundurkan jadwal lalu menolkan hasil -> DITOLAK', on(async () => {
    await P().doc('pemilihan_events/e1').update({ tanggalMulai: future(), status: 'otomatis' }).catch(() => {});
    await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e1/hasil/suara').update({ 'suara.k1': 5, total: 5 }); });
    await assertFails(P().doc('pemilihan_events/e1/hasil/suara').set(hasilDoc()));
  }));
  await check('K2 sah: panitia "Paksa Tutup" (status selesai) -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e1').update({ status: 'selesai' }))));
  await check('K2 sah: panitia mempersingkat jadwal (tanggalSelesai lebih awal) -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e1').update({ tanggalSelesai: TS.fromMillis(Date.now() + 600 * 1000) }))));
  await check('K2 sah: panitia menerbitkan hasil SESUDAH jendela tutup -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e_ended').update({ publishResults: true }))));
  await check('K2 sah: panitia menambah petugas dan pengumuman sesudah mulai -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e1').update({ petugas: FV.arrayUnion({ username: 'tps9', nama: 'TPS9' }), pengumuman: { teks: 'Bilik dibuka' } }))));
  await check('K2 sah: panitia menambah pemilih ke DPT sesudah mulai (pemilih + pemilihUids) -> BERHASIL', on(() => assertSucceeds(P().doc('pemilihan_events/e1').update({ pemilih: FV.arrayUnion({ uid: 'u3', nama: 'C' }), pemilihUids: FV.arrayUnion('u3'), 'pemilihInfo.u3': { telahMemilih: false } }))));

  // Anggota KPU tetap warga biasa: bila namanya di DPT, ia boleh mencoblos sebagai pemilih (jalur isValidVote tidak melihat peran)
  const kpuMasukDpt = async () => testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc('pemilihan_events/e1').update({ pemilihUids: FV.arrayUnion('panitia1'), 'pemilihInfo.panitia1': { telahMemilih: false } });
  });
  await check('KPU yang namanya di DPT mencoblos online sebagai pemilih -> BERHASIL', on(async () => {
    await kpuMasukDpt();
    await assertSucceeds(voteBatch(authed('panitia1'), 'e1', 'panitia1', 'k1', 'online').commit());
  }));
  await check('KPU di DPT mencoblos DUA kali -> kedua DITOLAK', on(async () => {
    await kpuMasukDpt();
    await assertSucceeds(voteBatch(authed('panitia1'), 'e1', 'panitia1', 'k1', 'online').commit());
    await assertFails(voteBatch(authed('panitia1'), 'e1', 'panitia1', 'k2', 'online').commit());
  }));
  await check('KPU yang TIDAK di DPT mencoblos -> DITOLAK (sama seperti pemilih lain)', on(() => assertFails(voteBatch(authed('panitia1'), 'e1', 'panitia1', 'k1', 'online').commit())));

  // T1: beberapa tulis ke hasil/suara dalam satu batch (suara ganda)
  await check('T1 batch dua tulis ke hasil/suara: k1 +1 dan k2 +1 dengan total absolut -> DITOLAK', on(async () => {
    const db = authed('u1');
    const b = db.batch();
    b.update(db.doc('pemilihan_events/e1'), { 'pemilihInfo.u1.telahMemilih': true, 'pemilihInfo.u1.via': 'online', lastVote: { uid: 'u1', via: 'online' } });
    b.update(db.doc('pemilihan_events/e1/hasil/suara'), { 'suara.k1': FV.increment(1), total: 1, voteTimestamps: FV.arrayUnion('a') });
    b.update(db.doc('pemilihan_events/e1/hasil/suara'), { 'suara.k2': FV.increment(1), total: 1, voteTimestamps: FV.arrayUnion('b') });
    await assertFails(b.commit());
  }));
  await check('T1 hasil akhir satu suara sah tetap -> BERHASIL (kontrol positif)', on(() => assertSucceeds(voteBatch(authed('u2'), 'e1', 'u2', 'k2', 'online').commit())));

  // T2: pembaca hasil dipersempit; hasil baru terbaca pemilih SESUDAH bilik tutup dan diterbitkan
  await check('T2 admin organisasi (bukan Master/panitia event) membaca hasil saat bilik buka -> DITOLAK', on(() => assertFails(AX().doc('pemilihan_events/e1/hasil/suara').get())));
  await check('T2 Master membaca hasil -> BERHASIL', on(() => assertSucceeds(authed('master').doc('pemilihan_events/e1/hasil/suara').get())));
  await check('T2 hasil terbit saat bilik MASIH buka -> pemilih tetap DITOLAK', on(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e1').update({ publishResults: true }); });
    await assertFails(authed('u1').doc('pemilihan_events/e1/hasil/suara').get());
  }));
  await check('T2 hasil terbit SESUDAH bilik tutup -> pemilih BERHASIL', on(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => { await ctx.firestore().doc('pemilihan_events/e_ended').update({ publishResults: true }); });
    await assertSucceeds(authed('u1').doc('pemilihan_events/e_ended/hasil/suara').get());
  }));

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
