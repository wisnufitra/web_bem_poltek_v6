import React from 'react';

// Teks kamus yang memuat tautan/penebalan di tengah kalimat: tandai bagian itu dengan [[nama]]isi[[/nama]] dan beri elemen
// pembungkusnya lewat `tags`. Urutan kata boleh berbeda antarbahasa. Contoh:
//   rich('Saya setuju [[syarat]]Syarat[[/syarat]].', { syarat: <Link to="/terms" /> })
// Tag boleh bersarang (nama berbeda). Tag tanpa pembungkus di `tags` tampil sebagai teks biasa.
export const rich = (text, tags = {}) => {
  const src = String(text == null ? '' : text);
  const out = [];
  const re = /\[\[(\w+)\]\]([\s\S]*?)\[\[\/\1\]\]/g;
  let last = 0;
  let n = 0;
  let m = re.exec(src);
  while (m) {
    if (m.index > last) out.push(src.slice(last, m.index));
    const inner = rich(m[2], tags);
    const wrapper = tags[m[1]];
    if (wrapper) out.push(React.cloneElement(wrapper, { key: `r${n}` }, ...inner));
    else out.push(...inner);
    n += 1;
    last = re.lastIndex;
    m = re.exec(src);
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
};
