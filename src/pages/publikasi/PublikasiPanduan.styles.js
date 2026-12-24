// Gaya untuk PublikasiPanduan.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
        /* --- Global Layout --- */
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; color: #0f172a; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 900px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
        .back-link:hover { color: #0f172a; transform: translateX(-3px); }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 800px; margin: 40px auto; padding: 0 20px 80px; }

        /* --- Hero Section --- */
        .header-hero { text-align: center; margin-bottom: 60px; max-width: 600px; margin-left: auto; margin-right: auto; }
        .hero-icon { width: 80px; height: 80px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
        .header-hero h1 { margin: 0 0 12px; color: #0f172a; font-size: 2rem; letter-spacing: -0.5px; }
        .header-hero p { color: #64748b; font-size: 1.1rem; line-height: 1.6; }

        /* --- Timeline CSS --- */
        .timeline { position: relative; max-width: 700px; margin: 0 auto; }

        .timeline-item { display: flex; gap: 24px; position: relative; }

        .marker-col { display: flex; flex-direction: column; align-items: center; min-width: 40px; }
        .marker { width: 40px; height: 40px; border-radius: 50%; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; z-index: 2; flex-shrink: 0; border: 4px solid #f8fafc; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .marker.check { background: #16a34a; }

        .line { width: 2px; background: #e2e8f0; flex-grow: 1; margin: 4px 0; min-height: 40px; }

        .content-col { padding-bottom: 40px; width: 100%; }

        .step-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
        .step-card:hover { border-color: #94a3b8; transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05); }
        .step-card.success { background: #f0fdf4; border-color: #bbf7d0; }

        .step-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
        .step-icon { flex-shrink: 0; }
        .step-icon.blue { color: #2563eb; }
        .step-icon.green { color: #16a34a; }
        .step-icon.purple { color: #9333ea; }
        .step-icon.orange { color: #ea580c; }

        .step-card h3 { margin: 0; font-size: 1.15rem; color: #0f172a; }
        .step-card p { margin: 0; color: #475569; line-height: 1.6; font-size: 0.95rem; }

        .text-link { color: #2563eb; text-decoration: none; font-weight: 500; }
        .text-link:hover { text-decoration: underline; }

        .step-card h3, .step-card p { overflow-wrap: anywhere; }
        .content-col { min-width: 0; }
        .back-link:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }

        /* Responsive Fixes */
        @media (max-width: 640px) {
           .timeline-item { gap: 16px; }
           .marker { width: 32px; height: 32px; font-size: 0.9rem; }
           .header-hero h1 { font-size: 1.75rem; }
           .step-card { padding: 20px; }
        }

        .cta-card { margin-top: 8px; background: linear-gradient(135deg, #0f172a, #1e3a8a); color: #fff; border-radius: 20px; padding: 32px; text-align: center; }
        .cta-card h2 { margin: 0 0 8px; font-size: 1.4rem; }
        .cta-card p { margin: 0 auto 20px; color: #cbd5e1; max-width: 520px; line-height: 1.6; }
        .cta-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
        .cta-primary, .cta-secondary { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 10px 22px; border-radius: 10px; font-weight: 700; text-decoration: none; box-sizing: border-box; }
        .cta-primary { background: #fff; color: #0f172a; }
        .cta-secondary { border: 1px solid rgba(255,255,255,0.4); color: #fff; }
        .cta-primary:hover { background: #e2e8f0; }
        .cta-secondary:hover { background: rgba(255,255,255,0.12); }
        .cta-primary:focus-visible, .cta-secondary:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
      `;
