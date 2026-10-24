// Penyuntikan CSS yang aman terhadap CSP `style-src` tanpa 'unsafe-inline'.
//
// Fakta yang diuji di browser nyata: di bawah CSP ketat, elemen <style> inline TIDAK mendapat lembar gaya sama sekali
// (`style.sheet === null`), bahkan bila elemennya kosong lalu diisi lewat CSSOM. Karena itu CSS diterapkan lewat
// "constructable stylesheets" (`new CSSStyleSheet()` + `document.adoptedStyleSheets`) yang bukan elemen dan tidak
// dikenai CSP. Browser lama tanpa fitur itu (Safari < 16.4, Firefox < 101) memakai cadangan <link rel=stylesheet>
// ke URL blob (CSP: `style-src ... blob:`; membuat blob membutuhkan script, yang sudah dibatasi `script-src 'self'`).
//
// Urutan cascade: dulu urutan elemen <style> di DOM. Sekarang setiap potongan CSS punya PENANDA <template> di posisi yang
// sama dengan <style> lama, dan lembar gaya diurutkan mengikuti posisi penanda di DOM.

interface Entry { css: string; sheet: CSSStyleSheet | null; link: HTMLLinkElement | HTMLStyleElement | null; href: string | null; seen: boolean; dirty: boolean }

const entries = new Map<Element, Entry>();   // penanda (Element) -> entri
const retired = new WeakSet<CSSStyleSheet>(); // lembar gaya milik entri yang sudah dilepas (agar tidak dianggap 'asing' lalu tertinggal)
let observer: MutationObserver | null = null;

const supportsAdopt = (): boolean =>
  typeof document !== 'undefined' && typeof CSSStyleSheet !== 'undefined'
  && typeof CSSStyleSheet.prototype.replaceSync === 'function' && 'adoptedStyleSheets' in document;

// @import tidak berlaku di lembar gaya bentukan; font dimuat lewat <link> di index.html.
const cleanCss = (css: unknown): string => String(css == null ? '' : css).replace(/@import\s+(?:url\([^)]*\)|"[^"]*"|'[^']*')[^;]*;/gi, '');

const retire = (e: Entry): void => { if (e.sheet) retired.add(e.sheet); };

const dropLink = (e: Entry): void => {
  if (e.link) { e.link.remove(); e.link = null; }
  if (e.href) { try { URL.revokeObjectURL(e.href); } catch (err) { /* abaikan */ } e.href = null; }
};

// createElement asli (shim createElement('style') tidak boleh dipanggil dari sini: akan berulang tanpa henti)
const nativeCreate = <K extends keyof HTMLElementTagNameMap>(tag: K): HTMLElementTagNameMap[K] => Document.prototype.createElement.call(document, tag) as HTMLElementTagNameMap[K];

const ensureLink = (marker: Element, e: Entry): void => {
  if (e.link && !e.dirty) return;
  dropLink(e);
  let node: HTMLLinkElement | HTMLStyleElement;
  try {
    e.href = URL.createObjectURL(new Blob([e.css], { type: 'text/css' }));
    const link = nativeCreate('link');
    link.rel = 'stylesheet';
    link.href = e.href;
    link.setAttribute('data-inline-css-link', '');
    node = link;
  } catch (err) {
    // Lingkungan tanpa blob URL: terakhir, elemen <style> biasa (hanya berlaku bila CSP mengizinkan; tidak pernah melempar)
    e.href = null;
    node = nativeCreate('style');
    node.setAttribute('data-inline-css-link', '');
    node.appendChild(document.createTextNode(e.css));
  }
  marker.after(node);
  e.link = node;
  e.dirty = false;
};

// Samakan keadaan dokumen dengan registri: buang entri yang penandanya sudah dicabut, urutkan sisanya menurut DOM.
export const syncStyles = (): void => {
  if (typeof document === 'undefined') return;
  const live: Array<[Element, Entry]> = [];
  for (const [marker, e] of [...entries]) {
    if (marker.isConnected) { e.seen = true; live.push([marker, e]); }
    else if (e.seen) { dropLink(e); retire(e); entries.delete(marker); }
  }
  live.sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  if (supportsAdopt()) {
    const ours = new Set<CSSStyleSheet | null>([...entries.values()].map((e) => e.sheet));
    const foreign = Array.from(document.adoptedStyleSheets || []).filter((s) => !ours.has(s) && !retired.has(s));
    document.adoptedStyleSheets = [...foreign, ...live.map(([, e]) => e.sheet).filter((s): s is CSSStyleSheet => !!s)];
  } else {
    live.forEach(([marker, e]) => ensureLink(marker, e));
  }
};

const ensureObserver = (): void => {
  if (observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.head) return;
  // Hanya anak langsung <head>: cukup untuk penanda yang dipasang/dicabut lewat head.appendChild/removeChild.
  observer = new MutationObserver(() => syncStyles());
  observer.observe(document.head, { childList: true });
};

// Tetapkan isi CSS untuk sebuah penanda.
export const setMarkerCss = (marker: Element, cssText: unknown): void => {
  const css = cleanCss(cssText);
  let e = entries.get(marker);
  if (!e) { e = { css, sheet: null, link: null, href: null, seen: false, dirty: true }; entries.set(marker, e); }
  e.css = css;
  e.dirty = true;
  if (supportsAdopt()) {
    if (!e.sheet) e.sheet = new CSSStyleSheet();
    try { (e.sheet as CSSStyleSheet).replaceSync(css); } catch (err) { /* CSS rusak: abaikan seperti parser browser */ }
  }
  ensureObserver();
  syncStyles();
};

export const releaseMarker = (marker: Element | null): void => {
  if (!marker) return;
  const e = entries.get(marker);
  if (!e) return;
  dropLink(e);
  retire(e);
  entries.delete(marker);
  syncStyles();
};

// Pengganti `document.createElement('style')` untuk kode imperatif (mis. `el.innerHTML = css; document.head.appendChild(el)`).
// Mengembalikan <template> penanda: penetapan innerHTML/innerText/textContent menerapkan CSS lewat mekanisme di atas;
// mencopot elemen dari DOM otomatis melepas CSS-nya.
export const createStyleElement = (): HTMLTemplateElement => {
  const el = nativeCreate('template');
  el.setAttribute('data-inline-css', '');
  const get = (): string => entries.get(el)?.css || '';
  const set = (value: unknown): void => setMarkerCss(el, value);
  ['innerHTML', 'innerText', 'textContent'].forEach((prop) => {
    Object.defineProperty(el, prop, { configurable: true, get, set });
  });
  return el;
};

// Dipakai tes
export const __resetForTests = (): void => {
  entries.forEach((e) => dropLink(e));
  entries.clear();
  if (observer) { observer.disconnect(); observer = null; }
};

// Pecah teks CSS menjadi aturan tingkat-atas (paham komentar, string, tanda kurung). Tidak lagi dipakai oleh jalur utama
// tetapi dipertahankan untuk pengujian/alat bantu.
export const splitCssRules = (cssText: unknown): string[] => {
  const s = String(cssText == null ? '' : cssText).replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  let depth = 0, paren = 0, start = 0;
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '(') paren++;
    else if (c === ')') paren = Math.max(0, paren - 1);
    else if (c === '{') depth++;
    else if (c === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) { out.push(s.slice(start, i + 1).trim()); start = i + 1; }
    } else if (c === ';' && depth === 0 && paren === 0) { out.push(s.slice(start, i + 1).trim()); start = i + 1; }
  }
  const rest = s.slice(start).trim();
  if (rest) out.push(rest);
  return out.filter(Boolean);
};

// Pustaka pihak ketiga (mis. @hello-pangea/dnd) memanggil `document.createElement('style')`, mengisi textContent lalu
// memasangnya ke <head>. Di bawah CSP ketat gayanya terblokir diam-diam. Shim ini membuat panggilan seperti itu pada
// DOKUMEN UTAMA mengembalikan penanda CSP-aman (createStyleElement); dokumen iframe tidak disentuh.
export const installStyleTagShim = (): void => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = (typeof document === 'undefined' ? null : document) as any;
  if (!doc || doc.__styleTagShim) return;
  const original = document.createElement.bind(document);
  doc.createElement = (tagName: string, options?: ElementCreationOptions) => (String(tagName).toLowerCase() === 'style' ? createStyleElement() : original(tagName, options));
  doc.__styleTagShim = true;
};

// Terapkan CSS ke dokumen LAIN (mis. iframe kloningan html2canvas) lewat lembar gaya bentukan milik dokumen itu.
export const adoptCssIntoDocument = (doc: Document, cssText: unknown): boolean => {
  try {
    const Sheet = doc.defaultView && (doc.defaultView as Window & typeof globalThis).CSSStyleSheet;
    if (!Sheet || typeof Sheet.prototype.replaceSync !== 'function' || !('adoptedStyleSheets' in doc)) return false;
    const sheet = new Sheet();
    sheet.replaceSync(cleanCss(cssText));
    doc.adoptedStyleSheets = [...Array.from(doc.adoptedStyleSheets || []), sheet];
    return true;
  } catch (e) { return false; }
};

// html2canvas menyembunyikan ::before/::after asli di kloningan lewat <style> miliknya (terblokir CSP ketat). Aturan yang sama
// diterapkan ulang lewat opsi `onclone`.
export const html2canvasOnClone = (clonedDoc: Document): void => {
  adoptCssIntoDocument(
    clonedDoc,
    '.___html2canvas___pseudoelement_before:before{content:"" !important;display:none !important}.___html2canvas___pseudoelement_after:after{content:"" !important;display:none !important}'
  );
};
