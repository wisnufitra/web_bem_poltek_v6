// Gaya halaman Direktori Organisasi (DaftarOrganisasi.jsx). Kelas berawalan do-; kartu/lencana ada di components/organisasi/organisasi.styles.js.
export const CSS_STYLES = `
    .do-page { font-family: 'Inter', sans-serif; color: #0f172a; background: #f8fafc; min-height: 100vh; }
    .do-wrap { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 20px; box-sizing: border-box; }

    /* Hero (padding atas ekstra: konten utama dimulai 65px, sedangkan Navbar setinggi 88px) */
    .do-hero { position: relative; background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); color: #ffffff; padding: 72px 0 40px; }
    .do-hero::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: linear-gradient(90deg, #facc15, #f59e0b); }
    .do-title { margin: 0 0 10px; font-size: clamp(1.7rem, 6vw, 2.6rem); font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; overflow-wrap: anywhere; }
    .do-subtitle { margin: 0 0 18px; max-width: 700px; color: #cbd5e1; font-size: clamp(0.95rem, 2.6vw, 1.08rem); line-height: 1.65; }
    .do-count { display: inline-flex; align-items: center; min-height: 32px; padding: 0 14px; border-radius: 999px; background: rgba(250, 204, 21, 0.14); border: 1px solid rgba(250, 204, 21, 0.45); color: #fde68a; font-size: 0.85rem; font-weight: 700; }

    /* Chip kategori (tab) */
    .do-tabs-bar { background: #ffffff; border-bottom: 1px solid #e2e8f0; }
    .do-tabs { position: relative; display: flex; gap: 8px; padding: 10px 20px; max-width: 1200px; margin: 0 auto; box-sizing: border-box; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
    .do-tabs::-webkit-scrollbar { display: none; }
    .do-tab { flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 8px 0 16px; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; font-family: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
    .do-tab:hover { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }
    .do-tab-count { display: inline-flex; align-items: center; justify-content: center; min-width: 26px; height: 26px; padding: 0 7px; border-radius: 999px; background: #e2e8f0; color: #0f172a; font-size: 0.78rem; font-weight: 800; box-sizing: border-box; }
    .do-tab[aria-selected="true"] { background: #0f172a; border-color: #0f172a; color: #ffffff; }
    .do-tab[aria-selected="true"] .do-tab-count { background: rgba(255, 255, 255, 0.2); color: #ffffff; }
    .do-tab.is-empty { background: #f8fafc; border-style: dashed; color: #64748b; }
    .do-tab.is-empty .do-tab-count { background: #f1f5f9; color: #64748b; }
    .do-tab.is-empty[aria-selected="true"] { background: #475569; border-color: #475569; color: #ffffff; }
    .do-tab.is-empty[aria-selected="true"] .do-tab-count { background: rgba(255, 255, 255, 0.2); color: #ffffff; }

    /* Filter */
    .do-main { padding: 22px 0 64px; }
    .do-filters { display: flex; flex-direction: column; gap: 12px; }
    .do-search { position: relative; }
    .do-search-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #64748b; pointer-events: none; }
    .do-input { width: 100%; min-height: 48px; padding: 0 48px 0 42px; border: 1px solid #cbd5e1; border-radius: 12px; background: #ffffff; color: #0f172a; font-family: inherit; font-size: 16px; box-sizing: border-box; }
    .do-input::placeholder { color: #64748b; }
    .do-input:focus-visible { outline: 2px solid #3b82f6; outline-offset: 1px; border-color: #3b82f6; }
    .do-clear { position: absolute; right: 2px; top: 50%; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 0; border-radius: 10px; background: transparent; color: #475569; cursor: pointer; }
    .do-clear:hover { background: #f1f5f9; }
    .do-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
    .do-check { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; font-size: 0.92rem; font-weight: 600; cursor: pointer; }
    .do-check input { width: 20px; height: 20px; margin: 0; accent-color: #16a34a; cursor: pointer; flex-shrink: 0; }
    .do-check:has(input:checked) { background: #dcfce7; border-color: #86efac; color: #14532d; }
    .do-check:has(input:focus-visible) { outline: 2px solid #3b82f6; outline-offset: 2px; }
    .do-sort { display: inline-flex; align-items: center; gap: 8px; color: #475569; font-size: 0.9rem; font-weight: 600; min-width: 0; }
    .do-select { min-height: 44px; padding: 0 12px; border: 1px solid #cbd5e1; border-radius: 12px; background: #ffffff; color: #0f172a; font-family: inherit; font-size: 16px; max-width: 100%; }
    .do-select:focus-visible { outline: 2px solid #3b82f6; outline-offset: 1px; }
    .do-tagbar { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .do-tagbar-label { flex-shrink: 0; color: #475569; font-size: 0.85rem; font-weight: 700; }
    .do-tagchips { display: flex; flex-wrap: wrap; gap: 0 4px; min-width: 0; }
    .do-tagchip { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; padding: 0 2px; border: 0; background: transparent; font-family: inherit; cursor: pointer; }
    .do-tagchip-pill { display: inline-block; padding: 5px 12px; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; font-size: 0.82rem; font-weight: 700; transition: background-color 0.15s ease, color 0.15s ease; }
    .do-tagchip:hover .do-tagchip-pill { background: #eff6ff; border-color: #93c5fd; }
    .do-tagchip[aria-pressed="true"] .do-tagchip-pill { background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }
    .do-resultsbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin-top: 4px; }
    .do-results { margin: 0; color: #475569; font-size: 0.9rem; font-weight: 600; }
    .do-reset { min-height: 44px; }

    /* Daftar kartu */
    .do-panel { margin-top: 14px; }
    .do-h2 { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
    .do-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); gap: 18px; margin: 0; padding: 0; list-style: none; }
    .do-grid > li { min-width: 0; display: flex; }
    .do-grid > li > .org-card { flex: 1; }

    /* Kerangka pemuatan */
    .do-skel-card { flex: 1; min-width: 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; padding-bottom: 16px; }
    .do-skel-banner { height: 92px; border-radius: 0; }
    .do-skel-logo { width: 64px; height: 64px; border-radius: 50%; margin: -32px 16px 0; border: 3px solid #ffffff; box-sizing: border-box; position: relative; }
    .do-skel-line { height: 14px; margin: 12px 16px 0; }
    .do-skel-line.w60 { width: 60%; }
    .do-skel-line.w90 { width: calc(100% - 32px); }
    .do-skel-line.w40 { width: 40%; height: 36px; border-radius: 12px; }

    /* Keadaan kosong / galat */
    .do-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 44px 20px; text-align: center; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 16px; color: #475569; }
    .do-state-icon { color: #94a3b8; }
    .do-state-title { margin: 4px 0 0; font-size: 1.1rem; font-weight: 800; color: #0f172a; }
    .do-state-desc { margin: 0 0 8px; max-width: 460px; line-height: 1.6; }
    .do-state--error { border-style: solid; border-color: #fecaca; background: #fef2f2; }
    .do-state--error .do-state-icon { color: #dc2626; }

    @media (max-width: 480px) {
        .do-wrap { padding: 0 16px; }
        .do-tabs { padding: 10px 16px; }
        .do-hero { padding-bottom: 30px; }
        .do-sort { width: 100%; }
        .do-select { flex: 1; min-width: 0; }
        .do-tagbar { flex-direction: column; align-items: stretch; gap: 0; }
        .do-tagchips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
        .do-tagchips::-webkit-scrollbar { display: none; }
        .do-tagchip { flex-shrink: 0; }
    }
`;
