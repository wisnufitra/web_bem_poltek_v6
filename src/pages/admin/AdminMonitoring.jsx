// /admin/monitoring -- pusat monitoring untuk Master: Pengguna, Konten, Peminjaman, Log Admin, dan Tren harian.
// Setiap tab memuat datanya sendiri saat pertama dibuka (hemat kuota baca Firestore Spark) dan menyimpannya selama halaman terbuka.
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, getDoc, doc, query, orderBy, where, limit } from 'firebase/firestore';
import { Users, UserCheck, UserPlus, MailWarning, Newspaper, FileText, Megaphone, Eye, CalendarClock, Ban, Building2, ShieldCheck, Activity, TrendingUp, Globe, Download, RefreshCw, FileDown, ArrowLeft } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { reportSnapshotError } from '../../utils/snapshotError';
import { periodeAktifDari } from '../../utils/periode';
import { daftarEmailPengguna, bagiKelompok, rapikanUkuran, analitikPengguna, analitikKonten, analitikPeminjaman, analitikLog, analitikTren } from '../../utils/monitoringUmum';
import { tanggalWib } from '../../utils/hitHarian';
import { titikDariId } from '../../utils/wilayahIndonesia';
import InlineCss from '../../components/common/InlineCss';
import { Kpi, Kartu, Kosong, BarHorizontal, BarWaktu, unduhCsv, nf, pct, WARNA } from '../../components/admin/MonitorKit';
import { INLINE_CSS_1 } from './AdminPublikasiAnalitik.styles';

const PetaLokasi = lazy(() => import('../../components/admin/PetaLokasi'));

// Kumpulan email untuk PENGUMUMAN RESMI BEM (kirim BCC). Hanya Master yang melihat halaman ini.
const KartuEmail = ({ users }) => {
  const [peran, setPeran] = useState('semua');
  const [ukuranTeks, setUkuranTeks] = useState('90'); // teks, agar isian bisa dikosongkan lalu diketik ulang
  const ukuran = rapikanUkuran(ukuranTeks);
  const [salin, setSalin] = useState('');
  const { penerima, tidakValid } = useMemo(() => daftarEmailPengguna(users, peran), [users, peran]);
  const kelompok = useMemo(() => bagiKelompok(penerima, ukuran), [penerima, ukuran]);
  const salinKelompok = async (i) => {
    try { await navigator.clipboard.writeText(kelompok[i].map((p) => p.email).join(', ')); setSalin(`Kelompok ${i + 1} (${kelompok[i].length} email) disalin. Tempel di kolom BCC.`); }
    catch { setSalin('Gagal menyalin otomatis. Gunakan unduhan CSV.'); }
  };
  return (
    <Kartu judul="Kumpulkan email untuk pengumuman (BCC)" lebar sub="Gunakan hanya untuk pengumuman resmi BEM, kirim lewat kolom BCC agar alamat tidak saling terlihat, dan jangan dibagikan ke pihak lain.">
      <div className="an-bar" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', margin: '4px 0 12px' }}>
        <label>Penerima{' '}
          <select value={peran} onChange={(e) => { setPeran(e.target.value); setSalin(''); }}>
            <option value="semua">Semua akun</option><option value="mahasiswa">Mahasiswa saja</option><option value="pengurus">Pengurus/admin saja</option>
          </select>
        </label>
        <label>Maks. per pesan{' '}
          <input type="number" min="10" max="500" value={ukuranTeks} onChange={(e) => { setUkuranTeks(e.target.value); setSalin(''); }} onBlur={() => setUkuranTeks(String(ukuran))} style={{ width: 80 }} />
        </label>
        <button type="button" className="an-btn" disabled={!penerima.length} onClick={() => unduhCsv(`BEM_Email_Pengguna_${tanggalWib()}.csv`, [['Email', 'Nama', 'Peran', 'Prodi', 'Angkatan'], ...penerima.map((p) => [p.email, p.nama, p.peran, p.prodi, p.angkatan])])}><FileDown size={16} aria-hidden="true" /> Unduh CSV ({nf(penerima.length)} email)</button>
      </div>
      <p className="an-sub">{nf(penerima.length)} email unik{tidakValid ? ` · ${nf(tidakValid)} akun dilewati karena alamat kosong/tidak wajar` : ''}. Dibagi menjadi {nf(kelompok.length)} kelompok.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        {kelompok.map((k, i) => <button key={i} type="button" className="an-btn" onClick={() => salinKelompok(i)}>Salin kelompok {i + 1} ({k.length})</button>)}
      </div>
      {salin && <p className="an-sub" role="status" style={{ marginTop: 8 }}>{salin}</p>}
    </Kartu>
  );
};

const TABS = [['pengguna', 'Pengguna', Users], ['konten', 'Konten', Newspaper], ['peminjaman', 'Peminjaman', CalendarClock], ['log', 'Log Admin', ShieldCheck], ['tren', 'Tren Pembaca & Kunjungan', TrendingUp]];
const ambil = async (nama, ...kendala) => (await getDocs(query(collection(db, nama), ...kendala))).docs.map((d) => ({ id: d.id, ...d.data() }));

const TabelTop = ({ rows, kolom }) => (
  rows.length === 0 ? <Kosong /> : (
    <div className="an-scroll"><table className="an-table"><thead><tr><th>#</th>{kolom.map((k) => <th key={k[0]}>{k[0]}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={r.id || r.nama || i}><td>{i + 1}</td>{kolom.map((k) => <td key={k[0]}>{k[1](r)}</td>)}</tr>)}</tbody></table></div>
  )
);

const AdminMonitoring = () => {
  const [tab, setTab] = useState('pengguna');
  const [data, setData] = useState({});
  const [memuat, setMemuat] = useState({});
  const [galat, setGalat] = useState({});
  const [hariTren, setHariTren] = useState(30);

  const muat = useCallback(async (nama, paksa = false) => {
    if (!paksa && data[nama]) return;
    setMemuat((m) => ({ ...m, [nama]: true })); setGalat((g) => ({ ...g, [nama]: null }));
    try {
      let hasil;
      if (nama === 'pengguna') {
        const [users, cfg] = await Promise.all([ambil('users'), getDoc(doc(db, 'master_metadata', 'system_config'))]);
        hasil = { users, periode: periodeAktifDari(cfg.exists() ? cfg.data() : null) };
      } else if (nama === 'konten' || nama === 'tren') {
        const [berita, dokumen, pengumuman] = await Promise.all([
          ambil('berita', orderBy('dibuatPada', 'desc'), limit(500)), ambil('dokumen', limit(500)), ambil('pengumuman', orderBy('createdAt', 'desc'), limit(500)),
        ]);
        hasil = { berita, dokumen, pengumuman };
        if (nama === 'tren') {
          const karya = await ambil('repository_public', limit(500));
          const mulai = new Date(); mulai.setDate(mulai.getDate() - 95);
          hasil.karya = karya;
          hasil.stat = await ambil('stat_harian', where('tanggal', '>=', tanggalWib(mulai)), limit(6000));
        }
      } else if (nama === 'peminjaman') {
        hasil = { list: await ambil('peminjamanSC', limit(2000)) };
      } else if (nama === 'log') {
        const mulai = new Date(); mulai.setDate(mulai.getDate() - 31);
        hasil = { logs: await ambil('histori', where('timestamp', '>=', mulai), orderBy('timestamp', 'desc'), limit(3000)) };
      }
      setData((d) => ({ ...d, [nama]: hasil }));
    } catch (e) {
      reportSnapshotError(e, `pages/admin/AdminMonitoring#${nama}`);
      setGalat((g) => ({ ...g, [nama]: e?.code === 'permission-denied' ? 'Tidak punya izin membaca data ini.' : 'Gagal memuat data. Coba muat ulang.' }));
    } finally { setMemuat((m) => ({ ...m, [nama]: false })); }
  }, [data]);

  useEffect(() => { muat(tab === 'tren' && data.konten ? 'tren' : tab); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const pg = useMemo(() => data.pengguna && analitikPengguna(data.pengguna.users, data.pengguna.periode), [data.pengguna]);
  const kt = useMemo(() => data.konten && analitikKonten(
    data.konten.berita.map((b) => ({ id: b.id, judul: b.judul, views: b.views, kategori: b.kategori, isPublished: b.isPublished, waktu: b.dibuatPada })),
    data.konten.dokumen.map((d) => ({ id: d.id, judul: d.judul, views: d.views, kategori: d.kategori })),
    data.konten.pengumuman.map((p) => ({ id: p.id, judul: p.judul, waktu: p.createdAt, kategori: p.kategori }))), [data.konten]);
  const pj = useMemo(() => data.peminjaman && analitikPeminjaman(data.peminjaman.list), [data.peminjaman]);
  const lg = useMemo(() => data.log && analitikLog(data.log.logs), [data.log]);
  const tr = useMemo(() => {
    if (!data.tren) return null;
    const judul = {};
    data.tren.berita.forEach((b) => { judul[`berita:${b.id}`] = b.judul; });
    data.tren.dokumen.forEach((d) => { judul[`dokumen:${d.id}`] = d.judul; });
    data.tren.karya.forEach((k) => { judul[`karya:${k.id}`] = k.judul; });
    return analitikTren(data.tren.stat, judul, new Date(), hariTren);
  }, [data.tren, hariTren]);

  const status = (nama) => memuat[nama] ? <p role="status" className="an-empty">Memuat data…</p> : galat[nama] ? <div className="an-empty">{galat[nama]} <button type="button" className="an-btn" onClick={() => muat(nama, true)}>Coba lagi</button></div> : null;
  const segarkan = () => muat(tab, true);

  return (
    <div className="an-page">
      <InlineCss css={INLINE_CSS_1 + `
        .an-tabs { grid-column: 1 / -1; display: flex; gap: 4px; background: #f1f5f9; padding: 5px; border-radius: 14px; flex-wrap: wrap; width: fit-content; max-width: 100%; }
        .an-tab { border: none; background: transparent; color: #64748b; padding: 10px 16px; border-radius: 10px; font: inherit; font-weight: 700; font-size: .88rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }
        .an-tab:hover { color: #0f172a; } .an-tab.on { background: #fff; color: #2563eb; box-shadow: 0 1px 4px rgba(15,23,42,.1); }
        .an-tab:focus-visible { outline: 3px solid #2563eb55; outline-offset: 2px; }
        .an-note { grid-column: 1 / -1; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; border-radius: 12px; padding: 12px 16px; font-size: .88rem; line-height: 1.55; }
        .an-grid-fill { display: contents; }
      `} />
      <Link to="/admin" className="an-back"><ArrowLeft size={16} aria-hidden="true" /> Kembali ke Dasbor</Link>
      <header className="an-head">
        <div><h1>Monitoring Sistem</h1><p>Ringkasan data pengguna, konten, peminjaman, aktivitas admin, dan tren pembaca. Hanya terlihat oleh Master.</p></div>
        <div className="an-filters">
          <Link to="/admin/analitik-publikasi" className="an-btn" style={{ textDecoration: 'none' }}><FileText size={16} aria-hidden="true" /> Monitoring Publikasi</Link>
          <button type="button" className="an-btn" onClick={segarkan}><RefreshCw size={16} aria-hidden="true" /> Muat ulang</button>
        </div>
      </header>
      <div className="an-tabs" role="tablist">
        {TABS.map(([k, n, Ikon]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={`an-tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}><Ikon size={16} aria-hidden="true" /> {n}</button>)}
      </div>

      {tab === 'pengguna' && (status('pengguna') || (pg && <>
        <div className="an-kpis">
          <Kpi icon={<Users size={22} />} label="Total akun" value={nf(pg.total)} hint={`${nf(pg.mahasiswa)} mahasiswa`} />
          <Kpi tone="green" icon={<UserCheck size={22} />} label="Mahasiswa terverifikasi" value={nf(pg.mahasiswaTerverifikasi)} hint={`${pct(pg.mahasiswa ? pg.mahasiswaTerverifikasi / pg.mahasiswa : 0)} dari mahasiswa`} />
          <Kpi tone="amber" icon={<UserPlus size={22} />} label="Menunggu verifikasi" value={nf(pg.mahasiswaMenunggu)} />
          <Kpi icon={<TrendingUp size={22} />} label="Pendaftar 30 hari terakhir" value={nf(pg.pendaftar30Hari)} hint={pg.tanpaTanggal ? `${pg.tanpaTanggal} akun lama tanpa tanggal daftar` : null} />
          <Kpi tone="purple" icon={<Building2 size={22} />} label="Pemegang jabatan aktif" value={nf(pg.totalPemegangJabatan)} hint={`Periode ${data.pengguna.periode}`} />
          <Kpi tone="red" icon={<MailWarning size={22} />} label="Email verifikasi gagal terkirim" value={nf(pg.email.gagal)} hint={`${nf(pg.email.terkirim)} terkirim · ${nf(pg.email.tidakAda)} tanpa catatan`} />
        </div>
        <div className="an-note">Status <strong>verifikasi email</strong> disimpan di Firebase Authentication, bukan di data profil, sehingga tidak bisa dihitung di sini. Yang ditampilkan: hasil pengiriman email (dicatat saat daftar) dan verifikasi mahasiswa oleh admin.</div>
        <Kartu judul="Pendaftar baru per minggu" sub="12 minggu terakhir (minggu dimulai Senin)." lebar><BarWaktu data={pg.pendaftarMingguan} seri={[{ key: 'pendaftar', nama: 'Pendaftar', warna: WARNA.biru }]} /></Kartu>
        <Kartu judul="Mahasiswa per program studi"><BarHorizontal data={pg.perProdi} nama="Mahasiswa" /></Kartu>
        <Kartu judul="Mahasiswa per angkatan" sub="Dihitung dari NIM."><BarHorizontal data={pg.perAngkatan} nama="Mahasiswa" warna={WARNA.teal} lebarLabel={90} /></Kartu>
        <Kartu judul="Pemegang jabatan per organisasi" sub={`Hanya jabatan periode ${data.pengguna.periode}.`}><BarHorizontal data={pg.jabatanPerOrganisasi.slice(0, 12)} nama="Pemegang jabatan" warna={WARNA.ungu} lebarLabel={170} /></Kartu>
        <Kartu judul="Komposisi peran"><BarHorizontal data={pg.peran} nama="Akun" warna={WARNA.amber} /></Kartu>
        <KartuEmail users={data.pengguna.users} />
      </>))}

      {tab === 'konten' && (status('konten') || (kt && <>
        <div className="an-kpis">
          <Kpi icon={<Newspaper size={22} />} label="Berita" value={nf(kt.jumlahBerita)} hint={`${nf(kt.beritaDraf)} draf · ${nf(kt.totalViewsBerita)} total dibaca`} />
          <Kpi tone="teal" icon={<FileText size={22} />} label="Dokumen" value={nf(kt.jumlahDokumen)} hint={`${nf(kt.totalViewsDokumen)} kali dibuka`} />
          <Kpi tone="purple" icon={<Megaphone size={22} />} label="Pengumuman" value={nf(kt.jumlahPengumuman)} />
          <Kpi tone="green" icon={<Eye size={22} />} label="Rata-rata dibaca per berita" value={kt.jumlahBerita ? (kt.totalViewsBerita / kt.jumlahBerita).toFixed(1) : '0'} />
        </div>
        <Kartu judul="Jumlah posting per bulan" sub="12 bulan terakhir." lebar><BarWaktu data={kt.perBulan} seri={[{ key: 'berita', nama: 'Berita', warna: WARNA.biru }, { key: 'pengumuman', nama: 'Pengumuman', warna: WARNA.ungu }]} /></Kartu>
        <Kartu judul="Berita paling banyak dibaca" lebar><TabelTop rows={kt.beritaTeratas} kolom={[['Judul', (r) => r.judul], ['Kategori', (r) => r.kategori || '-'], ['Dibaca', (r) => nf(r.views)]]} /></Kartu>
        <Kartu judul="Dokumen paling banyak dibuka" lebar><TabelTop rows={kt.dokumenTeratas} kolom={[['Judul', (r) => r.judul], ['Kategori', (r) => r.kategori || '-'], ['Dibuka', (r) => nf(r.views)]]} /></Kartu>
        <Kartu judul="Berita per kategori"><BarHorizontal data={kt.perKategoriBerita} nama="Berita" /></Kartu>
        <Kartu judul="Dokumen per kategori"><BarHorizontal data={kt.perKategoriDokumen} nama="Dokumen" warna={WARNA.teal} /></Kartu>
      </>))}

      {tab === 'peminjaman' && (status('peminjaman') || (pj && <>
        <div className="an-kpis">
          <Kpi icon={<CalendarClock size={22} />} label="Total peminjaman" value={nf(pj.total)} />
          <Kpi tone="green" icon={<UserCheck size={22} />} label="Aktif / terpakai" value={nf(pj.aktif)} hint={pct(pj.total ? pj.aktif / pj.total : 0)} />
          <Kpi tone="red" icon={<Ban size={22} />} label="Dibatalkan" value={nf(pj.dibatalkan)} hint={pct(pj.persenBatal)} />
          <Kpi tone="purple" icon={<Activity size={22} />} label="Paling sibuk" value={pj.hariTersibuk || '-'} hint={pj.jamTersibuk ? `jam ${pj.jamTersibuk}` : null} />
        </div>
        <div className="an-note">Sistem peminjaman saat ini hanya mengenal status <strong>aktif</strong> dan <strong>dibatalkan</strong> (tidak ada alur setuju/tolak), sehingga yang dibandingkan adalah aktif vs dibatalkan. Pola hari/jam hanya dari peminjaman yang tidak dibatalkan.</div>
        <Kartu judul="Hari paling sering dipinjam"><BarHorizontal data={pj.perHari} nama="Peminjaman" lebarLabel={80} /></Kartu>
        <Kartu judul="Jam paling sibuk" sub="Jumlah peminjaman yang mencakup jam tersebut."><BarHorizontal data={pj.perJam.filter((j) => j.jumlah > 0)} nama="Peminjaman" warna={WARNA.teal} lebarLabel={70} /></Kartu>
        <Kartu judul="Peminjam teratas" sub="Berdasarkan organisasi."><BarHorizontal data={pj.peminjamTeratas} nama="Peminjaman" warna={WARNA.ungu} lebarLabel={170} /></Kartu>
        <Kartu judul="Lokasi"><BarHorizontal data={pj.perLokasi} nama="Peminjaman" warna={WARNA.amber} lebarLabel={150} /></Kartu>
        <Kartu judul="Peminjaman per bulan" lebar><BarWaktu data={pj.perBulan.map((b) => ({ label: b.nama, jumlah: b.jumlah }))} seri={[{ key: 'jumlah', nama: 'Peminjaman', warna: WARNA.biru }]} /></Kartu>
      </>))}

      {tab === 'log' && (status('log') || (lg && <>
        <div className="an-kpis">
          <Kpi icon={<Activity size={22} />} label={`Tindakan ${lg.hariN} hari terakhir`} value={nf(lg.totalDalamRentang)} />
          <Kpi tone="purple" icon={<ShieldCheck size={22} />} label="Admin aktif" value={nf(lg.adminAktif)} />
          <Kpi tone="teal" icon={<TrendingUp size={22} />} label="Rata-rata per hari" value={(lg.totalDalamRentang / lg.hariN).toFixed(1)} />
        </div>
        <Kartu judul="Tindakan per hari" sub="30 hari terakhir." lebar><BarWaktu data={lg.perHari} hemat seri={[{ key: 'tindakan', nama: 'Tindakan', warna: WARNA.biru }]} /></Kartu>
        <Kartu judul="Tindakan per admin"><BarHorizontal data={lg.perAdmin} nama="Tindakan" warna={WARNA.ungu} lebarLabel={160} /></Kartu>
        <Kartu judul="Jenis tindakan"><BarHorizontal data={lg.perJenis} nama="Tindakan" warna={WARNA.teal} lebarLabel={110} /></Kartu>
        <Kartu judul="Jam aktivitas admin" lebar><BarWaktu data={lg.perJam.map((j) => ({ label: j.nama.slice(0, 2), jumlah: j.jumlah }))} seri={[{ key: 'jumlah', nama: 'Tindakan', warna: WARNA.amber }]} tinggi={220} /></Kartu>
        <div className="an-note">Rincian per kejadian ada di <Link to="/admin/histori">Riwayat Aktivitas</Link>. Nama admin diambil dari catatan log.</div>
      </>))}

      {tab === 'tren' && (status('tren') || (tr && <>
        <div className="an-filters" style={{ gridColumn: '1 / -1' }}>
          <label>Rentang<select value={hariTren} onChange={(e) => setHariTren(Number(e.target.value))}><option value={14}>14 hari</option><option value={30}>30 hari</option><option value={90}>90 hari</option></select></label>
          <button type="button" className="an-btn" onClick={() => unduhCsv(`BEM_Tren_Harian_${tanggalWib()}.csv`, [['Tanggal', 'Sesi kunjungan', 'Berita dibaca', 'Dokumen dibuka', 'Karya dibaca', 'Karya diunduh'], ...tr.seri.map((s) => [s.key, s.sesi, s.berita, s.dokumen, s.karya, s.unduhKarya])])}><FileDown size={16} aria-hidden="true" /> Ekspor CSV</button>
        </div>
        {!tr.adaData && <div className="an-note">Pencatat harian baru aktif sejak fitur ini dipasang, jadi grafik terisi seiring waktu. Hitungan bersifat anonim (tanpa cookie/identitas) dan memakai satu hit per halaman per sesi peramban; pengunjung dengan "Do Not Track" tidak dihitung.</div>}
        <div className="an-kpis">
          <Kpi icon={<Globe size={22} />} label={`Sesi kunjungan (${tr.hariN} hari)`} value={nf(tr.totalSesi)} hint="Satu sesi = satu peramban per hari" />
          <Kpi tone="purple" icon={<Newspaper size={22} />} label="Berita dibaca" value={nf(tr.totalBerita)} />
          <Kpi tone="teal" icon={<FileText size={22} />} label="Dokumen dibuka" value={nf(tr.totalDokumen)} />
          <Kpi tone="green" icon={<Eye size={22} />} label="Karya dibaca" value={nf(tr.totalKarya)} />
          <Kpi tone="amber" icon={<Download size={22} />} label="Karya diunduh" value={nf(tr.totalUnduhKarya)} />
        </div>
        <Kartu judul="Sesi kunjungan per hari" lebar><BarWaktu data={tr.seri} hemat seri={[{ key: 'sesi', nama: 'Sesi', warna: WARNA.biru }]} /></Kartu>
        <Kartu judul="Pembaca per hari" sub="Berita, dokumen, dan karya." lebar><BarWaktu data={tr.seri} hemat seri={[{ key: 'berita', nama: 'Berita', warna: WARNA.ungu }, { key: 'dokumen', nama: 'Dokumen', warna: WARNA.teal }, { key: 'karya', nama: 'Karya', warna: WARNA.hijau }]} /></Kartu>
        <Kartu judul="Asal wilayah pengunjung" sub="Dari zona waktu peramban (kasar: WIB/WITA/WIT atau luar negeri). Satu sesi = satu hitungan." lebar><BarHorizontal data={tr.profil.wilayah} nama="Sesi" warna={WARNA.biru} lebarLabel={290} /></Kartu>
        <Kartu judul="Lokasi pengunjung (atas izin)" sub="Perkiraan wilayah/negara terdekat dari izin lokasi peramban (Indonesia diprioritaskan, lalu seluruh dunia). Titik di peta adalah titik acuan wilayah, bukan posisi pengunjung. Hanya pengunjung yang mengizinkan; tidak mewakili semua pengunjung." lebar>
          {tr.profil.lokasi.length > 0 && (
            <Suspense fallback={<p className="an-sub">Memuat peta…</p>}>
              <PetaLokasi label="Peta sebaran lokasi pengunjung" titik={tr.profil.lokasi.map((x) => { const t = titikDariId(x.id); return t ? { lat: t.lat, lng: t.lng, jumlah: x.jumlah, nama: x.nama } : null; }).filter(Boolean)} />
            </Suspense>
          )}
          <BarHorizontal data={tr.profil.lokasi} nama="Pengunjung" warna={WARNA.hijau} lebarLabel={260} />
          <p className="an-sub" style={{ marginTop: 8 }}>{tr.profil.lokasi.length ? `${nf(tr.profil.lokasi.reduce((s, x) => s + x.jumlah, 0))} pengunjung membagikan lokasi dari ${nf(tr.totalSesi)} sesi (${pct(tr.totalSesi ? tr.profil.lokasi.reduce((s, x) => s + x.jumlah, 0) / tr.totalSesi : 0)}).` : 'Belum ada pengunjung yang membagikan lokasi.'}</p>
        </Kartu>
        <Kartu judul="Sumber kunjungan" sub="Dari mana pengunjung datang."><BarHorizontal data={tr.profil.sumber} nama="Sesi" warna={WARNA.ungu} lebarLabel={170} /></Kartu>
        <Kartu judul="Perangkat"><BarHorizontal data={tr.profil.perangkat} nama="Sesi" warna={WARNA.teal} lebarLabel={90} /></Kartu>
        <Kartu judul="Peramban"><BarHorizontal data={tr.profil.peramban} nama="Sesi" warna={WARNA.amber} lebarLabel={170} /></Kartu>
        <Kartu judul="Bahasa peramban"><BarHorizontal data={tr.profil.bahasa} nama="Sesi" warna={WARNA.hijau} lebarLabel={110} /></Kartu>
        <div className="an-note">Wilayah dihitung dari <strong>zona waktu</strong> peramban, bukan alamat IP, sehingga hanya membedakan WIB/WITA/WIT atau luar negeri — belum bisa menunjukkan kota (mis. Yogyakarta vs Jakarta). Tidak ada alamat IP atau layanan pihak ketiga yang dipakai.</div>
        <Kartu judul="Bagian situs paling sering dikunjungi" sub="Berdasarkan segmen pertama alamat."><BarHorizontal data={tr.halamanTeratas} nama="Kunjungan" lebarLabel={120} /></Kartu>
        <Kartu judul="Berita terpopuler"><BarHorizontal data={tr.beritaTeratas.map((x) => ({ nama: x.judul.slice(0, 28), jumlah: x.views }))} nama="Dibaca" warna={WARNA.ungu} lebarLabel={170} /></Kartu>
        <Kartu judul="Karya terpopuler"><BarHorizontal data={tr.karyaTeratas.map((x) => ({ nama: x.judul.slice(0, 28), jumlah: x.views }))} nama="Dibaca" warna={WARNA.hijau} lebarLabel={170} /></Kartu>
        <Kartu judul="Dokumen terpopuler"><BarHorizontal data={tr.dokumenTeratas.map((x) => ({ nama: x.judul.slice(0, 28), jumlah: x.views }))} nama="Dibuka" warna={WARNA.teal} lebarLabel={170} /></Kartu>
      </>))}
    </div>
  );
};

export default AdminMonitoring;
