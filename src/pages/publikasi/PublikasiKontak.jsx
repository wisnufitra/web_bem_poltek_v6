import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiKontak.styles';

// Email dan nomor WhatsApp bawaan; alamat & jam operasional bawaan ada di kamus (agar ikut bahasa halaman).
// Isi dari Firestore (halaman/publikasi_info.kontak) selalu menimpa bawaan dan tampil apa adanya.
const DEFAULT_EMAIL = "bem@polteknuklir.ac.id";
const DEFAULT_WHATSAPP = "6285161924113";

const PublikasiKontak = () => {
  const { t } = useI18n();
  const [override, setOverride] = useState({});

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (snap.exists() && snap.data().kontak) {
        setOverride(snap.data().kontak);
      }
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiKontak'); });
    return () => unsub();
  }, []);

  const email = String(override.email || DEFAULT_EMAIL).trim();
  // wa.me hanya menerima angka berkode negara; nomor tulisan admin ("0812-3456", "+62 812...") dirapikan dulu.
  let whatsapp = String(override.whatsapp || DEFAULT_WHATSAPP).replace(/\D/g, '');
  if (whatsapp.startsWith('0')) whatsapp = '62' + whatsapp.slice(1);
  const alamat = String(override.alamat || t('publikasi.contactDefaultAddress'));
  const jam = override.jamOperasional || t('publikasi.contactDefaultHours');

  return (
    <div className="page-wrapper">
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToRepo')}</Link>
            <div className="nav-title">{t('publikasi.contactNavTitle')}</div>
         </div>
      </nav>

      <div className="content-container">
         <div className="header-hero">
            <div className="hero-icon"><MessageCircle size={36} strokeWidth={1.5} aria-hidden="true"/></div>
            <h1>{t('publikasi.contactTitle')}</h1>
            <p>{t('publikasi.contactSubtitle')}</p>
         </div>

         <div className="contact-grid">
            {email && (
              <div className="contact-card">
                 <div className="icon-wrap blue"><Mail size={24} aria-hidden="true"/></div>
                 <h3>{t('publikasi.contactEmailTitle')}</h3>
                 <p>{t('publikasi.contactEmailDesc')}</p>
                 <a href={`mailto:${email}`} className="btn-contact">{email}</a>
              </div>
            )}

            {whatsapp.length >= 8 && (
              <div className="contact-card">
                 <div className="icon-wrap green"><Phone size={24} aria-hidden="true"/></div>
                 <h3>{t('publikasi.contactWaTitle')}</h3>
                 <p>{t('publikasi.contactWaDesc', { hours: jam })}</p>
                 <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-contact" aria-label={t('publikasi.contactWaAria')}>{t('publikasi.contactWaButton')}</a>
              </div>
            )}

            <div className="contact-card">
               <div className="icon-wrap purple"><MapPin size={24} aria-hidden="true"/></div>
               <h3>{t('publikasi.contactAddressTitle')}</h3>
               <p>
                 {alamat.split('\n').filter(line => line.trim() !== '').map((line, i, arr) => (
                   <React.Fragment key={i}>
                     {line}
                     {i < arr.length - 1 && <br/>}
                   </React.Fragment>
                 ))}
               </p>
            </div>
         </div>

         <div className="quick-links">
            <span>{t('publikasi.contactQuickTitle')}:</span>
            <Link to="/publikasi/bantuan">{t('publikasi.contactQuickHelp')}</Link>
            <Link to="/publikasi/panduan">{t('publikasi.contactQuickGuide')}</Link>
            <Link to="/publikasi/kebijakan">{t('publikasi.contactQuickPolicy')}</Link>
         </div>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiKontak;
