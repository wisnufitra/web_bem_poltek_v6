// Gaya bersama komponen organisasi (kartu, lencana, logo, tautan sosial, tombol). Semua kelas berawalan org- agar tidak bocor ke halaman lain.
// Dimuat lewat <InlineCss css={ORG_SHARED_CSS} /> (aman CSP: tanpa atribut style/blok style inline).
export const ORG_SHARED_CSS = `
    .org-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

    /* Lencana */
    .org-badge { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 3px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 700; line-height: 1.35; overflow-wrap: anywhere; box-sizing: border-box; }
    .org-cat-bem { background: #dbeafe; color: #1e40af; }
    .org-cat-dpm { background: #ede9fe; color: #5b21b6; }
    .org-cat-mm { background: #fef3c7; color: #92400e; }
    .org-cat-hima { background: #d1fae5; color: #065f46; }
    .org-cat-ukm { background: #ffe4e6; color: #9f1239; }
    .org-cat-other { background: #e2e8f0; color: #334155; }
    .org-open-badge { background: #dcfce7; color: #14532d; box-shadow: inset 0 0 0 1px #86efac; }
    .org-open-dot { width: 8px; height: 8px; border-radius: 50%; background: #16a34a; flex-shrink: 0; }
    .org-year { display: inline-flex; align-items: center; gap: 4px; font-size: 0.78rem; color: #475569; font-weight: 600; }
    .org-year-badge { background: rgba(255, 255, 255, 0.92); color: #334155; }

    /* Gradasi per kategori (banner kosong dan latar inisial logo) */
    .org-grad-bem { background: linear-gradient(135deg, #1e3a8a, #3b82f6); }
    .org-grad-dpm { background: linear-gradient(135deg, #4c1d95, #8b5cf6); }
    .org-grad-mm { background: linear-gradient(135deg, #78350f, #d97706); }
    .org-grad-hima { background: linear-gradient(135deg, #064e3b, #059669); }
    .org-grad-ukm { background: linear-gradient(135deg, #881337, #e11d48); }
    .org-grad-other { background: linear-gradient(135deg, #0f172a, #475569); }

    .org-banner { position: relative; overflow: hidden; }
    .org-banner-img { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; display: block; }

    /* Logo bulat; bila kosong/rusak tampil inisial */
    .org-logo { position: relative; z-index: 1; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 50%; overflow: hidden; background: #ffffff; border: 3px solid #ffffff; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.18); color: #ffffff; font-weight: 800; box-sizing: border-box; }
    .org-logo--md { width: 64px; height: 64px; font-size: 1.3rem; }
    .org-logo--lg { width: 104px; height: 104px; font-size: 2rem; }
    .org-logo-img { width: 100%; height: 100%; object-fit: cover; display: block; background: #ffffff; }
    .org-logo-initials { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; letter-spacing: 0.02em; }

    /* Tombol */
    .org-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 18px; border-radius: 12px; border: 1px solid transparent; font-family: inherit; font-size: 0.92rem; font-weight: 700; line-height: 1.2; text-decoration: none; cursor: pointer; box-sizing: border-box; transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease; }
    .org-btn:hover { transform: translateY(-1px); }
    .org-btn-primary { background: #0f172a; color: #ffffff; }
    .org-btn-primary:hover { background: #1e293b; }
    .org-btn-accent { background: #facc15; color: #1e293b; }
    .org-btn-accent:hover { background: #fde047; }
    .org-btn-soft { background: #ffffff; color: #1e293b; border-color: #cbd5e1; }
    .org-btn-soft:hover { background: #f1f5f9; border-color: #94a3b8; }

    /* Tautan sosial */
    .org-social { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .org-social-link { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 12px; background: #f1f5f9; color: #334155; text-decoration: none; transition: background-color 0.15s ease, color 0.15s ease; }
    .org-social-link:hover { background: #dbeafe; color: #1e3a8a; }
    .org-social--list { flex-direction: column; gap: 8px; }
    .org-social-item { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 6px 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; color: #0f172a; text-decoration: none; font-size: 0.92rem; font-weight: 600; min-width: 0; }
    .org-social-item:hover { background: #eff6ff; border-color: #93c5fd; }
    .org-social-item-label { color: #475569; font-weight: 500; overflow-wrap: anywhere; min-width: 0; }
    .org-social-item svg, .org-social-link svg { flex-shrink: 0; }

    /* Tag */
    .org-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .org-tag { display: inline-block; max-width: 100%; padding: 2px 10px; border-radius: 999px; background: #f1f5f9; color: #475569; font-size: 0.74rem; font-weight: 600; overflow-wrap: anywhere; }

    /* Kartu organisasi */
    .org-card { display: flex; flex-direction: column; min-width: 0; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06); transition: box-shadow 0.2s ease, transform 0.2s ease; }
    .org-card:hover { box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12); transform: translateY(-2px); }
    .org-card-banner { height: 92px; }
    .org-card-body { display: flex; flex-direction: column; gap: 10px; flex: 1; min-width: 0; padding: 0 16px 12px; }
    .org-card-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin-top: -32px; }
    .org-card-name { margin: 0; font-size: 1.05rem; font-weight: 800; line-height: 1.3; color: #0f172a; overflow-wrap: anywhere; }
    .org-card-badges { display: flex; flex-wrap: wrap; gap: 6px; }
    .org-card-blurb { margin: 0; color: #475569; font-size: 0.9rem; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
    .org-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 0 16px 16px; }
    .org-card-foot .org-btn { flex: 1 1 auto; }

    /* Kerangka pemuatan */
    .org-skel { background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 37%, #e2e8f0 63%); background-size: 400% 100%; animation: org-shimmer 1.4s ease infinite; border-radius: 8px; }
    @keyframes org-shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

    @media (prefers-reduced-motion: reduce) {
        .org-skel { animation: none; }
        .org-card, .org-btn, .org-social-link { transition: none; }
        .org-card:hover, .org-btn:hover { transform: none; }
    }
`;
