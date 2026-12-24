// src/pages/Terms.js
import React from 'react';
import { Link } from 'react-router-dom';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';

const Terms = () => {
  const { t } = useI18n();
  const sections = ['s1', 's2', 's4', 's5', 's6'];
  const renderSection = (s) => (
    <React.Fragment key={s}>
      <h3 style={styles.sectionHeading}>{t(`terms.${s}.title`)}</h3>
      <p style={styles.paragraph}>{t(`terms.${s}.body`)}</p>
    </React.Fragment>
  );

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>{t('terms.title')}</h1>
        <p style={styles.subHeading}>{t('terms.updated')}</p>

        <div style={styles.content}>
          {renderSection(sections[0])}
          {renderSection(sections[1])}

          <h3 style={styles.sectionHeading}>{t('terms.s3.title')}</h3>
          <p style={{ ...styles.paragraph, marginBottom: '8px' }}>{t('terms.s3.intro')}</p>
          <ul style={styles.list}>
            <li>{t('terms.s3.i1')}</li>
            <li>{t('terms.s3.i2')}</li>
            <li>{t('terms.s3.i3')}</li>
            <li>{t('terms.s3.i4')}</li>
          </ul>

          {renderSection(sections[2])}
          {renderSection(sections[3])}
          {renderSection(sections[4])}
        </div>

        <p style={{ textAlign: 'center', margin: '24px 0 0' }}>
            <Link to="/kebijakan-privasi" style={{ color: '#1d4ed8', fontWeight: 600 }}>{t('privacy.title')}</Link>
        </p>
        <div style={styles.buttonContainer}>
            <Link to="/register" className="terms-back-btn" style={{...styles.button, textDecoration: 'none', textAlign: 'center'}}>
                {t('terms.back')}
            </Link>
        </div>
      </div>
    </div>
  );
};

const styles = {
    page: {
        fontFamily: "'Inter', 'Segoe UI', Roboto, sans-serif",
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 'clamp(16px, 5vw, 40px) clamp(12px, 4vw, 20px)', // rapat di HP supaya teks tidak tinggal ~160px lebarnya
    },
    container: {
        maxWidth: '800px', // Lebih lebar untuk konten teks
        width: '100%',
        padding: 'clamp(20px, 5vw, 40px)',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
        boxSizing: 'border-box',
    },
    heading: {
        textAlign: 'center',
        color: '#1e293b',
        marginTop: 0,
        marginBottom: '8px',
        fontSize: '1.8rem',
        fontWeight: '700',
    },
    subHeading: {
        textAlign: 'center',
        color: '#64748b',
        marginBottom: '32px',
        fontSize: '1rem',
        fontWeight: '400',
        borderBottom: '1px solid #e2e8f0',
        paddingBottom: '24px',
    },
    content: {
        color: '#334155',
        lineHeight: '1.7',
        overflowWrap: 'anywhere',
    },
    sectionHeading: {
        color: '#1e293b',
        fontSize: '1.2rem',
        fontWeight: '600',
        marginTop: '24px',
        marginBottom: '12px',
    },
    paragraph: {
        margin: '0 0 16px 0',
        fontSize: '1rem',
    },
    list: {
        paddingLeft: '20px',
        margin: '0 0 16px 0',
    },
    buttonContainer: {
        marginTop: '32px',
        paddingTop: '24px',
        borderTop: '1px solid #e2e8f0',
        textAlign: 'center',
    },
    button: {
        display: 'inline-block',
        padding: '12px 24px',
        backgroundColor: '#1d4ed8',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: '600',
        fontSize: '1rem',
        transition: 'background-color 0.2s ease-in-out',
    },
};

const styleSheet = createStyleElement();
styleSheet.innerHTML = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  .terms-back-btn:hover { background-color: #1e40af !important; }
`;
document.head.appendChild(styleSheet);

export default Terms;
