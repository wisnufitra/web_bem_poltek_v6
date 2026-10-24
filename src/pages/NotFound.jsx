// src/pages/NotFound.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES } from './NotFound.styles';

const NotFound = () => {
    return (
        <div className="nf-page">
            <div className="nf-card">
                <div className="nf-icon-box"><Compass size={40} /></div>
                <p className="nf-code">404</p>
                <h1 className="nf-title">Halaman Tidak Ditemukan</h1>
                <p className="nf-desc">
                    Maaf, halaman yang Anda cari tidak tersedia, sudah dipindahkan, atau alamat URL-nya salah.
                </p>
                <div className="nf-actions">
                    <Link to="/" className="nf-btn nf-btn-primary">
                        <Home size={18} /> Kembali ke Beranda
                    </Link>
                    <button type="button" className="nf-btn nf-btn-secondary" onClick={() => window.history.back()}>
                        <ArrowLeft size={18} /> Halaman Sebelumnya
                    </button>
                </div>
            </div>
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default NotFound;
