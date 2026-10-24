// Pengganti alert()/confirm() bawaan browser: tidak memblokir, tampil sebagai toast / dialog konsisten (NotifyHost).
//   notify('Berhasil disimpan')            -> jenis ditebak dari teks (berhasil/gagal/peringatan/info)
//   notify.error('Gagal ...'), notify.success(...), notify.warning(...), notify.info(...)
//   if (!(await confirmAsync('Hapus data ini?'))) return;   // fungsi pemanggil harus async
// Bila belum ada host yang terpasang (mis. di tes), jatuh kembali ke alert()/confirm() bawaan supaya tidak ada pesan yang hilang.

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastEvent { kind: 'toast'; id: number; message: string; type: ToastType }
export interface ConfirmEvent {
  kind: 'confirm'; id: number; message: string; danger: boolean;
  title: string; confirmLabel: string; cancelLabel: string; resolve: (jawaban: boolean) => void;
}
export type NotifyEvent = ToastEvent | ConfirmEvent;

export interface ConfirmOptions { danger?: boolean; title?: string; confirmLabel?: string; cancelLabel?: string }

const listeners = new Set<(event: NotifyEvent) => void>();
let seq = 0;

const ERROR = /(gagal|galat|error|kesalahan|ditolak|salah|tidak (bisa|dapat|valid|ditemukan|diizinkan|berhasil|cocok|tersedia|lengkap)|terjadi masalah|melebihi|kedaluwarsa|expired)/i;
const SUCCESS = /(berhasil|sukses|tersimpan|disimpan|terkirim|dikirim|dihapus|disalin|diperbarui|terbit|dipublikasikan|diaktifkan|dibuat|selesai)/i;
const WARNING = /(silakan|silahkan|harap|mohon|wajib|harus|pilih |lengkapi|isi |belum|minimal|maksimal|peringatan|perhatian)/i;
const DANGER = /(hapus|batalkan|reset|cabut|tolak|keluar|permanen|tidak (dapat|bisa) dibatalkan|kosongkan|arsipkan)/i;

export const classify = (message: unknown): ToastType => {
  const t = String(message == null ? '' : message);
  if (ERROR.test(t)) return 'error';
  if (SUCCESS.test(t)) return 'success';
  if (WARNING.test(t)) return 'warning';
  return 'info';
};

const emit = (event: NotifyEvent): void => { listeners.forEach((fn) => fn(event)); };

export const subscribeNotify = (fn: (event: NotifyEvent) => void): (() => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const notify = (message: unknown, type?: ToastType): void => {
  const text = String(message == null ? '' : message);
  if (!listeners.size) { if (typeof window !== 'undefined' && window.alert) window.alert(text); return; }
  emit({ kind: 'toast', id: ++seq, message: text, type: type || classify(text) });
};
notify.success = (m: unknown): void => notify(m, 'success');
notify.error = (m: unknown): void => notify(m, 'error');
notify.warning = (m: unknown): void => notify(m, 'warning');
notify.info = (m: unknown): void => notify(m, 'info');

export const confirmAsync = (message: unknown, options: ConfirmOptions = {}): Promise<boolean> => {
  const text = String(message == null ? '' : message);
  if (!listeners.size) return Promise.resolve(typeof window !== 'undefined' && window.confirm ? window.confirm(text) : false);
  const danger = options.danger !== undefined ? options.danger : DANGER.test(text);
  return new Promise<boolean>((resolve) => {
    emit({
      kind: 'confirm', id: ++seq, message: text, resolve, danger,
      title: options.title || 'Konfirmasi',
      confirmLabel: options.confirmLabel || (danger ? 'Ya, lanjutkan' : 'Ya'),
      cancelLabel: options.cancelLabel || 'Batal',
    });
  });
};
