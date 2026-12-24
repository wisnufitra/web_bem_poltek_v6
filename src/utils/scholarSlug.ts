// Harus identik dengan slugFor di scripts/lib/scholar.cjs (nama berkas PDF statis & alamat halaman Scholar). Dijaga oleh scholar.test.js.
export const scholarSlug = (submissionId: unknown): string =>
  String(submissionId || '').trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();

export const scholarPageUrl = (submissionId: unknown): string => `/karya/${scholarSlug(submissionId)}/`;
export const scholarPdfPath = (submissionId: unknown): string => `/pdf/${scholarSlug(submissionId)}.pdf`;
