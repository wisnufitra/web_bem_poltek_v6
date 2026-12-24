// Gaya untuk PublikasiHome.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
        .pub-wrapper { background: #fff; min-height: 100vh; font-family: 'Inter', sans-serif; }
        
        /* HEADER HERO */
        .pub-header { background: #0f172a; color: white; padding: 40px 20px 60px; text-align: center; position: relative; }
        .pub-header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 40px; background: #fff; border-radius: 50% 50% 0 0 / 40px 40px 0 0; }
        
        .header-content { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; position: relative; z-index: 10; }
        
        .header-top-row { display: flex; align-items: center; gap: 16px; margin-bottom: 8px; flex-wrap: wrap; justify-content: center; }
        .badge-repo { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); padding: 6px 14px; border-radius: 30px; font-size: 0.75rem; font-weight: 700; letter-spacing: 1px; color: #bae6fd; }
        
        .pub-header h1 { font-size: 2.5rem; font-weight: 800; margin: 0; line-height: 1.2; }
        .pub-header p { color: #94a3b8; font-size: 1.1rem; margin: 0 0 10px; max-width: 600px; }
        
        .search-bar-lg { position: relative; width: 100%; max-width: 600px; margin-bottom: 30px; }
        .search-icon { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); color: #64748b; }
        .search-bar-lg input { width: 100%; padding: 18px 20px 18px 54px; border-radius: 50px; border: none; font-size: 1rem; outline: none; box-shadow: 0 10px 30px rgba(0,0,0,0.3); transition: 0.2s; }
        .search-bar-lg input:focus { transform: scale(1.02); }
        
        .hero-stats { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: -20px; }
        .stat-pill { background: rgba(255,255,255,0.1); backdrop-filter: blur(5px); border: 1px solid rgba(255,255,255,0.15); padding: 8px 16px; border-radius: 20px; font-size: 0.9rem; color: #e0f2fe; display: flex; align-items: center; gap: 8px; }

        /* CTA: Ajukan Karya */
        .btn-ajukan-karya { display: inline-flex; align-items: center; gap: 8px; background: #2563eb; color: #fff; padding: 12px 22px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 0.95rem; box-shadow: 0 10px 20px -6px rgba(37,99,235,0.6); transition: 0.2s; margin-top: 4px; }
        .btn-ajukan-karya:hover { background: #1d4ed8; transform: translateY(-2px); }
        .btn-ajukan-karya-side { display: flex; align-items: center; justify-content: center; gap: 8px; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; padding: 10px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 0.85rem; margin-bottom: 16px; transition: 0.2s; }
        .btn-ajukan-karya-side:hover { background: #2563eb; color: #fff; }

        /* LAYOUT UTAMA */
        .pub-container { max-width: 1200px; margin: 0 auto 60px; padding: 0 20px; display: grid; grid-template-columns: 280px 1fr; gap: 50px; position: relative; z-index: 20; }
        
        /* SIDEBAR */
        .filters { display: flex; flex-direction: column; gap: 24px; padding-top: 20px; }
        .sidebar-card { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
        .card-head, .filter-head { font-weight: 700; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; font-size: 1rem; }
        
        .filter-group { margin-bottom: 20px; }
        .filter-group label { display: block; font-weight: 600; font-size: 0.85rem; color: #475569; margin-bottom: 8px; }
        .filter-group select { width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e0; font-size: 0.9rem; background: #fff; outline: none; }
        .btn-reset-sidebar { width: 100%; padding: 10px; background: #f1f5f9; color: #475569; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.85rem; }
        .btn-reset-sidebar:hover { background: #e2e8f0; }

        .info-card-side ul { list-style: none; padding: 0; margin: 0; }
        .info-card-side li { margin-bottom: 10px; }
        .info-card-side a { text-decoration: none; color: #475569; font-size: 0.9rem; display: flex; align-items: center; gap: 8px; transition: 0.2s; }
        .info-card-side a:hover { color: #3b82f6; transform: translateX(4px); }

        /* RESULTS AREA */
        .results { padding-top: 20px; }
        .results-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; }
        .results-header h2 { margin: 0; font-size: 1.4rem; color: #0f172a; }
        .count-badge { background: #e2e8f0; color: #475569; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 600; }

        .scholar-list { display: flex; flex-direction: column; gap: 30px; }
        .scholar-item { padding-bottom: 20px; }
        
        .item-title { display: block; font-size: 1.25rem; color: #1a0dab; text-decoration: none; font-weight: 500; margin-bottom: 6px; font-family: 'Arial', sans-serif; }
        .item-title:hover { text-decoration: underline; }
        
        .item-meta { font-size: 0.9rem; color: #006621; margin-bottom: 8px; font-family: 'Arial', sans-serif; }
        .item-meta .separator { color: #5f6368; margin: 0 4px; }
        
        .item-abstract { font-size: 0.95rem; color: #4d5156; line-height: 1.6; margin-bottom: 10px; font-family: 'Arial', sans-serif; }
        
        .item-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; flex-wrap: wrap; gap: 10px; }
        .pub-footer-links { font-size: 0.85rem; display: flex; gap: 16px; align-items: center; }
        .pub-footer-links .action-link { color: #1a0dab; text-decoration: none; font-weight: 500; }
        .pub-footer-links .action-link:hover { text-decoration: underline; }
        .stats-tiny { color: #94a3b8; display: flex; align-items: center; gap: 4px; font-size: 0.8rem; }
        
        .badge-prodi { font-size: 0.75rem; background: #f1f3f4; color: #5f6368; padding: 2px 8px; border-radius: 4px; font-weight: 600; }
        .badge-bidang { font-size: 0.75rem; padding: 2px 8px; border-radius: 4px; font-weight: 600; }

        .scholar-loading, .scholar-empty { text-align: center; padding: 60px 20px; color: #64748b; font-style: italic; }
        .scholar-empty svg { margin-bottom: 16px; color: #cbd5e1; }
        .spinner { border: 3px solid #e2e8f0; border-top: 3px solid #3b82f6; border-radius: 50%; width: 24px; height: 24px; animation: spin 1s linear infinite; display: inline-block; vertical-align: middle; margin-right: 10px; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        /* PAGINATION */
        .scholar-pagination { display: flex; justify-content: center; align-items: center; gap: 20px; margin-top: 50px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
        .btn-page { display: flex; align-items: center; gap: 8px; border: none; background: none; color: #1a73e8; cursor: pointer; font-size: 0.9rem; font-weight: 600; }
        .btn-page:disabled { color: #cbd5e1; cursor: not-allowed; }
        .page-info { color: #0f172a; font-size: 0.9rem; }

        .results-header { flex-wrap: wrap; gap: 8px; }
        .btn-page, .btn-reset-sidebar, .info-card-side a { min-height: 44px; }
        .btn-page:focus-visible, .btn-reset-sidebar:focus-visible, .action-link:focus-visible, .item-title:focus-visible, .info-card-side a:focus-visible, .filter-group select:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
        .item-title, .item-abstract { overflow-wrap: anywhere; }
        .scholar-pagination { flex-wrap: wrap; gap: 12px; }

        /* Layar sempit: panel samping DITAMPILKAN (dulu disembunyikan, sehingga filter dan tautan Bantuan/Panduan/Kebijakan/Kontak
           tidak terjangkau dari HP). Urutan: filter, hasil, lalu kartu bantuan. */
        @media (max-width: 900px) {
           .pub-container { display: flex; flex-direction: column; gap: 24px; }
           .filters { display: contents; }
           .filter-card-side { order: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; }
           .filter-card-side .filter-group { margin-bottom: 0; }
           .filter-card-side .filter-group:first-child, .filter-card-side .btn-reset-sidebar { grid-column: 1 / -1; }
           .filter-card-side .filter-group:first-child .filter-head { margin-bottom: 0; }
           .results { order: 2; }
           .info-card-side { order: 3; }
           .pub-header { padding-bottom: 60px; }
        }
        @media (max-width: 480px) {
           .filter-card-side { grid-template-columns: 1fr; }
        }
      `;
