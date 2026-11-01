import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { dictionaries } from './dictionaries';
import { I18nProvider, useI18n } from './I18nProvider';
import { DEFAULT_LANG, LANG_STORAGE_KEY, interpolate, normalizeLang, translate, formatDate } from './translate';
import LanguageSwitcher from '../components/LanguageSwitcher';

const placeholders = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(',');

describe('kamus dwibahasa: kelengkapan', () => {
  const idKeys = Object.keys(dictionaries.id).sort();
  const enKeys = Object.keys(dictionaries.en).sort();

  test('kunci bahasa Indonesia dan Inggris identik (tidak ada terjemahan yang tertinggal)', () => {
    const hanyaId = idKeys.filter((k) => !enKeys.includes(k));
    const hanyaEn = enKeys.filter((k) => !idKeys.includes(k));
    expect({ hanyaId, hanyaEn }).toEqual({ hanyaId: [], hanyaEn: [] });
  });

  test('tidak ada nilai kosong di kedua bahasa', () => {
    ['id', 'en'].forEach((l) => Object.entries(dictionaries[l]).forEach(([k, v]) => expect([l, k, typeof v === 'string' && v.trim().length > 0]).toEqual([l, k, true])));
  });

  test('penanda {nilai} sama persis di kedua bahasa', () => {
    idKeys.forEach((k) => expect([k, placeholders(dictionaries.en[k])]).toEqual([k, placeholders(dictionaries.id[k])]));
  });

  test('setiap modul terdaftar di dua bahasa, dan tidak ada kunci yang saling menimpa antarmodul', () => {
    // dictionaries.js memakai spread: kunci kembar antarmodul akan diam-diam menimpa. Modul dibaca otomatis dari berkas pendaftarannya.
    const fs = require('fs');
    const src = fs.readFileSync(require('path').join(__dirname, 'dictionaries.js'), 'utf8');
    const idMods = [...src.matchAll(/locales\/id\/(\w+)'/g)].map((m) => m[1]).sort();
    const enMods = [...src.matchAll(/locales\/en\/(\w+)'/g)].map((m) => m[1]).sort();
    expect(idMods.length).toBeGreaterThan(0);
    expect(enMods).toEqual(idMods);
    const total = (lang) => idMods.reduce((n, m) => n + Object.keys(require('./locales/' + lang + '/' + m).default).length, 0);
    expect(idKeys.length).toBe(total('id'));
    expect(enKeys.length).toBe(total('en'));
  });
});

describe('translate', () => {
  test('mengikuti bahasa yang dipilih, jatuh ke Indonesia bila kunci Inggris tidak ada, dan ke kunci bila tidak dikenal', () => {
    const d = { id: { a: 'Halo', b: 'Hanya Indonesia' }, en: { a: 'Hello' } };
    expect(translate(d, 'en', 'a')).toBe('Hello');
    expect(translate(d, 'id', 'a')).toBe('Halo');
    expect(translate(d, 'en', 'b')).toBe('Hanya Indonesia');
    expect(translate(d, 'en', 'tidak.ada')).toBe('tidak.ada');
  });

  test('interpolasi mengganti {nilai} dan membiarkan yang tak diberi nilai', () => {
    expect(interpolate('Halo {nama}, ada {n} pesan', { nama: 'Budi', n: 3 })).toBe('Halo Budi, ada 3 pesan');
    expect(interpolate('Halo {nama}', {})).toBe('Halo {nama}');
    expect(interpolate('Halo {nama}', null)).toBe('Halo {nama}');
  });

  test('normalizeLang menolak bahasa tak didukung', () => {
    expect(normalizeLang('en-GB')).toBe('en');
    expect(normalizeLang('ID')).toBe('id');
    expect(normalizeLang('fr')).toBe(DEFAULT_LANG);
    expect(normalizeLang(undefined)).toBe(DEFAULT_LANG);
  });

  test('format tanggal mengikuti bahasa, dan menerima Timestamp Firestore atau detik', () => {
    const iso = '2026-11-03T10:00:00Z';
    expect(formatDate(iso, 'id')).toMatch(/November/);
    expect(formatDate(iso, 'en')).toMatch(/November/);
    expect(formatDate({ toDate: () => new Date(iso) }, 'en')).toMatch(/2026/);
    expect(formatDate({ seconds: 1793700000 }, 'id')).toMatch(/\d{4}/);
    expect(formatDate(null, 'id')).toBe('');
    expect(formatDate('bukan tanggal', 'id')).toBe('');
  });
});

describe('penyedia bahasa dan pengalih', () => {
  const Probe = () => { const { t, lang } = useI18n(); return <p data-testid="p" data-lang={lang}>{t('nav.home')}</p>; };
  beforeEach(() => { localStorage.clear(); document.documentElement.lang = 'id'; });

  test('bawaan Indonesia, dan tanpa penyedia pun tetap Indonesia', () => {
    render(<Probe />);
    expect(screen.getByTestId('p')).toHaveTextContent('Beranda');
  });

  test('tombol EN mengganti teks, menyimpan pilihan, dan memperbarui atribut lang dokumen', () => {
    render(<I18nProvider><LanguageSwitcher /><Probe /></I18nProvider>);
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByTestId('p')).toHaveTextContent('Home');
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  test('pilihan tersimpan dipakai saat dimuat ulang; nilai rusak kembali ke Indonesia', () => {
    localStorage.setItem(LANG_STORAGE_KEY, 'en');
    const { unmount } = render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByTestId('p')).toHaveTextContent('Home');
    unmount();
    localStorage.setItem(LANG_STORAGE_KEY, 'xx');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByTestId('p')).toHaveTextContent('Beranda');
  });
});
