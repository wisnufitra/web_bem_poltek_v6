import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useI18n } from '../../i18n/I18nProvider';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Bingkai jendela dialog untuk halaman profil: Esc menutup + kunci gulir (useModalBehavior), klik latar menutup, fokus pindah ke dalam dialog
// saat dibuka dan kembali ke pemicu saat ditutup, Tab berputar di dalam dialog. `onNav(-1|1)` (opsional): panah kiri/kanan.
const ModalFrame = ({ open, onClose, label, className = '', onNav, children }) => {
    const { t } = useI18n();
    const ref = useRef(null);
    useModalBehavior(open, onClose);

    useEffect(() => {
        if (!open) return undefined;
        const previous = document.activeElement;
        const node = ref.current;
        if (node) {
            const first = node.querySelector('[data-autofocus]') || node;
            first.focus();
        }
        return () => { if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus(); };
    }, [open]);

    if (!open) return null;

    const onKeyDown = (e) => {
        const node = ref.current;
        if (!node) return;
        if (e.key === 'Tab') {
            const items = Array.from(node.querySelectorAll(FOCUSABLE));
            if (items.length === 0) { e.preventDefault(); node.focus(); return; }
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        } else if (onNav && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.preventDefault();
            onNav(e.key === 'ArrowLeft' ? -1 : 1);
        }
    };

    return (
        <div className="po-overlay" onClick={onClose}>
            <div ref={ref} className={`po-dialog ${className}`.trim()} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
                onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
                <button type="button" className="po-dialog-close" data-autofocus="" aria-label={t('directory.close')} onClick={onClose}><X size={20} aria-hidden="true" /></button>
                {children}
            </div>
        </div>
    );
};

export default ModalFrame;
