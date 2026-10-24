import React, { useState, useEffect } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';
import InlineCss from './InlineCss';
import { CONFIRM_DIALOG_STYLES } from './ConfirmDialog.styles';

/**
 * ConfirmDialog
 * Modal konfirmasi generik (dipakai untuk konfirmasi hapus & aksi penting lainnya).
 * Menggantikan puluhan implementasi "ConfirmationModal" lokal yang sebelumnya
 * duplikat di banyak halaman admin, dengan urutan tombol yang tidak konsisten.
 *
 * KONVENSI TOMBOL (WAJIB DIIKUTI, JANGAN DIBALIK):
 *   - Tombol netral/aman ("Batal") SELALU di KIRI.
 *   - Tombol aksi destruktif/utama ("Hapus", dst) SELALU di KANAN.
 * Ini mengikuti pola modal Google Material Design & kebanyakan sistem admin,
 * supaya user tidak salah klik tombol hapus permanen.
 *
 * @param {boolean} open - tampil/tidaknya dialog
 * @param {string} title - judul dialog (opsional)
 * @param {React.ReactNode} message - isi pesan konfirmasi
 * @param {() => void} onConfirm - dipanggil saat tombol aksi (kanan) diklik
 * @param {() => void} onCancel - dipanggil saat tombol batal (kiri) / overlay / tombol X diklik
 * @param {string} confirmLabel - label tombol aksi, default "Hapus"
 * @param {string} cancelLabel - label tombol batal, default "Batal"
 * @param {boolean} danger - true = styling merah (aksi destruktif), false = styling biru/netral
 * @param {boolean} isProcessing - true = tombol aksi menampilkan status loading & disabled
 * @param {string} [requireConfirmationText] - jika diisi, tombol aksi disabled sampai user
 *        mengetik ulang teks ini persis (mis. nama event) di kolom konfirmasi tambahan.
 *        Dipakai pada aksi yang sangat destruktif (hapus permanen data penting).
 */
const ConfirmDialog = ({
    open,
    title,
    message,
    onConfirm,
    onCancel,
    confirmLabel = 'Hapus',
    cancelLabel = 'Batal',
    danger = true,
    isProcessing = false,
    requireConfirmationText,
}) => {
    const [typedText, setTypedText] = useState('');

    useEffect(() => {
        if (open) setTypedText('');
    }, [open]);

    // Esc menutup dialog (sama seperti tombol Batal)
    useEffect(() => {
        if (!open || !onCancel) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !isProcessing) onCancel(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onCancel, isProcessing]);

    if (!open) return null;

    const isConfirmationMatched = !requireConfirmationText || typedText === requireConfirmationText;

    return (
        <div className="cd-overlay" onClick={onCancel}>
            <div className="cd-content" role="dialog" aria-modal="true" aria-label={title || 'Konfirmasi'} onClick={(e) => e.stopPropagation()}>
                {onCancel && (
                    <button type="button" className="cd-close" onClick={onCancel} aria-label="Tutup">
                        <X size={18} />
                    </button>
                )}

                <div className={`cd-icon-wrap ${danger ? 'danger' : 'info'}`}>
                    {danger ? <AlertTriangle size={28} /> : <Info size={28} />}
                </div>

                {title && <h3 className="cd-title">{title}</h3>}
                {message && <p className="cd-message">{message}</p>}

                {requireConfirmationText && (
                    <div className="cd-confirm-text-wrap">
                        <label className="cd-confirm-text-label">
                            Untuk konfirmasi, ketik: <strong>{requireConfirmationText}</strong>
                        </label>
                        <input maxLength={300}
                            type="text"
                            className="cd-confirm-text-input"
                            value={typedText}
                            onChange={(e) => setTypedText(e.target.value)}
                            autoFocus
                        />
                    </div>
                )}

                <div className="cd-footer">
                    <button type="button" className="cd-btn cd-btn-cancel" onClick={onCancel} disabled={isProcessing}>
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        className={`cd-btn ${danger ? 'cd-btn-danger' : 'cd-btn-primary'}`}
                        onClick={onConfirm}
                        disabled={isProcessing || !isConfirmationMatched}
                    >
                        {isProcessing ? 'Memproses...' : confirmLabel}
                    </button>
                </div>
            </div>

            <InlineCss css={CONFIRM_DIALOG_STYLES} />
        </div>
    );
};


export default ConfirmDialog;
