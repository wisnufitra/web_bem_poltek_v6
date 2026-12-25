// Peta sebaran lokasi (Leaflet + ubin OpenStreetMap). Hanya dimuat di halaman admin/panitia (lazy), jadi pengunjung
// publik tidak mengunduh pustaka peta dan tidak menghubungi server peta. Titik = gelembung per wilayah/negara
// (koordinat acuan, bukan posisi individu) atau koordinat pemilih yang sudah dibulatkan ~1 km.
import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Teks tooltip selalu lewat node DOM (textContent) agar nama dari data tersimpan tidak pernah ditafsirkan sebagai HTML.
const teks = (v) => { const n = document.createElement('span'); n.textContent = String(v ?? ''); return n; };

// titik: [{ lat, lng, jumlah, nama }]; kampus: { lat, lng, nama } opsional
const PetaLokasi = ({ titik, kampus, tinggi = 420, label = 'Peta sebaran lokasi' }) => {
  const el = useRef(null);
  const peta = useRef(null);
  const lapis = useRef(null);
  const bingkai = useRef('');
  // Induk membuat array baru tiap render (mis. tiap suara masuk). Gambar ulang hanya bila ISI berubah, dan atur ulang
  // zoom/geser hanya bila POSISI titik berubah, supaya peta yang sedang diamati tidak meloncat.
  const isi = JSON.stringify([titik.map((x) => [x.lat, x.lng, x.jumlah, x.nama]), kampus ? [kampus.lat, kampus.lng, kampus.nama] : null]);

  useEffect(() => {
    if (!el.current || peta.current) return undefined;
    const m = L.map(el.current, { scrollWheelZoom: false, worldCopyJump: true, minZoom: 2 }).setView([-2.5, 118], 4);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(m);
    lapis.current = L.layerGroup().addTo(m);
    peta.current = m;
    return () => { m.remove(); peta.current = null; lapis.current = null; bingkai.current = ''; };
  }, []);

  useEffect(() => {
    const m = peta.current, g = lapis.current;
    if (!m || !g) return;
    g.clearLayers();
    const batas = [];
    const maks = Math.max(1, ...titik.map((x) => x.jumlah));
    titik.forEach((x) => {
      if (!Number.isFinite(x.lat) || !Number.isFinite(x.lng)) return;
      const r = 7 + 22 * Math.sqrt(x.jumlah / maks);
      L.circleMarker([x.lat, x.lng], { radius: r, color: '#1d4ed8', weight: 2, fillColor: '#3b82f6', fillOpacity: 0.45 })
        .bindTooltip(teks(`${x.nama}: ${x.jumlah}`)).addTo(g);
      batas.push([x.lat, x.lng]);
    });
    if (kampus) {
      L.circleMarker([kampus.lat, kampus.lng], { radius: 6, color: '#b45309', weight: 2, fillColor: '#f59e0b', fillOpacity: 1 }).bindTooltip(teks(kampus.nama)).addTo(g);
      batas.push([kampus.lat, kampus.lng]);
    }
    const posisi = batas.map((b) => b.join(',')).sort().join(';');
    if (posisi === bingkai.current) return;
    bingkai.current = posisi;
    if (batas.length > 1) m.fitBounds(batas, { padding: [30, 30], maxZoom: 9 });
    else if (batas.length === 1) m.setView(batas[0], 8);
  }, [isi]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} role="region" aria-label={label} style={{ position: 'relative', zIndex: 0, isolation: 'isolate', height: tinggi, width: '100%', borderRadius: 12, overflow: 'hidden', border: '1px solid #e2e8f0' }} />;
};

export default PetaLokasi;
