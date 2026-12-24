#!/usr/bin/env node
// Halaman statis per berita (pratinjau WhatsApp/Google): berjalan SETELAH `vite build` dan build-scholar.js.
//   node scripts/build-berita.js --out=build [--project=bem-poltek] [--dari-berkas=berita.json] [--no-img]
// Keluaran: <out>/berita/<slug>/index.html (salinan index.html + tag berita), <out>/img/berita/<slug>.jpg (sampul), alamat ditambahkan ke sitemap.xml.
// Tanpa kredensial: `berita` dapat dibaca publik. Gambar sampul disalin ke Hosting (Drive tidak bisa diandalkan oleh perayap).
const fs = require('fs');
const path = require('path');
const B = require('./lib/berita.cjs');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
const OUT = path.resolve(args.out || 'build');
const PROJECT = args.project || 'bem-poltek';
const CACHE = path.join(__dirname, '.scholar-cache');
const MAX_IMG = 900 * 1024;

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

async function fetchBerita() {
  if (args['dari-berkas']) return JSON.parse(fs.readFileSync(args['dari-berkas'], 'utf8'));
  const out = []; let token = '';
  do {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/berita?pageSize=50${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(90000) });
    if (!r.ok) throw new Error(`Firestore REST ${r.status}`);
    const j = await r.json();
    (j.documents || []).forEach((d) => out.push({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, unwrap(v)])) }));
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

const isImage = (buf) => buf.length > 500 && ((buf[0] === 0xFF && buf[1] === 0xD8) || buf.slice(1, 4).toString('latin1') === 'PNG' || buf.slice(0, 4).toString('latin1') === 'RIFF');

// Alamat gambar berasal dari data yang bisa diisi admin: hanya host Google Drive/gambar Google yang boleh diambil, dan SETIAP
// pengalihan diperiksa ulang (mencegah build di CI diarahkan ke alamat internal/metadata).
const okHost = (h) => h === 'drive.google.com' || h === 'lh3.googleusercontent.com' || h.endsWith('.googleusercontent.com');
async function safeImageFetch(startUrl) {
  let target;
  try { target = new URL(startUrl); } catch (e) { return null; }
  for (let hop = 0; hop < 5; hop++) {
    if (target.protocol !== 'https:' || !okHost(target.hostname) || target.port) return null;
    const r = await fetch(target, { redirect: 'manual', signal: AbortSignal.timeout(60000) });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get('location');
      if (!loc) return null;
      try { target = new URL(loc, target); } catch (e) { return null; }
      continue;
    }
    return r.ok ? r : null;
  }
  return null;
}

async function coverBuffer(b) {
  const first = Array.isArray(b.gambarList) ? b.gambarList[0] : null;
  if (!first) return null;
  if (/^data:image\//.test(first)) return Buffer.from(first.split(',')[1] || '', 'base64');
  let u = first;
  if (/^https:\/\/drive\.google\.com\/thumbnail\?/.test(u)) u = /sz=w\d+/.test(u) ? u.replace(/sz=w\d+/, 'sz=w1200') : `${u}&sz=w1200`;
  const r = await safeImageFetch(u);
  return r ? Buffer.from(await r.arrayBuffer()) : null;
}

(async () => {
  const idx = path.join(OUT, 'index.html');
  if (!fs.existsSync(idx)) throw new Error(`${idx} tidak ada: jalankan "vite build" dulu.`);
  const template = fs.readFileSync(idx, 'utf8');
  const items = (await fetchBerita()).filter(B.isPublic);
  fs.mkdirSync(path.join(OUT, 'img', 'berita'), { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
  let withImg = 0; const warn = [];
  const queue = items.slice();
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const b = queue.shift(); const seg = B.segmentFor(b);
      let imageUrl = null;
      if (!args['no-img']) {
        const cached = path.join(CACHE, `berita-${seg}.img`);
        try {
          let buf = fs.existsSync(cached) ? fs.readFileSync(cached) : await coverBuffer(b);
          if (buf && isImage(buf) && buf.length <= MAX_IMG) {
            if (!fs.existsSync(cached)) fs.writeFileSync(cached, buf);
            fs.writeFileSync(path.join(OUT, 'img', 'berita', `${seg}.jpg`), buf);
            imageUrl = `${B.SITE}/img/berita/${seg}.jpg`; withImg++;
          } else if (buf) warn.push(`${seg}: gambar sampul tidak dipakai (${isImage(buf) ? 'terlalu besar' : 'bukan gambar'})`);
        } catch (e) { warn.push(`${seg}: ${e.message}`); }
      }
      const dir = path.join(OUT, 'berita', seg);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), B.beritaPage(template, b, imageUrl));
    }
  }));
  const smp = path.join(OUT, 'sitemap.xml');
  if (fs.existsSync(smp)) fs.writeFileSync(smp, B.addToSitemap(fs.readFileSync(smp, 'utf8'), items));
  console.log(`Halaman berita statis: ${items.length} (dengan gambar sampul: ${withImg}); sitemap diperbarui`);
  warn.slice(0, 10).forEach((w) => console.warn(`  ! ${w}`));
})().catch((e) => { console.error('build-berita gagal:', e.message); process.exit(1); });
