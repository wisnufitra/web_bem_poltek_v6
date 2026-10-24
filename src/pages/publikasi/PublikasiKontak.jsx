import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiKontak.styles';

const DEFAULT_KONTAK = {
  email: "bem@polteknuklir.ac.id",
  whatsapp: "6285161924113",
  alamat: "Gedung Student Center, Politeknik Teknologi Nuklir Indonesia.\nJl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281.",
  jamOperasional: "Senin - Jumat, 08.00 - 16.00"
};

const PublikasiKontak = () => {
  const [kontak, setKontak] = useState(DEFAULT_KONTAK);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (snap.exists() && snap.data().kontak) {
        setKontak(prev => ({ ...prev, ...snap.data().kontak }));
      }
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiKontak'); });
    return () => unsub();
  }, []);

  return (
    <div className="page-wrapper">
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18}/> Kembali ke Repository</Link>
            <div className="nav-title">Hubungi Kami</div>
         </div>
      </nav>

      <div className="content-container">
         <div className="header-hero">
            <h1>Kontak & Dukungan</h1>
            <p>Jika Anda mengalami kendala teknis atau memiliki pertanyaan seputar repository, silakan hubungi kami melalui saluran berikut.</p>
         </div>

         <div className="contact-grid">
            <div className="contact-card">
               <div className="icon-wrap blue"><Mail size={24}/></div>
               <h3>Email Support</h3>
               <p>Kirim pertanyaan detail atau lampiran dokumen.</p>
               <a href={`mailto:${kontak.email}`} className="btn-contact">{kontak.email}</a>
            </div>

            <div className="contact-card">
               <div className="icon-wrap green"><Phone size={24}/></div>
               <h3>WhatsApp Center</h3>
               <p>Respon cepat pada jam kerja ({kontak.jamOperasional}).</p>
               <a href={`https://wa.me/${kontak.whatsapp}`} target="_blank" rel="noreferrer" className="btn-contact">Chat via WhatsApp</a>
            </div>

            <div className="contact-card">
               <div className="icon-wrap purple"><MapPin size={24}/></div>
               <h3>Sekretariat BEM</h3>
               <p>
                 {kontak.alamat.split('\n').filter(line => line.trim() !== '').map((line, i, arr) => (
                   <React.Fragment key={i}>
                     {line}
                     {i < arr.length - 1 && <br/>}
                   </React.Fragment>
                 ))}
               </p>
            </div>
         </div>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiKontak;