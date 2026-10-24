// src/pages/NotFound.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, ArrowLeft } from 'lucide-react';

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
            <style>{CSS_STYLES}</style>
        </div>
    );
};

const CSS_STYLES = `
    .nf-page {
        min-height: calc(100vh - 65px);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 40px 20px;
        background-color: #f8fafc;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
        background-size: 24px 24px;
        font-family: 'Inter', sans-serif;
        box-sizing: border-box;
    }
    .nf-card {
        background: #ffffff;
        width: 100%;
        max-width: 480px;
        border-radius: 16px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 15px -3px rgba(0, 0, 0, 0.05);
        border: 1px solid #e2e8f0;
        padding: 48px 40px;
        text-align: center;
        box-sizing: border-box;
    }
    .nf-icon-box {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #eff6ff;
        color: #2563eb;
        padding: 18px;
        border-radius: 20px;
        margin-bottom: 20px;
    }
    .nf-code {
        margin: 0 0 4px 0;
        font-size: 3rem;
        font-weight: 800;
        color: #1e3a8a;
        letter-spacing: -1px;
        line-height: 1;
    }
    .nf-title {
        margin: 0 0 12px 0;
        font-size: 1.4rem;
        font-weight: 700;
        color: #0f172a;
    }
    .nf-desc {
        margin: 0 0 32px 0;
        color: #64748b;
        font-size: 0.95rem;
        line-height: 1.6;
    }
    .nf-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        justify-content: center;
    }
    .nf-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 12px 20px;
        border-radius: 8px;
        font-weight: 600;
        font-size: 0.95rem;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid transparent;
        transition: all 0.2s ease;
        font-family: inherit;
    }
    .nf-btn-primary { background-color: #2563eb; color: #fff; }
    .nf-btn-primary:hover { background-color: #1d4ed8; transform: translateY(-1px); }
    .nf-btn-secondary { background-color: #ffffff; color: #334155; border-color: #cbd5e1; }
    .nf-btn-secondary:hover { background-color: #f1f5f9; transform: translateY(-1px); }

    @media (max-width: 480px) {
        .nf-card { padding: 36px 24px; }
        .nf-code { font-size: 2.4rem; }
        .nf-title { font-size: 1.2rem; }
        .nf-actions { flex-direction: column; }
        .nf-btn { width: 100%; }
    }
`;

export default NotFound;
