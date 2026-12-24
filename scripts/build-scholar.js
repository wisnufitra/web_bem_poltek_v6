#!/usr/bin/env node
// Membuat halaman statis untuk Google Scholar + salinan PDF di Hosting, SETELAH `vite build`.
// Tidak perlu kredensial: membaca cermin publik `repository_public` lewat REST (aturan Firestore mengizinkan baca publik).
//
//   npm run build:site                         (= vite build, lalu skrip ini)
//   node scripts/build-scholar.js --out=build  (hanya skrip ini; folder build harus sudah ada)
//   Opsi: --project=bem-poltek  --no-pdf (lewati unduhan PDF)  --termasuk-populer (ajukan juga "Karya Ilmiah Populer")
//         --dari-berkas=data.json (pakai berkas JSON berisi array dokumen, untuk uji lokal)
//
// Keluaran di <out>/:  karya/index.html, karya/<slug>/index.html, karya/karya.css, sitemap.xml, pdf/<slug>.pdf, pdf/manifest.json
// PDF diambil dari Drive (file_url) sekali per karya lalu di-cache di scripts/.scholar-cache supaya build berikutnya cepat.
const fs = require('fs');
const path = require('path');
const L = require('./lib/scholar.cjs');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const OUT = path.resolve(args.out || 'build');
const PROJECT = args.project || 'bem-poltek';
const CACHE = path.join(__dirname, '.scholar-cache');
const MAX_BYTES = 24 * 1024 * 1024; // batas wajar per PDF (kuota Spark: 360 MB transfer/hari)

const unwrap = (v) => {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(unwrap);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, unwrap(x)]));
  return null;
};

async function fetchDocs() {
  if (args['dari-berkas']) return JSON.parse(fs.readFileSync(args['dari-berkas'], 'utf8'));
  const docs = [];
  let token = '';
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/repository_public?pageSize=100${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Firestore REST ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    (j.documents || []).forEach((d) => docs.push({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, unwrap(v)])) }));
    token = j.nextPageToken || '';
  } while (token);
  return docs;
}

const isPdf = (buf) => buf.length > 1024 && buf.slice(0, 5).toString('latin1') === '%PDF-';

async function downloadPdf(id) {
  const urls = [
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
    `https://drive.google.com/uc?id=${id}&export=download`,
  ];
  let last = '';
  for (const u of urls) {
    try {
      const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(90000) });
      if (!r.ok) { last = `HTTP ${r.status}`; continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (isPdf(buf)) return buf;
      last = 'bukan PDF (mungkin berkas tidak dibagikan "siapa saja dengan tautan")';
    } catch (e) { last = e.message; }
  }
  throw new Error(last);
}

const mkdir = (p) => fs.mkdirSync(p, { recursive: true });

(async () => {
  if (!fs.existsSync(OUT)) throw new Error(`Folder keluaran ${OUT} tidak ada: jalankan "vite build" dulu.`);
  const all = (await fetchDocs()).filter(L.hasPdf);
  // Dua submission_id yang menghasilkan slug sama akan saling menimpa halaman/PDF: ambil yang pertama, lewati sisanya, dan beri peringatan.
  const slugTerpakai = new Set();
  const scholarly = all.filter((d) => L.isScholarly(d, { includePopuler: !!args['termasuk-populer'] })).filter((d) => {
    const s = L.slugFor(d.submission_id);
    if (!s) { console.warn(`PERINGATAN: karya tanpa submission_id yang valid dilewati (${d.id || '?'})`); return false; }
    if (slugTerpakai.has(s)) { console.warn(`PERINGATAN: slug bentrok "${s}" (${d.id || d.submission_id}) dilewati; periksa submission_id karya ini`); return false; }
    slugTerpakai.add(s); return true;
  });
  console.log(`Karya terbuka: ${all.length}; diajukan ke Scholar: ${scholarly.length}${args['termasuk-populer'] ? '' : ' ("Karya Ilmiah Populer" dikecualikan)'}`);

  // 1) PDF
  const manifest = {};
  mkdir(path.join(OUT, 'pdf')); mkdir(CACHE);
  const failed = [];
  let done = 0; let fromCache = 0;
  const one = async (d) => {
    const slug = L.slugFor(d.submission_id);
    const cached = path.join(CACHE, `${slug}.${L.driveId(d)}.pdf`);
    let buf = null;
    if (fs.existsSync(cached)) { buf = fs.readFileSync(cached); fromCache++; }
    else if (!args['no-pdf']) {
      for (let t = 1; t <= 3 && !buf; t++) {
        try { buf = await downloadPdf(L.driveId(d)); if (buf.length <= MAX_BYTES) fs.writeFileSync(cached, buf); }
        catch (e) { if (t === 3) failed.push(`${d.submission_id}: ${e.message}`); else await new Promise((r) => setTimeout(r, 1500 * t)); }
      }
    }
    done++;
    if (done % 10 === 0 || done === all.length) console.log(`  unduh PDF ${done}/${all.length} (dari cache: ${fromCache}, gagal: ${failed.length})`);
    if (!buf) return;
    if (buf.length > MAX_BYTES) { failed.push(`${d.submission_id}: ${(buf.length / 1048576).toFixed(1)} MB melebihi batas ${MAX_BYTES / 1048576} MB`); return; }
    fs.writeFileSync(path.join(OUT, 'pdf', `${slug}.pdf`), buf);
    manifest[slug] = buf.length;
  };
  const queue = all.slice();
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); })); // 4 unduhan paralel (sopan ke Drive)
  fs.writeFileSync(path.join(OUT, 'pdf', 'manifest.json'), JSON.stringify(manifest));
  console.log(`PDF di Hosting: ${Object.keys(manifest).length}/${all.length}, total ${(Object.values(manifest).reduce((a, b) => a + b, 0) / 1048576).toFixed(1)} MB`);
  failed.forEach((f) => console.warn(`  ! ${f}`));

  // 2) Halaman statis hanya untuk karya yang PDF-nya benar-benar tersedia (citation_pdf_url tidak boleh 404)
  const pages = scholarly.filter((d) => manifest[L.slugFor(d.submission_id)]);
  mkdir(path.join(OUT, 'karya'));
  fs.writeFileSync(path.join(OUT, 'karya', 'karya.css'), L.CSS);
  pages.forEach((d) => {
    const dir = path.join(OUT, 'karya', L.slugFor(d.submission_id));
    mkdir(dir);
    fs.writeFileSync(path.join(dir, 'index.html'), L.pageHtml(d));
  });
  fs.writeFileSync(path.join(OUT, 'karya', 'index.html'), L.listHtml(pages));
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), L.sitemapXml(pages, new Date().toISOString().slice(0, 10)));
  console.log(`Halaman Scholar: ${pages.length} (+ daftar /karya/ dan sitemap.xml)`);
  if (failed.length) process.exitCode = 0; // kegagalan satu PDF tidak boleh menggagalkan deploy; sudah dicatat di atas
})().catch((e) => { console.error('build-scholar gagal:', e.message); process.exit(1); });
