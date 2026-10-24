import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, XCircle, Info, X } from 'lucide-react';
import InlineCss from './InlineCss';
import { classify } from '../../utils/notify';
import { TOAST_STYLES } from './Toast.styles';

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

export const Toast = ({ message, type, onClose, duration = 3000 }) => {
    useEffect(() => {
        if (!onClose) return;
        const timer = setTimeout(onClose, duration);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onClose, duration, message]);

    if (!message) return null;

    // Jenis tidak diberikan -> ditebak dari teks ("Gagal ..." jadi merah, "Berhasil ..." hijau); dulu selalu hijau.
    const kind = ICONS[type] ? type : classify(message);
    const Icon = ICONS[kind];

    return (
        <div className={`bt-toast ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
            <Icon size={20} className="bt-toast-icon" />
            <span className="bt-toast-message">{message}</span>
            {onClose && (
                <button type="button" className="bt-toast-close" onClick={onClose} aria-label="Tutup notifikasi">
                    <X size={14} />
                </button>
            )}
            <InlineCss css={TOAST_STYLES} />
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


export default Toast;
