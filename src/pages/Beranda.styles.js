// Gaya untuk Beranda.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .beranda-wrapper { font-family: 'Inter', sans-serif; background-color: #ffffff; overflow-x: hidden; position: relative; }
    .b-container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
    
    /* ANIMATIONS */
    .fade-in { animation: fadeIn 1s ease-out forwards; opacity: 0; }
    .fade-in-up { opacity: 0; animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }

    /* AMBIENT GLOWS */
    .ambient-glow { position: absolute; width: 600px; height: 600px; border-radius: 50%; filter: blur(120px); opacity: 0.3; z-index: 0; pointer-events: none;}
    .bg-blue { top: -100px; left: -200px; background: #3b82f6; }
    .bg-yellow { top: 40%; right: -200px; background: #f59e0b; }

    /* LAYOUTING BERITA */
    .b-section { padding: 60px 0; position: relative; z-index: 2;}
    .bg-light { background-color: #f8fafc; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9;}

    /* HERO SECTION */
    .b-hero {
        position: relative;
        min-height: 85vh; /* Sedikit dilegakan */
        display: flex; 
        align-items: center; 
        justify-content: center; 
        text-align: center;
        background-color: #0f172a; 
        background-repeat: no-repeat;
        /* Tambahkan ini untuk memastikan tidak ada celah */
        background-attachment: scroll; 
        padding: 80px 24px 60px; /* Padding atas ditambah agar tidak tertutup navbar */
        z-index: 1;
        overflow: hidden; /* Mencegah gambar bocor */
    }
    .b-hero-content { max-width: 850px; display: flex; flex-direction: column; align-items: center; width: 100%; }
    
    .badge-glass { background: rgba(255,255,255,0.1); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.2); color: white; padding: 10px 24px; border-radius: 100px; font-weight: 600; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 8px; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; }
    
    /* Ukuran font pakai clamp agar otomatis menyesuaikan layar mengecil/membesar */
    .b-hero-title { font-size: clamp(2.2rem, 5vw, 4rem); font-weight: 800; color: white; margin: 0 0 20px; line-height: 1.15; letter-spacing: -1px; text-shadow: 0 10px 30px rgba(0,0,0,0.5); }
    .b-hero-subtitle { font-size: clamp(1rem, 2vw, 1.25rem); color: #cbd5e1; margin: 0 0 40px; line-height: 1.6; font-weight: 400; max-width: 700px; }
    
    .b-hero-actions { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; width: 100%; }
    .btn-hero { padding: 14px 28px; border-radius: 12px; font-size: 1.05rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none; transition: all 0.3s ease; }
    .btn-hero.primary { background: #f59e0b; color: #0f172a; box-shadow: 0 10px 25px -5px rgba(245, 158, 11, 0.4); border: 2px solid #f59e0b;}
    .btn-hero.primary:hover { background: #fbbf24; transform: translateY(-3px); box-shadow: 0 15px 30px -5px rgba(245, 158, 11, 0.6); }
    .btn-hero.secondary { background: rgba(255,255,255,0.1); color: white; border: 2px solid rgba(255,255,255,0.3); backdrop-filter: blur(10px); }
    .btn-hero.secondary:hover { background: rgba(255,255,255,0.2); border-color: white; transform: translateY(-3px); }


    /* RESPONSIVE KHUSUS MOBILE */
    @media (max-width: 1024px) {
        .multimedia-grid.with-event, .multimedia-grid.no-event { grid-template-columns: 1fr; gap: 40px; }
    }

    @media (max-width: 768px) {
        .b-hero { 
            min-height: 100vh; /* Paksa layar HP penuh */
            padding: 120px 20px 60px; /* Padding atas jauh lebih besar agar teks tidak kena navbar HP */
            background-size: cover !important; /* Paksa COVER di HP */
            background-position: center !important; /* Fokuskan ke tengah agar wajah/objek tidak terpotong aneh */
        }
        .btn-hero { 
            width: 100%; /* Tombol jadi atas-bawah di HP */
            padding: 16px; 
        }
        .b-hero-actions {
            flex-direction: column; /* Ubah barisan tombol jadi vertikal */
            gap: 12px;
        }
        .multimedia-section { padding: 40px 0; }
        .section-title-large { font-size: 1.5rem; }
        .event-title-main { font-size: 1.8rem; }
    }

    /* MULTIMEDIA SECTION */
    .multimedia-section { padding: 80px 0; background-color: #ffffff; }
    .multimedia-grid { display: grid; gap: 40px; align-items: stretch; }
    .multimedia-grid.with-event { grid-template-columns: 1.5fr 1fr 1.5fr; } 
    .multimedia-grid.no-event { grid-template-columns: 1fr 1fr; max-width: 1200px; margin: 0 auto;}

    .section-title-large { flex-wrap: wrap; font-size: 28px; font-weight: 800; color: #0f172a; margin-bottom: 24px; display: flex; align-items: center; justify-content: center; gap: 12px; text-align: center; }
    
    .media-frame { position: relative; width: 100%; padding-bottom: 56.25%; border-radius: 16px; overflow: hidden; background: #000; box-shadow: 0 15px 35px -5px rgba(0,0,0,0.15); transition: transform 0.3s ease; }
    .media-frame:hover { transform: translateY(-5px); }
    .media-frame iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none; }
    .map-frame-bold { border: 4px solid #0f172a; }

    /* EVENT CARD */
    .event-card-large { background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); border-radius: 20px; color: white; padding: 40px 24px; height: 100%; display: flex; flex-direction: column; justify-content: center; text-align: center; box-shadow: 0 20px 40px -10px rgba(30, 58, 138, 0.4); position: relative; overflow: hidden; }
    .event-card-large::after { content:''; position: absolute; top:-50%; right:-20%; width: 300px; height: 300px; background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%); border-radius: 50%; pointer-events: none;}
    
    .event-status-badge { display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: rgba(239, 68, 68, 0.2); color: #fca5a5; padding: 8px 16px; border-radius: 100px; font-size: 0.9rem; font-weight: 700; border: 1px solid rgba(239, 68, 68, 0.3); margin: 0 auto 24px auto; }
    .pulse-dot { width: 10px; height: 10px; background: #ef4444; border-radius: 50%; animation: blink 1.5s infinite; }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

    .event-title-main { color: #f59e0b; font-size: 2rem; margin: 0 0 16px 0; font-weight: 800; line-height: 1.2; position: relative; z-index: 2; overflow-wrap: anywhere;}
    .event-desc-main { color: #cbd5e1; flex-grow: 1; margin: 0 0 32px 0; line-height: 1.6; font-size: 1.05rem; position: relative; z-index: 2;}
    
    .btn-event-large { max-width: 100%; text-align: center; background: #f59e0b; color: #0f172a; padding: 14px 24px; border-radius: 12px; font-weight: 800; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 10px; transition: 0.3s; font-size: 1.05rem; position: relative; z-index: 2; }
    .event-howto-link { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 10px; padding: 0 12px; color: #fde68a; font-weight: 700; font-size: 0.95rem; text-decoration: underline; text-underline-offset: 3px; position: relative; z-index: 2; }
    .event-howto-link:hover { color: #ffffff; }
    .btn-event-large:hover { background: #fbbf24; transform: translateY(-3px); box-shadow: 0 10px 25px rgba(245, 158, 11, 0.4);}

    /* RESPONSIVE */
    .multimedia-grid > .grid-item { min-width: 0; }
    /* Tiga kolom (video, banner pemilihan, peta) terlalu sempit di bawah ~1180px (kartu pemilihan tinggal ~220px). Aturan ini
       harus berada SETELAH definisi kolom di atas; blok media pertama di atas kalah urutan, dan di sini dulu salah ketik
       ("has-event"), sehingga dengan banner pemilihan aktif HP tetap tiga kolom. */
    @media (max-width: 1180px) {
        .multimedia-grid.with-event { grid-template-columns: 1fr; gap: 40px; }
    }
    @media (max-width: 1024px) {
        .multimedia-grid.with-event, .multimedia-grid.no-event { grid-template-columns: 1fr; gap: 40px; }
        .b-hero-title { font-size: 2.8rem; }
    }
    @media (max-width: 768px) {
        .b-hero { min-height: 60vh; padding: 80px 20px 60px; }
        .b-hero-title { font-size: 2.4rem; }
        .b-hero-subtitle { font-size: 1.1rem; }
        .btn-hero { width: 100%; justify-content: center; }
        .multimedia-section { padding: 40px 0; }
        .section-title-large { font-size: 1.5rem; }
        .event-title-main { font-size: 1.8rem; }
    }
`;
