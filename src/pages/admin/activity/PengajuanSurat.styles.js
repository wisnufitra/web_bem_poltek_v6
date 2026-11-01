// Gaya untuk PengajuanSurat.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .surat-container { font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a; padding: 32px; max-width: 1280px; margin: 0 auto; box-sizing: border-box; }
    
    .page-header { margin-bottom: 32px; }
    .title { font-size: 1.8rem; font-weight: 800; margin: 0 0 4px 0; color: #0f172a; letter-spacing: -0.5px; }
    .subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }

    .grid-layout { display: flex; gap: 24px; align-items: stretch; flex-wrap: wrap; }
    @media (max-width: 900px) { .grid-layout { flex-direction: column; } }

    /* CARD STYLES */
    .form-card, .history-card { background: white; border-radius: 20px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); min-width: min(320px, 100%); box-sizing: border-box; }
    
    .card-header { padding: 20px 24px; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 12px; background: #eff6ff; }
    .card-header.bg-gray { background: #f8fafc; }
    .card-header h3 { margin: 0; font-size: 1.1rem; font-weight: 700; color: #1e293b; }

    .card-body { padding: 24px; }
    
    /* FORM INPUTS */
    .input-group { margin-bottom: 20px; }
    .input-group label { display: block; margin-bottom: 8px; font-size: 0.85rem; font-weight: 700; color: #334155; }
    .req { color: #ef4444; }

    .input-wrapper { position: relative; display: flex; align-items: center; }
    .input-wrapper .icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; }
    
    .input-wrapper input { width: 100%; padding: 12px 16px 12px 46px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; background: #fff; transition: all 0.2s; outline: none; box-sizing: border-box;}
    .input-wrapper input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); }
    
    textarea { width: 100%; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; resize: vertical; transition: all 0.2s; outline: none; box-sizing: border-box; min-height: 100px;}
    textarea:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); }

    /* UPLOAD BOX WITH DRAG & DROP */
    .upload-box { border: 2px dashed #cbd5e1; border-radius: 12px; padding: 24px; text-align: center; background: #f8fafc; transition: all 0.2s ease; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; }
    .upload-box:hover { border-color: #3b82f6; background: #eff6ff; }
    .upload-box.dragging { border-color: #2563eb; background: #eff6ff; transform: scale(1.02); }
    .upload-text { font-size: 0.9rem; color: #64748b; pointer-events: none; }
    .upload-text strong { color: #1e3a8a; }

    .form-footer { margin-top: 24px; padding-top: 24px; border-top: 1px dashed #e2e8f0; display: flex; justify-content: flex-end; }
    .btn-submit { display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; background: #2563eb; color: white; border: none; border-radius: 12px; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: all 0.2s; font-family: inherit; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2); }
    .btn-submit:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); }
    .btn-submit:disabled { background: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; }

    /* --- GMAIL STYLE HISTORY --- */
    .history-list-gmail { display: flex; flex-direction: column; overflow-y: auto; max-height: 600px; background: #fff; }
    
    /* SKELETON LOADING */
    .skeleton-box { height: 60px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; animation: skeletonLoading 1.5s infinite; border-radius: 12px; margin: 12px 20px; }
    @keyframes skeletonLoading { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    .gmail-row-container { border-bottom: 1px solid #f1f5f9; transition: all 0.2s; }
    .gmail-row-container:last-child { border-bottom: none; }
    .gmail-row-container.expanded { background: #f8fafc; border-left: 3px solid #2563eb; }
    
    /* Hover Row Effect */
    .gmail-row { display: flex; align-items: center; padding: 14px 20px; cursor: pointer; gap: 14px; transition: background 0.2s; }
    .gmail-row:hover { background: #f1f5f9; }
    .gmail-row:focus-visible { outline: 2px solid #2563eb; outline-offset: -2px; }
    .upload-box:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .gmail-subject, .gmail-sender { min-width: 0; }
    
    .gmail-indicator { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; box-shadow: inset 0 1px 2px rgba(0,0,0,0.1); }
    
    .gmail-sender { font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gmail-subject { font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .subject-text { font-weight: 700; color: #0f172a; }
    
    .gmail-meta { display: flex; align-items: center; gap: 12px; flex-shrink: 0; justify-content: flex-end; color: #64748b; }
    .gmail-date-col { display: flex; flex-direction: column; align-items: flex-end; font-size: 0.75rem; font-weight: 700; }
    .btn-view-doc, .btn-view-doc-small { max-width: 100%; overflow-wrap: anywhere; }
    
    /* Expanded Details Area */
    .gmail-details { padding: 0 20px 24px 46px; animation: slideDown 0.2s ease-out; }
    
    .detail-title { margin: 0 0 12px 0; font-size: 0.8rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;}
    .detail-status-grid { display: flex; flex-direction: column; gap: 10px; }
    
    .detail-status-card { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.02); }
    .status-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .status-target { font-size: 0.85rem; font-weight: 700; color: #1e293b; }
    .status-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 700; flex-shrink: 0; }
    
    .status-note { font-size: 0.8rem; color: #475569; font-style: italic; margin-top: 10px; padding: 8px 12px; border-left: 3px solid #cbd5e1; background: #f8fafc; border-radius: 0 8px 8px 0; }
    
    .attachments-area { margin-top: 20px; padding-top: 16px; border-top: 1px dashed #cbd5e1; }
    .attachment-label { font-size: 0.8rem; font-weight: 700; color: #64748b; margin-bottom: 10px; }
    .attachment-list { display: flex; flex-wrap: wrap; gap: 10px; }
    
    .btn-view-doc { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; background: white; border: 1px solid #cbd5e1; color: #1e3a8a; font-size: 0.85rem; font-weight: 600; border-radius: 8px; text-decoration: none; transition: 0.2s; }
    .btn-view-doc:hover { background: #eff6ff; border-color: #93c5fd; }
    .btn-view-doc-small { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: #EFF6FF; border: 1px solid #BFDBFE; color: #1E3A8A; font-size: 0.75rem; font-weight: 600; border-radius: 6px; text-decoration: none; transition: 0.2s; width: fit-content; }
    .btn-view-doc-small:hover { background: #DBEAFE; }
    
    .empty-state { text-align: center; color: #94a3b8; padding: 60px 20px; font-size: 0.95rem; display: flex; flex-direction: column; align-items: center; gap: 16px;}

    .checkbox-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    
    .target-card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; align-items: center; gap: 12px; cursor: pointer; transition: all 0.2s; background: white; }
    .target-card:hover { border-color: #94a3b8; background: #f8fafc; }
    .target-card.checked { border-color: #2563eb; background: #eff6ff; }
    
    .check-circle { width: 22px; height: 22px; border-radius: 50%; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; background: white; transition: 0.2s; flex-shrink: 0;}
    .target-card.checked .check-circle { background: #2563eb; border-color: #2563eb; }
    .target-label { font-size: 0.85rem; font-weight: 600; color: #475569; line-height: 1.3; }
    .target-card.checked .target-label { color: #1e3a8a; }

    /* UTILS */
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    .toast-modern { position: fixed; bottom: 30px; right: 30px; padding: 14px 20px; border-radius: 12px; display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; z-index: 10000; box-shadow: 0 10px 30px -5px rgba(0,0,0,0.15); animation: slideInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .toast-modern.success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
    .toast-modern.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    @keyframes slideInUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    
    @media (max-width: 640px) {
        .surat-container { padding: 20px 14px; }
        .form-card, .history-card { border-radius: 16px; }
        .card-header, .card-body { padding: 16px; }
        .gmail-row { padding: 12px 16px; flex-wrap: wrap; }
        .gmail-details { padding: 0 16px 20px 16px; }
    }
`;
