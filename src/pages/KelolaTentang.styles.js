// Gaya untuk KelolaTentang.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 100px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Inter', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .ab-btn:hover { background: #1e293b; transform: translateY(-2px); }
                `;
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .admin-page { font-family: 'Inter', sans-serif; background-color: #f1f5f9; min-height: 100vh; padding: 32px 32px 140px 32px; color: #0f172a;}
    .admin-page * { box-sizing: border-box; }
    
    .fade-in { animation: fadeIn 0.5s ease-out forwards; opacity: 0; } 
    @keyframes fadeIn { from {opacity:0; transform:translateY(15px);} to {opacity:1; transform:translateY(0);} }
    .mt-3 { margin-top: 16px;} .mt-4 { margin-top: 24px;}
    .loader-center { display: flex; justify-content: center; align-items: center; height: 80vh; }
    
    /* HEADER */
    .page-header { margin-bottom: 32px; } 
    .header-flex { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px;}
    .page-title { color: #0f172a; font-size: 2.2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px;}
    .page-subtitle { color: #64748b; font-size: 1.1rem; margin: 8px 0 0 0; }

    /* LAYOUTING */
    .full-width { width: 100%; }
    .split-grid { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 32px; align-items: start; }
    .col-left, .col-right { display: flex; flex-direction: column; gap: 32px; }

    /* CARDS */
    .admin-card { background-color: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03), 0 2px 4px -1px rgba(0,0,0,0.02); overflow: hidden; transition: box-shadow 0.3s ease;}
    .admin-card:hover { box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01); }
    .card-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; align-items: center; gap: 12px;}
    .card-header h3 { margin: 0; font-size: 1.15rem; font-weight: 700; color: #0f172a;}
    .card-body { padding: 24px; background: #ffffff;}

    /* FORM ELEMENTS */
    .input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .input-group { display: flex; flex-direction: column; width: 100%;}
    .contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    
    .sb-label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 8px;}
    .char-counter { font-size: 0.8rem; font-weight: 600; color: #94a3b8;} .char-counter.text-red { color: #ef4444;}
    
    /* INPUT & TEXTAREA MODERN STYLING */
    .sb-input, .sb-textarea { width: 100%; padding: 14px 16px; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 1rem; font-family: inherit; outline: none; background: #f8fafc; transition: all 0.2s ease; color: #0f172a;}
    .sb-input:focus, .sb-textarea:focus { background: #ffffff; border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15);}
    .sb-textarea { resize: vertical; line-height: 1.6; }
    .sb-textarea.no-resize { resize: none; }

    /* INPUT DENGAN IKON DI DALAMNYa */
    .input-with-icon { position: relative; display: flex; align-items: center; }
    .input-icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; transition: 0.2s ease;}
    .sb-input.with-icon { padding-left: 44px; }
    .input-with-icon:focus-within .input-icon { color: #3b82f6; }

    /* HERO UPLOADER ENHANCED */
    .hero-upload-container { 
        position: relative; 
        display: grid; 
        grid-template-columns: 1fr 280px;
        gap: 24px;
    }

    .hero-upload-box { 
        width: 100%; 
        aspect-ratio: 21/9; 
        border-radius: 16px; 
        background-color: #f1f5f9; 
        background-repeat: no-repeat;
        transition: background-position 0.1s, background-size 0.1s;
        overflow: hidden;
        cursor: pointer;
        border: 2px dashed #cbd5e1;
        display: flex; align-items: center; justify-content: center;
    }
    .hero-upload-box:hover { border-color: #94a3b8; background-color: #e2e8f0; }

    .hero-overlay {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #64748b;
    }
    .icon-circle { width: 64px; height: 64px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-bottom: 8px;}
    .overlay-title { font-weight: 700; font-size: 1.1rem; color: #1e293b;}
    .overlay-subtitle { font-size: 0.85rem; }

    .hero-editor-panel {
        background: #f8fafc;
        padding: 20px;
        border-radius: 16px;
        border: 1px solid #e2e8f0;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .panel-title { margin: 0 0 4px 0; font-size: 0.95rem; font-weight: 700; color: #0f172a;}

    .editor-group { display: flex; flex-direction: column; gap: 8px; }
    .editor-label { font-size: 0.8rem; font-weight: 600; color: #64748b; display: flex; align-items: center; gap: 6px; }

    .editor-slider {
        -webkit-appearance: none;
        width: 100%;
        height: 8px;
        background: #e2e8f0;
        border-radius: 4px;
        outline: none;
    }
    .editor-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 20px;
        height: 20px;
        background: white;
        border-radius: 50%;
        cursor: pointer;
        border: 2px solid #3b82f6;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        transition: transform 0.1s;
    }
    .editor-slider::-webkit-slider-thumb:active { transform: scale(1.1); }

    .editor-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: auto; }

    .btn-edit-tool {
        padding: 10px; border-radius: 10px; font-size: 0.85rem; font-weight: 600;
        display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: 0.2s; border: 1px solid transparent;
    }
    .btn-edit-tool.primary { background: white; border-color: #e2e8f0; color: #0f172a; box-shadow: 0 2px 4px rgba(0,0,0,0.02);}
    .btn-edit-tool.primary:hover { background: #f1f5f9; border-color: #cbd5e1; }
    .btn-edit-tool.danger { background: #fef2f2; color: #ef4444; }
    .btn-edit-tool.danger:hover { background: #fee2e2; color: #dc2626; }

    /* MISI DINAMIS */
    .misi-list-editor { display: flex; flex-direction: column; gap: 16px; }
    .misi-row { display: flex; gap: 16px; align-items: flex-start; background: #f8fafc; padding: 16px; border-radius: 16px; border: 1px solid transparent; transition: 0.2s;}
    .misi-row:hover { background: white; border-color: #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.03); transform: translateX(4px);}
    .misi-number { width: 36px; height: 36px; background: #dbeafe; color: #2563eb; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1rem; flex-shrink: 0;}
    .misi-controls { display: flex; flex-direction: column; gap: 6px; }
    
    .btn-misi-ctrl { background: white; border: 1px solid #e2e8f0; padding: 8px; border-radius: 8px; cursor: pointer; color: #64748b; transition: 0.2s;}
    .btn-misi-ctrl:hover:not(:disabled) { background: #f1f5f9; color: #0f172a; border-color: #cbd5e1;}
    .btn-misi-ctrl:disabled { opacity: 0.4; cursor: not-allowed; }
    .btn-misi-ctrl.danger:hover { background: #fef2f2; color: #ef4444; border-color: #fecaca;}
    
    .btn-add-misi { width: 100%; padding: 16px; border: 2px dashed #cbd5e1; background: transparent; border-radius: 12px; color: #64748b; font-weight: 600; font-size: 0.95rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease;}
    .btn-add-misi:hover { border-color: #3b82f6; color: #3b82f6; background: #eff6ff;}

    /* BUTTONS */
    .btn-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; padding: 12px 20px; border-radius: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; font-size: 0.95rem;}
    .btn-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; color: #0f172a;}
    .btn-secondary.outline { background: transparent; }
    
    .btn-success { background-color: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.2s ease; font-size: 1rem;}
    .btn-success:hover { background-color: #1e293b; transform: translateY(-2px); box-shadow: 0 10px 25px -5px rgba(15,23,42,0.3);}
    .btn-success:disabled { opacity: 0.7; cursor: not-allowed; transform: none; box-shadow: none;}

    /* FLOATING ACTION BAR (PREMIUM DOCK) */
    .floating-action-bar { 
        position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); 
        width: 100%; max-width: 900px; padding: 0 24px; z-index: 100; 
    }
    .fab-content {
        background: rgba(255,255,255,0.75); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
        padding: 16px 20px; border-radius: 24px; border: 1px solid rgba(255,255,255,0.6);
        display: flex; justify-content: space-between; align-items: center;
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(226,232,240,0.8);
    }
    .fab-right { display: flex; align-items: center; gap: 20px;}
    .save-status { font-size: 0.9rem; font-weight: 500; color: #64748b;}

    /* TOAST */
    .toast-notification { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 28px; border-radius: 100px; z-index: 9999; font-weight: 600; display: flex; align-items: center; gap: 10px; animation: slideDown 0.4s cubic-bezier(0.16, 1, 0.3, 1); box-shadow: 0 10px 25px rgba(0,0,0,0.1);}
    .toast-notification.success { background-color: #0f172a; color: white; }
    .toast-notification.error { background-color: #ef4444; color: white; }
    
    @keyframes slideDown { from { transform: translate(-50%, -30px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }

    /* RESPONSIVE DESIGN */
    @media (max-width: 1024px) {
        .split-grid { grid-template-columns: 1fr; gap: 24px; }
        .hero-upload-container { grid-template-columns: 1fr; }
    }
    @media (max-width: 768px) {
        .admin-page { padding: 24px 16px 140px 16px; }
        .input-row, .contact-grid { grid-template-columns: 1fr; gap: 16px; }
        .fab-content { flex-direction: column; gap: 16px; align-items: stretch;}
        .fab-right { justify-content: space-between; width: 100%; flex-direction: column-reverse; gap: 12px;}
        .save-status { font-size: 0.8rem; text-align: center;}
        .btn-success, .btn-secondary { width: 100%; }
        .hero-upload-box { aspect-ratio: 16/9; }
    }
`;
