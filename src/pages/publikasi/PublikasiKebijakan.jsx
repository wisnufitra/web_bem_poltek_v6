import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiKebijakan.styles';

// Isi bawaan kebijakan ada di kamus (publikasi.policyDefaultN*) agar ikut bahasa halaman.
// Bila admin menyimpan isi sendiri di Firestore (halaman/publikasi_info.kebijakan), isi itu tampil apa adanya.
const DEFAULT_SECTION_COUNT = 6;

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
  const { t } = useI18n();
  const [custom, setCustom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (
        snap.exists() &&
        snap.data().kebijakan &&
        Array.isArray(snap.data().kebijakan.sections) &&
        snap.data().kebijakan.sections.length > 0
      ) {
        setCustom(snap.data().kebijakan);
      }
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiKebijakan'); setLoading(false); });
    return () => unsub();
  }, []);

  const kebijakan = useMemo(() => {
    if (custom) return custom;
    return {
      terakhirDiperbarui: t('publikasi.policyDefaultUpdated'),
      sections: Array.from({ length: DEFAULT_SECTION_COUNT }, (_, i) => ({
        judul: t(`publikasi.policyDefault${i + 1}Title`),
        isi: t(`publikasi.policyDefault${i + 1}Body`),
      })),
    };
  }, [custom, t]);

  return (
    <div className="page-wrapper">
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToRepo')}</Link>
            <div className="nav-title">{t('publikasi.policyNavTitle')}</div>
         </div>
      </nav>

      <div className="content-container">
         <div className="doc-paper">
            <div className="doc-head">
               <Shield size={32} className="doc-icon" aria-hidden="true"/>
               <h1>{t('publikasi.policyTitle')}</h1>
               <p>{t('publikasi.policyUpdated', { date: kebijakan.terakhirDiperbarui })}</p>
            </div>

            <div className="doc-body" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s' }}>
               {kebijakan.sections.map((section, idx) => (
                  <React.Fragment key={idx}>
                     <h3>{idx + 1}. {section.judul}</h3>
                     {String(section.isi || '').split('\n\n').map((paragraf, pIdx) => renderParagraf(paragraf, pIdx))}
                  </React.Fragment>
               ))}
            </div>
         </div>
         <p className="policy-foot">{t('publikasi.policyQuestion')} <Link to="/publikasi/kontak">{t('publikasi.policyQuestionLink')}</Link></p>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiKebijakan;
