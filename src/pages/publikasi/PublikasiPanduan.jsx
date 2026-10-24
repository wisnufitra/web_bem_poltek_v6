import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, UploadCloud, FileText, UserPlus, Save, Sparkles, Award } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';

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
    });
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

      <style>{`
        /* --- Global Layout --- */
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; color: #0f172a; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 900px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
        .back-link:hover { color: #0f172a; transform: translateX(-3px); }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 800px; margin: 40px auto; padding: 0 20px 80px; }

        /* --- Hero Section --- */
        .header-hero { text-align: center; margin-bottom: 60px; max-width: 600px; margin-left: auto; margin-right: auto; }
        .hero-icon { width: 80px; height: 80px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
        .header-hero h1 { margin: 0 0 12px; color: #0f172a; font-size: 2rem; letter-spacing: -0.5px; }
        .header-hero p { color: #64748b; font-size: 1.1rem; line-height: 1.6; }

        /* --- Timeline CSS --- */
        .timeline { position: relative; max-width: 700px; margin: 0 auto; }

        .timeline-item { display: flex; gap: 24px; position: relative; }

        .marker-col { display: flex; flex-direction: column; align-items: center; min-width: 40px; }
        .marker { width: 40px; height: 40px; border-radius: 50%; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; z-index: 2; flex-shrink: 0; border: 4px solid #f8fafc; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .marker.check { background: #16a34a; }

        .line { width: 2px; background: #e2e8f0; flex-grow: 1; margin: 4px 0; min-height: 40px; }

        .content-col { padding-bottom: 40px; width: 100%; }

        .step-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
        .step-card:hover { border-color: #94a3b8; transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); }
        .step-card.success { background: #f0fdf4; border-color: #bbf7d0; }

        .step-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
        .step-icon { flex-shrink: 0; }
        .step-icon.blue { color: #2563eb; }
        .step-icon.green { color: #16a34a; }
        .step-icon.purple { color: #9333ea; }
        .step-icon.orange { color: #ea580c; }

        .step-card h3 { margin: 0; font-size: 1.15rem; color: #0f172a; }
        .step-card p { margin: 0; color: #475569; line-height: 1.6; font-size: 0.95rem; }

        .text-link { color: #2563eb; text-decoration: none; font-weight: 500; }
        .text-link:hover { text-decoration: underline; }

        /* Responsive Fixes */
        @media (max-width: 640px) {
           .timeline-item { gap: 16px; }
           .marker { width: 32px; height: 32px; font-size: 0.9rem; }
           .header-hero h1 { font-size: 1.75rem; }
           .step-card { padding: 20px; }
        }
      `}</style>
    </div>
  );
};

export default PublikasiPanduan;
