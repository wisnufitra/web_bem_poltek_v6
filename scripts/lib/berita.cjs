// Logika murni halaman statis berita (pratinjau WhatsApp/Google). Dipakai scripts/build-berita.js.
// Tiap halaman = salinan build/index.html (aplikasi React tetap jalan untuk pengunjung) dengan <head> khusus berita
// dan isi artikel di <noscript> untuk perayap tanpa JavaScript.
const { esc } = require('./scholar.cjs');

const SITE = 'https://bem-poltek.web.app';
const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const stripTags = (s) => oneLine(String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
const clip = (s, n) => { const t = oneLine(s); return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…`; };

/** Ruas alamat /berita/<ruas>/: sama dengan `slug || id` yang dipakai aplikasi; null bila tidak aman dipakai sebagai nama folder. */
const segmentFor = (b) => { const seg = String(b.slug || b.id || ''); return /^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/.test(seg) ? seg : null; };
const isPublic = (b) => !!b && b.isPublished !== false && !!b.judul && !!segmentFor(b);

const isoDate = (b) => {
  const t = b.dibuatPada;
  const d = typeof t === 'string' ? new Date(t) : null;
  if (d && !Number.isNaN(d.getTime())) return d.toISOString();
  const m = String(b.tanggalKegiatan || '').match(/^\d{4}-\d{2}-\d{2}/);
  return m ? `${m[0]}T00:00:00.000Z` : null;
};

const pageUrl = (b) => `${SITE}/berita/${segmentFor(b)}/`;

/** Ganti atau tambahkan satu tag di <head> templat. */
function setTag(html, re, tag) {
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`);
}

/** html = isi build/index.html; imageUrl = alamat mutlak gambar sampul (atau null -> gambar bawaan). */
function beritaPage(template, b, imageUrl) {
  const title = `${oneLine(b.judul)} | BEM Poltek Nuklir`;
  const text = stripTags(b.deskripsi);
  const desc = clip(text, 160) || 'Berita BEM Politeknik Teknologi Nuklir Indonesia.';
  const url = pageUrl(b);
  const img = imageUrl || `${SITE}/og-image.png`;
  const when = isoDate(b);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
  html = setTag(html, /<meta\s+name="description"[^>]*\/?>/, `<meta name="description" content="${esc(desc)}" />`);
  html = setTag(html, /<link\s+rel="canonical"[^>]*\/?>/, `<link rel="canonical" href="${esc(url)}" />`);
  html = setTag(html, /<meta\s+property="og:type"[^>]*\/?>/, '<meta property="og:type" content="article" />');
  html = setTag(html, /<meta\s+property="og:url"[^>]*\/?>/, `<meta property="og:url" content="${esc(url)}" />`);
  html = setTag(html, /<meta\s+property="og:title"[^>]*\/?>/, `<meta property="og:title" content="${esc(oneLine(b.judul))}" />`);
  html = setTag(html, /<meta\s+property="og:description"[^>]*\/?>/, `<meta property="og:description" content="${esc(desc)}" />`);
  html = setTag(html, /<meta\s+property="og:image"[^>]*\/?>/, `<meta property="og:image" content="${esc(img)}" />`);
  html = setTag(html, /<meta\s+name="twitter:title"[^>]*\/?>/, `<meta name="twitter:title" content="${esc(oneLine(b.judul))}" />`);
  html = setTag(html, /<meta\s+name="twitter:description"[^>]*\/?>/, `<meta name="twitter:description" content="${esc(desc)}" />`);
  html = setTag(html, /<meta\s+name="twitter:image"[^>]*\/?>/, `<meta name="twitter:image" content="${esc(img)}" />`);
  if (when) html = html.replace('</head>', () => `    <meta property="article:published_time" content="${esc(when)}" />\n  </head>`);
  const ld = {
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: clip(b.judul, 110), description: desc,
    image: [img], datePublished: when || undefined, dateModified: when || undefined, inLanguage: 'id', url,
    mainEntityOfPage: url, articleSection: b.kategori || 'Umum',
    author: { '@type': 'Organization', name: 'BEM Politeknik Teknologi Nuklir Indonesia' },
    publisher: { '@type': 'Organization', name: 'BEM Politeknik Teknologi Nuklir Indonesia', logo: { '@type': 'ImageObject', url: `${SITE}/logo-google.png` } },
  };
  html = html.replace('</head>', () => `    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n  </head>`);
  const paragraphs = String(b.deskripsi || '').split('\n').map(stripTags).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
  const body = `<noscript><article><h1>${esc(oneLine(b.judul))}</h1>${paragraphs}<p><a href="/berita/">Berita lainnya</a></p></article></noscript>`;
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, () => body);
  return html;
}

/** Sisipkan alamat berita ke sitemap (idempoten: entri /berita/<ruas>/ lama dibuang dulu). */
function addToSitemap(xml, items) {
  const cleaned = xml.replace(/<url><loc>[^<]*\/berita\/[^<]+\/<\/loc>[^]*?<\/url>\n?/g, '');
  const rows = items.map((b) => {
    const when = isoDate(b);
    return `<url><loc>${esc(pageUrl(b))}</loc>${when ? `<lastmod>${esc(when.slice(0, 10))}</lastmod>` : ''}</url>`;
  }).join('\n');
  return cleaned.replace('</urlset>', () => `${rows}\n</urlset>`);
}

module.exports = { SITE, stripTags, segmentFor, isPublic, isoDate, pageUrl, beritaPage, addToSitemap };
