const L = require('../../scripts/lib/scholar.cjs');
const { scholarSlug } = require('./scholarSlug');

const base = {
  submission_id: 'repo.bem/20261130.1877', status: 'approved', judul: 'Judul\nPanjang  <b>', jenis_karya: 'Jurnal Ilmiah / Paper',
  penulis: [{ nama: 'ADELIA SYAHWA SAFITRI ' }, { nama: 'Anggi Izmi Ependi' }], tanggal_publikasi: '2026-11-30',
  file_url: 'https://drive.google.com/uc?id=1dEPTH3faC85CJ1nHYq5IkoAEcIe0Xyap&export=download', abstrak: 'Abstrak "x" & y', kata_kunci: ['Kata kunci: a b'], bahasa: 'Bahasa Indonesia',
};

test('slug sama persis antara skrip dan aplikasi', () => {
  ['repo.bem/20261130.1877', ' REPO.bem/1 ', '', null, 'a//b'].forEach((v) => expect(scholarSlug(v)).toBe(L.slugFor(v)));
  expect(L.slugFor('repo.bem/20261130.1877')).toBe('repo-bem-20261130-1877');
});

test('kelayakan: Embargo & tanpa berkas tidak ikut; Populer hanya punya PDF, tidak diajukan ke Scholar', () => {
  expect(L.hasPdf(base)).toBe(true);
  expect(L.isScholarly(base)).toBe(true);
  expect(L.hasPdf({ ...base, visibilitas: 'Embargoed' })).toBe(false);
  expect(L.hasPdf({ ...base, file_url: '', file_view_url: '' })).toBe(false);
  expect(L.hasPdf({ ...base, status: 'pending' })).toBe(false);
  const pop = { ...base, jenis_karya: 'Karya Ilmiah Populer' };
  expect(L.hasPdf(pop)).toBe(true);
  expect(L.isScholarly(pop)).toBe(false);
  expect(L.isScholarly(pop, { includePopuler: true })).toBe(true);
  expect(L.isScholarly({ ...base, visibilitas: 'Internal Campus' })).toBe(true);
});

test('id Drive dari file_url dan file_view_url', () => {
  expect(L.driveId(base)).toBe('1dEPTH3faC85CJ1nHYq5IkoAEcIe0Xyap');
  expect(L.driveId({ file_view_url: 'https://drive.google.com/file/d/ABCDEFGHIJKLMN/view' })).toBe('ABCDEFGHIJKLMN');
  expect(L.driveId({})).toBeNull();
});

test('halaman: tag citation, satu citation_author per penulis, nama rapi, tanpa baris baru di meta, HTML di-escape', () => {
  const html = L.pageHtml(base);
  expect((html.match(/name="citation_author"/g) || []).length).toBe(2);
  expect(html).toContain('<meta name="citation_author" content="Adelia Syahwa Safitri">');
  expect(html).toContain('<meta name="citation_title" content="Judul Panjang &lt;b&gt;">');
  expect(html).toContain('<meta name="citation_publication_date" content="2026/11/30">');
  expect(html).toContain('<meta name="citation_pdf_url" content="https://bem-poltek.web.app/pdf/repo-bem-20261130-1877.pdf">');
  expect(html).toContain('<meta name="citation_keywords" content="a b">');
  expect(html).not.toMatch(/<meta[^>]*="[^"]*\n[^"]*">/);
  expect(html).not.toContain('<b>');
  expect(html).not.toMatch(/drive\.google/);
  expect(html).not.toMatch(/<style|<script(?![^>]*ld\+json)/); // CSP situs melarang gaya/skrip sebaris
});

test('halaman tidak membocorkan data pribadi', () => {
  const html = L.pageHtml({ ...base, email_kontak: 'rahasia@x.id', no_wa: '0812', uploader_uid: 'U1', penulis: [{ nama: 'A B', nim: '0325', linkedin: 'https://l' }] });
  ['rahasia@x.id', '0812', 'U1', '0325', 'linkedin'].forEach((x) => expect(html).not.toContain(x));
});

test('daftar & sitemap memuat semua halaman dengan alamat bergaris-miring-akhir', () => {
  const docs = [base, { ...base, submission_id: 'repo.bem/20261201.1143', tanggal_publikasi: '2025-01-02' }];
  const list = L.listHtml(docs);
  expect(list).toContain('href="/karya/repo-bem-20261130-1877/"');
  expect(list.indexOf('2026')).toBeLessThan(list.indexOf('2025'));
  const sm = L.sitemapXml(docs, '2026-12-23');
  expect(sm).toContain('<loc>https://bem-poltek.web.app/karya/repo-bem-20261201-1143/</loc>');
  expect(sm).toContain('<loc>https://bem-poltek.web.app/karya/</loc>');
});
