// Gaya untuk PublikasiDetail.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `.loader-container { text-align: center; padding: 100px 20px; color: #64748b; } .spinner { border: 4px solid #e2e8f0; border-top: 4px solid #3b82f6; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto 16px; } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`;
export const INLINE_CSS_2 = `
           /* CSS Disini juga saya ubah nama classnya */
           .detail-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; padding-top:20px; }
           .detail-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; }
           .detail-nav-content { width: 100%; max-width: 1200px; margin: 0 auto; }
           .detail-nav-back { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; }
           .block-container { text-align: center; padding: 100px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
           .block-container h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.5rem; }
           .block-container p { color: #64748b; max-width: 500px; line-height: 1.6; margin-bottom: 24px; }
           .status-pill { padding: 8px 16px; border-radius: 50px; font-weight: 600; font-size: 0.9rem; margin-bottom: 30px; }
           .status-pill.pending { background: #fffbeb; color: #d97706; border: 1px solid #fcd34d; }
           .status-pill.rejected { background: #fef2f2; color: #ef4444; border: 1px solid #fca5a5; }
           .btn-back-home { background: #0f172a; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; transition: 0.2s; }
           .btn-back-home:hover { background: #1e293b; }
        `;
export const INLINE_CSS_3 = `
        /* VARIABEL LOKAL SAJA (HAPUS :ROOT AGAR TIDAK KONFLIK GLOBAL) */
        .detail-wrapper { 
            --primary: #0f172a; --accent: #3b82f6; --bg: #f8fafc; --border: #e2e8f0; 
            --text-main: #1e293b; --text-muted: #64748b; 
            background: var(--bg); min-height: 100vh; font-family: 'Inter', sans-serif; 
            padding-bottom: 60px; 
        }
        
        /* CLASS NAVBAR DETAIL (GANTI NAMA CLASS AGAR UNIK) */
        .detail-nav { background: white; border-bottom: 1px solid var(--border); padding: 0 20px; position: sticky; z-index: 100; box-shadow: 0 2px 10px rgba(0,0,0,0.03); top: 88px; }
        
        .detail-nav-content { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; height: 60px; }
        
        .detail-nav-back { text-decoration: none; color: var(--text-muted); font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
        .detail-nav-back:hover { color: var(--accent); }
        
        .detail-meta-id { font-family: monospace; background: #f1f5f9; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; color: var(--text-main); }

        .detail-container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }

        .doc-header { margin: 40px 0; border-bottom: 1px solid var(--border); padding-bottom: 30px; }
        .header-badges { display: flex; gap: 8px; margin-bottom: 16px; }
        .type-label { background: #dbeafe; color: #1e40af; font-size: 0.8rem; font-weight: 700; padding: 4px 10px; border-radius: 20px; text-transform: uppercase; }
        .lang-label { background: #f1f5f9; color: #475569; font-size: 0.8rem; font-weight: 600; padding: 4px 10px; border-radius: 20px; }
        .doc-title { font-size: 2.2rem; color: var(--primary); margin: 0 0 20px; line-height: 1.25; font-weight: 800; }
        
        .meta-row { display: flex; gap: 24px; color: var(--text-muted); font-size: 0.95rem; flex-wrap: wrap; }
        .meta-item { display: flex; align-items: center; gap: 6px; }
        .badge-conf { color: #d97706; background: #fef3c7; padding: 2px 8px; border-radius: 4px; font-size: 0.85rem; font-weight: 600; }

        .doc-layout { display: grid; grid-template-columns: 2.5fr 1fr; gap: 40px; }
        
        .section-card { background: white; border: 1px solid var(--border); border-radius: 12px; padding: 30px; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
        .section-head { font-size: 1.2rem; margin: 0 0 16px; color: var(--primary); font-weight: 700; display: flex; align-items: center; gap: 8px; }
        .section-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .abstract-text { line-height: 1.8; color: #334155; text-align: justify; font-size: 1rem; }
        .tags-container { margin-top: 20px; display: flex; gap: 8px; flex-wrap: wrap; }
        .tag { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 0.85rem; display: flex; align-items: center; gap: 4px; }
        
        .section-card.no-padding { padding: 0; overflow: hidden; }
        .pdf-header-bar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #f8fafc; border-bottom: 1px solid var(--border); }
        .pdf-header-bar .section-head { margin: 0; font-size: 1rem; }
        .btn-icon-pdf { color: var(--text-muted); cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 6px; }
        .btn-icon-pdf:hover { background: #e2e8f0; color: var(--primary); }
        .pdf-viewer-wrapper { position: relative; height: 750px; background: #525659; }
        .pdfv { display: flex; flex-direction: column; height: 100%; }
        .pdfv-bar { display: flex; justify-content: space-between; align-items: center; padding: 6px 12px; background: #3b3f42; color: #e2e8f0; font-size: .85rem; }
        .pdfv-zoom { display: inline-flex; align-items: center; gap: 8px; }
        .pdfv-zoom button { background: transparent; border: 0; color: #e2e8f0; cursor: pointer; padding: 4px; border-radius: 4px; display: flex; }
        .pdfv-zoom button:hover { background: rgba(255,255,255,.15); }
        .pdfv-scroll { flex: 1; overflow: auto; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .pdfv-page { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.35); flex: none; }
        .pdfv-page canvas { display: block; }
        .pdfv-msg { color: #e2e8f0; padding: 30px 12px; text-align: center; }
        .pdf-corner-shield { position: absolute; top: 0; right: 0; width: 72px; height: 64px; background: transparent; z-index: 2; }
        .btn-icon-pdf { border: 0; background: transparent; }
        .pdf-viewer-wrapper iframe { width: 100%; height: 100%; border: none; display: block; }
        .link-fullscreen { color: var(--accent); text-decoration: none; font-size: 0.9rem; font-weight: 600; display: flex; align-items: center; gap: 4px; }
        
        .references-text p { font-size: 0.9rem; color: #475569; margin-bottom: 8px; padding-left: 16px; text-indent: -16px; }

        .related-grid { display: flex; flex-direction: column; gap: 12px; }
        .related-card { display: flex; align-items: center; gap: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 8px; text-decoration: none; transition: 0.2s; background: #fafafa; }
        .related-card:hover { border-color: var(--accent); background: white; transform: translateX(5px); box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
        .rel-icon { color: #94a3b8; background: white; padding: 10px; border-radius: 8px; border: 1px solid var(--border); }
        .related-card:hover .rel-icon { color: var(--accent); border-color: var(--accent); }
        .rel-info { flex: 1; }
        .rel-info h4 { margin: 0 0 4px; font-size: 1rem; color: var(--text-main); font-weight: 600; }
        .rel-meta { font-size: 0.8rem; color: var(--text-muted); }
        .rel-arrow { color: #cbd5e1; }
        .related-card:hover .rel-arrow { color: var(--accent); }

        .sidebar-sticky { position: sticky; top: 140px; display: flex; flex-direction: column; gap: 20px; }
        .info-card { background: white; padding: 20px; border-radius: 12px; border: 1px solid var(--border); }
        .info-card h4 { margin: 0 0 16px; font-size: 0.95rem; color: var(--primary); display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
        
        .credit-label { font-size: 0.75rem; text-transform: uppercase; color: #94a3b8; font-weight: 700; margin-bottom: 10px; letter-spacing: 0.5px; }
        .person-row { display: flex; gap: 10px; margin-bottom: 12px; align-items: flex-start; }
        .icon-user { color: #3b82f6; margin-top: 2px; flex-shrink: 0; }
        .icon-grad { color: #f59e0b; margin-top: 2px; flex-shrink: 0; }
        .p-name { font-weight: 600; font-size: 0.9rem; color: #1e293b; line-height: 1.3; }
        .p-sub { font-size: 0.8rem; color: #64748b; margin-top: 1px; }
        .divider-sm { border: none; border-top: 1px solid #f1f5f9; margin: 8px 0 16px; }
        .contact-row { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; }
        .contact-row a { color: #3b82f6; text-decoration: none; font-weight: 500; }

        .action-card { background: white; padding: 24px; border-radius: 12px; border: 1px solid var(--border); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); text-align: center; }
        .file-preview-mini { background: #f1f5f9; width: 64px; height: 80px; margin: 0 auto 16px; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #64748b; border: 1px solid var(--border); }
        .file-preview-mini .ext { font-weight: 800; font-size: 0.9rem; color: #0f172a; }
        .file-preview-mini .size { font-size: 0.6rem; margin-top: 2px; }
        .btn-download-lg { width: 100%; background: var(--primary); color: white; border: none; padding: 14px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .btn-download-lg:hover { background: #1e293b; transform: translateY(-2px); }
        .stats-row { display: flex; justify-content: center; gap: 16px; margin-top: 16px; font-size: 0.85rem; color: var(--text-muted); font-weight: 500; }

        .citation-box { background: #f8fafc; padding: 10px; border-radius: 6px; font-family: serif; font-size: 0.9rem; color: #334155; margin-bottom: 12px; font-style: italic; line-height: 1.4; border: 1px dashed var(--border); }
        .btn-outline-sm { width: 100%; border: 1px solid var(--border); background: white; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; color: var(--text-main); font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px; transition: 0.2s; }
        .btn-outline-sm:hover { border-color: var(--accent); color: var(--accent); }
        
        .citation-actions { margin-top: 10px; display: flex; gap: 8px; }
        .btn-mini-tag { border: 1px solid var(--border); background: white; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; color: var(--text-muted); cursor: pointer; transition: 0.2s; }
        .btn-mini-tag:hover { background: #f1f5f9; color: var(--primary); border-color: #cbd5e1; }

        .share-buttons { display: flex; gap: 10px; margin-bottom: 20px; }
        .btn-icon { flex: 1; border: 1px solid var(--border); background: white; height: 40px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: var(--text-muted); transition: 0.2s; }
        .btn-icon:hover { color: white; border-color: transparent; }
        .btn-icon.wa:hover { background: #25D366; }
        .btn-icon.ln:hover { background: #0077b5; }
        .btn-icon.link:hover { background: var(--primary); }
        .qr-box { display: flex; flex-direction: column; align-items: center; gap: 8px; padding-top: 16px; border-top: 1px solid var(--border); }
        .qr-box img { width: 100px; height: 100px; mix-blend-mode: multiply; }
        .qr-box span { font-size: 0.75rem; color: var(--text-muted); }

        .tech-meta { font-size: 0.85rem; color: var(--text-muted); margin-top: 20px; }
        .tech-meta .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid var(--border); }
        .tech-meta .row:last-child { border: none; }
        .tech-meta span { font-weight: 600; }

        .doc-title, .abstract-text, .rel-info h4, .p-name, .citation-box { overflow-wrap: anywhere; }
        .pdf-empty { display: flex; align-items: center; justify-content: center; height: 100%; color: #e2e8f0; padding: 20px; text-align: center; }
        .no-file-note { margin: 0 0 8px; color: var(--text-muted); font-size: 0.9rem; }
        .btn-icon, .btn-outline-sm, .btn-mini-tag, .btn-download-lg { min-height: 44px; }
        .btn-icon:focus-visible, .btn-outline-sm:focus-visible, .btn-mini-tag:focus-visible, .btn-download-lg:focus-visible, .detail-nav-back:focus-visible, .related-card:focus-visible, .btn-icon-pdf:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
        .detail-nav-content { flex-wrap: wrap; gap: 8px; }

        @media (max-width: 900px) {
           .doc-layout { grid-template-columns: 1fr; }
           .sidebar-sticky { position: static; }
           .doc-title { font-size: 1.8rem; }
           .abstract-text { text-align: left; }
           .pdf-viewer-wrapper { height: 420px; }
           .meta-row { gap: 12px 16px; }
        }
        @media (max-width: 480px) {
           .section-card { padding: 20px; }
           .detail-container { padding: 0 14px; }
           .doc-title { font-size: 1.5rem; }
        }
      `;
