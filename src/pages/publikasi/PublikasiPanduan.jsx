import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, UploadCloud, FileText, UserPlus, Save, Sparkles, Award } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiPanduan.styles';

const DEFAULT_STEPS = [
  {
    judul: 'Login / Buat Akun',
    deskripsi: 'Syarat mutlak sebelum mengunggah adalah Anda harus memiliki akun di sistem BEM Poltek Nuklir. Silakan Daftar/Login menggunakan email aktif Anda melalui pojok kanan atas halaman. Setelah login, masuk ke menu "Karya Tulis Saya".',
  },
  {
    judul: 'Persiapan Berkas Utama',
    deskripsi: 'Siapkan naskah karya ilmiah Anda dalam bentuk format PDF (Maksimal 10 MB). Pastikan file tidak dikunci (password protected). Untuk PKL/Skripsi, lembar pengesahan ber-ttd dosen harap disatukan di halaman awal PDF.',
  },
  {
    judul: 'Isi Formulir (Dibantu AI)',
    deskripsi: 'Klik tombol Upload Karya Baru di Dashboard Anda. Isi formulir 4 langkah yang disediakan (Mulai dari Judul, Abstrak, hingga Tim Penulis). Manfaatkan tombol AI Assistant berwarna ungu untuk mempercepat menerjemahkan bahasa Inggris dan merapikan daftar pustaka Anda.',
  },
  {
    judul: 'Simpan Draf / Ajukan Verifikasi',
    deskripsi: 'Di langkah terakhir, Anda harus menyetujui pernyataan integritas dan memilih Hak Akses (Open Access/Embargo). Jika berkas belum lengkap, klik Simpan Draf. Jika sudah yakin, klik tombol biru Ajukan Verifikasi untuk mengirimnya ke meja Admin.',
  },
  {
    judul: 'Cetak Tanda Terima (Pending)',
    deskripsi: 'Selamat! Karya Anda sekarang masuk antrean verifikasi Admin (berstatus Pending). Anda bisa langsung mencetak Resi Bukti Submit dari menu Karya Saya sebagai bukti awal bahwa berkas telah diserahkan ke sistem.',
  },
  {
    judul: 'Dapatkan LoA Resmi',
    deskripsi: 'Jika naskah Anda disetujui, Anda akan mendapat notifikasi Email dan statusnya berubah menjadi Approved. Tombol hijau baru akan muncul di Dashboard Anda untuk mengunduh dokumen Letter of Acceptance (LoA) resmi dengan cap digital QR Code untuk keperluan Yudisium.',
  },
];

const STEP_ICONS = [UserPlus, FileText, Sparkles, Save, UploadCloud, Award];
const STEP_COLORS = ['blue', 'blue', 'purple', 'orange', 'green', 'green'];

const PublikasiPanduan = () => {
  const [panduanSteps, setPanduanSteps] = useState(DEFAULT_STEPS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().panduanSteps) && snap.data().panduanSteps.length > 0) {
        setPanduanSteps(snap.data().panduanSteps);
      }
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiPanduan'); setLoading(false); });
    return () => unsub();
  }, []);

  return (
    <div className="page-wrapper">
      {/* --- Navigation Bar --- */}
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18}/> Kembali ke Repository</Link>
            <div className="nav-title">Panduan Unggah Karya</div>
         </div>
      </nav>

      {/* --- Main Content --- */}
      <div className="content-container">
         {/* Header Section */}
         <div className="header-hero">
            <div className="hero-icon">
                <UploadCloud size={40} strokeWidth={1.5} />
            </div>
            <h1>Cara Unggah Karya Ilmiah</h1>
            <p>Panduan lengkap mempublikasikan karya Anda ke Repository Politeknik Teknologi Nuklir Indonesia hingga mendapatkan bukti Tanda Terima dan LoA.</p>
         </div>

         {/* Timeline Steps */}
         <div className="timeline" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s' }}>
            {panduanSteps.map((step, idx) => {
               const isLast = idx === panduanSteps.length - 1;
               const Icon = STEP_ICONS[idx % STEP_ICONS.length];
               const color = STEP_COLORS[idx % STEP_COLORS.length];
               return (
                  <div className="timeline-item" key={idx}>
                     <div className="marker-col">
                        {isLast ? (
                           <div className="marker check"><Award size={20}/></div>
                        ) : (
                           <div className="marker">{idx + 1}</div>
                        )}
                        {!isLast && <div className="line"></div>}
                     </div>
                     <div className="content-col">
                        <div className={isLast ? 'step-card success' : 'step-card'}>
                           <div className="step-header">
                              <Icon size={20} className={`step-icon ${color}`}/>
                              <h3>{step.judul}</h3>
                           </div>
                           <p>{step.deskripsi}</p>
                        </div>
                     </div>
                  </div>
               );
            })}
         </div>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiPanduan;
