// Gaya untuk PanitiaRingkasan.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    :root {
        --color-primary: #1e3a8a;
        --color-primary-dark: #172554;
        --color-accent: #d97706;
        --color-text-dark: #0f172a;
        --color-text-medium: #334155;
        --color-text-light: #64748b;
        --color-bg-body: #f1f5f9;
        --color-border: #e2e8f0;
        --radius-md: 8px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .ringkasan-page-wrapper { font-family: 'Inter', sans-serif; padding: 24px; box-sizing: border-box; color: var(--color-text-dark); background-color: var(--color-bg-body); min-height: 100vh; min-width: 0; max-width: 100%;}
    .ringkasan-page-wrapper * { box-sizing: border-box; }
    /* Akar pemotongan di HP: anak grid/flex tidak boleh lebih lebar dari kolomnya (min-width bawaan = lebar isi). */
    .ringkasan-page-wrapper .page-header > *, .ringkasan-page-wrapper .hero-insights > *, .ringkasan-page-wrapper .two-column-grid > *,
    .ringkasan-page-wrapper .charts-grid > *, .ringkasan-page-wrapper .stats-grid > *, .ringkasan-page-wrapper .quick-stats-row > *,
    .ringkasan-page-wrapper .kiosk-grid > *, .ringkasan-page-wrapper .insight-pill > div, .ringkasan-page-wrapper .stat-card > div { min-width: 0; }
    .ringkasan-page-wrapper .page-title, .ringkasan-page-wrapper .page-subtitle, .ringkasan-page-wrapper .card-title, .ringkasan-page-wrapper .section-title { overflow-wrap: anywhere; }
    .ringkasan-page-wrapper .card-title svg, .ringkasan-page-wrapper .section-title svg, .ringkasan-page-wrapper .terminal-header svg { flex-shrink: 0; }
    .ringkasan-page-wrapper .recharts-responsive-container { max-width: 100%; min-width: 0; }
    
    .ringkasan-page-wrapper .guard-container { background: white; padding: 60px 24px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .ringkasan-page-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800;}
    .ringkasan-page-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .ringkasan-page-wrapper .guard-container.warning { border-color: #fde047; }
    
    .ringkasan-page-wrapper .page-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .ringkasan-page-wrapper .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .ringkasan-page-wrapper .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 4px 0 0 0; }
    .ringkasan-page-wrapper .header-actions { display: flex; flex-direction: column; gap: 12px; }
    
    .ringkasan-page-wrapper .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.95rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .ringkasan-page-wrapper .btn-primary { background-color: var(--color-primary); color: white; } .ringkasan-page-wrapper .btn-primary:hover { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .ringkasan-page-wrapper .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .ringkasan-page-wrapper .btn-secondary:hover { background-color: var(--color-bg-body); transform: translateY(-2px);}
    .ringkasan-page-wrapper .btn-small { padding: 0; width: 40px; height: 40px; min-width: unset; }

    /* Hero Insights */
    .ringkasan-page-wrapper .hero-insights { display: flex; flex-direction: column; gap: 24px; margin-bottom: 32px; }
    .ringkasan-page-wrapper .turnout-box { background: linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary) 100%); color: white; padding: 32px; border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); position: relative; overflow: hidden;}
    .ringkasan-page-wrapper .turnout-content { position: relative; z-index: 2; }
    .ringkasan-page-wrapper .turnout-content h3 { margin: 0 0 20px; font-size: 1.15rem; color: #e2e8f0; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;}
    .ringkasan-page-wrapper .turnout-bar-container { position: relative; }
    .ringkasan-page-wrapper .turnout-bar-bg { background: rgba(255,255,255,0.15); height: 20px; border-radius: 20px; overflow: hidden; }
    .ringkasan-page-wrapper .turnout-bar-fill { background: var(--color-accent); height: 100%; border-radius: 20px; transition: width 1s cubic-bezier(0.4, 0, 0.2, 1); }
    .ringkasan-page-wrapper .turnout-text { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 16px; }
    .ringkasan-page-wrapper .turnout-text .percent { font-size: 3rem; font-weight: 800; line-height: 1; color: #ffffff; }
    .ringkasan-page-wrapper .turnout-text .detail { font-size: 1rem; color: #cbd5e1; font-weight: 500; }
    .ringkasan-page-wrapper .turnout-text .detail strong { color: white; font-weight: 800; }
    
    .ringkasan-page-wrapper .quick-stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 24px; align-items: stretch; }
    .ringkasan-page-wrapper .insight-pill { min-width: 0; display: flex; align-items: center; gap: 16px; background: white; border: 1px solid var(--color-border); padding: 20px; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); border-left: 4px solid var(--color-primary);}
    .ringkasan-page-wrapper .insight-pill.warning-pill { border-left-color: #ef4444; }
    .ringkasan-page-wrapper .pill-icon { width: 56px; height: 56px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .ringkasan-page-wrapper .pill-icon.win { background: #fef3c7; color: var(--color-accent); border: 1px solid #fde68a;}
    .ringkasan-page-wrapper .pill-icon.alert { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;}
    .ringkasan-page-wrapper .insight-pill span { display: block; font-size: 0.8rem; color: var(--color-text-light); font-weight: 700; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px;}
    .ringkasan-page-wrapper .insight-pill strong { display: block; font-size: 1.25rem; color: var(--color-text-dark); font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
    .ringkasan-page-wrapper .insight-pill small { display: block; color: #ef4444; font-weight: 600; font-size: 0.85rem; margin-top: 4px;}

    /* Layout 2 Kolom (Kiosk & Terminal) */
    .ringkasan-page-wrapper .two-column-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; margin-bottom: 24px; }
    
    /* Monitor Kiosk */
    .ringkasan-page-wrapper .monitor-kiosk-section { margin-bottom: 24px; background: #0f172a; padding: 24px; border-radius: var(--radius-lg); color: white; box-shadow: var(--shadow-md); border: 1px solid #1e293b;}
    .ringkasan-page-wrapper .section-header-dark { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #334155; padding-bottom: 16px; }
    .ringkasan-page-wrapper .section-title { margin: 0; font-size: 1.15rem; display: flex; align-items: center; gap: 10px; color: #f8fafc; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .ringkasan-page-wrapper .live-indicator { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; font-weight: 700; color: #10b981; letter-spacing: 1px; background: rgba(16, 185, 129, 0.1); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(16, 185, 129, 0.3);}
    .ringkasan-page-wrapper .pulse-dot { width: 8px; height: 8px; background: #10b981; border-radius: 50%; box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); animation: pulse-green 1.5s infinite; }
    @keyframes pulse-green { to { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); } }

    .ringkasan-page-wrapper .kiosk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 16px; }
    .ringkasan-page-wrapper .kiosk-card { background: #1e293b; border-radius: var(--radius-md); border: 2px solid #334155; overflow: hidden; position: relative; }
    .ringkasan-page-wrapper .kiosk-card.occupied { border-color: #3b82f6; box-shadow: 0 0 20px rgba(59,130,246,0.15); background: linear-gradient(180deg, #1e293b 0%, #172554 100%);}
    .ringkasan-page-wrapper .kiosk-header { display: flex; justify-content: space-between; padding: 12px 16px; background: rgba(0,0,0,0.4); align-items: center; border-bottom: 1px solid rgba(255,255,255,0.05);}
    .ringkasan-page-wrapper .kiosk-id { font-weight: 800; color: #cbd5e1; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 1px;}
    .ringkasan-page-wrapper .btn-kiosk-cancel { background: transparent; border: none; color: #fca5a5; cursor: pointer; padding: 0; display: flex; transition: 0.2s; }
    .ringkasan-page-wrapper .btn-kiosk-cancel:hover { color: #ef4444; transform: scale(1.1); }
    .ringkasan-page-wrapper .kiosk-body { padding: 16px; }
    .ringkasan-page-wrapper .kiosk-voter { margin: 0 0 8px; font-weight: 700; color: white; font-size: 1.05rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ringkasan-page-wrapper .kiosk-token { margin: 0 0 12px; font-size: 0.8rem; color: #94a3b8; }
    .ringkasan-page-wrapper .kiosk-token strong { color: var(--color-accent); font-family: monospace; letter-spacing: 2px; font-size: 1rem;}
    .ringkasan-page-wrapper .status-in-progress { display: inline-flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 700; color: #38bdf8; background: rgba(56, 189, 248, 0.1); padding: 4px 10px; border-radius: 20px;}
    .ringkasan-page-wrapper .empty-body { text-align: center; color: #475569; font-weight: 600; font-size: 0.95rem; padding: 30px 16px; text-transform: uppercase; letter-spacing: 1px;}

    /* Terminal Log */
    .ringkasan-page-wrapper .terminal-card { background: #020617; border-radius: var(--radius-lg); border: 1px solid #1e293b; height: 100%; display: flex; flex-direction: column; overflow: hidden; font-family: monospace; box-shadow: var(--shadow-md);}
    .ringkasan-page-wrapper .terminal-header { background: #0f172a; padding: 16px 20px; color: #10b981; font-size: 0.9rem; font-weight: 700; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #1e293b; text-transform: uppercase; letter-spacing: 1px;}
    .ringkasan-page-wrapper .terminal-body { padding: 20px; flex: 1; overflow-y: auto; max-height: 320px; font-size: 0.85rem; line-height: 1.7; }
    .ringkasan-page-wrapper .terminal-line { margin-bottom: 8px; overflow-wrap: anywhere; }
    .ringkasan-page-wrapper .t-time { color: #64748b; }
    .ringkasan-page-wrapper .t-user { color: #38bdf8; font-weight: 700; margin-left: 6px; }
    .ringkasan-page-wrapper .t-action { color: #e2e8f0; margin-left: 6px; }
    .ringkasan-page-wrapper .cursor-blink { animation: blink 1s step-end infinite; color: #10b981; font-weight: 900;}
    @keyframes blink { 50% { opacity: 0; } }

    /* Stats Grid */
    .ringkasan-page-wrapper .stats-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
    .ringkasan-page-wrapper .stat-card { display: flex; align-items: center; gap: 16px; padding: 20px; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); min-width: 0; }
    .ringkasan-page-wrapper .stat-title { overflow-wrap: anywhere; }
    .ringkasan-page-wrapper .stat-icon-wrapper { border-radius: var(--radius-md); width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .ringkasan-page-wrapper .stat-title { margin: 0; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .ringkasan-page-wrapper .stat-value { margin: 4px 0 0; font-size: 1.8rem; font-weight: 800; line-height: 1; }
    
    /* Charts */
    .ringkasan-page-wrapper .charts-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
    .ringkasan-page-wrapper .card { background-color: #ffffff; padding: 24px; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); }
    .ringkasan-page-wrapper .card-header-flex { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; border-bottom: 1px solid var(--color-border); padding-bottom: 16px;}
    .ringkasan-page-wrapper .card-title { margin: 0; color: var(--color-text-dark); font-size: 1.2rem; font-weight: 800; display: flex; align-items: center; gap: 10px; text-transform: uppercase; letter-spacing: 0.5px;}
    
    .ringkasan-page-wrapper .empty-state { text-align: center; color: var(--color-text-light); padding: 48px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; border: 2px dashed var(--color-border); border-radius: var(--radius-md);}
    .ringkasan-page-wrapper .empty-state svg { color: var(--color-border); margin-bottom: 16px; }
    .ringkasan-page-wrapper .empty-state p { font-size: 1rem; font-weight: 600; margin: 0; }
    
    .ringkasan-page-wrapper .hidden-results-placeholder { height: 320px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: var(--color-bg-body); border-radius: var(--radius-md); border: 2px dashed var(--color-border); text-align: center;}
    .ringkasan-page-wrapper .icon-wrap { background-color: white; border-radius: 50%; padding: 20px; margin-bottom: 20px; box-shadow: var(--shadow-sm); border: 1px solid var(--color-border);}
    .ringkasan-page-wrapper .hidden-results-placeholder h4 { color: var(--color-text-dark); margin: 0 0 8px; font-size: 1.25rem; font-weight: 800; text-transform: uppercase;}
    .ringkasan-page-wrapper .hidden-results-placeholder p { color: var(--color-text-medium); margin: 0 0 24px; font-size: 0.95rem; }
    
    @media (min-width: 1024px) {
        .ringkasan-page-wrapper .page-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .ringkasan-page-wrapper .header-actions { flex-direction: row; }
        .ringkasan-page-wrapper .hero-insights { flex-direction: row; }
        .ringkasan-page-wrapper .turnout-box { flex: 1; }
        .ringkasan-page-wrapper .quick-stats-row { flex: 2; overflow-x: visible; }
        .ringkasan-page-wrapper .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ringkasan-page-wrapper .charts-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ringkasan-page-wrapper .card-span-full { grid-column: 1 / -1; }
        .ringkasan-page-wrapper .two-column-grid { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); }
    }

    /* Tablet kecil & HP: jarak lebih rapat, judul lebih kecil, isi tidak melewati tepi layar. */
    @media (max-width: 767px) {
        .ringkasan-page-wrapper { padding: 4px 0 16px; background: transparent; min-height: 0; }
        .ringkasan-page-wrapper .page-header { margin-bottom: 20px; gap: 12px; }
        .ringkasan-page-wrapper .page-title { font-size: clamp(1.25rem, 5.5vw, 1.6rem); line-height: 1.2; letter-spacing: 0; }
        .ringkasan-page-wrapper .page-subtitle { font-size: 0.95rem; }
        .ringkasan-page-wrapper .btn { min-height: 44px; }
        .ringkasan-page-wrapper .btn-small { width: 44px; height: 44px; flex-shrink: 0; }
        .ringkasan-page-wrapper .hero-insights { gap: 16px; margin-bottom: 20px; }
        .ringkasan-page-wrapper .turnout-box { padding: 20px; }
        .ringkasan-page-wrapper .turnout-content h3 { font-size: 1rem; margin-bottom: 14px; overflow-wrap: anywhere; }
        .ringkasan-page-wrapper .turnout-text { flex-wrap: wrap; gap: 4px 16px; align-items: baseline; }
        .ringkasan-page-wrapper .turnout-text .percent { font-size: 2.4rem; }
        .ringkasan-page-wrapper .turnout-text .detail { font-size: 0.95rem; }
        .ringkasan-page-wrapper .quick-stats-row { gap: 12px; }
        .ringkasan-page-wrapper .insight-pill { padding: 14px; gap: 12px; }
        .ringkasan-page-wrapper .pill-icon { width: 44px; height: 44px; }
        .ringkasan-page-wrapper .insight-pill span { font-size: 0.75rem; }
        .ringkasan-page-wrapper .insight-pill strong { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; font-size: 1.1rem; }
        .ringkasan-page-wrapper .insight-pill small { font-size: 0.8rem; }
        .ringkasan-page-wrapper .two-column-grid { gap: 16px; margin-bottom: 16px; }
        .ringkasan-page-wrapper .monitor-kiosk-section { padding: 16px; margin-bottom: 16px; }
        .ringkasan-page-wrapper .section-header-dark { flex-wrap: wrap; gap: 8px 12px; margin-bottom: 14px; padding-bottom: 12px; }
        .ringkasan-page-wrapper .section-title, .ringkasan-page-wrapper .card-title { font-size: 1rem; }
        .ringkasan-page-wrapper .kiosk-header { padding: 4px 12px 4px 16px; min-height: 44px; }
        .ringkasan-page-wrapper .btn-kiosk-cancel { min-width: 44px; min-height: 44px; align-items: center; justify-content: center; margin-right: -12px; }
        .ringkasan-page-wrapper .terminal-header { padding: 12px 16px; font-size: 0.8rem; flex-wrap: wrap; }
        .ringkasan-page-wrapper .terminal-body { padding: 14px 16px; font-size: 0.875rem; line-height: 1.6; max-height: 260px; }
        .ringkasan-page-wrapper .stats-grid { gap: 12px; }
        .ringkasan-page-wrapper .stat-card { padding: 14px; gap: 12px; }
        .ringkasan-page-wrapper .stat-icon-wrapper { width: 44px; height: 44px; }
        .ringkasan-page-wrapper .stat-value { font-size: 1.5rem; }
        .ringkasan-page-wrapper .charts-grid { gap: 16px; }
        .ringkasan-page-wrapper .card { padding: 16px; }
        .ringkasan-page-wrapper .card-header-flex { gap: 12px; margin-bottom: 16px; padding-bottom: 12px; }
        .ringkasan-page-wrapper .card-header-flex > .card-title { flex: 1; min-width: 0; }
        .ringkasan-page-wrapper .hidden-results-placeholder { height: auto; min-height: 260px; padding: 20px 16px; }
        .ringkasan-page-wrapper .guard-container { padding: 32px 16px; margin: 16px auto; }
    }

    /* HP sempit: kartu angka tumpuk satu kolom supaya teks panjang ("Validasi Suara Masuk") tidak terpotong. */
    @media (max-width: 420px) {
        .ringkasan-page-wrapper .stats-grid { grid-template-columns: minmax(0, 1fr); }
    }
`;
