// Gaya untuk Pengumuman.jsx
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

    .pg-page-wrapper { font-family: 'Inter', sans-serif; background-color: #f1f5f9; min-height: 100vh; }
    .pg-page-wrapper * { box-sizing: border-box; }

    .pg-fade-in { animation: fadeInPg 0.4s ease-out; }
    @keyframes fadeInPg { from { opacity: 0; transform: translateY(10px);} to { opacity: 1; transform: translateY(0);} }

    /* HERO */
    .page-header-premium { position: relative; overflow: hidden; padding: 56px 20px 78px; background: radial-gradient(900px 400px at 85% -20%, rgba(96,165,250,.55) 0%, rgba(96,165,250,0) 60%), linear-gradient(135deg, #1e3a8a 0%, #2563eb 60%, #3b82f6 100%); color: white; text-align: center; margin-bottom: -40px; }
    .pg-hero-blob { position: absolute; border-radius: 50%; pointer-events: none; }
    .pg-hero-blob.b1 { width: 340px; height: 340px; left: -110px; bottom: -150px; background: rgba(253,230,138,.2); filter: blur(10px); }
    .pg-hero-blob.b2 { width: 260px; height: 260px; right: -80px; top: -90px; border: 2px solid rgba(255,255,255,.18); }
    .page-header-premium::after { content: ''; position: absolute; inset: 0; background-image: radial-gradient(rgba(255,255,255,.14) 1.6px, transparent 2px); background-size: 30px 30px; pointer-events: none; -webkit-mask-image: linear-gradient(180deg, #000, transparent 85%); mask-image: linear-gradient(180deg, #000, transparent 85%); }
    .header-content-wrapper { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .header-icon-box { background: rgba(255,255,255,0.2); padding: 16px; border-radius: 22px; backdrop-filter: blur(10px); box-shadow: 0 10px 30px rgba(15,23,42,.25), inset 0 0 0 1px rgba(255,255,255,.25); }
    .page-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; }
    .page-subtitle { font-size: 1.08rem; margin: 0; opacity: 0.92; line-height: 1.6; max-width: 600px; }
    .pg-stats { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 10px; }
    .pg-stat { min-width: 120px; padding: 10px 18px; border-radius: 16px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.28); backdrop-filter: blur(8px); display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .pg-stat strong { font-size: 1.6rem; font-weight: 800; line-height: 1.1; }
    .pg-stat span { font-size: .74rem; font-weight: 600; opacity: .9; letter-spacing: .02em; }

    /* MAIN CONTENT */
    .pg-main-content { max-width: 1100px; margin: 0 auto; padding: 0 24px 60px 24px; position: relative; z-index: 5; }

    /* LOGIN NOTICE */
    .pg-anon-notice { display: flex; align-items: flex-start; gap: 10px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 12px 18px; border-radius: 14px; font-size: 0.9rem; margin-top: 56px; }
    .pg-anon-notice-icon { flex-shrink: 0; margin-top: 2px; }
    .pg-anon-notice-link { display: inline-flex; align-items: center; gap: 4px; color: #1e3a8a; font-weight: 700; text-decoration: none; vertical-align: bottom; }
    .pg-anon-notice-link:hover { text-decoration: underline; }

    /* TOOLBAR */
    .pg-toolbar { background: white; padding: 16px 20px; border-radius: 20px; box-shadow: 0 14px 30px -10px rgba(15,23,42,0.18); display: flex; gap: 14px; align-items: center; margin-bottom: 32px; border: 1px solid #e2e8f0; flex-wrap: wrap; margin-top: 56px; }
    .pg-search-box { position: relative; flex: 1; min-width: 250px; }
    .pg-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .pg-search-input { width: 100%; text-overflow: ellipsis; padding: 12px 16px 12px 44px; border-radius: 12px; border: 1px solid #cbd5e1; font-size: 0.95rem; font-family: inherit; outline: none; transition: 0.2s; }
    .pg-search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.12); }
    .pg-anon-notice + .pg-toolbar { margin-top: 16px; }

    .pg-filter-container { min-width: 0; max-width: 100%; display: flex; gap: 8px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 4px; }
    .pg-filter-container::-webkit-scrollbar { display: none; }
    .pg-filter-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border: 1px solid #e2e8f0; border-radius: 100px; background: #f8fafc; color: #475569; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: 0.2s; white-space: nowrap; font-family: inherit; }
    .pg-filter-btn:hover { background: #e2e8f0; }
    .pg-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; }
    .pg-filter-count { min-width: 20px; padding: 1px 6px; border-radius: 10px; font-size: .72rem; font-weight: 800; background: rgba(15,23,42,.08); color: inherit; text-align: center; }
    .pg-filter-btn.active .pg-filter-count { background: rgba(255,255,255,.22); }
    .pg-filter-unread { border-style: dashed; }
    .pg-markall { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; padding: 8px 14px; border-radius: 10px; border: 1px solid #bfdbfe; background: #eff6ff; color: #1d4ed8; font: inherit; font-size: .82rem; font-weight: 700; cursor: pointer; }
    .pg-markall:hover { background: #dbeafe; }
    .pg-markall:disabled { opacity: .6; cursor: wait; }
    .pg-filter-btn:focus-visible, .pg-toggle-indicator:focus-visible, .pg-link-btn:focus-visible, .pg-action-btn:focus-visible, .pg-markall:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }

    /* SOROTAN + KELOMPOK */
    .pg-featured-wrap { margin-bottom: 28px; }
    .pg-section-label { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px; font-size: .78rem; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: #b45309; }
    .pg-group { margin-bottom: 28px; }
    .pg-group-title { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; font-size: .95rem; font-weight: 800; color: #334155; }
    .pg-group-title span { padding: 2px 9px; border-radius: 10px; background: #e2e8f0; color: #475569; font-size: .74rem; font-weight: 800; }
    .pg-group-title::after { content: ''; flex: 1; height: 1px; background: #dbe2ea; }

    /* KARTU */
    .pg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
    .pg-card { --acc: #2563eb; position: relative; min-width: 0; background: white; border-radius: 18px; overflow: hidden; border: 1px solid #e2e8f0; border-left: 5px solid var(--acc); cursor: pointer; transition: transform .25s, box-shadow .25s, border-color .25s; display: flex; flex-direction: column; padding: 18px 20px; }
    .pg-card:hover { transform: translateY(-3px); box-shadow: 0 16px 28px -10px rgba(15,23,42,0.16); }
    .pg-card.unread { background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%); box-shadow: 0 0 0 1px rgba(37,99,235,.12); }
    .pg-card.unread .pg-card-title { color: #0b1220; }
    .pg-card.expanded { grid-column: 1 / -1; }
    .pg-card.featured { padding: 24px 26px; background: linear-gradient(135deg, #fffbeb 0%, #ffffff 55%); border-color: #fde68a; border-left-color: var(--acc); box-shadow: 0 14px 30px -14px rgba(180,83,9,.35); }
    .pg-card.featured .pg-card-title { font-size: 1.45rem; }
    .pg-card.featured .pg-card-desc { font-size: 1rem; color: #475569; }

    .pg-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; gap: 8px; }
    .pg-badge-kategori { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; font-size: 0.73rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
    .pg-card-flags { display: inline-flex; align-items: center; gap: 8px; }
    .pg-badge-new { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 20px; background: #dcfce7; color: #15803d; font-size: .68rem; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; }
    .pg-unread-dot { width: 10px; height: 10px; border-radius: 50%; background: #2563eb; flex-shrink: 0; box-shadow: 0 0 0 4px rgba(37,99,235,.15); }

    .pg-card-title { font-size: 1.12rem; font-weight: 800; color: #0f172a; margin: 0 0 8px; line-height: 1.3; overflow-wrap: anywhere; }
    .pg-card-desc { font-size: 0.9rem; color: #64748b; line-height: 1.65; margin: 0 0 14px; flex: 1; white-space: pre-line; overflow-wrap: anywhere; }

    .pg-card-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 14px; margin-bottom: 12px; }
    .pg-meta-text { font-size: 0.78rem; color: #64748b; display: inline-flex; align-items: center; gap: 4px; font-weight: 500; }
    .pg-meta-expiry { color: #b45309; font-weight: 600; }
    .pg-badge-target { margin-left: auto; font-size: 0.72rem; font-weight: 700; color: #475569; background: #f1f5f9; padding: 3px 9px; border-radius: 6px; max-width: 100%; overflow-wrap: anywhere; }

    .pg-card-footer { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: auto; flex-wrap: wrap; gap: 10px; }
    .pg-link-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 14px; border-radius: 10px; overflow-wrap: anywhere; font-size: 0.82rem; font-weight: 700; color: var(--acc); background: color-mix(in srgb, var(--acc) 10%, white); text-decoration: none; transition: .2s; }
    .pg-link-btn:hover { background: color-mix(in srgb, var(--acc) 18%, white); }
    .pg-toggle-indicator { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; padding: 8px 0; min-height: 40px; font-family: inherit; font-size: 0.8rem; font-weight: 600; color: #64748b; cursor: pointer; margin-left: auto; transition: 0.2s; }
    .pg-toggle-indicator:hover { color: #1e3a8a; }
    .pg-toggle-indicator svg { transition: transform 0.2s; }
    .pg-toggle-indicator.open svg { transform: rotate(180deg); }

    /* KOSONG / ERROR */
    .pg-empty-state { text-align: center; padding: 80px 20px; background: white; border-radius: 24px; border: 1px dashed #cbd5e1; }
    .pg-empty-state h3 { font-size: 1.3rem; color: #1e293b; margin: 16px 0 8px; }
    .pg-empty-state p { color: #64748b; margin: 0; }
    .pg-action-btn { display: inline-flex; align-items: center; gap: 8px; margin-top: 20px; padding: 10px 20px; border: none; border-radius: 10px; background: #1e3a8a; color: white; font-family: inherit; font-size: 0.9rem; font-weight: 700; text-decoration: none; cursor: pointer; }
    .pg-action-btn:hover { background: #1e40af; }

    /* SKELETON */
    .pg-skeleton-card { height: 220px; background: white; border-radius: 18px; border: 1px solid #e2e8f0; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .pg-skeleton-card .text { height: 16px; background: #e2e8f0; border-radius: 8px; animation: pulseSkelPg 1.5s infinite ease-in-out; }
    .pg-skeleton-card .title { height: 24px; width: 70%; }
    .pg-skeleton-card .desc.short { width: 60%; }
    @keyframes pulseSkelPg { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (prefers-reduced-motion: reduce) { .pg-fade-in, .pg-card, .pg-skeleton-card .text { animation: none; transition: none; } .pg-card:hover { transform: none; } }

    @media (max-width: 768px) {
        .page-header-premium { padding: 38px 16px 64px; }
        .page-title { font-size: 2rem; }
        .pg-stat { min-width: 96px; padding: 8px 12px; }
        .pg-toolbar { flex-direction: column; flex-wrap: nowrap; align-items: stretch; gap: 12px; padding: 12px; margin-top: 44px; margin-bottom: 20px; }
        .pg-search-box { width: 100%; min-width: 0; }
        .pg-markall { margin-left: 0; justify-content: center; }
        .pg-card-footer { flex-direction: column; align-items: flex-start; }
        .pg-toggle-indicator { margin-left: 0; }
        .pg-anon-notice + .pg-toolbar { margin-top: 16px; }
        .pg-search-input { font-size: 16px; }
        .pg-grid { grid-template-columns: minmax(0, 1fr); gap: 14px; }
        .pg-badge-target { margin-left: 0; }
        .pg-card.featured { padding: 18px; }
        .pg-card.featured .pg-card-title { font-size: 1.2rem; }
    }

    @media (max-width: 480px) {
        .pg-main-content { padding: 0 16px 40px; }
        .pg-filter-container { flex-wrap: wrap; overflow-x: visible; padding-bottom: 0; }
        .pg-card { padding: 16px; border-radius: 16px; }
        .pg-empty-state { padding: 48px 16px; }
    }
`;
