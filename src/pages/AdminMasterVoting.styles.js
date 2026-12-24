// Gaya untuk AdminMasterVoting.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    :root {
        --color-primary: #1e3a8a; --color-primary-dark: #172554; --color-accent: #d97706;
        --color-text-dark: #0f172a; --color-text-medium: #334155; --color-text-light: #64748b;
        --color-bg-body: #f1f5f9; --color-border: #e2e8f0; --radius-md: 8px; --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05); --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1); --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .master-voting-wrapper { font-family: 'Inter', sans-serif; padding: 24px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark); min-width: 0; max-width: 100%;}
    .master-voting-wrapper * { box-sizing: border-box; }
    /* Akar pemotongan di HP: anak flex/grid bertahan selebar isinya (min-width otomatis), sehingga kartu bersarang melebar dan terpotong. */
    .master-voting-wrapper .master-stats-grid > *, .master-voting-wrapper .master-main-card, .master-voting-wrapper .master-tab-content, .master-voting-wrapper .content-stack > *,
    .master-voting-wrapper .panitia-grid > *, .master-voting-wrapper .stat-card > div, .master-voting-wrapper .modal-header-with-close > * { min-width: 0; }
    .master-voting-wrapper .master-title, .master-voting-wrapper .master-subtitle, .master-voting-wrapper .item-title, .master-voting-wrapper .req-title, .master-voting-wrapper .modal-title,
    .master-voting-wrapper .modal-message, .master-voting-wrapper .req-desc, .master-voting-wrapper .req-badge, .master-voting-wrapper .u-name, .master-voting-wrapper .u-email { overflow-wrap: anywhere; }
    .master-voting-wrapper .btn-text { background: none; border: none; padding: 8px 0; color: var(--color-primary); font-family: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; text-align: left; }
    .master-voting-wrapper .u-avatar { flex-shrink: 0; }
    .master-voting-wrapper .user-result-row > div { min-width: 0; }
    .master-voting-wrapper .selected-user-card > div:first-child { min-width: 0; }
    .master-voting-wrapper .selected-user-card p { overflow-wrap: anywhere; }
    .master-voting-wrapper .search-box-master input { min-width: 0; text-overflow: ellipsis; }
    .master-voting-wrapper .search-icon { flex-shrink: 0; }

    /* Header */
    .master-header { margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .master-title { color: var(--color-primary-dark); font-size: 2.2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .master-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 4px 0 0 0; }

    /* Stat Cards */
    .master-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 20px; margin-bottom: 32px; }
    .stat-card { display: flex; align-items: center; gap: 16px; background-color: #ffffff; padding: 24px; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); border-left: 4px solid; transition: transform 0.2s;}
    .stat-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .stat-icon-wrapper { border-radius: var(--radius-md); width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .stat-title { margin: 0; color: var(--color-text-medium); font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .stat-value { margin: 4px 0 0; font-size: 2rem; font-weight: 800; line-height: 1.2; color: var(--color-text-dark);}
    
    .stat-green { border-left-color: #10b981; } .stat-green .stat-icon-wrapper { background: #ecfdf5; color: #10b981; }
    .stat-slate { border-left-color: #64748b; } .stat-slate .stat-icon-wrapper { background: #f1f5f9; color: #64748b; }
    .stat-blue { border-left-color: #3b82f6; } .stat-blue .stat-icon-wrapper { background: #eff6ff; color: #3b82f6; }
    .stat-amber { border-left-color: #f59e0b; } .stat-amber .stat-icon-wrapper { background: #fef3c7; color: #f59e0b; }

    /* Main Container & Tabs */
    .master-main-card { background: white; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); overflow: hidden; }
    .master-tabs { display: flex; border-bottom: 1px solid var(--color-border); background: var(--color-bg-body); overflow-x: auto; }
    .tab-item { flex: 1; padding: 18px 24px; border: none; background: none; cursor: pointer; font-size: 1rem; font-weight: 700; color: var(--color-text-light); border-bottom: 3px solid transparent; transition: all 0.2s; white-space: nowrap; text-transform: uppercase; letter-spacing: 0.5px;}
    .tab-item:hover { color: var(--color-text-dark); background: #e2e8f0;}
    .tab-item.active { background: white; color: var(--color-primary); border-bottom-color: var(--color-primary); }
    .tab-counter { background: #ef4444; color: white; font-size: 0.8rem; padding: 2px 10px; border-radius: 12px; margin-left: 8px; }

    .master-tab-content { padding: 32px; background: #ffffff; }
    .content-stack { display: flex; flex-direction: column; gap: 20px; }

    /* Search Bar */
    .search-box-master { display: flex; align-items: center; gap: 12px; background: var(--color-bg-body); border: 1px solid var(--color-border); padding: 12px 20px; border-radius: var(--radius-md); transition: 0.2s; }
    .search-box-master:focus-within { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.1); background: white;}
    .search-icon { color: var(--color-text-light); }
    .search-box-master input { border: none; outline: none; width: 100%; font-size: 1rem; font-family: inherit; background: transparent; color: var(--color-text-dark);}

    /* Cards (Lists & Requests) */
    .list-card, .request-card { background: white; border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 24px; display: flex; flex-direction: column; gap: 20px; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .list-card:hover, .request-card:hover { border-color: #cbd5e1; box-shadow: var(--shadow-md); }
    .active-border { border-left: 4px solid #10b981; }

    .list-info-block, .req-info { flex: 1; min-width: 0; }
    .flex-row-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;}
    .item-title, .req-title { margin: 0; font-size: 1.3rem; font-weight: 800; color: var(--color-text-dark); line-height: 1.3;}
    .item-organizer { margin: 4px 0 16px 0; color: var(--color-text-medium); font-size: 0.95rem; display: block; overflow-wrap: anywhere;}
    .item-organizer svg, .req-date svg { display: inline-block; vertical-align: -2px; margin-right: 6px; }

    .req-badge, .ormawa-badge { background: var(--color-bg-body); color: var(--color-text-medium); padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; border: 1px solid var(--color-border); }
    .req-date { margin: 0 0 12px; color: var(--color-text-light); font-size: 0.9rem; display: block; overflow-wrap: anywhere;}
    .req-desc { margin: 0; font-style: italic; color: var(--color-text-medium); background: #fefce8; padding: 12px 16px; border-radius: var(--radius-md); font-size: 0.95rem; border: 1px dashed #fde047; }

    .stats-mini-row { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap;}
    .stat-mini { display: inline-flex; align-items: center; gap: 8px; background: #eff6ff; color: var(--color-primary-dark); padding: 8px 16px; border-radius: var(--radius-md); font-size: 0.9rem; font-weight: 700; border: 1px solid #bfdbfe;}

    /* Panitia Grid Inside Card */
    .panitia-section { background: var(--color-bg-body); border-radius: var(--radius-md); border: 1px dashed var(--color-border); padding: 16px; }
    .panitia-header { font-size: 0.85rem; font-weight: 800; color: var(--color-text-light); text-transform: uppercase; margin-bottom: 12px; display: flex; align-items: center; gap: 6px;}
    .panitia-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr)); gap: 12px; }
    .panitia-badge { display: flex; justify-content: space-between; align-items: center; background: white; border: 1px solid var(--color-border); padding: 10px 12px; border-radius: var(--radius-md); box-shadow: 0 1px 2px rgba(0,0,0,0.02);}
    .panitia-info-mini { display: flex; flex-direction: column; overflow: hidden; padding-right: 12px;}
    .p-name { font-weight: 700; color: var(--color-text-dark); font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .p-email { font-weight: 500; color: var(--color-text-light); font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .btn-revoke-mini { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; width: 32px; height: 32px; border-radius: 6px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; flex-shrink: 0;}
    .btn-revoke-mini:hover { background: #ef4444; color: white; }
    .no-panitia { font-size: 0.9rem; color: var(--color-text-light); font-weight: 500; font-style: italic;}

    /* Action Blocks */
    .list-action-block, .req-actions { border-top: 1px solid var(--color-border); padding-top: 20px;}
    .mb-12 { margin-bottom: 12px; } .mb-8 { margin-bottom: 8px;} .mb-16 { margin-bottom: 16px; }
    .w-100 { width: 100%; }

    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.95rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; font-family: inherit;}
    .btn-primary { background-color: var(--color-primary); color: white; } .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .btn-secondary:hover { background-color: var(--color-bg-body); transform: translateY(-2px);}
    .btn-outline { background-color: transparent; color: var(--color-primary); border-color: var(--color-primary); } .btn-outline:hover { background-color: #eff6ff; }
    .btn-danger { background-color: #dc2626; color: white; } .btn-danger:hover { background-color: #991b1b; }
    .btn-danger-ghost { background: transparent; color: #dc2626; border-color: #fecaca; } .btn-danger-ghost:hover { background: #fef2f2; border-color: #ef4444;}
    .btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none;}

    /* Status Pills */
    .status-pill { font-size: 0.8rem; font-weight: 800; padding: 6px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid transparent;}
    .badge-warning { background: #fefce8; color: #a16207; border-color: #fef08a;}
    .badge-success { background: #dcfce7; color: #15803d; border-color: #bbf7d0;}
    .badge-neutral { background: var(--color-bg-body); color: var(--color-text-medium); border-color: var(--color-border);}

    /* Empty State */
    .empty-state { text-align: center; padding: 80px 20px; color: var(--color-text-light); }
    .empty-icon-bg { background: var(--color-bg-body); width: 96px; height: 96px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; color: var(--color-border); }
    .empty-state p { font-size: 1.1rem; font-weight: 600; margin: 0;}

    /* Modals & Live Search */
    .modal-overlay { position: fixed; inset: 0; background-color: rgba(15, 23, 42, 0.7); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px; animation: fadeIn 0.2s ease-out;}
    .modal-content { background: white; padding: 32px; border-radius: var(--radius-lg); width: 100%; max-width: 500px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; overflow-y: auto;}
    .modal-header-with-close { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; border-bottom: 1px solid var(--color-border); padding-bottom: 16px;}
    .modal-title { margin: 0; font-size: 1.4rem; font-weight: 800; display: flex; align-items: center; gap: 10px;}
    .text-primary { color: var(--color-primary); } .text-danger { color: #dc2626; }
    .modal-message { color: var(--color-text-medium); line-height: 1.6; font-size: 1rem; margin-bottom: 24px;}
    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px;}
    .btn-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;} .btn-icon-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}

    .confirm-text-box { background: #fef2f2; border: 1px solid #fecaca; padding: 16px; border-radius: var(--radius-md); margin-bottom: 24px;}
    .confirm-text-box .label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 8px;}
    .confirm-text-box input { width: 100%; padding: 12px; border-radius: 6px; border: 1px solid #fca5a5; outline: none; font-family: inherit;}
    .confirm-text-box input:focus { border-color: #ef4444; box-shadow: 0 0 0 3px rgba(239,68,68,0.1);}

    /* User Search Panel */
    .user-search-panel { background: var(--color-bg-body); border-radius: var(--radius-md); padding: 20px; border: 1px dashed var(--color-border);}
    .search-results-wrapper { background: white; border: 1px solid var(--color-border); border-radius: var(--radius-md); max-height: 240px; overflow-y: auto; box-shadow: var(--shadow-sm);}
    .user-result-row { display: flex; align-items: center; gap: 16px; padding: 16px; border-bottom: 1px solid var(--color-border); cursor: pointer; transition: 0.2s;}
    .user-result-row:hover { background: #eff6ff; }
    .user-result-row:last-child { border-bottom: none;}
    .u-avatar { width: 44px; height: 44px; background: #e2e8f0; color: #475569; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.2rem;}
    .u-name { margin: 0 0 4px; font-weight: 800; color: var(--color-text-dark); font-size: 1.05rem;}
    .u-email { margin: 0; color: var(--color-text-light); font-size: 0.85rem;}
    .u-role { font-size: 0.7rem; padding: 4px 10px; border-radius: 20px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;}
    .bg-red { background: #fee2e2; color: #dc2626;} .bg-blue { background: #dbeafe; color: #1d4ed8;}
    
    .selected-user-card { display: flex; align-items: center; justify-content: space-between; background: #dcfce7; border: 2px solid #34d399; padding: 20px; border-radius: var(--radius-md); }
    .btn-cancel-selection { background: white; border: 1px solid #fca5a5; color: #ef4444; width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; flex-shrink: 0;}
    .btn-cancel-selection:hover { background: #fee2e2; border-color: #ef4444; }

    /* Utilities */
    .toast-notification { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: var(--color-primary); color: white; padding: 16px 28px; border-radius: var(--radius-md); font-weight: 600; box-shadow: var(--shadow-lg); z-index: 4000; display: flex; align-items: center; gap: 12px; animation: slideUp 0.3s ease; font-size: 1rem;}
    .loading-text { text-align: center; padding: 60px; color: var(--color-text-medium); display: flex; align-items: center; justify-content: center; gap: 12px; font-weight: 600;}
    
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideUp { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

    /* Scrollbars */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

    @media (min-width: 768px) {
        .master-voting-wrapper { padding: 40px; }
    }
    /* Kartu dua kolom (info + aksi) baru dari 960px; di tablet 768-959px aksi ditaruh di bawah supaya info tidak terjepit lebar 260px. */
    @media (min-width: 960px) {
        .list-card, .request-card { flex-direction: row; align-items: stretch; padding: 32px; }
        .list-action-block, .req-actions { flex-direction: column; justify-content: center; padding-top: 0; border-top: none; border-left: 2px dashed var(--color-border); padding-left: 32px; margin-left: 12px; width: 260px; flex-shrink: 0; display: flex;}
        .list-action-block .btn, .req-actions .btn { margin-bottom: 0; }
        .list-action-block > * + *, .req-actions > * + * { margin-top: 12px; }
    }
    /* Tumpuk aksi sebagai grid rapi (bukan tombol bertumpuk dengan teks terbelah) di bawah 960px. */
    @media (max-width: 959px) {
        .list-action-block, .req-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 10px; }
        .list-action-block .btn, .req-actions .btn { margin-bottom: 0; min-height: 44px; }
    }

    /* Tablet kecil & HP */
    @media (max-width: 767px) {
        .master-voting-wrapper { padding: 4px 0 16px; background-color: transparent; min-height: 0; }
        .master-header { margin-bottom: 20px; padding-bottom: 12px; }
        .master-title { font-size: clamp(1.3rem, 6vw, 1.7rem); line-height: 1.2; letter-spacing: 0; }
        .master-subtitle { font-size: 0.95rem; }
        .master-stats-grid { margin-bottom: 20px; }
        .master-tabs { scrollbar-width: none; overscroll-behavior-x: contain;
            /* penanda gulir: bayangan di tepi yang masih tersembunyi (teknik background-attachment local/scroll) */
            background:
                linear-gradient(to right, var(--color-bg-body) 30%, rgba(241,245,249,0)) left center / 28px 100% no-repeat local,
                linear-gradient(to left, var(--color-bg-body) 30%, rgba(241,245,249,0)) right center / 28px 100% no-repeat local,
                radial-gradient(farthest-side at 0 50%, rgba(15,23,42,0.22), rgba(15,23,42,0)) left center / 12px 100% no-repeat scroll,
                radial-gradient(farthest-side at 100% 50%, rgba(15,23,42,0.22), rgba(15,23,42,0)) right center / 12px 100% no-repeat scroll,
                var(--color-bg-body); }
        .master-tabs::-webkit-scrollbar { display: none; }
        .tab-item { flex: 0 0 auto; min-height: 48px; padding: 12px 16px; font-size: 0.85rem; letter-spacing: 0.3px; }
        .tab-counter { font-size: 0.75rem; padding: 2px 8px; margin-left: 6px; }
        .master-tab-content { padding: 14px; }
        .content-stack { gap: 14px; }
        .search-box-master { padding: 4px 14px; }
        .search-box-master input { min-height: 44px; font-size: 1rem; }
        .list-card, .request-card { padding: 14px; gap: 14px; }
        .item-title, .req-title { font-size: 1.15rem; }
        .item-organizer { margin-bottom: 12px; }
        .stats-mini-row { gap: 8px; margin-bottom: 14px; }
        .stat-mini { font-size: 0.85rem; padding: 6px 12px; }
        .panitia-section { padding: 10px; }
        .panitia-header { font-size: 0.8rem; }
        .btn-revoke-mini { width: 44px; height: 44px; }
        .list-action-block, .req-actions { padding-top: 14px; }
        .btn { padding: 10px 14px; min-height: 44px; text-align: center; }
        .status-pill { font-size: 0.75rem; padding: 5px 12px; }
        .empty-state { padding: 40px 12px; }
        .empty-icon-bg { width: 72px; height: 72px; }
        .empty-state p { font-size: 1rem; }
        .loading-text { padding: 36px 12px; }
        .modal-overlay { padding: 12px; }
        .modal-content { padding: 20px; max-height: 92vh; }
        .modal-title { font-size: 1.2rem; }
        .modal-header-with-close { padding-bottom: 12px; gap: 8px; }
        .btn-icon-close { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; margin: -8px -8px 0 0; flex-shrink: 0; }
        .modal-actions { flex-direction: column-reverse; margin-top: 20px !important; }
        .modal-actions .btn { width: 100%; }
        .user-search-panel { padding: 12px; }
        .user-result-row { gap: 12px; padding: 12px; flex-wrap: wrap; }
        .user-result-row > div:nth-child(2) { flex: 1 1 140px !important; }
        .u-role { font-size: 0.75rem; }
        .u-avatar { width: 40px; height: 40px; font-size: 1.05rem; }
        .selected-user-card { padding: 14px; gap: 10px; }
        .btn-cancel-selection { width: 44px; height: 44px; }
    }

    /* HP: kartu angka 2 kolom, ikon di atas teks supaya judul seperti "Antrean Pengajuan" tidak terjepit. */
    @media (max-width: 640px) {
        .master-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .stat-card { flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px; }
        .stat-icon-wrapper { width: 44px; height: 44px; }
        .stat-icon-wrapper svg { width: 24px; height: 24px; }
        .stat-title { font-size: 0.8rem; overflow-wrap: anywhere; }
        .stat-value { font-size: 1.6rem; margin-top: 2px; }
    }
`;
