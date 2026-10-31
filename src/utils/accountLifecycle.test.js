import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { cancelOwnRegistration, cancelRegistrationWithCredentials } from './accountLifecycle';

jest.mock('firebase/auth', () => ({ signInWithEmailAndPassword: jest.fn(), signOut: jest.fn() }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), getDoc: jest.fn(), deleteDoc: jest.fn() }));

const err = (code) => Object.assign(new Error(code), { code });
let order;
beforeEach(() => {
  order = [];
  doc.mockImplementation((db, col, id) => `${col}/${id}`);
  getDoc.mockResolvedValue({ exists: () => true });
  deleteDoc.mockImplementation(async (ref) => { order.push('hapus ' + ref); });
  signOut.mockResolvedValue(undefined);
});
const mkUser = (extra) => ({ uid: 'u1', emailVerified: false, delete: jest.fn(async () => { order.push('hapus akun login'); }), ...extra });

describe('cancelOwnRegistration', () => {
  test('menghapus profil, direktori, lalu akun login (urutan penting: sesi dibutuhkan untuk dua langkah pertama)', async () => {
    const user = mkUser();
    await expect(cancelOwnRegistration({}, user)).resolves.toEqual({ ok: true });
    expect(order).toEqual(['hapus users/u1', 'hapus users_directory/u1', 'hapus akun login']);
  });

  test('profil sudah tidak ada: tetap lanjut menghapus akun login (tidak menghapus dokumen yang tak ada)', async () => {
    getDoc.mockResolvedValue({ exists: () => false });
    const user = mkUser();
    await expect(cancelOwnRegistration({}, user)).resolves.toEqual({ ok: true });
    expect(order).toEqual(['hapus users_directory/u1', 'hapus akun login']);
  });

  test('profil TIDAK boleh dihapus (mis. sudah disetujui): akun login dibiarkan utuh dan kegagalan dilaporkan', async () => {
    deleteDoc.mockRejectedValueOnce(err('permission-denied'));
    const user = mkUser();
    await expect(cancelOwnRegistration({}, user)).resolves.toEqual({ ok: false, code: 'permission-denied' });
    expect(user.delete).not.toHaveBeenCalled();
  });

  test('direktori gagal dihapus: bukan masalah, pembatalan tetap selesai', async () => {
    deleteDoc.mockResolvedValueOnce(undefined).mockRejectedValueOnce(err('unavailable'));
    const user = mkUser();
    await expect(cancelOwnRegistration({}, user)).resolves.toEqual({ ok: true });
    expect(user.delete).toHaveBeenCalledTimes(1);
  });

  test('akun login gagal dihapus (mis. perlu masuk ulang): dilaporkan dengan kodenya', async () => {
    const user = mkUser({ delete: jest.fn().mockRejectedValue(err('auth/requires-recent-login')) });
    await expect(cancelOwnRegistration({}, user)).resolves.toEqual({ ok: false, code: 'auth/requires-recent-login' });
  });
});

describe('cancelRegistrationWithCredentials', () => {
  test('akun belum terverifikasi: dihapus', async () => {
    const user = mkUser();
    signInWithEmailAndPassword.mockResolvedValue({ user });
    await expect(cancelRegistrationWithCredentials({}, {}, ' A@Gmail.com ', 'pw')).resolves.toEqual({ ok: true });
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith({}, 'a@gmail.com', 'pw');
    expect(user.delete).toHaveBeenCalled();
  });

  test('akun SUDAH terverifikasi: ditolak, tidak ada yang dihapus, sesi diakhiri', async () => {
    const user = mkUser({ emailVerified: true });
    signInWithEmailAndPassword.mockResolvedValue({ user });
    await expect(cancelRegistrationWithCredentials({}, {}, 'a@gmail.com', 'pw')).resolves.toEqual({ ok: false, code: 'already-verified' });
    expect(deleteDoc).not.toHaveBeenCalled();
    expect(user.delete).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalled();
  });

  test('password salah: gagal tanpa menyentuh data', async () => {
    signInWithEmailAndPassword.mockRejectedValue(err('auth/invalid-credential'));
    await expect(cancelRegistrationWithCredentials({}, {}, 'a@gmail.com', 'salah')).resolves.toEqual({ ok: false, code: 'auth/invalid-credential' });
    expect(deleteDoc).not.toHaveBeenCalled();
  });

  test('penghapusan profil ditolak: sesi diakhiri dan akun login utuh', async () => {
    const user = mkUser();
    signInWithEmailAndPassword.mockResolvedValue({ user });
    deleteDoc.mockRejectedValueOnce(err('permission-denied'));
    await expect(cancelRegistrationWithCredentials({}, {}, 'a@gmail.com', 'pw')).resolves.toEqual({ ok: false, code: 'permission-denied' });
    expect(user.delete).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalled();
  });
});
