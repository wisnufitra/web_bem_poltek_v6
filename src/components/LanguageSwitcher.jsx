import React from 'react';
import { useI18n } from '../i18n/I18nProvider';
import './LanguageSwitcher.css';

// Pengalih bahasa ID | EN. Tombol sungguhan (bisa dipakai keyboard), aria-pressed menandai bahasa aktif.
const LanguageSwitcher = ({ className = '' }) => {
  const { lang, setLang, t } = useI18n();
  return (
    <div className={`lang-switcher ${className}`.trim()} role="group" aria-label={t('lang.switchLabel')}>
      {[['id', 'ID', 'Bahasa Indonesia'], ['en', 'EN', 'English']].map(([code, label, name]) => (
        <button key={code} type="button" lang={code} className={`lang-btn ${lang === code ? 'active' : ''}`}
          aria-pressed={lang === code} aria-label={name} title={name} onClick={() => setLang(code)}>
          {label}
        </button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
