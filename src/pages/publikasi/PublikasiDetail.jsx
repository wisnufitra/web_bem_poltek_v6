import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { useParams, Link } from "react-router-dom";
import { db } from "../../firebase/firebaseConfig";
import { collection, query, where, getDocs, updateDoc, doc, increment, limit, orderBy } from "firebase/firestore";
import { QRCodeSVG } from 'qrcode.react';
import { catatHit } from '../../utils/hitHarian';
import {
  FileText, Calendar, User, Download, Eye, ArrowLeft,
  Quote, Share2, Tag, Globe, AlertCircle, Maximize2,
  Check, Copy, Linkedin, MessageCircle, GraduationCap, Mail, BookOpen,
  Clock, XCircle, ArrowRight
} from 'lucide-react';
import { notify } from '../../utils/notify';
import { setPageMeta } from '../../utils/pageMeta';
import { scholarSlug, scholarPdfPath } from '../../utils/scholarSlug';
import PdfViewer from '../../components/publikasi/PdfViewer';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1, INLINE_CSS_2, INLINE_CSS_3 } from './PublikasiDetail.styles';

// decodeURIComponent melempar URIError untuk tautan rusak (mis. "%E0%A4%A"): jangan sampai halaman crash.
const safeDecode = (value) => { try { return decodeURIComponent(value); } catch (e) { return String(value || ''); } };

// Hanya karya Embargoed yang tidak membawa tautan berkas di cermin publik (lihat src/utils/publikasiMirror.ts);
// tampilkan keterangan, bukan pratinjau/unduhan kosong. "Internal Campus" tetap terbuka dibaca siapa pun.
const isRestricted = (d) => !!d && d.visibilitas === 'Embargoed';

// Daftar PDF yang sudah disalin ke Hosting (dibuat skrip build-scholar). Bila tidak ada/rusak -> kosong -> pratinjau lama.
let pdfManifestPromise = null;
const loadPdfManifest = () => {
  if (!pdfManifestPromise) {
    pdfManifestPromise = fetch('/pdf/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : {})).then((j) => (j && typeof j === 'object' ? j : {})).catch(() => ({}));
  }
  return pdfManifestPromise;
};

const PublikasiDetail = () => {
  const { t, formatDate } = useI18n();
  const { id } = useParams();
  const decodedID = safeDecode(id);

  const [data, setData] = useState(null);
  const [relatedDocs, setRelatedDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  const incrementedID = useRef(null);
  const viewerRef = useRef(null);
  const [pdfManifest, setPdfManifest] = useState({});
  useEffect(() => { let on = true; loadPdfManifest().then((m) => { if (on) setPdfManifest(m); }); return () => { on = false; }; }, []);
  useEffect(() => {
    if (data && data.judul && data.status === 'approved') {
      setPageMeta({ title: data.judul, description: String(data.abstrak || '').replace(/^\s*abstrak\s*/i, ''), path: `/publikasi/${encodeURIComponent(decodedID)}` });
    }
  }, [data, decodedID]);
  const localPdf = data && !isRestricted(data) && pdfManifest[scholarSlug(data.submission_id)] ? scholarPdfPath(data.submission_id) : null;
  const toggleFullscreen = () => {
    const el = viewerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.();
  };

  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchData = async () => {
      setLoading(true);
      setError(false);
      setData(null);
      setRelatedDocs([]);

      try {
        // --- 1. FETCH DOKUMEN UTAMA ---
        // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): baca dari mirror non-PII
        // repository_public — repository/{docId} tidak lagi bisa dibaca publik (mengandung
        // email_kontak & no_wa). Setiap doc di repository_public sudah pasti approved.
        let q = query(
            collection(db, "repository_public"),
            where("submission_id", "==", decodedID),
            where("status", "==", "approved")
        );

        let querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            // Cek Admin Logic (sama seperti sebelumnya)
            const qAdmin = query(collection(db, "repository"), where("submission_id", "==", decodedID));
            try {
                const snapAdmin = await getDocs(qAdmin);
                if (!snapAdmin.empty) {
                    const docData = snapAdmin.docs[0];
                    setData({ id: docData.id, ...docData.data() });
                } else {
                    setError(true);
                }
            } catch (adminErr) {
                if (adminErr.code === 'permission-denied') {
                    // Bagi selain admin, query ke `repository` SELALU ditolak aturan, baik dokumennya ada (belum terbit) maupun
                    // tidak ada. Jadi di sini tidak bisa dibedakan: jangan mengaku "sedang diverifikasi", cukup katakan belum terbit.
                    setData({ status: 'unavailable', submission_id: decodedID });
                    setError(false);
                } else {
                    setError(true);
                }
            }
        } else {
            // Dokumen Ketemu & Approved
            const docData = querySnapshot.docs[0];
            const realData = { id: docData.id, ...docData.data() };
            setData(realData);

            // PERBAIKAN KEAMANAN KRITIS (2026-07-30): counter views publik sekarang di repository_public.
            // Guard status==='approved' karena docData di sini selalu berasal dari cabang approved (bukan admin-fallback).
            if (incrementedID.current !== docData.id && realData.status === 'approved') {
                updateDoc(doc(db, "repository_public", docData.id), { views: increment(1) }).catch(() => {});
                incrementedID.current = docData.id;
                catatHit('karya', docData.id);
            }

            // --- 2. FETCH DOKUMEN TERKAIT ---
            if (realData.prodi) {
                try {
                    const qRelated = query(
                        collection(db, "repository_public"),
                        where("status", "==", "approved"),
                        where("prodi", "==", realData.prodi),
                        orderBy("updated_at", "desc"), // repository_public tidak punya created_at
                        limit(5)
                    );

                    const snapRelated = await getDocs(qRelated);
                    const relatedList = snapRelated.docs
                        .map(d => ({ id: d.id, ...d.data() }))
                        .filter(d => d.submission_id !== realData.submission_id)
                        .slice(0, 3);

                    setRelatedDocs(relatedList);
                } catch (errRelated) {
                    console.log("Related warning:", errRelated.message);
                }
            }
        }
      } catch (err) {
        console.error("Error fetching doc:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [decodedID]);

  const handleDownload = () => {
    if (data && data.file_url) {
      // PERBAIKAN KEAMANAN KRITIS (2026-07-30): counter downloads publik sekarang di repository_public.
      // Guard status==='approved' agar tidak mencoba update dokumen yang tidak ada di sana
      // (mis. saat data berasal dari cabang admin-fallback untuk dokumen belum approved).
      if (data.status === 'approved') {
        updateDoc(doc(db, "repository_public", data.id), { downloads: increment(1) }).catch(() => {});
        catatHit('karya', data.id, 'downloads', false);
      }
      window.open(localPdf || safeHref(data.file_url), '_blank', 'noopener,noreferrer');
    }
  };

  const tahunKarya = () => (data.tanggal_publikasi ? data.tanggal_publikasi.split('-')[0] : (data.updated_at?.toDate ? data.updated_at.toDate().getFullYear() : new Date().getFullYear()));

  const copyCitation = () => {
    const text = `${data.penulis?.[0]?.nama || t('publikasi.unknownAuthor')} et al. (${tahunKarya()}). ${data.judul}. Repository BEM Poltek Nuklir.`;
    if (!navigator.clipboard || !navigator.clipboard.writeText) { notify(t('publikasi.copyUnsupported')); return; }
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => notify(t('publikasi.copyFailed')));
  };

  const downloadCitation = (format) => {
      const year = tahunKarya();
      const authorName = data.penulis?.[0]?.nama?.split(' ').pop() || 'Penulis';
      const filename = `citation-${data.submission_id}.${format}`;

      let content = "";
      if (format === 'bib') {
          content = `@article{${authorName}${year}, title={${data.judul}}, author={${(data.penulis || []).map(p => p.nama).join(' and ')}}, year={${year}}, publisher={Poltek Nuklir}, url={${window.location.href}}}`;
      } else if (format === 'ris') {
          content = `TY  - JOUR\nTI  - ${data.judul}\n${(data.penulis || []).map(p => `AU  - ${p.nama}`).join('\n')}\nPY  - ${year}\nPB  - Poltek Nuklir\nUR  - ${window.location.href}\nER  -`;
      }

      const element = document.createElement("a");
      const file = new Blob([content], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = filename;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
  };

  const formatTanggal = (dateString) => {
    if (!dateString) return "-";
    return formatDate(dateString, { year: 'numeric', month: 'long', day: 'numeric' }) || "-";
  };

  const shareLink = window.location.href;
  const shareToWA = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${t('publikasi.shareText')} ${data.judul} - ${shareLink}`)}`, '_blank', 'noopener,noreferrer');
  const shareToLinkedIn = () => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareLink)}`, '_blank', 'noopener,noreferrer');

  const getPreviewLink = (url) => {
    if (!url) return "";
    return url.replace(/\/view.*/, '/preview').replace(/\/edit.*/, '/preview');
  };

  // --- RENDER LOADING ---
  if (loading) return (
    <div className="loader-container" role="status">
       <div className="spinner"></div>
       <p>{t('publikasi.detailLoading')}</p>
       <InlineCss css={INLINE_CSS_1} />
    </div>
  );

  // --- RENDER ERROR ---
  if (error) return (
    <div className="error-container">
      <AlertCircle size={48} aria-hidden="true" />
      <h2>{t('publikasi.detailNotFoundTitle')}</h2>
      <p>{t('publikasi.detailNotFoundDesc', { id: decodedID })}</p>
      <Link to="/publikasi" className="btn-back">{t('publikasi.backToRepo')}</Link>
      <InlineCss css={`.error-container { text-align: center; padding: 100px 20px; color: #64748b; display: flex; flex-direction: column; align-items: center; } .error-container p { overflow-wrap: anywhere; } .btn-back { margin-top: 20px; background: #0f172a; color: white; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; }`} />
    </div>
  );

  // --- RENDER BLOCKED ---
  if (data && data.status !== 'approved') {
    return (
      <div className="detail-wrapper">
        <nav className="detail-nav">
           {/* Perbaikan Class Name agar tidak merusak Navbar Utama */}
           <div className="detail-nav-content"><Link to="/publikasi" className="detail-nav-back"><ArrowLeft size={18} aria-hidden="true" /> {t('publikasi.back')}</Link></div>
        </nav>
        <div className="block-container">
           {data.status === 'pending' ? (
             <>
               <Clock size={64} color="#f59e0b" aria-hidden="true" />
               <h2>{t('publikasi.blockedPendingTitle')}</h2>
               <p>{t('publikasi.blockedPendingDesc')}</p>
               <div className="status-pill pending">{t('publikasi.blockedPendingPill')}</div>
             </>
           ) : data.status === 'unavailable' ? (
             <>
               <Clock size={64} color="#f59e0b" aria-hidden="true" />
               <h2>{t('publikasi.blockedUnavailableTitle')}</h2>
               <p>{t('publikasi.blockedUnavailableDesc')}</p>
               <div className="status-pill pending">{t('publikasi.blockedUnavailablePill')}</div>
               <Link to="/admin/publikasi/riwayat" className="btn-back-home" style={{ marginBottom: 12 }}>{t('publikasi.blockedMyWorks')}</Link>
             </>
           ) : (
             <>
               <XCircle size={64} color="#ef4444" aria-hidden="true" />
               <h2>{t('publikasi.blockedRejectedTitle')}</h2>
               <p>{t('publikasi.blockedRejectedDesc')}</p>
               <div className="status-pill rejected">{t('publikasi.blockedRejectedPill')}</div>
             </>
           )}
           <Link to="/publikasi" className="btn-back-home">{t('publikasi.blockedFindOther')}</Link>
        </div>
        <InlineCss css={INLINE_CSS_2} />
      </div>
    );
  }

  // --- RENDER UTAMA ---
  return (
    <div className="detail-wrapper">
      <nav className="detail-nav">
         {/* PERBAIKAN: Ganti nama class .nav-content jadi .detail-nav-content */}
         <div className="detail-nav-content">
            <Link to="/publikasi" className="detail-nav-back">
              <ArrowLeft size={18} aria-hidden="true" /> {t('publikasi.backToList')}
            </Link>
            <div className="detail-meta-id">ID: {data.submission_id}</div>
         </div>
      </nav>

      <div className="detail-container">

        <header className="doc-header">
           <div className="header-badges">
              <span className="type-label">{data.jenis_karya}</span>
              <span className="lang-label">{data.bahasa}</span>
           </div>
           <h1 className="doc-title">{data.judul}</h1>
           <div className="meta-row">
              <div className="meta-item"><Calendar size={16} aria-hidden="true"/> {formatTanggal(data.tanggal_publikasi)}</div>
              <div className="meta-item"><Globe size={16} aria-hidden="true"/> {data.prodi}</div>
              {data.nama_konferensi && <div className="meta-item badge-conf"><BookOpen size={14} aria-hidden="true"/> {data.nama_konferensi}</div>}
           </div>
        </header>

        <div className="doc-layout">

          <main className="main-column">
             <section className="section-card">
                <h3 className="section-head">{t('publikasi.abstract')}</h3>
                <p className="abstract-text">{data.abstrak}</p>
                <div className="tags-container">
                   {data.kata_kunci?.map((k, i) => (
                      <span key={i} className="tag"><Tag size={12} aria-hidden="true"/> {k}</span>
                   ))}
                </div>
             </section>

             <section className="section-card no-padding">
                <div className="pdf-header-bar">
                   <h3 className="section-head"><FileText size={18} aria-hidden="true"/> {t('publikasi.preview')}</h3>
                   <div className="pdf-actions">
                      {data.file_view_url && !isRestricted(data) && (
                        <button type="button" onClick={toggleFullscreen} className="btn-icon-pdf" title={t('publikasi.fullscreen')} aria-label={t('publikasi.fullscreen')}>
                           <Maximize2 size={16} aria-hidden="true"/>
                        </button>
                      )}
                   </div>
                </div>

                <div className="pdf-viewer-wrapper" ref={viewerRef}>
                   {isRestricted(data) ? (
                     <div className="pdf-empty">{t('publikasi.restrictedEmbargo')}</div>
                   ) : data.file_view_url ? (
                     localPdf ? (
                       <PdfViewer src={localPdf} title={t('publikasi.previewTitle')} labels={{ zoomIn: t('publikasi.zoomIn'), zoomOut: t('publikasi.zoomOut'), loading: t('publikasi.pdfLoading'), failed: t('publikasi.pdfFailed') }} />
                     ) : (
                     <>
                       <iframe
                          src={getPreviewLink(data.file_view_url)}
                          title={t('publikasi.previewTitle')}
                          allow="autoplay"
                       ></iframe>
                       <div className="pdf-corner-shield" aria-hidden="true"></div>
                     </>
                     )
                   ) : (
                     <div className="pdf-empty">{t('publikasi.noFile')}</div>
                   )}
                </div>
             </section>

             {data.referensi && (
               <section className="section-card">
                  <h3 className="section-head">{t('publikasi.references')}</h3>
                  <div className="references-text">
                     {data.referensi.split('\n').map((ref, idx) => <p key={idx}>{ref}</p>)}
                  </div>
               </section>
             )}

             {relatedDocs.length > 0 && (
                <section className="section-card related-section">
                   <h3 className="section-head">{t('publikasi.related', { prodi: data.prodi })}</h3>
                   <div className="related-grid">
                      {relatedDocs.map((item) => (
                         <Link to={`/publikasi/${encodeURIComponent(item.submission_id)}`} key={item.id} className="related-card">
                            <div className="rel-icon"><BookOpen size={24} aria-hidden="true"/></div>
                            <div className="rel-info">
                               <h4>{item.judul}</h4>
                               <div className="rel-meta">
                                  <span>{item.penulis?.[0]?.nama || t('publikasi.unknownAuthor')}</span> &bull; <span>{item.jenis_karya}</span>
                               </div>
                            </div>
                            <div className="rel-arrow"><ArrowRight size={16} aria-hidden="true"/></div>
                         </Link>
                      ))}
                   </div>
                </section>
             )}
          </main>

          <aside className="sidebar-column">
             <div className="sidebar-sticky">

                <div className="info-card credit-card">
                   <h4>{t('publikasi.team')}</h4>
                   <div className="credit-group">
                      <div className="credit-label">{t('publikasi.authors')}</div>
                      {data.penulis?.map((p, i) => (
                         <div key={i} className="person-row">
                            <User size={16} className="icon-user" aria-hidden="true"/>
                            <div>
                               <div className="p-name">{p.nama}</div>
                               <div className="p-sub">{[p.nim, p.peran].filter(Boolean).join(' • ')}</div>
                            </div>
                         </div>
                      ))}
                   </div>

                   {data.kontributor && data.kontributor.length > 0 && (
                      <>
                        <hr className="divider-sm"/>
                        <div className="credit-group">
                           <div className="credit-label">{t('publikasi.supervisors')}</div>
                           {data.kontributor.map((k, i) => (
                              <div key={i} className="person-row">
                                 <GraduationCap size={16} className="icon-grad" aria-hidden="true"/>
                                 <div>
                                    <div className="p-name">{k.nama}</div>
                                    <div className="p-sub">{k.peran}</div>
                                 </div>
                              </div>
                           ))}
                        </div>
                      </>
                   )}

                   {data.email_kontak && (
                      <>
                        <hr className="divider-sm"/>
                        <div className="contact-row">
                           <Mail size={14} aria-hidden="true"/> <a href={`mailto:${data.email_kontak}`}>{t('publikasi.contactAuthor')}</a>
                        </div>
                      </>
                   )}
                </div>

                <div className="action-card">
                   <div className="file-preview-mini">
                      <FileText size={32} strokeWidth={1.5} aria-hidden="true"/>
                      <div>
                         <span className="ext">PDF</span>
                         <span className="size">{data.file_size ? (data.file_size/1024/1024).toFixed(2) + ' MB' : '-'}</span>
                      </div>
                   </div>
                   {isRestricted(data) ? (
                     <p className="no-file-note">{t('publikasi.restrictedEmbargo')}</p>
                   ) : data.file_url ? (
                     <button type="button" onClick={handleDownload} className="btn-download-lg">
                        <Download size={20} aria-hidden="true"/> {t('publikasi.downloadFull')}
                     </button>
                   ) : (
                     <p className="no-file-note">{t('publikasi.noFile')}</p>
                   )}
                   <div className="stats-row">
                      <span><Eye size={14} aria-hidden="true"/> {t('publikasi.viewsCount', { n: data.views || 0 })}</span>
                      <span><Download size={14} aria-hidden="true"/> {t('publikasi.downloadsCount', { n: data.downloads || 0 })}</span>
                   </div>
                </div>

                <div className="info-card">
                   <h4><Quote size={16} aria-hidden="true"/> {t('publikasi.citationTitle')}</h4>
                   <div className="citation-box">
                      {data.penulis?.[0]?.nama || t('publikasi.unknownAuthor')} et al. ({tahunKarya()}). {data.judul}. Repository BEM Poltek Nuklir.
                   </div>
                   <button type="button" onClick={copyCitation} className="btn-outline-sm">
                      {copied ? <Check size={14} aria-hidden="true"/> : <Copy size={14} aria-hidden="true"/>} {copied ? t('publikasi.copied') : t('publikasi.copyText')}
                   </button>
                   <div className="citation-actions">
                      <button type="button" onClick={() => downloadCitation('bib')} className="btn-mini-tag">BibTeX</button>
                      <button type="button" onClick={() => downloadCitation('ris')} className="btn-mini-tag">RIS</button>
                   </div>
                </div>

                <div className="info-card">
                   <h4>{t('publikasi.share')}</h4>
                   <div className="share-buttons">
                      <button type="button" aria-label={t('publikasi.shareWhatsapp')} title={t('publikasi.shareWhatsapp')} onClick={shareToWA} className="btn-icon wa"><MessageCircle size={18} aria-hidden="true"/></button>
                      <button type="button" aria-label={t('publikasi.shareLinkedin')} title={t('publikasi.shareLinkedin')} onClick={shareToLinkedIn} className="btn-icon ln"><Linkedin size={18} aria-hidden="true"/></button>
                      <button type="button" aria-label={t('publikasi.copyLink')} title={t('publikasi.copyLink')} onClick={() => {
                        if (!navigator.clipboard || !navigator.clipboard.writeText) { notify(t('publikasi.copyUnsupported')); return; }
                        navigator.clipboard.writeText(shareLink).then(() => notify(t('publikasi.linkCopied'))).catch(() => notify(t('publikasi.copyFailed')));
                      }} className="btn-icon link"><Share2 size={18} aria-hidden="true"/></button>
                   </div>
                   <div className="qr-box">
                      <QRCodeSVG value={shareLink} size={100} level="M" />
                      <span>{t('publikasi.qrCaption')}</span>
                   </div>
                </div>

                <div className="tech-meta">
                   {data.penerbit && <div className="row"><span>{t('publikasi.publisher')}</span> {data.penerbit}</div>}
                   <div className="row"><span>{t('publikasi.license')}</span> CC-BY-NC 4.0</div>
                   {/* repository_public tidak punya created_at, pakai updated_at sebagai fallback */}
                   <div className="row"><span>{t('publikasi.uploaded')}</span> {formatTanggal(data.updated_at?.toDate ? data.updated_at.toDate() : null)}</div>
                </div>

             </div>
          </aside>

        </div>
      </div>

      <InlineCss css={INLINE_CSS_3} />
    </div>
  );
};

export default PublikasiDetail;
