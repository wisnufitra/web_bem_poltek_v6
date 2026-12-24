import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, UploadCloud, FileText, UserPlus, Save, Sparkles, Award, HelpCircle } from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiPanduan.styles';

// Isi langkah bawaan ada di kamus (publikasi.guideStepN*) agar ikut bahasa halaman.
// Bila admin menyimpan langkah sendiri di Firestore (halaman/publikasi_info.panduanSteps), isi itu tampil apa adanya.
const DEFAULT_STEP_COUNT = 6;

const STEP_ICONS = [UserPlus, FileText, Sparkles, Save, UploadCloud, Award];
const STEP_COLORS = ['blue', 'blue', 'purple', 'orange', 'green', 'green'];

const PublikasiPanduan = () => {
  const { t } = useI18n();
  const [customSteps, setCustomSteps] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().panduanSteps) && snap.data().panduanSteps.length > 0) {
        setCustomSteps(snap.data().panduanSteps);
      }
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiPanduan'); setLoading(false); });
    return () => unsub();
  }, []);

  const panduanSteps = useMemo(() => customSteps || Array.from({ length: DEFAULT_STEP_COUNT }, (_, i) => ({
    judul: t(`publikasi.guideStep${i + 1}Title`),
    deskripsi: t(`publikasi.guideStep${i + 1}Desc`),
  })), [customSteps, t]);

  return (
    <div className="page-wrapper">
      {/* --- Navigation Bar --- */}
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToRepo')}</Link>
            <div className="nav-title">{t('publikasi.guideNavTitle')}</div>
         </div>
      </nav>

      {/* --- Main Content --- */}
      <div className="content-container">
         {/* Header Section */}
         <div className="header-hero">
            <div className="hero-icon">
                <UploadCloud size={40} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h1>{t('publikasi.guideTitle')}</h1>
            <p>{t('publikasi.guideSubtitle')}</p>
         </div>

         {/* Timeline Steps */}
         <div className="timeline" aria-busy={loading}>
            {panduanSteps.map((step, idx) => {
               const isLast = idx === panduanSteps.length - 1;
               const Icon = STEP_ICONS[idx % STEP_ICONS.length];
               const color = STEP_COLORS[idx % STEP_COLORS.length];
               return (
                  <div className="timeline-item" key={idx}>
                     <div className="marker-col">
                        {isLast ? (
                           <div className="marker check"><Award size={20} aria-hidden="true"/></div>
                        ) : (
                           <div className="marker">{idx + 1}</div>
                        )}
                        {!isLast && <div className="line"></div>}
                     </div>
                     <div className="content-col">
                        <div className={isLast ? 'step-card success' : 'step-card'}>
                           <div className="step-header">
                              <Icon size={20} className={`step-icon ${color}`} aria-hidden="true"/>
                              <h3>{step.judul}</h3>
                           </div>
                           <p>{step.deskripsi}</p>
                        </div>
                     </div>
                  </div>
               );
            })}
         </div>

         <div className="cta-card">
            <h2>{t('publikasi.guideCtaTitle')}</h2>
            <p>{t('publikasi.guideCtaDesc')}</p>
            <div className="cta-actions">
               <Link to="/login" className="cta-primary"><UploadCloud size={18} aria-hidden="true"/> {t('publikasi.guideCtaStart')}</Link>
               <Link to="/publikasi/bantuan" className="cta-secondary"><HelpCircle size={18} aria-hidden="true"/> {t('publikasi.guideCtaHelp')}</Link>
            </div>
         </div>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiPanduan;
