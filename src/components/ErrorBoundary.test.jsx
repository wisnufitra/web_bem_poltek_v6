import React from 'react';
import { render, screen } from '@testing-library/react';
import ErrorBoundary, { isChunkLoadError } from './ErrorBoundary';

const Boom = ({ error }) => { throw error; };

let reloadSpy;
const realLocation = window.location;
beforeEach(() => {
  sessionStorage.clear();
  reloadSpy = jest.fn();
  delete window.location;
  window.location = { ...realLocation, reload: reloadSpy };
  jest.spyOn(console, 'error').mockImplementation(() => {}); // React mencetak error boundary ke console
});
afterEach(() => {
  window.location = realLocation;
  console.error.mockRestore();
});

test('error render biasa -> layar pemulihan tampil (bukan layar putih), tanpa reload otomatis', () => {
  render(<ErrorBoundary><Boom error={new Error('kaboom')} /></ErrorBoundary>);
  expect(screen.getByTestId('error-boundary')).toBeInTheDocument();
  expect(screen.getByText('Terjadi kesalahan pada halaman ini')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Muat Ulang Halaman' })).toBeInTheDocument();
  expect(reloadSpy).not.toHaveBeenCalled();
});

test('ChunkLoadError (deploy baru) -> reload otomatis SEKALI saja, tidak loop', () => {
  const chunkError = Object.assign(new Error('Loading chunk 123 failed.'), { name: 'ChunkLoadError' });
  const { unmount } = render(<ErrorBoundary><Boom error={chunkError} /></ErrorBoundary>);
  expect(reloadSpy).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Versi terbaru situs tersedia')).toBeInTheDocument();
  unmount();

  // reload kedua (masalah berlanjut) tidak boleh memicu reload lagi -> layar pemulihan saja
  render(<ErrorBoundary><Boom error={chunkError} /></ErrorBoundary>);
  expect(reloadSpy).toHaveBeenCalledTimes(1);
});

test('pindah halaman (resetKey berubah) membuka kembali konten yang sehat', () => {
  let shouldThrow = true;
  const Child = () => { if (shouldThrow) throw new Error('rusak'); return <p>halaman sehat</p>; };
  const { rerender } = render(<ErrorBoundary resetKey="/a"><Child /></ErrorBoundary>);
  expect(screen.getByTestId('error-boundary')).toBeInTheDocument();
  shouldThrow = false;
  rerender(<ErrorBoundary resetKey="/b"><Child /></ErrorBoundary>);
  expect(screen.getByText('halaman sehat')).toBeInTheDocument();
});

test('isChunkLoadError mengenali pesan chunk dari webpack & Vite', () => {
  expect(isChunkLoadError({ name: 'ChunkLoadError', message: 'x' })).toBe(true);
  expect(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /a.js'))).toBe(true);
  // Vite: berkas CSS halaman lama sudah tidak ada setelah deploy baru
  expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/Struktur-abc.css'))).toBe(true);
  expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
});
