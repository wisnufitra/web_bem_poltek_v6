// Gaya untuk Login.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    .login-page {
        min-height: 100vh;
        background-color: #f8fafc;
        background-image: radial-gradient(#cbd5e1 1px, transparent 1px);
        background-size: 24px 24px;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
        font-family: 'Inter', sans-serif;
        color: #1e293b;
        position: relative;
        overflow: hidden;
    }


    .login-card {
        background: #ffffff;
        width: 100%;
        max-width: 440px;
        border-radius: 16px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 15px -3px rgba(0, 0, 0, 0.05);
        border: 1px solid #e2e8f0;
        padding: 40px;
        box-sizing: border-box;
        margin-top: 20px;
    }

    .card-header { text-align: center; margin-bottom: 32px; }
    .card-header .logo { height: 70px; margin-bottom: 12px; }
    .card-header h1 { font-size: 1.5rem; font-weight: 700; margin: 0 0 8px 0; color: #0f172a; }
    .card-header p { font-size: 0.95rem; color: #64748b; margin: 0; }

    .alert-box { display: flex; align-items: start; gap: 10px; padding: 12px 16px; border-radius: 8px; margin-bottom: 24px; font-size: 0.9rem; line-height: 1.4; animation: slideDown 0.3s ease; }
    .alert-box.error { background-color: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
    .alert-box.success { background-color: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }

    .resend-box { margin: -12px 0 24px; padding: 14px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; }
    .resend-btn { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 14px; min-height: 44px; border-radius: 8px; border: 1px solid #f59e0b; background: #fff; color: #92400e; font-weight: 700; font-size: 0.9rem; cursor: pointer; font-family: inherit; }
    .resend-btn:hover:not(:disabled) { background: #fef3c7; }
    .resend-btn:disabled { opacity: 0.65; cursor: not-allowed; }
    .resend-cancel { margin-top: 10px; width: 100%; background: none; border: none; color: #b91c1c; font-weight: 600; font-size: 0.82rem; cursor: pointer; text-decoration: underline; font-family: inherit; min-height: 40px; }
    .resend-cancel:disabled { opacity: 0.6; cursor: not-allowed; }
    .resend-help { margin: 10px 0 0; font-size: 0.78rem; color: #78350f; line-height: 1.5; }
    .resend-box .alert-box { margin: 12px 0 0; }
    .spin-icon { animation: resend-spin 0.9s linear infinite; }
    @keyframes resend-spin { to { transform: rotate(360deg); } }

    .form-group { margin-bottom: 20px; position: relative; }
    .input-label { display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 8px; }
    
    .input-wrapper { position: relative; display: flex; align-items: center; }
    .input-wrapper.disabled { opacity: 0.7; pointer-events: none; }

    .input-icon { position: absolute; left: 14px; color: #94a3b8; pointer-events: none; }
    
    input {
        width: 100%; padding: 12px 16px 12px 44px; border-radius: 8px;
        border: 1px solid #cbd5e0; font-size: 0.95rem; font-family: inherit;
        color: #1e293b; background-color: #f8fafc; transition: all 0.2s ease;
        box-sizing: border-box;
    }
    input:focus { outline: none; border-color: #2563eb; background-color: #ffffff; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1); }
    input::placeholder { color: #94a3b8; }

    .toggle-password { position: absolute; right: 12px; background: none; border: none; color: #64748b; cursor: pointer; padding: 4px; display: flex; align-items: center; }
    .toggle-password:hover { color: #1e293b; }
    /* ruang kanan untuk ikon mata supaya teks/placeholder password tidak tertimpa (terlihat di layar 320px) */
    input.has-toggle { padding-right: 40px; }
    .remember-hint { margin: -14px 0 20px; font-size: 0.75rem; color: #94a3b8; line-height: 1.4; }

    .caps-warning {
        position: absolute; right: 0; top: 0;
        font-size: 0.75rem; color: #d97706; background: #fffbeb;
        padding: 2px 8px; border-radius: 4px; border: 1px solid #fcd34d;
        display: flex; align-items: center; gap: 4px; font-weight: 600;
        animation: fadeIn 0.2s ease;
    }

    .options-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; font-size: 0.9rem; }
    .checkbox-container { display: flex; align-items: center; cursor: pointer; user-select: none; gap: 8px; }
    .checkbox-container input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
    .checkmark { height: 16px; width: 16px; background-color: #fff; border: 1px solid #cbd5e0; border-radius: 4px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .checkbox-container input:checked ~ .checkmark { background-color: #2563eb; border-color: #2563eb; }
    .checkbox-label { color: #475569; }
    .forgot-link { color: #2563eb; text-decoration: none; font-weight: 600; font-size: 0.85rem; }
    .forgot-link:hover { text-decoration: underline; }

    .submit-btn {
        width: 100%; padding: 14px; background-color: #2563eb; color: white; border: none; border-radius: 8px;
        font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.2s;
        box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);
    }
    .submit-btn:hover:not(.disabled) { background-color: #1d4ed8; transform: translateY(-1px); box-shadow: 0 6px 8px -1px rgba(37, 99, 235, 0.3); }
    .submit-btn:active:not(.disabled) { transform: translateY(0); }
    .submit-btn.disabled, .submit-btn.loading { background-color: #94a3b8; cursor: not-allowed; box-shadow: none; }
    .btn-content { display: flex; align-items: center; justify-content: center; gap: 8px; }

    /* Spinner Animasi */
    .spinner {
        width: 16px; height: 16px; border: 2px solid #ffffff; border-top: 2px solid transparent;
        border-radius: 50%; animation: spin 0.8s linear infinite;
    }

    .card-footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0; }
    .card-footer p { color: #64748b; font-size: 0.9rem; margin-bottom: 8px; }
    .auth-links { display: flex; justify-content: center; gap: 8px; align-items: center; }
    .auth-links a { color: #2563eb; font-weight: 600; text-decoration: none; font-size: 0.9rem; }
    .divider { color: #cbd5e0; }
    .copyright { margin-top: 20px; font-size: 0.75rem; color: #94a3b8; }

    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

    @media (max-width: 640px) {
        .login-card { padding: 24px; }
        .card-header h1 { font-size: 1.25rem; }
        .logo { height: 50px; }
    }
`;
