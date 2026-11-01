// Gaya untuk Berita.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .br-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; }
    .br-page-wrapper * { box-sizing: border-box; }
    
    .br-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }

    /* PREMIUM HEADER */
    .page-header-premium { padding: 45px 20px 60px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; text-align: center; margin-bottom: -30px; }
    .header-content-wrapper { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .header-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 20px; backdrop-filter: blur(10px); }
    .page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { font-size: 1.1rem; margin: 0; opacity: 0.9; line-height: 1.6; max-width: 600px;}

    /* MAIN CONTENT */
    .br-main-content { max-width: 1100px; margin: 0 auto; padding: 0 24px 60px 24px; position: relative; z-index: 5;}
    
    /* TOOLBAR (SEARCH & FILTER) */
    .br-toolbar { background: white; padding: 16px 20px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); display: flex; gap: 16px; align-items: center; margin-bottom: 40px; border: 1px solid #e2e8f0; flex-wrap: wrap;}
    .br-search-box { position: relative; flex: 1; min-width: min(250px, 100%); }
    .br-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .br-search-input { width: 100%; padding: 12px 16px 12px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; outline: none; transition: 0.2s;}
    .br-search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}
    
    /* SWIPEABLE FILTER */
    .br-filter-container { min-width: 0; max-width: 100%; display: flex; gap: 8px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px;}
    .br-filter-container::-webkit-scrollbar { display: none; }
    .br-filter-btn { padding: 8px 16px; border: 1px solid #e2e8f0; border-radius: 100px; background: #f8fafc; color: #475569; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; white-space: nowrap;}
    .br-filter-btn:hover { background: #e2e8f0; }
    .br-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; }

    /* UTILS */
    .br-meta-wrap { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .br-meta-wrap.muted .br-meta-text { color: #94a3b8; }
    .br-meta-text { font-size: 0.8rem; color: #f1f5f9; display: flex; align-items: center; gap: 4px; font-weight: 500;}
    .trending-text { color: #fca5a5; font-weight: 700; }
    .br-badge-kategori { background: #3b82f6; color: white; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .br-badge-pinned { position: absolute; top: 16px; left: 16px; background: #ef4444; color: white; padding: 6px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 800; letter-spacing: 1px; box-shadow: 0 4px 6px rgba(0,0,0,0.2);}
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

    /* HERO SECTION */
    .br-hero-section { background: white; border-radius: 24px; overflow: hidden; display: flex; flex-direction: column; cursor: pointer; transition: 0.3s; margin-bottom: 32px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .br-hero-section:hover { transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border-color: #bfdbfe;}
    .br-hero-image-wrap { width: 100%; height: 350px; position: relative; background: #1e293b; }
    .br-hero-img { width: 100%; height: 100%; object-fit: cover; opacity: 0.85; transition: 0.3s;}
    .br-hero-section:hover .br-hero-img { opacity: 1; transform: scale(1.02); }
    .br-hero-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #475569; }
    
    .br-hero-content { padding: 32px; background: #0f172a; position: relative;}
    .br-hero-content::before { content: ''; position: absolute; top: -80px; left: 0; right: 0; height: 80px; background: linear-gradient(to top, #0f172a, transparent); pointer-events: none;}
    .br-hero-title { font-size: 2rem; font-weight: 800; color: white; margin: 16px 0 12px; line-height: 1.3;}
    .br-hero-desc { color: #cbd5e1; font-size: 1.05rem; line-height: 1.6; margin: 0 0 20px 0;}
    .br-read-more { color: #60a5fa; font-weight: 700; font-size: 0.95rem; }

    /* GRID SECTION */
    .br-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 24px; }
    .br-card:focus-visible, .br-hero-section:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }
    .br-card { background: white; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; cursor: pointer; transition: 0.3s; display: flex; flex-direction: column; }
    .br-card:hover { transform: translateY(-6px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.08); border-color: #bfdbfe; }
    .br-card-img-wrap { height: 200px; position: relative; overflow: hidden; background: #f1f5f9; }
    .br-card-img { width: 100%; height: 100%; object-fit: cover; transition: 0.3s; }
    .br-card:hover .br-card-img { transform: scale(1.05); }
    .br-card-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
    
    .br-card-category { position: absolute; top: 12px; left: 12px; background: rgba(255,255,255,0.9); backdrop-filter: blur(4px); color: #1d4ed8; padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;}
    .br-card-trending { position: absolute; top: 12px; right: 12px; background: #ef4444; color: white; padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 800; display: flex; align-items: center; gap: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);}
    
    .br-card-body { padding: 20px; display: flex; flex-direction: column; flex: 1; }
    .br-card-title { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 12px 0 8px; line-height: 1.3;}
    .br-card-desc { font-size: 0.9rem; color: #64748b; line-height: 1.6; margin: 0 0 20px; flex: 1; }
    
    .br-card-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 16px; margin-top: auto; }
    .br-read-more-sm { font-size: 0.85rem; font-weight: 700; color: #2563eb; }
    .br-author { font-size: 0.75rem; color: #94a3b8; display: flex; align-items: center; gap: 4px; font-weight: 600;}

    /* PAGINATION & EMPTY */
    .br-pagination { display: flex; justify-content: center; align-items: center; gap: 20px; margin-top: 40px; color: #64748b; font-weight: 600;}
    .br-page-btn { background: white; border: 1px solid #cbd5e1; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #0f172a; transition: 0.2s;}
    .br-page-btn:not(:disabled):hover { background: #f1f5f9; border-color: #94a3b8;}
    .br-page-btn:disabled { opacity: 0.4; cursor: not-allowed;}
    .br-empty-state { text-align: center; padding: 80px 20px; background: white; border-radius: 24px; border: 1px dashed #cbd5e1;}
    .br-empty-state h3 { font-size: 1.3rem; color: #1e293b; margin: 16px 0 8px;}
    .br-empty-state p { color: #64748b; margin: 0;}

    /* SKELETON CSS */
    .br-skeleton-hero { height: 400px; background: #e2e8f0; border-radius: 24px; margin-bottom: 32px; animation: pulseSkel 1.5s infinite ease-in-out; margin-top: 40px;}
    .br-skeleton-card { height: 350px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; gap: 12px;}
    .br-skeleton-card .img { height: 160px; background: #e2e8f0; border-radius: 12px; animation: pulseSkel 1.5s infinite ease-in-out; margin-top: -20px; margin-left: -20px; margin-right: -20px; border-bottom-left-radius: 0; border-bottom-right-radius: 0;}
    .br-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulseSkel 1.5s infinite ease-in-out;}
    .br-skeleton-card .title { height: 28px; width: 80%; margin-top: 12px;}
    .br-skeleton-card .desc.short { width: 60%; }
    @keyframes pulseSkel { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (max-width: 768px) {
        .page-header-premium { padding: 30px 16px 50px; }
        .page-title { font-size: 2rem; }
        .br-toolbar { flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 12px; padding: 12px; transform: translateY(-20px); margin-top: -20px; margin-bottom: 20px;}
        .br-search-box { width: 100%; }
        
        .br-hero-image-wrap { height: 250px; }
        .br-hero-title { font-size: 1.5rem; }
        .br-hero-content { padding: 24px; }
        
        .br-card-img-wrap { height: 180px; }
        .br-card-title { font-size: 1.15rem; }
    }
`;
