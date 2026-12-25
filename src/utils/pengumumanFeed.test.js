import { onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { subscribePengumuman, hariKalenderSejak, __resetPengumumanFeedForTests } from './pengumumanFeed';

jest.mock('../firebase/firebaseConfig', () => ({ db: {}, auth: { currentUser: { uid: 'u1' } } }));
jest.mock('firebase/auth', () => ({ onAuthStateChanged: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), query: jest.fn(), where: jest.fn(), orderBy: jest.fn(), limit: jest.fn(), onSnapshot: jest.fn(),
}));

let push;          // mengirim snapshot palsu ke langganan Firestore
let unsubFirestore;
let authCb;        // pemicu perubahan status login

beforeEach(() => {
  jest.useFakeTimers();
  unsubFirestore = jest.fn();
  onAuthStateChanged.mockImplementation((a, cb) => { authCb = cb; return jest.fn(); });
  onSnapshot.mockImplementation((q, onNext) => {
    push = (docs) => onNext({ docs: docs.map(([id, data]) => ({ id, data: () => data })) });
    return unsubFirestore;
  });
});
afterEach(() => { __resetPengumumanFeedForTests(); jest.useRealTimers(); });

test('banyak pemakai (lonceng) hanya membuka SATU langganan Firestore', () => {
  const a = jest.fn(), b = jest.fn(), c = jest.fn();
  subscribePengumuman(a); subscribePengumuman(b); subscribePengumuman(c);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  push([['p1', { judul: 'Satu' }]]);
  [a, b, c].forEach((fn) => expect(fn).toHaveBeenCalledWith([{ id: 'p1', judul: 'Satu' }]));
});

test('pemakai yang datang belakangan langsung menerima data terakhir tanpa membaca ulang', () => {
  subscribePengumuman(jest.fn());
  push([['p1', { judul: 'Satu' }]]);
  const late = jest.fn();
  subscribePengumuman(late);
  expect(late).toHaveBeenCalledWith([{ id: 'p1', judul: 'Satu' }]);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
});

test('langganan ditutup hanya setelah pemakai terakhir pergi DAN masa tenggang lewat; pindah halaman tidak membaca ulang', () => {
  const off = subscribePengumuman(jest.fn());
  off();                                              // mis. pindah halaman: lonceng lama unmount
  jest.advanceTimersByTime(5000);
  const again = subscribePengumuman(jest.fn());       // lonceng baru mount di halaman berikutnya
  expect(onSnapshot).toHaveBeenCalledTimes(1);        // langganan lama dipakai ulang, tidak ada pembacaan baru
  expect(unsubFirestore).not.toHaveBeenCalled();
  again();
  jest.advanceTimersByTime(16000);
  expect(unsubFirestore).toHaveBeenCalledTimes(1);    // benar-benar ditutup
  subscribePengumuman(jest.fn());
  expect(onSnapshot).toHaveBeenCalledTimes(2);        // pemakai baru setelah itu membuka langganan baru
});

test('logout menutup langganan SEKETIKA (tanpa masa tenggang) dan pemakai menerima daftar kosong', () => {
  const fn = jest.fn();
  subscribePengumuman(fn);
  push([['p1', { judul: 'Satu' }]]);
  authCb(null);                                       // sesi berakhir
  expect(unsubFirestore).toHaveBeenCalledTimes(1);
  expect(fn).toHaveBeenLastCalledWith([]);
});

test('login kembali saat lonceng masih terpasang membuka langganan lagi; tanpa pengguna login tidak membuka sama sekali', () => {
  const fn = jest.fn();
  subscribePengumuman(fn);
  authCb(null);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  authCb({ uid: 'u1' });
  expect(onSnapshot).toHaveBeenCalledTimes(2);
});

test('hariKalenderSejak menghitung pergantian tanggal, bukan kelipatan 24 jam', () => {
  const pagi = new Date(2026, 11, 25, 8, 0).getTime();
  expect(hariKalenderSejak(new Date(2026, 11, 24, 23, 0), pagi)).toBe(1);
  expect(hariKalenderSejak(new Date(2026, 11, 25, 0, 5), pagi)).toBe(0);
  expect(hariKalenderSejak(new Date(2026, 11, 18, 9, 0), pagi)).toBe(7);
  expect(hariKalenderSejak(null, pagi)).toBeNull();
});
