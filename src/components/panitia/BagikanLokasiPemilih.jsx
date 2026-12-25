// Kartu opsional di Bilik Suara (pemilih online): pemilih boleh membagikan lokasi perkiraan untuk pengawasan panitia.
// Disimpan terpisah dari suara (pemilihan_events/{id}/lokasi/{uid}), tanpa pilihan kandidat, koordinat dibulatkan ~1 km.
import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { MapPin, CheckCircle2, Loader2 } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { wilayahTerdekat, jarakKm, KAMPUS, bulatkanKoordinat } from '../../utils/wilayahIndonesia';
import InlineCss from '../common/InlineCss';

const css = `
  .bl-card { display: flex; gap: 14px; align-items: flex-start; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; margin: 12px 0; font-family: 'Inter', sans-serif; }
  .bl-card.ok { background: #f0fdf4; border-color: #bbf7d0; }
  .bl-ic { width: 38px; height: 38px; border-radius: 10px; background: #dbeafe; color: #2563eb; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .bl-card.ok .bl-ic { background: #dcfce7; color: #16a34a; }
  .bl-card h3 { margin: 0 0 3px; font-size: .95rem; color: #0f172a; } .bl-card p { margin: 0; font-size: .82rem; color: #475569; line-height: 1.5; }
  .bl-btn { margin-top: 10px; min-height: 40px; padding: 0 16px; border: none; border-radius: 10px; background: #0f172a; color: #fff; font: inherit; font-weight: 700; font-size: .85rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }
  .bl-btn:disabled { opacity: .6; cursor: default; } .bl-btn:focus-visible { outline: 3px solid #2563eb66; outline-offset: 2px; }
  .bl-err { color: #b91c1c; margin-top: 8px !important; }
  .bl-btn .spin { animation: bl-spin 1s linear infinite; } @keyframes bl-spin { to { transform: rotate(360deg); } }
`;

const BagikanLokasiPemilih = ({ eventId, uid }) => {
  const [status, setStatus] = useState('cek'); // cek | belum | proses | sudah
  const [pesan, setPesan] = useState('');
  const [wilayah, setWilayah] = useState('');

  useEffect(() => {
    let batal = false;
    if (!eventId || !uid) return undefined;
    getDoc(doc(db, 'pemilihan_events', eventId, 'lokasi', uid))
      .then((s) => { if (!batal) { setStatus(s.exists() ? 'sudah' : 'belum'); if (s.exists()) setWilayah(s.data().wilayah || ''); } })
      .catch(() => { if (!batal) setStatus('belum'); }); // gagal baca: tawarkan lagi (menimpa dokumen sendiri tidak masalah)
    return () => { batal = true; };
  }, [eventId, uid]);

  const bagikan = () => {
    if (!('geolocation' in navigator)) { setPesan('Peramban Anda tidak mendukung lokasi.'); return; }
    setStatus('proses'); setPesan('');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const lat = bulatkanKoordinat(pos.coords.latitude), lng = bulatkanKoordinat(pos.coords.longitude);
        const w = wilayahTerdekat(lat, lng);
        await setDoc(doc(db, 'pemilihan_events', eventId, 'lokasi', uid), {
          uid, lat, lng, akurasi: Math.round(pos.coords.accuracy || 0), wilayah: w.nama, wilayahId: w.id,
          jarakKampusKm: Math.round(jarakKm({ lat, lng }, KAMPUS) * 10) / 10, at: serverTimestamp(),
        });
        setWilayah(w.nama); setStatus('sudah');
      } catch { setStatus('belum'); setPesan('Lokasi tidak dapat disimpan. Anda tetap dapat memilih seperti biasa.'); }
    }, (err) => {
      setStatus('belum');
      setPesan(err.code === 1 ? 'Izin lokasi ditolak. Tidak apa-apa, Anda tetap dapat memilih seperti biasa.' : 'Lokasi tidak tersedia saat ini. Anda tetap dapat memilih seperti biasa.');
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60 * 1000 });
  };

  if (status === 'cek') return null;
  return (
    <div className={`bl-card${status === 'sudah' ? ' ok' : ''}`}>
      <InlineCss css={css} />
      <div className="bl-ic">{status === 'sudah' ? <CheckCircle2 size={20} aria-hidden="true" /> : <MapPin size={20} aria-hidden="true" />}</div>
      <div>
        {status === 'sudah' ? (
          <><h3>Lokasi terkirim</h3><p>Perkiraan wilayah Anda: <strong>{wilayah}</strong>. Terima kasih, ini membantu panitia mengawasi pemilihan.</p></>
        ) : (
          <>
            <h3>Bagikan lokasi untuk pengawasan (opsional)</h3>
            <p>Panitia dapat melihat perkiraan wilayah Anda (koordinat dibulatkan ±1 km) untuk memastikan pemilihan berjalan wajar. Lokasi tidak dihubungkan dengan pilihan Anda dan tidak memengaruhi hak suara.</p>
            <button type="button" className="bl-btn" onClick={bagikan} disabled={status === 'proses'}>
              {status === 'proses' ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />} {status === 'proses' ? 'Membaca lokasi…' : 'Bagikan lokasi saya'}
            </button>
            {pesan && <p className="bl-err" role="status">{pesan}</p>}
          </>
        )}
      </div>
    </div>
  );
};

export default BagikanLokasiPemilih;
