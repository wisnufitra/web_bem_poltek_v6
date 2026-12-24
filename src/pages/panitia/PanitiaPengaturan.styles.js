// Gaya untuk PanitiaPengaturan.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    /* ... (Semua CSS sudah diselaraskan menjadi skema biru institusi) ... */
    .pengaturan-page-wrapper { font-family: 'Inter', sans-serif; padding: 20px 16px; box-sizing: border-box; min-width: 0; max-width: 100%; }
    .pengaturan-page-wrapper * { box-sizing: border-box; }
    /* Akar pemotongan di HP: kolom grid "1fr" tidak bisa lebih sempit dari isi terlebarnya (input tanggal, tabel), jadi seluruh kartu melebar melewati layar. */
    .pengaturan-page-wrapper .settings-grid > *, .pengaturan-page-wrapper .layout-2-col > *, .pengaturan-page-wrapper .date-grid > *, .pengaturan-page-wrapper .input-with-button > *,
    .pengaturan-page-wrapper .card-header-flex > *, .pengaturan-page-wrapper .status-display > * { min-width: 0; }
    .pengaturan-page-wrapper .page-title, .pengaturan-page-wrapper .page-subtitle, .pengaturan-page-wrapper .card-title, .pengaturan-page-wrapper .sub-heading, .pengaturan-page-wrapper .card-subtitle,
    .pengaturan-page-wrapper .card-subtitle-dynamic, .pengaturan-page-wrapper .label, .pengaturan-page-wrapper .toggle-label, .pengaturan-page-wrapper .locked-banner span, .pengaturan-page-wrapper .modal-message,
    .pengaturan-page-wrapper .modal-title, .pengaturan-page-wrapper .current-announcement p { overflow-wrap: anywhere; }
    .pengaturan-page-wrapper .card-title svg, .pengaturan-page-wrapper .sub-heading svg, .pengaturan-page-wrapper .locked-banner > svg { flex-shrink: 0; }
    .pengaturan-page-wrapper .date-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .pengaturan-page-wrapper .date-grid .input { min-width: 0; }
    .pengaturan-page-wrapper .petugas-row { display: flex; gap: 12px; margin-bottom: 12px; }
    .pengaturan-page-wrapper .petugas-row .petugas-role { flex: 0 0 130px; width: 130px; }
    .pengaturan-page-wrapper .kolom-petugas { background-color: #f8fafc; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; min-width: 0; }
    .pengaturan-page-wrapper .jumlah-bilik-row { display: flex; align-items: center; gap: 12px; }
    
    .pengaturan-page-wrapper .guard-container { background: white; padding: 60px 20px; text-align: center; border-radius: 12px; border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); }
    .pengaturan-page-wrapper .guard-container h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
    .pengaturan-page-wrapper .guard-container p { color: #64748b; margin-bottom: 24px; }
    .pengaturan-page-wrapper .guard-container.warning { border-color: #fde047; }
    .pengaturan-page-wrapper .guard-instruction { background: #fef9c3; color: #a16207; padding: 16px; border-radius: 8px; font-size: 0.95rem; border: 1px solid #fef08a; text-align: left; line-height: 1.6; }

    .pengaturan-page-wrapper .page-header { margin-bottom: 32px; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px;}
    .pengaturan-page-wrapper .page-title { color: #1e3a8a; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .pengaturan-page-wrapper .page-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }
    .pengaturan-page-wrapper .settings-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }

    .pengaturan-page-wrapper .locked-banner { display: flex; align-items: center; gap: 12px; background-color: #fef2f2; border: 1px solid #fca5a5; color: #b91c1c; padding: 16px 20px; border-radius: 10px; font-weight: 700; font-size: 0.95rem; margin-bottom: 24px; }
    .pengaturan-page-wrapper .input:disabled, .pengaturan-page-wrapper .input:disabled::placeholder { background-color: #f1f5f9; color: #64748b; cursor: not-allowed; }
    .pengaturan-page-wrapper .button:disabled, .pengaturan-page-wrapper .button-text-danger:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }
    .pengaturan-page-wrapper .switch input:disabled + .slider { opacity: 0.5; cursor: not-allowed; }

    .pengaturan-page-wrapper .card { background-color: #ffffff; padding: 28px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .pengaturan-page-wrapper .card-highlight { border-left: 4px solid #1e3a8a; }
    .pengaturan-page-wrapper .card-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;}
    .pengaturan-page-wrapper .card-title { margin: 0; color: #1e293b; font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 10px; text-transform: uppercase; }
    .pengaturan-page-wrapper .card-subtitle { margin: 0 0 20px 0; color: #64748b; font-size: 0.95rem; }
    .pengaturan-page-wrapper .card-subtitle-dynamic { margin-bottom: 16px; color: #94a3b8; font-size: 0.95rem; }
    
    .pengaturan-page-wrapper .label { display: block; margin: 0 0 8px 0; font-size: 0.85rem; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .input { width: 100%; padding: 12px 16px; border-radius: 8px; border: 1px solid #cbd5e0; font-size: 1rem; background-color: white; outline: none; margin-bottom: 16px; transition: border-color 0.2s; font-family: inherit;}
    .pengaturan-page-wrapper .input:focus { border-color: #1e3a8a; box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);}
    .pengaturan-page-wrapper .input-small { max-width: 140px; }
    .pengaturan-page-wrapper .input-readonly { background-color: #f8fafc; color: #475569; margin-bottom: 0; cursor: default;}
    .pengaturan-page-wrapper .textarea-normal { resize: vertical; min-height: 100px; }
    .pengaturan-page-wrapper .mt-16 { margin-top: 16px; }
    .pengaturan-page-wrapper .mt-4 { margin-top: 4px; }
    .pengaturan-page-wrapper .mb-16 { margin-bottom: 16px; }
    .pengaturan-page-wrapper .mb-24 { margin-bottom: 24px; }
    .pengaturan-page-wrapper .m-0 { margin: 0 !important; }

    .pengaturan-page-wrapper .button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.95rem; border: 1px solid transparent; transition: all 0.2s; }
    .pengaturan-page-wrapper .button-primary { background-color: #1e3a8a; color: white; width: 100%; } .pengaturan-page-wrapper .button-primary:hover:not(:disabled) { background-color: #172554; transform: translateY(-1px);}
    .pengaturan-page-wrapper .button-secondary { background-color: white; color: #475569; border: 1px solid #cbd5e1; } .pengaturan-page-wrapper .button-secondary:hover { background-color: #f8fafc; border-color: #94a3b8; }
    .pengaturan-page-wrapper .button-disabled { background-color: #cbd5e1; color: #f8fafc; cursor: not-allowed; box-shadow: none; }
    
    .pengaturan-page-wrapper .button-icon { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 6px; border: 1px solid #e2e8f0; background-color: white; color: #64748b; cursor: pointer; transition: 0.2s; }
    .pengaturan-page-wrapper .button-icon:hover { background-color: #f1f5f9; color: #1e3a8a; border-color: #cbd5e1; }
    .pengaturan-page-wrapper .button-icon.danger:hover { background-color: #fef2f2; color: #ef4444; border-color: #fca5a5; }
    .pengaturan-page-wrapper .button-icon-square { display: flex; align-items: center; justify-content: center; width: 44px; padding: 0; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; color: #475569; cursor: pointer;}
    .pengaturan-page-wrapper .button-icon-square:hover { background: #e2e8f0; border-color: #94a3b8;}
    .pengaturan-page-wrapper .button-icon-close { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0;} .pengaturan-page-wrapper .button-icon-close:hover {color: #ef4444;}
    .pengaturan-page-wrapper .btn-invisible { background: none; border: none; cursor: pointer; padding: 4px; display: flex;} .pengaturan-page-wrapper .btn-invisible:hover {opacity: 0.7;}

    .pengaturan-page-wrapper .status-display { display: flex; justify-content: space-between; padding: 16px 20px; background-color: #f8fafc; border-radius: 8px; margin-bottom: 24px; align-items: center; border: 1px solid #e2e8f0;}
    .pengaturan-page-wrapper .status-badge { padding: 6px 14px; border-radius: 4px; color: white; font-weight: 700; font-size: 0.8rem; text-transform: uppercase; display: flex; align-items: center; gap: 8px; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .status-dot { width: 8px; height: 8px; border-radius: 50%; background-color: white; }
    .pengaturan-page-wrapper .status-berlangsung { background-color: #10b981;} 
    .pengaturan-page-wrapper .status-selesai { background-color: #ef4444;} 
    .pengaturan-page-wrapper .status-akan-datang { background-color: #d97706;}
    
    .pengaturan-page-wrapper .toggle-container { display: flex; justify-content: space-between; align-items: center; padding: 14px 20px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;}
    .pengaturan-page-wrapper .toggle-label { font-weight: 600; color: #1e293b; font-size: 0.95rem;}
    .pengaturan-page-wrapper .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
    .pengaturan-page-wrapper .switch input { opacity: 0; width: 0; height: 0; }
    .pengaturan-page-wrapper .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .3s; border-radius: 24px; }
    .pengaturan-page-wrapper .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.1);}
    .pengaturan-page-wrapper input:checked + .slider { background-color: #1e3a8a; } 
    .pengaturan-page-wrapper input:checked + .slider:before { transform: translateX(20px); }
    
    .pengaturan-page-wrapper .divider { border: 0; border-top: 1px dashed #cbd5e1; margin: 32px 0; }
    .pengaturan-page-wrapper .quick-links { display: flex; flex-direction: column; gap: 20px; }
    .pengaturan-page-wrapper .input-with-button { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
    .pengaturan-page-wrapper .sub-heading { font-size: 1.1rem; font-weight: 800; margin: 0 0 16px 0; display: flex; align-items: center; gap: 8px; color: #1e293b; text-transform: uppercase; }
    .pengaturan-page-wrapper .petugas-form-box { background: white; border: 1px solid #cbd5e1; padding: 20px; border-radius: 8px;}
    
    .pengaturan-page-wrapper .table-responsive { overflow-x: auto; background: white; border-radius: 8px; border: 1px solid #e2e8f0;}
    .pengaturan-page-wrapper .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .pengaturan-page-wrapper .data-table th { text-align: left; padding: 16px; border-bottom: 2px solid #e2e8f0; color: #64748b; font-weight: 700; background: #f8fafc; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .data-table td { padding: 16px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; color: #1e293b; }
    .pengaturan-page-wrapper .role-badge { display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;}
    .pengaturan-page-wrapper .role-badge.reg { background-color: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe;}
    .pengaturan-page-wrapper .role-badge.bil { background-color: #fce7f3; color: #9d174d; border: 1px solid #fbcfe8;}
    .pengaturan-page-wrapper .action-icons-row { display: flex; gap: 8px; }

    .pengaturan-page-wrapper .announcement-actions { margin-top: 24px; display: flex; flex-direction: column; gap: 16px; }
    .pengaturan-page-wrapper .current-announcement { background-color: #fefce8; border: 1px solid #fef08a; padding: 16px; border-radius: 8px; }
    .pengaturan-page-wrapper .current-announcement p { margin: 0; color: #a16207; font-size: 0.95rem; }
    .pengaturan-page-wrapper .button-text-danger { background: none; border: none; color: #ef4444; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; padding: 0; margin-top: 12px; font-size: 0.85rem; transition: 0.2s;}
    .pengaturan-page-wrapper .button-text-danger:hover { color: #b91c1c; }

    .pengaturan-page-wrapper .danger-zone { border: 2px solid #fca5a5; background: #fef2f2; } 
    .pengaturan-page-wrapper .danger-title { color: #b91c1c; }
    .pengaturan-page-wrapper .danger-actions { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
    .pengaturan-page-wrapper .button-warning { background-color: #d97706; color: white; } .pengaturan-page-wrapper .button-warning:hover { background-color: #b45309;}
    .pengaturan-page-wrapper .button-danger { background-color: transparent; color: #ef4444; border-color: #fca5a5; } .pengaturan-page-wrapper .button-danger:hover { background-color: #ef4444; color: white;}
    .pengaturan-page-wrapper .button-danger-solid { background-color: #dc2626; color: white; box-shadow: 0 4px 10px rgba(220, 38, 38, 0.3);} .pengaturan-page-wrapper .button-danger-solid:hover { background-color: #b91c1c;}
    
    .pengaturan-page-wrapper .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: #1e3a8a; color: white; padding: 14px 24px; border-radius: 8px; z-index: 3000; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); font-weight: 600;}
    
    .pengaturan-page-wrapper .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.7); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px;}
    .pengaturan-page-wrapper .modal-content { background-color: white; padding: 32px; border-radius: 12px; width: 100%; max-width: 500px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; overflow-y: auto;}
    .pengaturan-page-wrapper .modal-title { margin: 0 0 8px 0; color: #0f172a; font-size: 1.4rem; font-weight: 800; }
    .pengaturan-page-wrapper .modal-message { margin: 0 0 24px 0; color: #475569; line-height: 1.6; font-size: 0.95rem; }
    .pengaturan-page-wrapper .modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px; }

    @media (min-width: 768px) {
        .pengaturan-page-wrapper .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .pengaturan-page-wrapper .settings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pengaturan-page-wrapper .card-span-full { grid-column: 1 / -1; }
        .pengaturan-page-wrapper .button-primary { width: auto; align-self: flex-start; }
        .pengaturan-page-wrapper .announcement-actions { flex-direction: row-reverse; justify-content: space-between; align-items: flex-start; }
        .pengaturan-page-wrapper .danger-actions { flex-direction: row; }
        .pengaturan-page-wrapper .layout-2-col { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 32px; }
    }

    /* Satu kolom saat tablet sempit: dua kolom di dalam kartu setengah-lebar terlalu sesak untuk tabel & form petugas. */
    @media (min-width: 768px) and (max-width: 1023px) {
        .pengaturan-page-wrapper .layout-2-col { grid-template-columns: minmax(0, 1fr); gap: 24px; }
    }

    @media (max-width: 767px) {
        .pengaturan-page-wrapper .layout-2-col { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
    }

    /* HP: bantalan lebih tipis, tombol & saklar >= 44px, tabel petugas jadi kartu bertumpuk. */
    @media (max-width: 640px) {
        .pengaturan-page-wrapper { padding: 4px 0 16px; }
        .pengaturan-page-wrapper .page-header { margin-bottom: 20px; }
        .pengaturan-page-wrapper .page-title { font-size: clamp(1.3rem, 6vw, 1.6rem); line-height: 1.25; }
        .pengaturan-page-wrapper .page-subtitle { font-size: 0.95rem; }
        .pengaturan-page-wrapper .settings-grid { gap: 16px; }
        .pengaturan-page-wrapper .card { padding: 16px; }
        .pengaturan-page-wrapper .card-title { font-size: 1rem; align-items: flex-start; }
        .pengaturan-page-wrapper .card-title svg { margin-top: 2px; }
        .pengaturan-page-wrapper .card-header-flex { gap: 12px; }
        .pengaturan-page-wrapper .card-header-flex > .toggle-container { flex-shrink: 0; }
        .pengaturan-page-wrapper .locked-banner { padding: 12px 14px; align-items: flex-start; margin-bottom: 16px; }
        .pengaturan-page-wrapper .locked-banner .button { width: 100%; }
        .pengaturan-page-wrapper .button { min-height: 44px; }
        .pengaturan-page-wrapper .button-primary { width: 100%; }
        .pengaturan-page-wrapper .input { min-height: 44px; }
        .pengaturan-page-wrapper .date-grid { grid-template-columns: minmax(0, 1fr); gap: 0; }
        .pengaturan-page-wrapper .status-display { flex-wrap: wrap; gap: 8px 16px; padding: 14px 16px; margin-bottom: 20px; }
        .pengaturan-page-wrapper .status-display > div:last-child { text-align: left !important; }
        .pengaturan-page-wrapper .toggle-container { padding: 10px 14px; gap: 12px; min-height: 48px; }
        .pengaturan-page-wrapper .toggle-label { font-size: 0.95rem; }
        .pengaturan-page-wrapper .switch { flex-shrink: 0; }
        .pengaturan-page-wrapper .switch::after { content: ""; position: absolute; top: -12px; bottom: -12px; left: -8px; right: -8px; }
        .pengaturan-page-wrapper .divider { margin: 20px 0; }
        .pengaturan-page-wrapper .jumlah-bilik-row { flex-wrap: wrap; }
        .pengaturan-page-wrapper .input-small { max-width: 120px; }
        .pengaturan-page-wrapper .input-with-button { grid-template-columns: minmax(0, 1fr) 44px; }
        .pengaturan-page-wrapper .input-with-button .input { margin-bottom: 0; text-overflow: ellipsis; }
        .pengaturan-page-wrapper .button-icon-square { width: 44px; min-height: 44px; }
        .pengaturan-page-wrapper .kolom-petugas { padding: 14px; }
        .pengaturan-page-wrapper .petugas-form-box { padding: 14px; }
        .pengaturan-page-wrapper .petugas-row { flex-direction: column; gap: 8px; }
        .pengaturan-page-wrapper .petugas-row .petugas-role { flex: 0 0 auto; width: 100%; }
        .pengaturan-page-wrapper .button-icon { width: 44px; height: 44px; }
        .pengaturan-page-wrapper .button-icon-close { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; margin: -8px -8px 0 0; }
        .pengaturan-page-wrapper .button-text-danger { min-height: 44px; }
        .pengaturan-page-wrapper .announcement-actions { margin-top: 16px; }
        .pengaturan-page-wrapper .danger-actions { margin-top: 16px; }
        .pengaturan-page-wrapper .danger-actions > div:empty { display: none; }

        /* Tabel petugas -> kartu: akun & aksi sebaris, keterangan kredensial di bawahnya. */
        .pengaturan-page-wrapper .table-responsive { border: 0; background: transparent; overflow: visible; }
        .pengaturan-page-wrapper .data-table, .pengaturan-page-wrapper .data-table tbody { display: block; width: 100%; }
        .pengaturan-page-wrapper .data-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .pengaturan-page-wrapper .data-table tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px 12px; padding: 12px; margin-bottom: 10px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; }
        .pengaturan-page-wrapper .data-table td { display: block; padding: 0; border: 0; min-width: 0; overflow-wrap: anywhere; }
        .pengaturan-page-wrapper .data-table td:nth-child(1) { grid-column: 1; grid-row: 1; }
        .pengaturan-page-wrapper .data-table td:nth-child(2) { grid-column: 1 / -1; grid-row: 2; font-size: 0.85rem; }
        .pengaturan-page-wrapper .data-table td:nth-child(3) { grid-column: 2; grid-row: 1; }
        .pengaturan-page-wrapper .data-table td:only-child { grid-column: 1 / -1; grid-row: 1; }
        .pengaturan-page-wrapper .role-badge { font-size: 0.75rem; }

        .pengaturan-page-wrapper .modal-overlay { padding: 12px; }
        .pengaturan-page-wrapper .modal-content { padding: 20px; max-height: 92vh; }
        .pengaturan-page-wrapper .modal-title { font-size: 1.2rem; }
        .pengaturan-page-wrapper .modal-actions { flex-wrap: wrap; margin-top: 20px; }
        .pengaturan-page-wrapper .modal-actions .button { flex: 1 1 140px; }
    }
`;
