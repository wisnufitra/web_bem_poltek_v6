// Bandingkan dua folder tangkapan layar dari crawl.js:  node e2e/shotdiff.js shots_a shots_b
// Cetak persentase piksel berbeda per halaman; gambar selisih ditulis ke shots_b/_diff/.
const fs = require('fs'), path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');
const [A, B] = process.argv.slice(2).map((p) => path.resolve(p));
const THRESH = Number(process.env.THRESHOLD || 0.3);   // persen piksel berbeda yang ditandai
fs.mkdirSync(path.join(B, '_diff'), { recursive: true });
const rows = [];
for (const f of fs.readdirSync(A).filter((x) => x.endsWith('.png'))) {
  if (!fs.existsSync(path.join(B, f))) { rows.push({ f, pct: 100, note: 'tidak ada di B' }); continue; }
  const a = PNG.sync.read(fs.readFileSync(path.join(A, f))), b = PNG.sync.read(fs.readFileSync(path.join(B, f)));
  if (a.width !== b.width || a.height !== b.height) { rows.push({ f, pct: 100, note: 'ukuran berbeda' }); continue; }
  const diff = new PNG({ width: a.width, height: a.height });
  const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.15 });
  const pct = (n / (a.width * a.height)) * 100;
  if (pct > 0) fs.writeFileSync(path.join(B, '_diff', f), PNG.sync.write(diff));
  rows.push({ f, pct, note: '' });
}
rows.sort((x, y) => y.pct - x.pct);
let flagged = 0;
for (const r of rows) { const bad = r.pct > THRESH; if (bad) flagged++; console.log(`${bad ? 'XX' : 'ok'}  ${r.pct.toFixed(3).padStart(7)}%  ${r.f}${r.note ? '  ' + r.note : ''}`); }
console.log(`\n${rows.length} halaman, ${flagged} melewati ambang ${THRESH}%`);
