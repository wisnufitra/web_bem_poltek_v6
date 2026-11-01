// Gaya untuk AdminStruktur.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `;
export const CSS_STYLES = `
    .struktur-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .page-center { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .page-header { margin-bottom: 24px; display: flex; gap: 24px; align-items: flex-start;}
    .page-title { font-size: 1.8rem; font-weight: 800; margin: 0; color: #1e293b; }
    .page-subtitle { color: #64748b; margin: 4px 0 0 0; }
    .btn-back { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; font-weight: 600; cursor: pointer; }
    
    .tab-container { display: flex; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px; gap: 24px;}
    .tab-button { background: transparent; border: none; padding: 12px 0; font-size: 1.05rem; font-weight: 700; color: #64748b; cursor: pointer; border-bottom: 3px solid transparent; transition: 0.2s;}
    .tab-button.active { color: #2563eb; border-bottom-color: #2563eb; }
    
    /* ANALITIK MINI & SEARCH GLOBAL */
    .dashboard-top-panel { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .stat-card { display: flex; justify-content: space-between; align-items: center; padding: 16px; background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; }
    .stat-title { margin: 0; color: #64748b; font-size: 0.85rem; font-weight: 600; text-transform: uppercase;} .stat-value { margin: 4px 0 0; font-size: 1.8rem; font-weight: 800; color: #0f172a; }
    .stat-icon-wrapper { color: #3b82f6; background-color: #eff6ff; border-radius: 12px; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; }

    .search-bar-global { position: relative; width: 100%; display: flex; align-items: center; }
    .search-bar-global .search-icon { position: absolute; left: 16px; color: #94a3b8; }
    .search-input-global { width: 100%; padding: 14px 16px 14px 44px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 1rem; outline: none; transition: 0.2s; box-sizing: border-box; background: #fff;}
    .search-input-global:focus { border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); }
    .search-clear { position: absolute; right: 16px; background: none; border: none; color: #94a3b8; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 4px;}
    .search-clear:hover { color: #ef4444; }

    .main-layout { display: grid; grid-template-columns: 320px 1fr; gap: 24px; align-items: start; }
    
    /* SIDEBAR STICKY */
    .sidebar-wrapper { position: sticky; top: 24px; } 
    /* Ponsel/tablet: daftar periode di atas, editor di bawah (dulu editor terdorong keluar layar & hanya selebar 59px) */
    @media (max-width: 900px) {
        .main-layout { grid-template-columns: minmax(0, 1fr); }
        .sidebar-wrapper { position: static; }
        .editor-area { min-width: 0; }
        .struktur-page { padding: 16px; }
        .editor-header, .editor-body, .pembina-container { padding: 16px; }
    }

    .card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); overflow: hidden; }
    .card-header-flex { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid #f1f5f9; background: #fff;}
    .card-title { margin: 0; font-size: 1.1rem; font-weight: 700; display: flex; align-items: center; gap: 8px;}
    
    .form-tambah-periode { padding: 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 10px;}
    .form-label { font-size: 0.8rem; font-weight: 700; color: #64748b; }
    .input-sm { width: 100%; padding: 8px 12px; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 0.9rem; outline: none; }
    .form-actions { display: flex; gap: 8px; }
    .btn-sm { flex: 1; padding: 8px; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; text-align: center; }
    .btn-success { background: #16a34a; color: white; border:none; padding:10px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:flex; gap:6px; align-items:center;} 
    
    /* PERBAIKAN TOMBOL BATAL & OUTLINE */
    .btn-secondary-outline { background: white; color: #475569; border: 1px solid #cbd5e1; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: 0.2s;}
    .btn-secondary-outline:hover { background: #f1f5f9; border-color: #94a3b8; color: #0f172a;}
    
    .btn-danger-outline { background: white; color: #ef4444; border: 1px solid #fca5a5; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; gap: 6px; align-items: center;}
    
    .btn-outline-dashed { width: 100%; padding: 12px; background: #f8fafc; border: 2px dashed #cbd5e1; color: #475569; font-weight: 600; border-radius: 12px; cursor: pointer; transition: 0.2s;}
    .btn-outline-dashed:hover { border-color: #3b82f6; color: #2563eb; background: #eff6ff;}

    .periode-list { display: flex; flex-direction: column; padding: 12px;}
    .periode-item { padding: 12px 16px; border-radius: 12px; cursor: pointer; transition: 0.2s; display: flex; justify-content: space-between; align-items: center;}
    .periode-item.selected { background: #eff6ff; border: 1px solid #bfdbfe; }
    .pi-info h4 { margin: 0 0 4px 0; font-size: 0.95rem; font-weight: 700;}
    .pi-info p { margin: 0; font-size: 0.8rem; color: #64748b; }
    .badge-active { background: #dcfce7; color: #16a34a; font-size: 0.7rem; font-weight: 800; padding: 4px 8px; border-radius: 12px; display: flex; align-items: center; gap: 4px; border: 1px solid #bbf7d0;}
    
    .editor-header { padding: 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;}
    .editor-title { margin: 0 0 4px 0; font-size: 1.5rem; color: #0f172a; }
    .editor-subtitle { margin: 0; font-size: 0.9rem; color: #64748b; }
    .btn-icon-primary { background: #eff6ff; color: #2563eb; border: none; padding: 6px; border-radius: 8px; cursor: pointer; }
    .btn-icon-danger { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; padding: 8px; border-radius: 8px; cursor: pointer; display: flex; align-items: center;}
    .btn-icon-danger:hover { background: #fee2e2; }

    /* EDITOR AREA */
    .editor-body { padding: 24px; background: #f8fafc; }
    .divisi-wrapper { display: flex; flex-direction: column; gap: 24px; }
    .divisi-box { background: white; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.02);}
    .divisi-box-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: #fff; border-bottom: 1px solid #f1f5f9; }
    .divisi-box-header h3 { margin: 0; font-size: 1.1rem; color: #0f172a; display: flex; align-items: center; gap: 10px;}
    .btn-tambah-anggota { display: flex; align-items: center; gap: 6px; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; padding: 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    
    .pembina-container { padding: 24px; background: #f8fafc;}
    .anggota-grid { padding: 20px; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 16px; }
    .anggota-card { display: flex; align-items: center; gap: 16px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; position: relative;}
    .anggota-card.legacy-card { background: #fffbeb; border-color: #fde68a; } 
    
    .ac-foto { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; border: 2px solid #f1f5f9;}
    .ac-info { flex: 1; overflow: hidden; }
    .ac-jabatan { font-size: 0.75rem; font-weight: 800; color: #3b82f6; text-transform: uppercase; }
    .ac-nama { margin: 2px 0; font-size: 0.95rem; font-weight: 700; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ac-prodi { margin: 0 0 6px 0; font-size: 0.8rem; color: #64748b; }
    
    .badge-linked { display: inline-flex; align-items: center; gap: 4px; font-size: 0.65rem; background: #dcfce7; color: #15803d; padding: 2px 8px; border-radius: 12px; font-weight: 700;}
    .badge-legacy { display: inline-flex; align-items: center; gap: 4px; font-size: 0.65rem; background: #ffedd5; color: #c2410c; padding: 2px 8px; border-radius: 12px; font-weight: 700;}
    
    .ac-actions { display: flex; gap: 10px; align-items: center;}
    .order-actions { display: flex; flex-direction: column; gap: 2px; }
    .order-actions button { background: #f1f5f9; border: none; border-radius: 4px; width: 24px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b;}
    
    .main-actions { display: flex; flex-direction: column; gap: 4px; }
    .btn-act { background: #f1f5f9; color: #475569; border: none; width: 28px; height: 28px; border-radius: 6px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .btn-act.btn-link { background: #eff6ff; color: #2563eb; } 
    .btn-act.btn-del { background: #fef2f2; color: #ef4444; } 

    /* PEMBINA CARD BUTTONS */
    .pembina-card-actions { display: flex; gap: 8px; margin-top: 16px; width: 100%; justify-content: center; }
    .btn-card-action { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease; border: 1px solid transparent; flex: 1; max-width: 100px; }
    .btn-edit { background-color: #f1f5f9; color: #475569; border-color: #e2e8f0; }
    .btn-edit:hover { background-color: #e2e8f0; color: #1e293b; border-color: #cbd5e1; }
    .btn-delete { background-color: transparent; color: #ef4444; border-color: #fca5a5; }
    .btn-delete:hover { background-color: #fef2f2; color: #dc2626; border-color: #ef4444; }

    /* MODAL */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); display: flex; justify-content: center; align-items: center; z-index: 9999; }
    .modal-content { background: white; width: 100%; max-width: 500px; border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); }
    .modal-header { padding: 20px 24px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
    .modal-header h3 { margin: 0; font-size: 1.2rem; color: #0f172a; }
    .modal-body { padding: 24px; max-height: 80vh; overflow-y: auto;}
    .form-group label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 8px; color: #334155;}
    .req { color: #ef4444; }
    .input-field { width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; outline: none; box-sizing: border-box;}
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .mt-2 { margin-top: 8px; } .mt-3 { margin-top: 16px; }
    .mb-4 { margin-bottom: 16px; }
    .w-full { width: 100%; }
    
    .bg-blue-50 { background-color: #eff6ff; }
    .border-blue { border: 1px solid #bfdbfe; border-radius: 8px; }

    .upload-box { display: flex; gap: 16px; align-items: center; background: #f8fafc; padding: 12px; border-radius: 8px; border: 1px dashed #cbd5e1;}
    .photo-preview { width: 60px; height: 60px; border-radius: 8px; object-fit: cover; border: 1px solid #e2e8f0;}
    .btn-upload { display: inline-flex; align-items: center; gap: 6px; background: white; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; cursor: pointer;}
    .search-input-wrap { position: relative; }
    .search-input-wrap .search-icon { position: absolute; left: 12px; top: 10px; color: #94a3b8; }
    .search-input-wrap input { width: 100%; padding: 10px 12px 10px 36px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; box-sizing: border-box;}
    .search-results { border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px; max-height: 150px; overflow-y: auto; background: white; }
    .search-item { padding: 10px; display: flex; gap: 12px; align-items: center; cursor: pointer; border-bottom: 1px solid #f1f5f9; }
    .search-item.selected { background: #eff6ff; border-left: 3px solid #2563eb; }
    .search-item img { width: 32px; height: 32px; border-radius: 50%; }
    .search-item strong { display: block; font-size: 0.9rem; color: #0f172a; }
    .search-item span { font-size: 0.75rem; color: #64748b; }

    /* LINKED USER CARD (Detail Profil Canggih) */
    .linked-user-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; margin-bottom: 16px;}
    .luc-header { background: #dcfce7; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #bbf7d0;}
    .luc-h-title { display: flex; align-items: center; gap: 8px; color: #16a34a; font-weight: 700; font-size: 0.85rem;}
    .btn-unlink-sm { background: white; border: 1px solid #fca5a5; color: #ef4444; padding: 4px 10px; border-radius: 6px; cursor: pointer; display:flex; align-items:center; gap: 4px; font-size: 0.75rem; font-weight: 600;}
    .btn-unlink-sm:hover { background: #fef2f2; }
    .luc-body { display: flex; gap: 16px; padding: 16px; }
    .luc-body img { width: 70px; height: 70px; border-radius: 50%; object-fit: cover; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.05);}
    .luc-info strong { display: block; font-size: 1.05rem; color: #0f172a; margin-bottom: 4px;}
    .luc-meta { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: #475569; margin-bottom: 2px;}
    .luc-socials { display: flex; gap: 12px; margin-top: 8px; flex-wrap: wrap;}
    .luc-socials div { display: flex; align-items: center; gap: 4px; font-size: 0.75rem; background: white; border: 1px solid #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #64748b;}

    .mutasi-box { 
        background: #f8fafc; 
        border: 2px dashed #cbd5e1; 
        border-radius: 12px; 
        padding: 16px; 
        transition: all 0.3s ease; 
    }
    .mutasi-box:focus-within { border-color: #3b82f6; background: #eff6ff; }
    
    /* Animasi saat Mutasi Terjadi */
    .mutasi-box.is-mutating {
        border-color: #f59e0b;
        background: #fffbeb;
    }

    .mutasi-header { display: flex; align-items: center; gap: 8px; color: #1e40af; margin-bottom: 12px; }
    .mutasi-header label { margin: 0; font-size: 0.9rem; font-weight: 700; color: #1e40af; }
    
    .mutasi-select-active { 
        border-color: #f59e0b; 
        background-color: white; 
        color: #b45309; 
        font-weight: 600; 
    }

    .mutasi-alert { 
        display: flex; 
        gap: 12px; 
        background: white; 
        border: 1px solid #fde68a; 
        padding: 12px; 
        border-radius: 8px; 
        color: #b45309; 
        margin-top: 12px; 
        align-items: flex-start;
        box-shadow: 0 2px 4px rgba(0,0,0,0.02);
    }
    .mutasi-alert-icon { flex-shrink: 0; margin-top: 2px; }
    .mutasi-alert-text { font-size: 0.85rem; line-height: 1.6; }
    
    .badge-divisi { 
        display: inline-block; 
        background: #fef3c7; 
        border: 1px solid #fcd34d; 
        padding: 2px 8px; 
        border-radius: 6px; 
        font-weight: 700; 
        color: #d97706; 
        margin: 2px 4px;
        font-size: 0.8rem;
    }

    /* --- CUSTOM CONFIRM POPUP STYLES --- */
    .confirm-modal { text-align: center; max-width: 400px; padding: 32px 24px; animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    
    .confirm-icon-box { width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
    .confirm-icon-box.danger { background: #fee2e2; color: #ef4444; border: 4px solid #fecaca; }
    .confirm-icon-box.warning { background: #fef3c7; color: #d97706; border: 4px solid #fde68a; }
    .confirm-icon-box.primary { background: #dbeafe; color: #2563eb; border: 4px solid #bfdbfe; }
    
    .confirm-title { font-size: 1.3rem; font-weight: 800; color: #0f172a; margin: 0 0 10px; }
    .confirm-message { font-size: 0.95rem; color: #475569; margin: 0 0 28px; line-height: 1.5; }
    
    .confirm-actions { display: flex; gap: 12px; justify-content: center; }
    
    .btn-danger { background: #ef4444; color: white; border: none; padding: 12px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-danger:hover { background: #dc2626; box-shadow: 0 4px 12px rgba(239,68,68,0.3); }
    
    .btn-warning { background: #f59e0b; color: white; border: none; padding: 12px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s;}
    .btn-warning:hover { background: #d97706; box-shadow: 0 4px 12px rgba(245,158,11,0.3); }

    @keyframes popIn { 
        0% { transform: scale(0.9); opacity: 0; } 
        100% { transform: scale(1); opacity: 1; } 
    }
    
    .mutasi-hint { color: #64748b; display: block; margin-top: 8px; font-size: 0.75rem; }
    
    .modal-footer { margin-top: 24px; display: flex; justify-content: flex-end; gap: 12px; }
    .btn-primary { padding: 10px 16px; background: #2563eb; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; color: white; display: flex; align-items: center; gap: 6px; }
    .toast { position: fixed; top: 20px; right: 20px; background: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 1000; animation: slideDown 0.3s ease; }
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
`;
