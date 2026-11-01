import React from 'react';
import logoPoltek from '../assets/logo-poltek.png'; // Pastikan path ini benar
import InlineCss from './common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';

const LoadingSpinner = () => {
    const { t } = useI18n();
    const spinnerOverlayStyle = {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        // 999: di bawah Navbar (1000) supaya bilah navigasi tidak "berkedip" memutih setiap kali halaman dimuat
        zIndex: 999,
    };

    const spinnerStyle = {
        width: '100px',
        height: '100px',
        animation: 'lsPulse 1.5s infinite ease-in-out'
    };

    // Nama keyframes khusus: "pulse" dipakai juga oleh halaman lain dengan isi berbeda (yang terakhir dimuat menang)
    const keyframes = `
        @keyframes lsPulse {
            0% {
                transform: scale(0.95);
                opacity: 0.7;
            }
            50% {
                transform: scale(1);
                opacity: 1;
            }
            100% {
                transform: scale(0.95);
                opacity: 0.7;
            }
        }
    `;

    return (
        <>
            <InlineCss css={keyframes} />
            <div style={spinnerOverlayStyle} role="status" aria-live="polite" aria-label={t('misc.loadingPage')}>
                <img decoding="async" src={logoPoltek} alt="" style={spinnerStyle} />
            </div>
        </>
    );
};

export default LoadingSpinner;
