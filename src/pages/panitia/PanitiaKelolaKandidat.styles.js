// Gaya untuk PanitiaKelolaKandidat.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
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
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .panitia-wrapper { font-family: 'Inter', sans-serif; padding: 16px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark);}
    .panitia-wrapper * { box-sizing: border-box; }
    
    .panitia-container { max-width: 1200px; margin: 0 auto; }

    /* Security Guards */
    .panitia-wrapper .guard-container { background: white; padding: 60px 24px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .panitia-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800;}
    .panitia-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .panitia-wrapper .guard-container.warning { border-color: #fde047; }

    /* Headers */
    .page-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .page-title { color: var(--color-primary-dark); font-size: 1.5rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase; overflow-wrap: anywhere;}
    .page-subtitle { color: var(--color-text-medium); font-size: 1rem; margin: 4px 0 0 0; }
    .header-actions .btn { width: 100%; }

    /* Banner kunci */
    .locked-banner { display: flex; align-items: flex-start; gap: 12px; background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; padding: 12px 16px; border-radius: var(--radius-md); font-weight: 600; font-size: 0.92rem; line-height: 1.5; margin-bottom: 20px; }
    .locked-banner svg { flex-shrink: 0; margin-top: 2px; }
    .locked-banner.info { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
    .field-hint { margin: 6px 0 0; font-size: 0.8rem; color: var(--color-text-light); line-height: 1.5; }
    .field-hint.counter { text-align: right; }
    .sr-only-input { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    button:focus-visible, a:focus-visible, .form-input:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
    
    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px 20px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.95rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; font-family: inherit;}
    .btn-primary { background-color: var(--color-primary); color: white; } .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .btn-secondary:hover { background-color: var(--color-bg-body); transform: translateY(-2px);}
    .btn-danger { background-color: #dc2626; color: white; } .btn-danger:hover { background-color: #991b1b; }
    .btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; box-shadow: none;}
    .btn-fluid { width: 100%; }

    .btn-outline-primary { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px; background-color: transparent; color: var(--color-primary); border: 1px solid var(--color-primary); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; transition: 0.2s; }
    .btn-outline-primary:hover { background-color: #eff6ff; }

    .btn-action-text { background: none; border: none; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 8px 12px; font-size: 0.85rem; border-radius: 6px; transition: 0.2s; font-family: inherit;}
    .btn-action-text:disabled, .btn:disabled, .button-icon-close:disabled { opacity: 0.5; cursor: not-allowed; }
    .text-primary { color: var(--color-primary); } .btn-action-text.text-primary:hover { background-color: #eff6ff; }
    .text-danger { color: #dc2626; } .btn-action-text.text-danger:hover { background-color: #fef2f2; }
    .button-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; border-radius: 6px; transition: 0.2s;} .button-icon-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}

    /* Forms */
    .input-label { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: 0.85rem; color: var(--color-text-medium); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .form-input { width: 100%; box-sizing: border-box; padding: 12px 16px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; font-family: inherit; color: var(--color-text-dark); transition: 0.2s; background: #ffffff;}
    .form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.1); }
    .textarea-tall { min-height: 180px; resize: vertical; line-height: 1.6;}
    .input-number { text-align: center; }
    .mt-16 { margin-top: 16px; } .mb-16 { margin-bottom: 16px; } .mt-24 { margin-top: 24px; }
    .flex-3, .flex-1 { flex: none; min-width: 0; }
    
    /* Photo Upload Area */
    .photo-upload-container { display: flex; flex-direction: column; gap: 16px; background: var(--color-bg-body); border: 1px dashed var(--color-border); padding: 16px; border-radius: var(--radius-md); align-items: center;}
    .image-preview-wrapper { width: 140px; height: 186px; border-radius: 8px; overflow: hidden; border: 2px solid var(--color-border); background: white; box-shadow: var(--shadow-sm); flex-shrink: 0;}
    .image-preview { width: 100%; height: 100%; object-fit: cover; }
    .upload-actions { text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center;}
    .upload-info { margin: 0; font-size: 0.8rem; color: var(--color-text-light); line-height: 1.5; max-width: 300px;}

    /* Kandidat Grid & Cards */
    .kandidat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); gap: 20px; padding-bottom: 32px; }
    .kandidat-card { background-color: white; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); overflow: hidden; display: flex; flex-direction: column; position: relative; transition: 0.2s ease;}
    .kandidat-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    
    .card-image-wrapper { width: 100%; aspect-ratio: 3/4; background-color: var(--color-bg-body); border-bottom: 1px solid var(--color-border); overflow: hidden; display: flex; align-items: center; justify-content: center;}
    .card-image { width: 100%; height: 100%; object-fit: contain; padding: 16px;}
    
    .card-content { padding: 20px; display: flex; flex-direction: column; flex-grow: 1; }
    .card-title-lg { margin: 0 0 16px; font-size: 1.3rem; font-weight: 800; line-height: 1.3; color: var(--color-text-dark); text-align: center;}
    
    .nomor-badge { position: absolute; top: 16px; left: 16px; background-color: var(--color-primary); color: white; padding: 6px 12px; border-radius: 6px; font-weight: 800; z-index: 10; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: var(--shadow-md);}
    
    .card-action-row { display: flex; justify-content: space-between; border-top: 1px dashed var(--color-border); padding-top: 12px; margin-top: auto;}

    /* Empty State */
    .empty-state { text-align: center; padding: 60px 24px; background-color: white; border-radius: var(--radius-lg); border: 2px dashed var(--color-border); margin-top: 24px; display: flex; flex-direction: column; align-items: center; }
    .empty-state svg { color: var(--color-border); margin-bottom: 16px; }
    .empty-title { font-size: 1.25rem; font-weight: 800; color: var(--color-text-dark); margin: 0 0 8px 0; text-transform: uppercase;}
    .empty-state p { color: var(--color-text-medium); margin: 0;}

    /* Modals */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px; animation: fadeIn 0.2s;}
    .modal-content { background-color: white; padding: 20px; border-radius: var(--radius-lg); width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); display: flex; flex-direction: column; max-height: 92vh;}
    .modal-form-grid { display: flex; flex-direction: column; gap: 16px; }
    .modal-actions .btn { flex: 1 1 auto; }
    .modal-lg { max-width: 650px; } .modal-md { max-width: 500px; }
    
    .modal-header-with-close { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid var(--color-border); padding-bottom: 16px; margin-bottom: 24px; }
    .modal-title { margin: 0; font-size: 1.4rem; font-weight: 800; color: var(--color-text-dark); }
    .modal-subtitle { margin: 4px 0 0; font-size: 0.9rem; color: var(--color-text-medium); }
    .modal-message { margin: 0 0 24px; color: var(--color-text-medium); line-height: 1.6; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .border-top-actions { border-top: 1px solid var(--color-border); padding-top: 24px; margin-top: 24px;}
    
    .modal-body-scroll { overflow-y: auto; padding-right: 8px; flex-shrink: 1;}
    .visi-misi-content { background: var(--color-bg-body); padding: 20px; border-radius: var(--radius-md); border: 1px solid var(--color-border); max-height: 50vh; overflow-y: auto; white-space: pre-wrap; line-height: 1.7; font-size: 0.95rem; color: var(--color-text-medium);}
    
    /* Notifications */
    .toast-notification { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: var(--color-primary); color: white; padding: 14px 24px; border-radius: var(--radius-md); z-index: 3000; box-shadow: var(--shadow-lg); font-weight: 600; display: flex; align-items: center; gap: 10px; animation: slideUp 0.3s ease;}

    @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
    @keyframes slideUp { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }

    /* Scrollbar */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

    /* Anak flex/grid boleh menyusut; teks panjang (nama paslon, alasan kunci) membungkus, bukan melebar. */
    .panitia-wrapper { min-width: 0; max-width: 100%; }
    .panitia-container, .kandidat-card, .card-content, .modal-form-grid > *, .modal-header-with-close > div, .locked-banner > span { min-width: 0; }
    .card-title-lg, .modal-title, .modal-subtitle, .locked-banner span, .page-subtitle { overflow-wrap: anywhere; }
    .visi-misi-content { overflow-wrap: anywhere; }
    .card-image-wrapper { max-width: 100%; }

    /* HP: bantalan tipis (admin-content sudah memberi jarak), kolom isian >= 16px agar iOS tidak memperbesar, target sentuh >= 44px. */
    @media (max-width: 640px) {
        .panitia-wrapper { padding: 4px 0 16px; background-color: transparent; min-height: 0; }
        .page-header { margin-bottom: 20px; gap: 12px; }
        .page-title { font-size: clamp(1.25rem, 5.5vw, 1.5rem); line-height: 1.25; letter-spacing: 0; }
        .page-subtitle { font-size: 0.95rem; }
        .locked-banner { font-size: 0.9rem; padding: 12px; margin-bottom: 16px; }
        .kandidat-grid { gap: 16px; }
        .card-image-wrapper { aspect-ratio: 4/3; }
        .card-content { padding: 16px; }
        .card-title-lg { font-size: 1.15rem; margin-bottom: 12px; }
        .nomor-badge { top: 12px; left: 12px; font-size: 0.75rem; }
        .button-icon-close { width: 44px; height: 44px; margin: -8px -8px 0 0; }
        .modal-overlay { padding: 12px; }
        .modal-header-with-close { margin-bottom: 16px; padding-bottom: 12px; gap: 8px; }
        .modal-title { font-size: 1.2rem; }
        .form-input { font-size: 1rem; min-height: 44px; }
        .textarea-tall { min-height: 160px; }
        .modal-body-scroll { padding-right: 4px; }
        .modal-actions { flex-direction: column-reverse; }
        .modal-actions .btn { width: 100%; flex: 0 0 auto; }
        .border-top-actions { padding-top: 16px; margin-top: 16px; }
        .upload-actions .btn { width: 100%; }
        .empty-state { padding: 36px 16px; }
    }

    @media (min-width: 768px) {
        .panitia-wrapper { padding: 24px; }
        .page-title { font-size: 2rem; }
        .header-actions .btn { width: auto; }
        .modal-content { padding: 32px; }
        .modal-actions .btn { flex: 0 0 auto; }
        .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .modal-form-grid { flex-direction: row; gap: 20px; }
        .flex-3 { flex: 3; } .flex-1 { flex: 1; }
        .photo-upload-container { flex-direction: row; align-items: stretch; justify-content: flex-start;}
        .upload-actions { text-align: left; align-items: flex-start; justify-content: center;}
    }
`;
