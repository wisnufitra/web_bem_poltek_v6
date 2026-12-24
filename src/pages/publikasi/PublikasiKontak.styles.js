// Gaya untuk PublikasiKontak.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 900px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; }
        .back-link:hover { color: #0f172a; }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 900px; margin: 40px auto; padding: 0 20px 60px; }
        
        .hero-icon { width: 72px; height: 72px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
        .header-hero { text-align: center; margin-bottom: 40px; max-width: 600px; margin-left: auto; margin-right: auto; }
        .header-hero h1 { margin: 0 0 12px; color: #0f172a; font-size: 2rem; }
        .header-hero p { color: #64748b; font-size: 1.1rem; line-height: 1.6; }

        .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 30px; }
        
        .contact-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; text-align: center; transition: 0.2s; display: flex; flex-direction: column; align-items: center; }
        .contact-card:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); border-color: #3b82f6; }
        
        .icon-wrap { width: 56px; height: 56px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; }
        .icon-wrap.blue { background: #dbeafe; color: #2563eb; }
        .icon-wrap.green { background: #dcfce7; color: #16a34a; }
        .icon-wrap.purple { background: #f3e8ff; color: #7c3aed; }

        .contact-card h3 { margin: 0 0 8px; color: #0f172a; font-size: 1.2rem; }
        .contact-card p { color: #64748b; line-height: 1.5; margin-bottom: 24px; flex-grow: 1; }
        
        .btn-contact:focus-visible, .back-link:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
        .btn-contact { max-width: 100%; overflow-wrap: anywhere; min-height: 44px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; padding: 10px 12px; font-size: 0.85rem; background: #0f172a; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; transition: 0.2s; }
        .btn-contact:hover { background: #1e293b; }

        @media (max-width: 480px) {
          .header-hero h1 { font-size: 1.5rem; }
          .header-hero p { font-size: 1rem; }
          .contact-card { padding: 24px; }
        }

        .quick-links { margin-top: 40px; display: flex; gap: 10px; justify-content: center; align-items: center; flex-wrap: wrap; color: #64748b; font-size: 0.95rem; }
        .quick-links a { padding: 8px 16px; border-radius: 999px; background: #fff; border: 1px solid #e2e8f0; color: #1e40af; font-weight: 600; text-decoration: none; }
        .quick-links a:hover { border-color: #2563eb; background: #eff6ff; }
      `;
