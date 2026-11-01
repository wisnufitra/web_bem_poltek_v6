// Gaya untuk PublikasiHelpCenter.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; color: #0f172a; padding-bottom: 40px; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 900px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
        .back-link:hover { color: #0f172a; transform: translateX(-3px); }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 800px; margin: 40px auto 0; padding: 0 20px; }
        
        .header-hero { text-align: center; margin-bottom: 50px; max-width: 600px; margin-left: auto; margin-right: auto; }
        .hero-icon-wrap { width: 80px; height: 80px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
        .header-hero h1 { margin: 0 0 12px; color: #0f172a; font-size: 2rem; letter-spacing: -0.5px; }
        .header-hero p { color: #64748b; font-size: 1.1rem; line-height: 1.6; margin-bottom: 32px; }

        .search-box { position: relative; max-width: 480px; margin: 0 auto; }
        .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
        .search-input { width: 100%; padding: 14px 14px 14px 48px; border-radius: 12px; border: 1px solid #e2e8f0; font-size: 1rem; outline: none; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
        .search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }

        .faq-list { display: flex; flex-direction: column; gap: 16px; }
        .faq-item { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; transition: all 0.2s ease; }
        .faq-item:hover { border-color: #cbd5e1; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .faq-item.active { border-color: #3b82f6; box-shadow: 0 0 0 1px #3b82f6; }
        .faq-head { padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; }
        .faq-head h3 { margin: 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; padding-right: 20px; line-height: 1.4; }
        .faq-chevron { color: #64748b; transition: 0.2s; flex-shrink: 0; }
        .faq-item.active .faq-chevron { color: #2563eb; } 
        .faq-body { height: 0; overflow: hidden; transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1); opacity: 0; }
        .faq-body.show { height: auto; opacity: 1; border-top: 1px dashed #e2e8f0; }
        .faq-content { padding: 24px; color: #475569; line-height: 1.6; font-size: 0.95rem; background: #fafafa; }

        .empty-state { text-align: center; padding: 40px; color: #94a3b8; border: 1px dashed #cbd5e1; border-radius: 12px; }

        .support-cta { margin-top: 60px; text-align: center; padding-top: 40px; border-top: 1px solid #e2e8f0; }
        .support-cta p { color: #64748b; margin-bottom: 16px; }
        .cta-link { display: inline-flex; align-items: center; gap: 8px; color: #2563eb; font-weight: 600; text-decoration: none; padding: 12px 24px; background: #eff6ff; border-radius: 50px; transition: 0.2s; box-shadow: 0 2px 4px rgba(37,99,235,0.1); }
        .cta-link:hover { background: #dbeafe; color: #1d4ed8; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.15); }

        /* ======================================= */
        /* ======== AI CHATBOT STYLES ============ */
        /* ======================================= */
        
        .ai-fab { position: fixed; bottom: 30px; right: 30px; width: 65px; height: 65px; border-radius: 50%; background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%); color: white; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px rgba(37, 99, 235, 0.4); z-index: 1000; transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .ai-fab:hover { transform: scale(1.1) translateY(-5px); box-shadow: 0 15px 35px rgba(37, 99, 235, 0.5); }
        .ai-fab.hide { transform: scale(0) rotate(90deg); pointer-events: none; opacity: 0; visibility: hidden; }
        /* jendela obrolan yang tertutup tidak boleh bisa difokuskan lewat papan tombol / terbaca pembaca layar */
        .ai-chat-window { visibility: hidden; }
        .ai-chat-window.open { visibility: visible; }
        .faq-head:focus-visible, .back-link:focus-visible, .cta-link:focus-visible, .ai-fab:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
        .faq-head h3, .faq-content { overflow-wrap: anywhere; }
        .ai-fab-icon-bg { position: absolute; top: 12px; right: 12px; opacity: 0.5; animation: pulse 2s infinite; }
        
        .ai-chat-window { position: fixed; bottom: 30px; right: 30px; width: 360px; height: 550px; max-height: calc(100vh - 100px); max-width: calc(100vw - 40px); background: white; border-radius: 20px; box-shadow: 0 15px 40px rgba(0,0,0,0.2); display: flex; flex-direction: column; z-index: 1001; transform-origin: bottom right; transform: scale(0.5); opacity: 0; pointer-events: none; transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); overflow: hidden; border: 1px solid #e2e8f0; }
        .ai-chat-window.open { transform: scale(1); opacity: 1; pointer-events: auto; }
        
        .chat-header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; }
        .chat-avatar { width: 36px; height: 36px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #bae6fd; }
        .btn-close-chat { background: none; border: none; color: #94a3b8; cursor: pointer; display: flex; transition: 0.2s; }
        .btn-close-chat:hover { color: white; transform: rotate(90deg); }
        
        .chat-body { flex: 1; overflow-y: auto; padding: 20px; background: #f8fafc; display: flex; flex-direction: column; gap: 16px; scroll-behavior: smooth; }
        .chat-bubble-wrapper { display: flex; gap: 8px; max-width: 85%; align-items: flex-end; }
        .chat-bubble-wrapper.user { margin-left: auto; justify-content: flex-end; }
        
        .chat-mini-avatar { width: 24px; height: 24px; background: #e0f2fe; color: #0284c7; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-bottom: 4px; }
        
        .chat-bubble { padding: 12px 16px; border-radius: 16px; font-size: 0.9rem; line-height: 1.5; position: relative; }
        .chat-bubble.ai { background: white; color: #334155; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.02); }
        .chat-bubble.user { background: #2563eb; color: white; border-bottom-right-radius: 4px; box-shadow: 0 2px 5px rgba(37,99,235,0.2); }
        .chat-bubble.typing { display: flex; align-items: center; gap: 8px; color: #94a3b8; font-style: italic; }
        
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.2); opacity: 0.8; } 100% { transform: scale(1); opacity: 0.5; } }
        
        .chat-footer { padding: 16px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 10px; align-items: center; }
        .chat-footer input { flex: 1; padding: 12px 16px; border-radius: 20px; border: 1px solid #cbd5e1; outline: none; font-size: 0.9rem; transition: 0.2s; background: #f8fafc; }
        .chat-footer input:focus { border-color: #3b82f6; background: white; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
        .chat-footer button { width: 42px; height: 42px; border-radius: 50%; background: #2563eb; border: none; color: white; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; flex-shrink: 0; }
        .chat-footer button:hover:not(:disabled) { background: #1d4ed8; transform: scale(1.05); }
        .chat-footer button:disabled { background: #94a3b8; cursor: not-allowed; }

        @media (max-width: 640px) {
           .header-hero h1 { font-size: 1.75rem; }
           .ai-chat-window { bottom: 0; right: 0; width: 100%; height: 100%; max-height: 100vh; max-width: 100vw; border-radius: 0; }
        }
      `;
