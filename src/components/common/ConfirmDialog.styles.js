// Gaya untuk ConfirmDialog.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CONFIRM_DIALOG_STYLES = `
    .cd-overlay {
        position: fixed;
        top: 0; left: 0; right: 0; bottom: 0;
        background-color: rgba(15, 23, 42, 0.7);
        -webkit-backdrop-filter: blur(5px);
        backdrop-filter: blur(5px);
        z-index: 5000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: cdFadeIn 0.15s ease-out;
    }
    .cd-content {
        position: relative;
        background-color: #fff;
        border-radius: 16px;
        width: 100%;
        max-width: 420px;
        padding: 28px 24px 24px;
        text-align: center;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
        animation: cdSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        font-family: inherit;
    }
    .cd-close {
        position: absolute;
        top: 12px;
        right: 12px;
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        padding: 6px;
        border-radius: 50%;
        display: inline-flex;
        transition: 0.15s;
    }
    .cd-close:hover { background-color: #f1f5f9; color: #1e293b; }
    .cd-icon-wrap {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
    }
    .cd-icon-wrap.danger { background-color: #fee2e2; color: #dc2626; }
    .cd-icon-wrap.info { background-color: #dbeafe; color: #2563eb; }
    .cd-title {
        font-size: 1.15rem;
        font-weight: 700;
        color: #0f172a;
        margin: 0 0 8px;
    }
    .cd-message {
        font-size: 0.92rem;
        color: #64748b;
        line-height: 1.6;
        margin: 0 0 24px;
    }
    .cd-confirm-text-wrap {
        text-align: left;
        margin: 0 0 20px;
    }
    .cd-confirm-text-label {
        display: block;
        font-size: 0.85rem;
        color: #475569;
        margin-bottom: 8px;
    }
    .cd-confirm-text-label strong { color: #b91c1c; }
    .cd-confirm-text-input {
        width: 100%;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        font-size: 0.9rem;
        font-family: inherit;
        outline: none;
        box-sizing: border-box;
    }
    .cd-confirm-text-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
    .cd-footer {
        display: flex;
        gap: 12px;
        justify-content: center;
    }
    .cd-btn {
        flex: 1;
        padding: 11px 18px;
        border-radius: 10px;
        border: 1px solid transparent;
        font-weight: 600;
        font-size: 0.9rem;
        cursor: pointer;
        transition: 0.15s;
        font-family: inherit;
    }
    .cd-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .cd-btn-cancel {
        background-color: #f1f5f9;
        color: #475569;
        border-color: #e2e8f0;
    }
    .cd-btn-cancel:hover:not(:disabled) { background-color: #e2e8f0; }
    .cd-btn-danger {
        background-color: #ef4444;
        color: #fff;
    }
    .cd-btn-danger:hover:not(:disabled) { background-color: #dc2626; }
    .cd-btn-primary {
        background-color: #2563eb;
        color: #fff;
    }
    .cd-btn-primary:hover:not(:disabled) { background-color: #1d4ed8; }

    @keyframes cdFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes cdSlideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
`;
