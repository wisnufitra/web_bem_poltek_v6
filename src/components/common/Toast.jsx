import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, XCircle, Info, X } from 'lucide-react';

/**
 * Toast
 * Komponen notifikasi toast generik, menggantikan puluhan implementasi
 * "Toast" lokal yang sebelumnya duplikat di banyak halaman admin.
 *
 * @param {string} message - isi pesan
 * @param {'success'|'error'|'warning'|'info'} type - jenis toast, default 'success'
 * @param {() => void} onClose - dipanggil saat toast ditutup (otomatis / manual)
 * @param {number} duration - lama tampil dalam ms sebelum auto-close, default 3000
 */
const ICONS = {
    success: CheckCircle2,
    error: XCircle,
    warning: AlertCircle,
    info: Info,
};

export const Toast = ({ message, type = 'success', onClose, duration = 3000 }) => {
    useEffect(() => {
        if (!onClose) return;
        const timer = setTimeout(onClose, duration);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onClose, duration, message]);

    if (!message) return null;

    const Icon = ICONS[type] || ICONS.success;

    return (
        <div className={`bt-toast ${type}`}>
            <Icon size={20} className="bt-toast-icon" />
            <span className="bt-toast-message">{message}</span>
            {onClose && (
                <button type="button" className="bt-toast-close" onClick={onClose} aria-label="Tutup notifikasi">
                    <X size={14} />
                </button>
            )}
            <style>{TOAST_STYLES}</style>
        </div>
    );
};

/**
 * useToast
 * Hook kecil untuk mengelola state toast tunggal.
 * Pemakaian:
 *   const { toast, showToast, clearToast } = useToast();
 *   showToast('Berhasil disimpan'); // default type 'success'
 *   showToast('Gagal menyimpan', 'error');
 *   ... di JSX: {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}
 */
export const useToast = () => {
    const [toast, setToast] = useState(null);

    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type });
    }, []);

    const clearToast = useCallback(() => setToast(null), []);

    return { toast, showToast, clearToast };
};

const TOAST_STYLES = `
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
    .bt-toast-message { flex: 1; line-height: 1.4; }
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

export default Toast;
