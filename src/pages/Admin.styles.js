// Gaya untuk Admin.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .dashboard-container { font-family: 'Inter', sans-serif; color: #1e293b; max-width: 1400px; margin: 0 auto; padding: 20px; }

    /* LAYOUT UTAMA */
    .dashboard-container { 
        font-family: 'Inter', sans-serif; 
        color: #1e293b; 
        max-width: 1400px; 
        margin: 0 auto; 
        padding: clamp(12px, 3vw, 24px); /* Padding dinamis: kecil di HP, agak besar di PC */
    }

    .global-layout { 
        display: grid; 
        grid-template-columns: 2.5fr 1fr; 
        gap: clamp(16px, 2vw, 24px); /* Jarak antar kolom merenggang otomatis */
        align-items: start; 
    }

    /* Breakpoint Tablet & HP */
    @media (max-width: 1024px) { 
        .global-layout { grid-template-columns: 1fr; } 
        /* Membawa profil (side-col) ke atas konten utama di HP agar user langsung lihat profilnya */
        .side-col { display: flex; flex-direction: column; gap: 16px; order: -1; }
    }

    .main-col { display: flex; flex-direction: column; gap: clamp(16px, 2vw, 24px); }
    .side-col { display: flex; flex-direction: column; gap: 24px; }

    /* Welcome Banner */
    .welcome-banner { 
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%); 
        color: white; 
        padding: clamp(20px, 4vw, 32px); /* Otomatis menyesuaikan layar */
        border-radius: 16px; 
        margin-bottom: clamp(16px, 2vw, 24px); 
        display: flex; 
        justify-content: space-between; 
        align-items: center; /* Diubah ke center agar sejajar vertikal */
        box-shadow: 0 10px 25px -5px rgba(30, 41, 59, 0.3); 
        flex-wrap: wrap; /* Mencegah elemen bertumpuk bertabrakan */
        gap: 16px;
    }

    .welcome-text { flex: 1 1 min-content; } /* Memastikan teks membentang sempurna */

    .welcome-text h1 { 
        margin: 0 0 8px 0; 
        font-size: clamp(1.4rem, 3vw, 1.8rem); /* Font mengecil mulus di HP */
        font-weight: 800; 
        line-height: 1.2;
    }
    .welcome-text p { margin: 0; color: #94a3b8; font-size: clamp(0.85rem, 2vw, 0.95rem); line-height: 1.5; }
    .role-badge { background: #f59e0b; padding: 2px 8px; border-radius: 6px; color: #fff; font-weight: 700; font-size: 0.85rem; text-transform: uppercase; }
    .date-display { display: flex; align-items: center; gap: 8px; background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 8px; font-size: 0.9rem; color: #cbd5e0; }

    /* STUDENT CARD (PROFIL KANAN) */
    .student-card { background: white; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); text-align: center; }
    .student-header-bg { height: 70px; background: linear-gradient(135deg, #2563eb, #1e40af); }
    .student-body { padding: 0 20px 20px; position: relative; margin-top: -35px; }
    .student-avatar { width: 70px; height: 70px; margin: 0 auto 12px; border-radius: 50%; border: 4px solid white; background: white; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    .student-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .student-info h2 { font-size: 1.1rem; margin: 0; color: #0f172a; font-weight: 800; }
    .student-nim { color: #64748b; font-size: 0.85rem; margin: 4px 0 10px; font-family: monospace; }
    .verified-badge { display: inline-flex; align-items: center; gap: 6px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem; font-weight: 700; }
    .student-meta { margin-top: 16px; padding-top: 16px; border-top: 1px dashed #e2e8f0; display: flex; flex-direction: column; gap: 10px; }
    .meta-item { display: flex; justify-content: space-between; font-size: 0.8rem; }
    .meta-item .label { color: #64748b; }
    .meta-item .val { font-weight: 700; color: #334155; }
    .meta-item .val.active { color: #16a34a; }
    .btn-edit-profile { display: block; margin-top: 16px; width: 100%; padding: 8px; background: #f8fafc; border: 1px solid #cbd5e0; border-radius: 8px; color: #334155; font-weight: 600; text-decoration: none; transition: 0.2s; font-size: 0.85rem; }
    .btn-edit-profile:hover { background: #e2e8f0; }

    /* WIDGET AGENDA KAMPUS MAKSIMAL */
    .agenda-widget { 
        background: white; 
        border-radius: 16px; 
        border: 1px solid #e2e8f0; 
        overflow: hidden; 
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); /* Shadow lebih premium */
        display: flex; 
        flex-direction: column; 
    }

    .agenda-header { padding: clamp(16px, 3vw, 20px); border-bottom: 1px solid #f1f5f9; background: #f8fafc; }
    .agenda-header h3 { margin: 0 0 4px; font-size: clamp(1rem, 2vw, 1.1rem); color: #0f172a; display: flex; align-items: center; gap: 8px; font-weight: 800; }
    .agenda-header p { margin: 0; font-size: clamp(0.8rem, 2vw, 0.85rem); color: #64748b; }

    .agenda-list { display: flex; flex-direction: column; }
    .empty-agenda { padding: 40px 20px; text-align: center; color: #64748b; font-size: 0.85rem; display: flex; flex-direction: column; align-items: center; gap: 10px; }

    /* Item Agenda & Efek Hover Keren */
    .agenda-item { 
        display: flex; 
        padding: clamp(12px, 2vw, 16px) clamp(16px, 3vw, 20px); 
        border-bottom: 1px solid #f1f5f9; 
        gap: clamp(12px, 2vw, 16px); 
        cursor: pointer; 
        transition: all 0.2s ease-out; 
        position: relative; 
    }
    .agenda-item:hover { 
        background: #f8fafc; 
        box-shadow: inset 4px 0 0 0 #2563eb; /* Garis biru muncul di kiri saat di-hover */
    }
    .agenda-item:last-child { border-bottom: none; }

    /* Desain Kotak Tanggal ala Kalender Mini */
    .ag-date-box { 
        background: white; 
        border: 1px solid #e2e8f0; 
        border-radius: 12px; 
        width: 56px; 
        height: 60px; 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        overflow: hidden; 
        flex-shrink: 0; 
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); 
    }
    .ag-month { 
        background: #eff6ff; 
        width: 100%; 
        text-align: center; 
        font-size: 0.65rem; 
        font-weight: 800; 
        color: #2563eb; 
        text-transform: uppercase; 
        padding: 4px 0; 
        border-bottom: 1px solid #e2e8f0; 
    }
    .ag-day { 
        font-size: 1.3rem; 
        font-weight: 800; 
        color: #0f172a; 
        line-height: 1; 
        flex: 1; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
    }

    /* Konten Agenda & Keamanan Teks di Layar HP */
    .ag-content { flex: 1; min-width: 0; /* Mencegah teks mendorong layout ke luar batas */ }
    .ag-title-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px; }

    /* Membatasi teks judul max 2 baris agar rapi di HP */
    .ag-title { 
        margin: 0; 
        font-size: clamp(0.9rem, 2vw, 0.95rem); 
        font-weight: 700; 
        color: #0f172a; 
        display: -webkit-box; 
        -webkit-line-clamp: 2; 
        -webkit-box-orient: vertical; 
        overflow: hidden; 
        line-height: 1.4; 
    }

    /* Teks Info Organisasi & Lokasi */
    .ag-meta { display: flex; flex-direction: column; gap: 6px; font-size: 0.75rem; color: #64748b; }
    .ag-meta span { 
        display: flex; 
        align-items: center; 
        gap: 6px; 
        white-space: nowrap; 
        overflow: hidden; 
        text-overflow: ellipsis; /* Menambahkan '...' jika teks terlalu panjang */
    }

    /* Badge H-X */
    .ag-badge { 
        font-size: 0.65rem; 
        padding: 3px 8px; 
        border-radius: 6px; 
        font-weight: 700; 
        height: fit-content; 
        flex-shrink: 0; 
    }
    .badge-blue { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
    .badge-red { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
    .badge-gray { background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; }

    .agenda-footer { padding: clamp(12px, 2vw, 16px); background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; }
    .btn-view-all { font-size: 0.85rem; font-weight: 700; color: #2563eb; text-decoration: none; transition: 0.2s; }
    .btn-view-all:hover { color: #1e3a8a; }

    /* STATS ROW & CARDS (ORMAWA & ADMIN) */
    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 16px; margin-bottom: 24px; }
    .action-needed-header { margin-bottom: 12px; }
    .action-needed-header h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; color: #1e293b; font-size: 1.1rem; }
    .action-needed-header p { margin: 0; color: #64748b; font-size: 0.85rem; }
    .content-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); display: flex; flex-direction: column; }
    .card-header { border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 16px; }
    .card-header h3 { margin: 0; font-size: 1.05rem; display: flex; align-items: center; gap: 8px; color: #334155; }
    
    .card-body-center { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; }
    .status-pill.large { font-size: 1rem; padding: 8px 16px; border-radius: 20px; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; margin-bottom: 8px; }
    .status-pill.APPROVED { background: #dcfce7; color: #166534; }
    .status-pill.PENDING_REVIEW { background: #fef3c7; color: #92400e; }
    .status-pill.NOT_SUBMITTED { background: #f1f5f9; color: #64748b; }
    .status-desc { font-size: 0.85rem; color: #64748b; margin-bottom: 16px; }
    
    .budget-val { font-size: 1.6rem; font-weight: 800; color: #0f172a; }
    .budget-sub { font-size: 0.8rem; color: #64748b; margin-bottom: 12px; }
    .progress-bg { background: #f1f5f9; height: 8px; border-radius: 4px; overflow: hidden; margin-bottom: 8px; }
    .progress-fill { height: 100%; border-radius: 4px; }
    .budget-footer { text-align: right; font-size: 0.8rem; font-weight: 700; color: #2563eb; }

    .action-stat { text-align: center; margin-bottom: 16px; }
    .action-stat strong { display: block; font-size: 2.5rem; line-height: 1; color: #ef4444; }
    .action-stat span { font-size: 0.85rem; color: #64748b; font-weight: 600; }
    .all-clear { display: flex; justify-content: center; align-items: center; gap: 8px; color: #10b981; font-weight: 700; background: #f0fdf4; padding: 12px; border-radius: 8px; }
    
    .btn-action { display: block; width: 100%; text-align: center; padding: 10px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; text-decoration: none; transition: 0.2s; }
    .btn-action.primary { background: #2563eb; color: white; } .btn-action.primary:hover { background: #1d4ed8; }
    .btn-action.danger { background: #ef4444; color: white; } .btn-action.danger:hover { background: #dc2626; }

    /* MENU GRID (GUEST/MHS) */
    .menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 16px; }
    .menu-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 16px; text-decoration: none; transition: 0.2s; }
    .menu-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); border-color: #cbd5e0; }
    .menu-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .menu-text h4 { margin: 0; color: #0f172a; font-size: 1rem; font-weight: 700; }
    .menu-text p { margin: 2px 0 0; color: #64748b; font-size: 0.8rem; }
    .menu-arrow { color: #cbd5e0; margin-left: auto; transition: 0.2s; }
    .menu-card:hover .menu-arrow { transform: translateX(4px); color: #3b82f6; }

    /* STAT WIDGETS (REVIEWER & MASTER) */
    .stat-widget { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; transition: 0.2s; }
    .stat-widget:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
    .stat-header { margin-bottom: 12px; }
    .stat-icon-bg { width: 44px; height: 44px; border-radius: 12px; display: flex; justify-content: center; align-items: center; }
    .stat-value { margin: 0; font-size: 2rem; font-weight: 800; color: #0f172a; }
    .stat-title { margin: 4px 0; font-size: 0.9rem; font-weight: 700; color: #64748b; }
    .stat-sub { margin: 0 0 16px; font-size: 0.8rem; color: #94a3b8; }
    .stat-link { font-size: 0.85rem; font-weight: 700; text-decoration: none; display: flex; align-items: center; gap: 4px; margin-top: auto; }

    /* MASTER PANEL */
    .master-panel { margin-top: 24px; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
    .master-panel h3 { margin: 0 0 16px; color: #1e293b; font-size: 1.1rem; }
    .shortcuts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 16px; }
    .shortcut-card { background: white; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center; text-decoration: none; color: #334155; font-weight: 600; font-size: 0.9rem; transition: 0.2s; }
    .shortcut-card:hover { border-color: #3b82f6; color: #2563eb; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.1); }
    .shortcut-card .icon-box { background: #eff6ff; color: #2563eb; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 12px; }

    /* MODAL POPUP DETAIL AGENDA (READ ONLY) */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 9999; display: flex; justify-content: center; align-items: center; padding: 16px; animation: fadeIn 0.2s ease-out; }

    .modal-box { 
        background: white; 
        width: 100%; 
        max-width: 600px; 
        max-height: 90vh; /* Memastikan modal tidak tembus layar atas/bawah di HP */
        display: flex; 
        flex-direction: column; /* Membuat header tetap di atas saat konten di-scroll */
        border-radius: 20px; 
        overflow: hidden; 
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); 
        animation: slideUpModal 0.3s cubic-bezier(0.16, 1, 0.3, 1); 
    }

    .modal-header { padding: clamp(16px, 3vw, 20px) clamp(16px, 3vw, 24px); border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-start; background: #f8fafc; flex-shrink: 0; }
    .modal-body { padding: clamp(16px, 3vw, 24px); overflow-y: auto; }

    /* Mengamankan tampilan grid dalam modal untuk layar HP */
    @media (max-width: 640px) {
        .modal-body > div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important; /* Memaksa info jadwal & lokasi turun ke bawah jika layar terlalu sempit */
        }
    }
    .btn-close { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; }
    .btn-close:hover { color: #dc2626; transform: rotate(90deg); }

    /* Warna Badge Jika Belum Verifikasi */
    .verified-badge { display: inline-flex; align-items: center; gap: 6px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem; font-weight: 700; }
    .verified-badge.unverified { background: #fffbeb; color: #d97706; border-color: #fde68a; }

    /* Warna Status Akun */
    .meta-item .val { font-weight: 700; color: #334155; }
    .meta-item .val.active { color: #16a34a; }
    .meta-item .val.inactive { color: #dc2626; }
    
    /* Memastikan nama prodi yang panjang terbungkus rapi ke bawah */
    .meta-item .dynamic-text { text-align: right; max-width: 140px; line-height: 1.3; font-size: 0.8rem; }
    
    .load-error { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; padding: 12px 16px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 0.9rem; }
    .load-error span { flex: 1 1 200px; }
    .load-error button { background: #92400e; color: #fff; border: none; border-radius: 8px; padding: 8px 14px; font-weight: 700; cursor: pointer; }
    .agenda-item:focus-visible { outline: 2px solid #2563eb; outline-offset: -2px; }
    .date-display { max-width: 100%; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUpModal { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }

    /* ---- Penyempurnaan dasbor ---- */
    .banner-side { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .btn-refresh { background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2); color: #e2e8f0; width: 36px; height: 36px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
    .btn-refresh:hover:not(:disabled) { background: rgba(255,255,255,0.22); }
    .btn-refresh:disabled { opacity: 0.6; cursor: default; }
    .btn-refresh:focus-visible, .btn-close:focus-visible, .shortcut-card:focus-visible, .menu-card:focus-visible, .work-chip:focus-visible, .panel-link:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .spin { animation: dashSpin 1s linear infinite; }
    @keyframes dashSpin { to { transform: rotate(360deg); } }
    .dash-skel { background: linear-gradient(90deg, #eef2f7 25%, #e2e8f0 37%, #eef2f7 63%); background-size: 400% 100%; animation: dashShimmer 1.4s ease infinite; border-radius: 10px; }
    .stat-skel { height: 38px; width: 70px; margin: 0 0 4px; }
    @keyframes dashShimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
    @media (prefers-reduced-motion: reduce) { .dash-skel, .spin { animation: none; } }

    .notice-info { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border-radius: 12px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; font-size: 0.9rem; line-height: 1.5; }
    .notice-info svg { flex-shrink: 0; margin-top: 2px; }
    .stats-row.two-col { grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); }
    .stats-row .content-card { margin: 0; }
    .main-col > .content-card, .main-col > .master-panel { margin-top: 0; }

    .panel-desc { margin: -8px 0 16px; color: #64748b; font-size: 0.85rem; }
    .panel-empty { color: #64748b; font-size: 0.9rem; margin: 4px 0 12px; }
    .panel-empty-block { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
    .panel-link { display: inline-flex; align-items: center; gap: 4px; margin-top: auto; padding-top: 12px; color: #2563eb; font-weight: 700; font-size: 0.85rem; text-decoration: none; }
    .panel-link:hover { text-decoration: underline; }
    .shortcut-card { display: flex; flex-direction: column; align-items: center; }
    .shortcut-sub { display: block; margin-top: 4px; color: #64748b; font-weight: 500; font-size: 0.75rem; }

    .activity-list, .ann-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .activity-list li, .ann-list li { display: flex; gap: 10px; align-items: flex-start; }
    .act-dot { width: 8px; height: 8px; border-radius: 50%; background: #3b82f6; margin-top: 7px; flex-shrink: 0; }
    .act-text { font-size: 0.88rem; color: #1e293b; line-height: 1.4; overflow-wrap: anywhere; }
    .act-meta, .ann-date { font-size: 0.75rem; color: #94a3b8; margin-top: 2px; }
    .ann-title { font-size: 0.9rem; font-weight: 700; color: #0f172a; line-height: 1.35; overflow-wrap: anywhere; }
    .ann-list li svg { margin-top: 3px; flex-shrink: 0; }

    .works-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .work-chip { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 12px; text-decoration: none; background: #fff; transition: 0.2s; }
    .work-chip:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
    .work-chip strong { font-size: 1.4rem; line-height: 1.1; }
    .work-chip span { font-size: 0.78rem; color: #64748b; font-weight: 600; }

    .modal-title { margin: 0; font-size: 1.4rem; color: #0f172a; overflow-wrap: anywhere; }
    .modal-org-pill { font-size: 0.8rem; color: #2563eb; font-weight: 700; background: #eff6ff; padding: 2px 8px; border-radius: 4px; margin-top: 4px; display: inline-block; }
    .modal-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .modal-info-box { background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; }
    .modal-info-label { font-size: 0.75rem; color: #64748b; font-weight: 700; text-transform: uppercase; margin-bottom: 4px; }
    .modal-info-val { font-size: 1rem; font-weight: 800; color: #0f172a; display: flex; align-items: center; gap: 6px; }
    .modal-desc { margin-bottom: 20px; }
    .modal-desc h4 { font-size: 0.9rem; color: #334155; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin: 0 0 8px; }
    .modal-desc p { margin: 0; font-size: 0.9rem; color: #475569; line-height: 1.6; overflow-wrap: anywhere; }
    .modal-contact { background: #eff6ff; padding: 16px; border-radius: 12px; border: 1px dashed #bfdbfe; display: flex; align-items: center; gap: 12px; }
    .modal-contact-icon { background: white; padding: 8px; border-radius: 50%; }
    .modal-contact-label { font-size: 0.75rem; color: #1e40af; font-weight: 700; }
    .modal-contact-val { font-size: 1rem; font-weight: 800; color: #1e3a8a; }
    @media (max-width: 640px) { .modal-info-grid { grid-template-columns: 1fr; } }
`;
