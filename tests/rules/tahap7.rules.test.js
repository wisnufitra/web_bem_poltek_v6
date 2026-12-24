// Tahap 7: admin organisasi mengelola PROFIL organisasinya sendiri (koleksi `organisasi/{orgId}`).
// Daftar kolom yang boleh diubah harus sama dengan ORG_PROFILE_FIELDS (src/utils/orgProfile.ts); uji pertama memeriksa kesamaannya.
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
const upd = (uid, id, data) => authed(uid).doc(`organisasi/${id}`).update(data);

// Salinan ORG_PROFILE_FIELDS dan ORG_LIMITS dibaca langsung dari sumber TypeScript supaya tidak menyimpang dari aturan.
function bacaKontrak() {
  const src = fs.readFileSync(path.resolve(__dirname, '../../src/utils/orgProfile.ts'), 'utf8');
  const fields = [...src.match(/ORG_PROFILE_FIELDS = \[([\s\S]*?)\] as const/)[1].matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
  const lim = {};
  [...src.match(/ORG_LIMITS = \{([\s\S]*?)\} as const/)[1].matchAll(/([A-Za-z]+): (\d+)/g)].forEach((m) => { lim[m[1]] = Number(m[2]); });
  return { fields, lim };
}
const { fields: FIELDS, lim: LIM } = bacaKontrak();

const profilPenuh = () => ({
  deskripsi: 'Himpunan elektronika instrumentasi', logo: 'https://drive.google.com/thumbnail?id=abc&sz=w1920', kontak: 'sekre@x.ac.id',
  sosmed: 'https://instagram.com/hima', galeriFoto: ['https://a.test/1.jpg', 'https://a.test/2.jpg'],
  tagline: 'Berkarya bersama', tentang: 'Tentang kami '.repeat(10), visi: 'Visi organisasi', misi: ['Misi satu', 'Misi dua'],
  banner: 'https://a.test/banner.jpg', tahunBerdiri: 2015, pembinaNama: 'Dr. Pembina', email: 'hima@x.ac.id', whatsapp: '+628123456789',
  alamat: 'Gedung Kemahasiswaan', jadwalKegiatan: 'Setiap Jumat 16.00',
  sosial: { instagram: 'hima', youtube: '@hima' },
  programUnggulan: [{ judul: 'Pelatihan', deskripsi: 'Pelatihan rutin' }],
  prestasi: [{ judul: 'Juara 1', tahun: 2024, tingkat: 'Nasional', deskripsi: 'Lomba' }],
  rekrutmen: { buka: true, judul: 'Open recruitment', deskripsi: 'Daftar sekarang', tautan: 'https://forms.test/x', batas: '2026-12-31' },
  tags: ['elektronika', 'riset'],
  profilDiperbaruiPada: '2026-11-04T01:00:00.000Z', profilDiperbaruiOleh: 'Admin Hima',
});

async function main() {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-bem7',
    firestore: { rules: fs.readFileSync(RULES, 'utf8'), host: '127.0.0.1', port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]) },
  });
  await testEnv.clearFirestore();
  const lama = (nama, kategori, extra = {}) => ({ nama, kategori, deskripsi: '', logo: '', adminUID: '', kontak: '', sosmed: '', galeriFoto: [], ...extra });
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc('users/master').set({ role_global: 'master', namaTampilan: 'Master', nim: '0', email: 'm@x' });
    await db.doc('users/adminHima').set({ role_global: 'admin', namaTampilan: 'Admin Hima', email: 'h@x', assignments: [{ entity_id: 'hima_elins', role: 'ketua' }], assignedEntityIds: ['hima_elins'] });
    await db.doc('users/adminDua').set({ role_global: 'admin', namaTampilan: 'Admin Dua', email: 'd@x', assignments: [{ entity_id: 'hima_elins', role: 'ketua' }, { entity_id: 'ukm_seni', role: 'anggota' }], assignedEntityIds: ['hima_elins', 'ukm_seni'] });
    await db.doc('users/adminUkm').set({ role_global: 'admin', namaTampilan: 'Admin UKM', email: 'u@x', assignments: [{ entity_id: 'ukm_seni', role: 'ketua' }], assignedEntityIds: ['ukm_seni'] });
    await db.doc('users/adminAcak').set({ role_global: 'admin', namaTampilan: 'Admin Acak', email: 'a@x', assignments: [], assignedEntityIds: [] });
    await db.doc('users/adminTanpaIds').set({ role_global: 'admin', namaTampilan: 'Admin Tanpa Ids', email: 'ti@x', assignments: [{ entity_id: 'hima_elins', role: 'ketua' }] });
    await db.doc('users/panitia').set({ role_global: 'panitia', namaTampilan: 'Panitia', email: 'p@x', assignedEntityIds: ['hima_elins'] });
    await db.doc('users/mhs').set({ role_global: 'mahasiswa', namaTampilan: 'Mhs', email: 'mh@x', isVerifiedStudent: true, assignedEntityIds: ['hima_elins'] });
    await db.doc('users/petugas').set({ role: 'petugas', petugasRole: 'bilik', eventId: 'e1', username: 'p1', nama: 'Petugas' });
    await db.doc('organisasi/hima_elins').set(lama('HIMA Elins', 'HIMA'));
    await db.doc('organisasi/ukm_seni').set(lama('UKM Seni', 'UKM'));
    await db.doc('organisasi/acak123').set(lama('Organisasi Acak', 'UKM', { adminUID: 'adminAcak' }));
    await db.doc('organisasi/tanpa_uid').set({ nama: 'Tanpa adminUID', kategori: 'UKM' });
    await db.doc('organisasi/deskripsi_panjang').set(lama('Deskripsi Panjang', 'UKM', { adminUID: 'adminAcak', deskripsi: 'x'.repeat(900) }));
  });

  // ---- kesamaan dengan kontrak TypeScript ----
  await check('kontrak: ORG_PROFILE_FIELDS terbaca (23 kolom) dan batas ORG_LIMITS terbaca', async () => {
    if (FIELDS.length !== 23) throw new Error('jumlah kolom: ' + FIELDS.length);
    if (LIM.tentang !== 3000 || LIM.galeri !== 24 || LIM.prestasi !== 20 || LIM.programUnggulan !== 8) throw new Error('batas tak terbaca: ' + JSON.stringify(LIM));
  });
  await check('kontrak: SETIAP kolom ORG_PROFILE_FIELDS tercantum di firestore.rules', async () => {
    const rules = fs.readFileSync(RULES, 'utf8');
    const blok = rules.slice(rules.indexOf('function orgProfileChangeOk()'));
    const hilang = FIELDS.filter((f) => !blok.slice(0, blok.indexOf("&& (!('deskripsi' in ch)")).includes(`'${f}'`));
    if (hilang.length) throw new Error('tidak ada di aturan: ' + hilang.join(', '));
  });
  await check('kontrak: batas ORG_LIMITS yang dipakai aturan sama dengan TypeScript', async () => {
    const rules = fs.readFileSync(RULES, 'utf8').replace(/\r/g, '');
    const blok = rules.slice(rules.indexOf('function isOrgProfileEditor'), rules.indexOf('match /kabinet'));
    const rx = (k, n) => `d.${k}.matches('(?s).{0,${n}}')`;
    const harus = [
      [rx('deskripsi', LIM.deskripsi)], [rx('kontak', LIM.kontak)], [rx('tagline', LIM.tagline)], [`d.tentang.size() <= ${LIM.tentang}`],
      [rx('visi', LIM.visi)], [rx('pembinaNama', LIM.pembinaNama)], [rx('email', LIM.email)], [rx('whatsapp', LIM.whatsapp)],
      [rx('alamat', LIM.alamat)], [rx('jadwalKegiatan', LIM.jadwalKegiatan)],
      [`d.logo.matches('(?is)(|https://.{0,${LIM.logo - 8}}|http://.{0,${LIM.logo - 7}})')`], [`d.banner.matches('(?is)(|https://.{0,${LIM.banner - 8}}|http://.{0,${LIM.banner - 7}})')`],
      [`d.sosmed.matches('(?is)(|https://.{0,${LIM.sosialItem - 8}}|http://.{0,${LIM.sosialItem - 7}})')`],
      [`'(?is)https://.{0,${LIM.banner - 8}}|http://.{0,${LIM.banner - 7}}'`],
      [`function misiOk(l) {\n        let n = l.size();\n        return l is list && n <= ${LIM.misi}`], [`function tagsOk(l) {\n        let n = l.size();\n        return l is list && n <= ${LIM.tags}`],
      [`function galeriOk(l, GU) {\n        let n = l.size();\n        return l is list && n <= ${LIM.galeri}`], [`function programOk(l) {\n        let n = l.size();\n        return l is list && n <= ${LIM.programUnggulan}`],
      [`function prestasiOk(l) {\n        let n = l.size();\n        return l is list && n <= ${LIM.prestasi}`],
      [`(n < ${LIM.misi} || l[${LIM.misi - 1}].matches('(?s).{0,${LIM.misiItem}}'))`], [`(n < ${LIM.tags} || l[${LIM.tags - 1}].matches('(?s).{0,${LIM.tagItem}}'))`],
      [`(n <= ${LIM.galeri - 1} || l[${LIM.galeri - 1}].matches(GU)`], [`(n <= ${LIM.programUnggulan - 1} || pOk(l[${LIM.programUnggulan - 1}])`], [`(n <= ${LIM.prestasi - 1} || rOk(l[${LIM.prestasi - 1}])`],
      [`e.judul.matches('(?s).{0,${LIM.programJudul}}') && e.deskripsi.matches('(?s).{0,${LIM.programDeskripsi}}')`],
      [`e.judul.matches('(?s).{0,${LIM.prestasiJudul}}') && e.deskripsi.matches('(?s).{0,${LIM.prestasiDeskripsi}}')`],
      [`mStr(r, 'judul', ${LIM.rekrutmenJudul})`], [`mStr(r, 'deskripsi', ${LIM.rekrutmenDeskripsi})`], [`r.tautan.matches('(?is)(|https://.{0,${LIM.rekrutmenTautan - 8}}|http://.{0,${LIM.rekrutmenTautan - 7}})')`],
      [`mStr(s, 'instagram', ${LIM.sosialItem})`],
    ];
    const salah = harus.filter(([s]) => !blok.includes(s)).map(([s]) => s);
    if (salah.length) throw new Error('tidak cocok: ' + salah.join(' | '));
  });

  // ---- yang berhak ----
  await check('admin organisasi sendiri mengubah tagline -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { tagline: 'Halo' })));
  await check('admin organisasi sendiri menyimpan SELURUH kolom profil sekaligus -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', profilPenuh())));
  await check('admin organisasi sendiri menyimpan ulang profil yang sama (tanpa perubahan nilai) -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', profilPenuh())));
  await check('admin dengan dua organisasi: mengubah organisasi pertama -> BERHASIL', () => assertSucceeds(upd('adminDua', 'hima_elins', { tagline: 'dua-a' })));
  await check('admin dengan dua organisasi: mengubah organisasi kedua -> BERHASIL', () => assertSucceeds(upd('adminDua', 'ukm_seni', { tagline: 'dua-b' })));
  await check('admin yang adminUID dokumennya cocok boleh walau id acak dan assignedEntityIds kosong -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'acak123', { tagline: 'lewat adminUID', tags: ['a'] })));
  await check('master mengubah profil -> BERHASIL', () => assertSucceeds(upd('master', 'hima_elins', { tagline: 'dari master' })));
  await check('dokumen lama (tanpa kolom baru) bisa diperbarui bertahap kolom demi kolom -> BERHASIL', async () => {
    await assertSucceeds(upd('adminUkm', 'ukm_seni', { visi: 'Visi' }));
    await assertSucceeds(upd('adminUkm', 'ukm_seni', { rekrutmen: { buka: false, judul: '', deskripsi: '', tautan: '', batas: '' } }));
    await assertSucceeds(upd('adminUkm', 'ukm_seni', { tahunBerdiri: null, sosial: {} }));
  });
  await check('dokumen lama dengan deskripsi 900 huruf: mengubah KOLOM LAIN tidak terhalang -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'deskripsi_panjang', { tagline: 'ok' })));
  await check('dokumen lama dengan deskripsi 900 huruf: memperpendek ke 300 -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'deskripsi_panjang', { deskripsi: 'y'.repeat(300) })));

  // ---- yang tidak berhak ----
  await check('admin organisasi LAIN mengubah profil -> DITOLAK', () => assertFails(upd('adminUkm', 'hima_elins', { tagline: 'bajakan' })));
  await check('admin dua organisasi mengubah organisasi ketiga (tanpa jabatan di sana) -> DITOLAK', () => assertFails(upd('adminDua', 'acak123', { tagline: 'x' })));
  await check('admin organisasi mengubah dokumen berid acak milik admin lain (adminUID beda) -> DITOLAK', () => assertFails(upd('adminHima', 'acak123', { tagline: 'x' })));
  await check('admin tanpa field assignedEntityIds di dokumen penggunanya -> DITOLAK (tidak galat terbuka)', () => assertFails(upd('adminTanpaIds', 'hima_elins', { tagline: 'x' })));
  await check('dokumen organisasi TANPA adminUID: admin yang bukan pemegang jabatan -> DITOLAK', () => assertFails(upd('adminHima', 'tanpa_uid', { tagline: 'x' })));
  await check('dokumen organisasi TANPA adminUID: admin berjabatan di id yang sama tetap ditolak karena id berbeda -> DITOLAK', () => assertFails(upd('adminUkm', 'tanpa_uid', { tagline: 'x' })));
  await check('mahasiswa biasa (walau assignedEntityIds memuat organisasi) -> DITOLAK', () => assertFails(upd('mhs', 'hima_elins', { tagline: 'x' })));
  await check('panitia (walau assignedEntityIds memuat organisasi) -> DITOLAK', () => assertFails(upd('panitia', 'hima_elins', { tagline: 'x' })));
  await check('petugas TPS -> DITOLAK', () => assertFails(upd('petugas', 'hima_elins', { tagline: 'x' })));
  await check('akun tanpa dokumen users -> DITOLAK', () => assertFails(upd('hantu', 'hima_elins', { tagline: 'x' })));
  await check('anonim (tanpa login) -> DITOLAK', () => assertFails(pub().doc('organisasi/hima_elins').update({ tagline: 'x' })));
  await check('mahasiswa mencocokkan adminUID dokumen (uid sama, bukan admin) -> DITOLAK', async () => {
    await testEnv.withSecurityRulesDisabled((c) => c.firestore().doc('organisasi/milik_mhs').set(lama('Milik Mhs', 'UKM', { adminUID: 'mhs' })));
    await assertFails(upd('mhs', 'milik_mhs', { tagline: 'x' }));
  });

  // ---- kolom terlarang ----
  await check('admin organisasi mengubah nama -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { nama: 'Nama Baru' })));
  await check('admin organisasi mengubah kategori -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { kategori: 'BEM' })));
  await check('admin organisasi mengubah adminUID (mengambil alih) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { adminUID: 'adminHima' })));
  await check('admin organisasi menambah kolom di luar daftar -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { kolomBaru: 'x' })));
  await check('admin organisasi menyelipkan kolom terlarang bersama kolom sah -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tagline: 'ok', kategori: 'DPM' })));
  await check('admin organisasi menghapus kolom nama -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { nama: firebase.firestore.FieldValue.delete() })));
  await check('admin organisasi menghapus kolom profil (kolom hilang) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tagline: firebase.firestore.FieldValue.delete() })));
  await check('master mengubah nama, kategori, adminUID -> BERHASIL', () => assertSucceeds(upd('master', 'hima_elins', { nama: 'HIMA Elins B', kategori: 'HIMA', adminUID: 'adminHima' })));
  await check('master menambah kolom baru -> BERHASIL', () => assertSucceeds(upd('master', 'hima_elins', { kolomBebas: 1 })));

  // ---- create / delete ----
  await check('admin organisasi membuat dokumen organisasi baru -> DITOLAK', () => assertFails(authed('adminHima').doc('organisasi/baru1').set(lama('Baru', 'UKM', { adminUID: 'adminHima' }))));
  await check('admin organisasi membuat dokumen dengan id miliknya -> DITOLAK', () => assertFails(authed('adminHima').doc('organisasi/hima_elins_2').set(lama('Baru', 'HIMA'))));
  await check('admin organisasi menimpa dokumen lewat set (bukan update) -> DITOLAK (set pada dokumen ada = update, nama berubah)', () => assertFails(authed('adminHima').doc('organisasi/hima_elins').set({ nama: 'X', kategori: 'DPM' })));
  await check('admin organisasi menghapus organisasinya -> DITOLAK', () => assertFails(authed('adminHima').doc('organisasi/hima_elins').delete()));
  await check('anonim membuat dokumen organisasi -> DITOLAK', () => assertFails(pub().doc('organisasi/baru2').set(lama('X', 'UKM'))));
  await check('master membuat dokumen organisasi -> BERHASIL', () => assertSucceeds(authed('master').doc('organisasi/baru_master').set(lama('Baru Master', 'UKM'))));
  await check('master menghapus dokumen organisasi -> BERHASIL', () => assertSucceeds(authed('master').doc('organisasi/baru_master').delete()));

  // ---- baca publik ----
  await check('anonim membaca organisasi -> BERHASIL', () => assertSucceeds(pub().doc('organisasi/hima_elins').get()));
  await check('anonim melist organisasi -> BERHASIL', () => assertSucceeds(pub().collection('organisasi').get()));

  // ---- batas ukuran teks ----
  const ok = (k, n) => check(`batas: ${k} tepat ${n} karakter -> BERHASIL`, () => assertSucceeds(upd('adminHima', 'hima_elins', { [k]: 'a'.repeat(n) })));
  const bad = (k, n) => check(`batas: ${k} ${n + 1} karakter -> DITOLAK`, () => assertFails(upd('adminHima', 'hima_elins', { [k]: 'a'.repeat(n + 1) })));
  const teks = { deskripsi: LIM.deskripsi, tagline: LIM.tagline, tentang: LIM.tentang, visi: LIM.visi, pembinaNama: LIM.pembinaNama, email: LIM.email, whatsapp: LIM.whatsapp, alamat: LIM.alamat, jadwalKegiatan: LIM.jadwalKegiatan, kontak: LIM.kontak, profilDiperbaruiPada: 40, profilDiperbaruiOleh: 120 };
  for (const [k, n] of Object.entries(teks)) { await ok(k, n); await bad(k, n); }
  await check('batas: logo 500 karakter (http) -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { logo: 'https://' + 'a'.repeat(LIM.logo - 8) })));
  await check('batas: logo 501 karakter -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { logo: 'https://' + 'a'.repeat(LIM.logo - 7) })));
  await check('batas: banner 501 karakter -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { banner: 'https://' + 'a'.repeat(LIM.banner - 7) })));
  await check('batas: sosmed 201 karakter -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosmed: 'https://' + 'a'.repeat(LIM.sosialItem - 7) })));
  await check('tipe: tagline bukan string -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tagline: 123 })));
  await check('tipe: tagline null -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tagline: null })));
  await check('tipe: email berupa daftar -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { email: ['a@b.c'] })));

  // ---- URL ----
  await check('url: logo javascript: -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { logo: 'javascript:alert(1)' })));
  await check('url: banner data: -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { banner: 'data:image/png;base64,AAAA' })));
  await check('url: logo HTTPS huruf besar -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { logo: 'HTTPS://a.test/x.png' })));
  await check('url: logo kosong (menghapus logo) -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { logo: '' })));
  await check('url: galeriFoto berisi javascript: -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { galeriFoto: ['https://a.test/1.jpg', 'javascript:alert(1)'] })));
  await check('url: galeriFoto berisi bukan string -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { galeriFoto: [123] })));
  await check('url: rekrutmen.tautan javascript: -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: 'x', deskripsi: '', tautan: 'javascript:alert(1)', batas: '' } })));
  await check('url: master boleh logo format apa pun -> BERHASIL', () => assertSucceeds(upd('master', 'hima_elins', { logo: 'data:image/png;base64,AAAA' })));

  // ---- daftar ----
  const urls = (n) => Array.from({ length: n }, (_, i) => `https://a.test/${i}.jpg`);
  await check('daftar: galeriFoto 24 foto -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { galeriFoto: urls(LIM.galeri) })));
  await check('daftar: galeriFoto 25 foto -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { galeriFoto: urls(LIM.galeri + 1) })));
  await check('daftar: galeriFoto bukan daftar -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { galeriFoto: 'https://a.test/1.jpg' })));
  await check('daftar: misi 10 butir -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { misi: Array.from({ length: LIM.misi }, (_, i) => `Misi ${i}`) })));
  await check('daftar: misi 11 butir -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { misi: Array.from({ length: LIM.misi + 1 }, (_, i) => `Misi ${i}`) })));
  await check('daftar: butir misi 300 huruf -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { misi: ['m'.repeat(LIM.misiItem)] })));
  await check('daftar: butir misi 301 huruf (butir ke-10) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { misi: [...Array(9).fill('a'), 'm'.repeat(LIM.misiItem + 1)] })));
  await check('daftar: butir misi bukan string -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { misi: ['ok', { x: 1 }] })));
  await check('daftar: tags 8 -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { tags: Array.from({ length: LIM.tags }, (_, i) => `t${i}`) })));
  await check('daftar: tags 9 -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tags: Array.from({ length: LIM.tags + 1 }, (_, i) => `t${i}`) })));
  await check('daftar: satu tag 25 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tags: ['t'.repeat(LIM.tagItem + 1)] })));
  const prog = (n) => Array.from({ length: n }, (_, i) => ({ judul: `Program ${i}`, deskripsi: 'd' }));
  await check('daftar: programUnggulan 8 -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { programUnggulan: prog(LIM.programUnggulan) })));
  await check('daftar: programUnggulan 9 -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { programUnggulan: prog(LIM.programUnggulan + 1) })));
  await check('daftar: programUnggulan judul 101 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { programUnggulan: [{ judul: 'j'.repeat(LIM.programJudul + 1), deskripsi: '' }] })));
  await check('daftar: programUnggulan deskripsi 301 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { programUnggulan: [{ judul: 'j', deskripsi: 'd'.repeat(LIM.programDeskripsi + 1) }] })));
  await check('daftar: programUnggulan dengan kunci tambahan -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { programUnggulan: [{ judul: 'j', deskripsi: '', ekstra: 'x' }] })));
  await check('daftar: programUnggulan berisi string (bukan map) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { programUnggulan: ['x'] })));
  const prest = (n) => Array.from({ length: n }, (_, i) => ({ judul: `Prestasi ${i}`, tahun: 2020, tingkat: 'Kampus', deskripsi: 'd'.repeat(LIM.prestasiDeskripsi) }));
  await check('daftar: prestasi 20 (batas penuh, deskripsi 300 huruf) -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { prestasi: prest(LIM.prestasi) })));
  await check('daftar: prestasi 21 -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { prestasi: prest(LIM.prestasi + 1) })));
  await check('daftar: prestasi tahun null -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { prestasi: [{ judul: 'x', tahun: null, tingkat: '', deskripsi: '' }] })));
  await check('daftar: prestasi judul 151 huruf (butir ke-20) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { prestasi: [...prest(19), { judul: 'j'.repeat(LIM.prestasiJudul + 1), tahun: 2020, tingkat: '', deskripsi: '' }] })));
  await check('daftar: prestasi dengan kunci tambahan -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { prestasi: [{ judul: 'x', tahun: 2020, tingkat: '', deskripsi: '', ekstra: 1 }] })));

  // ---- map sosial & rekrutmen, tahun berdiri ----
  await check('sosial: semua tujuh platform -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { sosial: { instagram: 'a', tiktok: 'b', youtube: 'c', linkedin: 'd', facebook: 'e', x: 'f', website: 'g.id' } })));
  await check('sosial: bukan map (string) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosial: 'instagram' })));
  await check('sosial: bukan map (daftar) -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosial: ['a'] })));
  await check('sosial: platform tak dikenal -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosial: { myspace: 'a' } })));
  await check('sosial: satu nilai 201 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosial: { instagram: 'a'.repeat(LIM.sosialItem + 1) } })));
  await check('sosial: nilai bukan string -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { sosial: { instagram: 5 } })));
  await check('rekrutmen: bukan map -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: true })));
  await check('rekrutmen: buka bukan boolean -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: 'ya', judul: '', deskripsi: '', tautan: '', batas: '' } })));
  await check('rekrutmen: kunci tambahan -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: '', deskripsi: '', tautan: '', batas: '', gaji: 1 } })));
  await check('rekrutmen: deskripsi 401 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: '', deskripsi: 'd'.repeat(LIM.rekrutmenDeskripsi + 1), tautan: '', batas: '' } })));
  await check('rekrutmen: judul 101 huruf -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: 'j'.repeat(LIM.rekrutmenJudul + 1), deskripsi: '', tautan: '', batas: '' } })));
  await check('rekrutmen: batas tanggal terlalu panjang -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: '', deskripsi: 'x', tautan: '', batas: '2026-12-31T00:00' } })));
  await check('rekrutmen: lengkap dan sah -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { rekrutmen: { buka: true, judul: 'Oprec', deskripsi: 'Daftar', tautan: 'https://f.test/x', batas: '2026-12-31' } })));
  await check('tahunBerdiri: 2015 -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { tahunBerdiri: 2015 })));
  await check('tahunBerdiri: null -> BERHASIL', () => assertSucceeds(upd('adminHima', 'hima_elins', { tahunBerdiri: null })));
  await check('tahunBerdiri: string "2015" -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tahunBerdiri: '2015' })));
  await check('tahunBerdiri: pecahan 2015.5 -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tahunBerdiri: 2015.5 })));
  await check('tahunBerdiri: 1800 -> DITOLAK', () => assertFails(upd('adminHima', 'hima_elins', { tahunBerdiri: 1800 })));

  // ---- batas terburuk: Rules dibatasi 1000 ekspresi per permintaan ----
  // Halaman pengelola (ProfilOrganisasiAdmin) menyimpan dalam KELOMPOK kolom (galeriFoto | programUnggulan | prestasi | sisanya),
  // masing-masing satu updateDoc. Setiap kelompok pada ukuran MAKSIMUM (butir panjang maksimum) harus lolos.
  const meta = { profilDiperbaruiPada: '2026-11-04T01:00:00.000Z', profilDiperbaruiOleh: 'x'.repeat(LIM.pembinaNama) };
  const galeriMax = Array.from({ length: LIM.galeri }, (_, i) => 'https://a.test/' + 'g'.repeat(LIM.banner - 20) + i);
  const progMax = Array.from({ length: LIM.programUnggulan }, () => ({ judul: 'j'.repeat(LIM.programJudul), deskripsi: 'd'.repeat(LIM.programDeskripsi) }));
  const prestMax = Array.from({ length: LIM.prestasi }, () => ({ judul: 'j'.repeat(LIM.prestasiJudul), tahun: 2024, tingkat: 'Internasional', deskripsi: 'd'.repeat(LIM.prestasiDeskripsi) }));
  const sisaMax = {
    deskripsi: 'a'.repeat(LIM.deskripsi), logo: 'https://' + 'l'.repeat(LIM.logo - 8), kontak: 'k'.repeat(LIM.kontak), sosmed: 'https://' + 's'.repeat(LIM.sosialItem - 8),
    tagline: 't'.repeat(LIM.tagline), tentang: 't'.repeat(LIM.tentang), visi: 'v'.repeat(LIM.visi), misi: Array.from({ length: LIM.misi }, () => 'm'.repeat(LIM.misiItem)),
    banner: 'https://' + 'b'.repeat(LIM.banner - 8), tahunBerdiri: 2015, pembinaNama: 'p'.repeat(LIM.pembinaNama), email: 'e'.repeat(LIM.email), whatsapp: '1'.repeat(LIM.whatsapp),
    alamat: 'a'.repeat(LIM.alamat), jadwalKegiatan: 'j'.repeat(LIM.jadwalKegiatan),
    sosial: { instagram: 'i'.repeat(LIM.sosialItem), tiktok: 't'.repeat(LIM.sosialItem), youtube: 'y'.repeat(LIM.sosialItem), linkedin: 'l'.repeat(LIM.sosialItem), facebook: 'f'.repeat(LIM.sosialItem), x: 'x'.repeat(LIM.sosialItem), website: 'w'.repeat(LIM.sosialItem) },
    rekrutmen: { buka: true, judul: 'j'.repeat(LIM.rekrutmenJudul), deskripsi: 'd'.repeat(LIM.rekrutmenDeskripsi), tautan: 'https://' + 't'.repeat(LIM.rekrutmenTautan - 8), batas: '2026-12-31' },
    tags: Array.from({ length: LIM.tags }, (_, i) => `tag${i}`.padEnd(LIM.tagItem, 'x')),
  };
  await testEnv.withSecurityRulesDisabled((c) => c.firestore().doc('organisasi/besar').set(lama('Besar', 'UKM', { adminUID: 'adminAcak' })));
  await check('terburuk: kelompok galeriFoto (24 URL sepanjang 500) -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'besar', { galeriFoto: galeriMax, ...meta })));
  await check('terburuk: kelompok programUnggulan (8 butir penuh) -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'besar', { programUnggulan: progMax, ...meta })));
  await check('terburuk: kelompok prestasi (20 butir penuh) -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'besar', { prestasi: prestMax, ...meta })));
  await check('terburuk: kelompok sisanya (semua teks/URL/sosial/rekrutmen/misi/tags pada batas penuh) -> BERHASIL', () => assertSucceeds(upd('adminAcak', 'besar', { ...sisaMax, ...meta })));
  await check('info: SEMUA kolom pada batas penuh dalam SATU penulisan (boleh ditolak oleh batas 1000 ekspresi; aman = ditolak)', async () => {
    await testEnv.withSecurityRulesDisabled((c) => c.firestore().doc('organisasi/besar2').set(lama('Besar 2', 'UKM', { adminUID: 'adminAcak' })));
    let hasil = 'DITERIMA';
    try { await assertSucceeds(upd('adminAcak', 'besar2', { ...sisaMax, galeriFoto: galeriMax, programUnggulan: progMax, prestasi: prestMax, ...meta })); } catch (e) { hasil = 'DITOLAK (batas ekspresi)'; }
    results.push(`       -> satu penulisan penuh: ${hasil}`);
  });

  console.log(results.join('\n'));
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await testEnv.cleanup();
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
