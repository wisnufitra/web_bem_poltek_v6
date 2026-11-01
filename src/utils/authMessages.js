import { formatWaitT } from './emailVerification';

// Pesan halaman autentikasi disimpan di state sebagai "rujukan kamus" { key, vars } lalu diterjemahkan SAAT RENDER, supaya menekan
// tombol ID/EN di tengah halaman ikut mengganti bahasa pesan yang sedang tampil (tanpa memicu ulang efek atau mengosongkan isian).
// Teks mentah (string) tetap didukung: tampil apa adanya (mis. pesan dari server atau dari bagian lain aplikasi).

export const msg = (key, vars) => (vars ? { key, vars } : { key });

// Dari hasil describeAuthError(...) (utils/emailVerification).
export const fromAuthError = (d) => msg(d.key, d.vars);

// Penanda lama tunggu (detik) di dalam vars: diformat sebagai "45 detik"/"10 menit" menurut bahasa saat render.
export const waitSeconds = (seconds) => ({ waitSec: seconds });

export const renderMsg = (t, m) => {
  if (!m) return '';
  if (typeof m === 'string') return m;
  if (!m.key) return '';
  if (!m.vars) return t(m.key);
  const vars = {};
  Object.keys(m.vars).forEach((k) => {
    const v = m.vars[k];
    vars[k] = v && typeof v === 'object' && 'waitSec' in v ? formatWaitT(t, v.waitSec) : v;
  });
  return t(m.key, vars);
};
