// Gaya untuk PanitiaKelolaPemilih.jsx. Semua selektor disekop ke .manage-voters-wrapper (dan variabel warna dipasang di sana,
// bukan di :root) supaya tidak menimpa gaya halaman panitia lain.
export const cssStyles = `
    .manage-voters-wrapper {
        --color-primary: #1e3a8a; --color-primary-dark: #172554; --color-accent: #d97706;
        --color-text-dark: #0f172a; --color-text-medium: #334155; --color-text-light: #64748b;
        --color-bg-body: #f1f5f9; --color-border: #e2e8f0; --radius-md: 8px; --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05); --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        font-family: 'Inter', sans-serif; padding: 16px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark);
    }
    .manage-voters-wrapper * { box-sizing: border-box; }
    .manage-voters-wrapper .manage-voters-inner { max-width: 1600px; margin: 0 auto; }

    /* Penjaga akses */
    .manage-voters-wrapper .guard-container { background: white; padding: 48px 20px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .manage-voters-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800; }
    .manage-voters-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .manage-voters-wrapper .guard-container.warning { border-color: #fde047; }

    /* Header */
    .manage-voters-wrapper .page-header { display: flex; flex-direction: column; gap: 14px; margin-bottom: 20px; border-bottom: 2px solid var(--color-border); padding-bottom: 14px; }
    .manage-voters-wrapper .page-title { color: var(--color-primary-dark); font-size: 1.35rem; font-weight: 800; margin: 0; letter-spacing: -0.3px; text-transform: uppercase; overflow-wrap: anywhere; }
    .manage-voters-wrapper .page-subtitle { color: var(--color-text-medium); font-size: 0.95rem; margin: 4px 0 0 0; }
    .manage-voters-wrapper .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

    /* Tombol */
    .manage-voters-wrapper .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; min-height: 44px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; border: 1px solid transparent; transition: background-color 0.2s, border-color 0.2s; font-family: inherit; text-align: center; }
    .manage-voters-wrapper .btn-small { min-height: 40px; padding: 8px 12px; font-size: 0.82rem; }
    .manage-voters-wrapper .btn-block { width: 100%; }
    .manage-voters-wrapper .btn-primary { background-color: var(--color-primary); color: white; } .manage-voters-wrapper .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); }
    .manage-voters-wrapper .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: #cbd5e1; } .manage-voters-wrapper .btn-secondary:hover:not(:disabled) { background-color: var(--color-bg-body); }
    .manage-voters-wrapper .btn-danger { background-color: #dc2626; color: white; } .manage-voters-wrapper .btn-danger:hover:not(:disabled) { background-color: #b91c1c; }
    .manage-voters-wrapper .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .manage-voters-wrapper .btn-outline-primary { background-color: #eff6ff; color: var(--color-primary); border: 1px solid #bfdbfe; } .manage-voters-wrapper .btn-outline-primary:hover:not(:disabled) { background-color: #dbeafe; border-color: #93c5fd; }
    .manage-voters-wrapper .btn-outline-danger { background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; } .manage-voters-wrapper .btn-outline-danger:hover:not(:disabled) { background-color: #fee2e2; border-color: #fca5a5; }
    .manage-voters-wrapper .btn-action-icon { width: 44px; height: 44px; border-radius: 8px; cursor: pointer; border: 1px solid; display: flex; align-items: center; justify-content: center; background: white; transition: background-color 0.2s; flex-shrink: 0; padding: 0; }
    .manage-voters-wrapper .btn-action-icon.success { color: #16a34a; border-color: #86efac; } .manage-voters-wrapper .btn-action-icon.success:hover:not(:disabled) { background-color: #dcfce7; }
    .manage-voters-wrapper .btn-action-icon.danger { color: #dc2626; border-color: #fca5a5; } .manage-voters-wrapper .btn-action-icon.danger:hover:not(:disabled) { background-color: #fef2f2; }
    .manage-voters-wrapper .btn-action-icon:disabled { background-color: var(--color-bg-body); color: var(--color-text-light); border-color: var(--color-border); cursor: not-allowed; }
    .manage-voters-wrapper .button-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; flex-shrink: 0; }
    .manage-voters-wrapper .button-icon-close:hover:not(:disabled) { background: var(--color-bg-body); color: var(--color-text-dark); }
    .manage-voters-wrapper button:focus-visible, .manage-voters-wrapper select:focus-visible, .manage-voters-wrapper summary:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }

    /* Banner */
    .manage-voters-wrapper .banner { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: var(--radius-md); margin-bottom: 12px; font-size: 0.9rem; line-height: 1.5; border: 1px solid; }
    .manage-voters-wrapper .banner > svg { flex-shrink: 0; margin-top: 2px; }
    .manage-voters-wrapper .banner-body { flex: 1; min-width: 0; }
    .manage-voters-wrapper .banner-info { background: #eff6ff; border-color: #bfdbfe; color: #1e40af; }
    .manage-voters-wrapper .banner-warn { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
    .manage-voters-wrapper .banner-danger { background: #fef2f2; border-color: #fca5a5; color: #991b1b; }
    .manage-voters-wrapper .banner-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
    .manage-voters-wrapper .banner code { background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-size: 0.85em; }
    .manage-voters-wrapper .plain-list { margin: 8px 0 10px; padding-left: 20px; }
    .manage-voters-wrapper .plain-list li { margin-bottom: 4px; }
    .manage-voters-wrapper .dup-details { margin-top: 8px; }
    .manage-voters-wrapper .dup-details summary { cursor: pointer; font-weight: 700; min-height: 32px; display: flex; align-items: center; }

    /* Ringkasan */
    .manage-voters-wrapper .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
    .manage-voters-wrapper .stat-tile { background: white; border: 1px solid var(--color-border); border-left: 4px solid #94a3b8; border-radius: var(--radius-md); padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .manage-voters-wrapper .stat-tile.tile-green { border-left-color: #10b981; }
    .manage-voters-wrapper .stat-tile.tile-blue { border-left-color: #3b82f6; }
    .manage-voters-wrapper .stat-tile.tile-amber { border-left-color: #f59e0b; background: #fffbeb; }
    .manage-voters-wrapper .stat-label { font-size: 0.72rem; font-weight: 700; color: var(--color-text-light); text-transform: uppercase; letter-spacing: 0.4px; }
    .manage-voters-wrapper .stat-number { font-size: 1.6rem; font-weight: 800; line-height: 1.15; color: var(--color-text-dark); }
    .manage-voters-wrapper .stat-sub { font-size: 0.78rem; color: var(--color-text-light); }
    .manage-voters-wrapper .prodi-panel { background: white; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 14px; }
    .manage-voters-wrapper .prodi-title { margin: 0 0 10px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.4px; color: var(--color-text-medium); }
    .manage-voters-wrapper .prodi-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 10px 24px; }
    .manage-voters-wrapper .prodi-line { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 0.85rem; margin-bottom: 4px; }
    .manage-voters-wrapper .prodi-name { font-weight: 700; overflow-wrap: anywhere; }
    .manage-voters-wrapper .prodi-count { color: var(--color-text-light); }
    .manage-voters-wrapper .bar-bg { height: 8px; background: #e2e8f0; border-radius: 8px; overflow: hidden; }
    .manage-voters-wrapper .bar-fill { height: 100%; background: #10b981; border-radius: 8px; }
    .manage-voters-wrapper .size-line { margin: 12px 0 0; font-size: 0.78rem; color: var(--color-text-light); }

    /* Tab HP */
    .manage-voters-wrapper .mobile-tabs { display: flex; gap: 6px; background: #e2e8f0; padding: 4px; border-radius: 10px; margin-bottom: 12px; }
    .manage-voters-wrapper .mobile-tabs button { flex: 1; min-height: 44px; border: none; background: transparent; border-radius: 8px; font-weight: 700; font-size: 0.9rem; color: var(--color-text-medium); cursor: pointer; font-family: inherit; }
    .manage-voters-wrapper .mobile-tabs button.on { background: white; color: var(--color-primary); box-shadow: var(--shadow-sm); }

    .manage-voters-wrapper .main-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }

    /* Kartu */
    .manage-voters-wrapper .card.split-card { background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
    .manage-voters-wrapper .card.split-card.mobile-hidden { display: none; }
    .manage-voters-wrapper .card.highlight-card { border-left: 4px solid var(--color-primary); }
    .manage-voters-wrapper .card-header-sticky { padding: 16px; border-bottom: 1px solid var(--color-border); background: #ffffff; flex-shrink: 0; }
    .manage-voters-wrapper .highlight-header { background: #f8fafc; }
    .manage-voters-wrapper .card-title-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px; }
    .manage-voters-wrapper .card-title { margin: 0; color: var(--color-text-dark); font-size: 1rem; font-weight: 800; display: flex; align-items: center; gap: 8px; text-transform: uppercase; }
    .manage-voters-wrapper .text-primary { color: var(--color-primary); }
    .manage-voters-wrapper .tool-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .manage-voters-wrapper .result-line { margin: 0 0 10px; font-size: 0.8rem; color: var(--color-text-light); font-weight: 600; }

    /* Filter */
    .manage-voters-wrapper .filter-container { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
    .manage-voters-wrapper .filter-row-small { display: flex; flex-direction: column; gap: 10px; }
    .manage-voters-wrapper .input-with-icon { position: relative; width: 100%; min-width: 0; }
    .manage-voters-wrapper .icon-input { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); pointer-events: none; }
    .manage-voters-wrapper .form-input { width: 100%; min-height: 44px; padding: 10px 12px 10px 38px; border-radius: var(--radius-md); border: 1px solid #cbd5e1; font-size: 0.9rem; font-family: inherit; color: var(--color-text-dark); background: #ffffff; text-overflow: ellipsis; }
    .manage-voters-wrapper .form-input.plain { padding-left: 12px; }
    .manage-voters-wrapper .form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.15); }
    .manage-voters-wrapper .chip-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .manage-voters-wrapper .chip-row .status-select { width: auto; flex: 1 1 160px; }
    .manage-voters-wrapper .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 8px 12px; border-radius: 999px; border: 1px solid #cbd5e1; background: white; color: var(--color-text-medium); font-weight: 700; font-size: 0.82rem; cursor: pointer; font-family: inherit; }
    .manage-voters-wrapper .chip:hover { background: var(--color-bg-body); }
    .manage-voters-wrapper .chip.chip-on { background: #fffbeb; border-color: #f59e0b; color: #92400e; }
    .manage-voters-wrapper .chip.chip-clear { border-style: dashed; }

    /* Daftar pemilih */
    .manage-voters-wrapper .voter-list { padding: 8px 12px; flex-grow: 1; overflow-y: auto; background-color: #ffffff; max-height: 70vh; min-height: 220px; }
    .manage-voters-wrapper .voter-item { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; border-bottom: 1px dashed var(--color-border); border-radius: 6px; }
    .manage-voters-wrapper .voter-item:hover { background-color: #f8fafc; }
    .manage-voters-wrapper .voter-item.in-dpt { background-color: #f8fafc; margin-bottom: 4px; border: 1px solid var(--color-border); }
    .manage-voters-wrapper .voter-item.in-dpt:hover { border-color: #cbd5e1; background-color: #ffffff; }
    .manage-voters-wrapper .voter-info-block { flex: 1 1 auto; min-width: 0; }
    .manage-voters-wrapper .voter-name { margin: 0 0 3px; font-weight: 700; color: var(--color-text-dark); font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .manage-voters-wrapper .voter-detail { margin: 0 0 2px; font-size: 0.8rem; color: var(--color-text-medium); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .manage-voters-wrapper .voter-email { margin: 0 0 4px; font-size: 0.76rem; color: var(--color-text-light); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .manage-voters-wrapper .dot { color: #94a3b8; }
    .manage-voters-wrapper .prodi-tag { background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #475569; font-weight: 600; }
    .manage-voters-wrapper .angkatan-tag { background: #eff6ff; padding: 2px 6px; border-radius: 4px; color: #1e40af; font-weight: 600; }
    .manage-voters-wrapper .badge-row { display: inline-flex; flex-wrap: wrap; gap: 4px; margin-right: 4px; }
    .manage-voters-wrapper .badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; border: 1px solid transparent; }
    .manage-voters-wrapper .badge-ok { background: #dcfce7; color: #166534; border-color: #86efac; }
    .manage-voters-wrapper .badge-muted { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
    .manage-voters-wrapper .badge-warn { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
    .manage-voters-wrapper .badge-danger { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
    .manage-voters-wrapper .muted { color: var(--color-text-light); font-weight: 500; }

    .manage-voters-wrapper .empty-state { text-align: center; color: var(--color-text-light); padding: 40px 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .manage-voters-wrapper .empty-state svg { color: #cbd5e1; margin-bottom: 12px; }
    .manage-voters-wrapper .empty-state p { font-size: 0.95rem; font-weight: 600; margin: 0; }

    /* Paginasi */
    .manage-voters-wrapper .pagination { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 12px; background: #f8fafc; border-top: 1px solid var(--color-border); flex-shrink: 0; }
    .manage-voters-wrapper .btn-page { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 44px; min-height: 44px; padding: 8px 10px; background-color: white; color: var(--color-text-dark); border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem; font-family: inherit; }
    .manage-voters-wrapper .btn-page:hover:not(:disabled) { background-color: var(--color-bg-body); }
    .manage-voters-wrapper .btn-page:disabled { background-color: transparent; color: #94a3b8; border-color: transparent; cursor: not-allowed; }
    .manage-voters-wrapper .page-info { font-size: 0.82rem; color: var(--color-text-medium); font-weight: 600; text-align: center; }
    .manage-voters-wrapper .page-label { display: none; }

    /* Dialog */
    .manage-voters-wrapper .modal-overlay { position: fixed; inset: 0; background-color: rgba(15, 23, 42, 0.6); display: flex; align-items: center; justify-content: center; z-index: 3000; padding: 12px; }
    .manage-voters-wrapper .modal-content { background-color: white; padding: 20px; border-radius: var(--radius-lg); width: 100%; max-width: 560px; max-height: 92vh; overflow-y: auto; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
    .manage-voters-wrapper .modal-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 12px; }
    .manage-voters-wrapper .modal-title { margin: 0; color: var(--color-text-dark); font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    .manage-voters-wrapper .text-danger { color: #dc2626 !important; }
    .manage-voters-wrapper .modal-message { margin: 0 0 12px 0; color: var(--color-text-medium); line-height: 1.6; font-size: 0.95rem; }
    .manage-voters-wrapper .modal-actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin-top: 16px; }
    .manage-voters-wrapper .dialog-note { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 0.88rem; line-height: 1.5; margin-bottom: 10px; color: var(--color-text-medium); }
    .manage-voters-wrapper .dialog-note.note-warn { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
    .manage-voters-wrapper .dialog-note.note-danger { background: #fef2f2; border-color: #fca5a5; color: #991b1b; }
    .manage-voters-wrapper .dialog-error { display: flex; gap: 8px; align-items: flex-start; background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; border-radius: 8px; padding: 10px 12px; font-size: 0.88rem; margin-top: 12px; }
    .manage-voters-wrapper .dialog-error svg { flex-shrink: 0; margin-top: 2px; }
    .manage-voters-wrapper .issue-list { list-style: none; margin: 8px 0; padding: 0; display: flex; flex-direction: column; gap: 8px; max-height: 220px; overflow-y: auto; }
    .manage-voters-wrapper .issue-list li { background: rgba(255,255,255,0.7); border-radius: 6px; padding: 6px 8px; font-size: 0.85rem; }
    .manage-voters-wrapper .dup-line { font-size: 0.8rem; margin-top: 4px; }
    .manage-voters-wrapper .check-line { display: flex; gap: 10px; align-items: center; min-height: 44px; font-weight: 700; cursor: pointer; }
    .manage-voters-wrapper .check-line input { width: 20px; height: 20px; flex-shrink: 0; }
    .manage-voters-wrapper .typed-confirm { margin-top: 12px; }
    .manage-voters-wrapper .typed-confirm label { display: block; font-size: 0.88rem; margin-bottom: 6px; color: var(--color-text-medium); }
    .manage-voters-wrapper .email-box { width: 100%; font-family: monospace; font-size: 0.8rem; resize: vertical; }

    /* Skeleton & animasi */
    .manage-voters-wrapper .skeleton-item { padding: 16px; border-bottom: 1px dashed var(--color-border); }
    .manage-voters-wrapper .skeleton-line { background-color: var(--color-border); border-radius: 4px; animation: dpt-pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .manage-voters-wrapper .skeleton-line.title { height: 16px; width: 50%; margin-bottom: 10px; }
    .manage-voters-wrapper .skeleton-line.subtitle { height: 12px; width: 30%; }
    .manage-voters-wrapper .animate-spin { animation: dpt-spin 1s linear infinite; }
    .manage-voters-wrapper .page-bottom-space { height: 32px; }
    @keyframes dpt-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes dpt-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    @media (prefers-reduced-motion: reduce) {
        .manage-voters-wrapper .skeleton-line { animation: none; }
    }

    .manage-voters-wrapper .voter-list::-webkit-scrollbar { width: 6px; }
    .manage-voters-wrapper .voter-list::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }

    /* Anak flex/grid boleh menyusut dan teks panjang membungkus (tidak melebarkan halaman). */
    .manage-voters-wrapper { min-width: 0; max-width: 100%; }
    .manage-voters-wrapper .banner > span, .manage-voters-wrapper .banner-body { min-width: 0; overflow-wrap: anywhere; }
    .manage-voters-wrapper .page-header > *, .manage-voters-wrapper .card-title-row > *, .manage-voters-wrapper .modal-head > * { min-width: 0; }
    .manage-voters-wrapper .page-subtitle, .manage-voters-wrapper .modal-title, .manage-voters-wrapper .modal-message, .manage-voters-wrapper .dialog-note { overflow-wrap: anywhere; }
    .manage-voters-wrapper .stat-label { font-size: 0.75rem; }
    .manage-voters-wrapper .badge { font-size: 0.75rem; }
    .manage-voters-wrapper .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .manage-voters-wrapper .prodi-list { grid-template-columns: minmax(0, 1fr); }
    .manage-voters-wrapper .email-box { max-width: 100%; }

    /* HP: bantalan tipis (admin-content sudah memberi jarak), isian 16px agar iOS tidak memperbesar, tab bisa digulir bila label panjang. */
    @media (max-width: 640px) {
        .manage-voters-wrapper { padding: 4px 0 16px; background-color: transparent; min-height: 0; }
        .manage-voters-wrapper .page-title { font-size: clamp(1.15rem, 5.2vw, 1.35rem); line-height: 1.25; letter-spacing: 0; }
        .manage-voters-wrapper .header-actions .btn { flex: 1 1 100%; }
        .manage-voters-wrapper .card-header-sticky { padding: 14px; }
        .manage-voters-wrapper .voter-list { padding: 6px 10px; }
        .manage-voters-wrapper .voter-item { padding: 10px; }
        .manage-voters-wrapper .form-input { font-size: 1rem; }
        .manage-voters-wrapper .button-icon-close { width: 44px; height: 44px; }
        .manage-voters-wrapper .modal-content { padding: 16px; }
        .manage-voters-wrapper .modal-actions { flex-direction: column-reverse; }
        .manage-voters-wrapper .modal-actions .btn { width: 100%; }
        .manage-voters-wrapper .banner-actions .btn { flex: 1 1 100%; }
        .manage-voters-wrapper .guard-container { padding: 32px 16px; margin: 16px auto; }
    }

    @media (max-width: 479px) {
        .manage-voters-wrapper .summary-grid .stat-tile:last-child:nth-child(odd) { grid-column: 1 / -1; }
    }

    @media (min-width: 480px) {
        .manage-voters-wrapper .filter-row-small { flex-direction: row; }
        .manage-voters-wrapper .summary-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .manage-voters-wrapper .page-label { display: inline; }
    }
    @media (min-width: 768px) {
        .manage-voters-wrapper { padding: 24px; }
        .manage-voters-wrapper .page-title { font-size: 1.7rem; }
        .manage-voters-wrapper .card-header-sticky { padding: 20px; }
        .manage-voters-wrapper .voter-list { padding: 8px 20px; }
        .manage-voters-wrapper .prodi-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .manage-voters-wrapper .modal-content { padding: 28px; }
    }
    @media (min-width: 1024px) {
        .manage-voters-wrapper .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .manage-voters-wrapper .summary-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
        .manage-voters-wrapper .mobile-tabs { display: none; }
        .manage-voters-wrapper .main-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
        .manage-voters-wrapper .card.split-card.mobile-hidden { display: flex; }
        .manage-voters-wrapper .card.split-card { height: min(80vh, 900px); min-height: 560px; }
        .manage-voters-wrapper .voter-list { max-height: none; min-height: 0; }
    }
    @media (max-width: 1023.98px) {
        .manage-voters-wrapper .mobile-tabs { display: flex; }
    }
`;
