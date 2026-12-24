// /admin/analitik-publikasi -- dasbor monitoring repository karya (khusus Master).
// Data: koleksi `repository` (status, prodi, tanggal) + counter views/downloads dari `repository_public`.
// Catatan: counter dibaca/diunduh hanya TOTAL per karya (belum ada riwayat per hari), jadi grafik waktu
// menampilkan karya diajukan & disetujui per bulan, bukan jumlah pembaca per bulan.
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area } from 'recharts';
import { BookOpen, CheckCircle2, Clock, XCircle, Eye, Download, Timer, Users, ArrowLeft, FileDown, Percent, Globe } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { reportSnapshotError } from '../../utils/snapshotError';
import { PRODI_RESMI } from '../../utils/prodi';
import { hitungAnalitik } from '../../utils/analitikPublikasi';
import InlineCss from '../../components/common/InlineCss';
import { Kpi, Kartu, Kosong, BarHorizontal, unduhCsv, nf, pct, WARNA } from '../../components/admin/MonitorKit';
import { INLINE_CSS_1 } from './AdminPublikasiAnalitik.styles';

const BIRU = WARNA.biru, HIJAU = WARNA.hijau, UNGU = WARNA.ungu, TEAL = WARNA.teal, GRID = WARNA.grid, TEKS = WARNA.teks;

const AdminPublikasiAnalitik = () => {
  const [docs, setDocs] = useState([]);
  const [publik, setPublik] = useState([]);
  const [loading, setLoading] = useState(true);
  const [prodi, setProdi] = useState('');
  const [rentang, setRentang] = useState(12);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'repository'), (snap) => {
      setDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (e) => { reportSnapshotError(e, 'pages/admin/AdminPublikasiAnalitik'); setLoading(false); });
    return () => unsub();
  }, []);

  useEffect(() => {
    let batal = false;
    getDocs(collection(db, 'repository_public')).then((s) => { if (!batal) setPublik(s.docs.map((d) => ({ id: d.id, views: d.data().views, downloads: d.data().downloads }))); })
      .catch((e) => reportSnapshotError(e, 'pages/admin/AdminPublikasiAnalitik#publik'));
    return () => { batal = true; };
  }, []);

  const a = useMemo(() => hitungAnalitik(docs, publik, { prodi: prodi || undefined, bulanTerakhir: rentang || null }), [docs, publik, prodi, rentang]);
  const dataProdi = useMemo(() => a.perProdi.filter((p) => !prodi || p.nama === prodi), [a, prodi]);
  const statusBar = [['Disetujui', a.disetujui, HIJAU], ['Menunggu', a.menunggu, '#f59e0b'], ['Ditolak', a.ditolak, '#dc2626']];

  const ekspor = () => unduhCsv(`BEM_Analitik_Publikasi_${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Program Studi', 'Diajukan', 'Disetujui', 'Dibaca', 'Diunduh'],
    ...a.perProdi.map((p) => [p.nama, p.total, p.disetujui, p.dibaca, p.diunduh]),
    [], ['Jenis Karya', 'Diajukan', 'Disetujui', 'Dibaca', 'Diunduh'],
    ...a.perJenis.map((p) => [p.nama, p.total, p.disetujui, p.dibaca, p.diunduh]),
    [], ['Bulan', 'Diajukan', 'Disetujui', 'Kumulatif Terbit'],
    ...a.bulan.map((b) => [b.label, b.diajukan, b.disetujui, b.kumulatif]),
  ]);

  if (loading) return <div className="an-page"><InlineCss css={INLINE_CSS_1} /><p role="status" className="an-empty">Memuat data…</p></div>;

  return (
    <div className="an-page">
      <InlineCss css={INLINE_CSS_1} />
      <Link to="/admin/kelola-publikasi" className="an-back"><ArrowLeft size={16} aria-hidden="true" /> Kembali ke Verifikasi Publikasi</Link>
      <header className="an-head">
        <div>
          <h1>Monitoring Publikasi</h1>
          <p>Tingkat publikasi karya, pembaca, dan unduhan repository — per program studi, jenis karya, dan waktu.</p>
        </div>
        <div className="an-filters">
          <label>Program studi
            <select value={prodi} onChange={(e) => setProdi(e.target.value)}>
              <option value="">Semua prodi</option>
              {PRODI_RESMI.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label>Rentang waktu
            <select value={rentang} onChange={(e) => setRentang(Number(e.target.value))}>
              <option value={3}>3 bulan terakhir</option><option value={6}>6 bulan terakhir</option>
              <option value={12}>12 bulan terakhir</option><option value={0}>Semua waktu</option>
            </select>
          </label>
          <button type="button" className="an-btn" onClick={ekspor}><FileDown size={16} aria-hidden="true" /> Ekspor CSV</button>
        </div>
      </header>

      <div className="an-kpis">
        <Kpi icon={<BookOpen size={22} />} label="Karya diajukan" value={nf(a.total)} hint={`${nf(a.penulisUnik)} penulis unik (NIM) pada karya terbit`} />
        <Kpi tone="green" icon={<CheckCircle2 size={22} />} label="Karya terbit" value={nf(a.disetujui)} hint={`Tingkat persetujuan ${pct(a.tingkatPersetujuan)}`} />
        <Kpi tone="amber" icon={<Clock size={22} />} label="Menunggu verifikasi" value={nf(a.menunggu)} hint={a.antreanLama ? `${a.antreanLama} antre > 7 hari` : 'Tidak ada antrean lama'} />
        <Kpi tone="red" icon={<XCircle size={22} />} label="Ditolak" value={nf(a.ditolak)} />
        <Kpi tone="purple" icon={<Eye size={22} />} label="Total dibaca" value={nf(a.dibaca)} hint={`Rata-rata ${a.rataBaca.toFixed(1)} per karya terbit`} />
        <Kpi tone="teal" icon={<Download size={22} />} label="Total diunduh" value={nf(a.diunduh)} hint={`${pct(a.rasioUnduh)} dari yang membaca`} />
        <Kpi icon={<Timer size={22} />} label="Median waktu proses" value={a.medianHariProses == null ? '-' : `${a.medianHariProses.toFixed(1)} hari`} hint={a.jumlahDataProses ? `dari ${a.jumlahDataProses} karya` : 'Dihitung dari karya yang disetujui setelah fitur ini aktif'} />
        <Kpi icon={<Globe size={22} />} label="Open Access" value={nf(a.openAccess)} hint={`${nf(a.terbatas)} embargo/terbatas`} />
      </div>

      <Kartu judul="Komposisi status" lebar>
        {a.total === 0 ? <Kosong /> : (
          <>
            <div className="an-stack" role="img" aria-label={statusBar.map(([n, v]) => `${n} ${v}`).join(', ')}>
              {statusBar.map(([n, v, c]) => v > 0 && <div key={n} style={{ flexGrow: v, background: c }} title={`${n}: ${v}`} />)}
            </div>
            <ul className="an-legend">{statusBar.map(([n, v, c]) => <li key={n}><i style={{ background: c }} />{n}: <strong>{nf(v)}</strong> ({pct(a.total ? v / a.total : 0)})</li>)}</ul>
          </>
        )}
      </Kartu>

      <Kartu judul="Tren per bulan" sub="Karya diajukan vs disetujui. Bulan disetujui memakai tanggal pengesahan." lebar>
        {a.bulan.length === 0 ? <Kosong /> : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={a.bulan} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="label" tick={{ fill: TEKS, fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: TEKS, fontSize: 12 }} />
              <Tooltip cursor={{ fill: '#f1f5f9' }} />
              <Legend />
              <Bar dataKey="diajukan" name="Diajukan" fill={BIRU} radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="disetujui" name="Disetujui" fill={HIJAU} radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        )}
        {a.bulan.length > 0 && (
          <details className="an-table-view"><summary>Lihat sebagai tabel</summary>
            <table><thead><tr><th>Bulan</th><th>Diajukan</th><th>Disetujui</th><th>Kumulatif terbit</th></tr></thead>
              <tbody>{a.bulan.map((b) => <tr key={b.key}><td>{b.label}</td><td>{b.diajukan}</td><td>{b.disetujui}</td><td>{b.kumulatif}</td></tr>)}</tbody></table>
          </details>
        )}
      </Kartu>

      <Kartu judul="Pertumbuhan karya terbit" sub="Jumlah kumulatif karya yang sudah terbit di repository.">
        {a.bulan.length === 0 ? <Kosong /> : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={a.bulan} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="label" tick={{ fill: TEKS, fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: TEKS, fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="kumulatif" name="Karya terbit (kumulatif)" stroke={HIJAU} strokeWidth={2} fill={HIJAU} fillOpacity={0.12} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Kartu>

      <Kartu judul="Jenis karya" sub="Jumlah karya diajukan per jenis.">
        <BarHorizontal data={a.perJenis} dataKey="total" warna={BIRU} nama="Karya" />
      </Kartu>

      <Kartu judul="Per program studi" sub="Karya diajukan, dibaca, dan diunduh (hanya karya terbit untuk dibaca/diunduh)." lebar>
        {dataProdi.length === 0 ? <Kosong /> : (
          <div className="an-triple">
            <div><h3>Karya diajukan</h3><BarHorizontal data={dataProdi} dataKey="total" warna={BIRU} nama="Karya" /></div>
            <div><h3>Dibaca</h3><BarHorizontal data={dataProdi} dataKey="dibaca" warna={UNGU} nama="Dibaca" /></div>
            <div><h3>Diunduh</h3><BarHorizontal data={dataProdi} dataKey="diunduh" warna={TEAL} nama="Diunduh" /></div>
          </div>
        )}
        {dataProdi.length > 0 && (
          <div className="an-scroll"><table className="an-table"><thead><tr><th>Program studi</th><th>Diajukan</th><th>Terbit</th><th>Dibaca</th><th>Diunduh</th><th>Dibaca / karya</th></tr></thead>
            <tbody>{dataProdi.map((p) => <tr key={p.nama}><td>{p.nama}</td><td>{nf(p.total)}</td><td>{nf(p.disetujui)}</td><td>{nf(p.dibaca)}</td><td>{nf(p.diunduh)}</td><td>{p.disetujui ? (p.dibaca / p.disetujui).toFixed(1) : '-'}</td></tr>)}</tbody></table></div>
        )}
      </Kartu>

      <Kartu judul="Bidang ilmu teratas" sub="Delapan bidang dengan karya terbanyak.">
        <BarHorizontal data={a.perBidang} dataKey="total" warna={TEAL} nama="Karya" />
      </Kartu>

      <Kartu judul="Penulis" sub="Keterlibatan penulis pada karya terbit.">
        <div className="an-mini"><Users size={20} aria-hidden="true" /><div><strong>{nf(a.penulisUnik)}</strong> penulis unik<br /><span>{nf(a.penulisTotal)} kontribusi penulis pada {nf(a.disetujui)} karya</span></div></div>
        <div className="an-mini"><Percent size={20} aria-hidden="true" /><div><strong>{pct(a.rasioUnduh)}</strong> rasio unduh terhadap baca<br /><span>Semakin tinggi, semakin sering pembaca mengambil berkasnya.</span></div></div>
      </Kartu>

      {[['Karya paling banyak dibaca', a.terbanyakDibaca], ['Karya paling banyak diunduh', a.terbanyakDiunduh]].map(([judul, rows]) => (
        <Kartu key={judul} judul={judul} lebar>
          {rows.length === 0 ? <Kosong /> : (
            <div className="an-scroll"><table className="an-table"><thead><tr><th>#</th><th>Judul</th><th>Prodi</th><th>Dibaca</th><th>Diunduh</th></tr></thead>
              <tbody>{rows.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td><Link to={`/publikasi/${encodeURIComponent(r.slug)}`} target="_blank" rel="noopener noreferrer">{r.judul}</Link></td><td>{r.prodi || '-'}</td><td>{nf(r.dibaca)}</td><td>{nf(r.diunduh)}</td></tr>)}</tbody></table></div>
          )}
        </Kartu>
      ))}
    </div>
  );
};

export default AdminPublikasiAnalitik;
