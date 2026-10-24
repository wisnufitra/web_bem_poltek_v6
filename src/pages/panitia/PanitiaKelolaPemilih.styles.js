// Gaya untuk PanitiaKelolaPemilih.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    :root {
        --color-primary: #1e3a8a;
        --color-primary-dark: #172554;
        --color-accent: #d97706;
        --color-text-dark: #0f172a;
        --color-text-medium: #334155;
        --color-text-light: #64748b;
        --color-bg-body: #f1f5f9;
        --color-border: #e2e8f0;
        --radius-md: 8px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .manage-voters-wrapper { font-family: 'Inter', sans-serif; padding: 24px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark);}
    .manage-voters-wrapper * { box-sizing: border-box; }

    /* Security Guards */
    .manage-voters-wrapper .guard-container { background: white; padding: 60px 24px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .manage-voters-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800;}
    .manage-voters-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .manage-voters-wrapper .guard-container.warning { border-color: #fde047; }

    /* Headers */
    .page-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 4px 0 0 0; }
    
    .main-grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
    
    /* Split Cards */
    .card.split-card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; overflow: hidden; height: calc(100vh - 200px); min-height: 600px;}
    .card.highlight-card { border-left: 4px solid var(--color-primary); }
    
    .card-header-sticky { padding: 24px; border-bottom: 1px solid var(--color-border); background: #ffffff; z-index: 10; flex-shrink: 0;}
    .highlight-header { background: #f8fafc; }
    .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 8px; text-transform: uppercase;}
    .text-primary { color: var(--color-primary); }
    
    /* Filters */
    .filter-container { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
    .filter-row-small { display: flex; gap: 12px; }
    .input-with-icon { position: relative; width: 100%; }
    .icon-input { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); }
    .form-input { width: 100%; padding: 10px 12px 10px 38px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.9rem; font-family: inherit; color: var(--color-text-dark); transition: 0.2s; background: #ffffff;}
    .form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.1); }
    
    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; border: 1px solid transparent; transition: all 0.2s; font-family: inherit;}
    .btn-primary { background-color: var(--color-primary); color: white; } .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); }
    .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .btn-secondary:hover { background-color: var(--color-bg-body); }
    .btn-danger { background-color: #dc2626; color: white; } .btn-danger:hover:not(:disabled) { background-color: #b91c1c; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    .btn-outline-primary { background-color: #eff6ff; color: var(--color-primary); border: 1px solid #bfdbfe; font-weight: 700; } .btn-outline-primary:hover:not(:disabled) { background-color: #dbeafe; border-color: #93c5fd; }
    .btn-outline-danger { background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-weight: 700; } .btn-outline-danger:hover:not(:disabled) { background-color: #fee2e2; border-color: #fca5a5; }

    .btn-action-icon { padding: 8px; border-radius: 6px; cursor: pointer; border: 1px solid; display: flex; align-items: center; justify-content: center; background: white; transition: 0.2s; flex-shrink: 0;}
    .btn-action-icon.success { color: #16a34a; border-color: #86efac; } .btn-action-icon.success:hover:not(:disabled) { background-color: #dcfce7; }
    .btn-action-icon.danger { color: #dc2626; border-color: #fca5a5; } .btn-action-icon.danger:hover:not(:disabled) { background-color: #fef2f2; }
    .btn-action-icon:disabled { background-color: var(--color-bg-body); color: var(--color-text-light); border-color: var(--color-border); cursor: not-allowed;}
    .button-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;} .button-icon-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}

    /* Voter List Area */
    .voter-list { padding: 12px 24px; flex-grow: 1; overflow-y: auto; background-color: #ffffff; }
    .voter-item { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px dashed var(--color-border); transition: all 0.2s ease; border-radius: 6px;}
    .voter-item:hover { background-color: #f8fafc; }
    .voter-item.in-dpt { border-bottom-color: #e2e8f0; background-color: #f8fafc; margin-bottom: 4px; border: 1px solid var(--color-border);}
    .voter-item.in-dpt:hover { border-color: #cbd5e1; background-color: #ffffff;}
    
    .voter-info-block { flex-grow: 1; padding-right: 16px; overflow: hidden;}
    .voter-name { margin: 0 0 4px; font-weight: 700; color: var(--color-text-dark); font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .voter-detail { margin: 0; font-size: 0.8rem; color: var(--color-text-light); display: flex; align-items: center; gap: 6px;}
    .prodi-tag { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #475569; font-weight: 600;}
    
    .empty-state { text-align: center; color: var(--color-text-light); padding: 60px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; height:100%; }
    .empty-state svg { color: var(--color-border); margin-bottom: 16px; }
    .empty-state p { font-size: 0.95rem; font-weight: 600; margin: 0; }

    /* Pagination */
    .pagination { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #f8fafc; border-top: 1px solid var(--color-border); flex-shrink: 0;}
    .btn-page { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; background-color: white; color: var(--color-text-dark); border: 1px solid var(--color-border); border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem; transition: 0.2s;}
    .btn-page:hover:not(:disabled) { background-color: var(--color-bg-body); }
    .btn-page:disabled { background-color: transparent; color: var(--color-text-light); border-color: transparent; cursor: not-allowed; }
    .page-info { font-size: 0.85rem; color: var(--color-text-medium); font-weight: 600;}

    /* Modals & Utils */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 3000; padding: 20px; animation: fadeIn 0.2s ease-out; }
    .modal-content { background-color: white; padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 450px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
    .modal-title { margin: 0; color: var(--color-text-dark); font-size: 1.3rem; font-weight: 800; }
    .text-danger { color: #dc2626 !important; }
    .modal-message { margin: 0 0 24px 0; color: var(--color-text-medium); line-height: 1.6; font-size: 0.95rem; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
    
    .toast-notification { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: var(--color-primary); color: white; padding: 14px 24px; border-radius: var(--radius-md); z-index: 4000; font-weight: 600; box-shadow: var(--shadow-lg); animation: slideUp 0.3s ease; display: flex; align-items: center; gap: 10px;}
    
    .skeleton-item { padding: 16px; border-bottom: 1px dashed var(--color-border);}
    .skeleton-line { background-color: var(--color-border); border-radius: 4px; animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .skeleton-line.title { height: 16px; width: 50%; margin-bottom: 10px; }
    .skeleton-line.subtitle { height: 12px; width: 30%; }
    
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95);} to { opacity: 1; transform: scale(1);} }
    @keyframes slideUp { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    /* Scrollbars */
    .voter-list::-webkit-scrollbar { width: 6px; }
    .voter-list::-webkit-scrollbar-track { background: transparent; }
    .voter-list::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
    .voter-list::-webkit-scrollbar-thumb:hover { background-color: #94a3b8; }

    @media (min-width: 1024px) {
        .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .main-grid { grid-template-columns: 1fr 1fr; }
    }
`;
