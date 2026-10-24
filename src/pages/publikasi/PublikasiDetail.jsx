import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { useParams, Link } from "react-router-dom";
import { db } from "../../firebase/firebaseConfig";
import { collection, query, where, getDocs, updateDoc, doc, increment, limit, orderBy } from "firebase/firestore";
import { 
  FileText, Calendar, User, Download, Eye, ArrowLeft, 
  Quote, Share2, Tag, Globe, AlertCircle, Maximize2, 
  Check, Copy, Linkedin, MessageCircle, GraduationCap, Mail, BookOpen,
  Clock, XCircle, ArrowRight 
} from 'lucide-react';
import { notify } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1, INLINE_CSS_2, INLINE_CSS_3 } from './PublikasiDetail.styles';

const PublikasiDetail = () => {
  const { id } = useParams(); 
  const decodedID = decodeURIComponent(id);

  const [data, setData] = useState(null);
  const [relatedDocs, setRelatedDocs] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false); 

  const incrementedID = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchData = async () => {
      setLoading(true);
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
                    setData({ status: 'pending', submission_id: decodedID });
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
            }

            // --- 2. FETCH DOKUMEN TERKAIT ---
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
    if (data) {
      // PERBAIKAN KEAMANAN KRITIS (2026-07-30): counter downloads publik sekarang di repository_public.
      // Guard status==='approved' agar tidak mencoba update dokumen yang tidak ada di sana
      // (mis. saat data berasal dari cabang admin-fallback untuk dokumen belum approved).
      if (data.status === 'approved') {
        updateDoc(doc(db, "repository_public", data.id), { downloads: increment(1) }).catch(() => {});
      }
      window.open(safeHref(data.file_url), '_blank', 'noopener,noreferrer');
    }
  };

  const copyCitation = () => {
    const year = data.tanggal_publikasi ? data.tanggal_publikasi.split('-')[0] : new Date().getFullYear();
    const text = `${data.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'} et al. (${year}). ${data.judul}. Repository BEM KM Poltek Nuklir.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadCitation = (format) => {
      const year = data.tanggal_publikasi ? data.tanggal_publikasi.split('-')[0] : new Date().getFullYear();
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

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const shareLink = window.location.href;
  const shareToWA = () => window.open(`https://wa.me/?text=Baca karya ilmiah ini: ${data.judul} - ${shareLink}`, '_blank');
  const shareToLinkedIn = () => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${shareLink}`, '_blank');

  const getPreviewLink = (url) => {
    if (!url) return "";
    return url.replace(/\/view.*/, '/preview').replace(/\/edit.*/, '/preview');
  };

  const getQRCode = () => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.href)}`;
  };

  // --- RENDER LOADING ---
  if (loading) return (
    <div className="loader-container">
       <div className="spinner"></div>
       <p>Sedang memuat dokumen...</p>
       <InlineCss css={INLINE_CSS_1} />
    </div>
  );
  
  // --- RENDER ERROR ---
  if (error) return (
    <div className="error-container">
      <AlertCircle size={48} />
      <h2>Dokumen Tidak Ditemukan</h2>
      <p>ID: {decodedID} tidak tersedia atau telah dihapus.</p>
      <Link to="/publikasi" className="btn-back">Kembali ke Repository</Link>
      <InlineCss css={`.error-container { text-align: center; padding: 100px 20px; color: #64748b; display: flex; flex-direction: column; align-items: center; } .btn-back { margin-top: 20px; background: #0f172a; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; }`} />
    </div>
  );

  // --- RENDER BLOCKED ---
  if (data && data.status !== 'approved') {
    return (
      <div className="detail-wrapper">
        <nav className="detail-nav">
           {/* Perbaikan Class Name agar tidak merusak Navbar Utama */}
           <div className="detail-nav-content"><Link to="/publikasi" className="detail-nav-back"><ArrowLeft size={18} /> Kembali</Link></div>
        </nav>
        <div className="block-container">
           {data.status === 'pending' ? (
             <>
               <Clock size={64} color="#f59e0b" />
               <h2>Dokumen Sedang Diverifikasi</h2>
               <p>Dokumen ini telah diunggah tetapi belum disetujui oleh Admin Repository.</p>
               <div className="status-pill pending">Status: Menunggu Verifikasi</div>
             </>
           ) : (
             <>
               <XCircle size={64} color="#ef4444" />
               <h2>Dokumen Tidak Tersedia</h2>
               <p>Dokumen ini telah ditolak atau ditarik dari publikasi.</p>
               <div className="status-pill rejected">Status: Ditolak</div>
             </>
           )}
           <Link to="/publikasi" className="btn-back-home">Cari Dokumen Lain</Link>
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
              <ArrowLeft size={18} /> Kembali ke List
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
              <div className="meta-item"><Calendar size={16}/> {formatDate(data.tanggal_publikasi)}</div>
              <div className="meta-item"><Globe size={16}/> {data.prodi}</div>
              {data.nama_konferensi && <div className="meta-item badge-conf"><BookOpen size={14}/> {data.nama_konferensi}</div>}
           </div>
        </header>

        <div className="doc-layout">
          
          <main className="main-column">
             <section className="section-card">
                <h3 className="section-head">Abstrak</h3>
                <p className="abstract-text">{data.abstrak}</p>
                <div className="tags-container">
                   {data.kata_kunci?.map((k, i) => (
                      <span key={i} className="tag"><Tag size={12}/> {k}</span>
                   ))}
                </div>
             </section>

             <section className="section-card no-padding">
                <div className="pdf-header-bar">
                   <h3 className="section-head"><FileText size={18}/> Pratinjau Dokumen</h3>
                   <div className="pdf-actions">
                      <a href={safeHref(data.file_view_url)} target="_blank" rel="noreferrer" className="btn-icon-pdf" title="Buka di Tab Baru">
                         <Maximize2 size={16}/>
                      </a>
                   </div>
                </div>
                
                <div className="pdf-viewer-wrapper">
                   <iframe 
                      src={getPreviewLink(data.file_view_url)} 
                      title="Document Preview"
                      allow="autoplay"
                   ></iframe>
                   <div className="pdf-overlay"></div>
                </div>
             </section>

             {data.referensi && (
               <section className="section-card">
                  <h3 className="section-head">Referensi</h3>
                  <div className="references-text">
                     {data.referensi.split('\n').map((ref, idx) => <p key={idx}>{ref}</p>)}
                  </div>
               </section>
             )}

             {relatedDocs.length > 0 && (
                <section className="section-card related-section">
                   <h3 className="section-head">Dokumen Terkait dari {data.prodi}</h3>
                   <div className="related-grid">
                      {relatedDocs.map((item) => (
                         <Link to={`/publikasi/${encodeURIComponent(item.submission_id)}`} key={item.id} className="related-card">
                            <div className="rel-icon"><BookOpen size={24}/></div>
                            <div className="rel-info">
                               <h4>{item.judul}</h4>
                               <div className="rel-meta">
                                  <span>{item.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'}</span> &bull; <span>{item.jenis_karya}</span>
                               </div>
                            </div>
                            <div className="rel-arrow"><ArrowRight size={16}/></div>
                         </Link>
                      ))}
                   </div>
                </section>
             )}
          </main>

          <aside className="sidebar-column">
             <div className="sidebar-sticky">
                
                <div className="info-card credit-card">
                   <h4>Tim Penyusun</h4>
                   <div className="credit-group">
                      <div className="credit-label">Penulis</div>
                      {data.penulis?.map((p, i) => (
                         <div key={i} className="person-row">
                            <User size={16} className="icon-user"/>
                            <div>
                               <div className="p-name">{p.nama}</div>
                               <div className="p-sub">{p.nim} • {p.peran}</div>
                            </div>
                         </div>
                      ))}
                   </div>

                   {data.kontributor && data.kontributor.length > 0 && (
                      <>
                        <hr className="divider-sm"/>
                        <div className="credit-group">
                           <div className="credit-label">Pembimbing</div>
                           {data.kontributor.map((k, i) => (
                              <div key={i} className="person-row">
                                 <GraduationCap size={16} className="icon-grad"/>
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
                           <Mail size={14}/> <a href={`mailto:${data.email_kontak}`}>Kontak Penulis</a>
                        </div>
                      </>
                   )}
                </div>

                <div className="action-card">
                   <div className="file-preview-mini">
                      <FileText size={32} strokeWidth={1.5}/>
                      <div>
                         <span className="ext">PDF</span>
                         <span className="size">{data.file_size ? (data.file_size/1024/1024).toFixed(2) + ' MB' : '-'}</span>
                      </div>
                   </div>
                   <button onClick={handleDownload} className="btn-download-lg">
                      <Download size={20}/> Download Full Text
                   </button>
                   <div className="stats-row">
                      <span><Eye size={14}/> {data.views} Views</span>
                      <span><Download size={14}/> {data.downloads} Downloads</span>
                   </div>
                </div>

                <div className="info-card">
                   <h4><Quote size={16}/> Kutipan (APA)</h4>
                   <div className="citation-box">
                      {data.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'} et al. ({data.tanggal_publikasi?.split('-')[0]}). {data.judul}...
                   </div>
                   <button onClick={copyCitation} className="btn-outline-sm">
                      {copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? "Tersalin!" : "Salin Teks"}
                   </button>
                   <div className="citation-actions">
                      <button onClick={() => downloadCitation('bib')} className="btn-mini-tag">BibTeX</button>
                      <button onClick={() => downloadCitation('ris')} className="btn-mini-tag">RIS</button>
                   </div>
                </div>

                <div className="info-card">
                   <h4>Bagikan</h4>
                   <div className="share-buttons">
                      <button aria-label="Pesan" onClick={shareToWA} className="btn-icon wa"><MessageCircle size={18}/></button>
                      <button onClick={shareToLinkedIn} className="btn-icon ln"><Linkedin size={18}/></button>
                      <button aria-label="Bagikan" onClick={() => {navigator.clipboard.writeText(shareLink); notify('Link disalin!')}} className="btn-icon link"><Share2 size={18}/></button>
                   </div>
                   <div className="qr-box">
                      <img loading="lazy" decoding="async" src={getQRCode()} alt="QR Code" />
                      <span>Scan akses di HP</span>
                   </div>
                </div>

                <div className="tech-meta">
                   {data.penerbit && <div className="row"><span>Penerbit</span> {data.penerbit}</div>}
                   <div className="row"><span>Lisensi</span> CC-BY-NC 4.0</div>
                   {/* repository_public tidak punya created_at, pakai updated_at sebagai fallback */}
                   <div className="row"><span>Upload</span> {formatDate(data.updated_at?.toDate())}</div>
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