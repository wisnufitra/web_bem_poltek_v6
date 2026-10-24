import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { db } from "../../firebase/firebaseConfig"; // Pastikan path ini benar sesuai struktur folder Anda
import { collection, query, where, getDocs } from "firebase/firestore";
import { 
  CheckCircle2, Printer, Copy, ArrowLeft, 
  Clock, XCircle, BookOpen, AlertTriangle 
} from 'lucide-react';
import logo from "../../assets/logo-bempoltek.png"; // Pastikan path logo benar
import { notify } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { styleSheet } from './PublikasiStatus.styles';

const PublikasiStatus = () => {
  const { id } = useParams();
  const location = useLocation(); // Mengambil data dari redirect setelah submit
  
  // 1. Cek apakah ada data bawaan dari proses Submit sebelumnya?
  const [data, setData] = useState(location.state?.receiptData || null);
  
  // 2. Jika tidak ada data bawaan, berarti user akses via Link, maka loading = true
  const [loading, setLoading] = useState(!location.state?.receiptData);
  
  // 3. State khusus jika kena blokir Security Rules (Status Pending/Rejected)
  const [permissionError, setPermissionError] = useState(false);

  // Decode ID dari URL
  const submissionID = decodeURIComponent(id);

  useEffect(() => {
    // Jika data sudah ada (baru saja submit), tidak perlu fetch ke Firebase
    if (data) {
        setLoading(false);
        return;
    }

    const fetchData = async () => {
      try {
        const q = query(
          collection(db, "repository"), 
          where("submission_id", "==", submissionID)
        );
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const docData = querySnapshot.docs[0].data();
          
          // Format tanggal dari Firestore Timestamp ke String
          const formattedDate = docData.created_at?.toDate 
            ? docData.created_at.toDate().toLocaleDateString('id-ID', { 
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' 
              }) 
            : docData.tanggal_publikasi;

          setData({
            ...docData,
            created_at_fmt: formattedDate
          });
        } else {
          setData(null);
        }
      } catch (err) {
        console.error("Error fetching status:", err);
        // Jika errornya karena permission (artinya data ada tapi status pending/rejected & user tidak login)
        if (err.code === 'permission-denied') {
            setPermissionError(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [submissionID, data]);

  // --- ACTIONS ---
  const handlePrint = () => {
    setTimeout(() => window.print(), 500);
  };

  const copyCitation = () => {
     if(!data) return;
     const year = data.tanggal_publikasi ? data.tanggal_publikasi.split('-')[0] : new Date().getFullYear();
     const text = `${data.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'} et al. (${year}). ${data.judul}. Repository BEM KM Poltek Nuklir.`;
     navigator.clipboard.writeText(text);
     notify("Kutipan disalin!");
  };

  // --- VIEW: LOADING ---
  if (loading) return (
    <div className="status-page-wrapper center-content">
       <div className="spinner"></div>
       <p>Memuat status publikasi...</p>
       <InlineCss css={styleSheet} />
    </div>
  );

  // --- VIEW: PERMISSION DENIED (Status Pending/Rejected di Sesi Baru) ---
  if (permissionError) {
      return (
        <div className="status-page-wrapper center-content">
           <InlineCss css={styleSheet} />
           <Clock size={64} color="#f59e0b" style={{marginBottom: '20px'}}/>
           <h2 style={{color:'#0f172a', margin: '0 0 10px'}}>Status: Sedang Diproses</h2>
           <div className="card-message">
             <p>
               Dokumen dengan ID <strong>{submissionID}</strong> saat ini masih dalam antrean verifikasi atau memerlukan revisi.
             </p>
             <p className="privacy-note">
               <AlertTriangle size={16} style={{display:'inline', marginBottom:'-2px'}}/> 
               Demi keamanan & privasi, detail lengkap dokumen belum dapat ditampilkan ke publik hingga status berubah menjadi <strong>Disetujui (Approved)</strong>.
             </p>
             <hr style={{margin: '20px 0', borderTop: '1px solid #e2e8f0'}}/>
             <p className="small-note">
               Silakan cek kotak masuk email Anda secara berkala untuk notifikasi persetujuan atau revisi dari Admin.
             </p>
           </div>
           <Link to="/publikasi" className="btn-back"><ArrowLeft size={18}/> Kembali ke Depan</Link>
        </div>
      );
  }

  // --- VIEW: NOT FOUND (ID Salah) ---
  if (!data) return (
    <div className="status-page-wrapper center-content">
       <InlineCss css={styleSheet} />
       <XCircle size={64} color="#ef4444" style={{marginBottom: '20px'}}/>
       <h2>Dokumen Tidak Ditemukan</h2>
       <p>ID: <strong>{submissionID}</strong> tidak terdaftar di sistem kami.</p>
       <Link to="/publikasi" className="btn-back">Kembali ke Depan</Link>
    </div>
  );

  // --- VIEW: MAIN CONTENT (Sukses Submit / Approved) ---
  const isApproved = data.status === 'approved';
  const isRejected = data.status === 'rejected';
  
  // Menentukan tanggal tampilan (prioritas: format string -> tanggal input -> sekarang)
  const displayDate = data.created_at_fmt || data.created_at_date || data.tanggal_publikasi || new Date().toLocaleDateString('id-ID');

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.href)}`;

  return (
    <div className="status-page-wrapper">
      <InlineCss css={styleSheet} />

      <div className="receipt-container">
        <div className="card receipt-card">
          
          {/* === TAMPILAN WEB === */}
          <div className="screen-success-view">
            <div className="success-header">
              <div className={`icon-wrapper-check ${data.status}`}>
                {isApproved ? <BookOpen size={48}/> : isRejected ? <XCircle size={48}/> : <CheckCircle2 size={48} />}
              </div>
              
              <h1>
                {isApproved ? "Karya Telah Terbit" : isRejected ? "Pengajuan Ditolak" : "Berhasil Disimpan"}
              </h1>
              
              <p>
                {isApproved 
                  ? "Selamat! Karya Anda telah lolos verifikasi dan sudah dapat diakses publik." 
                  : isRejected 
                  ? "Mohon maaf, karya Anda belum memenuhi kriteria. Cek email untuk detail revisi."
                  : "Karya Anda telah tersimpan di sistem Repository dan saat ini berstatus Menunggu Verifikasi."}
              </p>

              <div className={`status-badge ${data.status}`}>
                Status: {data.status === 'pending' ? 'MENUNGGU VERIFIKASI' : (data.status || '-').toUpperCase()}
              </div>
            </div>

            <div className="success-actions-grid">
              <div className="action-box highlight">
                <span className="lbl">ID Dokumen</span>
                <span className="val code">{data.submission_id}</span>
              </div>
              <div className="action-box">
                <span className="lbl">Link Akses</span>
                <div className="val link disabled">
                  {window.location.origin}/publikasi/...
                </div>
                {!isApproved && (
                    <small style={{color: '#d97706', fontSize: '0.8rem', marginTop: '4px', display:'block'}}>
                    *Link akan aktif setelah disetujui Admin.
                    </small>
                )}
              </div>
            </div>

            <div className="citation-box-wrapper">
              <div className="citation-box">
                  <p>"{data.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'} et al. ({data.tanggal_publikasi?.split('-')[0]}). {data.judul}..."</p>
                  <button onClick={copyCitation} className="btn-copy"><Copy size={16}/> Salin Sitasi</button>
              </div>
            </div>
          </div>

          {/* === TAMPILAN CETAK (PRINT ONLY) === */}
          <div className="printable-area">
            <div className="print-header">
              <img loading="lazy" decoding="async" src={logo} alt="Logo" className="print-logo" />
              <div className="print-header-text">
                <h2>BEM KM POLTEK NUKLIR</h2>
                <h3>SISTEM REPOSITORY KARYA ILMIAH MAHASISWA</h3>
                <p>Jl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281</p>
              </div>
            </div>
            <div className="print-divider-thick"></div>

            <div className="print-doc-title">
              <h1>{isApproved ? "BUKTI PENERBITAN DIGITAL" : "TANDA TERIMA PENYERAHAN"}</h1>
              <p>{isApproved ? "Digital Publication Certificate" : "Submission Receipt"}</p>
            </div>

            <div className="print-body">
              <p>Menerangkan bahwa karya tulis ilmiah dengan rincian berikut tercatat dalam sistem database:</p>
              
              <table className="print-table">
                <tbody>
                  <tr><td className="td-label">ID Dokumen</td><td className="td-val bold">{data.submission_id}</td></tr>
                  <tr><td className="td-label">Judul Karya</td><td className="td-val">{data.judul}</td></tr>
                  <tr><td className="td-label">Jenis Karya</td><td className="td-val">{data.jenis_karya}</td></tr>
                  <tr><td className="td-label">Penulis Utama</td><td className="td-val">{data.penulis?.[0]?.nama || '-'} ({data.penulis?.[0]?.nim || '-'})</td></tr>
                  <tr><td className="td-label">Program Studi</td><td className="td-val">{data.prodi}</td></tr>
                  <tr><td className="td-label">Tanggal Upload</td><td className="td-val">{displayDate}</td></tr>
                  <tr><td className="td-label">Status Terkini</td><td className="td-val" style={{textTransform:'uppercase', fontWeight:'bold'}}>{data.status}</td></tr>
                </tbody>
              </table>

              <div className="print-footer-grid">
                <div className="qr-section">
                  <img loading="lazy" decoding="async" src={qrCodeUrl} alt="QR Code" className="qr-img" />
                  <span>Scan untuk Validasi</span>
                </div>
                <div className="signature-section">
                  <p>Yogyakarta, {new Date().toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}</p>
                  <div className="digital-stamp">
                    <span>{isApproved ? "PUBLISHED / VALID" : "TERVERIFIKASI SISTEM"}</span>
                    <small>REPOSITORY BEM</small>
                  </div>
                  <p className="signer-name">Admin Repository</p>
                </div>
              </div>
            </div>
            <div className="print-bottom-footer">
              <p>Dokumen ini dihasilkan secara otomatis oleh komputer dan sah tanpa tanda tangan basah.</p>
            </div>
          </div>

          {/* ACTIONS BUTTONS */}
          <div className="receipt-actions">
            <button onClick={handlePrint} className="action-button primary"><Printer size={18} /> Cetak Bukti</button>
            <Link to="/publikasi" className="action-button secondary"><ArrowLeft size={18}/> Kembali ke Depan</Link>
          </div>

        </div>
      </div>
    </div>
  );
};

// --- CSS ---

export default PublikasiStatus;