import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { onSnapshot, getDoc, addDoc } from 'firebase/firestore';
import AdminPengumuman from './AdminPengumuman';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock('../../firebase/firebaseConfig', () => ({ db: {}, auth: { currentUser: { uid: 'm1' } } }));
jest.mock('../../utils/logActivity', () => ({ logActivity: jest.fn() }));
jest.mock('../../layouts/AdminLayout', () => {
  const nilai = { profil: { role_global: 'master' }, activeRole: null };
  return { useAdmin: () => nilai };
});
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), query: jest.fn(), orderBy: jest.fn(), where: jest.fn(), doc: jest.fn(),
  addDoc: jest.fn(), deleteDoc: jest.fn(), updateDoc: jest.fn(), onSnapshot: jest.fn(), getDoc: jest.fn(),
  serverTimestamp: jest.fn(), Timestamp: { fromDate: jest.fn() },
}));

const LAMA = { judul: 'Lama', isi: 'x', isPublished: true, targetType: 'mahasiswa', createdAt: new Date(2020, 0, 1), expiresAt: new Date(2020, 0, 2, 23, 59, 59) };

beforeEach(() => {
  getDoc.mockResolvedValue({ exists: () => false });
  onSnapshot.mockImplementation((q, next) => { next({ docs: [{ id: 'p1', data: () => LAMA }] }); return () => {}; });
});

const bukaForm = () => fireEvent.click(screen.getByRole('button', { name: /Tambah Pengumuman Baru/ }));
const pilihTemplate = (id) => fireEvent.change(screen.getByLabelText(/Mulai dari template/), { target: { value: id } });
const judul = () => screen.getByLabelText('Judul Pengumuman:');

test('template tidak menimpa tulisan sendiri tanpa konfirmasi', () => {
  render(<AdminPengumuman />);
  bukaForm();
  fireEvent.change(judul(), { target: { value: 'Judul buatan sendiri' } });
  pilihTemplate('layanan');
  expect(judul()).toHaveValue('Judul buatan sendiri');
  fireEvent.click(screen.getByRole('button', { name: 'Ya, Ganti' }));
  expect(judul()).toHaveValue('Ajukan Berkas dan Surat Lewat Website');
});

test('berpindah antar template yang belum diubah tidak perlu konfirmasi', () => {
  render(<AdminPengumuman />);
  bukaForm();
  pilihTemplate('layanan');
  pilihTemplate('repo');
  expect(judul()).toHaveValue('Punya Karya Ilmiah? Publikasikan di Repositori BEM');
});

test('pengumuman tidak bisa diterbitkan selama teks isian [..] belum dilengkapi', () => {
  render(<AdminPengumuman />);
  bukaForm();
  pilihTemplate('pinjam');
  fireEvent.click(screen.getByRole('button', { name: /Terbitkan Sekarang/ }));
  expect(screen.getByText(/bertanda \[ \.\.\. \] belum dilengkapi/)).toBeInTheDocument();
  expect(addDoc).not.toHaveBeenCalled();
});

test('template tahun baru memakai tahun yang sesuai dengan tanggal hari ini', () => {
  jest.useFakeTimers().setSystemTime(new Date(2027, 11, 20));
  try {
    render(<AdminPengumuman />);
    bukaForm();
    pilihTemplate('tahunbaru');
    expect(judul()).toHaveValue('Selamat Menyambut Tahun Baru 2028');
  } finally { jest.useRealTimers(); }
});

test('pengumuman terbit yang sudah lewat masa berlakunya tidak disebut "Aktif"', () => {
  render(<AdminPengumuman />);
  expect(screen.getByTitle('Klik untuk menjadikan draft')).toHaveTextContent('Terbit');
});
