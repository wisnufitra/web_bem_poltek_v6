// Gaya untuk KaryaSaya.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styleSheet = `
  /* === NORMAL VIEW STYLES === */
  .karya-wrapper { font-family: 'Plus Jakarta Sans', sans-serif; max-width: 1000px; margin: 0 auto; padding: 20px; padding-bottom: 60px; }
  
  .loader-container { height: 70vh; display: flex; align-items: center; justify-content: center; }
  .spin { animation: spin 1s linear infinite; color: #2563eb; }

  /* HEADER & GAMIFIKASI */
  .karya-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
  .avatar-placeholder { width: 64px; height: 64px; background: #0f172a; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 800; text-transform: uppercase; }
  .page-title { margin: 0 0 6px; font-size: 1.6rem; font-weight: 800; color: #0f172a; letter-spacing: -0.5px; line-height: 1.2; }
  .gelar-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; }
  
  .btn-upload-new { display: inline-flex; align-items: center; gap: 8px; background: #2563eb; color: white; padding: 10px 20px; border-radius: 30px; text-decoration: none; font-weight: 700; font-size: 0.9rem; transition: 0.2s; box-shadow: 0 4px 10px rgba(37,99,235,0.2); }
  .btn-upload-new:hover { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 15px rgba(37,99,235,0.3); }

  /* DASHBOARD STATS */
  .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 32px; }
  .stat-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: 0.2s; }
  .stat-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
  .icon-wrap { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
  .icon-wrap.blue { background: #eff6ff; color: #2563eb; }
  .icon-wrap.green { background: #f0fdf4; color: #16a34a; }
  .icon-wrap.purple { background: #f3e8ff; color: #9333ea; }
  .icon-wrap.orange { background: #fff7ed; color: #ea580c; }
  .stat-val { font-size: 1.5rem; font-weight: 800; color: #0f172a; line-height: 1.2; }
  .stat-lbl { font-size: 0.8rem; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }

  /* CLAIM BANNER */
  .claim-banner { background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); border-radius: 16px; padding: 24px; display: flex; align-items: center; gap: 20px; margin-bottom: 32px; color: white; box-shadow: 0 10px 20px -5px rgba(59,130,246,0.3); }
  .claim-icon { background: rgba(255,255,255,0.2); width: 60px; height: 60px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .claim-text { flex: 1; }
  .claim-text h3 { margin: 0 0 4px; font-size: 1.2rem; font-weight: 800; }
  .claim-text p { margin: 0; font-size: 0.9rem; opacity: 0.9; line-height: 1.5; }
  .btn-claim { background: white; color: #3b82f6; border: none; padding: 12px 24px; border-radius: 30px; font-weight: 800; cursor: pointer; transition: 0.2s; white-space: nowrap; flex-shrink: 0; }
  .btn-claim:hover { transform: scale(1.05); }

  /* CONTROL BAR */
  .control-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 16px; }
  .custom-tabs { display: flex; background: #f1f5f9; padding: 4px; border-radius: 10px; gap: 4px; }
  .tab-btn { background: none; border: none; padding: 10px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #64748b; cursor: pointer; transition: 0.2s; }
  .tab-btn:hover { color: #0f172a; }
  .tab-btn.active { background: white; color: #2563eb; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
  .search-box { position: relative; width: 250px; }
  .icon-search { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .search-box input { width: 100%; padding: 10px 10px 10px 36px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; outline: none; transition: 0.2s; box-sizing: border-box; }
  .search-box input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

  /* DOCS LIST */
  .docs-list { display: flex; flex-direction: column; gap: 16px; }
  .doc-item-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; display: flex; overflow: hidden; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
  .doc-item-card:hover { border-color: #cbd5e1; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
  
  .doc-strip { width: 6px; flex-shrink: 0; }
  .doc-strip.approved { background: #10b981; }
  .doc-strip.pending { background: #f59e0b; }
  .doc-strip.rejected { background: #ef4444; }
  .doc-strip.draft { background: #94a3b8; }

  .doc-main-content { padding: 20px; flex: 1; }
  .doc-meta-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .doc-type { font-size: 0.75rem; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.5px; background: #eff6ff; padding: 2px 8px; border-radius: 4px; }
  .doc-id { font-size: 0.75rem; color: #94a3b8; font-family: monospace; }
  .doc-title { margin: 0 0 12px; font-size: 1.15rem; font-weight: 700; color: #0f172a; line-height: 1.4; }
  
  .doc-metrics { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
  .status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; border: 1px solid transparent; }
  .status-badge.approved { background: #dcfce7; color: #16a34a; border-color: #bbf7d0; }
  .status-badge.pending { background: #fef3c7; color: #d97706; border-color: #fde68a; }
  .status-badge.rejected { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
  .status-badge.draft { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; }
  
  .doc-date { font-size: 0.8rem; color: #64748b; }
  .metrics-counts { display: flex; gap: 12px; font-size: 0.85rem; color: #64748b; font-weight: 600; border-left: 1px solid #e2e8f0; padding-left: 16px; }
  .metrics-counts span { display: flex; align-items: center; gap: 4px; }

  /* BUTTON ACTIONS */
  .doc-actions { background: #f8fafc; border-left: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 10px; min-width: 170px; }
  .action-stack-approved { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .action-row-split { display: flex; gap: 6px; width: 100%; }

  .btn-action { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 700; text-decoration: none; cursor: pointer; transition: 0.2s; border: none; font-family: inherit; }
  .btn-action.full { width: 100%; box-sizing: border-box; }
  .btn-action.split { flex: 1; }
  
  .btn-action.loa { background: #16a34a; color: white; box-shadow: 0 2px 4px rgba(22,163,74,0.2); }
  .btn-action.loa:hover { background: #15803d; transform: translateY(-1px); }
  .btn-action.edit { background: #2563eb; color: white; box-shadow: 0 2px 4px rgba(37,99,235,0.2); }
  .btn-action.edit:hover { background: #1d4ed8; transform: translateY(-1px); }
  .btn-action.outline { background: white; color: #475569; border: 1px solid #cbd5e1; }
  .btn-action.outline:hover { background: #f1f5f9; color: #0f172a; }
  .btn-action.danger { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; }
  .btn-action.danger:hover { background: #fee2e2; }
  /* Tombol Tarik Kembali (Warning) */
  .btn-action.warning { background: #fffbeb; color: #d97706; border: 1px solid #fcd34d; }
  .btn-action.warning:hover { background: #fef3c7; border-color: #f59e0b; }

  /* Kotak Catatan Penolakan */
  .rejection-note { margin-top: 16px; background: #fef2f2; border: 1px dashed #fecaca; border-radius: 8px; padding: 12px 16px; display: flex; gap: 12px; align-items: flex-start; color: #991b1b; }
  .rejection-note strong { display: block; font-size: 0.85rem; margin-bottom: 4px; color: #7f1d1d; }
  .rejection-note p { margin: 0; font-size: 0.85rem; line-height: 1.5; color: #991b1b; }
  .btn-action.view { background: #e2e8f0; color: #475569; }
  .btn-action.view:hover { background: #cbd5e1; color: #0f172a; }
  
  .lock-info { font-size: 0.75rem; color: #94a3b8; display: flex; align-items: center; justify-content: center; gap: 4px; font-weight: 600; margin-top: 4px; }
  .empty-state { text-align: center; padding: 60px 20px; background: white; border: 1px dashed #cbd5e1; border-radius: 16px; }

  /* ========================================================= */
  /* ================== MODAL EDIT METADATA ================== */
  /* ========================================================= */
  .modal-backdrop-edit { position: fixed; inset: 0; background: rgba(15,23,42,0.7); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 2000; }
  .modal-panel-edit { background: white; width: 600px; max-width: 90%; border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.3s; }
  .modal-head-edit { padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
  .btn-close-modal { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; padding: 4px; }
  .btn-close-modal:hover { color: #ef4444; }
  
  .modal-body-edit { padding: 20px; max-height: 60vh; overflow-y: auto; }
  .form-group { margin-bottom: 16px; }
  .form-group label { display: block; font-size: 0.85rem; font-weight: 700; color: #475569; margin-bottom: 6px; }
  .input-text { width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #cbd5e0; font-family: inherit; font-size: 0.95rem; box-sizing: border-box; transition: 0.2s; }
  .input-text:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .area-sm { height: 60px; resize: vertical; }
  .area-lg { height: 120px; resize: vertical; }
  .form-row-edit { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

  .modal-divider { border: none; border-top: 2px dashed #e2e8f0; margin: 24px 0 16px; }
  .dynamic-row-edit { display: flex; gap: 8px; margin-bottom: 8px; align-items: center; }
  .readonly-modal { background-color: #f8fafc; color: #94a3b8; border-style: dashed; }
  .btn-add-mini { background: #eff6ff; color: #2563eb; border: 1px dashed #bfdbfe; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; }
  .btn-del-mini { background: #fef2f2; border: 1px solid #fecaca; color: #ef4444; height: 38px; width: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; }

  .modal-footer-edit { padding: 16px 20px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 12px; background: #f8fafc; }
  .btn-pri { background: #2563eb; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; display:flex; align-items:center; gap:8px; font-family: inherit; }
  .btn-sec { background: white; color: #475569; border: 1px solid #cbd5e1; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-family: inherit; }

  /* ========================================================= */
  /* ====================== PRINT CSS ======================== */
  /* ========================================================= */
  
  .print-only-area { display: none; }

  @media print {
    /* 1. SAPU BERSIH: Sembunyikan semua elemen UI Website Global */
    nav, header, footer, aside, .navbar, .admin-sidebar, .no-print-area, .modal-backdrop-edit { 
        display: none !important; 
    }
    
    /* Alternatif Sapu Bersih (Jika Navbar masih bandel muncul): */
    body * { visibility: hidden; }
    
    /* 2. Pengaturan Kertas A4 */
    @page { size: A4 portrait; margin: 0; }
    html, body { 
        height: 100%; 
        overflow: hidden !important; 
        background: white !important; 
        margin: 0; 
        padding: 0; 
    }

    /* 3. Tampilkan HANYA Area Print & Tarik ke Paling Atas Kertas */
    .print-only-area, .print-only-area * { 
        visibility: visible; 
    }
    .print-only-area { 
        display: block !important; 
        position: absolute; 
        left: 0; 
        top: 0; 
        width: 100%; 
        min-height: 100vh; 
        background: white; 
        z-index: 9999; 
    }
    
    .print-container { 
        /* Urutan padding: ATAS KANAN BAWAH KIRI */
        padding: 0.5cm 2cm 2cm 2cm; /* Atas kita kecilkan jadi 0.5cm */
        max-width: 21cm; 
        margin: 0 auto; 
        box-sizing: border-box; 
        font-family: 'Times New Roman', Times, serif; 
        color: #000; 
    }
    
    /* --- KOP SURAT BERSAMA --- */
    /* Align-items center memastikan logo dan teks lurus secara vertikal */
    .kop-surat { display: flex; align-items: center; gap: 15px; margin-bottom: 5px; }
    
    /* 1. Logo dikecilkan jadi 60px (bisa diubah angka ini sesuai selera) */
    .kop-logo { height: 60px; width: auto; }
    
    /* 2. Padding kanan dihapus (jadi 0) agar teks lurus di tengah secara alami */
    .kop-text { text-align: center; flex: 1; padding-right: 0; }
    .kop-text h2 { margin: 0; font-size: 14pt; font-weight: normal; font-family: Arial, sans-serif; }
    .kop-text h1 { margin: 2px 0; font-size: 18pt; font-weight: bold; font-family: Arial, sans-serif; letter-spacing: 1px; color: #0f172a; }
    .kop-text h3 { margin: 0; font-size: 12pt; font-family: Arial, sans-serif; font-weight: bold; color: #1e3a8a; }
    .kop-text p { margin: 5px 0 0; font-size: 10pt; font-family: Arial, sans-serif; color: #333; }
    
    .kop-garis { border-bottom: 3px solid #000; margin-bottom: 30px; position: relative; }
    .kop-garis::after { content: ''; position: absolute; bottom: 2px; left: 0; width: 100%; border-bottom: 1px solid #000; }
    .kop-garis.thick { border-bottom: 4px solid #000; margin-bottom: 10px; }

    /* --- LAYOUT UMUM DOKUMEN --- */
    .doc-title-box { text-align: center; margin-bottom: 40px; }
    .doc-title-box h1 { margin: 0; font-size: 16pt; text-decoration: underline; font-family: Arial, sans-serif; font-weight: bold; }
    .doc-title-box p { margin: 5px 0 0; font-size: 11pt; font-style: italic; }
    .doc-title-box.mt-30 { margin-top: 40px; }

    .doc-body-content { font-size: 12pt; line-height: 1.6; text-align: justify; }
    
    /* --- TABLE (TANDA TERIMA) --- */
    .doc-data-table { width: 100%; border-collapse: collapse; margin-bottom: 40px; font-size: 11.5pt; font-family: Arial, sans-serif; }
    .doc-data-table td { padding: 12px; border-bottom: 1px solid #ddd; vertical-align: top; }
    .doc-data-table .lbl { width: 35%; font-weight: bold; color: #444; }
    .doc-data-table .val { color: #000; }
    .doc-data-table .val.bold { font-weight: bold; font-family: monospace; font-size: 12pt; }
    .doc-data-table .status-val { font-weight: bold; text-decoration: underline; }

    .doc-footer-grid { display: flex; justify-content: space-between; margin-top: 60px; font-family: Arial, sans-serif; }

    /* --- STYLE BOX DETAIL (LoA) --- */
    .loa-paper-detail { margin: 25px 0; padding: 20px; border: 1px solid #000; border-left: 5px solid #1e3a8a; background: #fafafa; }
    .loa-paper-detail .row { display: flex; margin-bottom: 10px; }
    .loa-paper-detail span { width: 140px; flex-shrink: 0; }
    .loa-paper-detail span.colon { width: 20px; font-weight: bold; text-align: center; }
    .loa-paper-detail .val-text { flex: 1; }

    /* --- FOOTER & TTD --- */
    .loa-footer-grid { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 60px; font-family: Arial, sans-serif; }
    .qr-wrap { text-align: center; }
    .qr-wrap img { width: 120px; height: 120px; margin-bottom: 5px; }
    .qr-wrap span { font-size: 9pt; color: #555; display: block; }
    .qr-wrap .verify-url { font-size: 7.5pt; color: #333; margin-top: 3px; word-break: break-all; max-width: 150px; }
    .doc-note { margin-top: 24px; padding-top: 10px; border-top: 1px solid #bbb; font-family: Arial, sans-serif; font-size: 8.5pt; color: #555; text-align: center; line-height: 1.5; }
    
    .sign-wrap { text-align: center; width: 320px; }
    .sign-wrap p { margin: 0 0 10px 0; font-size: 11pt; }
    .stamp-box { display: inline-flex; flex-direction: column; align-items: center; border: 3px solid #000; padding: 10px 20px; transform: rotate(-3deg); margin: 15px 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .stamp-box.verified { border-color: #16a34a; color: #16a34a; }
    .stamp-box.verified span { font-weight: bold; font-size: 11pt; margin-top: 5px; }
    .stamp-box.verified small { font-size: 8pt; letter-spacing: 1px; }
    .stamp-box.receipt { border-color: #0f172a; color: #0f172a; font-weight: bold; letter-spacing: 2px; }
    .signer-name { margin-top: 10px; padding-top: 10px; border-top: 1px solid #000; width: 80%; margin-left: auto; margin-right: auto; }

    /* BORDER KHUSUS LoA */
    .loa-paper { padding: 1cm; height: 100vh; box-sizing: border-box; }
    .loa-border-inner { border: 4px double #1e3a8a; padding: 1.5cm; height: calc(100vh - 2cm); box-sizing: border-box; position: relative; }
  }

  /* === AUTO-CLAIM MODAL STYLES === */
  .claim-modal-backdrop {
    position: fixed; inset: 0; background: rgba(15, 23, 42, 0.8);
    backdrop-filter: blur(8px); display: flex; align-items: center;
    justify-content: center; z-index: 3000; animation: fadeIn 0.3s ease;
  }
  .claim-modal-card {
    background: white; width: 450px; max-width: calc(100vw - 32px); max-height: 92vh; overflow-y: auto; border-radius: 24px; position: relative;
    overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .claim-modal-shimmer {
    height: 6px; width: 100%;
    background: linear-gradient(90deg, #6366f1, #a855f7, #6366f1);
    background-size: 200% 100%; animation: shimmer 2s linear infinite;
  }
  .claim-modal-body { padding: 40px 32px; text-align: center; }
  .claim-close-x {
    position: absolute; top: 20px; right: 20px; background: #f1f5f9;
    border: none; border-radius: 50%; padding: 6px; color: #64748b;
    cursor: pointer; transition: 0.2s;
  }
  .claim-close-x:hover { background: #fee2e2; color: #ef4444; }

  .claim-icon-pulse {
    width: 80px; height: 80px; background: #f5f3ff; color: #7c3aed;
    border-radius: 50%; display: flex; align-items: center; justify-content: center;
    margin: 0 auto 24px; position: relative;
  }
  .claim-icon-pulse::after {
    content: ''; position: absolute; inset: 0; border-radius: 50%;
    border: 2px solid #7c3aed; animation: pulse 2s infinite;
  }

  .claim-modal-body h2 { font-size: 1.5rem; color: #0f172a; margin-bottom: 12px; font-weight: 800; }
  .claim-modal-body p { color: #475569; font-size: 0.95rem; line-height: 1.6; }
  .claim-highlight { color: #7c3aed; font-weight: 800; }

  .claim-preview-list {
    background: #f8fafc; border-radius: 12px; padding: 12px;
    margin: 20px 0; text-align: left; border: 1px solid #e2e8f0;
  }
  .claim-mini-card {
    display: flex; align-items: center; gap: 8px; font-size: 0.8rem;
    color: #64748b; margin-bottom: 6px; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis;
  }
  .claim-more { font-size: 0.75rem; color: #94a3b8; font-style: italic; padding-left: 22px; }

  .claim-modal-actions { display: grid; grid-template-columns: 1fr 1.5fr; gap: 12px; margin-top: 32px; }
  .btn-ignore { 
    background: white; border: 1px solid #e2e8f0; color: #64748b;
    padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer;
  }
  .btn-claim-now {
    background: #0f172a; color: white; border: none; padding: 12px;
    border-radius: 12px; font-weight: 700; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s;
  }
  .btn-claim-now:hover { background: #1e293b; transform: scale(1.02); }

  @keyframes pulse {
    0% { transform: scale(1); opacity: 0.5; }
    100% { transform: scale(1.5); opacity: 0; }
  }
  @keyframes shimmer {
    0% { background-position: 100% 0%; }
    100% { background-position: -100% 0%; }
  }
  @keyframes slideUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* === CONFIRMATION MODAL STYLES === */
  .confirm-modal-backdrop {
    position: fixed; inset: 0; background: rgba(15, 23, 42, 0.7);
    backdrop-filter: blur(4px); display: flex; align-items: center;
    justify-content: center; z-index: 4000; animation: fadeIn 0.2s ease;
  }
  .confirm-modal-card {
    background: white; width: 400px; max-width: calc(100vw - 32px); border-radius: 20px; padding: 32px;
    text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
    animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .confirm-icon-area {
    width: 64px; height: 64px; border-radius: 50%; display: flex;
    align-items: center; justify-content: center; margin: 0 auto 20px;
  }
  .confirm-icon-area.delete { background: #fef2f2; color: #ef4444; }
  .confirm-icon-area.retract { background: #fffbeb; color: #d97706; }

  .confirm-content h3 { font-size: 1.3rem; color: #0f172a; margin: 0 0 8px; font-weight: 800; }
  .confirm-content p { font-size: 0.9rem; color: #64748b; line-height: 1.5; margin: 0; }
  .confirm-content strong { color: #1e293b; font-weight: 700; }

  .confirm-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 28px; }
  .btn-cancel { 
    background: #f1f5f9; border: none; color: #475569; 
    padding: 12px; border-radius: 12px; font-weight: 700; cursor: pointer; transition: 0.2s;
  }
  .btn-cancel:hover { background: #e2e8f0; }

  .btn-confirm-exec { 
    border: none; color: white; padding: 12px; border-radius: 12px; 
    font-weight: 700; cursor: pointer; transition: 0.2s; 
  }
  .btn-confirm-exec.delete { background: #ef4444; }
  .btn-confirm-exec.delete:hover { background: #dc2626; transform: scale(1.02); }
  .btn-confirm-exec.retract { background: #d97706; }
  .btn-confirm-exec.retract:hover { background: #b45309; transform: scale(1.02); }

  .input-w-nim { width: 100px; flex-shrink: 0; }
  .input-w-role { width: 130px; flex-shrink: 0; }
  .qr-wrap svg { width: 120px; height: 120px; margin-bottom: 5px; }
  .doc-title, .doc-id { overflow-wrap: anywhere; }
  .tab-btn { min-height: 44px; }

  /* Teks bahasa Inggris lebih panjang: tombol boleh membungkus baris, ikon tidak ikut menyusut, kolom aksi dibatasi lebarnya. */
  .btn-action, .btn-upload-new, .btn-pri, .btn-sec { text-align: center; }
  .btn-action svg, .btn-upload-new svg, .btn-pri svg, .btn-sec svg, .btn-claim-now svg, .gelar-badge svg { flex-shrink: 0; }
  .doc-actions { max-width: 240px; }
  .stat-lbl, .claim-modal-body h2, .confirm-content h3 { overflow-wrap: anywhere; }
  .modal-footer-edit { flex-wrap: wrap; }

  /* RESPONSIVE */
  @media (max-width: 768px) {
    .doc-actions { max-width: none; }
    .dynamic-row-edit { flex-wrap: wrap; }
    .dynamic-row-edit .input-text { flex: 1 1 120px; min-width: 0; }
    .input-w-nim, .input-w-role { width: auto; flex: 1 1 100px; }
    .modal-panel-edit { max-width: calc(100vw - 24px); }
    .karya-header { flex-direction: column; align-items: flex-start; gap: 16px; }
    .control-bar { flex-direction: column; align-items: stretch; }
    .search-box { width: 100%; }
    .custom-tabs { overflow-x: auto; white-space: nowrap; }
    .doc-item-card { flex-direction: column; }
    .doc-strip { width: 100%; height: 6px; }
    .doc-actions { border-left: none; border-top: 1px solid #e2e8f0; flex-direction: row; flex-wrap: wrap; }
    .action-row-split { flex-direction: column; }
    .btn-action { flex: 1; }
    .form-row-edit { grid-template-columns: 1fr; }
  }
`;
