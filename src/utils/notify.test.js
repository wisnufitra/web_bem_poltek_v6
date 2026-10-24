import { classify, notify, confirmAsync, subscribeNotify } from './notify';

describe('classify', () => {
  test.each([
    ['Gagal menyimpan data', 'error'],
    ['Berhasil disimpan!', 'success'],
    ['Silakan tulis isi berita terlebih dahulu', 'warning'],
    ['Status oke, tapi gagal kirim email', 'error'],
    ['Data diperbarui', 'success'],
    ['Halo dunia', 'info'],
  ])('%s -> %s', (text, type) => {
    expect(classify(text)).toBe(type);
  });
});

describe('tanpa host terpasang (mis. di tes)', () => {
  test('notify jatuh kembali ke alert bawaan, confirmAsync ke confirm bawaan', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    const confirmSpy = jest.spyOn(window, 'confirm').mockImplementation(() => true);
    notify('Halo');
    expect(alertSpy).toHaveBeenCalledWith('Halo');
    await expect(confirmAsync('Yakin?')).resolves.toBe(true);
    expect(confirmSpy).toHaveBeenCalledWith('Yakin?');
    alertSpy.mockRestore(); confirmSpy.mockRestore();
  });
});

describe('dengan host terpasang', () => {
  let events, unsubscribe;
  beforeEach(() => { events = []; unsubscribe = subscribeNotify((e) => events.push(e)); });
  afterEach(() => unsubscribe());

  test('notify mengirim toast dengan jenis tertebak, dan bisa dipaksa', () => {
    notify('Berhasil disimpan');
    notify('apa saja', 'warning');
    notify.error('x');
    expect(events.map((e) => [e.kind, e.type])).toEqual([['toast', 'success'], ['toast', 'warning'], ['toast', 'error']]);
  });

  test('confirmAsync menunggu jawaban dan menandai aksi berbahaya', async () => {
    const p = confirmAsync('Hapus permanen data ini?');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: 'confirm', danger: true, title: 'Konfirmasi', confirmLabel: 'Ya, lanjutkan', cancelLabel: 'Batal' });
    events[0].resolve(false);
    await expect(p).resolves.toBe(false);

    const q = confirmAsync('Lanjutkan ke langkah berikutnya?');
    expect(events[1]).toMatchObject({ danger: false, confirmLabel: 'Ya' });
    events[1].resolve(true);
    await expect(q).resolves.toBe(true);
  });

  test('opsi eksplisit mengalahkan tebakan', () => {
    confirmAsync('Hapus?', { danger: false, confirmLabel: 'Setuju', title: 'Judul' });
    expect(events[0]).toMatchObject({ danger: false, confirmLabel: 'Setuju', title: 'Judul' });
  });
});
