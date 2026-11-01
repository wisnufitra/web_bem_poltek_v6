// Gaya untuk FormPengajuan.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                .fp-progress-step { width: 35px; height: 35px; border-radius: 50%; }
                .fp-progress-line { top: 17px; left: 17px; right: 17px; }
                .fp-confirm-row { grid-template-columns: 180px 1fr; }
                .fp-confirm-row span, .fp-confirm-row strong { overflow-wrap: anywhere; min-width: 0; }
                @media (max-width: 480px) {
                    .fp-confirm-row { grid-template-columns: 1fr; row-gap: 2px; }
                }
                @media (max-width: 360px) {
                    .fp-progress-step { width: 28px; height: 28px; font-size: 13px; }
                    .fp-progress-line { top: 13px; left: 13px; right: 13px; }
                }
            `;
