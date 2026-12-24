// src/pages/NotFound.jsx
import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';
import InlineCss from '../components/common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES } from './NotFound.styles';

const NotFound = () => {
    const { t } = useI18n();
    // Halaman galat jangan diindeks mesin pencari.
    useEffect(() => {
        const m = document.createElement('meta');
        m.name = 'robots'; m.content = 'noindex';
        document.head.appendChild(m);
        const judul = document.title;
        document.title = `404 | BEM Poltek Nuklir`;
        return () => { m.remove(); document.title = judul; };
    }, []);
    return (
        <div className="nf-page">
            <div className="nf-card">
                <div className="nf-icon-box"><Compass size={40} /></div>
                <p className="nf-code">404</p>
                <h1 className="nf-title">{t('notFound.title')}</h1>
                <p className="nf-desc">
                    {t('notFound.desc')}
                </p>
                <div className="nf-actions">
                    <Link to="/" className="nf-btn nf-btn-primary">
                        <Home size={18} /> {t('notFound.home')}
                    </Link>
                    <button type="button" className="nf-btn nf-btn-secondary" onClick={() => window.history.back()}>
                        <ArrowLeft size={18} /> {t('notFound.back')}
                    </button>
                </div>
            </div>
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default NotFound;
