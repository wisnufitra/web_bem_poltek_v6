// Gaya untuk BeritaTerbaru.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    .bt-container { 
        width: 100%; 
        max-width: 1200px; 
        margin: 0 auto; 
    }
    
    .fade-in { animation: fadeIn 0.8s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(20px);} to { opacity: 1; transform: translateY(0);} }

    /* HEADER */
    .bt-header { 
        display: flex; justify-content: space-between; align-items: flex-end; 
        margin-bottom: 32px; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px;
    }
    .bt-section-title { 
        font-size: 26px; font-weight: 800; color: #0f172a; margin: 0; 
        display: flex; align-items: center; gap: 12px; letter-spacing: -0.5px;
    }
    .icon-title { color: #2563eb; }
    
    .bt-link-all { 
        display: flex; align-items: center; gap: 6px; font-weight: 700; color: #2563eb; 
        text-decoration: none; transition: 0.2s; font-size: 0.95rem;
    }
    .bt-link-all:hover { color: #1e3a8a; transform: translateX(4px); }

    /* GRID & CARDS (Sama dengan Berita.js) */
    .bt-grid { 
        display: grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap: 32px;
    }
    .bt-empty { text-align: center; padding: 48px 20px; background: white; border: 1px dashed #cbd5e1; border-radius: 20px; color: #64748b; }
    .bt-empty p { margin: 12px 0 0; line-height: 1.6; }
    
    .bt-card { 
        background: white; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; 
        cursor: pointer; transition: 0.3s; display: flex; flex-direction: column; 
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03);
    }
    .bt-card:hover { 
        transform: translateY(-6px); box-shadow: 0 15px 30px -5px rgba(0,0,0,0.1); border-color: #bfdbfe; 
    }
    
    .bt-card-img-wrap { height: 220px; position: relative; overflow: hidden; background: #f1f5f9; }
    .bt-card-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
    .bt-card:hover .bt-card-img { transform: scale(1.05); }
    .bt-card-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
    
    /* BADGES */
    .bt-card-category { 
        position: absolute; top: 16px; left: 16px; background: rgba(255,255,255,0.95); backdrop-filter: blur(4px); 
        color: #1d4ed8; padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 800; 
        text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);
    }
    .bt-card-trending { 
        position: absolute; top: 16px; right: 16px; background: #ef4444; color: white; padding: 4px 10px; 
        border-radius: 8px; font-size: 0.75rem; font-weight: 800; display: flex; align-items: center; gap: 4px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);
    }

    /* CARD CONTENT */
    .bt-card-body { padding: 24px; display: flex; flex-direction: column; flex: 1; }
    
    .bt-meta-wrap { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 12px;}
    .bt-meta-wrap.muted .bt-meta-text { color: #64748b; }
    .bt-meta-text { font-size: 0.85rem; display: flex; align-items: center; gap: 6px; font-weight: 600;}
    
    .bt-card-title { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0 0 12px 0; line-height: 1.4;}
    .bt-card-desc { font-size: 0.95rem; color: #475569; line-height: 1.6; margin: 0 0 20px; flex: 1; }
    
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    
    .bt-card-footer { display: flex; justify-content: flex-start; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 16px; margin-top: auto; }
    .bt-read-more-sm { font-size: 0.9rem; font-weight: 800; color: #2563eb; transition: 0.2s;}
    .bt-card:hover .bt-read-more-sm { color: #1e3a8a; }

    /* SKELETON CSS */
    .bt-header-skeleton { height: 40px; width: 300px; background: #e2e8f0; border-radius: 8px; margin-bottom: 32px; animation: pulse 1.5s infinite ease-in-out;}
    .bt-skeleton-card { height: 400px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; padding: 24px; display: flex; flex-direction: column; gap: 16px;}
    .bt-skeleton-card .img { height: 200px; background: #e2e8f0; border-radius: 12px; animation: pulse 1.5s infinite ease-in-out; margin: -24px -24px 0 -24px; border-bottom-left-radius: 0; border-bottom-right-radius: 0;}
    .bt-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulse 1.5s infinite ease-in-out;}
    .bt-skeleton-card .title { height: 28px; width: 85%; margin-top: 16px;}
    .bt-skeleton-card .desc.short { width: 60%; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    .bt-card:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }

    /* RESPONSIVE & MOBILE HELPERS */
    .desktop-only { display: flex; }
    .mobile-only { display: none; }
    .bt-mobile-action { margin-top: 32px; text-align: center; }
    .bt-btn-mobile { 
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
        background: #0f172a; color: white; padding: 14px 32px; border-radius: 12px;
        font-weight: 700; font-size: 1rem; text-decoration: none; width: 100%; transition: 0.3s;
    }
    .bt-btn-mobile:hover { background: #1e293b; box-shadow: 0 10px 20px rgba(15,23,42,0.2); }

    @media (max-width: 768px) {
        .bt-header { justify-content: center; text-align: center; border-bottom: none; margin-bottom: 24px; }
        .bt-section-title { font-size: 20px; justify-content: center; flex-wrap: wrap; }
        .bt-header-skeleton { width: 100%; max-width: 300px; }
        .desktop-only { display: none; }
        .mobile-only { display: block; }
        .bt-grid { grid-template-columns: 1fr; gap: 24px; }
        .bt-card-img-wrap { height: 200px; }
    }
`;
