// Gaya untuk AdminDokumen.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `;
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    .fade-in { animation: fadeIn 0.3s ease-out; } @keyframes fadeIn { from {opacity:0; transform:translateY(-10px);} to {opacity:1; transform:translateY(0);} }
    .mt-2 { margin-top: 8px;} .mt-3 { margin-top: 16px;} .mb-4 { margin-bottom: 24px; }
    .loader-center { display: flex; justify-content: center; align-items: center; height: 80vh; }
    
    .page-header { margin-bottom: 28px; } 
    .page-title { color: #1e293b; font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.05rem; margin: 6px 0 0 0; }

    /* DASHBOARD CARDS */
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 20px; }
    .stat-card { background: white; padding: 24px; border-radius: 20px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 20px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); transition: 0.3s;}
    .stat-card:hover { transform: translateY(-4px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.05); border-color: #cbd5e1;}
    .sc-icon { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;}
    .sc-icon.bg-blue { background: #eff6ff; color: #2563eb; } .sc-icon.bg-green { background: #f0fdf4; color: #16a34a; } .sc-icon.bg-red { background: #fef2f2; color: #dc2626; }
    .sc-label { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin: 0 0 6px; letter-spacing: 0.5px;}
    .sc-value { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0; line-height: 1;}

    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.02); margin-bottom: 32px; overflow: hidden; }
    .action-header { display: flex; gap: 16px; padding: 24px; border-bottom: 1px solid #f1f5f9; background: white;}
    .main-act { flex: 1; font-size: 1.05rem !important; }
    
    /* FORM & INPUTS REFINED */
    .form-container { background: #f8fafc; padding: 32px; border-bottom: 1px solid #e2e8f0;}
    .form-title { margin: 0 0 24px; color: #1e293b; font-size: 1.2rem; display: flex; align-items: center; gap: 8px;}
    .form-split { display: grid; grid-template-columns: 1.2fr 1fr; gap: 32px; }
    .form-col { display: flex; flex-direction: column; gap: 20px; }
    
    .sb-label { display: block; font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 8px;}
    .sb-input { width: 100%; padding: 14px 16px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 0.95rem; font-family: inherit; outline: none; background: white; transition: 0.2s; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);}
    .sb-input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37,99,235,0.1);}
    .sb-input-icon { display: flex; align-items: center; background: white; border: 1px solid #cbd5e1; border-radius: 12px; padding-left: 16px; transition: 0.2s; box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);}
    .sb-input-icon:focus-within { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37,99,235,0.1); }
    .sb-input.no-border { border: none; background: transparent; padding-left: 12px; box-shadow: none;}
    .form-actions { display: flex; gap: 16px; justify-content: flex-end; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0;}
    
    /* RADIO BUTTONS AKSES */
    .radio-card { flex: 1; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; font-weight: 700; color: #475569; background: white; transition: 0.2s; font-size: 0.95rem;}
    .radio-card input { display: none; }
    .radio-card:hover { background: #f8fafc; border-color: #94a3b8; }
    .radio-card.active { background: #eff6ff; border-color: #2563eb; color: #1e40af; box-shadow: 0 4px 12px rgba(37,99,235,0.1);}
    .radio-card.internal.active { background: #fef2f2; border-color: #ef4444; color: #991b1b; box-shadow: 0 4px 12px rgba(239,68,68,0.1);}

    /* HYBRID UPLOAD BOX */
    .hybrid-upload-box { border: 1px solid #cbd5e1; border-radius: 16px; overflow: hidden; background: white; box-shadow: 0 4px 6px rgba(0,0,0,0.02);}
    .hu-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;}
    .hu-tabs { display: flex; background: #e2e8f0; padding: 4px; border-radius: 10px;}
    .hu-tabs button { background: transparent; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; color: #64748b; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s;}
    .hu-tabs button.active { background: white; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .hu-body { padding: 24px; }
    
    .file-dropzone { border: 2px dashed #cbd5e1; border-radius: 12px; padding: 40px 20px; text-align: center; cursor: pointer; position: relative; transition: 0.2s; background: #f8fafc;}
    .file-dropzone:hover { border-color: #2563eb; background: #eff6ff; }
    .file-dropzone input[type="file"] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
    .file-ready { color: #16a34a; font-weight: 800; display: flex; flex-direction: column; align-items: center; gap: 8px;}
    .file-empty { color: #94a3b8; font-weight: 600; display: flex; flex-direction: column; align-items: center; gap: 8px;}
    
    .icon-preview-mini { margin-top: 16px; display: flex; align-items: center; gap: 12px; padding-top: 16px; border-top: 1px dashed #e2e8f0;}
    .ip-badge { background: #f1f5f9; padding: 6px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 6px;}

    /* BUTTONS */
    .btn-primary { background-color: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; }
    .btn-primary:hover { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(37,99,235,0.2);}
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;}
    .btn-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; color: #0f172a;}
    .btn-success { background-color: #10b981; color: white; border: none; padding: 12px 28px; border-radius: 12px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; font-size: 1rem;}
    .btn-success:hover { background-color: #059669; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(16,185,129,0.2);}
    .btn-icon { background: transparent; border: none; color: #94a3b8; padding: 8px; cursor: pointer; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-icon:hover { background: #fee2e2; color: #ef4444; }

    /* TABEL & LIST */
    .list-toolbar { padding: 20px 24px; }
    .tab-filters { display: flex; gap: 10px; }
    .tab-btn { background: transparent; border: none; padding: 10px 20px; border-radius: 100px; font-size: 0.9rem; font-weight: 700; color: #64748b; cursor: pointer; transition: 0.2s; border: 1px solid transparent;}
    .tab-btn:hover { background: #f1f5f9; border-color: #e2e8f0; }
    .tab-btn.active { background: #1e293b; color: white; border-color: #1e293b; }
    
    .bulk-action-bar { background: #eff6ff; border-bottom: 1px solid #bfdbfe; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
    .bulk-count { font-weight: 800; color: #1e40af; display: flex; align-items: center; gap: 8px; font-size: 1.05rem;}
    .bulk-actions { display: flex; gap: 12px; }
    .btn-act-flat { background: white; border: 1px solid; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; font-size: 0.85rem; transition: 0.2s;}
    .btn-act-flat.blue { border-color: #bfdbfe; color: #2563eb;} .btn-act-flat.blue:hover { background: #2563eb; color: white;}
    .btn-act-flat.yellow { border-color: #fde68a; color: #d97706;} .btn-act-flat.yellow:hover { background: #d97706; color: white;}
    .btn-act-flat.red { border-color: #fecaca; color: #ef4444;} .btn-act-flat.red:hover { background: #ef4444; color: white;}
    
    .custom-checkbox { width: 24px; height: 24px; cursor: pointer; accent-color: #2563eb; border-radius: 4px;}

    .news-table-wrapper { overflow-x: auto; }
    .news-table { width: 100%; border-collapse: collapse; text-align: left; }
    .news-table th { padding: 18px 24px; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; background: #f8fafc;}
    .news-table td { padding: 18px 24px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .news-table tr { transition: all 0.2s;}
    .news-table tr:hover { background-color: #f8fafc; }
    .news-table tr.row-draft { opacity: 0.6; }
    .news-table tr.row-pinned { background-color: #fffbeb; }
    .drag-icon { cursor: grab; opacity: 0.5; transition: 0.2s;}
    .news-table tr:hover .drag-icon { opacity: 1;}
    
    .td-doc-info { display: flex; align-items: center; gap: 16px; }
    .icon-wrap-sm { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .icon-wrap-sm.blue { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe;}
    .icon-wrap-sm.red { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;}
    .td-doc-text strong { display: block; margin-bottom: 4px; color: #0f172a; line-height: 1.3;}
    .td-doc-text a { display: inline-flex; align-items: center; gap: 4px; background: #f1f5f9; padding: 4px 8px; border-radius: 6px; font-weight: 600; transition: 0.2s;}
    .td-doc-text a:hover { background: #e2e8f0; color: #1e3a8a;}
    
    .td-badges { display: flex; flex-direction: column; gap: 6px; align-items: flex-start;}
    .badge-cat { background: #f1f5f9; color: #475569; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; border: 1px solid #e2e8f0;}
    .badge-status { font-size: 0.65rem; padding: 4px 8px; border-radius: 6px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 4px;}
    .badge-status.pub { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0;} .badge-status.draf { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0;} .badge-status.pin { background: #fef3c7; color: #d97706; border: 1px solid #fde68a;}
    .badge-acc { font-size: 0.7rem; padding: 4px 8px; border-radius: 6px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; border: 1px solid;}
    .badge-acc.pub { background: #eff6ff; color: #1e40af; border-color: #bfdbfe;}
    .badge-acc.int { background: #fef2f2; color: #991b1b; border-color: #fecaca;}
    .badge-acc.warn { background: #fffbeb; color: #92400e; border-color: #fde68a;}
    
    .td-stats { display: flex; align-items: center; gap: 6px; color: #2563eb; font-weight: 800; background: #eff6ff; padding: 6px 12px; border-radius: 8px; display: inline-flex;}

    .td-actions { display: flex; gap: 8px; }
    .btn-act { padding: 8px; border-radius: 8px; border: none; background: white; border: 1px solid #e2e8f0; color: #64748b; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center;}
    .btn-act:hover { background: #f1f5f9; border-color: #cbd5e1; transform: translateY(-2px); box-shadow: 0 4px 6px rgba(0,0,0,0.05);}
    .text-blue:hover { color: #2563eb; border-color: #bfdbfe; background: #eff6ff;}
    .text-red:hover { color: #ef4444; border-color: #fca5a5; background: #fef2f2;}

    /* TAMPILAN KOSONG (EMPTY STATE) PREMIUM */
    .admin-empty-state { 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        justify-content: center; 
        padding: 80px 24px; 
        background: #f8fafc; 
        border: 2px dashed #cbd5e1; 
        border-radius: 20px; 
        margin: 24px; 
        text-align: center;
        transition: 0.3s;
    }
    .admin-empty-state:hover {
        border-color: #94a3b8;
        background: #f1f5f9;
    }
    .empty-icon-pulse { 
        width: 88px; 
        height: 88px; 
        background: #eff6ff; 
        color: #2563eb;
        border-radius: 50%; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
        margin-bottom: 24px; 
        box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.2); 
        animation: pulseIcon 2s infinite cubic-bezier(0.66, 0, 0, 1); 
    }
    .empty-state-text { 
        font-size: 1.4rem; 
        font-weight: 800; 
        color: #1e293b; 
        margin: 0 0 12px; 
    }
    .empty-state-subtext { 
        font-size: 1rem; 
        color: #64748b; 
        margin: 0; 
        max-width: 450px; 
        line-height: 1.6; 
    }
    @keyframes pulseIcon { 
        0% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.4); } 
        70% { box-shadow: 0 0 0 20px rgba(37, 99, 235, 0); } 
        100% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0); } 
    }

    /* MODALS & NOTIFICATIONS */
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #10b981; color: white; padding: 16px 24px; border-radius: 12px; z-index: 9999; font-weight: 700; animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1); box-shadow: 0 10px 25px rgba(16,185,129,0.3); display: flex; align-items: center; gap: 8px;}
    .admin-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.7); backdrop-filter: blur(8px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; animation: fadeIn 0.2s; }
    .admin-modal-content { background-color: white; padding: 32px; border-radius: 24px; width: 100%; max-width: 500px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);}
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px;}
    .modal-header h3 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 8px;}
    
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }

    @media (max-width: 1024px) {
        .form-split { grid-template-columns: 1fr; gap: 24px;}
    }
    @media (max-width: 768px) {
        .admin-page { padding: 16px; }
        .stats-grid { grid-template-columns: 1fr; }
        .tab-filters { overflow-x: auto; white-space: nowrap; padding-bottom: 8px; }
        .bulk-action-bar { flex-direction: column; gap: 16px; align-items: stretch;}
        .news-table th:nth-child(4), .news-table td:nth-child(4),
        .news-table th:nth-child(6), .news-table td:nth-child(6) { display: none; } 
    }
`;
