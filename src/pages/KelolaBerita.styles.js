// Gaya untuk KelolaBerita.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `;
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }
    .fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from {opacity:0; transform:translateY(-10px);} to {opacity:1; transform:translateY(0);} }
    .mt-2 { margin-top: 8px;} .mt-3 { margin-top: 16px;} .mb-4 { margin-bottom: 24px; }
    
    .page-header { margin-bottom: 24px; } 
    .page-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.05rem; margin: 4px 0 0 0; }

    /* DASHBOARD CARDS */
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 16px; }
    .stat-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .sc-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .sc-icon.bg-blue { background: #eff6ff; color: #2563eb; } .sc-icon.bg-green { background: #f0fdf4; color: #16a34a; } .sc-icon.bg-yellow { background: #fffbeb; color: #d97706; }
    .sc-label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin: 0 0 4px; }
    .sc-value { font-size: 1.8rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1;}

    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); margin-bottom: 32px; overflow: hidden; }
    .admin-card-header { padding: 24px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;}
    
    /* NEW STUDIO LAYOUT (SPLIT PANE) */
    .studio-layout { display: flex; align-items: stretch; min-height: 70vh; }
    .studio-sidebar { width: 300px; background: #f8fafc; border-right: 1px solid #e2e8f0; padding: 24px; display: flex; flex-direction: column; flex-shrink: 0;}
    .studio-main { flex: 1; padding: 32px; display: flex; flex-direction: column; background: white;}
    
    /* TOOLBAR RICH TEXT & AI */
    .rt-toolbar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 2px solid #f1f5f9;}
    .rt-group { display: flex; gap: 4px; background: #f8fafc; padding: 4px; border-radius: 8px; border: 1px solid #e2e8f0;}
    .rt-group button { background: transparent; border: none; padding: 6px 10px; border-radius: 6px; cursor: pointer; color: #475569; display: flex; align-items: center; transition: 0.2s;}
    .rt-group button:hover { background: #e2e8f0; color: #0f172a;}
    .ai-group { margin-left: auto; background: #eff6ff; border-color: #bfdbfe;}
    .btn-ai { font-size: 0.8rem; font-weight: 700; color: #2563eb !important; gap: 6px;}
    .btn-ai.outline { background: white !important; border: 1px solid #bfdbfe !important; }
    .btn-ai:hover { background: #dbeafe !important;}

    /* TEXT AREA */
    .studio-title-input { width: 100%; border: none; font-size: 2.2rem; font-weight: 800; color: #0f172a; outline: none; margin-bottom: 16px; font-family: 'Inter', sans-serif;}
    .studio-title-input::placeholder { color: #cbd5e1; }
    .studio-editor-wrapper { flex: 1; display: flex; flex-direction: column; position: relative;}
    .studio-textarea { flex: 1; width: 100%; border: none; outline: none; font-size: 1.15rem; line-height: 1.8; color: #334155; font-family: 'Merriweather', Georgia, serif; resize: none; min-height: 400px;}
    .studio-textarea::placeholder { color: #94a3b8; font-style: italic; font-family: 'Inter', sans-serif;}
    .studio-word-counter { position: absolute; bottom: -20px; right: 0; font-size: 0.8rem; font-weight: 600; color: #94a3b8; display: flex; align-items: center; gap: 6px; background: white; padding: 4px 0;}

    /* SIDEBAR ELEMENTS */
    .sb-section { margin-bottom: 24px; }
    .sb-section h4 { font-size: 0.85rem; font-weight: 800; color: #1e293b; text-transform: uppercase; margin: 0 0 12px; display: flex; align-items: center; gap: 8px;}
    .sb-label { display: block; font-size: 0.8rem; font-weight: 600; color: #64748b; margin-bottom: 6px;}
    .sb-input { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; outline: none; background: white; transition: 0.2s;}
    .sb-input:focus { border-color: #2563eb; }
    .sb-input-icon { display: flex; align-items: center; background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding-left: 12px; transition: 0.2s; }
    .sb-input-icon:focus-within { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
    .sb-input-icon svg { color: #94a3b8; }
    .sb-input.no-border { border: none; background: transparent; padding-left: 8px;}
    .sb-input.no-border:focus { box-shadow: none; }
    .sb-actions { margin-top: auto; padding-top: 24px; border-top: 1px solid #e2e8f0; }

    /* WHATSAPP PREVIEW CARD */
    .wa-preview-card { background: #e5ddd5; padding: 12px; border-radius: 12px; font-family: sans-serif;}
    .wa-img { height: 120px; background: white; border-radius: 8px 8px 0 0; overflow: hidden;}
    .wa-img img { width: 100%; height: 100%; object-fit: cover; }
    .wa-placeholder { height: 100%; display: flex; align-items: center; justify-content: center; background: #cbd5e1; color: white; font-weight: 800; font-size: 1.5rem;}
    .wa-body { background: #f0f2f5; padding: 10px; border-radius: 0 0 8px 8px; border-left: 4px solid #3b82f6;}
    .wa-body strong { display: block; font-size: 0.9rem; color: #111b21; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 2px;}
    .wa-body p { margin: 0 0 4px; font-size: 0.8rem; color: #667781; line-height: 1.3;}
    .wa-body span { font-size: 0.7rem; color: #667781; text-transform: uppercase;}

    /* BUTTONS */
    .btn-primary { background-color: #2563eb; color: white; border: none; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-primary:hover { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(37,99,235,0.2);}
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;}
    .btn-secondary:hover { background-color: #f8fafc; color: #0f172a; border-color: #94a3b8;}
    .btn-danger { background-color: #ef4444; color: white; border: none; padding: 12px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-danger:hover { background-color: #dc2626; }
    .btn-full { width: 100%; }
    .btn-icon { background: transparent; border: none; color: #94a3b8; padding: 8px; cursor: pointer; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-icon:hover { background: #fee2e2; color: #ef4444; }

    /* IMAGE UPLOADER MINIFIED FOR SIDEBAR */
    .image-uploader-container { width: 100%; }
    .image-uploader-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .image-preview { position: relative; width: 100%; aspect-ratio: 4/3; cursor: grab; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;}
    .image-preview img { width: 100%; height: 100%; object-fit: cover; }
    .badge-cover { position: absolute; bottom: 4px; left: 4px; background: #2563eb; color: white; font-size: 0.6rem; font-weight: 800; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px;}
    .drag-handle-img { position: absolute; top: 4px; left: 4px; color: white; background-color: rgba(0,0,0,0.5); border-radius: 4px; padding: 2px; pointer-events: none; }
    .delete-img-button { position: absolute; top: 4px; right: 4px; background: #ef4444; color: white; border: none; border-radius: 50%; cursor: pointer; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; opacity: 0.8;}
    .delete-img-button:hover { opacity: 1; transform: scale(1.1);}
    .upload-box { width: 100%; aspect-ratio: 4/3; border: 2px dashed #cbd5e1; border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; color: #94a3b8; background: white; transition: 0.2s;}
    .upload-box:hover { border-color: #2563eb; color: #2563eb; background: #eff6ff;}
    .upload-box span { font-size: 0.7rem; font-weight: 600; margin-top: 4px; }
    .upload-box input[type="file"] { display: none; }
    .field-hint { font-size: 0.7rem; color: #94a3b8; display: block; margin-top: 8px; line-height: 1.4;}

    /* MODERN LIST TABLE */
    .list-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; gap: 16px;}
    .tab-filters { display: flex; gap: 8px; background: #f1f5f9; padding: 4px; border-radius: 10px;}
    .tab-btn { background: transparent; border: none; padding: 8px 16px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; color: #64748b; cursor: pointer; transition: 0.2s;}
    .tab-btn:hover { color: #0f172a; }
    .tab-btn.active { background: white; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .search-sort-group { display: flex; gap: 12px; }
    .input-search { border: 1px solid #cbd5e1; padding: 8px 12px 8px 36px; border-radius: 8px; font-size: 0.9rem; outline: none; width: 220px; transition: 0.2s;}
    .input-search:focus { border-color: #2563eb; width: 250px;}
    .input-sort { border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 8px; font-size: 0.9rem; outline: none; font-weight: 600; color: #475569;}
    
    .news-table-wrapper { overflow-x: auto; }
    .news-table { width: 100%; border-collapse: collapse; text-align: left; }
    .news-table th { padding: 16px 24px; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;}
    .news-table td { padding: 16px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .news-table tr:hover { background-color: #f8fafc; }
    .news-table tr.row-draft { opacity: 0.7; }
    .news-table tr.row-pinned { background-color: #fffbeb; }
    
    .td-title-wrapper { display: flex; align-items: center; gap: 16px; }
    .td-thumb { width: 48px; height: 48px; border-radius: 8px; object-fit: cover; flex-shrink: 0; border: 1px solid #e2e8f0;}
    .td-thumb.placeholder { background: #f1f5f9; display: flex; align-items: center; justify-content: center; color: #94a3b8; }
    .td-info { display: flex; flex-direction: column; gap: 4px; }
    .td-info strong { font-size: 1rem; color: #0f172a; line-height: 1.3;}
    .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .td-date { font-size: 0.8rem; color: #94a3b8; font-weight: 500;}
    
    .badge-cat { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid #e2e8f0;}
    .badge-status { font-size: 0.7rem; padding: 4px 8px; border-radius: 4px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 4px;}
    .badge-status.pub { background: #dcfce7; color: #166534; }
    .badge-status.draf { background: #f1f5f9; color: #475569; }
    .badge-status.pin { background: #fef3c7; color: #d97706; }
    
    .td-stats { display: flex; align-items: center; gap: 6px; color: #475569; font-size: 0.9rem; }
    .td-actions { display: flex; gap: 8px; }
    .btn-act { padding: 8px; border-radius: 8px; border: none; background: white; border: 1px solid #e2e8f0; color: #64748b; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center;}
    .btn-act:hover { background: #f1f5f9; border-color: #cbd5e1;}

    /* MODALS & NOTIFICATIONS */
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; font-weight: 600; animation: slideDown 0.3s ease-out;}
    
    .preview-modal { background: white; width: 100%; max-width: 800px; height: 90vh; border-radius: 20px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px rgba(0,0,0,0.3);}
    .preview-header { padding: 16px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;}
    .preview-body { padding: 40px; overflow-y: auto; flex: 1; }

    .admin-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s; }
    .admin-modal-content { background-color: white; padding: 32px; border-radius: 20px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);}
    .modal-icon-warning { width: 64px; height: 64px; background: #fee2e2; color: #ef4444; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
    .admin-modal-title { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 12px; line-height: 1.4;}
    .admin-modal-actions { display: flex; gap: 12px; justify-content: center; }

    .empty-state { text-align: center; padding: 80px 20px; }
    .empty-state svg { color: #cbd5e1; margin-bottom: 16px; }
    .empty-state-text { font-size: 1.25rem; font-weight: 800; color: #1e293b; margin: 0 0 8px; }
    .empty-state-subtext { margin: 0; color: #64748b; }

    /* --- CSS BARU UNTUK PENGATUR POSISI SAMPUL --- */
    .image-preview.cover-adjust-wrapper { overflow: hidden; }
    .cover-image-bg { width: 100%; height: 100%; background-size: cover; background-repeat: no-repeat; transition: background-position 0.1s ease; }
    .normal-img-preview { width: 100%; height: 100%; object-fit: cover; }

    .cover-position-control {
        position: absolute; bottom: 0; left: 0; right: 0;
        background: rgba(0,0,0,0.6); backdrop-filter: blur(2px);
        padding: 4px 8px; display: flex; align-items: center; gap: 6px;
        opacity: 0; transition: 0.2s; z-index: 3;
    }
    .image-preview:hover .cover-position-control { opacity: 1; }

    /* Styling Slider Range Chrome/Safari/Edge */
    .cover-slider { -webkit-appearance: none; width: 100%; height: 4px; background: rgba(255,255,255,0.3); border-radius: 2px; outline: none; }
    .cover-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 12px; height: 12px; background: white; border-radius: 50%; cursor: ew-resize; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
    /* Firefox */
    .cover-slider::-moz-range-thumb { width: 12px; height: 12px; background: white; border-radius: 50%; cursor: ew-resize; border: none; }
    /* --- END CSS BARU --- */

    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }

    @media (max-width: 1024px) {
        .studio-layout { flex-direction: column-reverse; }
        .studio-sidebar { width: 100%; border-right: none; border-bottom: 1px solid #e2e8f0; }
        .studio-textarea { min-height: 300px; }
    }
    @media (max-width: 768px) {
        .admin-page { padding: 16px; }
        .list-toolbar { flex-direction: column; align-items: stretch; }
        .tab-filters { overflow-x: auto; white-space: nowrap; padding-bottom: 8px;}
        .search-sort-group { flex-direction: column; }
        .input-search { width: 100%; }
        .news-table th:nth-child(2), .news-table td:nth-child(2),
        .news-table th:nth-child(4), .news-table td:nth-child(4) { display: none; } 
    }
`;
