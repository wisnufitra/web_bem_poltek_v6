// Pengganti alert()/confirm() bawaan browser: tidak memblokir, tampil sebagai toast / dialog konsisten (NotifyHost).
//   notify('Berhasil disimpan')            -> jenis ditebak dari teks (berhasil/gagal/peringatan/info)
//   notify.error('Gagal ...'), notify.success(...), notify.warning(...), notify.info(...)
//   if (!(await confirmAsync('Hapus data ini?'))) return;   // fungsi pemanggil harus async
// Bila belum ada host yang terpasang (mis. di tes), jatuh kembali ke alert()/confirm() bawaan supaya tidak ada pesan yang hilang.

const listeners = new Set();
let seq = 0;

const ERROR = /(gagal|galat|error|kesalahan|ditolak|salah|tidak (bisa|dapat|valid|ditemukan|diizinkan|berhasil|cocok|tersedia|lengkap)|terjadi masalah|melebihi|kedaluwarsa|expired)/i;
const SUCCESS = /(berhasil|sukses|tersimpan|disimpan|terkirim|dikirim|dihapus|disalin|diperbarui|terbit|dipublikasikan|diaktifkan|dibuat|selesai)/i;
const WARNING = /(silakan|silahkan|harap|mohon|wajib|harus|pilih |lengkapi|isi |belum|minimal|maksimal|peringatan|perhatian)/i;
const DANGER = /(hapus|batalkan|reset|cabut|tolak|keluar|permanen|tidak (dapat|bisa) dibatalkan|kosongkan|arsipkan)/i;

export const classify = (message) => {
  const t = String(message == null ? '' : message);
  if (ERROR.test(t)) return 'error';
  if (SUCCESS.test(t)) return 'success';
  if (WARNING.test(t)) return 'warning';
  return 'info';
};

const emit = (event) => { listeners.forEach((fn) => fn(event)); };

export const subscribeNotify = (fn) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const notify = (message, type) => {
  const text = String(message == null ? '' : message);
  if (!listeners.size) { if (typeof window !== 'undefined' && window.alert) window.alert(text); return; }
  emit({ kind: 'toast', id: ++seq, message: text, type: type || classify(text) });
};
notify.success = (m) => notify(m, 'success');
notify.error = (m) => notify(m, 'error');
notify.warning = (m) => notify(m, 'warning');
notify.info = (m) => notify(m, 'info');

export const confirmAsync = (message, options = {}) => {
  const text = String(message == null ? '' : message);
  if (!listeners.size) return Promise.resolve(typeof window !== 'undefined' && window.confirm ? window.confirm(text) : false);
  const danger = options.danger !== undefined ? options.danger : DANGER.test(text);
  return new Promise((resolve) => {
    emit({
      kind: 'confirm', id: ++seq, message: text, resolve, danger,
      title: options.title || 'Konfirmasi',
      confirmLabel: options.confirmLabel || (danger ? 'Ya, lanjutkan' : 'Ya'),
      cancelLabel: options.cancelLabel || 'Batal',
    });
  });
};
