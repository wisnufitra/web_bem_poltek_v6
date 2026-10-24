import { splitCssRules, createStyleElement, setMarkerCss, releaseMarker, syncStyles, __resetForTests } from './cspSafeStyle';

// jsdom tidak punya constructable stylesheets: dipasang tiruan sederhana agar jalur utama bisa diuji.
const installAdoptMock = () => {
  const made = [];
  class FakeSheet { constructor() { this.text = ''; made.push(this); } replaceSync(t) { this.text = t; } }
  global.CSSStyleSheet = FakeSheet;
  document.adoptedStyleSheets = [];
  return made;
};
const removeAdoptMock = () => { delete global.CSSStyleSheet; delete document.adoptedStyleSheets; };
const marker = (id) => { const t = document.createElement('template'); t.id = id; return t; };

afterEach(() => { __resetForTests(); document.head.innerHTML = ''; document.body.innerHTML = ''; });

describe('jalur utama (adoptedStyleSheets)', () => {
  beforeEach(() => { installAdoptMock(); });
  afterEach(() => { removeAdoptMock(); });

  test('lembar gaya diurutkan mengikuti posisi penanda di DOM, bukan urutan pemasangan', () => {
    const a = marker('a'), b = marker('b'), c = marker('c');
    document.body.append(a, b, c);
    setMarkerCss(c, '.c{}'); setMarkerCss(a, '.a{}'); setMarkerCss(b, '.b{}');
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.a{}', '.b{}', '.c{}']);
  });

  test('penanda di head mendahului penanda di body', () => {
    const inBody = marker('body'), inHead = marker('head');
    document.body.append(inBody); document.head.append(inHead);
    setMarkerCss(inBody, '.body{}'); setMarkerCss(inHead, '.head{}');
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.head{}', '.body{}']);
  });

  test('releaseMarker dan pencopotan penanda melepas CSS-nya; CSS asing tidak tersentuh', () => {
    const foreign = new CSSStyleSheet(); foreign.replaceSync('.foreign{}');
    document.adoptedStyleSheets = [foreign];
    const a = marker('a'); document.body.append(a);
    setMarkerCss(a, '.a{}');
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.foreign{}', '.a{}']);
    releaseMarker(a);
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.foreign{}']);
    const b = marker('b'); document.body.append(b); setMarkerCss(b, '.b{}');
    b.remove(); syncStyles();
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.foreign{}']);
  });

  test('pembaruan CSS pada penanda yang sama mengganti isi lembar gaya', () => {
    const a = marker('a'); document.body.append(a);
    setMarkerCss(a, '.v1{}'); setMarkerCss(a, '.v2{}');
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.v2{}']);
  });

  test('@import dibuang (font dimuat lewat <link>)', () => {
    const a = marker('a'); document.body.append(a);
    setMarkerCss(a, "@import url('https://fonts.googleapis.com/css2?family=Inter'); .a { color: red; }");
    expect(document.adoptedStyleSheets[0].text.trim()).toBe('.a { color: red; }');
  });

  test('createStyleElement: template penanda; innerHTML diterapkan setelah dipasang ke head, dilepas saat dicopot', async () => {
    const el = createStyleElement();
    el.id = 'navbar-styles';
    el.innerHTML = '.nav { color: red; }';
    expect(el.tagName).toBe('TEMPLATE');
    expect(el.innerHTML).toBe('.nav { color: red; }');
    expect(document.adoptedStyleSheets).toHaveLength(0);          // belum terpasang
    document.head.appendChild(el);
    await new Promise((r) => setTimeout(r, 0));                   // MutationObserver
    expect(document.adoptedStyleSheets.map((s) => s.text)).toEqual(['.nav { color: red; }']);
    expect(document.getElementById('navbar-styles')).toBe(el);    // kode lama mencari lewat id
    document.head.removeChild(el);
    await new Promise((r) => setTimeout(r, 0));
    expect(document.adoptedStyleSheets).toHaveLength(0);
  });
});

describe('cadangan untuk browser lama (<link> blob)', () => {
  beforeEach(() => {
    global.URL.createObjectURL = jest.fn(() => 'blob:fake-1');
    global.URL.revokeObjectURL = jest.fn();
  });
  afterEach(() => { delete global.URL.createObjectURL; delete global.URL.revokeObjectURL; });

  test('membuat <link rel=stylesheet> tepat setelah penanda, dan menghapusnya saat dilepas', () => {
    const a = marker('a'); document.body.append(a);
    setMarkerCss(a, '.a{color:red}');
    const link = a.nextElementSibling;
    expect(link.tagName).toBe('LINK');
    expect(link.getAttribute('href')).toBe('blob:fake-1');
    releaseMarker(a);
    expect(document.querySelector('link[data-inline-css-link]')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake-1');
  });
});

describe('splitCssRules', () => {
  test('memisahkan aturan biasa, at-rule bersarang, dan menghapus komentar', () => {
    const css = `/* komentar } { */ .a { color: red; } @media (max-width: 600px) { .a { color: blue; } .b { top: 0; } } @keyframes x { from { opacity: 0; } to { opacity: 1; } }`;
    expect(splitCssRules(css)).toEqual([
      '.a { color: red; }',
      '@media (max-width: 600px) { .a { color: blue; } .b { top: 0; } }',
      '@keyframes x { from { opacity: 0; } to { opacity: 1; } }',
    ]);
  });
  test('tanda ; di dalam url(...) dan string tidak memecah aturan', () => {
    const rules = splitCssRules(`.i { background: url(data:image/png;base64,AAAA); content: "a;b}"; } @import url('x.css');`);
    expect(rules).toHaveLength(2);
    expect(rules[0]).toContain('"a;b}"');
  });
});

describe('installStyleTagShim & adoptCssIntoDocument', () => {
  test('createElement("style") pada dokumen utama menghasilkan penanda; tag lain normal; idempoten', () => {
    const { installStyleTagShim } = require('./cspSafeStyle');
    const original = document.createElement;
    installStyleTagShim(); installStyleTagShim();
    expect(document.createElement('style').tagName).toBe('TEMPLATE');
    expect(document.createElement('div').tagName).toBe('DIV');
    document.createElement = original; delete document.__styleTagShim;
  });

  test('adoptCssIntoDocument menaruh lembar gaya bentukan milik dokumen target; false bila tak didukung', () => {
    const { adoptCssIntoDocument } = require('./cspSafeStyle');
    const made = [];
    class DocSheet { constructor() { made.push(this); } replaceSync(t) { this.t = t; } }
    const doc = { defaultView: { CSSStyleSheet: DocSheet }, adoptedStyleSheets: [] };
    expect(adoptCssIntoDocument(doc, '@import url(x); .a{top:0}')).toBe(true);
    expect(doc.adoptedStyleSheets).toHaveLength(1);
    expect(made[0].t.trim()).toBe('.a{top:0}');
    expect(adoptCssIntoDocument({ defaultView: { CSSStyleSheet: function () {} } }, '.a{}')).toBe(false);
  });
});

describe('cadangan terakhir tanpa blob URL', () => {
  test('memakai <style> biasa dan tidak melempar error', () => {
    // jsdom tidak punya URL.createObjectURL
    const a = marker('a'); document.body.append(a);
    expect(() => setMarkerCss(a, '.a{color:red}')).not.toThrow();
    const node = a.nextElementSibling;
    expect(node.tagName).toBe('STYLE');
    expect(node.textContent).toBe('.a{color:red}');
    releaseMarker(a);
    expect(document.querySelector('[data-inline-css-link]')).toBeNull();
  });
});
