// Gaya untuk WhatsappConfig.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .wa-config-container { font-family: 'Plus Jakarta Sans', sans-serif; padding: 32px; max-width: 1200px; margin: 0 auto; color: #0f172a; padding-bottom: 100px; }
    
    .page-header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .header-icon { flex-shrink: 0; width: 56px; height: 56px; background: #eff6ff; border-radius: 16px; display: flex; align-items: center; justify-content: center; border: 1px solid #bfdbfe; }
    .page-title { font-size: 1.8rem; font-weight: 800; margin: 0 0 4px 0; letter-spacing: -0.5px; }
    .page-subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }

    /* Tabs */
    .custom-tabs { display: flex; gap: 12px; margin-bottom: 24px; border-bottom: 2px solid #e2e8f0; padding-bottom: 0px; }
    .tab-btn { background: none; border: none; padding: 12px 24px; font-size: 1rem; font-weight: 700; color: #64748b; cursor: pointer; display: flex; align-items: center; gap: 8px; border-bottom: 3px solid transparent; margin-bottom: -2px; transition: all 0.2s; font-family: inherit;}
    .tab-btn:hover { color: #2563eb; }
    .tab-btn.active { color: #2563eb; border-bottom-color: #2563eb; }

    /* Layout */
    .config-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    .config-grid-1 { display: grid; grid-template-columns: 1fr; gap: 24px; }
    @media(min-width: 1024px) { .config-grid { grid-template-columns: 1fr 1.6fr; } .left-col { position: sticky; top: 90px; } }

    .left-col { display: flex; flex-direction: column; gap: 24px; }
    .right-col { display: flex; flex-direction: column; gap: 24px; }
    
    .config-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); overflow: hidden; transition: all 0.3s; }
    .card-header { padding: 16px 20px; border-bottom: 1px solid #f1f5f9; background: #f8fafc; display: flex; align-items: center; gap: 10px; color: #334155; }
    .card-header h3 { margin: 0; font-size: 1rem; font-weight: 700; }
    .card-body { padding: 20px; }
    
    .scrollable-area { max-height: calc(100vh - 250px); overflow-y: auto; }

    /* Alert Banner Baru */
    .alert-danger-banner { background: #fef2f2; color: #991b1b; padding: 16px; border-radius: 12px; border: 1px solid #fca5a5; display: flex; gap: 16px; align-items: flex-start; }
    .alert-info { background: #eff6ff; color: #1e40af; padding: 12px 16px; border-radius: 8px; font-size: 0.85rem; border: 1px solid #bfdbfe; line-height: 1.5; }

    /* Inputs */
    .input-group { margin-bottom: 16px; }
    .mt-3 { margin-top: 16px; }
    .input-group label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 6px; color: #475569; }
    .input-group input { width: 100%; padding: 10px 14px; border: 1px solid #cbd5e0; border-radius: 8px; font-family: inherit; font-size: 0.95rem; transition: all 0.2s; box-sizing: border-box; }
    .input-group input:focus, .template-textarea:focus { border-color: #2563eb; outline: none; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1); }
    
    .input-error { border-color: #ef4444 !important; background-color: #fef2f2 !important; }
    .error-text { display: block; margin-top: 6px; color: #dc2626 !important; font-size: 0.75rem; font-weight: 600; }
    .input-group small:not(.error-text) { display: block; margin-top: 4px; color: #94a3b8; font-size: 0.75rem; }
    
    /* Templates */
    .template-container { display: flex; flex-direction: column; gap: 24px; }
    .info-box-blue { background: #eff6ff; border: 1px solid #bfdbfe; padding: 20px; border-radius: 12px; display: flex; gap: 16px; align-items: flex-start; color: #1e3a8a; }
    .info-box-blue p { margin: 4px 0 12px; font-size: 0.9rem; }
    .variable-badges { display: flex; flex-wrap: wrap; gap: 8px; }
    .variable-badges span { background: white; border: 1px solid #bfdbfe; padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; font-weight: 500; }
    .variable-badges code { color: #2563eb; font-weight: 700; }
    .template-textarea { width: 100%; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e0; font-family: inherit; font-size: 0.95rem; line-height: 1.5; resize: vertical; box-sizing: border-box; background: #f8fafc; }

    /* Cards Org Mapping */
    .org-mapping-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; transition: all 0.2s; }
    .org-title { margin: 0 0 12px 0; color: #0f172a; font-size: 1.05rem; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    .org-title::before { content: ''; display: block; width: 8px; height: 16px; background: #2563eb; border-radius: 4px; }
    .divider-dashed { border: none; border-top: 1px dashed #cbd5e0; margin: 12px 0; }
    .mapping-grid-1 { display: grid; grid-template-columns: 1fr; }
    .mapping-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)); gap: 12px; }
    .input-group-small label { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 700; color: #475569; margin-bottom: 6px; }
    .input-group-small input { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e0; border-radius: 6px; font-family: inherit; font-size: 0.85rem; box-sizing: border-box; }

    /* Save Bar */
    .save-bar { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: white; padding: 16px 24px; border-radius: 50px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 1px solid #e2e8f0; z-index: 100; }
    .btn-save { background: #2563eb; color: white; border: none; padding: 10px 24px; border-radius: 30px; font-weight: 700; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: all 0.2s; font-family: inherit; }
    .btn-save:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.3); }
    
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @media (max-width: 640px) {
        .wa-config-container { padding: 16px 12px 100px; }
        .page-title { font-size: 1.4rem; }
        .header-icon { width: 44px; height: 44px; }
        .custom-tabs { overflow-x: auto; gap: 4px; scrollbar-width: thin; }
        .tab-btn { padding: 10px 12px; font-size: 0.9rem; white-space: nowrap; }
        .card-header, .card-body { padding: 14px; }
        .info-box-blue { flex-direction: column; padding: 14px; gap: 10px; }
        .scrollable-area { max-height: none; }
        .save-bar { left: 12px; right: 12px; transform: none; padding: 8px; border-radius: 28px; box-sizing: border-box; }
        .btn-save { width: 100%; justify-content: center; }
    }
    .tab-btn:focus-visible, .btn-save:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
`;
