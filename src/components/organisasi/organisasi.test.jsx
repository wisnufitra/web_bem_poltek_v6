/* eslint-disable testing-library/no-node-access, testing-library/no-container --
   Uji struktur kelas (jumlah tag/ikon, urutan, inisial) memang memeriksa DOM langsung; peran aksesibelnya diuji terpisah di bawah. */
import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import OrgCard from './OrgCard';
import CategoryTabs from './CategoryTabs';
import OrgFilters from './OrgFilters';
import { ContactSection, JoinSection, AchievementsSection, VisionSection } from './ProfilSections';
import { buildDirectoryEntries, buildOrgView, DEFAULT_FILTERS } from '../../utils/orgDirectory';

jest.mock('react-router-dom', () => ({ Link: ({ to, children, ...rest }) => <a href={to} {...rest}>{children}</a> }), { virtual: true });

const NOW = new Date('2026-11-02T10:00:00');
const FULL = {
  id: 'robot', nama: 'UKM Robotika', kategori: 'UKM', deskripsi: 'Klub robot', tagline: 'Merakit masa depan', tahunBerdiri: 2015,
  tags: ['robot', 'teknologi', 'kampus', 'lomba'], email: 'robot@poltek.ac.id', whatsapp: '081234567890', alamat: 'Gedung B lantai 2',
  sosial: { instagram: '@ukmrobot', tiktok: 'ukmrobot', youtube: 'ukmrobot', facebook: 'ukmrobot' },
  visi: 'Visi besar', misi: ['Misi satu', 'Misi dua'],
  prestasi: [{ judul: 'Juara 2', tahun: 2021, tingkat: 'Nasional' }, { judul: 'Juara 1', tahun: 2024, tingkat: 'Kampus' }],
  rekrutmen: { buka: true, judul: 'Rekrut Anggota', deskripsi: 'Ayo gabung', tautan: 'https://forms.example/x', batas: '2026-12-31' },
};
const LEGACY = { id: 'hima-lama', nama: 'Himpunan Lama', kategori: 'HIMA', deskripsi: 'Deskripsi lama', logo: '', sosmed: 'https://instagram.com/hima' };

describe('OrgCard', () => {
  test('dokumen lengkap: nama, lencana, maksimal 3 tag dan 3 ikon sosial berlabel, tautan profil', () => {
    const [entry] = buildDirectoryEntries([FULL], NOW);
    render(<OrgCard entry={entry} />);
    expect(screen.getByRole('heading', { name: 'UKM Robotika' })).toBeTruthy();
    expect(screen.getByText('Pendaftaran dibuka')).toBeTruthy();
    expect(screen.getByText('Unit Kegiatan Mahasiswa')).toBeTruthy();
    expect(screen.getByText('Sejak 2015')).toBeTruthy();
    expect(screen.getByText('Merakit masa depan')).toBeTruthy();
    expect(screen.queryByText('Klub robot')).toBeNull(); // tagline menggantikan deskripsi
    expect(screen.getAllByRole('listitem').filter((li) => li.className === 'org-tag')).toHaveLength(3);
    const social = screen.getAllByRole('link').filter((a) => a.className === 'org-social-link');
    expect(social).toHaveLength(3);
    social.forEach((a) => { expect(a.getAttribute('aria-label')).toMatch(/UKM Robotika/); expect(a.getAttribute('rel')).toContain('noopener'); });
    const profile = screen.getByRole('link', { name: 'Lihat profil UKM Robotika' });
    expect(profile.getAttribute('href')).toBe('/organisasi/robot');
  });

  test('dokumen lama minimal: tanpa lencana pendaftaran/tahun/tag, logo jatuh ke inisial, deskripsi tampil', () => {
    const [entry] = buildDirectoryEntries([LEGACY], NOW);
    const { container } = render(<OrgCard entry={entry} />);
    expect(screen.queryByText('Pendaftaran dibuka')).toBeNull();
    expect(screen.queryByText(/Sejak/)).toBeNull();
    expect(container.querySelector('.org-tags')).toBeNull();
    expect(container.querySelector('.org-logo-initials').textContent).toBe('HL');
    expect(screen.getByText('Deskripsi lama')).toBeTruthy();
    expect(container.querySelectorAll('.org-social-link')).toHaveLength(1);
  });
});

describe('CategoryTabs', () => {
  const counts = { ALL: 3, BEM: 1, DPM: 0, MM: 0, HIMA: 0, UKM: 2 };
  test('enam tab (Semua + 5 kategori), kategori kosong redup tetapi tetap bisa dipilih, aria benar', () => {
    const onChange = jest.fn();
    render(<CategoryTabs value="UKM" counts={counts} onChange={onChange} panelId="panel" />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(6);
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain('UKM');
    expect(tabs.filter((t) => t.className.includes('is-empty'))).toHaveLength(3);
    expect(tabs.filter((t) => t.getAttribute('tabindex') === '0')).toHaveLength(1);
    fireEvent.click(screen.getByRole('tab', { name: /DPM/ }));
    expect(onChange).toHaveBeenCalledWith('DPM');
  });

  test('panah kanan memindahkan fokus tanpa memilih; End ke tab terakhir', () => {
    const onChange = jest.fn();
    render(<CategoryTabs value="ALL" counts={counts} onChange={onChange} panelId="panel" />);
    const all = screen.getByRole('tab', { name: /Semua/ });
    all.focus();
    fireEvent.keyDown(all, { key: 'ArrowRight' });
    expect(document.activeElement.id).toBe('do-tab-BEM');
    fireEvent.keyDown(document.activeElement, { key: 'End' });
    expect(document.activeElement.id).toBe('do-tab-UKM');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('OrgFilters', () => {
  const base = { qValue: '', onQ: jest.fn(), filters: DEFAULT_FILTERS, onChange: jest.fn(), tags: ['robot'], showReset: false, onReset: jest.fn(), resultsText: 'Organisasi ditampilkan: 1 dari 1' };
  test('kontrol dasar, hasil diumumkan (aria-live), reset hanya saat ada filter', () => {
    const onChange = jest.fn();
    const { rerender } = render(<OrgFilters {...base} onChange={onChange} />);
    expect(screen.getByRole('textbox', { name: 'Cari organisasi' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Organisasi ditampilkan: 1 dari 1');
    expect(screen.queryByRole('button', { name: /Atur ulang filter/ })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Pendaftaran anggota dibuka' }));
    expect(onChange).toHaveBeenCalledWith({ buka: true });
    fireEvent.click(screen.getByRole('button', { name: '#robot' }));
    expect(onChange).toHaveBeenLastCalledWith({ tag: 'robot' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Urutkan' }), { target: { value: 'buka' } });
    expect(onChange).toHaveBeenLastCalledWith({ urut: 'buka' });
    rerender(<OrgFilters {...base} onChange={onChange} showReset filters={{ ...DEFAULT_FILTERS, tag: 'robot' }} />);
    expect(screen.getByRole('button', { name: /Atur ulang filter/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: '#robot' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Bagian profil', () => {
  test('Kontak: alamat + peta, e-mail, WhatsApp, sosial; tanpa bagian kosong', () => {
    const view = buildOrgView(FULL, NOW);
    render(<ContactSection view={view} nama="UKM Robotika" />);
    expect(screen.getByText('Gedung B lantai 2')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'robot@poltek.ac.id' }).getAttribute('href')).toBe('mailto:robot@poltek.ac.id');
    expect(screen.getByRole('link', { name: '081234567890' }).getAttribute('href')).toBe('https://wa.me/6281234567890');
    expect(screen.queryByText('Pembina')).toBeNull();
    expect(screen.queryByText('Jadwal Kegiatan')).toBeNull();
    expect(within(screen.getByRole('heading', { name: 'Media Sosial' }).parentElement).getAllByRole('link')).toHaveLength(4);
  });

  test('Pendaftaran: judul, batas tanggal, tombol tautan aman', () => {
    render(<JoinSection view={buildOrgView(FULL, NOW)} />);
    expect(screen.getByRole('heading', { name: 'Rekrut Anggota' })).toBeTruthy();
    expect(screen.getByText(/Batas pendaftaran: 31 Desember 2026/)).toBeTruthy();
    const cta = screen.getByRole('link', { name: /Daftar Sekarang/ });
    expect(cta.getAttribute('href')).toBe('https://forms.example/x');
    expect(cta.getAttribute('rel')).toContain('noopener');
  });

  test('Prestasi urut tahun menurun dengan lencana tingkat; Visi & Misi bernomor', () => {
    const view = buildOrgView(FULL, NOW);
    const { container } = render(<><AchievementsSection view={view} /><VisionSection view={view} /></>);
    const titles = Array.from(container.querySelectorAll('.po-tl-title')).map((n) => n.textContent);
    expect(titles).toEqual(['Juara 1', 'Juara 2']);
    expect(screen.getByText('Kampus')).toBeTruthy();
    expect(screen.getByText('Nasional')).toBeTruthy();
    expect(container.querySelectorAll('.po-mission li')).toHaveLength(2);
    expect(container.querySelector('.po-vm--two')).toBeTruthy();
  });
});
