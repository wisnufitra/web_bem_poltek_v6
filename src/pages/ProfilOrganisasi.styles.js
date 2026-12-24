// Gaya halaman Profil Organisasi (ProfilOrganisasi.jsx). Kelas berawalan po-; kartu/lencana/logo/tombol bersama ada di
// components/organisasi/organisasi.styles.js. Dimuat lewat <InlineCss> (aman CSP).
export const CSS_STYLES = `
    .po-page { font-family: 'Inter', sans-serif; color: #0f172a; background: #f8fafc; min-height: 100vh; padding-bottom: 64px; }
    .po-wrap { width: 100%; max-width: 1000px; margin: 0 auto; padding: 0 20px; box-sizing: border-box; }
    /* Konten utama dimulai 65px, Navbar setinggi 88px: ruang atas ekstra agar tautan kembali tidak tertutup */
    .po-top { padding-top: 48px; }
    .po-back { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; color: #334155; text-decoration: none; font-weight: 600; font-size: 0.92rem; }
    .po-back:hover { color: #1d4ed8; }

    /* Hero */
    .po-hero { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06); }
    .po-hero-banner { height: 190px; }
    .po-hero-body { padding: 0 28px 24px; }
    .po-hero-id { display: flex; align-items: flex-start; gap: 20px; margin-top: -52px; }
    .po-hero-text { flex: 1; min-width: 0; padding-top: 62px; }
    .po-badges { display: flex; flex-wrap: wrap; gap: 6px; }
    .po-name { margin: 10px 0 6px; font-size: clamp(1.5rem, 5vw, 2.2rem); font-weight: 800; line-height: 1.2; letter-spacing: -0.01em; overflow-wrap: anywhere; }
    .po-tagline { margin: 0 0 10px; color: #475569; font-size: 1.05rem; line-height: 1.5; overflow-wrap: anywhere; }
    .po-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }

    /* Bilah anchor lengket (Navbar tetap setinggi 88px) */
    .po-nav { position: sticky; top: 88px; z-index: 40; margin-top: 16px; background: rgba(248, 250, 252, 0.95); backdrop-filter: blur(6px); border-bottom: 1px solid #e2e8f0; }
    .po-nav-list { display: flex; gap: 8px; max-width: 1000px; margin: 0 auto; padding: 8px 20px; list-style: none; box-sizing: border-box; overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; }
    .po-nav-list::-webkit-scrollbar { display: none; }
    .po-nav-link { flex-shrink: 0; white-space: nowrap; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; font-size: 0.88rem; font-weight: 600; text-decoration: none; transition: background-color 0.15s ease, color 0.15s ease; }
    .po-nav-link:hover { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }
    .po-nav-link[aria-current="true"] { background: #0f172a; border-color: #0f172a; color: #ffffff; }

    /* Bagian */
    .po-main { padding-top: 4px; }
    .po-section { margin-top: 30px; scroll-margin-top: 150px; }
    .po-h2 { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; font-size: clamp(1.2rem, 3.5vw, 1.5rem); font-weight: 800; letter-spacing: -0.01em; }
    .po-h2 svg { color: #2563eb; flex-shrink: 0; }
    .po-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 22px; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05); }
    .po-prose { margin: 0; max-width: 75ch; color: #334155; font-size: 1rem; line-height: 1.75; white-space: pre-line; overflow-wrap: anywhere; }
    .po-h3 { margin: 0 0 8px; font-size: 1.05rem; font-weight: 800; }

    /* Visi & misi */
    .po-vm { display: grid; grid-template-columns: 1fr; gap: 16px; }
    .po-vision { border-left: 4px solid #facc15; background: linear-gradient(135deg, #fffbeb, #ffffff); }
    .po-vision-text { margin: 0; color: #1e293b; font-size: 1.05rem; line-height: 1.7; overflow-wrap: anywhere; white-space: pre-line; }
    .po-mission { margin: 0; padding: 0; list-style: none; counter-reset: misi; display: flex; flex-direction: column; gap: 10px; }
    .po-mission li { counter-increment: misi; display: flex; align-items: flex-start; gap: 12px; color: #334155; line-height: 1.6; overflow-wrap: anywhere; min-width: 0; }
    .po-mission li::before { content: counter(misi); flex-shrink: 0; width: 26px; height: 26px; margin-top: 1px; border-radius: 50%; background: #1d4ed8; color: #ffffff; font-size: 0.8rem; font-weight: 800; display: flex; align-items: center; justify-content: center; }

    /* Program unggulan */
    .po-programs { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
    .po-program { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 18px; background: #ffffff; border: 1px solid #e2e8f0; border-top: 4px solid #2563eb; border-radius: 16px; }
    .po-program-icon { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; background: #eff6ff; color: #1d4ed8; }
    .po-program-title { margin: 6px 0 0; font-size: 1rem; font-weight: 800; overflow-wrap: anywhere; }
    .po-program-desc { margin: 0; color: #475569; font-size: 0.92rem; line-height: 1.6; overflow-wrap: anywhere; }

    /* Prestasi (garis waktu) */
    .po-timeline { display: flex; flex-direction: column; gap: 14px; margin: 0 0 0 8px; padding: 0 0 0 22px; list-style: none; border-left: 2px solid #cbd5e1; }
    .po-tl-item { position: relative; min-width: 0; padding: 14px 16px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; }
    .po-tl-item::before { content: ''; position: absolute; left: -32px; top: 18px; width: 12px; height: 12px; border-radius: 50%; background: #2563eb; border: 3px solid #f8fafc; box-sizing: content-box; }
    .po-tl-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px; }
    .po-tl-year { color: #1d4ed8; font-size: 0.82rem; font-weight: 800; }
    .po-tl-title { margin: 0 0 4px; font-size: 1rem; font-weight: 700; line-height: 1.4; overflow-wrap: anywhere; }
    .po-tl-desc { margin: 0; color: #475569; font-size: 0.92rem; line-height: 1.6; overflow-wrap: anywhere; }
    .po-lv-kampus { background: #e0f2fe; color: #075985; }
    .po-lv-daerah { background: #fef9c3; color: #854d0e; }
    .po-lv-nasional { background: #dcfce7; color: #166534; }
    .po-lv-internasional { background: #fae8ff; color: #86198f; }

    /* Pendaftaran anggota */
    .po-join { display: flex; align-items: flex-start; gap: 16px; padding: 24px; border-radius: 18px; background: linear-gradient(135deg, #052e16, #166534); color: #ffffff; box-shadow: 0 8px 24px rgba(5, 46, 22, 0.25); }
    .po-join-icon { flex-shrink: 0; display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 14px; background: rgba(255, 255, 255, 0.15); color: #fde047; }
    .po-join-body { min-width: 0; }
    .po-join-title { margin: 0 0 6px; font-size: 1.25rem; font-weight: 800; line-height: 1.3; overflow-wrap: anywhere; }
    .po-join-desc { margin: 0 0 12px; color: #dcfce7; line-height: 1.65; white-space: pre-line; overflow-wrap: anywhere; }
    .po-join-deadline { display: inline-flex; align-items: center; gap: 6px; margin: 0 0 14px; padding: 4px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); font-size: 0.85rem; font-weight: 700; }

    /* Struktur kepengurusan */
    .po-period { margin: -4px 0 18px; color: #475569; font-size: 0.9rem; }
    .po-div { margin-bottom: 24px; }
    .po-div:last-child { margin-bottom: 0; }
    .po-div-title { margin: 0 0 12px; padding-left: 10px; border-left: 3px solid #3b82f6; font-size: 1rem; font-weight: 800; color: #1e293b; overflow-wrap: anywhere; }
    .po-members { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 10px; }
    .po-member { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; min-height: 44px; padding: 10px 6px; border: 0; border-radius: 12px; background: transparent; font-family: inherit; text-align: center; cursor: pointer; }
    .po-member:hover { background: #f1f5f9; }
    .po-member-photo { width: 80px; height: 80px; margin-bottom: 8px; border-radius: 50%; border: 2px solid #e2e8f0; object-fit: cover; }
    .po-member-name { color: #0f172a; font-size: 0.88rem; font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
    .po-member-role { color: #475569; font-size: 0.78rem; overflow-wrap: anywhere; }

    /* Galeri */
    .po-gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
    .po-thumb { display: block; width: 100%; aspect-ratio: 1 / 1; padding: 0; border: 0; border-radius: 12px; overflow: hidden; background: #e2e8f0; cursor: zoom-in; }
    .po-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s ease; }
    .po-thumb:hover img { transform: scale(1.05); }

    /* Kontak & lokasi */
    .po-contact { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 22px; }
    .po-info { display: flex; flex-direction: column; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .po-info-row { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
    .po-info-icon { flex-shrink: 0; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: #eff6ff; color: #1d4ed8; }
    .po-info-text { min-width: 0; }
    .po-info-label { display: block; color: #64748b; font-size: 0.76rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
    .po-info-value { display: block; margin-top: 2px; color: #0f172a; line-height: 1.55; overflow-wrap: anywhere; white-space: pre-line; }
    .po-member-initials { display: flex; align-items: center; justify-content: center; background: #eff6ff; color: #1d4ed8; font-weight: 800; font-size: 1.5rem; box-sizing: border-box; }
    .po-link { display: inline-flex; align-items: center; min-height: 28px; color: #1d4ed8; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
    .po-sub { margin: 0 0 10px; color: #64748b; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }

    /* Dialog anggota + lightbox */
    .po-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.78); }
    .po-dialog { position: relative; width: 100%; max-width: 380px; max-height: 92vh; overflow-y: auto; padding: 32px 24px 24px; border-radius: 16px; background: #ffffff; text-align: center; box-sizing: border-box; outline: none; }
    .po-dialog--lightbox { max-width: min(94vw, 1000px); padding: 0; background: transparent; overflow: visible; }
    .po-dialog-close { position: absolute; top: 6px; right: 6px; z-index: 2; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: #f1f5f9; color: #334155; cursor: pointer; }
    .po-dialog-close:hover { background: #e2e8f0; }
    .po-modal-photo { width: 100px; height: 100px; margin: 0 auto 16px; border-radius: 50%; object-fit: cover; }
    .po-modal-name { margin: 0 0 4px; font-size: 1.2rem; overflow-wrap: anywhere; }
    .po-modal-role { margin: 0 0 4px; color: #1d4ed8; font-weight: 600; overflow-wrap: anywhere; }
    .po-modal-prodi { margin: 0 0 12px; color: #475569; font-size: 0.88rem; overflow-wrap: anywhere; }
    .po-modal-quote { margin: 0 0 16px; color: #475569; font-size: 0.92rem; font-style: italic; overflow-wrap: anywhere; }
    .po-modal-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .po-pill { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: 999px; background: #f1f5f9; color: #334155; font-size: 0.85rem; font-weight: 600; text-decoration: none; }
    .po-pill:hover { background: #dbeafe; color: #1e3a8a; }
    .po-lightbox-img { display: block; max-width: 100%; max-height: 78vh; margin: 0 auto; border-radius: 10px; }
    .po-lightbox-bar { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 12px; color: #ffffff; font-size: 0.9rem; font-weight: 600; }
    .po-lightbox-btn { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: #f1f5f9; color: #334155; cursor: pointer; }
    .po-lightbox-btn:hover { background: #e2e8f0; }

    /* Memuat / tidak ditemukan / galat */
    .po-center { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 70vh; padding: 88px 24px 24px; text-align: center; color: #475569; }
    .po-center h1 { margin: 16px 0 8px; font-size: 1.4rem; color: #0f172a; }
    .po-center p { margin: 0 0 20px; max-width: 460px; line-height: 1.6; }
    .po-skel-banner { height: 190px; border-radius: 0; }
    .po-skel-logo { width: 104px; height: 104px; margin: -52px 0 0 28px; border-radius: 50%; border: 3px solid #ffffff; box-sizing: border-box; position: relative; }
    .po-skel-line { height: 18px; margin: 14px 28px 0; }
    .po-skel-line.w50 { width: 50%; height: 28px; }
    .po-skel-line.w70 { width: 70%; }

    @media (max-width: 640px) {
        .po-wrap { padding: 0 16px; }
        .po-nav-list { padding: 8px 16px; }
        .po-hero-banner { height: 130px; }
        .po-hero-body { padding: 0 16px 20px; }
        .po-hero-id { flex-direction: column; gap: 0; }
        .po-hero-text { padding-top: 12px; }
        .po-card { padding: 16px; }
        .po-join { flex-direction: column; padding: 18px; }
        .po-skel-banner { height: 130px; }
        .po-skel-logo { margin-left: 16px; }
        .po-skel-line { margin-left: 16px; margin-right: 16px; }
    }
    @media (min-width: 768px) {
        .po-vm--two { grid-template-columns: 1fr 1fr; }
    }
    @media (prefers-reduced-motion: reduce) {
        .po-thumb img { transition: none; }
        .po-thumb:hover img { transform: none; }
    }
`;
