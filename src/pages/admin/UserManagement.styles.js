// Gaya untuk UserManagement.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .user-mgmt-container { font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a; padding: 32px; max-width: 1400px; margin: 0 auto; }
    
    /* --- HEADER --- */
    .page-header { margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .page-title { font-size: 1.8rem; font-weight: 800; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.5px; }
    .page-subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }
    
    /* --- CONTROLS BAR --- */
    .controls-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; margin-bottom: 24px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
    .control-row { display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
    
    .search-wrapper { position: relative; flex: 1; min-width: 320px; }
    .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
    .search-wrapper input { width: 100%; padding: 12px 16px 12px 48px; border-radius: 12px; border: 1px solid #cbd5e0; font-size: 0.95rem; transition: all 0.2s; background: #f8fafc; font-family: inherit; }
    .search-wrapper input:focus { border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); outline: none; background: white; }
    
    .tabs-wrapper { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
    .tab-pill { padding: 8px 16px; border-radius: 50px; border: 1px solid transparent; background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; white-space: nowrap; font-family: inherit; }
    .tab-pill:hover { background: #e2e8f0; color: #1e293b; }
    .tab-pill.active { background: #0f172a; color: white; box-shadow: 0 4px 10px rgba(15, 23, 42, 0.2); }

    /* --- TABLE STYLING --- */
    .table-container { container-type: inline-size; background: white; border-radius: 16px; border: 1px solid #e2e8f0; overflow: visible; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .modern-table { width: 100%; border-collapse: collapse; text-align: left; }
    .modern-table thead th { background: #f8fafc; padding: 16px 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #e2e8f0; letter-spacing: 0.5px; }
    .modern-table tbody td { padding: 16px 20px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; transition: background 0.1s; }
    .modern-table tbody tr:last-child td { border-bottom: none; }
    .modern-table tbody tr:hover td { background: #f8fafc; }
    .modern-table tbody tr.selected td { background: #eff6ff; }
    .th-content { display: flex; align-items: center; gap: 8px; }
    .th-sort { background: none; border: none; padding: 0; margin: 0; cursor: pointer; font: inherit; color: inherit; text-transform: inherit; letter-spacing: inherit; }
    .th-sort:hover { color: #0f172a; }

    /* Forms Elements within Table */
    .custom-checkbox { width: 24px; height: 24px; cursor: pointer; accent-color: #2563eb; }

    /* Cell Content */
    .user-cell { display: flex; align-items: center; gap: 16px; cursor: pointer; }
    .avatar { width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, #3b82f6, #1e40af); color: white; font-weight: 700; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.25); flex-shrink: 0; overflow: hidden;}
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .user-cell:focus-visible { outline: 2px solid #2563eb; outline-offset: 4px; border-radius: 12px; }
    .user-info-group { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .name { font-weight: 700; color: #0f172a; font-size: 0.95rem; overflow-wrap: anywhere; }
    .meta { font-size: 0.8rem; color: #64748b; overflow-wrap: anywhere; }
    
    .status-cell { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
    .badge { padding: 4px 10px; border-radius: 8px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .badge.mahasiswa { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
    .badge.admin { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
    .badge.master { background: #fdf4ff; color: #86198f; border: 1px solid #fae8ff; }
    .badge.panitia { background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; }
    .badge.peserta_poster { background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; }
    .badge-warning { display: inline-flex; align-items: center; gap: 4px; background: #fffbeb; color: #b45309; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; border: 1px solid #fef3c7; }
    .note-badge { background: #fff7ed; color: #c2410c; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; display: flex; gap: 6px; align-items: center; border: 1px solid #ffedd5; }

    .roles-cell { display: flex; flex-wrap: wrap; gap: 8px; }
    .role-tag { background: white; color: #334155; border: 1px solid #e2e8f0; padding: 4px 6px 4px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.02); max-width: min(220px, 100%); }
    .role-tag .truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .role-tag button { background: #f1f5f9; border: none; padding: 4px; cursor: pointer; color: #64748b; display: flex; border-radius: 6px; transition: all 0.2s; }
    .role-tag button:hover { background: #fee2e2; color: #ef4444; }

    .action-cell { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; }
    .btn-icon { width: 36px; height: 36px; border-radius: 10px; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; transition: all 0.2s; background: white; }
    .btn-icon:focus-visible, .role-tag button:focus-visible, .dropdown-menu button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .btn-icon:hover { background: #f8fafc; border-color: #cbd5e0; color: #0f172a; transform: translateY(-2px); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .btn-icon.success { color: #16a34a; background: #f0fdf4; border-color: #bbf7d0; }
    .btn-icon.success:hover { background: #dcfce7; }
    .btn-icon.primary-light { color: #2563eb; background: #eff6ff; border-color: #bfdbfe; }
    .btn-icon.primary-light:hover { background: #dbeafe; }
    
    .dropdown-action { position: relative; display: inline-block; }
    .dropdown-menu { display: flex; position: absolute; right: 0; top: 100%; background: white; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); flex-direction: column; width: 200px; padding: 8px; z-index: 50; }
    .dropdown-menu button { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: none; border: none; text-align: left; width: 100%; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #475569; cursor: pointer; font-family: inherit; }
    .dropdown-menu button:hover { background: #f1f5f9; color: #0f172a; }
    .dropdown-menu button.danger { color: #ef4444; }
    .dropdown-menu button.danger:hover { background: #fef2f2; color: #dc2626; }

    /* --- PAGINATION --- */
    .pagination-bar { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; padding: 16px 24px; border-radius: 16px; border: 1px solid #e2e8f0; background: white; margin-bottom: 30px; }
    .pagination-bar span { font-size: 0.9rem; color: #64748b; }
    .page-btns { display: flex; gap: 12px; }
    .page-btns button { padding: 8px 16px; display: flex; align-items: center; gap: 8px; background: white; border: 1px solid #cbd5e0; border-radius: 8px; cursor: pointer; color: #334155; font-weight: 600; font-size: 0.85rem; transition: all 0.2s; font-family: inherit;}
    .page-btns button:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
    .page-btns button:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; border-color: #e2e8f0; opacity: 0.6; }

    /* --- ALAT PEMELIHARAAN --- */
    .maint-tools { margin-bottom: 30px; font-size: 0.85rem; color: #64748b; }
    .maint-tools summary { cursor: pointer; font-weight: 600; width: fit-content; }
    .maint-tools p { margin: 8px 0; line-height: 1.5; max-width: 640px; }
    .maint-tools code { overflow-wrap: anywhere; }
    .btn-maint { padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: white; color: #475569; font-size: 0.8rem; font-weight: 600; cursor: pointer; font-family: inherit; }
    .btn-maint:hover:not(:disabled) { background: #f8fafc; color: #0f172a; }
    .btn-maint:disabled { opacity: 0.7; cursor: not-allowed; }

    /* --- DRAWER (SIDE PANEL) --- */
    .drawer-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.4); z-index: 1000; backdrop-filter: blur(2px); transition: opacity 0.3s; animation: fadeIn 0.3s ease; }
    .drawer-panel { position: fixed; top: 0; right: 0; width: 100%; max-width: 450px; height: 100vh; height: 100dvh; background: white; z-index: 1001; box-shadow: -10px 0 30px rgba(0,0,0,0.1); display: flex; flex-direction: column; animation: slideLeft 0.3s ease; }
    .drawer-header { padding: 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: white; }
    .drawer-header h3 { margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a; }
    
    .drawer-body { flex: 1; overflow-y: auto; padding: 0; }
    .drawer-profile { padding: 40px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 16px; }
    .drawer-avatar-lg { width: 90px; height: 90px; border-radius: 50%; background: #2563eb; color: white; font-size: 2.5rem; font-weight: 800; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 20px -5px rgba(37, 99, 235, 0.4); overflow:hidden; border: 4px solid white;}
    .drawer-avatar-lg img { width: 100%; height: 100%; object-fit: cover; }
    .drawer-profile-info { min-width: 0; max-width: 100%; }
    .drawer-profile-info h4 { margin: 0 0 6px 0; font-size: 1.4rem; font-weight: 800; color: #0f172a; overflow-wrap: anywhere; }
    .drawer-profile-info p { margin: 0 0 16px 0; color: #64748b; font-size: 0.95rem; overflow-wrap: anywhere; }
    
    .badge-container { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
    .status-pill { padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid transparent;}
    .status-pill.master { background: #fdf4ff; color: #a21caf; border-color: #f5d0fe; }
    .status-pill.admin { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .status-pill.mahasiswa { background: #f1f5f9; color: #475569; border-color: #e2e8f0; }
    .status-pill.panitia { background: #ecfeff; color: #0e7490; border-color: #a5f3fc; }
    .status-pill.peserta_poster { background: #f5f3ff; color: #6d28d9; border-color: #ddd6fe; }
    .status-pill.verified { background: #ecfdf5; color: #059669; border-color: #a7f3d0; display: inline-flex; align-items: center; gap: 4px;}
    .status-pill.pending { background: #fffbeb; color: #d97706; border-color: #fde68a; display: inline-flex; align-items: center; gap: 4px;}
    
    .drawer-section { padding: 24px; border-bottom: 1px solid #f1f5f9; }
    .drawer-section h5 { margin: 0 0 16px 0; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    
    .meta-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0 16px; }
    .meta-row { display: flex; flex-wrap: wrap; gap: 4px 12px; justify-content: space-between; padding: 16px 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.9rem; align-items: center;}
    .meta-row:last-child { border-bottom: none; }
    .meta-row.note { flex-direction: column; align-items: flex-start; gap: 8px; }
    .meta-row span { color: #64748b; font-weight: 500; }
    .meta-row strong { color: #0f172a; font-weight: 700; overflow-wrap: anywhere; }
    .note-text { background: #fff7ed; padding: 12px; border-radius: 8px; width: 100%; border: 1px solid #ffedd5; color: #9a3412; font-style: italic; box-sizing: border-box;}

    .role-list { display: flex; flex-direction: column; gap: 12px; }
    .role-card { background: white; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); position: relative; overflow: hidden; }
    .role-card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: #2563eb; }
    .role-head { display: flex; flex-wrap: wrap; gap: 6px; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .role-head strong { color: #0f172a; font-size: 1rem; font-weight: 800;}
    .period-badge { font-size: 0.7rem; background: #eff6ff; color: #2563eb; padding: 4px 8px; border-radius: 6px; font-weight: 700; border: 1px solid #bfdbfe; }
    .role-org { font-weight: 600; color: #475569; margin: 0; font-size: 0.85rem; display: flex; align-items: center; gap: 6px; }
    .role-div { color: #94a3b8; margin: 4px 0 0 0; font-size: 0.85rem; padding-left: 18px;}

    .audit-timeline { padding-left: 8px; }
    .log-item { display: flex; gap: 16px; padding-bottom: 24px; position: relative; }
    .log-line { position: absolute; left: 5px; top: 12px; bottom: 0; width: 2px; background: #e2e8f0; }
    .log-item:last-child .log-line { display: none; }
    .log-dot { width: 12px; height: 12px; border-radius: 50%; background: #2563eb; border: 2px solid white; position: relative; z-index: 2; box-shadow: 0 0 0 2px #bfdbfe; margin-top: 4px;}
    .log-content p { margin: 0 0 4px 0; font-weight: 600; font-size: 0.9rem; color: #1e293b; line-height: 1.4; }
    .log-content span { font-size: 0.75rem; color: #94a3b8; font-weight: 500;}

    /* --- ENHANCED MODALS --- */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 2000; backdrop-filter: blur(6px); animation: fadeIn 0.2s ease; }
    .modal-content { background: white; width: 90%; max-width: 500px; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: zoomIn 0.2s ease; display: flex; flex-direction: column; max-height: 90vh; max-height: 90dvh;}
    .modal-content.small { max-width: 420px; }
    
    .modal-header { padding: 24px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: flex-start; background: white; }
    .modal-header h3 { margin: 0 0 4px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; letter-spacing:-0.5px;}
    .modal-header p { margin: 0; font-size: 0.9rem; color: #64748b;}
    .btn-close-modal { background: #f1f5f9; border: none; color: #64748b; cursor: pointer; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .btn-close-modal:hover { background: #fee2e2; color: #ef4444; }
    
    .modal-body { padding: 24px; overflow-y: auto; }
    
    .user-summ-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; margin-bottom: 24px; }
    .user-summ-header { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .user-summ-info { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }
    .user-summ-info span { font-size: 0.85rem; color: #64748b; }
    .user-summ-avatar { width: 44px; height: 44px; background: linear-gradient(135deg, #3b82f6, #1e40af); color: white; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2rem; flex-shrink: 0; }
    .user-note { margin-top: 12px; padding-top: 12px; border-top: 1px dashed #cbd5e0; font-size: 0.85rem; color: #0f172a; display: flex; gap: 8px; align-items: flex-start; }
    
    /* Modern Inputs */
    .input-group-modern { margin-bottom: 20px; }
    .input-group-modern label { display: block; margin-bottom: 8px; font-size: 0.85rem; font-weight: 700; color: #334155; }
    .input-with-icon { position: relative; display: flex; align-items: center; }
    .input-with-icon .icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    .input-with-icon input, .input-with-icon select { width: 100%; padding: 12px 16px 12px 42px; border-radius: 10px; border: 1px solid #cbd5e0; font-size: 0.95rem; box-sizing: border-box; transition: all 0.2s; font-family: inherit; background: white; appearance: none;}
    .input-with-icon input:focus, .input-with-icon select:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
    .input-group-modern.disabled .input-with-icon input { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; border-color: #e2e8f0; }
    .select-arrow { position: absolute; right: 14px; color: #64748b; pointer-events: none; }
    .helper-text { display: block; margin-top: 6px; font-size: 0.75rem; color: #94a3b8; }
    
    .form-grid-2 { display: flex; flex-direction: column;}
    
    .modal-footer { padding: 20px 24px; border-top: 1px solid #f1f5f9; background: white; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 12px; }
    .modal-footer.split { justify-content: space-between; }
    
    .btn-pri { padding: 12px 24px; background: #2563eb; color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; transition: background 0.2s; display: flex; align-items: center; gap: 8px; font-family: inherit;}
    .btn-pri:hover:not(:disabled) { background: #1d4ed8; }
    .btn-pri:disabled { background: #94a3b8; cursor: not-allowed; }
    .btn-sec { padding: 12px 24px; background: white; border: 1px solid #cbd5e0; color: #475569; border-radius: 10px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-family: inherit; }
    .btn-sec:hover { background: #f8fafc; color: #0f172a; border-color: #94a3b8; }
    .btn-danger { padding: 12px 24px; background: #ef4444; color: white; border: none; border-radius: 10px; font-weight: 700; cursor: pointer; transition: background 0.2s; width: 100%;}
    .btn-danger:hover { background: #dc2626; }

    /* Alert Delete Modal */
    .delete-alert { text-align: center; }
    .alert-icon-wrapper { padding: 32px 0 0; display: flex; justify-content: center; }
    .alert-icon-bg { width: 72px; height: 72px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 8px #fff5f5; }
    .alert-body { padding: 24px; }
    .alert-body h3 { margin: 0 0 8px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
    .alert-body p { margin: 0; color: #475569; font-size: 0.95rem; line-height: 1.5; }

    /* Bulk Bar */
    .bulk-bar { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); background: #0f172a; padding: 12px 12px 12px 24px; border-radius: 50px; display: flex; gap: 24px; align-items: center; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.5); z-index: 800; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); border: 1px solid rgba(255,255,255,0.1); }
    .bulk-btns { display: flex; flex-wrap: wrap; gap: 8px; }
    .bulk-count { color: white; font-weight: 700; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; }
    .btn-bulk { padding: 10px 24px; border-radius: 40px; border: none; font-weight: 700; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: transform 0.1s; }
    .btn-bulk.primary { background: #3b82f6; color: white; }
    .btn-bulk.ghost { background: transparent; color: #cbd5e1; border: 1px solid #475569; font-family: inherit; }
    .btn-bulk:active { transform: scale(0.95); }

    /* Toast */
    .toast-alert { position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%); padding: 14px 24px; border-radius: 50px; display: flex; align-items: center; gap: 10px; font-weight: 600; color: white; z-index: 10000; box-shadow: 0 10px 30px rgba(0,0,0,0.2); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .toast-alert.success { background: #10b981; }
    .toast-alert.error { background: #ef4444; }

    /* Misc */
    .empty-box { text-align: center; padding: 32px; background: white; border-radius: 12px; color: #94a3b8; font-style: normal; font-size: 0.9rem; border: 1px dashed #cbd5e0; }
    .empty-row { text-align: center; color: #94a3b8; padding: 60px !important; }
    .loading-box { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 80px 0; color: #475569; font-weight: 600; }
    
    /* Animations */
    @keyframes slideLeft { from { transform: translateX(100%); } to { transform: translateX(0); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* Tabel jadi kartu bila ruangnya sempit. Memakai container query (bukan lebar layar) karena lebar tersedia bergantung pada sidebar. */
    @container (max-width: 760px) {
        .modern-table, .modern-table thead, .modern-table tbody { display: block; width: 100%; }
        .modern-table thead tr { display: flex; align-items: center; gap: 12px; padding: 10px 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; border-radius: 16px 16px 0 0; }
        .modern-table thead th { display: none; padding: 0; border: none; background: none; width: auto !important; }
        .modern-table thead th:nth-child(1), .modern-table thead th:nth-child(2) { display: block; }
        .modern-table tbody tr { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 12px; padding: 16px; border-bottom: 1px solid #f1f5f9; }
        .modern-table tbody tr:last-child { border-bottom: none; }
        .modern-table tbody tr:hover td { background: none; }
        .modern-table tbody tr.selected { background: #eff6ff; }
        .modern-table tbody tr.selected td { background: none; }
        .modern-table tbody td { display: block; padding: 0; border: none; min-width: 0; }
        .modern-table tbody td:nth-child(n+3) { grid-column: 2; }
        .modern-table tbody td.empty-row { grid-column: 1 / -1; padding: 40px 16px !important; }
        .status-cell { flex-direction: row; flex-wrap: wrap; align-items: center; }
        .user-cell { gap: 12px; }
        .avatar { width: 40px; height: 40px; font-size: 1rem; }
        .action-cell { justify-content: flex-start; }
        .btn-icon { width: 40px; height: 40px; }
        .dropdown-menu { right: auto; left: 0; }
    }

    /* Responsive */
    @media (max-width: 768px) {
        .user-mgmt-container { padding: 16px; }
        .page-header { flex-direction: column; align-items: flex-start; gap: 8px; }
        .controls-card { padding: 16px; }
        .control-row { flex-direction: column; align-items: stretch; gap: 16px; }
        .search-wrapper { min-width: 100%; }
        .drawer-panel { width: 100%; max-width: none; }
        .bulk-bar { width: 90%; flex-direction: column; gap: 12px; padding: 16px; border-radius: 20px; }
        .bulk-btns { width: 100%; }
        .btn-bulk { flex: 1 1 auto; justify-content: center; }
        .pagination-bar { padding: 12px 16px; }
        .page-btns { flex-wrap: wrap; gap: 8px; }
    }
    @media (max-width: 480px) {
        .user-mgmt-container { padding: 12px; }
        .page-title { font-size: 1.45rem; }
        .controls-card { padding: 12px; border-radius: 12px; }
        .modal-content { width: 94%; }
        .modal-header, .modal-body, .drawer-header, .drawer-section { padding: 16px; }
        .modal-footer { padding: 12px 16px; }
        .btn-pri, .btn-sec { flex: 1 1 auto; justify-content: center; padding: 12px 16px; }
        .drawer-profile { padding: 24px 16px; }
        .page-btns button { padding: 8px 12px; }
    }
    .result-count { margin: 0 0 8px; color: #64748b; font-size: 0.85rem; }
`;
