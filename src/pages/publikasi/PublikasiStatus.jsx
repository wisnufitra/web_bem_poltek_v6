import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { db } from "../../firebase/firebaseConfig"; // Pastikan path ini benar sesuai struktur folder Anda
import { collection, query, where, getDocs } from "firebase/firestore";
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2, Printer, Copy, ArrowLeft,
  Clock, XCircle, BookOpen, AlertTriangle
} from 'lucide-react';
import logo from "../../assets/logo-bempoltek.png"; // Pastikan path logo benar
import { notify } from '../../utils/notify';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { styleSheet } from './PublikasiStatus.styles';

// decodeURIComponent melempar URIError untuk tautan rusak: jangan sampai halaman crash.
const safeDecode = (value) => { try { return decodeURIComponent(value); } catch (e) { return String(value || ''); } };

const PublikasiStatus = () => {
  const { t } = useI18n();
  const { id } = useParams();
  const location = useLocation(); // Mengambil data dari redirect setelah submit

  // 1. Cek apakah ada data bawaan dari proses Submit sebelumnya?
  const [data, setData] = useState(location.state?.receiptData || null);

  // 2. Jika tidak ada data bawaan, berarti user akses via Link, maka loading = true
  const [loading, setLoading] = useState(!location.state?.receiptData);

  // 3. State khusus jika kena blokir Security Rules (Status Pending/Rejected)
  const [permissionError, setPermissionError] = useState(false);
  // 4. Galat jaringan/lainnya (bukan izin): jangan disamarkan sebagai "dokumen tidak ditemukan"
  const [fetchError, setFetchError] = useState(false);

  // Decode ID dari URL
  const submissionID = safeDecode(id);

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
        // Jika errornya karena permission (query ke `repository` hanya boleh bagi admin/pemilik karya): dokumen belum
        // terbit ATAU ID tidak ada -- aturan tidak membedakan keduanya, jadi pesannya juga tidak boleh membedakan.
        if (err.code === 'permission-denied') {
            setPermissionError(true);
        } else {
            setFetchError(true);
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
     const text = `${data.penulis?.[0]?.nama || t('publikasi.unknownAuthor')} et al. (${year}). ${data.judul}. Repository BEM Poltek Nuklir.`;
     if (!navigator.clipboard || !navigator.clipboard.writeText) { notify(t('publikasi.copyUnsupported')); return; }
     navigator.clipboard.writeText(text).then(() => notify(t('publikasi.citationCopied'))).catch(() => notify(t('publikasi.copyFailed')));
  };

  // --- VIEW: LOADING ---
  if (loading) return (
    <div className="status-page-wrapper center-content" role="status">
       <div className="spinner"></div>
       <p>{t('publikasi.statusLoading')}</p>
       <InlineCss css={styleSheet} />
    </div>
  );

  // --- VIEW: GALAT JARINGAN ---
  if (fetchError) return (
    <div className="status-page-wrapper center-content" role="alert">
       <InlineCss css={styleSheet} />
       <AlertTriangle size={64} color="#f59e0b" style={{marginBottom: '20px'}} aria-hidden="true"/>
       <h2>{t('publikasi.statusErrorTitle')}</h2>
       <p>{t('publikasi.statusErrorDesc')}</p>
       <Link to="/publikasi" className="btn-back">{t('publikasi.backToFront')}</Link>
    </div>
  );

  // --- VIEW: PERMISSION DENIED (belum terbit atau ID tidak ada) ---
  if (permissionError) {
      return (
        <div className="status-page-wrapper center-content">
           <InlineCss css={styleSheet} />
           <Clock size={64} color="#f59e0b" style={{marginBottom: '20px'}} aria-hidden="true"/>
           <h2 style={{color:'#0f172a', margin: '0 0 10px'}}>{t('publikasi.statusHiddenTitle')}</h2>
           <div className="card-message">
             <p>
               {t('publikasi.statusHiddenDesc', { id: submissionID })}
             </p>
             <p className="privacy-note">
               <AlertTriangle size={16} aria-hidden="true" style={{display:'inline', marginBottom:'-2px'}}/>
               {t('publikasi.statusHiddenPrivacy')}
             </p>
             <hr style={{margin: '20px 0', borderTop: '1px solid #e2e8f0'}}/>
             <p className="small-note">
               {t('publikasi.statusHiddenNote')}
             </p>
           </div>
           <Link to="/admin/publikasi/riwayat" className="btn-back" style={{ marginBottom: 12 }}>{t('publikasi.blockedMyWorks')}</Link>
           <Link to="/publikasi" className="btn-back"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToFront')}</Link>
        </div>
      );
  }

  // --- VIEW: NOT FOUND (ID Salah) ---
  if (!data) return (
    <div className="status-page-wrapper center-content">
       <InlineCss css={styleSheet} />
       <XCircle size={64} color="#ef4444" style={{marginBottom: '20px'}} aria-hidden="true"/>
       <h2>{t('publikasi.detailNotFoundTitle')}</h2>
       <p style={{ overflowWrap: 'anywhere' }}>{t('publikasi.statusNotRegistered', { id: submissionID })}</p>
       <Link to="/publikasi" className="btn-back">{t('publikasi.backToFront')}</Link>
    </div>
  );

  // --- VIEW: MAIN CONTENT (Sukses Submit / Approved) ---
  const isApproved = data.status === 'approved';
  const isRejected = data.status === 'rejected';

  // Menentukan tanggal tampilan (prioritas: format string -> tanggal input -> sekarang)
  const tglDokumen = (v) => { const d = v?.toDate ? v.toDate() : (typeof v?.seconds === 'number' ? new Date(v.seconds * 1000) : null); return d && !isNaN(d) ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'; };
  const tglTtd = tglDokumen(isApproved ? (data.approved_at || data.updated_at) : data.created_at);
  const displayDate = data.created_at_fmt || data.created_at_date || data.tanggal_publikasi || '-';

  const statusText = data.status === 'pending' ? t('publikasi.statusBadgePending') : (data.status === 'approved' ? t('publikasi.statusBadgeApproved') : data.status === 'rejected' ? t('publikasi.statusBadgeRejected') : (data.status || '-').toUpperCase());

  return (
    <div className="status-page-wrapper">
      <InlineCss css={styleSheet} />

      <div className="receipt-container">
        <div className="card receipt-card">

          {/* === TAMPILAN WEB === */}
          <div className="screen-success-view">
            <div className="success-header">
              <div className={`icon-wrapper-check ${data.status}`}>
                {isApproved ? <BookOpen size={48} aria-hidden="true"/> : isRejected ? <XCircle size={48} aria-hidden="true"/> : <CheckCircle2 size={48} aria-hidden="true" />}
              </div>

              <h1>
                {isApproved ? t('publikasi.statusApprovedTitle') : isRejected ? t('publikasi.statusRejectedTitle') : t('publikasi.statusSavedTitle')}
              </h1>

              <p>
                {isApproved
                  ? t('publikasi.statusApprovedDesc')
                  : isRejected
                  ? t('publikasi.statusRejectedDesc')
                  : t('publikasi.statusSavedDesc')}
              </p>

              <div className={`status-badge ${data.status}`}>
                {t('publikasi.statusPrefix')} {statusText}
              </div>
            </div>

            <div className="success-actions-grid">
              <div className="action-box highlight">
                <span className="lbl">{t('publikasi.statusDocId')}</span>
                <span className="val code">{data.submission_id}</span>
              </div>
              <div className="action-box">
                <span className="lbl">{t('publikasi.statusAccessLink')}</span>
                <div className="val link disabled">
                  {window.location.origin}/publikasi/...
                </div>
                {!isApproved && (
                    <small style={{color: '#d97706', fontSize: '0.8rem', marginTop: '4px', display:'block'}}>
                    {t('publikasi.statusLinkAfterApproval')}
                    </small>
                )}
              </div>
            </div>

            <div className="citation-box-wrapper">
              <div className="citation-box">
                  <p>"{data.penulis?.[0]?.nama || t('publikasi.unknownAuthor')} et al. ({data.tanggal_publikasi?.split('-')[0]}). {data.judul}..."</p>
                  <button type="button" onClick={copyCitation} className="btn-copy"><Copy size={16} aria-hidden="true"/> {t('publikasi.statusCopyCitation')}</button>
              </div>
            </div>
          </div>

          {/* === TAMPILAN CETAK (PRINT ONLY) === */}
          {/* Dokumen cetak = bukti resmi berbahasa Indonesia, sengaja tidak diterjemahkan. */}
          <div className="printable-area">
            <div className="print-header">
              <img loading="lazy" decoding="async" src={logo} alt="Logo" className="print-logo" />
              <div className="print-header-text">
                <h2>BADAN EKSEKUTIF MAHASISWA</h2>
                <h3>POLITEKNIK TEKNOLOGI NUKLIR INDONESIA</h3>
                <p>Sistem Repositori Ilmiah Digital (Open Access)<br/>Jl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281</p>
              </div>
            </div>
            <div className="print-divider-thick"></div>

            <div className="print-doc-title">
              <h1>{isApproved ? "BUKTI PENERBITAN DIGITAL" : "TANDA TERIMA PENYERAHAN DOKUMEN"}</h1>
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
                  <tr><td className="td-label">Tanggal Submit</td><td className="td-val">{displayDate}</td></tr>
                  <tr><td className="td-label">Status Terkini</td><td className="td-val" style={{textTransform:'uppercase', fontWeight:'bold'}}>{data.status}</td></tr>
                </tbody>
              </table>

              <div className="print-footer-grid">
                <div className="qr-section">
                  <QRCodeSVG value={window.location.href} size={100} level="M" className="qr-img" />
                  <span>Scan untuk Validasi</span>
                </div>
                <div className="signature-section">
                  <p>Sleman, {tglTtd}</p>
                  <div className="digital-stamp">
                    <span>{isApproved ? "PUBLISHED / VALID" : "TERVERIFIKASI SISTEM"}</span>
                    <small>REPOSITORY BEM</small>
                  </div>
                  <p className="signer-name">Admin Repository</p>
                </div>
              </div>
            </div>
            <div className="print-bottom-footer">
              <p>Dokumen ini diterbitkan secara elektronik oleh sistem Repository BEM KM Poltek Nuklir dan sah tanpa tanda tangan basah. Keaslian dapat diperiksa dengan memindai kode QR.</p>
            </div>
          </div>

          {/* ACTIONS BUTTONS */}
          <div className="receipt-actions">
            <button type="button" onClick={handlePrint} className="action-button primary"><Printer size={18} aria-hidden="true" /> {t('publikasi.statusPrint')}</button>
            <Link to="/publikasi" className="action-button secondary"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToFront')}</Link>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PublikasiStatus;
