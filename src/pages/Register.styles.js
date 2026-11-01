// Gaya untuk Register.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    /* Global Reset */
    .register-page {
        min-height: 100vh;
        background-color: #f8fafc;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
        background-size: 24px 24px;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 40px 20px;
        font-family: 'Inter', sans-serif;
        color: #0f172a;
    }

    /* Card */
    .register-card {
        background: #ffffff;
        width: 100%;
        max-width: 550px;
        border-radius: 20px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01);
        border: 1px solid #e2e8f0;
        padding: 40px;
        box-sizing: border-box;
        margin-top: 20px;
    }

    /* Header */
    .card-header { text-align: center; margin-bottom: 32px; }
    .card-header .logo { height: 70px; margin-bottom: 12px; }
    .card-header h1 { font-size: 1.6rem; font-weight: 800; margin: 0 0 8px 0; color: #0f172a; letter-spacing: -0.5px;}
    .card-header p { font-size: 0.95rem; color: #64748b; margin: 0; line-height: 1.5; }

    /* Forms */
    .form-section { margin-bottom: 24px; }
    .section-label { display: block; font-size: 0.8rem; font-weight: 700; color: #475569; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;}
    
    /* jarak antar-kolom diatur gap grid; margin bawah .field dimatikan di dalamnya supaya jarak NIM/Program studi tidak dobel (32px) di HP */
    .input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; margin-bottom: 16px; }
    .input-grid .field { margin-bottom: 0; }
    input.has-toggle { padding-right: 40px; }
    .mb-16 { margin-bottom: 16px; }

    .input-group { position: relative; }
    .input-wrapper, .textarea-wrapper { position: relative; display: flex; align-items: center; }
    
    .input-icon, .textarea-icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    .textarea-icon { top: 14px; }
    
    input, textarea {
        width: 100%;
        padding: 12px 16px 12px 42px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        font-size: 0.95rem;
        font-family: inherit;
        color: #0f172a;
        background-color: #f8fafc;
        transition: all 0.2s ease;
        box-sizing: border-box;
    }
    textarea { resize: vertical; min-height: 80px; }

    input:focus, textarea:focus {
        outline: none; border-color: #2563eb; background-color: #ffffff;
        box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1);
    }
    input::placeholder, textarea::placeholder { color: #94a3b8; }

    .toggle-password {
        position: absolute; right: 6px; background: none; border: none;
        color: #94a3b8; cursor: pointer; padding: 9px; display: flex; align-items: center;
        border-radius: 6px; transition: 0.2s;
    }
    .toggle-password:hover { color: #0f172a; background: #f1f5f9; }

    /* Badge & Terms */
    .label-with-badge { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; }
    .label-with-badge .section-label { border-bottom: none; padding-bottom: 0; margin-bottom: 0; }
    .badge-optional { font-size: 0.7rem; background-color: #f1f5f9; color: #64748b; padding: 2px 8px; border-radius: 12px; font-weight: 700; border: 1px solid #e2e8f0; }
    
    .checkbox-container { display: flex; align-items: center; cursor: pointer; font-size: 0.9rem; color: #475569; user-select: none; gap: 12px; margin-bottom: 16px; }
    .checkbox-container input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
    .checkmark {
        height: 20px; width: 20px; background-color: #fff; border: 1px solid #cbd5e1; border-radius: 6px;
        flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: all 0.2s;
    }
    .checkbox-container input:checked ~ .checkmark { background-color: #2563eb; border-color: #2563eb; }
    .terms-text a { color: #2563eb; text-decoration: none; font-weight: 600; }
    .terms-text a:hover { text-decoration: underline; }

    /* Password Strength */
    .password-strength-container { margin-top: 10px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .strength-track { flex-grow: 1; height: 5px; background-color: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .strength-fill { height: 100%; border-radius: 3px; transition: width 0.3s ease, background-color 0.3s ease; }
    .strength-text { font-size: 0.7rem; font-weight: 700; min-width: 80px; text-align: right; letter-spacing: 0.5px;}

    /* Alert */
    .alert-box { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 10px; margin-bottom: 24px; font-size: 0.9rem; font-weight: 500;}
    .alert-box.error { background-color: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }

    /* Button */
    .submit-btn {
        width: 100%; padding: 14px; background-color: #2563eb; color: white; border: none; border-radius: 10px;
        font-size: 1rem; font-weight: 700; cursor: pointer; transition: all 0.2s;
        box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2); margin-top: 8px;
    }
    .submit-btn:hover:not(.disabled) { background-color: #1d4ed8; transform: translateY(-2px); box-shadow: 0 6px 12px -1px rgba(37, 99, 235, 0.3); }
    .submit-btn:active:not(.disabled) { transform: translateY(0); }
    .submit-btn.disabled { background-color: #94a3b8; cursor: not-allowed; box-shadow: none; opacity: 0.7; }
    .btn-content { display: flex; align-items: center; justify-content: center; gap: 8px; }

    /* Footer */
    .card-footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #f1f5f9; }
    .card-footer p { color: #64748b; font-size: 0.95rem; margin: 0; }
    .card-footer a { color: #2563eb; font-weight: 700; text-decoration: none; margin-left: 4px;}
    .card-footer a:hover { text-decoration: underline; }
    .copyright { margin-top: 12px; font-size: 0.75rem; color: #94a3b8; }

    /* Field: label + pesan per kolom */
    .field { margin-bottom: 16px; }
    .field-label { display: block; font-size: 0.82rem; font-weight: 600; color: #334155; margin-bottom: 6px; }
    .field-hint { margin-top: 6px; font-size: 0.78rem; color: #64748b; line-height: 1.45; }
    .field-error { display: flex; align-items: flex-start; gap: 5px; margin-top: 6px; font-size: 0.8rem; color: #b91c1c; font-weight: 500; line-height: 1.4; }
    .field-error svg { margin-top: 2px; flex-shrink: 0; }
    .field-ok { display: flex; align-items: center; gap: 5px; margin-top: 6px; font-size: 0.8rem; color: #047857; font-weight: 500; }
    .field-warn { display: flex; align-items: flex-start; gap: 5px; margin: 6px 0 0; font-size: 0.78rem; color: #92400e; line-height: 1.45; }
    .field-warn svg { margin-top: 2px; flex-shrink: 0; }
    .field-suggest { margin-top: 6px; font-size: 0.82rem; color: #334155; }
    .field-suggest button { background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; font-weight: 700; padding: 2px 8px; border-radius: 6px; cursor: pointer; font-size: 0.82rem; font-family: inherit; }
    .field.has-error input { border-color: #ef4444; background-color: #fff7f7; }
    .field.has-error input:focus { box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.12); }
    .terms-wrapper.has-error .checkmark { border-color: #ef4444; }
    .plain-input { padding-left: 14px; margin-bottom: 4px; }

    /* Syarat password */
    .pw-rules { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.78rem; color: #94a3b8; }
    .pw-rules li { display: flex; align-items: center; gap: 5px; }
    .pw-rules li.ok { color: #047857; font-weight: 600; }

    .alert-zone { outline: none; scroll-margin-top: 90px; }
    .alert-zone:empty { display: none; }
    .alert-box:focus-within, .alert-zone:focus-visible { outline: none; }

    /* Alert varian */
    .alert-box.warn { background-color: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
    .alert-box.info { background-color: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; }
    .alert-box.success { background-color: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; }
    .alert-box svg { flex-shrink: 0; }
    .alert-links { margin-top: 6px; font-size: 0.85rem; font-weight: 500; line-height: 1.5; }
    .alert-links a { color: #1d4ed8; font-weight: 700; margin-left: 0; }
    .submit-note { display: flex; align-items: flex-start; justify-content: center; gap: 6px; margin: 12px 0 0; font-size: 0.78rem; color: #64748b; text-align: left; line-height: 1.45; }
    .submit-note svg { flex-shrink: 0; margin-top: 2px; } /* ikon tidak boleh menciut jadi titik di layar sempit */

    .spin { animation: reg-spin 0.9s linear infinite; }
    @keyframes reg-spin { to { transform: rotate(360deg); } }

    /* Layar "cek email" */
    .verify-panel { text-align: center; }
    .verify-panel h1 { font-size: 1.45rem; font-weight: 800; margin: 0 0 12px; color: #0f172a; letter-spacing: -0.4px; outline: none; }
    .verify-icon { width: 68px; height: 68px; border-radius: 50%; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; background: #eff6ff; color: #2563eb; }
    .verify-icon.ok { background: #ecfdf5; color: #059669; }
    .verify-icon.warn { background: #fffbeb; color: #d97706; }
    .verify-lead { color: #475569; font-size: 0.95rem; line-height: 1.6; margin: 0 0 18px; }
    .verify-steps { text-align: left; margin: 0 0 18px; padding: 16px 16px 16px 36px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; color: #475569; font-size: 0.88rem; line-height: 1.6; }
    .verify-steps li { margin-bottom: 8px; }
    .verify-steps li:last-child { margin-bottom: 0; }
    .verify-panel .alert-box { text-align: left; margin-bottom: 16px; }
    .verify-actions { display: flex; flex-direction: column; gap: 10px; align-items: stretch; margin-top: 4px; }
    .verify-actions .submit-btn { margin-top: 0; }
    .submit-btn:disabled { background-color: #94a3b8; cursor: not-allowed; box-shadow: none; opacity: 0.8; }
    .btn-secondary { width: 100%; padding: 12px; background: #fff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 10px; font-size: 0.95rem; font-weight: 700; cursor: pointer; font-family: inherit; }
    .btn-secondary:hover:not(:disabled) { background: #eff6ff; }
    .btn-secondary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-link { background: none; border: none; color: #475569; font-size: 0.88rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px; font-family: inherit; min-height: 44px; }
    .btn-link:hover { color: #1d4ed8; text-decoration: underline; }
    .inline-link { display: inline-flex; align-items: center; gap: 3px; color: #2563eb; font-weight: 700; text-decoration: none; margin-left: 6px; }
    .verify-change { text-align: left; margin-top: 8px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
    .verify-change .submit-btn { margin-top: 10px; }
    .verify-help { text-align: left; margin: 14px 0 0; padding: 14px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; color: #78350f; font-size: 0.85rem; line-height: 1.55; }
    .verify-help h2 { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; font-size: 0.92rem; font-weight: 700; color: #92400e; }
    .verify-help ul { margin: 0; padding-left: 18px; }
    .verify-help li { margin-bottom: 5px; }
    .verify-cancel { margin-top: 10px; border-top: 1px solid #f1f5f9; padding-top: 6px; }
    .btn-link.danger { color: #b91c1c; }
    .btn-link.danger:hover { color: #991b1b; }
    .btn-link:disabled { opacity: 0.6; cursor: not-allowed; }
    .reset-box { margin-top: 10px; padding-top: 10px; border-top: 1px solid #fecaca; font-size: 0.85rem; font-weight: 500; line-height: 1.5; }
    .reset-box button { margin-top: 8px; background: #fff; border: 1px solid #fca5a5; color: #b91c1c; border-radius: 8px; padding: 8px 12px; font-weight: 700; cursor: pointer; font-family: inherit; min-height: 40px; }
    .reset-box button:disabled { opacity: 0.6; cursor: not-allowed; }
    .verify-foot { margin: 22px 0 0; font-size: 0.8rem; color: #64748b; line-height: 1.55; }
    .verify-foot a { color: #2563eb; font-weight: 600; }

    /* Mobile Responsive */
    @media (max-width: 640px) {
        .register-page { padding: 16px; }
        .register-card { padding: 24px; border-radius: 16px; }
        .input-grid { grid-template-columns: 1fr; gap: 16px 0; }
        .card-header h1 { font-size: 1.3rem; }
        .logo { height: 50px; }
        .strength-text { display: none; }
    }
`;
