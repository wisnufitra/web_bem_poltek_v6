// Gaya halaman pengelola Profil Organisasi (ProfilOrganisasiAdmin.jsx). Disuntikkan lewat <InlineCss> (aman CSP). Awalan kelas: po-.
export const CSS_STYLES = `
.po-page { box-sizing: border-box; width: 100%; max-width: 880px; margin: 0 auto; padding: 0 0 112px; font-family: Inter, sans-serif; color: #0f172a; min-width: 0; }
.po-page *, .po-page *::before, .po-page *::after { box-sizing: border-box; }
.po-page button, .po-page input, .po-page select, .po-page textarea { font-family: inherit; font-size: 1rem; }
.po-page a { color: #1d4ed8; }

.po-head { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; margin-bottom: 14px; min-width: 0; }
.po-head-top { display: flex; align-items: center; gap: 12px; min-width: 0; }
.po-logo { width: 56px; height: 56px; border-radius: 14px; object-fit: cover; background: #e2e8f0; flex-shrink: 0; }
.po-logo-ph { width: 56px; height: 56px; border-radius: 14px; background: #0f172a; color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.po-title-wrap { min-width: 0; flex: 1; }
.po-title { margin: 0; font-size: 1.25rem; font-weight: 800; line-height: 1.25; overflow-wrap: anywhere; }
.po-sub { margin: 4px 0 0; color: #64748b; font-size: 0.85rem; overflow-wrap: anywhere; }
.po-badge { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; background: #e0e7ff; color: #3730a3; }
.po-badge[data-cat="BEM"] { background: #dbeafe; color: #1e40af; }
.po-badge[data-cat="DPM"] { background: #fef3c7; color: #92400e; }
.po-badge[data-cat="MM"] { background: #fee2e2; color: #991b1b; }
.po-badge[data-cat="HIMA"] { background: #dcfce7; color: #166534; }
.po-badge[data-cat="UKM"] { background: #fae8ff; color: #86198f; }
.po-picker { margin-top: 14px; }
.po-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }

.po-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 10px 16px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; font-weight: 700; font-size: 0.9rem; cursor: pointer; text-decoration: none; }
.po-btn:hover { background: #f1f5f9; }
.po-btn:disabled, .po-btn[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
.po-btn-primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.po-btn-primary:hover { background: #1d4ed8; }
.po-btn-danger { color: #b91c1c; border-color: #fecaca; }
.po-btn:focus-within, .po-btn:focus-visible, .po-input:focus-visible, .po-sec-toggle:focus-visible, .po-miss:focus-visible, .po-icon:focus-visible, .po-switch input:focus-visible + .po-track { outline: 3px solid #2563eb; outline-offset: 2px; }
.po-icon { width: 44px; height: 44px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #334155; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0; }
.po-icon:hover { background: #f1f5f9; }
.po-icon:disabled { opacity: 0.35; cursor: not-allowed; }
.po-icon-danger { color: #b91c1c; border-color: #fecaca; }

.po-meter { margin-top: 14px; }
.po-meter-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 700; font-size: 0.9rem; }
.po-bar { height: 10px; border-radius: 999px; background: #e2e8f0; overflow: hidden; margin-top: 8px; }
.po-bar-fill { height: 100%; border-radius: 999px; background: #16a34a; transition: width 0.3s ease; }
.po-bar-fill[data-low="true"] { background: #f59e0b; }
.po-miss-title { margin: 12px 0 6px; font-size: 0.8rem; color: #64748b; font-weight: 600; }
.po-miss-list { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.po-miss { min-height: 44px; padding: 6px 12px; border-radius: 999px; border: 1px dashed #f59e0b; background: #fffbeb; color: #92400e; font-weight: 600; font-size: 0.82rem; cursor: pointer; }
.po-miss:hover { background: #fef3c7; }
.po-done { margin: 10px 0 0; color: #166534; font-weight: 600; font-size: 0.85rem; }

.po-sec { scroll-margin-top: 120px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 12px; overflow: hidden; min-width: 0; }
.po-sec-toggle { width: 100%; display: flex; align-items: center; gap: 10px; padding: 14px 16px; min-height: 56px; background: #fff; border: 0; text-align: left; cursor: pointer; color: #0f172a; }
.po-sec-toggle:hover { background: #f8fafc; }
.po-sec-ico { color: #2563eb; flex-shrink: 0; display: inline-flex; }
.po-sec-name { flex: 1; min-width: 0; font-weight: 800; font-size: 1.02rem; overflow-wrap: anywhere; }
.po-sec-count { font-size: 0.75rem; font-weight: 700; color: #475569; background: #f1f5f9; border-radius: 999px; padding: 2px 9px; flex-shrink: 0; }
.po-sec-err { font-size: 0.75rem; font-weight: 700; color: #b91c1c; background: #fee2e2; border-radius: 999px; padding: 2px 9px; flex-shrink: 0; }
.po-chev { flex-shrink: 0; transition: transform 0.2s ease; color: #64748b; }
.po-chev[data-open="true"] { transform: rotate(180deg); }
.po-sec-body { padding: 4px 16px 18px; border-top: 1px solid #f1f5f9; min-width: 0; }
.po-sec-body[hidden] { display: none; }
.po-sec-hint { margin: 12px 0 0; color: #64748b; font-size: 0.85rem; line-height: 1.5; }

.po-field { margin-top: 14px; min-width: 0; }
.po-label-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.po-label { font-weight: 700; font-size: 0.88rem; color: #334155; }
.po-count { font-size: 0.75rem; color: #64748b; flex-shrink: 0; font-variant-numeric: tabular-nums; }
.po-count[data-near="true"] { color: #b45309; font-weight: 700; }
.po-input { display: block; width: 100%; max-width: 100%; min-width: 0; min-height: 44px; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; color: #0f172a; }
textarea.po-input { min-height: 96px; resize: vertical; line-height: 1.5; }
.po-input[aria-invalid="true"] { border-color: #dc2626; background: #fef2f2; }
.po-help { margin: 6px 0 0; font-size: 0.78rem; color: #64748b; line-height: 1.45; }
.po-error { margin: 6px 0 0; font-size: 0.8rem; color: #b91c1c; font-weight: 600; line-height: 1.4; }
.po-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 14px; }
@media (min-width: 600px) { .po-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .po-grid-wide { grid-column: 1 / -1; } }

.po-img-field { margin-top: 14px; }
.po-img-row { display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
.po-img-prev { background: #f1f5f9; border: 1px dashed #cbd5e1; border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; color: #94a3b8; flex-shrink: 0; }
.po-img-prev img { width: 100%; height: 100%; object-fit: cover; display: block; }
.po-img-prev[data-shape="logo"] { width: 96px; height: 96px; }
.po-img-prev[data-shape="banner"] { width: 100%; max-width: 320px; aspect-ratio: 16 / 6; }
.po-img-ctl { flex: 1; min-width: 200px; }
.po-img-ctl .po-btn { margin-top: 8px; }
.po-file { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }

.po-list { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.po-item { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; background: #f8fafc; min-width: 0; }
.po-item[data-invalid="true"] { border-color: #dc2626; background: #fef2f2; }
.po-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.po-item-no { font-weight: 800; font-size: 0.8rem; color: #475569; }
.po-item-tools { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.po-row { display: flex; gap: 8px; align-items: flex-start; }
.po-row > .po-input { flex: 1; }
.po-add { margin-top: 12px; }

.po-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; padding: 0; list-style: none; }
.po-chip { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 4px 4px 4px 12px; border-radius: 999px; background: #e0e7ff; color: #3730a3; font-weight: 600; font-size: 0.85rem; }
.po-chip-txt { overflow-wrap: anywhere; }
.po-chip-x { width: 36px; height: 36px; border-radius: 50%; border: 0; background: transparent; color: #3730a3; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; flex-shrink: 0; }
.po-chip-x:hover { background: #c7d2fe; }

.po-gal { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 10px; }
.po-gal-item { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #fff; min-width: 0; }
.po-gal-img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; background: #f1f5f9; }
.po-gal-tools { display: flex; justify-content: space-between; gap: 4px; padding: 6px; }

.po-switch { display: flex; align-items: center; gap: 12px; min-height: 44px; margin-top: 14px; cursor: pointer; font-weight: 700; }
.po-switch input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.po-track { width: 48px; height: 28px; border-radius: 999px; background: #cbd5e1; position: relative; flex-shrink: 0; transition: background 0.2s ease; }
.po-track::after { content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; transition: transform 0.2s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
.po-switch input:checked + .po-track { background: #16a34a; }
.po-switch input:checked + .po-track::after { transform: translateX(20px); }

.po-note { margin: 14px 0 0; padding: 12px 14px; border-radius: 12px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; font-size: 0.88rem; line-height: 1.5; }
.po-note[data-tone="warn"] { background: #fffbeb; border-color: #fde68a; color: #92400e; }
.po-note[data-tone="bad"] { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
.po-center { text-align: center; padding: 40px 16px; color: #475569; }
.po-spin { animation: po-spin 1s linear infinite; }
@keyframes po-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .po-spin { animation: none; } .po-bar-fill, .po-chev, .po-track, .po-track::after { transition: none; } }

.po-savebar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 900; background: rgba(255,255,255,0.97); border-top: 1px solid #e2e8f0; box-shadow: 0 -6px 18px rgba(15,23,42,0.08); padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); }
.po-savebar-in { max-width: 880px; margin: 0 auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: space-between; }
.po-state { font-size: 0.82rem; font-weight: 700; color: #475569; min-width: 0; flex: 1 1 140px; overflow-wrap: anywhere; }
.po-state[data-dirty="true"] { color: #b45309; }
.po-savebar-btns { display: flex; gap: 8px; flex: 0 0 auto; }
.po-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.po-fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
`;
