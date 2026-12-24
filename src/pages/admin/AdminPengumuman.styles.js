// Gaya untuk AdminPengumuman.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .ap-access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .ap-denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .ap-denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .ap-denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .ap-btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .ap-btn-back-home:hover { opacity: 0.8; }
                `;
export const CSS_STYLES = `
    .admin-pengumuman-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .admin-pengumuman-page * { box-sizing: border-box; }

    .ap-loading-wrapper { display: flex; justify-content: center; align-items: center; min-height: 60vh; }

    .ap-header { margin-bottom: 24px; }
    .ap-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .ap-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }

    .ap-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .ap-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }

    .ap-input { width: 100%; max-width: 100%; min-width: 0; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 1rem; transition: 0.2s; font-family: inherit; }
    .ap-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }

    .ap-input:focus-visible, .ap-btn:focus-visible, .ap-status-btn:focus-visible, .ap-action-btn:focus-visible, .ap-close-btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .ap-muted { display: block; margin-top: 6px; color: #64748b; font-size: 0.8rem; line-height: 1.5; }
    .ap-icon-fixed { flex-shrink: 0; margin-top: 2px; }
    .ap-icon-inline { vertical-align: middle; }

    .ap-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }

    .ap-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .ap-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .ap-btn-primary { background-color: #2563eb; color: white; } .ap-btn-primary:hover { background-color: #1d4ed8; }
    .ap-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .ap-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a; }
    .ap-btn-success { background-color: #16a34a; color: white; } .ap-btn-success:hover { background-color: #15803d; }
    .ap-btn-danger { background-color: #ef4444; color: white; } .ap-btn-danger:hover { background-color: #dc2626; }
    .ap-btn-full { width: 100%; }

    .ap-form-grid { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; }
    .ap-form-group { width: 100%; min-width: 0; }
    .ap-form-grid-modal { margin-top: 0; padding: 16px; }
    .ap-fieldset { border: none; margin: 0; padding: 0; min-width: 0; }
    .ap-fieldset legend { padding: 0; }
    .ap-form-flex { display: flex; flex-direction: column; gap: 16px; }
    .ap-form-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .ap-form-actions .ap-btn { flex: 1; min-width: 180px; }

    .ap-target-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .ap-target-option { display: flex; align-items: flex-start; gap: 10px; padding: 12px; background: white; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; transition: 0.2s; }
    .ap-target-option:hover { border-color: #93c5fd; }
    .ap-target-option.selected { border-color: #2563eb; background: #eff6ff; box-shadow: 0 0 0 1px #2563eb; }
    .ap-target-option input { margin: 3px 0 0; flex-shrink: 0; }
    .ap-target-option-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .ap-target-option-title { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; font-weight: 700; color: #1e293b; }
    .ap-target-option-desc { font-size: 0.8rem; color: #64748b; line-height: 1.45; overflow-wrap: anywhere; }
    .ap-target-note { margin-top: 10px; }

    .ap-org-checklist { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; max-height: 220px; overflow-y: auto; background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .ap-org-checkbox { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: #334155; cursor: pointer; overflow-wrap: anywhere; }
    .ap-org-checkbox input { flex-shrink: 0; }

    .ap-target-info { display: flex; align-items: flex-start; gap: 8px; overflow-wrap: anywhere; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 8px; padding: 10px 14px; font-size: 0.9rem; }
    .ap-target-warning { display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; overflow-wrap: anywhere; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 14px; font-size: 0.9rem; }

    .ap-list-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }

    .ap-announcement-list { display: flex; flex-direction: column; gap: 12px; }
    .ap-announcement-item { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; transition: 0.2s; }
    .ap-announcement-item:hover { box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .ap-announcement-item.unpublished { background-color: #f8fafc; opacity: 0.8; }

    .ap-announcement-content { flex-grow: 1; min-width: 0; }
    .ap-announcement-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; flex-wrap: wrap; }
    .ap-announcement-top strong { color: #1e293b; font-size: 1.05rem; min-width: 0; overflow-wrap: anywhere; }
    .ap-announcement-meta { display: block; color: #64748b; font-size: 0.85rem; line-height: 1.5; overflow-wrap: anywhere; }
    .ap-expired-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 0.7rem; font-weight: 800; padding: 3px 8px; border-radius: 20px; background: #fef3c7; color: #92400e; white-space: nowrap; }

    .ap-kategori-badge { font-size: 0.7rem; font-weight: 800; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; white-space: nowrap; }

    .ap-announcement-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .ap-status-btn { font-size: 0.8rem; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; transition: 0.2s; min-height: 36px; }
    .ap-status-btn:disabled { opacity: 0.6; cursor: wait; }
    .ap-status-btn.active { background-color: #dcfce7; color: #166534; }
    .ap-status-btn:not(.active) { background-color: #f1f5f9; color: #475569; }

    .ap-action-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 36px; min-height: 36px; padding: 8px; border-radius: 8px; border: none; background-color: #f1f5f9; color: #475569; cursor: pointer; transition: 0.2s; }
    .ap-action-btn:hover { background-color: #e2e8f0; color: #0f172a; }
    .ap-action-btn.danger { background: #fef2f2; color: #ef4444; }
    .ap-action-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }

    .ap-toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: apSlideDown 0.3s ease; font-weight: 600; }

    .ap-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .ap-modal-content { background-color: white; padding: 24px; border-radius: 16px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 90vh; max-height: 90dvh; overflow-y: auto; }
    .ap-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
    .ap-modal-header h3 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0; }
    .ap-close-btn { background: none; border: none; cursor: pointer; color: #64748b; transition: 0.2s; min-width: 36px; min-height: 36px; display: inline-flex; align-items: center; justify-content: center; }
    .ap-close-btn:disabled { opacity: 0.5; cursor: not-allowed; } .ap-close-btn:hover { color: #ef4444; transform: rotate(90deg); }
    .ap-modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }

    .ap-small-modal { max-width: 400px; text-align: center; }
    .ap-modal-title { margin: 0 0 20px 0; font-size: 1.1rem; color: #1e293b; line-height: 1.5; }

    .ap-empty-state { text-align: center; padding: 60px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1; }
    .ap-empty-state svg { color: #94a3b8; margin-bottom: 16px; }
    .ap-empty-state-text { font-size: 1.2rem; font-weight: 700; color: #1e293b; margin: 0; }
    .ap-empty-state-subtext { margin: 8px 0 0; color: #64748b; }

    .ap-animate-spin { animation: apSpin 1s linear infinite; }
    @keyframes apSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes apSlideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (min-width: 769px) {
        .ap-form-flex { flex-direction: row; }
        .ap-form-flex .ap-form-group { flex: 1; }
        .ap-list-header { flex-direction: row; justify-content: space-between; align-items: center; }
    }

    @media (max-width: 768px) {
        .admin-pengumuman-page { padding: 16px; }
        .ap-card { padding: 16px; }
        .ap-title { font-size: 1.4rem; }
        .ap-form-actions { flex-direction: column; }
        .ap-form-actions .ap-btn { width: 100%; min-width: 0; }
        .ap-announcement-item { flex-wrap: wrap; gap: 12px; padding: 12px; }
        .ap-announcement-content { flex-basis: 100%; }
        .ap-announcement-actions { flex-basis: 100%; justify-content: flex-start; margin-top: 4px; border-top: 1px dashed #e2e8f0; padding-top: 12px; }
        .ap-target-options { grid-template-columns: minmax(0, 1fr); }
        .ap-modal-overlay { padding: 12px; align-items: flex-start; }
        .ap-modal-content { padding: 16px; max-height: calc(100dvh - 24px); }
        .ap-form-grid, .ap-form-grid-modal { padding: 14px; }
        .ap-modal-actions { flex-direction: column-reverse; }
        .ap-modal-actions .ap-btn { width: 100%; }
    }

    /* ---- Tampilan baru: hero, statistik, template, pratinjau, filter, kartu daftar ---- */
    .ap-hero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 24px; padding: 22px 24px; border-radius: 20px; color: white; background: radial-gradient(600px 240px at 90% -30%, rgba(96,165,250,.5), rgba(96,165,250,0) 70%), linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); box-shadow: 0 16px 34px -16px rgba(30,64,175,.6); }
    .ap-hero-text { display: flex; gap: 14px; align-items: center; min-width: 0; flex: 1 1 320px; }
    .ap-hero-icon { flex-shrink: 0; width: 52px; height: 52px; border-radius: 16px; background: rgba(255,255,255,.18); display: inline-flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); }
    .ap-hero .ap-title { color: white; }
    .ap-hero .ap-subtitle { color: #dbeafe; font-size: .95rem; max-width: 560px; }
    .ap-stats { display: grid; grid-template-columns: repeat(4, minmax(78px, 1fr)); gap: 10px; flex: 0 1 auto; }
    .ap-stat { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 12px; border-radius: 14px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.26); }
    .ap-stat strong { font-size: 1.5rem; line-height: 1.1; font-weight: 800; }
    .ap-stat span { font-size: .7rem; font-weight: 700; letter-spacing: .03em; opacity: .9; }
    .ap-stat.green svg { color: #86efac; } .ap-stat.slate svg { color: #cbd5e1; } .ap-stat.amber svg { color: #fcd34d; }

    .ap-template-box { padding: 12px 14px; border-radius: 12px; background: #eff6ff; border: 1px dashed #93c5fd; }
    .ap-counter { display: block; margin-top: 4px; text-align: right; color: #94a3b8; font-size: .75rem; font-variant-numeric: tabular-nums; }

    .ap-preview { padding: 14px; border-radius: 14px; background: #f1f5f9; border: 1px solid #e2e8f0; }
    .ap-preview-label { display: block; margin-bottom: 8px; font-size: .72rem; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: #64748b; }
    .ap-preview-card { --acc: #2563eb; background: white; border: 1px solid #e2e8f0; border-left: 5px solid var(--acc); border-radius: 14px; padding: 14px 16px; }
    .ap-preview-card h4 { margin: 8px 0 6px; font-size: 1.02rem; font-weight: 800; color: #0f172a; overflow-wrap: anywhere; }
    .ap-preview-card p { margin: 0 0 10px; font-size: .88rem; color: #64748b; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
    .ap-preview-meta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; font-size: .76rem; color: #64748b; }
    .ap-preview-meta span { display: inline-flex; align-items: center; gap: 4px; }

    .ap-count { margin-left: 8px; padding: 2px 10px; border-radius: 12px; background: #e0e7ff; color: #3730a3; font-size: .8rem; font-weight: 800; vertical-align: middle; }
    .ap-filterbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 16px; }
    .ap-search { position: relative; flex: 1 1 220px; min-width: 0; }
    .ap-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .ap-search input { width: 100%; padding: 10px 12px 10px 36px; border-radius: 10px; border: 1px solid #cbd5e1; font: inherit; font-size: .92rem; }
    .ap-search input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,.12); }
    .ap-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .ap-chip-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; border: 1px solid #e2e8f0; background: #f8fafc; color: #475569; font: inherit; font-size: .82rem; font-weight: 700; cursor: pointer; }
    .ap-chip-btn b { padding: 0 7px; border-radius: 9px; background: rgba(15,23,42,.08); font-size: .72rem; }
    .ap-chip-btn.on { background: #1e293b; color: white; border-color: #1e293b; } .ap-chip-btn.on b { background: rgba(255,255,255,.22); }
    .ap-chip-btn:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .ap-select-sm { width: auto; min-width: 150px; padding: 8px 10px; font-size: .88rem; }

    .ap-announcement-item { --acc: #2563eb; border-left: 5px solid var(--acc); align-items: flex-start; }
    .ap-announcement-item.unpublished { opacity: 1; background-image: repeating-linear-gradient(135deg, rgba(148,163,184,.08) 0 10px, transparent 10px 20px); border-left-color: #94a3b8; }
    .ap-announcement-title { display: block; color: #0f172a; font-size: 1.05rem; line-height: 1.35; margin: 2px 0 4px; overflow-wrap: anywhere; }
    .ap-announcement-snippet { margin: 0 0 10px; color: #64748b; font-size: .88rem; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; overflow-wrap: anywhere; }
    .ap-announcement-chips { display: flex; flex-wrap: wrap; gap: 6px 8px; }
    .ap-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; background: #e0e7ff; color: #3730a3; font-size: .74rem; font-weight: 700; max-width: 100%; overflow-wrap: anywhere; }
    .ap-chip.plain { background: #f1f5f9; color: #475569; font-weight: 600; }
    .ap-chip.warn { background: #fef3c7; color: #92400e; }
    .ap-draft-badge { display: inline-flex; align-items: center; gap: 4px; font-size: .7rem; font-weight: 800; padding: 3px 8px; border-radius: 20px; background: #e2e8f0; color: #475569; }

    @media (max-width: 768px) {
        .ap-hero { padding: 16px; }
        .ap-stats { width: 100%; grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ap-select-sm { width: 100%; }
    }
`;
