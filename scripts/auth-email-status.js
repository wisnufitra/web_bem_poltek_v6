#!/usr/bin/env node
// Status verifikasi email semua akun (Firebase Auth) + jalur darurat bila email verifikasi tidak sampai ke sebagian mahasiswa.
// Firestore tidak menyimpan status ini (hanya Auth yang tahu), karena itu perlu skrip admin.
//
//   cd scripts && npm install
//   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\aman\bem-poltek-sa.json"
//   node auth-email-status.js                         laporan: total, terverifikasi/belum, per hari (14 hari terakhir), per domain
//   node auth-email-status.js --list                  daftar akun BELUM terverifikasi (terbaru dulu)  [--since=2026-10-31]
//   node auth-email-status.js --links --since=2026-10-31
//                                                     cetak tautan verifikasi per akun belum terverifikasi, untuk dikirim manual
//                                                     (WhatsApp). Tautan = kunci verifikasi: kirim hanya ke pemilik email.
//   node auth-email-status.js --verify=a@gmail.com,b@gmail.com --yes
//                                                     tandai email TERVERIFIKASI tanpa tautan (jalur terakhir; tanpa --yes hanya simulasi)
//   node auth-email-status.js --verify-all --since=2026-10-31 --yes
//                                                     sama, untuk SEMUA akun belum terverifikasi yang dibuat sejak tanggal itu
// Opsi: --project=<id>, --emulator=127.0.0.1:9099 (latihan ke emulator Auth), --url=<alamat tujuan setelah verifikasi>
//
// PERINGATAN --verify/--verify-all: mengesahkan kepemilikan email TANPA bukti. Pakai hanya untuk akun yang identitas mahasiswanya
// sudah Anda cocokkan (mis. NIM/KTM), dan lebih baik setelah mencoba "Kirim ulang email verifikasi" di halaman Login dan tautan manual.
const admin = require('firebase-admin');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
if (args.emulator) process.env.FIREBASE_AUTH_EMULATOR_HOST = args.emulator;
const projectId = process.env.GCLOUD_PROJECT || args.project || 'bem-poltek';
const emulator = !!process.env.FIREBASE_AUTH_EMULATOR_HOST;
admin.initializeApp(emulator ? { projectId } : { credential: admin.credential.applicationDefault(), projectId });
const auth = admin.auth();
const real = !!args.yes;
const continueUrl = typeof args.url === 'string' ? args.url : 'https://bem-poltek.web.app/login?verified=1';

const wib = (ms) => new Date(ms + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const dayWib = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const createdMs = (u) => Date.parse(u.metadata.creationTime) || 0;

async function allUsers() {
  const out = [];
  let token;
  do {
    const page = await auth.listUsers(1000, token);
    out.push(...page.users);
    token = page.pageToken;
  } while (token);
  return out;
}

(async () => {
  const everyone = await allUsers();
  const withEmail = everyone.filter((u) => u.email);
  const sinceMs = args.since ? Date.parse(`${args.since}T00:00:00+07:00`) : null;
  if (args.since && Number.isNaN(sinceMs)) throw new Error('--since harus berformat YYYY-MM-DD');
  const unverifiedAll = withEmail.filter((u) => !u.emailVerified).sort((a, b) => createdMs(b) - createdMs(a));
  const unverified = sinceMs ? unverifiedAll.filter((u) => createdMs(u) >= sinceMs) : unverifiedAll;

  if (!args.list && !args.links && !args.verify && !args['verify-all']) {
    console.log(`Akun: ${everyone.length} (tanpa email/anonim: ${everyone.length - withEmail.length}); berpassword: ${withEmail.length}`);
    console.log(`Terverifikasi: ${withEmail.length - unverifiedAll.length}; BELUM: ${unverifiedAll.length}\n`);
    const perDay = {};
    const cutoff = Date.now() - 14 * 86400e3;
    withEmail.filter((u) => createdMs(u) >= cutoff).forEach((u) => {
      const d = dayWib(createdMs(u));
      perDay[d] = perDay[d] || { n: 0, v: 0 };
      perDay[d].n++; if (u.emailVerified) perDay[d].v++;
    });
    console.log('14 hari terakhir (tanggal WIB: daftar / terverifikasi)');
    Object.keys(perDay).sort().forEach((d) => console.log(`  ${d}: ${perDay[d].n} / ${perDay[d].v}`));
    if (!Object.keys(perDay).length) console.log('  (tidak ada pendaftaran)');
    const perDomain = {};
    unverifiedAll.forEach((u) => { const d = u.email.split('@')[1].toLowerCase(); perDomain[d] = (perDomain[d] || 0) + 1; });
    console.log('\nBelum terverifikasi per domain email:');
    Object.entries(perDomain).sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([d, n]) => console.log(`  ${d}: ${n}`));
    console.log('\nLanjut: --list, --links, --verify=...  (lihat komentar di awal skrip)');
    return;
  }

  if (args.list || args.links) {
    console.log(`Belum terverifikasi${sinceMs ? ` sejak ${args.since}` : ''}: ${unverified.length}\n`);
    for (const u of unverified) {
      let line = `${wib(createdMs(u))} WIB  ${u.email}`;
      if (args.links) {
        try { line += `\n    ${await auth.generateEmailVerificationLink(u.email, { url: continueUrl })}`; } catch (e) { line += `\n    (gagal membuat tautan: ${e.code || e.message})`; }
      }
      console.log(line);
    }
    if (args.links) console.log('\nTautan di atas adalah kunci verifikasi: kirim hanya kepada pemilik email masing-masing, jangan diunggah/ditempel di tempat umum.');
    return;
  }

  // --verify / --verify-all
  let targets;
  if (args['verify-all']) {
    if (!sinceMs) throw new Error('--verify-all wajib disertai --since=YYYY-MM-DD (batas aman agar tidak menyentuh akun lama).');
    targets = unverified;
  } else {
    const wanted = new Set(String(args.verify).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    targets = withEmail.filter((u) => wanted.has(u.email.toLowerCase()) && !u.emailVerified);
    const found = new Set(targets.map((u) => u.email.toLowerCase()));
    const missing = [...wanted].filter((e) => !found.has(e));
    if (missing.length) console.log(`Dilewati (tidak ada / sudah terverifikasi): ${missing.join(', ')}`);
  }
  console.log(`${real ? 'MENANDAI' : 'SIMULASI, akan menandai'} ${targets.length} akun sebagai email terverifikasi:`);
  for (const u of targets) {
    console.log(`  ${u.email}`);
    if (real) await auth.updateUser(u.uid, { emailVerified: true });
  }
  console.log(real ? '\nSelesai. Mahasiswa tinggal login seperti biasa.' : '\n(tidak ada yang diubah; tambahkan --yes untuk menulis)');
})().catch((e) => { console.error('Gagal:', e.message || e); process.exit(1); });
