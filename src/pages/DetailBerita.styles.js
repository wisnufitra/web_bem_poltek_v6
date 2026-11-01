// Gaya untuk DetailBerita.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .pn-loading-wrapper { min-height: 100vh; background: #fff; padding-top: 40px; }
                    .pn-skeleton-container { max-width: 900px; margin: 0 auto; padding: 20px; }
                    .pn-skel { background: #e2e8f0; border-radius: 4px; margin-bottom: 16px; animation: pulseSkel 1.5s infinite ease-in-out; }
                    .pn-skel.breadcrumb { width: 30%; height: 16px; margin-bottom: 30px;}
                    .pn-skel.title { height: 40px; width: 100%; margin-bottom: 16px;}
                    .pn-skel.meta { height: 16px; width: 40%; margin-bottom: 30px;}
                    .pn-skel.image { height: 400px; width: 100%; margin-bottom: 30px;}
                    .pn-skel.text { height: 16px; width: 100%; margin-bottom: 12px;}
                    .pn-skel.text.short { width: 80%; }
                    @keyframes pulseSkel { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
                `;
export const CSS_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .pn-page-wrapper { 
        font-family: 'Inter', sans-serif; 
        background-color: #ffffff; 
        min-height: 100vh; 
        color: #333333;
        padding-bottom: 60px;
    }
    .pn-page-wrapper * { box-sizing: border-box; }

    /* KONTENER UTAMA */
    .pn-main-container {
        max-width: 900px;
        margin: 0 auto;
        padding: 40px 24px;
    }

    /* BREADCRUMB */
    .pn-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        font-size: 0.85rem;
        color: #666666;
        margin-bottom: 30px;
        border-bottom: 1px solid #eeeeee;
        padding-bottom: 12px;
    }
    .pn-bc-link {
        color: #0d47a1; 
        text-decoration: none;
        display: flex;
        align-items: center;
        gap: 4px;
        transition: color 0.2s;
    }
    .pn-bc-link:hover { color: #1e3a8a; text-decoration: underline; }
    .pn-bc-icon { margin: 0 8px; color: #aaaaaa; }
    .pn-bc-active { color: #888888; }

    /* HEADER ARTIKEL (Font Diperkecil) */
    .pn-article-header { margin-bottom: 24px; }
    .pn-title {
        font-size: 1.8rem; /* SEBELUMNYA 2.2rem */
        font-weight: 700;
        color: #1a1a1a;
        line-height: 1.35;
        margin: 0 0 16px 0;
    }
    .pn-meta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 20px;
        font-size: 0.85rem;
        color: #666666;
    }
    .pn-meta-item {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    /* GAMBAR UTAMA */
    .pn-featured-media {
        margin: 0 0 32px 0;
        width: 100%;
        border-radius: 8px;
        overflow: hidden;
        background: #f8f9fa;
        border: 1px solid #eeeeee;
    }
    .pn-featured-img { display: block; width: 100%; height: 450px; object-fit: cover; }
    .pn-media-caption {
        text-align: center;
        padding: 10px;
        font-size: 0.85rem;
        color: #777777;
        font-style: italic;
        background: #f8f9fa;
        border-top: 1px solid #eeeeee;
    }

    /* KONTEN ARTIKEL (Font Diperkecil) */
    .pn-article-content {
        font-size: 1rem; /* SEBELUMNYA 1.05rem */
        line-height: 1.7;
        color: #333333;
        text-align: justify; 
    }
    .pn-article-content p {
        margin-top: 0;
        margin-bottom: 20px;
        overflow-wrap: anywhere; /* tautan/kata panjang tidak boleh melebarkan halaman di HP */
    }
    .pn-article-content img, .pn-article-content iframe, .pn-article-content table { max-width: 100%; height: auto; }
    .pn-title { overflow-wrap: anywhere; }
    .pn-gallery-item:focus-visible { outline: 3px solid #0d47a1; outline-offset: 2px; }
    
    .pn-execution-date {
        background: #f0f4f8;
        border-left: 4px solid #0d47a1;
        padding: 16px;
        margin-top: 30px;
        font-size: 0.95rem;
        color: #333333;
    }

    /* FOOTER ARTIKEL */
    .pn-article-footer {
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #eeeeee;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 20px;
    }
    .pn-tags {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
    }
    .pn-tag-icon { color: #0d47a1; }
    .pn-tag {
        background: #eef2f6;
        color: #0d47a1;
        font-size: 0.8rem;
        padding: 4px 12px;
        border-radius: 4px;
        font-weight: 500;
        border: 1px solid #dbeafe;
    }
    .pn-share-section {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 0.9rem;
        color: #555555;
        font-weight: 600;
    }
    .pn-share-btn {
        background: #0d47a1;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 4px;
        font-family: inherit;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: 0.2s;
    }
    .pn-share-btn:hover { background: #1e3a8a; }

    /* BERITA TERKAIT */
    .pn-related-section {
        margin-top: 60px;
        padding-top: 40px;
    }
    .pn-related-header {
        margin-bottom: 24px;
    }
    .pn-related-header h3 {
        font-size: 1.25rem; /* Ukuran font dikecilkan */
        color: #1a1a1a;
        margin: 0 0 8px 0;
        font-weight: 700;
    }
    .pn-related-divider {
        width: 60px;
        height: 4px;
        background: #0d47a1;
    }
    
    .pn-related-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 24px;
    }
    .pn-related-card {
        display: flex;
        flex-direction: column;
        text-decoration: none;
        background: #ffffff;
        border: 1px solid #eeeeee;
        border-radius: 8px;
        overflow: hidden;
        transition: transform 0.2s, box-shadow 0.2s;
    }
    .pn-related-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
    }
    .pn-rc-img {
        height: 160px;
        background: #f0f4f8;
    }
    .pn-rc-img img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .pn-rc-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        color: #cccccc;
        font-weight: 700;
        letter-spacing: 2px;
    }
    .pn-rc-content {
        padding: 16px;
        display: flex;
        flex-direction: column;
        flex: 1;
    }
    .pn-rc-content h4 {
        margin: 0 0 12px 0;
        font-size: 1rem; /* Ukuran font berita terkait dikecilkan */
        color: #222222;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    .pn-rc-date {
        margin-top: auto;
        font-size: 0.8rem;
        color: #888888;
    }

    /* EMPTY STATE */
    .pn-empty-state {
        min-height: 60vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 20px;
    }
    .pn-empty-state h2 { color: #1a1a1a; margin-bottom: 12px; }
    .pn-empty-state p { color: #666666; margin-bottom: 24px; }
    .pn-back-btn {
        background: #0d47a1;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 4px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
    }

    /* GALERI DOKUMENTASI (MASONRY LAYOUT) */
    .pn-article-gallery {
        margin-top: 40px;
        padding-top: 30px;
        border-top: 2px dashed #eeeeee;
    }
    .pn-article-gallery h4 {
        font-size: 1.2rem;
        color: #1a1a1a;
        margin: 0 0 20px 0;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .pn-gallery-grid {
        column-count: 2; /* 2 kolom di desktop */
        column-gap: 16px;
    }
    .pn-gallery-item {
        break-inside: avoid; /* Mencegah gambar terpotong di antara kolom */
        margin-bottom: 16px;
        border-radius: 8px;
        overflow: hidden;
        background: #f0f4f8;
        border: 1px solid #eeeeee;
        cursor: zoom-in; /* Kursor berubah jadi kaca pembesar */
    }
    .pn-gallery-item img {
        width: 100%;
        height: auto; /* Membiarkan gambar menyesuaikan ukuran aslinya */
        display: block;
        transition: transform 0.3s ease, opacity 0.3s;
    }
    .pn-gallery-item:hover img {
        transform: scale(1.03);
        opacity: 0.9;
    }

    /* LIGHTBOX (FULLSCREEN IMAGE) */
    .pn-lightbox-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(5px);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        animation: fadeIn 0.2s ease-out;
    }
    .pn-lightbox-img {
        max-width: 100%;
        max-height: 90vh;
        border-radius: 8px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .pn-lightbox-close {
        position: absolute;
        top: 20px;
        right: 20px;
        background: rgba(255,255,255,0.1);
        border: none;
        color: white;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: 0.2s;
    }
    .pn-lightbox-close:hover { background: rgba(255,255,255,0.3); transform: rotate(90deg); }

    /* MOBILE RESPONSIVE */
    @media (max-width: 768px) {
        .pn-main-container { padding: 24px 16px; }
        .pn-title { font-size: 1.5rem; } /* Font judul HP lebih kecil */
        .pn-article-content { font-size: 0.95rem; text-align: left; } /* Rata kiri di HP, ukuran 15px */
        .pn-featured-img { height: 240px; }
        .pn-gallery-grid { column-count: 1; }
        .pn-meta-row { gap: 8px 16px; }
        .pn-lightbox-overlay { padding: 12px; }
        .pn-lightbox-close { top: 12px; right: 12px; }
        .pn-article-footer { flex-direction: column; align-items: flex-start; }
        .pn-share-section { width: 100%; margin-top: 16px; }
        .pn-share-btn { width: 100%; justify-content: center; }
    }
`;
