// Gaya untuk BilikSuara.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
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
    .bilik-page { font-family: 'Inter', sans-serif; background: var(--color-bg-body); position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 9999; overflow-y: auto; padding-top: 24px; padding-bottom: 120px; }
    .bilik-container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
    .bilik-header { padding: 20px 24px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; box-shadow: var(--shadow-sm); }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .secure-badge-box { width: 48px; height: 48px; background-color: #ecfdf5; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; border: 1px solid #a7f3d0;}
    .secure-text { font-size: 0.75rem; font-weight: 700; color: #059669; text-transform: uppercase; letter-spacing: 1px; display: flex; align-items: center; gap: 4px;}
    .bilik-title { color: var(--color-text-dark); font-size: 1.5rem; font-weight: 800; margin: 4px 0 0 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .header-right { display: flex; align-items: center; gap: 16px; }
    .kiosk-user-box { background: #f8fafc; border: 1px solid var(--color-border); padding: 10px 16px; border-radius: var(--radius-md); text-align: right;}
    .kiosk-label { font-size: 0.7rem; color: var(--color-text-light); font-weight: 700; letter-spacing: 0.5px; }
    .kiosk-name { color: var(--color-primary); font-weight: 800; font-size: 1.05rem; margin-top: 2px;}
    .timer-box { background-color: #ffffff; padding: 10px 16px; border-radius: var(--radius-md); border: 2px dashed #cbd5e1; display: flex; gap: 12px; font-weight: 600; color: var(--color-text-dark); }
    .timer-segment { display: flex; flex-direction: column; align-items: center; line-height: 1; min-width: 32px;}
    .timer-num { font-size: 1.3rem; color: var(--color-primary); font-weight: 800; font-variant-numeric: tabular-nums; }
    .timer-lbl { font-size: 0.65rem; color: var(--color-text-medium); text-transform: uppercase; margin-top: 4px; font-weight: 700; }
    .instruction-banner { background-color: #eff6ff; padding: 16px 24px; border-radius: var(--radius-md); border: 1px solid #bfdbfe; display: flex; align-items: center; gap: 12px; margin-bottom: 32px; border-left: 4px solid var(--color-primary);}
    .instruction-text { margin: 0; font-weight: 600; color: var(--color-primary-dark); font-size: 0.95rem;}
    .candidate-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
    .candidate-card { background-color: #ffffff; border: 2px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; cursor: pointer; transition: all 0.2s ease; position: relative; display: flex; flex-direction: column;}
    .candidate-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: #94a3b8; }
    .candidate-card.selected { border-color: var(--color-primary); background-color: #f8fafc; transform: translateY(-6px); box-shadow: 0 12px 20px -5px rgba(30, 58, 138, 0.15); }
    .check-indicator { position: absolute; top: 16px; right: 16px; width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--color-border); background: rgba(255,255,255,0.9); display: flex; align-items: center; justify-content: center; z-index: 10; transition: all 0.2s; backdrop-filter: blur(4px);}
    .selected .check-indicator { background-color: var(--color-primary); border-color: var(--color-primary); box-shadow: 0 4px 10px rgba(30, 58, 138, 0.3); }
    .img-wrapper { width: 100%; aspect-ratio: 3/4; background-color: #f1f5f9; border-bottom: 1px solid var(--color-border); display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative;}
    .candidate-img { width: 100%; height: 100%; object-fit: contain; padding: 12px;}
    .card-body { padding: 24px; display: flex; flex-direction: column; flex-grow: 1;}
    .candidate-num { display: inline-block; align-self: flex-start; background: #e0e7ff; color: var(--color-primary); padding: 4px 12px; border-radius: 4px; font-size: 0.75rem; font-weight: 800; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid #c7d2fe;}
    .candidate-name { margin: 0 0 20px; color: var(--color-text-dark); font-size: 1.35rem; font-weight: 800; line-height: 1.3; }
    .btn-outline { width: 100%; margin-top: auto; padding: 10px; background-color: transparent; color: var(--color-primary); border: 1px solid var(--color-primary); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; transition: 0.2s; }
    .btn-outline:hover { background-color: #eff6ff; }
    .abstain-wrapper { width: 100%; aspect-ratio: 3/4; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; border-bottom: 1px solid var(--color-border); }
    .abstain-box { width: 90px; height: 90px; border: 4px dashed #cbd5e1; border-radius: var(--radius-md); }
    .submit-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 20px 24px; background-color: rgba(255, 255, 255, 0.95); backdrop-filter: blur(12px); border-top: 1px solid var(--color-border); z-index: 50; box-shadow: 0 -4px 20px rgba(0,0,0,0.05); }
    .submit-container { max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;}
    .selection-info span { color: var(--color-text-medium); font-size: 0.85rem; display: block; margin-bottom: 4px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;}
    .selection-name { font-size: 1.25rem; font-weight: 800; color: var(--color-text-dark); }
    .selection-none { font-size: 1.25rem; font-weight: 700; color: var(--color-text-light); font-style: italic;}
    .btn-submit { display: inline-flex; align-items: center; gap: 10px; padding: 14px 32px; background-color: var(--color-primary); color: #fff; border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1.05rem; transition: all 0.2s; box-shadow: var(--shadow-sm); white-space: nowrap;}
    .btn-submit:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .btn-submit:disabled { background-color: var(--color-border); color: var(--color-text-light); cursor: not-allowed; box-shadow: none; }
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 10000; padding: 20px; }
    .modal-content { background-color: white; padding: 32px; border-radius: var(--radius-lg); max-width: 550px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 85vh; display: flex; flex-direction: column; }
    .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 1px solid var(--color-border); padding-bottom: 16px; }
    .modal-title-group { display: flex; align-items: center; gap: 16px; }
    .modal-avatar { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; border: 2px solid var(--color-border); background: var(--color-bg-body);}
    .modal-title { margin: 0; font-size: 1.35rem; color: var(--color-text-dark); font-weight: 800; }
    .modal-subtitle { font-size: 0.85rem; color: var(--color-text-medium); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .btn-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;}
    .btn-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}
    .modal-body-scroll { flex: 1; overflow-y: auto; padding: 20px; background-color: #f8fafc; border-radius: var(--radius-md); border: 1px solid var(--color-border); color: var(--color-text-medium); line-height: 1.7; font-size: 0.95rem; white-space: pre-wrap; }
    .confirm-box { margin: 24px 0; padding: 24px; background-color: #f8fafc; border-radius: var(--radius-md); border: 1px solid var(--color-border); text-align: center; }
    .confirm-img { width: 88px; height: 88px; border-radius: 12px; object-fit: cover; border: 4px solid white; box-shadow: var(--shadow-sm); margin-bottom: 16px; background: var(--color-bg-body);}
    .confirm-name { margin: 0; color: var(--color-text-dark); font-size: 1.6rem; font-weight: 800; }
    .modal-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 24px; }
    .btn-modal-primary { padding: 14px; background-color: var(--color-primary); color: #fff; border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1rem; transition: 0.2s;}
    .btn-modal-primary:hover { background-color: var(--color-primary-dark); }
    .btn-modal-secondary { padding: 14px; background-color: transparent; color: var(--color-text-medium); border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1rem; transition: 0.2s;}
    .btn-modal-secondary:hover { background-color: var(--color-bg-body); color: var(--color-text-dark);}
    .status-card { max-width: 500px; margin: 15vh auto; padding: 48px 32px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); text-align: center; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; align-items: center; border-top: 6px solid var(--color-primary);}
    .status-card.success { border-top-color: #10b981; }
    .status-card.error { border-top-color: #ef4444; }
    .status-icon-box { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 24px; }
    .status-icon-box.success { background-color: #dcfce7; color: #16a34a; }
    .status-icon-box.error { background-color: #fee2e2; color: #dc2626; }
    .status-title { color: var(--color-text-dark); margin: 0 0 12px; font-size: 2rem; font-weight: 800; }
    .status-message { color: var(--color-text-medium); font-size: 1.1rem; font-weight: 500; margin: 0;}
    .btn-action { text-decoration: none; display: inline-block; margin-top: 32px; padding: 14px 32px; background-color: var(--color-primary); color: #fff; border-radius: var(--radius-md); font-weight: 700; transition: 0.2s; border: none; cursor: pointer;}
    .btn-action:hover { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .error-alert { color: #b91c1c; background-color: #fef2f2; padding: 12px; border-radius: var(--radius-md); font-size: 0.9rem; margin-top: 16px; border: 1px solid #fecaca; }
    .loader { border: 4px solid var(--color-border); border-top: 4px solid var(--color-primary); border-radius: 50%; width: 48px; height: 48px; animation: spin 1s linear infinite; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
`;
