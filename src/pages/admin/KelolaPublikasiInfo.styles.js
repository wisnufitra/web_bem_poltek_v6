// Gaya untuk KelolaPublikasiInfo.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
          .kpi-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
          .kpi-denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
          .kpi-denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
          .kpi-denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
          .kpi-btn-back { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
          .kpi-btn-back:hover { opacity: 0.8; }
        `;
export const CSS_STYLES = `
    .kpi-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .kpi-page * { box-sizing: border-box; }

    .kpi-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .kpi-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .kpi-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; max-width: 640px; }

    .kpi-tabs { display: flex; gap: 8px; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px; -webkit-overflow-scrolling: touch; }
    .kpi-tab-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 10px; border: 1px solid #e2e8f0; background: white; color: #475569; font-weight: 600; font-size: 0.9rem; cursor: pointer; white-space: nowrap; transition: 0.2s; flex-shrink: 0; }
    .kpi-tab-btn:hover { border-color: #cbd5e1; background: #f8fafc; }
    .kpi-tab-btn.active { background: #2563eb; border-color: #2563eb; color: white; }

    .kpi-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .kpi-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    .kpi-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }
    .kpi-card-subtitle { margin: 0; color: #1e293b; font-size: 1.05rem; font-weight: 700; }

    .kpi-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.95rem; transition: 0.2s; font-family: inherit; background: white; color: #0f172a; }
    .kpi-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
    .kpi-textarea-lg { font-family: 'Inter', monospace, sans-serif; line-height: 1.6; }

    .kpi-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }
    .kpi-form-group { width: 100%; margin-bottom: 16px; }

    .kpi-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .kpi-btn-primary { background-color: #2563eb; color: white; } .kpi-btn-primary:hover:not(:disabled) { background-color: #1d4ed8; }
    .kpi-btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
    .kpi-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .kpi-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a; }
    .kpi-btn-full { width: 100%; }

    .kpi-item-list { display: flex; flex-direction: column; gap: 16px; }
    .kpi-item-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .kpi-item-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .kpi-item-index { font-weight: 700; color: #2563eb; font-size: 0.9rem; }
    .kpi-item-actions { display: flex; gap: 6px; }

    .kpi-icon-btn { padding: 6px; border-radius: 8px; border: 1px solid #e2e8f0; background-color: white; color: #475569; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; }
    .kpi-icon-btn:hover:not(:disabled) { background-color: #e2e8f0; color: #0f172a; }
    .kpi-icon-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .kpi-icon-btn.danger { background: #fef2f2; color: #ef4444; border-color: #fecaca; }
    .kpi-icon-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }

    .kpi-empty { text-align: center; padding: 48px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1; color: #64748b; }
    .kpi-empty svg { color: #94a3b8; margin-bottom: 12px; }

    .kpi-bottom-save { margin-top: 8px; margin-bottom: 32px; }

    .kpi-toast { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: kpi-slide-down 0.3s ease; font-weight: 600; }
    .kpi-toast.error { background-color: #dc2626; }
    .kpi-toast.success { background-color: #16a34a; }

    .kpi-spin { animation: kpi-spin-anim 1s linear infinite; }
    @keyframes kpi-spin-anim { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes kpi-slide-down { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (max-width: 768px) {
        .kpi-page { padding: 16px; }
        .kpi-header { flex-direction: column; align-items: stretch; }
        .kpi-header .kpi-btn { width: 100%; }
        .kpi-card { padding: 16px; }
        .kpi-item-actions { gap: 4px; }
    }
`;
