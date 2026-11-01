// Gaya untuk PublikasiStatus.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styleSheet = `
  /* PRINT STYLES */
  @media print {
    body * { visibility: hidden; height: 0; overflow: hidden; }
    .printable-area, .printable-area * { visibility: visible; height: auto; overflow: visible; }
    .printable-area { position: absolute; top: 0; left: 0; width: 100%; margin: 0; padding: 40px; background: white; color: black; z-index: 99999; display: block !important; }
    nav, footer, .page-header, .receipt-actions, .screen-success-view, .btn-submit, .btn-cancel, .main-navbar { display: none !important; }
  }

  /* WEB STYLES */
  .status-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 40px 20px; }
  .center-content { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; min-height: 80vh; }
  .btn-back:focus-visible, .btn-copy:focus-visible, .action-button:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
  .action-box .val { overflow-wrap: anywhere; }
  .receipt-actions { flex-wrap: wrap; }
  
  .receipt-container { max-width: 800px; margin: 0 auto; }
  .card { background-color: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.04); overflow: hidden; }
  
  .screen-success-view { padding: 40px; text-align: center; }
  .success-header { margin-bottom: 40px; display: flex; flex-direction: column; align-items: center; }
  
  .icon-wrapper-check { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; transition: 0.3s; }
  .icon-wrapper-check.pending { background: #dcfce7; color: #16a34a; } 
  .icon-wrapper-check.approved { background: #eff6ff; color: #3b82f6; } 
  .icon-wrapper-check.rejected { background: #fef2f2; color: #ef4444; }

  .success-header h1 { color: #0f172a; margin: 0 0 10px 0; font-size: 1.8rem; font-weight: 800; }
  .success-header p { color: #64748b; margin: 0; max-width: 500px; line-height: 1.6; }
  
  .status-badge { margin-top: 16px; padding: 6px 16px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  .status-badge.pending { background: #fffbeb; color: #d97706; border: 1px solid #fcd34d; }
  .status-badge.approved { background: #dcfce7; color: #16a34a; border: 1px solid #86efac; }
  .status-badge.rejected { background: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; }

  .success-actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; text-align: left; }
  .action-box { background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 6px; }
  .action-box.highlight { background: #eff6ff; border-color: #bfdbfe; }
  .action-box .lbl { font-size: 0.85rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
  .action-box .val { font-weight: 700; color: #0f172a; font-size: 1.1rem; }
  .action-box .val.code { font-family: monospace; }
  
  .citation-box-wrapper { margin-top: 20px; }
  .citation-box { background: #f1f5f9; padding: 16px; border-radius: 8px; display: flex; align-items: center; justify-content: space-between; gap: 20px; text-align: left; border: 1px dashed #cbd5e1; }
  .citation-box p { margin: 0; font-family: 'Times New Roman', serif; color: #334155; font-style: italic; font-size: 0.95rem; }
  .btn-copy { border: 1px solid #cbd5e0; background: white; padding: 8px 12px; border-radius: 6px; cursor: pointer; color: #475569; display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 0.85rem; transition: 0.2s; }
  .btn-copy:hover { background: #f1f5f9; color: #0f172a; }
  
  .receipt-actions { background-color: #f8fafc; padding: 24px; display: flex; justify-content: center; gap: 16px; border-top: 1px solid #e2e8f0; }
  .action-button { padding: 12px 24px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; text-decoration: none; transition: 0.2s; }
  .action-button.primary { background-color: #0f172a; color: white; border: none; }
  .action-button.primary:hover { background-color: #1e293b; }
  .action-button.secondary { background-color: white; border: 1px solid #cbd5e0; color: #475569; }
  .action-button.secondary:hover { background-color: #f1f5f9; color: #0f172a; }
  
  .btn-back { background: #0f172a; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; }
  .btn-back:hover { background: #1e293b; }

  /* Card Message for Restricted Access */
  .card-message { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; max-width: 500px; text-align: left; margin: 10px 0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
  .card-message p { color: #475569; line-height: 1.6; margin-bottom: 12px; }
  .card-message strong { color: #0f172a; }
  .privacy-note { color: #d97706 !important; font-size: 0.9rem; background: #fffbeb; padding: 10px; border-radius: 6px; border: 1px solid #fcd34d; }
  .small-note { font-size: 0.85rem; color: #64748b !important; font-style: italic; }

  .spinner { border: 4px solid #e2e8f0; border-top: 4px solid #3b82f6; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin-bottom: 16px; }
  @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

  /* Style Print (Copy dari sebelumnya) */
  .printable-area { display: none; }
  .print-header { display: flex; align-items: center; gap: 20px; margin-bottom: 10px; }
  .print-logo { height: 80px; width: auto; object-fit: contain; }
  .print-header-text h2 { margin: 0; font-size: 16pt; font-weight: 800; text-transform: uppercase; color: #000; }
  .print-header-text h3 { margin: 4px 0; font-size: 12pt; font-weight: 600; color: #333; }
  .print-header-text p { margin: 0; font-size: 9pt; color: #555; }
  .print-divider-thick { border-bottom: 3px solid #000; margin-bottom: 2px; }
  .print-doc-title { text-align: center; margin: 40px 0; }
  .print-doc-title h1 { margin: 0; font-size: 18pt; text-decoration: underline; font-weight: bold; }
  .print-doc-title p { margin: 5px 0 0; font-size: 10pt; font-style: italic; }
  .print-body { font-size: 11pt; line-height: 1.5; }
  .print-table { width: 100%; border-collapse: collapse; margin: 20px 0 40px; }
  .print-table td { padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #eee; }
  .td-label { width: 180px; font-weight: bold; color: #444; }
  .td-val { color: #000; }
  .td-val.bold { font-weight: bold; font-family: monospace; font-size: 12pt; }
  .print-footer-grid { display: flex; justify-content: space-between; margin-top: 60px; }
  .qr-section { display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .qr-img { width: 100px; height: 100px; border: 1px solid #000; }
  .signature-section { text-align: center; width: 250px; }
  .digital-stamp { border: 2px solid #16a34a; color: #16a34a; padding: 10px; margin: 15px auto; display: inline-block; font-weight: bold; transform: rotate(-5deg); opacity: 0.8; }
  .digital-stamp span { display: block; font-size: 12pt; }
  .digital-stamp small { font-size: 8pt; text-transform: uppercase; }
  .signer-name { font-weight: bold; text-decoration: underline; margin-top: 60px; }
  .print-bottom-footer { margin-top: 50px; border-top: 1px solid #ccc; padding-top: 10px; font-size: 8pt; color: #666; text-align: center; position: fixed; bottom: 20px; width: 100%; }

  @media (max-width: 768px) {
    .success-actions-grid { grid-template-columns: 1fr; }
    .citation-box { flex-direction: column; align-items: flex-start; }
    .btn-copy { width: 100%; justify-content: center; }
  }
`;
