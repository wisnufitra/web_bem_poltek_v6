// Gaya untuk AdminProfil.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

    .profile-page { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #f8fafc; min-height: calc(100vh - 88px); padding: 40px 20px; color: #0f172a; }
    .loading-page { height: 70vh; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #64748b; font-weight: 600; font-size: 1.1rem;}
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }

    .profile-container { max-width: 1100px; margin: 0 auto; }
    .page-header { margin-bottom: 32px; }
    .title { font-size: 2.2rem; font-weight: 800; margin: 0 0 8px 0; color: #0f172a; letter-spacing: -0.5px; }
    .subtitle { font-size: 1.05rem; color: #64748b; margin: 0; }

    /* GRID LAYOUT */
    .profile-grid { display: flex; flex-direction: column; gap: 32px; }
    @media (min-width: 900px) {
        .profile-grid { display: grid; grid-template-columns: 320px 1fr; align-items: start; gap: 40px; }
        .sticky-top { position: sticky; top: 110px; }
    }

    .mt-24 { margin-top: 24px; }

    /* ID CARD (LEFT COLUMN) */
    .id-card { background: white; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); text-align: center; transition: 0.3s; }
    .id-card:hover { box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); border-color: #cbd5e1; }
    .id-card-header { height: 120px; background: linear-gradient(135deg, #2563eb, #1e40af); }
    .id-card-body { padding: 0 24px 32px; position: relative; margin-top: -60px; }
    
    .avatar-wrapper { position: relative; width: 120px; height: 120px; margin: 0 auto 16px; border-radius: 50%; border: 4px solid white; background: white; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    .avatar-wrapper img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; transition: 0.3s; }
    .avatar-wrapper .img-blur { filter: blur(2px) grayscale(50%); }
    .avatar-loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.4); border-radius: 50%; }
    
    .btn-edit-avatar { position: absolute; bottom: 4px; right: 4px; background: #2563eb; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
    .btn-edit-avatar:hover { background: #1d4ed8; transform: scale(1.1); }
    
    .id-card-body h2 { font-size: 1.4rem; font-weight: 800; margin: 0; color: #0f172a; line-height: 1.2; }
    .text-nim { color: #64748b; font-size: 0.95rem; margin: 4px 0 20px; font-family: monospace; font-weight: 600; letter-spacing: 1px; }
    
    .status-badges { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 24px; }
    .badge-role { display: inline-flex; align-items: center; gap: 6px; background: #f1f5f9; color: #475569; padding: 6px 16px; border-radius: 20px; font-size: 0.75rem; font-weight: 800; border: 1px solid #e2e8f0; letter-spacing: 0.5px; }
    .alert-unverified { display: inline-flex; align-items: center; gap: 6px; background: #fffbeb; color: #d97706; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; border: 1px solid #fde68a; }

    .btn-remove-photo { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; padding: 12px; background: white; color: #ef4444; border: 1px dashed #fca5a5; border-radius: 12px; font-weight: 700; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; }
    .btn-remove-photo:hover { background: #fef2f2; border-color: #ef4444; }

    /* CONTENT CARDS (RIGHT COLUMN) */
    .right-column { display: flex; flex-direction: column; }
    .content-card { background: white; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); overflow: hidden; transition: 0.3s; }
    .content-card:hover { border-color: #cbd5e1; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
    .content-card.border-danger { border-color: #fecaca; }
    .content-card.border-danger:hover { border-color: #fca5a5; }
    
    .card-heading { padding: 24px 32px; border-bottom: 1px solid #f1f5f9; }
    .card-heading.bg-danger-light { background: #fef2f2; border-bottom-color: #fecaca; }
    .card-heading h3 { margin: 0 0 6px 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
    .card-heading p { margin: 0; font-size: 0.95rem; color: #64748b; line-height: 1.5; }
    
    .card-body { padding: 32px; }
    .card-footer { padding: 20px 32px; background: #f8fafc; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; }

    /* FORMS */
    .form-row { display: grid; grid-template-columns: 1fr; gap: 24px; }
    @media (min-width: 640px) { .form-row { grid-template-columns: 1fr 1fr; } }
    
    .form-group { margin-bottom: 24px; }
    .form-group label { display: block; margin-bottom: 10px; font-size: 0.9rem; font-weight: 700; color: #1e293b; }
    .req { color: #ef4444; }
    
    .input-box { position: relative; display: flex; align-items: center; }
    .input-box .icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; }
    .input-box input { width: 100%; padding: 14px 16px 14px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; color: #0f172a; background: #fff; transition: all 0.2s; outline: none; box-sizing: border-box;}
    .input-box input:focus { border-color: #2563eb; box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1); background: #f8fafc; }
    .input-box input::placeholder { color: #94a3b8; }
    
    .form-group.disabled .input-box input { background: #f1f5f9; color: #64748b; cursor: not-allowed; border-color: #e2e8f0; font-weight: 600;}
    
    .btn-eye { position: absolute; right: 12px; background: none; border: none; color: #94a3b8; cursor: pointer; padding: 6px; display: flex; align-items: center; border-radius: 8px; transition: 0.2s;}
    .btn-eye:hover { color: #0f172a; background: #f1f5f9; }

    /* BUTTONS */
    .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 14px 28px; background: #2563eb; color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 6px rgba(37, 99, 235, 0.2); }
    .btn-primary:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 12px rgba(37, 99, 235, 0.3); }
    .btn-primary:disabled { background: #94a3b8; cursor: not-allowed; box-shadow: none; transform: none; }

    .btn-danger { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 14px 28px; background: #ef4444; color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 6px rgba(239, 68, 68, 0.2); }
    .btn-danger:hover:not(:disabled) { background: #dc2626; transform: translateY(-2px); box-shadow: 0 6px 12px rgba(239, 68, 68, 0.3); }
    .btn-danger:disabled { background: #fca5a5; cursor: not-allowed; box-shadow: none; transform: none; }

    /* PASSWORD STRENGTH */
    .password-strength { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
    .strength-track { height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .strength-fill { height: 100%; border-radius: 3px; transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.4s; }
    .password-strength span { font-size: 0.75rem; font-weight: 800; text-align: right; text-transform: uppercase; letter-spacing: 0.5px;}

    /* TOAST MODERN (TOP RIGHT) */
    .toast-modern { position: fixed; top: 30px; right: 30px; background: white; padding: 16px 20px 16px 16px; border-radius: 16px; display: flex; align-items: flex-start; gap: 14px; z-index: 10000; box-shadow: 0 15px 35px -5px rgba(0,0,0,0.15); animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1); border-left: 6px solid; max-width: 350px; }
    .toast-modern.success { border-left-color: #10b981; }
    .toast-modern.error { border-left-color: #ef4444; }
    .toast-icon { padding: 4px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
    .toast-modern.success .toast-icon { background: #dcfce7; color: #16a34a; }
    .toast-modern.error .toast-icon { background: #fee2e2; color: #dc2626; }
    .toast-content { display: flex; flex-direction: column; gap: 4px; padding-right: 12px;}
    .toast-title { font-weight: 800; font-size: 0.95rem; color: #0f172a; }
    .toast-msg { font-size: 0.85rem; color: #475569; line-height: 1.4; }
    .toast-close { background: none; border: none; color: #94a3b8; cursor: pointer; padding: 0; display: flex; align-items: center; }
    .toast-close:hover { color: #0f172a; }

    /* MODAL */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px); animation: fadeIn 0.2s ease; padding: 20px;}
    .modal-content { background: white; width: 100%; max-width: 450px; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: zoomIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .modal-header { padding: 20px 28px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; background: #f8fafc; }
    .modal-header h3 { margin: 0; font-size: 1.2rem; color: #0f172a; font-weight: 800; }
    .btn-close { background: white; border: 1px solid #e2e8f0; width: 32px; height: 32px; border-radius: 50%; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .btn-close:hover { background: #fee2e2; color: #ef4444; border-color: #fca5a5; transform: rotate(90deg);}
    .modal-body { padding: 28px; color: #475569; font-size: 1rem; line-height: 1.6; }
    .modal-body p { margin: 0; }
    .modal-footer { padding: 20px 28px; display: flex; justify-content: flex-end; gap: 16px; background: #f8fafc; border-top: 1px solid #f1f5f9; }
    
    .btn-secondary { padding: 12px 24px; background: white; color: #475569; border: 1px solid #cbd5e1; border-radius: 12px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-size: 0.95rem;}
    .btn-secondary:hover { background: #f1f5f9; color: #0f172a; border-color: #94a3b8; }

    /* HP (lebar 320 px): kurangi bantalan agar isian tidak sempit, judul tidak terlalu besar */
    @media (max-width: 520px) {
        .profile-page { padding: 20px 12px; }
        .title { font-size: 1.6rem; }
        .subtitle { font-size: 0.95rem; }
        .page-header { margin-bottom: 20px; }
        .profile-grid { gap: 20px; }
        .id-card-body { padding: 0 16px 24px; }
        .card-heading { padding: 18px 16px; }
        .card-body { padding: 20px 16px; }
        .card-footer { padding: 16px; }
        .card-footer .btn-primary, .card-footer .btn-danger { width: 100%; }
        .modal-header { padding: 16px 18px; }
        .modal-footer { padding: 16px 18px; gap: 10px; }
        .toast-modern { top: 12px; right: 12px; left: 12px; max-width: none; }
    }

    /* ANIMATIONS */
    @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes zoomIn { from { transform: scale(0.95) translateY(10px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
`;
