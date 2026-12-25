// Kartu izin lokasi OPSIONAL untuk pengunjung publik. Hanya muncul sekali (pilihan diingat di peramban), tidak di halaman
// admin/login/e-voting. Bila disetujui, lokasi dibaca sekali dari peramban, diubah di perangkat menjadi "wilayah terdekat"
// (tabel lokal, tanpa layanan pihak ketiga) lalu hanya hitungan per wilayah yang dikirim. Koordinat TIDAK dikirim/disimpan.
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { catatHit, dntAktif, HALAMAN_TANPA_PELACAKAN } from '../utils/hitHarian';
import { wilayahTerdekat } from '../utils/wilayahIndonesia';
import InlineCss from './common/InlineCss';

// v2: nilai 'ya' dari v1 bisa tertulis otomatis (tanpa menekan "Boleh"), jadi TIDAK dipakai lagi dan dihapus.
const KUNCI = 'lokasi_pilihan_v2';
try { localStorage.removeItem('lokasi_pilihan_v1'); } catch { /* abaikan */ }
const ABAIKAN = new Set([...HALAMAN_TANPA_PELACAKAN, 'kebijakan-privasi']);
const baca = () => { try { return localStorage.getItem(KUNCI); } catch { return 'tidak'; } };
const ditolakBaru = () => { const v = baca() || ''; const t = v.startsWith('tidak:') ? Number(v.slice(6)) : 0; return Date.now() - t < 7 * 24 * 3600 * 1000; };
const simpan = (v) => { try { localStorage.setItem(KUNCI, v); } catch { /* abaikan */ } };

const css = `
  .pl-card { position: fixed; left: 16px; bottom: 16px; z-index: 1500; max-width: 360px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 16px 14px; box-shadow: 0 18px 40px rgba(15,23,42,.18); font-family: 'Inter', sans-serif; }
  .pl-top { display: flex; gap: 12px; align-items: flex-start; }
  .pl-ic { width: 38px; height: 38px; border-radius: 10px; background: #dbeafe; color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .pl-card h2 { margin: 0 0 4px; font-size: .95rem; color: #0f172a; } .pl-card p { margin: 0; font-size: .82rem; color: #475569; line-height: 1.5; }
  .pl-x { position: absolute; top: 8px; right: 8px; border: none; background: transparent; color: #94a3b8; cursor: pointer; padding: 6px; border-radius: 8px; }
  .pl-x:hover { color: #0f172a; background: #f1f5f9; }
  .pl-act { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
  .pl-btn { min-height: 40px; padding: 0 14px; border-radius: 10px; font: inherit; font-weight: 700; font-size: .85rem; cursor: pointer; border: 1px solid #e2e8f0; background: #fff; color: #334155; }
  .pl-btn.pri { background: #0f172a; border-color: #0f172a; color: #fff; }
  .pl-btn:focus-visible, .pl-x:focus-visible { outline: 3px solid #2563eb66; outline-offset: 2px; }
  @media (max-width: 480px) { .pl-card { left: 10px; right: 10px; bottom: 10px; max-width: none; } }
`;

const PermintaanLokasi = () => {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [tampil, setTampil] = useState(false);
  const bagian = pathname.split('/').filter(Boolean)[0] || 'beranda';
  const layak = !ABAIKAN.has(bagian);

  // Setiap halaman dimuat: periksa status izin lokasi peramban.
  // Persetujuan untuk STATISTIK hanya sah bila pengunjung menekan "Boleh" di kartu ini (disimpan 'ya'). Izin peramban saja
  // (mis. diberikan untuk fitur lain seperti e-voting) TIDAK dipakai untuk mengirim hitungan.
  //  - izin ada + sudah setuju di kartu -> hitungan wilayah dikirim diam-diam (tanpa pop-up)
  //  - belum setuju / izin belum diberikan -> tampilkan kartu (kecuali ditolak kurang dari 7 hari lalu)
  //  - Do Not Track aktif               -> tidak ditanya sama sekali (hitungannya memang tidak dikirim)
  //  - diblokir peramban                -> tidak mengganggu lagi
  useEffect(() => {
    if (!layak || dntAktif() || !('geolocation' in navigator)) return undefined;
    let timer; let status = null; let batal = false;
    const tampilkanBila = () => { if (!ditolakBaru()) timer = setTimeout(() => setTampil(true), 3000); };
    if (!navigator.permissions?.query) { if (!baca()) tampilkanBila(); return () => clearTimeout(timer); }
    navigator.permissions.query({ name: 'geolocation' }).then((p) => {
      if (batal) return;
      status = p;
      const periksa = () => {
        if (p.state === 'denied') return;
        if (baca() === 'ya' && p.state === 'granted') kirim(); else tampilkanBila();
      };
      periksa();
      p.onchange = () => { if (p.state === 'granted' && baca() === 'ya') kirim(); };
    }).catch(() => { if (!baca()) tampilkanBila(); });
    return () => { batal = true; clearTimeout(timer); if (status) status.onchange = null; };
  }, [layak]); // eslint-disable-line react-hooks/exhaustive-deps

  const kirim = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => { const w = wilayahTerdekat(pos.coords.latitude, pos.coords.longitude); catatHit('lokasi', w.id); },
      () => {}, { maximumAge: 6 * 3600 * 1000, timeout: 10000, enableHighAccuracy: false });
  };

  if (!tampil || !layak) return null;
  const jawab = (ya) => { simpan(ya ? 'ya' : `tidak:${Date.now()}`); setTampil(false); if (ya) kirim(); };

  return (
    <aside className="pl-card" role="dialog" aria-label={t('lokasi.title')}>
      <InlineCss css={css} />
      <button type="button" className="pl-x" onClick={() => jawab(false)} aria-label={t('lokasi.no')}><X size={16} aria-hidden="true" /></button>
      <div className="pl-top">
        <div className="pl-ic"><MapPin size={20} aria-hidden="true" /></div>
        <div><h2>{t('lokasi.title')}</h2><p>{t('lokasi.body')}</p></div>
      </div>
      <div className="pl-act">
        <button type="button" className="pl-btn pri" onClick={() => jawab(true)}>{t('lokasi.yes')}</button>
        <button type="button" className="pl-btn" onClick={() => jawab(false)}>{t('lokasi.no')}</button>
      </div>
    </aside>
  );
};

export default PermintaanLokasi;
