// Menghitung kunjungan halaman PUBLIK secara anonim (tanpa cookie/identitas): satu "sesi" per hari per peramban dan
// satu hit per bagian situs (segmen pertama URL) per sesi. Halaman admin/login tidak dihitung. Lihat utils/hitHarian.ts.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { catatHit } from '../utils/hitHarian';
import { jenisPerangkat, jenisPeramban, idWilayah, sumberKunjungan, bahasaPeramban } from '../utils/profilPengunjung';

const ABAIKAN = new Set(['admin', 'login', 'register', 'lupa-password', 'panitia', 'bilik-suara']);

const PelacakKunjungan = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const bagian = pathname.split('/').filter(Boolean)[0] || 'beranda';
    if (ABAIKAN.has(bagian)) return;
    catatHit('sesi', 'semua');
    try { // profil kasar & anonim, sekali per sesi per hari (lihat utils/profilPengunjung.ts)
      const ua = navigator.userAgent || '';
      const utm = new URLSearchParams(window.location.search).get('utm_source') || '';
      catatHit('perangkat', jenisPerangkat(ua, window.innerWidth));
      catatHit('peramban', jenisPeramban(ua));
      catatHit('wilayah', idWilayah(Intl.DateTimeFormat().resolvedOptions().timeZone || ''));
      catatHit('bahasa', bahasaPeramban(navigator.language));
      catatHit('sumber', sumberKunjungan(document.referrer, window.location.hostname, utm));
    } catch { /* abaikan */ }
    catatHit('halaman', bagian);
  }, [pathname]);
  return null;
};

export default PelacakKunjungan;
