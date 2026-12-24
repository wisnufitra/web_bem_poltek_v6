// Logika murni pembuat halaman statis Google Scholar (tanpa jaringan/berkas supaya mudah diuji).
// Dipakai scripts/build-scholar.js. Aturan slug HARUS sama dengan src/utils/scholarSlug.ts (dijaga oleh tesnya).

const SITE = 'https://bem-poltek.web.app';
const INSTITUTION = 'Politeknik Teknologi Nuklir Indonesia';
const PUBLISHER = 'BEM Politeknik Teknologi Nuklir Indonesia';
// Jenis karya yang TIDAK diajukan ke Scholar (bukan tulisan ilmiah). PDF-nya tetap disalin ke Hosting untuk penampil.
const NON_SCHOLARLY = ['Karya Ilmiah Populer'];

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** repo.bem/20261202.5599 -> repo-bem-20261202-5599 */
const slugFor = (submissionId) => String(submissionId || '').trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();

const isLocked = (d) => !!d && d.visibilitas === 'Embargoed';

/** ID berkas Google Drive dari file_url (?id=) atau file_view_url (/d/ID/). */
function driveId(d) {
  const s = [d && d.file_url, d && d.file_view_url].filter(Boolean).join(' ');
  const m = s.match(/[?&]id=([A-Za-z0-9_-]{10,})/) || s.match(/\/d\/([A-Za-z0-9_-]{10,})/);
  return m ? m[1] : null;
}

/** Karya yang PDF-nya disalin ke Hosting (terbuka & ada berkas). */
const hasPdf = (d) => !!d && d.status === 'approved' && !!d.submission_id && !isLocked(d) && !!driveId(d);
/** Karya yang diajukan ke Google Scholar. */
const isScholarly = (d, opts = {}) => hasPdf(d) && (!!opts.includePopuler || !NON_SCHOLARLY.includes(d.jenis_karya));

/** "ADELIA SYAHWA" -> "Adelia Syahwa"; spasi ganda/ujung dirapikan. Nama campuran huruf besar-kecil dibiarkan. */
function cleanName(n) {
  const s = String(n || '').replace(/\s+/g, ' ').trim();
  if (s && s === s.toUpperCase() && s !== s.toLowerCase()) return s.toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  return s;
}

const authorsOf = (d) => (Array.isArray(d.penulis) ? d.penulis : []).map((p) => cleanName(p && p.nama)).filter(Boolean);

function keywordsOf(d) {
  const list = Array.isArray(d.kata_kunci) ? d.kata_kunci : (d.kata_kunci ? [d.kata_kunci] : []);
  return list.map((k) => String(k).replace(/^\s*kata kunci\s*:\s*/i, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** "2026-11-30" -> "2026/11/30" (format Highwire); tanggal tak valid -> null. */
function citationDate(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}/${m[2]}/${m[3]}` : null;
}
const yearOf = (d) => { const m = String(d.tanggal_publikasi || '').match(/^(\d{4})/); return m ? m[1] : ''; };

const langOf = (d) => (/inggris|english/i.test(d.bahasa || '') ? 'en' : 'id');

const pageUrl = (slug) => `${SITE}/karya/${slug}/`;
const pdfUrl = (slug) => `${SITE}/pdf/${slug}.pdf`;

const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const meta = (name, content) => (content === '' || content == null ? '' : `<meta name="${name}" content="${esc(oneLine(content))}">\n`);

/** Halaman statis satu karya: tag Highwire/Dublin Core di <head> + isi yang bisa dibaca tanpa JavaScript. */
function pageHtml(d0) {
  const d = { ...d0, judul: oneLine(d0.judul) };
  const slug = slugFor(d.submission_id);
  const authors = authorsOf(d);
  const kws = keywordsOf(d);
  const date = citationDate(d.tanggal_publikasi);
  const lang = langOf(d);
  const abs = String(d.abstrak || '').trim();
  const refs = String(d.referensi || '').trim();
  const head = [
    meta('citation_title', d.judul),
    authors.map((a) => meta('citation_author', a)).join(''),
    meta('citation_publication_date', date),
    meta('citation_online_date', date),
    meta('citation_technical_report_institution', INSTITUTION),
    meta('citation_publisher', PUBLISHER),
    meta('citation_language', lang),
    kws.length ? meta('citation_keywords', kws.join('; ')) : '',
    meta('citation_doi', d.doi),
    meta('citation_abstract_html_url', pageUrl(slug)),
    meta('citation_pdf_url', pdfUrl(slug)),
    meta('DC.title', d.judul),
    authors.map((a) => meta('DC.creator', a)).join(''),
    meta('DC.date', date && date.replace(/\//g, '-')),
    meta('DC.publisher', PUBLISHER),
    meta('DC.language', lang),
    meta('DC.identifier', d.submission_id),
    meta('description', oneLine(abs).replace(/^abstrak\s*/i, '').slice(0, 300)),
  ].join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'ScholarlyArticle', name: d.judul, headline: d.judul,
    author: authors.map((name) => ({ '@type': 'Person', name })), datePublished: (date || '').replace(/\//g, '-') || undefined,
    inLanguage: lang, keywords: kws.join(', ') || undefined, abstract: abs || undefined, url: pageUrl(slug),
    publisher: { '@type': 'Organization', name: PUBLISHER }, identifier: d.doi || d.submission_id,
    encoding: { '@type': 'MediaObject', contentUrl: pdfUrl(slug), encodingFormat: 'application/pdf' },
  };
  const ldJson = JSON.stringify(ld).replace(/</g, '\\u003c');
  const row = (k, v) => (v ? `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>` : '');
  const ref = refs ? `<section><h2>Referensi</h2><pre>${esc(refs)}</pre></section>` : '';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.judul)} | Repositori BEM Poltek Nuklir</title>
<link rel="canonical" href="${pageUrl(slug)}">
<link rel="stylesheet" href="/karya/karya.css">
${head}<script type="application/ld+json">${ldJson}</script>
</head>
<body>
<header class="top"><a href="/karya/">Repositori Karya Mahasiswa</a> · <a href="/">BEM Poltek Nuklir</a></header>
<main>
<article>
<p class="kicker">${esc(d.jenis_karya || 'Karya')}</p>
<h1>${esc(d.judul)}</h1>
<p class="authors">${authors.map(esc).join(', ')}</p>
<table><tbody>
${row('Institusi', esc(INSTITUTION))}${row('Program Studi', esc(d.prodi))}${row('Tanggal', esc(d.tanggal_publikasi))}${row('Bahasa', esc(d.bahasa))}${row('Bidang', esc(d.bidang))}${row('Kata kunci', esc(kws.join('; ')))}${row('DOI', esc(d.doi))}${row('Pengenal', esc(d.submission_id))}
</tbody></table>
<p class="actions"><a class="btn" href="/pdf/${esc(slug)}.pdf">Unduh PDF</a> <a class="btn alt" href="/publikasi/${esc(encodeURIComponent(d.submission_id))}">Buka di portal publikasi</a></p>
${abs ? `<section><h2>Abstrak</h2><p>${esc(abs)}</p></section>` : ''}
${d.judul_en || d.abstrak_en ? `<section lang="en"><h2>${esc(d.judul_en || 'Abstract')}</h2>${d.abstrak_en ? `<p>${esc(d.abstrak_en)}</p>` : ''}</section>` : ''}
${ref}
</article>
</main>
<footer>© ${esc(yearOf(d) || new Date().getFullYear())} ${esc(PUBLISHER)}. Hak cipta karya ada pada penulisnya.</footer>
</body>
</html>
`;
}

/** Halaman daftar (antarmuka telusur yang dibutuhkan Scholar), dikelompokkan per tahun. */
function listHtml(docs) {
  const sorted = docs.slice().sort((a, b) => String(b.tanggal_publikasi || '').localeCompare(String(a.tanggal_publikasi || '')));
  const byYear = new Map();
  sorted.forEach((d) => { const y = yearOf(d) || 'Tanpa tahun'; if (!byYear.has(y)) byYear.set(y, []); byYear.get(y).push(d); });
  const sections = [...byYear.entries()].map(([y, items]) => `<section><h2>${esc(y)}</h2><ul>\n${items.map((d) =>
    `<li><a href="/karya/${esc(slugFor(d.submission_id))}/">${esc(d.judul)}</a><br><small>${esc(authorsOf(d).join(', '))}${d.prodi ? ` · ${esc(d.prodi)}` : ''}</small></li>`).join('\n')}\n</ul></section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Repositori Karya Mahasiswa | BEM Poltek Nuklir</title>
<link rel="canonical" href="${SITE}/karya/">
<link rel="stylesheet" href="/karya/karya.css">
<meta name="description" content="Daftar karya ilmiah mahasiswa Politeknik Teknologi Nuklir Indonesia yang dapat dibaca terbuka.">
</head>
<body>
<header class="top"><a href="/">BEM Poltek Nuklir</a> · <a href="/publikasi">Portal Publikasi</a></header>
<main>
<h1>Repositori Karya Mahasiswa</h1>
<p>Karya ilmiah mahasiswa ${esc(INSTITUTION)}. Dapat dibaca dan diunduh oleh siapa pun.</p>
${sections || '<p>Belum ada karya.</p>'}
</main>
<footer>© ${esc(PUBLISHER)}</footer>
</body>
</html>
`;
}

function sitemapXml(docs, today) {
  const PAGES = ['/', '/tentang', '/struktur', '/layanan', '/berita', '/pengumuman', '/dokumen', '/kalender', '/cara-memilih', '/direktori', '/publikasi', '/publikasi/panduan', '/publikasi/kebijakan', '/publikasi/bantuan', '/publikasi/kontak', '/kebijakan-privasi', '/karya/'];
  const urls = PAGES.map((p) => `${SITE}${p}`).map((u) => `<url><loc>${esc(u)}</loc><lastmod>${esc(today)}</lastmod></url>`);
  docs.forEach((d) => {
    const dt = citationDate(d.tanggal_publikasi);
    urls.push(`<url><loc>${esc(pageUrl(slugFor(d.submission_id)))}</loc>${dt ? `<lastmod>${esc(dt.replace(/\//g, '-'))}</lastmod>` : ''}</url>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

const CSS = `body{margin:0;font:16px/1.6 Georgia,'Times New Roman',serif;color:#1e293b;background:#f8fafc}
.top{padding:12px 20px;background:#0f172a;color:#e2e8f0;font:14px system-ui,sans-serif}.top a{color:#93c5fd;text-decoration:none}
main{max-width:820px;margin:0 auto;padding:28px 20px}footer{max-width:820px;margin:0 auto;padding:16px 20px 40px;color:#64748b;font:13px system-ui,sans-serif}
h1{font-size:1.7rem;line-height:1.25;margin:.2em 0}h2{font-size:1.15rem;margin-top:1.6em;border-bottom:1px solid #e2e8f0;padding-bottom:4px}
.kicker{margin:0;color:#2563eb;font:600 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.04em}.authors{font-size:1.05rem;color:#334155}
table{border-collapse:collapse;width:100%;font:14px system-ui,sans-serif;margin:14px 0}th{text-align:left;width:150px;color:#64748b;font-weight:600;vertical-align:top;padding:4px 8px 4px 0}td{padding:4px 0}
.btn{display:inline-block;padding:9px 16px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font:600 14px system-ui,sans-serif;margin-right:8px}.btn.alt{background:#e2e8f0;color:#0f172a}
pre{white-space:pre-wrap;font:13px/1.55 system-ui,sans-serif}ul{padding-left:20px}li{margin:10px 0}a{color:#1d4ed8}
`;

module.exports = { SITE, NON_SCHOLARLY, esc, slugFor, driveId, hasPdf, isScholarly, cleanName, authorsOf, keywordsOf, citationDate, pageHtml, listHtml, sitemapXml, CSS, pdfUrl, pageUrl };
