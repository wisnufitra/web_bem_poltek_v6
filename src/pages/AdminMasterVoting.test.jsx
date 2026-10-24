// Tes regresi: alur "Setujui & Buka Sistem" di /admin/manajemen-voting.
// Bug (2026-10-21): ConfirmDialog generik ikut terbuka di atas modal Delegasi KPU sehingga persetujuan mustahil.
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { getDoc } from 'firebase/firestore';
import AdminMasterVoting from './AdminMasterVoting';

const mockBatch = { set: jest.fn(), update: jest.fn(), commit: jest.fn().mockResolvedValue(undefined) };
const mockUpdateDoc = jest.fn().mockResolvedValue(undefined);
const mockDeleteDoc = jest.fn().mockResolvedValue(undefined);

// navigate harus STABIL (dibuat sekali di dalam factory): komponen memakainya sebagai dependency useEffect
jest.mock('react-router-dom', () => { const nav = jest.fn(); return { useNavigate: () => nav }; }, { virtual: true });
jest.mock('../firebase/firebaseConfig', () => ({ db: {}, auth: {} }));
jest.mock('firebase/auth', () => ({ onAuthStateChanged: (auth, cb) => { cb({ uid: 'master1' }); return () => {}; } }));
jest.mock('../utils/logActivity', () => ({ logActivity: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../layouts/AdminLayout', () => ({ useAdmin: () => ({ sysConfig: { activePeriod: '2025/2026' } }) }));

jest.mock('firebase/firestore', () => {
  const data = {
    pemilihan_requests: [{ id: 'req1', namaEvent: 'Pemira HIMA', ormawa: 'HIMA Elins', deskripsi: 'tes', fileSuratUrl: 'https://drive.example/x', diajukanPada: { toDate: () => new Date('2026-10-01') } }],
    pemilihan_events: [],
    users: [{ id: 'userAni', namaTampilan: 'Ani Wijaya', email: 'ani@example.com', role_global: 'mahasiswa' }],
  };
  return {
    collection: (db, name) => ({ __name: name }),
    query: (c) => c,
    orderBy: () => ({}),
    onSnapshot: (q, cb) => {
      const rows = data[q.__name] || [];
      cb({ docs: rows.map(({ id, ...rest }) => ({ id, data: () => rest })) });
      return () => {};
    },
    doc: (...args) => ({ id: args.length === 1 ? 'eventBaru' : args[args.length - 1], path: args.slice(1).join('/') }),
    getDoc: jest.fn().mockResolvedValue({ exists: () => true, data: () => ({ assignments: [], role_global: 'mahasiswa' }) }),
    setDoc: jest.fn(),
    serverTimestamp: () => 'TS',
    deleteDoc: (...a) => mockDeleteDoc(...a),
    updateDoc: (...a) => mockUpdateDoc(...a),
    writeBatch: () => mockBatch,
    increment: (n) => n,
    arrayUnion: (...a) => a,
    deleteField: () => 'DEL',
  };
});

// CRA menyetel resetMocks:true -> implementasi jest.fn() dikosongkan sebelum tiap tes, jadi dipasang ulang di sini.
beforeEach(() => {
  mockBatch.commit.mockResolvedValue(undefined);
  mockUpdateDoc.mockResolvedValue(undefined);
  mockDeleteDoc.mockResolvedValue(undefined);
  getDoc.mockResolvedValue({ exists: () => true, data: () => ({ assignments: [], role_global: 'mahasiswa' }) });
});

test('menyetujui pengajuan: hanya modal Delegasi KPU yang terbuka, lalu event dibuat + panitia ditugaskan', async () => {
  const { container } = render(<AdminMasterVoting />);

  fireEvent.click(screen.getByRole('button', { name: /Antrean Pengajuan/i }));
  fireEvent.click(await screen.findByRole('button', { name: /Setujui & Buka Sistem/i }));

  // modal yang benar terbuka...
  expect(await screen.findByText(/Delegasi Wewenang KPU/i)).toBeInTheDocument();
  // ...dan ConfirmDialog generik TIDAK ikut menutupinya (akar bug)
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  expect(container.querySelector('.cd-overlay')).toBeNull();
  expect(screen.queryByText('Konfirmasi Tindakan')).toBeNull();

  // pilih mahasiswa lalu sahkan
  fireEvent.change(screen.getByPlaceholderText(/Ketik nama mahasiswa atau email/i), { target: { value: 'Ani' } });
  fireEvent.click(await screen.findByText('Ani Wijaya'));
  fireEvent.click(screen.getByRole('button', { name: /Sahkan Penugasan/i }));

  // event v2 + dokumen hasil dibuat dalam satu batch
  await waitFor(() => expect(mockBatch.commit).toHaveBeenCalledTimes(1));
  const [, eventPayload] = mockBatch.set.mock.calls[0];
  expect(eventPayload).toMatchObject({ namaEvent: 'Pemira HIMA', votingModel: 'v2', pemilihUids: [], slotAktif: [] });
  expect(mockBatch.set.mock.calls[1][1]).toMatchObject({ total: 0, voteTimestamps: [] });

  // panitia ditugaskan (role_global + panitiaVotingEventIds)...
  await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalledTimes(2));
  const [, userPayload] = mockUpdateDoc.mock.calls[0];
  expect(userPayload.panitiaVotingEventIds).toContain('eventBaru');
  expect(userPayload.role_global).toBe('panitia');
  // ...dan pengajuan DITANDAI disetujui (tidak lagi dihapus, supaya pengaju bisa melihat hasilnya)
  expect(mockUpdateDoc.mock.calls[1][1]).toMatchObject({ status: 'disetujui', eventId: 'eventBaru' });
  expect(mockDeleteDoc).not.toHaveBeenCalled();
});

test('menolak pengajuan: modal alasan terbuka, pengajuan ditandai ditolak beserta alasannya', async () => {
  const { container } = render(<AdminMasterVoting />);
  fireEvent.click(screen.getByRole('button', { name: /Antrean Pengajuan/i }));
  fireEvent.click(await screen.findByRole('button', { name: /Tolak Pengajuan/i }));

  const alasan = await screen.findByPlaceholderText(/Alasan penolakan/i);
  // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
  expect(container.querySelector('.cd-overlay')).toBeNull(); // tidak ada dialog ganda
  fireEvent.change(alasan, { target: { value: 'Dokumen legalitas belum lengkap' } });
  fireEvent.click(screen.getByRole('button', { name: /Ya, Tolak/i }));

  await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalledTimes(1));
  expect(mockUpdateDoc.mock.calls[0][1]).toMatchObject({ status: 'ditolak', alasanPenolakan: 'Dokumen legalitas belum lengkap' });
  expect(mockDeleteDoc).not.toHaveBeenCalled();
});
