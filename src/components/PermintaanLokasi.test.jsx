import React from 'react';
import { render, screen, act } from '@testing-library/react';
import PermintaanLokasi from './PermintaanLokasi';

let mockPath = '/';
jest.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: mockPath }) }), { virtual: true });
jest.mock('../firebase/firebaseConfig', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({ doc: jest.fn(), setDoc: jest.fn(), increment: jest.fn() }));

const pasang = async (state) => {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: jest.fn() } });
  Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: () => Promise.resolve({ state }) } });
  render(<PermintaanLokasi />);
  await act(async () => { await Promise.resolve(); });
  act(() => { jest.advanceTimersByTime(3500); });
};

beforeEach(() => { jest.useFakeTimers(); localStorage.clear(); mockPath = '/'; });
afterEach(() => { jest.useRealTimers(); delete navigator.doNotTrack; });

test('belum pernah memilih: kartu muncul', async () => {
  await pasang('prompt');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('Do Not Track aktif: hitungan tidak pernah dikirim, jadi izin lokasi tidak perlu diminta', async () => {
  Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '1' });
  await pasang('prompt');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('pernah menekan "Boleh" tetapi izin peramban belum diberikan: ditanya lagi', async () => {
  localStorage.setItem('lokasi_pilihan_v2', 'ya');
  await pasang('prompt');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('sudah setuju dan izin sudah diberikan: tanpa kartu, lokasi langsung dibaca', async () => {
  localStorage.setItem('lokasi_pilihan_v2', 'ya');
  await pasang('granted');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalled();
});

test.each(['/voting/ev1', '/evoting/ev1/bilik-login', '/forgot-password', '/auth/action', '/login', '/admin/profil'])('tidak mengganggu halaman %s', async (path) => {
  mockPath = path;
  await pasang('prompt');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
