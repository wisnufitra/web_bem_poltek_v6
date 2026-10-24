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
    
    .input-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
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
        position: absolute; right: 8px; background: none; border: none;
        color: #94a3b8; cursor: pointer; padding: 6px; display: flex; align-items: center;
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

    /* Mobile Responsive */
    @media (max-width: 640px) {
        .register-page { padding: 16px; }
        .register-card { padding: 24px; border-radius: 16px; }
        .input-grid { grid-template-columns: 1fr; gap: 16px; }
        .card-header h1 { font-size: 1.3rem; }
        .logo { height: 50px; }
        .strength-text { display: none; }
    }
`;
