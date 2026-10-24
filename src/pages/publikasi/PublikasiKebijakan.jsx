import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';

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
    });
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

      <style>{`
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 800px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; }
        .back-link:hover { color: #0f172a; }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 800px; margin: 40px auto; padding: 0 20px 60px; }

        .doc-paper { background: white; padding: 60px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
        .doc-head { text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 30px; margin-bottom: 30px; }
        .doc-icon { color: #16a34a; margin-bottom: 16px; }
        .doc-head h1 { margin: 0 0 8px; color: #0f172a; font-size: 1.8rem; }
        .doc-head p { color: #64748b; font-size: 0.9rem; }

        .doc-body h3 { color: #0f172a; margin-top: 35px; margin-bottom: 12px; font-size: 1.15rem; font-weight: 700; border-left: 4px solid #16a34a; padding-left: 10px; }
        .doc-body p { color: #475569; line-height: 1.8; margin-bottom: 16px; text-align: justify; }
        .doc-body ul { padding-left: 20px; color: #475569; margin-bottom: 20px; }
        .doc-body li { margin-bottom: 8px; line-height: 1.6; text-align: justify; }

        @media (max-width: 600px) {
           .doc-paper { padding: 30px; }
        }
      `}</style>
    </div>
  );
};

export default PublikasiKebijakan;
