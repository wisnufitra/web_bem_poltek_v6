// Tes regresi halaman /pengumuman.
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { umumkanPengumumanDibaca } from '../utils/pengumumanFeed';
import Pengumuman from './Pengumuman';

jest.mock('react-router-dom', () => ({ Link: ({ children }) => <a href="/x">{children}</a> }), { virtual: true });
jest.mock('../firebase/firebaseConfig', () => ({ db: {}, auth: { currentUser: null } }));
jest.mock('firebase/auth', () => ({ onAuthStateChanged: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), query: jest.fn(), where: jest.fn(), orderBy: jest.fn(), limit: jest.fn(),
  doc: jest.fn(), onSnapshot: jest.fn(), getDoc: jest.fn(), updateDoc: jest.fn(), arrayUnion: jest.fn(),
}));

const { auth } = jest.requireMock('../firebase/firebaseConfig');
const DOCS = [
  ['a', { judul: 'Alfa', isi: 'isi alfa', kategori: 'info', targetType: 'mahasiswa', createdAt: new Date() }],
  ['b', { judul: 'Beta', isi: 'isi beta', kategori: 'info', targetType: 'mahasiswa', createdAt: new Date() }],
];
let authCb;

beforeEach(() => {
  auth.currentUser = { uid: 'u1' };
  onAuthStateChanged.mockImplementation((a, cb) => { authCb = cb; cb(auth.currentUser); return () => {}; });
  getDoc.mockResolvedValue({ exists: () => true, data: () => ({ role_global: 'mahasiswa', read_pengumuman_bem: [] }) });
  updateDoc.mockResolvedValue(undefined);
  onSnapshot.mockImplementation((q, next) => { next({ empty: false, docs: DOCS.map(([id, d]) => ({ id, data: () => d })) }); return () => {}; });
});

const tombolBelumDibaca = () => screen.getByRole('button', { name: /^Belum dibaca/ });

test('filter "Belum dibaca": kartu yang sedang dibuka tidak menghilang saat ditandai dibaca', async () => {
  render(<Pengumuman />);
  await screen.findByText('Alfa');
  fireEvent.click(tombolBelumDibaca());

  fireEvent.click(screen.getAllByRole('button', { name: /Baca Selengkapnya/i })[0]);
  expect(updateDoc).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(tombolBelumDibaca()).toHaveTextContent('1'));
  expect(screen.getByText('Alfa')).toBeInTheDocument();

  // Setelah ditutup, barulah ia keluar dari daftar "belum dibaca".
  fireEvent.click(screen.getByRole('button', { name: /Tutup/i }));
  expect(screen.queryByText('Alfa')).not.toBeInTheDocument();
  expect(screen.getByText('Beta')).toBeInTheDocument();
});

test('logout saat filter "Belum dibaca" aktif tidak meninggalkan filter tersembunyi', async () => {
  DOCS.forEach(([, d]) => { d.targetType = 'umum'; d.kategori = 'penting'; });
  render(<Pengumuman />);
  await screen.findByText('Alfa');
  fireEvent.click(tombolBelumDibaca());

  auth.currentUser = null;
  await act(async () => { await authCb(null); });
  // Tanpa filter aktif, pengumuman penting terbaru tampil lagi sebagai sorotan.
  expect(screen.getByRole('region', { name: /Sorotan/i })).toBeInTheDocument();
  DOCS.forEach(([, d]) => { d.targetType = 'mahasiswa'; d.kategori = 'info'; });
});

test('dibaca lewat lonceng notifikasi ikut menurunkan hitungan di halaman', async () => {
  render(<Pengumuman />);
  await screen.findByText('Alfa');
  expect(tombolBelumDibaca()).toHaveTextContent('2');
  act(() => umumkanPengumumanDibaca('a'));
  await waitFor(() => expect(tombolBelumDibaca()).toHaveTextContent('1'));
});
