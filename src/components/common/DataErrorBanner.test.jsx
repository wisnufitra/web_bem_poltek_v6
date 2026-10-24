import React from 'react';
import { render, screen, act } from '@testing-library/react';
import DataErrorBanner from './DataErrorBanner';
import { reportSnapshotError, describeDataError } from '../../utils/snapshotError';

let authCallback;
jest.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: '/x' }) }), { virtual: true });
jest.mock('../../firebase/firebaseConfig', () => ({ auth: {} }));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (auth, cb) => { authCallback = cb; return () => {}; },
}));

beforeEach(() => { jest.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { jest.restoreAllMocks(); });

test('menampilkan pesan yang bisa dipahami saat listener gagal karena koneksi', () => {
  render(<DataErrorBanner />);
  expect(screen.queryByTestId('data-error-banner')).toBeNull();
  act(() => reportSnapshotError({ code: 'unavailable', message: 'x' }, 'uji'));
  expect(screen.getByTestId('data-error-banner')).toHaveTextContent('Koneksi ke server data bermasalah');
  expect(screen.getByRole('button', { name: 'Muat ulang' })).toBeInTheDocument();
});

test('kuota habis (Spark) dijelaskan terpisah', () => {
  render(<DataErrorBanner />);
  act(() => reportSnapshotError({ code: 'resource-exhausted' }, 'uji'));
  expect(screen.getByTestId('data-error-banner')).toHaveTextContent('Kuota harian');
});

test('permission-denied tepat setelah logout diabaikan (sisa listener), setelahnya ditampilkan', () => {
  render(<DataErrorBanner />);
  act(() => { authCallback({ uid: 'u1' }); authCallback(null); });
  act(() => reportSnapshotError({ code: 'permission-denied' }, 'uji'));
  expect(screen.queryByTestId('data-error-banner')).toBeNull();
  // kode lain tetap tampil walau baru logout
  act(() => reportSnapshotError({ code: 'unavailable' }, 'uji'));
  expect(screen.getByTestId('data-error-banner')).toBeInTheDocument();
});

test('kode tak dikenal tidak memunculkan banner, hanya dicatat', () => {
  render(<DataErrorBanner />);
  act(() => reportSnapshotError({ code: 'aneh' }, 'uji'));
  expect(screen.queryByTestId('data-error-banner')).toBeNull();
  expect(console.error).toHaveBeenCalled();
  expect(describeDataError('aneh')).toBeNull();
});
