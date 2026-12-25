// Panel pengawasan lokasi pemilih (Panitia / Master): siapa saja yang membagikan lokasi, sebarannya, dan jaraknya dari kampus.
// Data opsional dari pemilih sendiri; yang tidak membagikan lokasi BUKAN tanda kecurangan.
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { MapPin, FileDown } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { reportSnapshotError } from '../../utils/snapshotError';
import { KAMPUS, wilayahTerdekat } from '../../utils/wilayahIndonesia';
import { BarHorizontal, Kosong, nf, pct, unduhCsv, WARNA } from '../admin/MonitorKit';

const PetaLokasi = lazy(() => import('../admin/PetaLokasi'));
const BATAS_KAMPUS_KM = 3; // perkiraan "di sekitar kampus" (koordinat sudah dibulatkan ~1 km)

const PanitiaLokasiPemilih = ({ event }) => {
  const [lokasi, setLokasi] = useState([]);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    if (!event?.id) return undefined;
    return onSnapshot(collection(db, 'pemilihan_events', event.id, 'lokasi'),
      (s) => { setLokasi(s.docs.map((d) => ({ id: d.id, ...d.data() }))); setGalat(''); },
      (e) => { reportSnapshotError(e, 'components/panitia/PanitiaLokasiPemilih'); setGalat('Tidak dapat memuat data lokasi.'); });
  }, [event?.id]);

  const dpt = useMemo(() => new Map((Array.isArray(event?.pemilih) ? event.pemilih : []).filter((p) => p?.uid).map((p) => [p.uid, p])), [event]);
  const baris = useMemo(() => lokasi.map((l) => ({
    ...l, nama: dpt.get(l.id)?.nama || l.id, nim: dpt.get(l.id)?.nim || '-', prodi: dpt.get(l.id)?.prodi || '-',
    sudahMemilih: !!event?.pemilihInfo?.[l.id]?.telahMemilih, waktu: l.at?.toDate ? l.at.toDate() : null,
    dekat: Number(l.jarakKampusKm) <= BATAS_KAMPUS_KM,
  })).sort((a, b) => (b.waktu?.getTime() || 0) - (a.waktu?.getTime() || 0)), [lokasi, dpt, event]);

  const perWilayah = useMemo(() => {
    const m = new Map(); baris.forEach((b) => m.set(b.wilayah, (m.get(b.wilayah) || 0) + 1));
    return [...m.entries()].map(([nama, jumlah]) => ({ nama, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
  }, [baris]);
  const titikPeta = useMemo(() => {
    const m = new Map();
    baris.forEach((b) => { if (Number.isFinite(b.lat) && Number.isFinite(b.lng)) { const k = `${b.lat},${b.lng}`; const x = m.get(k) || { lat: b.lat, lng: b.lng, jumlah: 0, nama: wilayahTerdekat(b.lat, b.lng).nama }; x.jumlah += 1; m.set(k, x); } });
    return [...m.values()];
  }, [baris]);
  const totalDpt = dpt.size;
  const sudahMemilih = Object.values(event?.pemilihInfo || {}).filter((p) => p?.telahMemilih).length;
  const memilihTanpaLokasi = [...dpt.keys()].filter((uid) => event?.pemilihInfo?.[uid]?.telahMemilih && !lokasi.some((l) => l.id === uid)).length;
  const dekat = baris.filter((b) => b.dekat).length;

  return (
    <div className="card" style={{ marginTop: 24 }}>
      <h3 className="card-title"><MapPin size={18} /> Lokasi Pemilih (pengawasan)</h3>
      <p style={{ margin: '0 0 12px', color: '#64748b', fontSize: '.85rem', lineHeight: 1.5 }}>
        Opsional: hanya pemilih online yang mengizinkan lokasi. Koordinat dibulatkan ±1 km dan tidak terhubung dengan pilihan. Tidak membagikan lokasi bukan tanda kecurangan.
      </p>
      {galat ? <Kosong teks={galat} /> : (
        <>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', margin: '8px 0 16px' }}>
            {[['Membagikan lokasi', `${nf(baris.length)} / ${nf(totalDpt)}`, pct(totalDpt ? baris.length / totalDpt : 0)], ['Di sekitar kampus (≤ ' + BATAS_KAMPUS_KM + ' km)', nf(dekat), pct(baris.length ? dekat / baris.length : 0)], ['Di luar kampus', nf(baris.length - dekat), pct(baris.length ? (baris.length - dekat) / baris.length : 0)], ['Sudah memilih, tanpa lokasi', nf(memilihTanpaLokasi), `dari ${nf(sudahMemilih)} yang memilih`]].map(([l, v, h]) => (
              <div key={l}><div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{v}</div><div style={{ fontSize: '.82rem', color: '#475569', fontWeight: 600 }}>{l}</div><div style={{ fontSize: '.75rem', color: '#94a3b8' }}>{h}</div></div>
            ))}
          </div>
          {titikPeta.length > 0 && (
            <Suspense fallback={<p style={{ color: '#64748b' }}>Memuat peta…</p>}>
              <PetaLokasi label="Peta lokasi pemilih" titik={titikPeta} kampus={KAMPUS} tinggi={380} />
            </Suspense>
          )}
          <BarHorizontal data={perWilayah} nama="Pemilih" warna={WARNA.hijau} lebarLabel={240} />
          {baris.length > 0 && (
            <>
              <button type="button" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '0 16px', margin: '12px 0', border: 'none', borderRadius: 10, background: '#0f172a', color: '#fff', font: 'inherit', fontWeight: 700, fontSize: '.85rem', cursor: 'pointer' }} onClick={() => unduhCsv(`Lokasi_Pemilih_${event.id}.csv`, [['Nama', 'NIM', 'Prodi', 'Wilayah (perkiraan)', 'Jarak dari kampus (km)', 'Akurasi (m)', 'Sudah memilih', 'Waktu'], ...baris.map((b) => [b.nama, b.nim, b.prodi, b.wilayah, b.jarakKampusKm, b.akurasi, b.sudahMemilih ? 'Ya' : 'Belum', b.waktu ? b.waktu.toLocaleString('id-ID') : ''])])}><FileDown size={16} /> Ekspor CSV</button>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.85rem' }}>
                  <thead><tr>{['Nama', 'NIM', 'Prodi', 'Wilayah (perkiraan)', 'Jarak kampus', 'Memilih', 'Waktu'].map((h) => <th key={h} style={{ textAlign: 'left', padding: '8px 10px', fontSize: '.72rem', textTransform: 'uppercase', color: '#64748b', background: '#f8fafc' }}>{h}</th>)}</tr></thead>
                  <tbody>{baris.map((b) => (
                    <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px 10px' }}>{b.nama}</td><td style={{ padding: '8px 10px' }}>{b.nim}</td><td style={{ padding: '8px 10px' }}>{b.prodi}</td>
                      <td style={{ padding: '8px 10px' }}>{b.wilayah}</td><td style={{ padding: '8px 10px' }}>{b.jarakKampusKm} km</td>
                      <td style={{ padding: '8px 10px' }}>{b.sudahMemilih ? 'Sudah' : 'Belum'}</td><td style={{ padding: '8px 10px' }}>{b.waktu ? b.waktu.toLocaleString('id-ID') : '-'}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default PanitiaLokasiPemilih;
