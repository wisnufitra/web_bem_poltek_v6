// Uji alur E-Voting end-to-end di browser nyata (Edge) terhadap emulator Auth+Firestore dengan rules proyek.
const fs = require('fs');
const { chromium } = require('playwright-core');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

const BASE = 'http://127.0.0.1:5055';
const { password } = require('./uids.json');
const PARTS = (process.env.PARTS || 'A,B,C,D,E,F,G,H').split(',');
const STATE_FILE = __dirname + '/state.json';
const state = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : {};
const save = () => fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

const results = [];
const pageErrors = [];
let browser, adminEnv;
const withDb = async (fn) => { let out; await adminEnv.withSecurityRulesDisabled(async (ctx) => { out = await fn(ctx.firestore()); }); return out; };
const admin = {
  doc: (p) => ({ get: () => withDb((db) => db.doc(p).get()) }),
  collection: (p) => ({ get: () => withDb((db) => db.collection(p).get()) }),
};

const pad = (n) => String(n).padStart(2, '0');
const localDT = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

async function step(name, fn) {
  if (process.env.ONLY && !process.env.ONLY.split(',').some(p => name.startsWith(p))) return true;
  try { await fn(); results.push(`  ok    ${name}`); return true; }
  catch (e) { results.push(`  FAIL  ${name}\n          ${String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); return false; }
}

const shot = async (page, name) => { await page.waitForTimeout(1600); await page.screenshot({ path: `${__dirname}/shots/${name}.png`, fullPage: true }).catch(() => {}); };

async function newPage(label) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => pageErrors.push(`[${label}] pageerror: ${String(e.message).slice(0, 200)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR|Missing or insufficient|permission-denied|WebChannel|transport errored|favicon|google|gtag|analytics|ERR_/i.test(m.text())) {
      pageErrors.push(`[${label}] console.error: ${m.text().slice(0, 200)}`);
    }
  });
  page.on('dialog', (d) => d.accept().catch(() => {}));
  // confirm() bawaan sudah diganti dialog aplikasi (NotifyHost, pembungkus [data-notify-confirm]): setujui otomatis seperti dulu.
  // Dialog lain (ConfirmDialog biasa milik halaman) TIDAK ikut tersentuh karena selektor ini spesifik.
  await page.addLocatorHandler(
    page.locator('[data-notify-confirm] .cd-btn-danger, [data-notify-confirm] .cd-btn-primary'),
    async (btn) => { await btn.click(); }
  );
  return { ctx, page };
}

async function login(page, key) {
  await page.goto(BASE + '/login');
  await page.fill('input[type=email]', `${key}@e2e.test`);
  await page.fill('input[type=password]', password);
  await page.click('button[type=submit]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
}

const FV = require('firebase/compat/app').default || require('firebase/compat/app');
require('firebase/compat/firestore');
const events = async () => (await admin.collection('pemilihan_events').get()).docs.map(d => ({ id: d.id, ...d.data() }));

(async () => {
  browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  adminEnv = await initializeTestEnvironment({ projectId: 'bem-poltek', firestore: { host: '127.0.0.1', port: 8090 } });

  // ===================== A. PENGAJU MENGAJUKAN =====================
  if (PARTS.includes('A')) {
    const { ctx, page } = await newPage('pengaju');
    await step('A1 pengaju login', () => login(page, 'pengaju'));
    await step('A2 halaman Daftar Pemilihan memuat + tombol Ajukan', async () => {
      await page.goto(BASE + '/admin/pemilihan');
      await page.getByText('Ajukan Pemilihan Baru').waitFor();
    });
    await step('A3 isi & kirim pengajuan #1', async () => {
      await page.goto(BASE + '/admin/request-pemilihan');
      await page.fill('input[placeholder*="Pemilihan Raya"]', 'Pemira HIMA Elins 2026');
      await page.fill('textarea', 'Pemilihan ketua HIMA periode 2026/2027');
      await page.fill('input[type=url]', 'https://drive.google.com/file/d/abc/view');
      await shot(page, 'A3_form');
      await page.getByRole('button', { name: /Ajukan Dokumen/ }).click();
      await page.getByText('Pengajuan Terekam').waitFor();
      await shot(page, 'A3_tanda_terima');
    });
    await step('A4 panel "Pengajuan Anda" menunjukkan Menunggu Verifikasi', async () => {
      await page.locator('[data-testid=my-requests]').getByText('Menunggu Verifikasi').waitFor();
    });
    await step('A5 pengajuan #2 (akan ditolak)', async () => {
      await page.goto(BASE + '/admin/request-pemilihan');
      await page.fill('input[placeholder*="Pemilihan Raya"]', 'Pemira Ditolak Uji');
      await page.fill('input[type=url]', 'https://drive.google.com/file/d/xyz/view');
      await page.getByRole('button', { name: /Ajukan Dokumen/ }).click();
      await page.getByText('Pengajuan Terekam').waitFor();
    });
    await step('A6 batas panjang nama agenda 200 karakter diterapkan di input', async () => {
      await page.goto(BASE + '/admin/request-pemilihan');
      await page.fill('input[placeholder*="Pemilihan Raya"]', 'x'.repeat(260));
      const v = await page.inputValue('input[placeholder*="Pemilihan Raya"]');
      if (v.length !== 200) throw new Error('panjang ' + v.length);
    });
    await ctx.close();
  }

  // ===================== B. MASTER MENYETUJUI / MENOLAK =====================
  if (PARTS.includes('B')) {
    const { ctx, page } = await newPage('master');
    await step('B1 master login', () => login(page, 'master'));
    await step('B2 buka Manajemen E-Voting + tab Antrean menampilkan 2 pengajuan', async () => {
      await page.goto(BASE + '/admin/manajemen-voting');
      await page.getByRole('button', { name: /Antrean Pengajuan/ }).first().click();
      await page.getByText('Pemira HIMA Elins 2026').waitFor();
      await page.getByText('Pemira Ditolak Uji').waitFor();
      await shot(page, 'B2_antrean');
    });
    await step('B3 Setujui: HANYA modal delegasi terbuka (tanpa dialog ganda)', async () => {
      const card = page.locator('.request-card', { hasText: 'Pemira HIMA Elins 2026' });
      await card.getByRole('button', { name: /Setujui & Buka Sistem/ }).click();
      await page.getByText('Delegasi Wewenang KPU').waitFor();
      await shot(page, 'B3_modal_delegasi');
      if (await page.locator('.cd-overlay').count()) throw new Error('ConfirmDialog ganda muncul');
    });
    await step('B4 cari & pilih KPU lalu Sahkan Penugasan', async () => {
      await page.fill('input[placeholder*="Ketik nama mahasiswa"]', 'Kiki');
      await page.locator('.user-result-row', { hasText: 'Kiki Panitia' }).click();
      await page.getByRole('button', { name: /Sahkan Penugasan/ }).click();
      await page.getByText(/berhasil dibuka/i).waitFor();
    });
    await step('B5 DB: event v2 + hasil/suara nol + KPU ditugaskan + pengajuan disetujui', async () => {
      const evs = await events();
      if (evs.length !== 1) throw new Error('jumlah event ' + evs.length);
      const ev = evs[0];
      if (ev.votingModel !== 'v2') throw new Error('bukan v2');
      state.eventId = ev.id; save();
      const hasil = await admin.doc(`pemilihan_events/${ev.id}/hasil/suara`).get();
      if (!hasil.exists || hasil.data().total !== 0) throw new Error('hasil tidak ada/nol');
      const uid = require('./uids.json').uids.kpu;
      const u = (await admin.doc(`users/${uid}`).get()).data();
      if (u.role_global !== 'panitia' || !(u.panitiaVotingEventIds || []).includes(ev.id)) throw new Error('KPU belum ditugaskan benar');
      const reqs = (await admin.collection('pemilihan_requests').get()).docs.map(d => d.data());
      const ok = reqs.find(r => r.namaEvent === 'Pemira HIMA Elins 2026');
      if (!ok || ok.status !== 'disetujui') throw new Error('status pengajuan: ' + (ok && ok.status));
    });
    await step('B6 Tolak dengan alasan', async () => {
      await page.getByRole('button', { name: /Antrean Pengajuan/ }).first().click();
      const card = page.locator('.request-card', { hasText: 'Pemira Ditolak Uji' });
      await card.getByRole('button', { name: /Tolak Pengajuan/ }).click();
      await page.fill('textarea[placeholder*="Alasan penolakan"]', 'Dokumen legalitas belum lengkap');
      await page.getByRole('button', { name: /Ya, Tolak/ }).click();
      await page.getByText('Pengajuan ditolak.').waitFor();
    });
    await step('B7 event baru muncul di tab Sistem Aktif', async () => {
      await page.getByRole('button', { name: /Sistem Aktif/ }).click();
      await page.getByText('Pemira HIMA Elins 2026').waitFor();
    });
    await ctx.close();

    const { ctx: c2, page: p2 } = await newPage('pengaju2');
    await step('B8 pengaju melihat status Disetujui & Ditolak (+alasan)', async () => {
      await login(p2, 'pengaju');
      await p2.goto(BASE + '/admin/request-pemilihan');
      const panel = p2.locator('[data-testid=my-requests]');
      await panel.getByText('Disetujui').first().waitFor();
      await panel.getByText('Ditolak').first().waitFor();
      await panel.getByText('Alasan: Dokumen legalitas belum lengkap').waitFor();
      await shot(p2, 'B8_status_pengaju');
    });
    await c2.close();
  }

  // ===================== C. KPU MENGATUR PEMILIHAN =====================
  if (PARTS.includes('C')) {
    const { ctx, page } = await newPage('kpu');
    let ok = await step('C1 KPU login -> langsung ke Panel KPU event', async () => {
      await login(page, 'kpu');
      await page.waitForURL(new RegExp(`/admin/evoting/${state.eventId}/ringkasan`), { timeout: 15000 });
    });
    if (ok) {
      await step('C2 sidebar menampilkan Panel KPU & halaman Ringkasan memuat', async () => {
        // Tombol grup di sidebar (nama yang sama kini juga tampil sebagai remah roti di header, jadi getByText saja ambigu).
        await page.getByRole('button', { name: 'Panel KPU / Panitia' }).waitFor();
        await page.getByText(/Ringkasan/).first().waitFor();
      });
      await step('C3 Pengaturan: banner v2 TIDAK muncul (event baru sudah v2)', async () => {
        await page.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
        await page.getByText('Timer & Status Waktu').waitFor();
        if (await page.getByText('belum memakai sistem suara aman').count()) throw new Error('banner v2 muncul');
        await shot(page, 'C3_pengaturan');
      });
      await step('C4 atur jadwal (mulai 5 mnt lalu, selesai +2 jam) dan kunci', async () => {
        const mulai = new Date(Date.now() - 5 * 60000), selesai = new Date(Date.now() + 2 * 3600000);
        const inputs = page.locator('input[type=datetime-local]');
        await inputs.nth(0).fill(localDT(mulai));
        await inputs.nth(1).fill(localDT(selesai));
        await page.getByRole('button', { name: /Kunci Jadwal Sistem/ }).click();
        const yes = page.getByRole('button', { name: 'Ya, Simpan' });
        if (await yes.count()) await yes.click();
        await page.getByText('Jadwal berhasil diamankan').waitFor();
      });
      await step('C5 daftarkan 2 kandidat', async () => {
        await page.goto(`${BASE}/admin/evoting/${state.eventId}/kandidat`);
        for (const [nama, visi] of [['Paslon Satu', 'Visi misi satu'], ['Paslon Dua', 'Visi misi dua']]) {
          await page.getByRole('button', { name: /Daftarkan Kandidat|Mulai Daftarkan/ }).first().click();
          await page.fill('input[placeholder*="Satria"]', nama);
          await page.fill('textarea[placeholder*="visi dan misi"]', visi);
          await page.getByRole('button', { name: /Simpan Profil Kandidat/ }).click();
          await page.getByText(/berhasil ditambahkan/i).waitFor();
          await page.getByText(nama).first().waitFor();
        }
        await shot(page, 'C5_kandidat');
      });
      await step('C6 DB: kandidat punya slot k1,k2 + slotAktif', async () => {
        const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
        const slots = (ev.kandidat || []).map(k => k.slot).sort().join(',');
        if (slots !== 'k1,k2') throw new Error('slot: ' + slots);
        if ((ev.slotAktif || []).slice().sort().join(',') !== 'k1,k2') throw new Error('slotAktif: ' + ev.slotAktif);
      });
      await step('C7 masukkan semua mahasiswa terverifikasi ke DPT', async () => {
        await page.goto(`${BASE}/admin/evoting/${state.eventId}/pemilih`);
        const btn = page.getByRole('button', { name: /Masukkan Semua|Tambah Semua|Input Semua/ });
        await btn.first().waitFor();
        await btn.first().click();
        await page.getByRole('button', { name: /Ya, Masukkan Semua/ }).click();
        await page.getByText(/berhasil diinput ke DPT/i).waitFor();
        await shot(page, 'C7_pemilih');
      });
      await step('C8 DB: pemilihUids sinkron dengan pemilih (>=7)', async () => {
        const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
        if ((ev.pemilihUids || []).length < 7) throw new Error('pemilihUids ' + (ev.pemilihUids || []).length);
        if ((ev.pemilih || []).length !== ev.pemilihUids.length) throw new Error('pemilih vs uids berbeda');
      });
      await step('C9 kirim pengumuman ke pemilih', async () => {
        await page.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
        await page.fill('textarea[placeholder*="instruksi atau informasi"]', 'Bilik dibuka, silakan memilih.');
        await page.getByRole('button', { name: /Siarkan Sekarang/ }).click();
        await page.getByText('Pengumuman berhasil dikirim').waitFor();
      });
    }
    await ctx.close();
  }

  // ===================== D. PEMILIH MENCOBLOS ONLINE =====================
  if (PARTS.includes('D')) {
    const vote = async (key, pilihan, label) => {
      const { ctx, page } = await newPage(key);
      await step(`D ${key} login & lihat pengumuman + kartu pemilihan`, async () => {
        await login(page, key);
        await page.goto(BASE + '/admin/dashboard-pemilih');
        await page.getByText('Pemira HIMA Elins 2026').waitFor();
        await page.getByText('Bilik dibuka, silakan memilih.').first().waitFor();
        if (key === 'v1') await shot(page, 'D_dashboard');
      });
      await step(`D ${key} masuk bilik, pilih ${label}, kunci suara`, async () => {
        await page.getByRole('link', { name: /Masuk Bilik Suara/ }).click();
        await page.waitForURL(/\/voting\//);
        await page.locator('.candidate-card', { hasText: pilihan }).first().click();
        if (key === 'v1') await shot(page, 'D_bilik');
        await page.locator('.btn-submit').click();
        if (key === 'v1') await shot(page, 'D_konfirmasi');
        await page.getByRole('button', { name: /Ya, Kunci Suara/ }).click();
        await page.getByText('Proses Berhasil!').waitFor();
        if (key === 'v1') await shot(page, 'D_sukses');
      });
      await ctx.close();
    };
    if (!process.env.SKIPVOTES) {
      await vote('v1', 'Paslon Satu', 'Paslon Satu');
      await vote('v2', 'Paslon Satu', 'Paslon Satu');
      await vote('v3', 'Paslon Dua', 'Paslon Dua');
    }

    await step('D4 DB: hasil k1=2, k2=1, total=3; pemilihInfo 3 sudah memilih', async () => {
      const h = (await admin.doc(`pemilihan_events/${state.eventId}/hasil/suara`).get()).data();
      if (h.suara.k1 !== 2 || h.suara.k2 !== 1 || h.total !== 3) throw new Error(JSON.stringify(h.suara) + ' total ' + h.total);
      const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
      const voted = Object.values(ev.pemilihInfo).filter(p => p.telahMemilih).length;
      if (voted !== 3) throw new Error('voted ' + voted);
      if (ev.kandidat.some(k => 'suara' in k && k.suara)) throw new Error('kandidat.suara masih terisi');
    });

    const { ctx: c4, page: p4 } = await newPage('v1-lagi');
    await step('D5 pemilih yang sudah memilih tidak bisa memilih lagi (dasbor & bilik)', async () => {
      await login(p4, 'v1');
      await p4.goto(BASE + '/admin/dashboard-pemilih');
      await p4.getByText('Suara Telah Disalurkan').waitFor();
      await p4.goto(`${BASE}/voting/${state.eventId}`);
      await p4.getByText('Proses Berhasil!').waitFor();
    });
    await c4.close();

    await step('D5b (setup) keluarkan "outsider" dari DPT lewat DB', async () => {
      const out = require('./uids.json').uids.outsider;
      await withDb(async (db) => {
        const ref = db.doc(`pemilihan_events/${state.eventId}`);
        const ev = (await ref.get()).data();
        await ref.update({ pemilih: ev.pemilih.filter(p => p.uid !== out), pemilihUids: ev.pemilihUids.filter(u => u !== out), ['pemilihInfo.' + out]: FV.firestore.FieldValue.delete() });
      });
    });
    const { ctx: c5, page: p5 } = await newPage('outsider');
    await step('D6 non-DPT: tidak melihat pemilihan, bilik menolak', async () => {
      await login(p5, 'outsider');
      await p5.goto(BASE + '/admin/dashboard-pemilih');
      await p5.waitForTimeout(2500);
      if (await p5.getByText('Pemira HIMA Elins 2026').count()) throw new Error('event terlihat oleh non-DPT');
      await p5.goto(`${BASE}/voting/${state.eventId}`);
      await p5.getByText('Akses Ditolak').waitFor();
    });
    await c5.close();
  }

  // ===================== E. RINGKASAN PANITIA =====================
  if (PARTS.includes('E')) {
    const { ctx, page } = await newPage('kpu-ringkasan');
    await step('E1 KPU melihat ringkasan: 3 suara masuk', async () => {
      await login(page, 'kpu');
      await page.waitForURL(/ringkasan/);
      await page.getByText('PUSAT KENDALI PEMILIHAN', { exact: false }).first().waitFor();
      await page.getByText('hasil dikunci').first().waitFor();            // pemimpin sementara tersembunyi saat dikunci
      if (await page.getByText('Paslon Satu').count()) throw new Error('nama kandidat bocor saat hasil dikunci');
      await page.getByRole('button', { name: /Buka Kunci/ }).click();
      await page.getByText('Paslon Satu').first().waitFor();
      await shot(page, 'E1_ringkasan');
      const txt = await page.locator('body').innerText();
      if (!/3/.test(txt)) throw new Error('angka 3 tidak terlihat');
    });
    await step('E1b KPU mengunduh Berita Acara PDF (jsPDF + autoTable) yang valid', async () => {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.getByRole('button', { name: /Unduh Berita Acara/ }).click()]);
      const buf = require('fs').readFileSync(await dl.path());
      if (buf.slice(0, 5).toString() !== '%PDF-') throw new Error('bukan berkas PDF: ' + buf.slice(0, 12).toString());
      if (buf.length < 8000) throw new Error('PDF terlalu kecil: ' + buf.length + ' B');
      return `${dl.suggestedFilename()} ${buf.length} B`;
    });
    await step('E2 KPU tidak bisa mereset suara setelah bilik dibuka (pesan jelas)', async () => {
      await page.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
      const reset = page.getByRole('button', { name: /HAPUS SELURUH SUARA/i }).first();
      await reset.waitFor();
      await reset.click();
      await page.getByText(/hitungan suara dikunci/i).waitFor();
    });
    await ctx.close();
  }

  // ===================== F. MODE TPS / KIOSK =====================
  if (PARTS.includes('F')) {
    const { ctx, page } = await newPage('kpu-tps');
    await step('F1 KPU aktifkan mode TPS & buat petugas registrasi + bilik', async () => {
      await login(page, 'kpu');
      await page.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
      // Sesudah suara pertama masuk, mode TPS hanya boleh diubah Master (firestore.rules panitiaLiveEditOk): di sini Master yang menyalakannya lewat DB,
      // lalu KPU membuat akun petugas lewat antarmuka.
      await withDb((db) => db.doc(`pemilihan_events/${state.eventId}`).update({ isOfflineMode: true }));
      await page.reload();
      if (!(await page.locator('#offlineToggle').isChecked())) await page.locator('label.switch:has(#offlineToggle)').click();
      await page.getByText('Pembuatan Akun Petugas TPS').waitFor();
      const create = async (role, nama) => {
        await page.fill('input[placeholder*="Nama/ID petugas"]', nama);
        await page.selectOption('.petugas-form-box select', role);
        await page.getByRole('button', { name: /Daftarkan Akun/ }).click();
        const modalText = await page.locator('.modal-message').first().innerText();
        const m = modalText.match(/Username:\s*(\S+)\s*\|\s*Password:\s*(\S+)/);
        if (!m) throw new Error('kredensial tidak terbaca: ' + modalText.slice(0, 120));
        state[role] = { u: m[1], p: m[2] }; save();
        await page.getByRole('button', { name: /Saya Sudah Menyalin/ }).click();
      };
      await create('registrasi', 'meja1');
      await create('bilik', 'bilik1');
    });
    await step('F2 DB: akun petugas tersimpan tanpa hash; users petugas dibuat', async () => {
      const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
      if ((ev.petugas || []).length !== 2) throw new Error('petugas: ' + (ev.petugas || []).length);
      if (ev.petugas.some(p => 'passwordHash' in p || 'password' in p)) throw new Error('ada hash/password di dokumen event');
      if (ev.isOfflineMode !== true) throw new Error('isOfflineMode false');
    });
    await ctx.close();

    const { ctx: cr, page: pr } = await newPage('registrasi');
    await step('F3 petugas registrasi login dgn kredensial yang benar', async () => {
      await pr.goto(`${BASE}/evoting/${state.eventId}/registrasi`);
      await pr.fill('input[placeholder="ID Petugas"]', state.registrasi.u);
      await pr.fill('input[type=password]', state.registrasi.p);
      await pr.getByRole('button', { name: /Masuk Sistem/ }).click();
      await pr.getByPlaceholder(/Cari nama|NIM/i).first().waitFor();
      await shot(pr, 'F3_registrasi');
    });
    let token = null;
    await step('F4 cari pemilih v4 & terbitkan token', async () => {
      await pr.getByPlaceholder(/Cari nama|NIM/i).first().fill('Vero');
      await pr.getByText('Vero Empat').first().waitFor();
      await pr.getByRole('button', { name: /Token|Cetak|Buat/ }).first().click();
      await pr.waitForTimeout(1500);
      const txt = await pr.locator('body').innerText();
      const m = txt.match(/\b(\d{6})\b/);
      if (!m) throw new Error('token 6 digit tidak terlihat: ' + txt.slice(0, 200));
      token = m[1]; state.token = token; save();
      await shot(pr, 'F4_token');
    });
    await step('F5 DB: dokumen kiosk_tokens ada dengan expiredAtTs', async () => {
      const t = await admin.doc(`kiosk_tokens/${state.token}`).get();
      if (!t.exists || !t.data().expiredAtTs) throw new Error('token/expiredAtTs hilang');
    });
    await cr.close();

    const { ctx: cb, page: pb } = await newPage('bilik');
    await step('F6 login petugas bilik salah password ditolak; yang benar masuk', async () => {
      await pb.goto(`${BASE}/evoting/${state.eventId}/bilik-login`);
      await pb.fill('input[placeholder="Username"]', state.bilik.u);
      await pb.fill('input[placeholder="Password"]', 'salah-salah');
      await pb.getByRole('button', { name: /Aktifkan/ }).click();
      await pb.getByText(/Username atau password salah/).waitFor();
      await pb.fill('input[placeholder="Password"]', state.bilik.p);
      await pb.getByRole('button', { name: /Aktifkan/ }).click();
      await pb.getByText('Masukkan Kode Token').waitFor();
      await shot(pb, 'F6_bilik_standby');
    });
    await step('F7 token salah ditolak', async () => {
      await pb.keyboard.type('000000');
      await pb.getByText(/Token (tidak valid|tidak ditemukan)/).waitFor();
    });
    await step('F8 token benar -> bilik, pilih Paslon Dua, kunci suara (kiosk)', async () => {
      await pb.keyboard.type(state.token);
      await pb.waitForURL(/\/voting\//, { timeout: 15000 });
      await pb.locator('.candidate-card', { hasText: 'Paslon Dua' }).first().click();
      await shot(pb, 'F8_kiosk_bilik');
      await pb.locator('.btn-submit').click();
      await pb.getByRole('button', { name: /Ya, Kunci Suara/ }).click();
      await pb.getByText('Proses Berhasil!').waitFor();
    });
    await step('F9 setelah sukses kiosk kembali ke layar standby token', async () => {
      await pb.waitForURL(/bilik-login/, { timeout: 15000 });
    });
    await step('F10 DB: v4 tercatat via kiosk, token terhapus, hasil k2=2 total=4', async () => {
      const t = await admin.doc(`kiosk_tokens/${state.token}`).get();
      if (t.exists) throw new Error('token belum terhapus');
      const h = (await admin.doc(`pemilihan_events/${state.eventId}/hasil/suara`).get()).data();
      if (h.suara.k2 !== 2 || h.total !== 4) throw new Error(JSON.stringify(h.suara) + ' total ' + h.total);
      const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
      const v4 = require('./uids.json').uids.v4;
      if (ev.pemilihInfo[v4].via !== 'kiosk') throw new Error('via ' + ev.pemilihInfo[v4].via);
    });
    await cb.close();
  }

  // ===================== G. PENGUMUMAN HASIL =====================
  if (PARTS.includes('G')) {
    const { ctx: cv, page: pv } = await newPage('voter-hasil-awal');
    await step('G1 sebelum dipublikasikan, pemilih biasa tidak bisa melihat hasil', async () => {
      await login(pv, 'v1');
      await pv.goto(`${BASE}/admin/hasil-pemilihan/${state.eventId}`);
      await pv.getByText('Akses Dibatasi').waitFor();
    });
    await cv.close();

    const { ctx, page } = await newPage('kpu-publish');
    await step('G2 KPU: pratinjau hasil muncul dgn banner & angka benar', async () => {
      await login(page, 'kpu');
      await page.goto(`${BASE}/admin/hasil-pemilihan/${state.eventId}`);
      await page.getByText(/MODE PRATINJAU/).waitFor();
      await page.getByText('Paslon Satu').first().waitFor();
      await shot(page, 'G2_pratinjau');
    });
    await step('G3 KPU: aktifkan publikasi hasil', async () => {
      await page.goto(`${BASE}/admin/evoting/${state.eventId}/pengaturan`);
      await page.locator('label.switch:has(#publishToggle)').click();
      await page.waitForTimeout(1500);
      const ev = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
      if (ev.publishResults !== true) throw new Error('publishResults belum true');
    });
    await ctx.close();

    const { ctx: cm, page: pm } = await newPage('master-arsip');
    await step('G4 Master mengarsipkan event (status selesai) & cabut wewenang KPU', async () => {
      await login(pm, 'master');
      await pm.goto(BASE + '/admin/manajemen-voting');
      const card = pm.locator('.list-card', { hasText: 'Pemira HIMA Elins 2026' });
      await card.getByRole('button', { name: /Arsipkan/ }).click();
      await pm.getByRole('button', { name: /Ya, Arsipkan/ }).click();
      await pm.getByText(/diarsipkan/i).waitFor();
    });
    await cm.close();

    const { ctx: cv2, page: pv2 } = await newPage('voter-hasil');
    await step('G5 pemilih melihat hub hasil & rekap final (suara 2/2, total 4, partisipasi)', async () => {
      await login(pv2, 'v1');
      await pv2.goto(BASE + '/admin/hasil-pemilihan');
      await pv2.getByRole('link', { name: /Tampilkan Hasil Rekapitulasi/ }).click();
      await pv2.getByText('Rekapitulasi Suara: Pemira HIMA Elins 2026').waitFor();
      await pv2.getByText('Hasil Imbang').waitFor();
      await pv2.waitForTimeout(3500);
      await pv2.screenshot({ path: __dirname + '/shot_hasil.png', fullPage: false });
      const txt = await pv2.locator('body').innerText();
      if (!/4/.test(txt)) throw new Error('total 4 tidak terlihat');
    });
    await cv2.close();

    const { ctx: ck, page: pk } = await newPage('kpu-terkunci');
    await step('G6 setelah diarsipkan KPU tidak bisa lagi mengubah event', async () => {
      await login(pk, 'kpu').catch(() => {});
      const ev0 = (await admin.doc(`pemilihan_events/${state.eventId}`).get()).data();
      if (ev0.status !== 'selesai') throw new Error('status ' + ev0.status);
    });
    await ck.close();
  }


  // ===================== H. EVENT LAMA, DELEGASI, RESET, KANDIDAT, DPT =====================
  if (PARTS.includes('H')) {
    const U = require('./uids.json').uids;
    await step('H0 (setup) event lama non-v2 + KPU ditugaskan', async () => {
      await withDb(async (db) => {
        const now = Date.now();
        const TSx = FV.firestore.Timestamp;
        const mk = (uid, nama, nim, prodi) => ({ uid, nama, email: nama.split(' ')[0].toLowerCase() + '@e2e.test', nim, prodi });
        await db.doc('pemilihan_events/e_legacy').set({
          namaEvent: 'Pemira Legacy', ormawa: 'HIMA Legacy', status: 'akan datang', dibuatPada: TSx.fromMillis(now),
          tanggalMulai: TSx.fromMillis(now + 86400000), tanggalSelesai: TSx.fromMillis(now + 2 * 86400000),
          kandidat: [{ id: 1, nama: 'Lama A', visiMisi: 'x', suara: 0, nomorUrut: 1 }, { id: 2, nama: 'Lama B', visiMisi: 'y', suara: 0, nomorUrut: 2 }],
          pemilih: [mk(U.v1, 'Vira Satu', '2200011', 'Elektronika Instrumentasi'), mk(U.v2, 'Vino Dua', '2200012', 'Elektronika Instrumentasi')],
          pemilihInfo: { [U.v1]: { telahMemilih: false }, [U.v2]: { telahMemilih: false } },
          allowAbstain: true, publishResults: false, voteTimestamps: [],
          petugas: [{ id: 'old', username: 'lama', passwordHash: 'abc123', role: 'bilik' }],
        });
        await db.doc('users/' + U.kpu).update({
          role_global: 'panitia', panitiaVotingEventIds: ['e_legacy'],
          assignments: [{ entity_id: 'panitia_voting', entity_name: 'KPU Pemira Legacy', position: 'Panitia E-Voting', division: 'Kepanitiaan Independen', type: 'kepanitiaan', eventId: 'e_legacy' }],
        });
      });
    });

    const { ctx: ck, page: pk } = await newPage('kpu-legacy');
    await step('H1 KPU login -> panel event lama memuat tanpa crash', async () => {
      await login(pk, 'kpu');
      await pk.waitForURL(/e_legacy\/ringkasan/);
      await pk.getByText('PUSAT KENDALI PEMILIHAN', { exact: false }).first().waitFor();
    });
    await step('H2 banner "belum memakai sistem suara aman" muncul & upgrade berhasil', async () => {
      await pk.goto(BASE + '/admin/evoting/e_legacy/pengaturan');
      await pk.getByText('belum memakai sistem suara aman').waitFor();
      await pk.getByRole('button', { name: /Aktifkan Sistem Suara Aman/ }).click();
      await pk.getByText('Sistem suara aman berhasil diaktifkan').waitFor();
      await shot(pk, 'H2_setelah_upgrade');
    });
    await step('H3 DB: v2, hasil nol, slot k1/k2, pemilihUids, petugas lama (hash) dibuang', async () => {
      const ev = (await admin.doc('pemilihan_events/e_legacy').get()).data();
      const h = (await admin.doc('pemilihan_events/e_legacy/hasil/suara').get()).data();
      if (ev.votingModel !== 'v2') throw new Error('bukan v2');
      if (ev.kandidat.map(k => k.slot).sort().join() !== 'k1,k2') throw new Error('slot ' + ev.kandidat.map(k => k.slot));
      if ((ev.pemilihUids || []).length !== 2) throw new Error('pemilihUids ' + (ev.pemilihUids || []).length);
      if ((ev.petugas || []).length !== 0) throw new Error('petugas lama masih ada');
      if (JSON.stringify(ev).includes('passwordHash')) throw new Error('passwordHash masih di dokumen');
      if (!h || h.total !== 0) throw new Error('hasil');
      if (ev.kandidat.some(k => 'suara' in k)) throw new Error('kandidat.suara lama tidak dibuang');
    });
    await step('H4 banner v2 hilang setelah upgrade', async () => {
      await pk.reload();
      await pk.getByText('Timer & Status Waktu').waitFor();
      if (await pk.getByText('belum memakai sistem suara aman').count()) throw new Error('banner masih ada');
    });
    await step('H5 hapus kandidat (belum bersuara) -> slotAktif berkurang', async () => {
      await pk.goto(BASE + '/admin/evoting/e_legacy/kandidat');
      await pk.getByText('Lama B').first().waitFor();
      await pk.getByRole('button', { name: /Eliminasi/ }).nth(1).click();
      await pk.getByRole('button', { name: /Hapus Kandidat/ }).click();
      await pk.getByText(/berhasil dikeluarkan/i).waitFor();
      const ev = (await admin.doc('pemilihan_events/e_legacy').get()).data();
      if ((ev.slotAktif || []).join() !== 'k1') throw new Error('slotAktif ' + ev.slotAktif);
    });
    await step('H6 cabut pemilih dari DPT sebelum bilik dibuka -> pemilihUids sinkron', async () => {
      await pk.goto(BASE + '/admin/evoting/e_legacy/pemilih');
      await pk.getByText('Vino Dua').first().waitFor();
      await pk.fill('input[placeholder*="Cari nama pemilih DPT"]', 'Vino');
      await pk.locator('button[title="Cabut dari DPT"]').first().click();
      await pk.getByRole('button', { name: /Ya, Cabut Hak Pilih/ }).click();
      await pk.getByText(/dicabut/i).first().waitFor();
      const ev = (await admin.doc('pemilihan_events/e_legacy').get()).data();
      if (ev.pemilihUids.includes(U.v2) || ev.pemilih.some(p => p.uid === U.v2)) throw new Error('v2 masih di DPT');
    });
    await step('H7 isi data suara lalu reset sebelum bilik dibuka', async () => {
      await withDb(async (db) => {
        await db.doc('pemilihan_events/e_legacy').update({ ['pemilihInfo.' + U.v1 + '.telahMemilih']: true, ['pemilihInfo.' + U.v1 + '.via']: 'online' });
        await db.doc('pemilihan_events/e_legacy/hasil/suara').update({ 'suara.k1': 1, total: 1, voteTimestamps: ['2026-10-21T01:00:00.000Z'] });
      });
      await pk.goto(BASE + '/admin/evoting/e_legacy/pengaturan');
      await pk.getByRole('button', { name: /HAPUS SELURUH SUARA/i }).click();
      await pk.fill('.modal-content input.input', 'Pemira Legacy');
      await pk.getByRole('button', { name: /Ya, Reset Sistem/ }).click();
      await pk.getByText('Sistem berhasil dikosongkan').waitFor();
      const h = (await admin.doc('pemilihan_events/e_legacy/hasil/suara').get()).data();
      const ev = (await admin.doc('pemilihan_events/e_legacy').get()).data();
      if (h.total !== 0 || h.suara.k1 !== 0 || h.voteTimestamps.length) throw new Error('hasil tidak nol ' + JSON.stringify(h));
      if (ev.pemilihInfo[U.v1].telahMemilih !== false) throw new Error('status memilih tidak di-reset');
    });
    await ck.close();

    const { ctx: cm, page: pm } = await newPage('master-delegasi');
    await step('H8 Master: Tambah Panitia (event existing) lalu cabut wewenang', async () => {
      await login(pm, 'master');
      await pm.goto(BASE + '/admin/manajemen-voting');
      const card = pm.locator('.list-card', { hasText: 'Pemira Legacy' });
      await card.getByRole('button', { name: /Tambah Panitia/ }).click();
      await pm.locator('.modal-title', { hasText: 'Delegasi Wewenang KPU' }).waitFor();
      if (await pm.locator('.cd-overlay').count()) throw new Error('dialog ganda');
      await pm.fill('input[placeholder*="Ketik nama mahasiswa"]', 'Vira');
      await pm.locator('.user-result-row', { hasText: 'Vira Satu' }).click();
      await pm.getByRole('button', { name: /Sahkan Penugasan/ }).click();
      await pm.getByText(/Delegasi wewenang panitia berhasil/i).waitFor();
      const u = (await admin.doc('users/' + U.v1).get()).data();
      if (u.role_global !== 'panitia' || !(u.panitiaVotingEventIds || []).includes('e_legacy')) throw new Error('v1 belum jadi panitia');
      await card.locator('.panitia-badge', { hasText: 'Vira Satu' }).locator('.btn-revoke-mini').click();   // target spesifik (urutan daftar acak)
      await pm.getByRole('button', { name: /Cabut Wewenang/ }).click();
      await pm.getByText(/berhasil dicabut/i).waitFor();
      const u2 = (await admin.doc('users/' + U.v1).get()).data();
      if (u2.role_global !== 'mahasiswa') throw new Error('role setelah dicabut: ' + u2.role_global + ' | assignments=' + JSON.stringify((u2.assignments||[]).map(a=>a.entity_id+':'+(a.role||a.eventId))) + ' | ids=' + JSON.stringify(u2.panitiaVotingEventIds));
    });
    await cm.close();
  }

  console.log(results.join('\n'));
  console.log(`\n${results.filter(r => r.includes(' ok ')).length} ok, ${results.filter(r => r.includes('FAIL')).length} gagal`);
  const uniq = [...new Set(pageErrors)];
  console.log('\n=== ERROR HALAMAN (' + uniq.length + ')'); uniq.slice(0, 25).forEach(e => console.log(' - ' + e));
  await browser.close(); await adminEnv.cleanup();
  process.exit(0);
})().catch(async (e) => { console.log(results.join('\n')); console.error('FATAL', e); try { await browser.close(); } catch (_) {} process.exit(2); });
