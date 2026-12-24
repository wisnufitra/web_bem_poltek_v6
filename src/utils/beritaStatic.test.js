const B = require('../../scripts/lib/berita.cjs');

const tpl = `<!DOCTYPE html><html><head><title>BEM Poltek Nuklir</title>
<meta name="description" content="lama" />
<link rel="canonical" href="https://bem-poltek.web.app/" />
<meta property="og:title" content="lama" />
<meta property="og:image" content="https://bem-poltek.web.app/og-image.png" />
</head><body><noscript>aktifkan JS</noscript><div id="root"></div></body></html>`;
const b = { id: 'abc123', slug: 'hari-batik-xy1', judul: 'Hari  Batik <Nasional>', deskripsi: 'Paragraf <b>satu</b> & dua.\nParagraf tiga.', dibuatPada: '2026-12-05T03:00:00Z', kategori: 'Umum' };

test('hanya berita terbit dengan ruas alamat aman yang dibuat', () => {
  expect(B.isPublic(b)).toBe(true);
  expect(B.isPublic({ ...b, isPublished: false })).toBe(false);
  expect(B.isPublic({ ...b, slug: '../etc' })).toBe(false);
  expect(B.isPublic({ ...b, slug: '', id: 'idacak9' })).toBe(true);
  expect(B.isPublic({ ...b, judul: '' })).toBe(false);
  expect(B.segmentFor({ id: 'a/b' })).toBeNull();
});

test('halaman memuat tag berita, di-escape, dan menjaga templat aplikasi', () => {
  const html = B.beritaPage(tpl, b, 'https://bem-poltek.web.app/img/berita/hari-batik-xy1.jpg');
  expect(html).toContain('<title>Hari Batik &lt;Nasional&gt; | BEM Poltek Nuklir</title>');
  expect(html).toContain('<link rel="canonical" href="https://bem-poltek.web.app/berita/hari-batik-xy1/" />');
  expect(html).toContain('<meta property="og:image" content="https://bem-poltek.web.app/img/berita/hari-batik-xy1.jpg" />');
  expect(html).toContain('<meta property="og:type" content="article" />');
  expect(html).toContain('content="Paragraf satu &amp; dua. Paragraf tiga."');
  expect(html).toContain('<div id="root"></div>');
  expect(html).toContain('<noscript><article><h1>Hari Batik &lt;Nasional&gt;</h1><p>Paragraf satu &amp; dua.</p><p>Paragraf tiga.</p>');
  expect(html).toContain('"@type":"NewsArticle"');
  expect(html).not.toContain('<b>satu</b>');
  expect(html).not.toContain('aktifkan JS');
});

test('tanpa gambar memakai gambar bawaan situs', () => {
  expect(B.beritaPage(tpl, b, null)).toContain('og:image" content="https://bem-poltek.web.app/og-image.png"');
});

test('sitemap: berita ditambahkan dan idempoten', () => {
  const xml = '<?xml version="1.0"?>\n<urlset>\n<url><loc>https://bem-poltek.web.app/berita</loc></url>\n</urlset>\n';
  const once = B.addToSitemap(xml, [b]);
  const twice = B.addToSitemap(once, [b]);
  expect(once).toContain('<loc>https://bem-poltek.web.app/berita/hari-batik-xy1/</loc><lastmod>2026-12-05</lastmod>');
  expect(twice).toBe(once);
  expect(once).toContain('<loc>https://bem-poltek.web.app/berita</loc>');
});
