// Gaya untuk Pengumuman.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

    .pg-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; }
    .pg-page-wrapper * { box-sizing: border-box; }

    .pg-fade-in { animation: fadeInPg 0.4s ease-out; }
    @keyframes fadeInPg { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }

    /* PREMIUM HEADER */
    .page-header-premium { padding: 45px 20px 60px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; text-align: center; margin-bottom: -30px; }
    .header-content-wrapper { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .header-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 20px; backdrop-filter: blur(10px); }
    .page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { font-size: 1.1rem; margin: 0; opacity: 0.9; line-height: 1.6; max-width: 600px;}

    /* MAIN CONTENT */
    .pg-main-content { max-width: 1100px; margin: 0 auto; padding: 0 24px 60px 24px; position: relative; z-index: 5;}

    /* LOGIN REQUIRED */
    .pg-anon-notice { display: flex; align-items: flex-start; gap: 10px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 12px 18px; border-radius: 14px; font-size: 0.9rem; margin-top: 40px; }
    .pg-anon-notice-icon { flex-shrink: 0; margin-top: 2px; }
    .pg-anon-notice-link { display: inline-flex; align-items: center; gap: 4px; color: #1e3a8a; font-weight: 700; text-decoration: none; vertical-align: bottom; }
    .pg-anon-notice-link:hover { text-decoration: underline; }

    /* TOOLBAR (SEARCH & FILTER) */
    .pg-toolbar { background: white; padding: 16px 20px; border-radius: 20px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); display: flex; gap: 16px; align-items: center; margin-bottom: 40px; border: 1px solid #e2e8f0; flex-wrap: wrap; margin-top: 40px; }
    .pg-search-box { position: relative; flex: 1; min-width: 250px; }
    .pg-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .pg-search-input { width: 100%; text-overflow: ellipsis; padding: 12px 16px 12px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; outline: none; transition: 0.2s;}
    .pg-search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}

    .pg-anon-notice + .pg-toolbar { margin-top: 16px; }

    /* SWIPEABLE FILTER */
    .pg-filter-container { min-width: 0; max-width: 100%; display: flex; gap: 8px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px;}
    .pg-filter-container::-webkit-scrollbar { display: none; }
    .pg-filter-btn { padding: 8px 16px; border: 1px solid #e2e8f0; border-radius: 100px; background: #f8fafc; color: #475569; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; white-space: nowrap;}
    .pg-filter-btn:hover { background: #e2e8f0; }
    .pg-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; }
    .pg-filter-btn:focus-visible, .pg-toggle-indicator:focus-visible, .pg-link-btn:focus-visible, .pg-action-btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }

    /* GRID SECTION */
    .pg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; }
    .pg-card { min-width: 0; background: white; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; cursor: pointer; transition: 0.3s; display: flex; flex-direction: column; padding: 20px; }
    .pg-card:hover { transform: translateY(-4px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.08); border-color: #bfdbfe; }
    .pg-card.expanded { grid-column: 1 / -1; border-color: #93c5fd; }

    .pg-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .pg-badge-kategori { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .pg-unread-dot { width: 10px; height: 10px; border-radius: 50%; background: #2563eb; flex-shrink: 0; }

    .pg-card-title { font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 8px; line-height: 1.3; overflow-wrap: anywhere; }
    .pg-card-desc { font-size: 0.9rem; color: #64748b; line-height: 1.6; margin: 0 0 16px; flex: 1; white-space: pre-line; overflow-wrap: anywhere; }

    .pg-card-meta { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .pg-meta-text { font-size: 0.78rem; color: #64748b; display: flex; align-items: center; gap: 4px; font-weight: 500;}
    .pg-badge-target { font-size: 0.72rem; font-weight: 700; color: #475569; background: #f1f5f9; padding: 3px 8px; border-radius: 6px; max-width: 100%; overflow-wrap: anywhere; }

    .pg-card-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 14px; margin-top: auto; flex-wrap: wrap; gap: 10px; }
    .pg-link-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; overflow-wrap: anywhere; font-size: 0.82rem; font-weight: 700; color: #2563eb; text-decoration: none; }
    .pg-link-btn:hover { text-decoration: underline; }
    .pg-toggle-indicator { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; padding: 8px 0; min-height: 40px; font-family: inherit; font-size: 0.8rem; font-weight: 600; color: #64748b; cursor: pointer; margin-left: auto; transition: 0.2s; }
    .pg-toggle-indicator:hover { color: #1e3a8a; }
    .pg-toggle-indicator svg { transition: transform 0.2s; }
    .pg-toggle-indicator.open svg { transform: rotate(180deg); }

    /* EMPTY STATE */
    .pg-empty-state { text-align: center; padding: 80px 20px; background: white; border-radius: 24px; border: 1px dashed #cbd5e1;}
    .pg-empty-state h3 { font-size: 1.3rem; color: #1e293b; margin: 16px 0 8px;}
    .pg-empty-state p { color: #64748b; margin: 0;}
    .pg-action-btn { display: inline-flex; align-items: center; gap: 8px; margin-top: 20px; padding: 10px 20px; border: none; border-radius: 10px; background: #1e3a8a; color: white; font-family: inherit; font-size: 0.9rem; font-weight: 700; text-decoration: none; cursor: pointer; }
    .pg-action-btn:hover { background: #1e40af; }

    /* SKELETON CSS */
    .pg-skeleton-card { height: 220px; background: white; border-radius: 20px; border: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .pg-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulseSkelPg 1.5s infinite ease-in-out;}
    .pg-skeleton-card .title { height: 24px; width: 70%; }
    .pg-skeleton-card .desc.short { width: 60%; }
    @keyframes pulseSkelPg { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (max-width: 768px) {
        .page-header-premium { padding: 30px 16px 50px; }
        .page-title { font-size: 2rem; }
        .pg-toolbar { flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 12px; padding: 12px; transform: translateY(-20px); margin-top: -20px; margin-bottom: 20px;}
        .pg-search-box { width: 100%; }
        .pg-grid { grid-template-columns: 1fr; }
        .pg-card-footer { flex-direction: column; align-items: flex-start; }
        .pg-toggle-indicator { margin-left: 0; }
        /* Toolbar menumpang ke kepala halaman; bila ada pemberitahuan tamu di atasnya, jangan sampai menimpanya. */
        .pg-anon-notice + .pg-toolbar { transform: none; margin-top: 16px; }
        .pg-search-box { min-width: 0; }
        .pg-search-input { font-size: 16px; }
        .pg-grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    }

    @media (max-width: 480px) {
        .pg-main-content { padding: 0 16px 40px; }
        .pg-filter-container { flex-wrap: wrap; overflow-x: visible; padding-bottom: 0; }
        .pg-card { padding: 16px; border-radius: 16px; }
        .pg-empty-state { padding: 48px 16px; }
    }
`;
