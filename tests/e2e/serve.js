// Server statis uji: menerapkan blok hosting.headers PROYEK + SPA rewrite, seperti Firebase Hosting.
const http = require('http'), fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(process.env.FB_JSON, 'utf8')).hosting;
const ROOT = path.resolve(process.env.ROOT), PORT = 5055;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.map': 'application/json', '.woff2': 'font/woff2' };
const match = (src, p) => {
  if (src === '**') return true;
  if (src.endsWith('/**')) return p.startsWith(src.slice(0, -3) + '/');
  const m = src.match(/^\/@\((.+)\)$/); if (m) return m[1].split('|').map(s => '/' + s).includes(p);
  return src === p;
};
http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
  const h = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' };
  for (const rule of cfg.headers) if (match(rule.source, p) || (rule.source === '**')) for (const x of rule.headers) h[x.key] = x.value;
  // uji: izinkan koneksi ke emulator tanpa melonggarkan direktif lain
  if (process.env.CSP_CONNECT_EXTRA && h['Content-Security-Policy']) h['Content-Security-Policy'] = h['Content-Security-Policy'].replace('connect-src ', 'connect-src ' + process.env.CSP_CONNECT_EXTRA + ' ');
  res.writeHead(200, h); fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('serving', ROOT, 'on', PORT));
