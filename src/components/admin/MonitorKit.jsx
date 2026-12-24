// Komponen bersama halaman monitoring admin (Monitoring Publikasi & Monitoring Umum). Gaya: pages/admin/AdminPublikasiAnalitik.styles.js
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export const WARNA = { biru: '#2563eb', hijau: '#16a34a', ungu: '#7c3aed', teal: '#0d9488', amber: '#f59e0b', merah: '#dc2626', grid: '#e2e8f0', teks: '#475569' };
export const nf = (n) => Number(n || 0).toLocaleString('id-ID');
export const pct = (n) => (n == null ? '-' : `${(n * 100).toFixed(0)}%`);

export const Kpi = ({ icon, label, value, hint, tone = 'blue' }) => (
  <div className="an-kpi">
    <div className={`an-kpi-ic ${tone}`}>{icon}</div>
    <div>
      <div className="an-kpi-val">{value}</div>
      <div className="an-kpi-lbl">{label}</div>
      {hint && <div className="an-kpi-hint">{hint}</div>}
    </div>
  </div>
);

export const Kartu = ({ judul, sub, children, lebar }) => (
  <section className={`an-card${lebar ? ' wide' : ''}`}>
    <h2>{judul}</h2>
    {sub && <p className="an-sub">{sub}</p>}
    {children}
  </section>
);

export const Kosong = ({ teks = 'Belum ada data pada filter ini.' }) => <div className="an-empty">{teks}</div>;

/** Batang horizontal untuk data [{nama, jumlah}] (atau dataKey lain). */
export const BarHorizontal = ({ data, dataKey = 'jumlah', warna = WARNA.biru, nama = 'Jumlah', lebarLabel = 130 }) => (
  !data || data.length === 0 ? <Kosong /> : (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 38 + 30)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke={WARNA.grid} />
        <XAxis type="number" allowDecimals={false} tick={{ fill: WARNA.teks, fontSize: 12 }} />
        <YAxis type="category" dataKey="nama" width={lebarLabel} tick={{ fill: WARNA.teks, fontSize: 12 }} />
        <Tooltip formatter={(v) => [nf(v), nama]} cursor={{ fill: '#f1f5f9' }} />
        <Bar dataKey={dataKey} name={nama} fill={warna} radius={[0, 4, 4, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  )
);

/** Batang vertikal (waktu) -- satu atau beberapa seri: seri = [{key, nama, warna}]. */
export const BarWaktu = ({ data, seri, tinggi = 260, hemat = false }) => (
  !data || data.length === 0 ? <Kosong /> : (
    <ResponsiveContainer width="100%" height={tinggi}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={WARNA.grid} />
        <XAxis dataKey="label" tick={{ fill: WARNA.teks, fontSize: 12 }} interval="preserveStartEnd" minTickGap={hemat ? 18 : 14} />
        <YAxis allowDecimals={false} tick={{ fill: WARNA.teks, fontSize: 12 }} />
        <Tooltip cursor={{ fill: '#f1f5f9' }} />
        {seri.length > 1 && <Legend />}
        {seri.map((s) => <Bar key={s.key} dataKey={s.key} name={s.nama} fill={s.warna} radius={[4, 4, 0, 0]} maxBarSize={22} />)}
      </BarChart>
    </ResponsiveContainer>
  )
);

export const unduhCsv = (nama, baris) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const csv = '\uFEFF' + baris.map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
