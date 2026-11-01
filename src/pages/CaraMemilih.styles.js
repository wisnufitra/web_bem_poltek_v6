// Gaya halaman publik "Cara Memilih" (CaraMemilih.jsx). Semua kelas berawalan cm- supaya tidak bocor ke halaman lain.
export const CSS_STYLES = `
    .cm-page { font-family: 'Inter', sans-serif; color: #0f172a; background: #f8fafc; min-height: 100vh; overflow-x: clip; }
    .cm-wrap { width: 100%; max-width: 980px; margin: 0 auto; padding: 0 20px; box-sizing: border-box; }

    /* Hero (padding atas ekstra: konten utama dimulai 65px, sedangkan Navbar setinggi 88px) */
    .cm-hero { background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); color: #ffffff; padding: 72px 0 52px; position: relative; }
    .cm-hero::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: linear-gradient(90deg, #facc15, #f59e0b); }
    .cm-eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px; background: rgba(250, 204, 21, 0.14); border: 1px solid rgba(250, 204, 21, 0.4); color: #fde68a; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
    .cm-title { margin: 16px 0 12px; font-size: clamp(2rem, 6vw, 3rem); font-weight: 800; line-height: 1.12; letter-spacing: -0.02em; }
    .cm-subtitle { margin: 0 0 26px; max-width: 680px; color: #cbd5e1; font-size: clamp(0.98rem, 2.6vw, 1.12rem); line-height: 1.65; }
    .cm-cta-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .cm-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 20px; border-radius: 12px; border: 1px solid transparent; font-family: inherit; font-size: 0.95rem; font-weight: 700; text-decoration: none; cursor: pointer; transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease; box-sizing: border-box; }
    .cm-btn:hover { transform: translateY(-1px); }
    .cm-btn-primary { background: #facc15; color: #1e293b; }
    .cm-btn-primary:hover { background: #fde047; }
    .cm-btn-ghost { background: rgba(255, 255, 255, 0.1); border-color: rgba(255, 255, 255, 0.28); color: #ffffff; }
    .cm-btn-ghost:hover { background: rgba(255, 255, 255, 0.18); }
    .cm-btn-link { background: transparent; color: #cbd5e1; font-weight: 600; padding: 0 8px; }
    .cm-btn-link:hover { color: #ffffff; transform: none; }

    /* Navigasi bagian */
    .cm-chips-bar { position: sticky; top: 88px; z-index: 40; background: rgba(248, 250, 252, 0.94); backdrop-filter: blur(6px); border-bottom: 1px solid #e2e8f0; }
    .cm-chips { display: flex; gap: 8px; padding: 10px 20px; margin: 0 auto; max-width: 980px; box-sizing: border-box; overflow-x: auto; scrollbar-width: none; }
    .cm-chips::-webkit-scrollbar { display: none; }
    .cm-chip { flex-shrink: 0; display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: 999px; background: #ffffff; border: 1px solid #cbd5e1; color: #334155; font-size: 0.88rem; font-weight: 600; text-decoration: none; transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
    .cm-chip:hover { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }

    .cm-main { padding: 28px 0 56px; }
    .cm-section { margin-top: 44px; scroll-margin-top: 150px; }
    .cm-h2 { margin: 0 0 8px; font-size: clamp(1.4rem, 4vw, 1.8rem); font-weight: 800; letter-spacing: -0.01em; color: #0f172a; }
    .cm-lead { margin: 0 0 22px; color: #475569; font-size: 1rem; line-height: 1.65; max-width: 720px; }

    /* Pemberitahuan jadwal */
    .cm-notice { display: flex; gap: 14px; align-items: flex-start; padding: 16px 18px; border-radius: 16px; background: #fffbeb; border: 1px solid #fde68a; }
    .cm-notice-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex-shrink: 0; border-radius: 12px; background: #fef3c7; color: #b45309; }
    .cm-notice-title { margin: 0 0 4px; font-size: 1rem; font-weight: 700; color: #78350f; }
    .cm-notice-desc { margin: 0 0 8px; color: #92400e; font-size: 0.93rem; line-height: 1.6; }
    .cm-textlink { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; color: #1d4ed8; font-weight: 700; font-size: 0.93rem; text-decoration: none; }
    .cm-textlink:hover { text-decoration: underline; }

    /* Langkah */
    .cm-steps { list-style: none; margin: 0; padding: 0; counter-reset: cmstep; }
    .cm-step { position: relative; display: grid; grid-template-columns: 48px 1fr; column-gap: 16px; padding-bottom: 18px; }
    .cm-step:last-child { padding-bottom: 0; }
    .cm-step::before { content: ''; position: absolute; left: 23px; top: 48px; bottom: 0; width: 2px; background: #cbd5e1; }
    .cm-step:last-child::before { display: none; }
    .cm-step-num { display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 50%; background: #1e3a8a; color: #ffffff; font-size: 1.1rem; font-weight: 800; box-shadow: 0 0 0 5px #f8fafc; position: relative; z-index: 1; }
    .cm-step.is-day .cm-step-num { background: #f59e0b; color: #1e293b; }
    .cm-step.is-after .cm-step-num { background: #15803d; }
    .cm-step-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 18px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); min-width: 0; }
    .cm-step-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-bottom: 6px; }
    .cm-step-icon { display: inline-flex; color: #2563eb; }
    .cm-step-title { margin: 0; font-size: 1.08rem; font-weight: 700; color: #0f172a; }
    .cm-tag { display: inline-block; padding: 2px 10px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 0.72rem; font-weight: 700; }
    .cm-step.is-day .cm-tag { background: #fffbeb; color: #b45309; }
    .cm-step.is-after .cm-tag { background: #f0fdf4; color: #15803d; }
    .cm-step-body { margin: 0; color: #475569; font-size: 0.96rem; line-height: 1.7; overflow-wrap: anywhere; }

    /* Jalur: tab */
    .cm-tabs { display: flex; gap: 6px; padding: 5px; margin-bottom: 14px; background: #e2e8f0; border-radius: 14px; }
    .cm-tab { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 12px; border: none; border-radius: 10px; background: transparent; color: #475569; font-family: inherit; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease; }
    .cm-tab:hover { color: #0f172a; }
    .cm-tab[aria-selected="true"] { background: #ffffff; color: #1d4ed8; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.15); }
    .cm-panel { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px 22px; }
    .cm-panel-heading { margin: 0 0 14px; font-size: 1.12rem; font-weight: 700; color: #0f172a; }
    .cm-ol { margin: 0; padding: 0; list-style: none; counter-reset: cmitem; }
    .cm-ol li { position: relative; counter-increment: cmitem; padding: 0 0 14px 40px; color: #334155; font-size: 0.97rem; line-height: 1.65; overflow-wrap: anywhere; }
    .cm-ol li:last-child { padding-bottom: 0; }
    .cm-ol li::before { content: counter(cmitem); position: absolute; left: 0; top: 0; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; background: #dbeafe; color: #1d4ed8; font-size: 0.82rem; font-weight: 800; }
    .cm-warn { display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; padding: 12px 14px; border-radius: 12px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; font-size: 0.92rem; line-height: 1.55; }
    .cm-warn svg { flex-shrink: 0; margin-top: 2px; }

    /* Persiapan + keamanan */
    .cm-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .cm-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px 22px; min-width: 0; }
    .cm-card-title { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; font-size: 1.1rem; font-weight: 700; color: #0f172a; }
    .cm-card-title svg { color: #2563eb; flex-shrink: 0; }
    .cm-card.is-secure .cm-card-title svg { color: #15803d; }
    .cm-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 12px; }
    .cm-list li { display: flex; gap: 10px; align-items: flex-start; color: #334155; font-size: 0.95rem; line-height: 1.6; overflow-wrap: anywhere; }
    .cm-list li svg { flex-shrink: 0; margin-top: 3px; color: #16a34a; }
    .cm-card.is-secure .cm-list li svg { color: #2563eb; }

    /* Tanya jawab (details/summary bawaan: bisa dioperasikan keyboard tanpa JavaScript) */
    .cm-faq { display: flex; flex-direction: column; gap: 10px; }
    .cm-faq-item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; }
    .cm-faq-item[open] { border-color: #93c5fd; box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08); }
    .cm-faq-q { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; padding: 12px 16px; cursor: pointer; list-style: none; color: #0f172a; font-size: 0.99rem; font-weight: 700; line-height: 1.45; }
    .cm-faq-q::-webkit-details-marker { display: none; }
    .cm-faq-q:hover { background: #f8fafc; }
    .cm-faq-chevron { flex-shrink: 0; color: #64748b; transition: transform 0.2s ease; }
    .cm-faq-item[open] .cm-faq-chevron { transform: rotate(180deg); }
    .cm-faq-a { margin: 0; padding: 0 16px 16px; color: #475569; font-size: 0.95rem; line-height: 1.7; overflow-wrap: anywhere; }

    /* Bantuan */
    .cm-help { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-top: 44px; padding: 24px; border-radius: 20px; background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); color: #ffffff; }
    .cm-help-text { flex: 1 1 320px; min-width: 0; }
    .cm-help-title { margin: 0 0 6px; font-size: 1.3rem; font-weight: 800; }
    .cm-help-desc { margin: 0; color: #cbd5e1; font-size: 0.97rem; line-height: 1.65; }
    .cm-help-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .cm-updated { margin: 22px 0 0; color: #64748b; font-size: 0.84rem; line-height: 1.6; text-align: center; }

    /* Fokus keyboard */
    .cm-page a:focus-visible, .cm-page button:focus-visible, .cm-page summary:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }

    @media (max-width: 760px) {
        .cm-cards { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 520px) {
        .cm-wrap { padding: 0 16px; }
        .cm-chips { padding: 10px 16px; }
        .cm-hero { padding: 64px 0 40px; }
        .cm-btn { flex: 1 1 100%; }
        .cm-btn-link { flex: 1 1 100%; }
        .cm-step { grid-template-columns: 38px 1fr; column-gap: 12px; }
        .cm-step::before { left: 18px; top: 38px; }
        .cm-step-num { width: 38px; height: 38px; font-size: 0.95rem; box-shadow: 0 0 0 4px #f8fafc; }
        .cm-step-card, .cm-panel, .cm-card { padding: 14px 15px; }
        .cm-tab { font-size: 0.86rem; padding: 0 6px; gap: 6px; }
        .cm-ol li { padding-left: 36px; }
        .cm-help { padding: 20px 16px; }
        .cm-help-actions .cm-btn { flex: 1 1 100%; }
    }
    @media (prefers-reduced-motion: reduce) {
        .cm-btn, .cm-faq-chevron, .cm-chip, .cm-tab { transition: none; }
        .cm-btn:hover { transform: none; }
    }
`;
