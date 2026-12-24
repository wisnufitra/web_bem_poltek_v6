/* eslint-disable testing-library/no-node-access, testing-library/no-container -- memeriksa kerangka pemuatan (elemen dekoratif tanpa peran) dan fokus */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { I18nProvider } from '../i18n/I18nProvider';
import { EventModal, MyWorksPanel, ActivityPanel, StatWidget, ContentPanel } from './AdminDashboardParts';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...rest }) => <a href={to} {...rest}>{children}</a> }), { virtual: true });
jest.mock('../firebase/firebaseConfig', () => ({ db: {}, auth: {} }));

const wrap = (ui) => render(<I18nProvider initialLang="id">{ui}</I18nProvider>);

describe('dasbor admin: komponen', () => {
  test('jendela agenda: peran dialog, fokus ke tombol tutup, Esc menutup', () => {
    const onClose = jest.fn();
    wrap(<EventModal event={{ namaKegiatan: 'LDK 2026', dateDisplay: '12 Agu', lokasi: 'Aula' }} onClose={onClose} orgName="BEM" />);
    const dlg = screen.getByRole('dialog');
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('heading', { name: 'LDK 2026' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /tutup|close/i }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('karya saya: kosong menampilkan ajakan unggah, ada karya menampilkan hitungan per status', () => {
    const { unmount } = wrap(<MyWorksPanel counts={{}} total={0} loading={false} />);
    expect(screen.getByText('Unggah karya')).toBeTruthy();
    unmount();
    wrap(<MyWorksPanel counts={{ approved: 3, pending: 1 }} total={4} loading={false} />);
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('Terbit')).toBeTruthy();
  });

  test('statistik: kerangka saat memuat, angka setelahnya', () => {
    const Ikon = () => <svg />;
    const { container, rerender } = wrap(<StatWidget title="T" value={7} icon={Ikon} color="#000" loading />);
    expect(screen.queryByText('7')).toBeNull();
    expect(container.querySelector('.stat-skel')).toBeTruthy();
    rerender(<I18nProvider initialLang="id"><StatWidget title="T" value={7} icon={Ikon} color="#000" /></I18nProvider>);
    expect(screen.getByText('7')).toBeTruthy();
  });

  test('aktivitas & konten: kosong/galat tidak memecah tampilan, angka konten hanya bila ada', () => {
    const { unmount } = wrap(<ActivityPanel items={[]} error />);
    expect(screen.getByText('Riwayat belum dapat dimuat.')).toBeTruthy();
    unmount();
    wrap(<ContentPanel counts={{ beritaCount: 26, dokumenCount: null }} />);
    expect(screen.getByText('26 berita')).toBeTruthy();
    expect(screen.queryByText(/dokumen$/)).toBeNull();
  });
});
