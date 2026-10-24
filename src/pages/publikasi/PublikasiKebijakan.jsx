import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiKebijakan.styles';

const DEFAULT_KEBIJAKAN = {
  terakhirDiperbarui: 'Februari 2026',
  sections: [
    {
      judul: 'Pendahuluan',
      isi: 'Sistem Repository Digital BEM KM Politeknik Teknologi Nuklir Indonesia (Poltek Nuklir - BRIN) berkomitmen tinggi untuk melindungi privasi pengguna dan menghormati Hak Kekayaan Intelektual (HKI) penulis. Kebijakan ini mengikat seluruh pengguna, baik pengunjung publik maupun kontributor karya.',
    },
    {
      judul: 'Pengelolaan Hak Akses & Visibilitas',
      isi: 'Penulis memiliki kendali atas visibilitas karyanya melalui sistem kami. Terdapat tiga skema akses yang diterapkan:\n\n- Open Access: Metadata (Judul, Abstrak) dan dokumen PDF dapat diakses, dibaca, dan diunduh secara bebas oleh publik demi kemajuan ilmu pengetahuan.\n- Internal Campus: Dokumen PDF hanya dapat diakses oleh pihak yang memiliki kredensial (login) aktif sebagai mahasiswa/civitas akademika Poltek Nuklir.\n- Embargo: Dokumen PDF dikunci dan tidak dipublikasikan untuk jangka waktu tertentu (biasanya terkait proses pendaftaran Hak Paten atau publikasi di jurnal berbayar). Metadata tetap terlihat oleh publik.',
    },
    {
      judul: 'Hak Cipta (Copyright) dan Lisensi',
      isi: 'Hak cipta intelektual atas isi karya ilmiah sepenuhnya tetap berada pada Penulis dan/atau Dosen Pembimbing yang bersangkutan. BEM KM Poltek Nuklir tidak mengklaim kepemilikan atas isi karya.\n\nDengan mengunggah karya ke sistem ini, Penulis memberikan lisensi non-eksklusif kepada BEM KM Poltek Nuklir untuk:\n\n- Menyimpan, merawat, dan mem-back up file secara digital.\n- Melakukan alih media/format jika diperlukan demi kelestarian arsip digital.\n- Menampilkannya di internet sesuai dengan batas Visibilitas yang dipilih Penulis.',
    },
    {
      judul: 'Keamanan dan Data Pribadi Pengguna (Uploader)',
      isi: 'Sistem mengumpulkan data pribadi berupa Email dan Nomor WhatsApp dari pengunggah (uploader) untuk keperluan:\n\n- Pengiriman notifikasi otomatis hasil verifikasi (Disetujui/Ditolak).\n- Pengiriman dokumen resmi Letter of Acceptance (LoA).\n- Komunikasi langsung jika terjadi pelanggaran etik atau revisi berat.\n\nKami menjamin bahwa Email dan Nomor WhatsApp tersebut tidak akan dipublikasikan secara terbuka di halaman publik maupun disebarluaskan ke pihak ketiga tanpa izin, kecuali jika diwajibkan oleh hukum.',
    },
    {
      judul: 'Penggunaan Teknologi Artificial Intelligence (AI)',
      isi: 'Sistem ini menggunakan bantuan AI pihak ketiga (melalui integrasi API) murni untuk membantu penulisan (seperti menerjemahkan teks, membuat kata kunci, dan merapikan format pustaka). BEM Poltek Nuklir tidak menggunakan atau melatih (train) isi naskah utuh Anda ke dalam model AI publik.',
    },
    {
      judul: 'Tanggung Jawab dan Pelanggaran Kode Etik',
      isi: 'Penulis bertanggung jawab penuh atas orisinalitas karya yang diunggah. Segala bentuk pelanggaran hukum seperti:\n\n- Plagiarisme atau pencurian karya orang lain.\n- Pemalsuan data penelitian.\n- Pelanggaran hak cipta visual (gambar/tabel) milik pihak ketiga tanpa izin.\n\n...adalah sepenuhnya tanggung jawab pribadi Penulis secara hukum. Jika ditemukan adanya laporan pelanggaran berdasar, BEM KM Poltek Nuklir berhak untuk menghapus (Takedown/Retract) karya tersebut dari sistem secara sepihak dan melaporkannya kepada institusi kampus.',
    },
  ],
};

const renderParagraf = (paragraf, pIdx) => {
  const baris = paragraf.split('\n');
  const semuaBullet = baris.length > 0 && baris.every((b) => b.trim().startsWith('- '));

  if (semuaBullet) {
    return (
      <ul key={pIdx}>
        {baris.map((b, bIdx) => (
          <li key={bIdx}>{b.trim().replace(/^-\s+/, '')}</li>
        ))}
      </ul>
    );
  }

  return (
    <p key={pIdx}>
      {baris.map((b, bIdx) => (
        <React.Fragment key={bIdx}>
          {bIdx > 0 && <br />}
          {b}
        </React.Fragment>
      ))}
    </p>
  );
};

const PublikasiKebijakan = () => {
  const [kebijakan, setKebijakan] = useState(DEFAULT_KEBIJAKAN);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (
        snap.exists() &&
        snap.data().kebijakan &&
        Array.isArray(snap.data().kebijakan.sections) &&
        snap.data().kebijakan.sections.length > 0
      ) {
        setKebijakan(snap.data().kebijakan);
      }
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiKebijakan'); setLoading(false); });
    return () => unsub();
  }, []);

  return (
    <div className="page-wrapper">
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18}/> Kembali ke Repository</Link>
            <div className="nav-title">Kebijakan Privasi & Lisensi</div>
         </div>
      </nav>

      <div className="content-container">
         <div className="doc-paper">
            <div className="doc-head">
               <Shield size={32} className="doc-icon"/>
               <h1>Kebijakan Privasi & Hak Cipta</h1>
               <p>Terakhir diperbarui: {kebijakan.terakhirDiperbarui}</p>
            </div>

            <div className="doc-body" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s' }}>
               {kebijakan.sections.map((section, idx) => (
                  <React.Fragment key={idx}>
                     <h3>{idx + 1}. {section.judul}</h3>
                     {section.isi.split('\n\n').map((paragraf, pIdx) => renderParagraf(paragraf, pIdx))}
                  </React.Fragment>
               ))}
            </div>
         </div>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiKebijakan;
