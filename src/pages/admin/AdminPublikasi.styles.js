// Gaya untuk AdminPublikasi.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
          /* --- LAYOUT UTAMA --- */
          .page-container { font-family: 'Inter', sans-serif; max-width: 1200px; margin: 0 auto; padding-bottom: 60px; }
          .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
          .page-header h1 { margin: 0; font-size: 1.8rem; color: #0f172a; letter-spacing: -0.5px; }
          .page-header p { margin: 4px 0 0; color: #64748b; }
          
          .header-stats { display: flex; gap: 10px; }
          .stat-item { padding: 6px 12px; border-radius: 20px; font-size: 0.85rem; display: flex; align-items: center; gap: 6px; font-weight: 500; border: 1px solid transparent; }
          .stat-item.pending { background: #fffbeb; color: #d97706; border-color: #fcd34d; }
          .stat-item.approved { background: #f0fdf4; color: #16a34a; border-color: #86efac; }

          /* --- FILTER BAR --- */
          .filter-bar { display: flex; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
          .tabs { background: #f1f5f9; padding: 4px; border-radius: 8px; display: flex; gap: 4px; }
          .tab-btn { border: none; background: none; padding: 8px 16px; border-radius: 6px; font-size: 0.9rem; font-weight: 600; color: #64748b; cursor: pointer; transition: 0.2s; }
          .tab-btn:hover { color: #0f172a; background: rgba(255,255,255,0.5); }
          .tab-btn.active { background: white; color: #0f172a; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          
          .search-wrap { display: flex; align-items: center; background: white; border: 1px solid #e2e8f0; padding: 8px 12px; border-radius: 8px; width: 300px; transition: 0.2s; position: relative; }
          .search-wrap:focus-within { border-color: #3b82f6; ring: 2px solid #bfdbfe; }
          .search-wrap input { border: none; outline: none; margin-left: 8px; width: 100%; font-size: 0.9rem; }
          .btn-clear-search { background: none; border: none; color: #94a3b8; cursor: pointer; }
          .btn-clear-search:hover { color: #ef4444; }

          /* --- LIST VIEW --- */
          .cards-wrapper { display: flex; flex-direction: column; gap: 10px; }
          .admin-list-item { display: flex; background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; cursor: pointer; transition: 0.2s; position: relative; }
          .admin-list-item:hover { border-color: #3b82f6; box-shadow: 0 4px 12px rgba(0,0,0,0.05); transform: translateY(-1px); }
          
          .status-indicator { width: 5px; flex-shrink: 0; }
          .status-indicator.pending { background: #f59e0b; }
          .status-indicator.approved { background: #10b981; }
          .status-indicator.rejected { background: #ef4444; }

          .list-content { flex: 1; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
          .list-header { display: flex; justify-content: space-between; margin-bottom: 2px; }
          .list-title { font-weight: 700; color: #1e293b; font-size: 1.05rem; }
          
          .status-pill-sm { font-size: 0.65rem; padding: 2px 8px; border-radius: 10px; font-weight: 700; text-transform: uppercase; border: 1px solid transparent; }
          .status-pill-sm.pending { background: #fffbeb; color: #b45309; border-color: #fcd34d; }
          .status-pill-sm.approved { background: #dcfce7; color: #166534; border-color: #86efac; }
          .status-pill-sm.rejected { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }

          .list-meta { font-size: 0.85rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .list-snippet { font-size: 0.9rem; color: #4d5156; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

          .list-actions { padding: 0 20px; display: flex; align-items: center; border-left: 1px solid #f1f5f9; background: #fafafa; }
          .btn-mini { background: white; border: 1px solid #cbd5e1; padding: 8px 16px; border-radius: 6px; font-size: 0.85rem; cursor: pointer; color: #475569; font-weight: 600; transition: 0.2s; }
          .btn-mini:hover { border-color: #3b82f6; color: #3b82f6; background: #eff6ff; }

          /* --- MODAL --- */
          .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 2000; backdrop-filter: blur(4px); animation: fadeIn 0.2s; }
          .modal-panel { background: white; width: 800px; max-width: 95%; max-height: 95vh; border-radius: 16px; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUp 0.3s; }
          .pdf-panel { width: 1000px; height: 90vh; }
          .pdf-body { flex: 1; background: #525659; overflow: hidden; }
          
          .modal-head { padding: 16px 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border-radius: 16px 16px 0 0; }
          .badge-mode { background: #3b82f6; color: white; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; margin-right: 10px; }
          .status-badge-lg { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; margin-right: 10px; }
          .status-badge-lg.pending { background: #fffbeb; color: #d97706; }
          .status-badge-lg.approved { background: #f0fdf4; color: #16a34a; }
          .status-badge-lg.rejected { background: #fef2f2; color: #ef4444; }
          
          .trunc-title { margin: 0; display: inline-block; font-size: 1.1rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 400px; vertical-align: middle; }
          .head-actions { display: flex; gap: 8px; }
          
          .btn-icon-head { background: white; border: 1px solid #e2e8f0; color: #3b82f6; width: 36px; height: 36px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
          .btn-icon-head:hover { background: #eff6ff; }
          .btn-icon-head.cancel { color: #ef4444; }
          .btn-icon-head.cancel:hover { background: #fef2f2; }
          .btn-icon-head.print { color: #0f172a; }
          .btn-icon-head.print:hover { background: #cbd5e1; }
          .btn-close-modal { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; }
          .btn-close-modal:hover { color: #ef4444; }

          .modal-scroll { padding: 24px; overflow-y: auto; flex: 1; }
          .modal-title { font-size: 1.4rem; font-weight: 800; color: #1e293b; margin: 0 0 20px; line-height: 1.3; }
          
          .view-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; }
          .view-box label { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 4px; }
          .view-box p { margin: 0; font-weight: 600; color: #334155; font-size: 0.95rem; }
          .view-box.full { grid-column: span 2; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 12px; }
          .list-stack div { font-size: 0.95rem; font-weight: 600; color: #334155; margin-bottom: 4px; }
          .sub-txt { font-weight: 400; color: #64748b; font-size: 0.85rem; }

          .view-section { margin-bottom: 24px; }
          .view-section label { display: block; font-size: 0.9rem; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
          .abstract-view { font-size: 0.95rem; line-height: 1.7; color: #475569; text-align: justify; background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
          
          .file-actions-row { display: flex; gap: 12px; }
          .btn-file-view { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 8px; font-weight: 600; transition: 0.2s; text-decoration: none; cursor: pointer; border: none; }
          .btn-file-view.primary { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
          .btn-file-view.primary:hover { background: #dbeafe; transform: translateY(-2px); }
          .btn-file-view.secondary { background: white; color: #475569; border: 1px solid #cbd5e1; }
          .btn-file-view.secondary:hover { background: #f1f5f9; }

          .modal-footer, .modal-footer-edit { padding: 20px 24px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 12px; background: #f8fafc; border-radius: 0 0 16px 16px; }
          .btn-act { padding: 10px 18px; border-radius: 8px; font-weight: 600; border: none; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
          .btn-act.approve { background: #10b981; color: white; }
          .btn-act.approve:hover { background: #059669; }
          .btn-act.reject { background: white; color: #ef4444; border: 1px solid #fecaca; }
          .btn-act.reject:hover { background: #fef2f2; border-color: #ef4444; }
          .btn-act.warning { background: #f59e0b; color: white; }
          .btn-act.warning:hover { background: #d97706; }
          .btn-act.neutral { background: #64748b; color: white; }
          .btn-act.delete { background: #ef4444; color: white; }
          .btn-act.delete:hover { background: #b91c1c; }
          .btn-act.save { background: #3b82f6; color: white; }
          .btn-act.save.full { width: 100%; justify-content: center; }

          /* --- EDIT FORM --- */
          .edit-form-wrapper { display: flex; flex-direction: column; gap: 20px; }
          .edit-section { background: #fff; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; }
          .edit-section h4 { margin: 0 0 16px 0; font-size: 1rem; color: #0f172a; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
          .sec-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 12px; }
          .sec-head h4 { border: none; padding: 0; margin: 0; }
          
          .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
          .form-group { margin-bottom: 12px; }
          .form-group label { display: block; font-size: 0.8rem; font-weight: 600; color: #475569; margin-bottom: 4px; }
          .input-text, .input-select { width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.9rem; outline: none; box-sizing: border-box; }
          .input-text:focus, .input-select:focus { border-color: #3b82f6; ring: 2px solid #bfdbfe; }
          .area-sm { height: 60px; } .area-lg { height: 150px; }
          .dynamic-row { display: flex; gap: 8px; margin-bottom: 8px; }
          .grow { flex: 1; } .w-sm { width: 100px; } .w-md { width: 140px; }
          .btn-mini-add { background: none; border: none; color: #3b82f6; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px; }
          .btn-mini-del { background: #fef2f2; border: 1px solid #fecaca; color: #ef4444; width: 32px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; }

          .state-msg { text-align: center; padding: 60px; color: #94a3b8; }
          .spinner { border: 3px solid #e2e8f0; border-top: 3px solid #3b82f6; border-radius: 50%; width: 24px; height: 24px; animation: spin 1s linear infinite; display: inline-block; }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
          @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

          /* ========================================= */
          /* =           CSS KHUSUS PRINT            = */
          /* ========================================= */
          
          .printable-area { 
            display: none; 
          }

          @media print {
              /* 1. Sembunyikan SEMUA elemen body secara default */
              body * {
                  visibility: hidden;
              }

              /* 2. Reset margin & padding browser agar tidak ada halaman kosong */
              html, body {
                  height: 100vh;
                  margin: 0 !important;
                  padding: 0 !important;
                  overflow: hidden !important; /* Mencegah scroll yang bikin halaman 2 muncul */
              }

              /* 3. Tampilkan hanya elemen .printable-area dan isinya */
              .printable-area, .printable-area * {
                  visibility: visible;
              }

              /* 4. Posisikan area cetak di paling atas dan menutupi segalanya */
              .printable-area {
                  display: block !important;
                  position: absolute;
                  top: 0;
                  left: 0;
                  width: 100%;
                  height: 100%;
                  background: white;
                  z-index: 9999;
                  padding: 40px !important; /* Margin kertas diatur lewat padding ini */
              }

              /* 5. Paksa ukuran kertas A4 */
              @page {
                  size: A4 portrait;
                  margin: 0; /* Margin dinolkan, kita atur lewat padding .printable-area */
              }

              /* Styling Internal Print */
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
              .print-bottom-footer { margin-top: 50px; border-top: 1px solid #ccc; pt: 10px; font-size: 8pt; color: #666; text-align: center; }
          }
          
          /* --- SKELETON LOADING --- */
          .skeleton-wrapper {
              display: flex;
              flex-direction: column;
              gap: 10px;
           }
           .skeleton-card {
              background: #fff;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 16px;
              display: flex;
              flex-direction: column;
              gap: 10px;
              position: relative;
              overflow: hidden;
           }
           /* Efek Animasi Shimmer */
           .skeleton-card::after {
              content: "";
              position: absolute;
              top: 0; right: 0; bottom: 0; left: 0;
              transform: translateX(-100%);
              background-image: linear-gradient(
                  90deg,
                  rgba(255, 255, 255, 0) 0,
                  rgba(255, 255, 255, 0.4) 20%,
                  rgba(255, 255, 255, 0.7) 60%,
                  rgba(255, 255, 255, 0)
            );
            animation: shimmer 2s infinite;
           }
           @keyframes shimmer {
            100% { transform: translateX(100%); }
           }

           /* Elemen-elemen bayangan */
           .sk-line { background: #e2e8f0; border-radius: 4px; }
           .sk-title { height: 20px; width: 60%; margin-bottom: 4px; }
           .sk-badge { height: 14px; width: 80px; }
           .sk-meta { height: 12px; width: 40%; margin-top: 6px; }
           .sk-text { height: 12px; width: 90%; margin-top: 10px; }
           .sk-text-2 { height: 12px; width: 70%; }

           .pagination-container {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 20px 0 10px;
            border-top: 1px solid #e2e8f0;
            margin-top: 20px;
            }

            .pagination-info {
            font-size: 0.9rem;
            color: #64748b;
            }

            .text-muted {
            color: #94a3b8;
            font-size: 0.85rem;
            margin-left: 6px;
            }

            .pagination-buttons {
            display: flex;
            gap: 6px;
            }

            .btn-page {
            border: 1px solid #cbd5e1;
            background: white;
            min-width: 36px;
            height: 36px;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: #475569;
            font-weight: 600;
            font-size: 0.9rem;
            transition: 0.2s;
            }

            .btn-page:hover:not(:disabled) {
            border-color: #3b82f6;
            color: #3b82f6;
            background: #eff6ff;
            }

            .btn-page.active {
            background: #3b82f6;
            color: white;
            border-color: #3b82f6;
            }

            .btn-page:disabled {
            background: #f1f5f9;
            color: #cbd5e1;
            cursor: not-allowed;
            border-color: #e2e8f0;
            }

            .btn-page.icon {
            padding: 0 8px;
            }

            /* --- SEND MODAL CSS --- */
            .send-panel { width: 400px; max-width: 90%; overflow: hidden; display: flex; flex-direction: column; padding: 0; border-radius: 16px; animation: slideUp 0.3s; }

            .send-header-visual { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); height: 100px; display: flex; align-items: center; justify-content: center; position: relative; }
            .send-header-visual::after { content: ""; position: absolute; bottom: -20px; left: 0; right: 0; height: 40px; background: white; border-radius: 50% 50% 0 0; }

            .icon-circle { width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); border: 2px solid rgba(255,255,255,0.4); box-shadow: 0 4px 10px rgba(0,0,0,0.1); }

            .send-body { padding: 10px 30px 20px; text-align: center; }
            .send-body h3 { margin: 8px 0 8px; color: #1e293b; font-size: 1.25rem; }
            .desc-text { color: #64748b; font-size: 0.9rem; line-height: 1.5; margin-bottom: 20px; }

            .preview-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; text-align: left; margin-bottom: 16px; }
            .preview-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem; }
            .preview-row:last-child { margin-bottom: 0; }
            .preview-row .label { color: #94a3b8; font-weight: 500; }
            .preview-row .val { color: #334155; font-weight: 600; text-align: right; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .preview-row .val.highlight { color: #2563eb; }
            .preview-row .val.trunc { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px; }

            .info-box { display: flex; align-items: center; gap: 8px; background: #fff7ed; color: #c2410c; padding: 10px; border-radius: 8px; font-size: 0.8rem; text-align: left; border: 1px solid #ffedd5; }

            .send-footer { padding: 20px; background: #fff; border-top: 1px solid #f1f5f9; display: flex; gap: 12px; }
            .btn-cancel { flex: 1; padding: 10px; border: 1px solid #cbd5e1; background: white; border-radius: 8px; font-weight: 600; color: #64748b; cursor: pointer; transition: 0.2s; }
            .btn-cancel:hover { background: #f1f5f9; color: #334155; }

            .btn-confirm-send { flex: 2; padding: 10px; background: #2563eb; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: 0.2s; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2); }
            .btn-confirm-send:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-1px); }
            .btn-confirm-send:disabled { background: #93c5fd; cursor: wait; }

            /* --- DUPLICATE ALERT CSS --- */
            .alert-duplicate {
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #991b1b;
            padding: 16px 20px;
            border-radius: 12px;
            margin-bottom: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
            transition: 0.2s;
            box-shadow: 0 2px 5px rgba(239, 68, 68, 0.1);
            }
            .alert-duplicate:hover {
            background: #fee2e2;
            transform: translateY(-1px);
            }
            .alert-content {
            display: flex;
            align-items: center;
            gap: 16px;
            }
            .alert-content p {
            margin: 4px 0 0;
            font-size: 0.9rem;
            color: #b91c1c;
            }
            .blink {
            animation: blinker 2s linear infinite;
            color: #ef4444;
            }
            @keyframes blinker {
            50% { opacity: 0.5; }
            }

            .btn-check-dup {
            background: #ef4444;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            font-size: 0.9rem;
            }
            .btn-check-dup:hover { background: #dc2626; }

            /* Mode Info (Saat banner diklik) */
            .alert-duplicate.info-mode {
            background: #eff6ff;
            border-color: #bfdbfe;
            color: #1e40af;
            cursor: default;
            }
            .alert-duplicate.info-mode:hover { transform: none; }
            .badge-dup-count {
            background: #2563eb;
            color: white;
            padding: 4px 10px;
            border-radius: 20px;
            font-weight: bold;
            font-size: 0.85rem;
            }
            .btn-check-dup.outline {
            background: white;
            border: 1px solid #bfdbfe;
            color: #1e40af;
            display: flex;
            align-items: center;
            gap: 6px;
            }
            .btn-check-dup.outline:hover { background: #dbeafe; }

            .btn-clear-search { min-width: 28px; min-height: 28px; display: inline-flex; align-items: center; justify-content: center; }
            .list-title { overflow-wrap: anywhere; }
            .file-actions-row { flex-wrap: wrap; }

            /* --- RESPONSIF: tablet & HP --- */
            @media (max-width: 768px) {
              .page-header { flex-direction: column; align-items: flex-start; gap: 12px; }
              .header-stats { flex-wrap: wrap; }
              .search-wrap { width: 100%; box-sizing: border-box; }
              .filter-bar { flex-direction: column; align-items: stretch; }
              .tabs { overflow-x: auto; }
              .tab-btn { white-space: nowrap; min-height: 40px; }
              .alert-duplicate { flex-direction: column; align-items: stretch; gap: 12px; }
              .alert-duplicate .btn-check-dup { width: 100%; justify-content: center; min-height: 40px; }
              .admin-list-item { flex-wrap: wrap; }
              .list-content { min-width: 0; flex-basis: calc(100% - 5px); }
              .list-header { flex-direction: column; gap: 6px; align-items: flex-start; }
              .list-meta { white-space: normal; }
              .list-actions { flex-basis: 100%; padding: 10px 16px; border-left: none; border-top: 1px solid #f1f5f9; justify-content: flex-end; }
              .btn-mini { min-height: 40px; }
              .pagination-container { flex-direction: column; gap: 12px; align-items: flex-start; }
              .pagination-buttons { flex-wrap: wrap; }

              .modal-panel { max-width: 100%; max-height: 100vh; height: 100%; border-radius: 0; }
              .modal-head { flex-wrap: wrap; gap: 8px; padding: 12px 16px; border-radius: 0; }
              .head-left { min-width: 0; flex: 1; }
              .trunc-title { max-width: 45vw; }
              .modal-scroll { padding: 16px; }
              .view-grid { grid-template-columns: 1fr; padding: 14px; }
              .view-box.full { grid-column: span 1; }
              .form-row { grid-template-columns: 1fr; gap: 0; }
              .dynamic-row { flex-wrap: wrap; }
              .dynamic-row .grow { flex-basis: 100%; }
              .w-sm, .w-md { flex: 1 1 120px; width: auto; }
              .modal-footer, .modal-footer-edit { flex-wrap: wrap; padding: 14px 16px; border-radius: 0; }
              .modal-footer .btn-act { flex: 1 1 140px; justify-content: center; min-height: 44px; }
              .abstract-view { text-align: left; }
              .pdf-panel { width: 100%; height: 100%; }
            }
      `;
