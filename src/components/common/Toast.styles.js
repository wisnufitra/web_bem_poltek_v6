// Gaya untuk Toast.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const TOAST_STYLES = `
    .bt-toast {
        position: fixed;
        bottom: 28px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 20px;
        border-radius: 12px;
        background-color: #1e293b;
        color: #fff;
        font-weight: 600;
        font-size: 0.92rem;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        z-index: 6000;
        animation: btSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        max-width: calc(100vw - 32px);
    }
    .bt-toast.success { background-color: #16a34a; }
    .bt-toast.error { background-color: #ef4444; }
    .bt-toast.warning { background-color: #f59e0b; }
    .bt-toast.info { background-color: #2563eb; }
    .bt-toast-icon { flex-shrink: 0; }
    .bt-toast-message { flex: 1; line-height: 1.4; white-space: pre-line; overflow-wrap: anywhere; }
    .bt-toast-close {
        background: transparent;
        border: none;
        color: rgba(255,255,255,0.8);
        cursor: pointer;
        padding: 2px;
        display: inline-flex;
        flex-shrink: 0;
    }
    .bt-toast-close:hover { color: #fff; }
    @keyframes btSlideUp {
        from { opacity: 0; transform: translate(-50%, 12px); }
        to { opacity: 1; transform: translate(-50%, 0); }
    }
`;
