// Gaya untuk RktVerifikasi.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 80px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Inter', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; width: 90%; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .icon-wrap-denied { width: 80px; height: 80px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: inset 0 0 0 10px white, 0 0 0 1px #fca5a5;}
                `;
export const INLINE_CSS_2 = `
                /* ANIMASI & EFEK UMUM */
                .spin { animation: spin 1s linear infinite; } 
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } 
                @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
                @keyframes modalFadeIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
                .pulse-dot { width: 10px; height: 10px; background-color: #f59e0b; border-radius: 50%; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
                @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }

                /* CSS MURNI UNTUK HOVER & TABEL PREMIUM */
                .table th { 
                    text-align: left !important; 
                    padding: 18px 24px !important; 
                    background: #f1f5f9 !important; 
                    color: #475569 !important; 
                    font-size: 0.75rem !important; 
                    font-weight: 800 !important; 
                    text-transform: uppercase !important; 
                    border-bottom: 2px solid #cbd5e1 !important; 
                    letter-spacing: 0.05em; 
                    white-space: nowrap; 
                }
                .table th:last-child { text-align: center !important; }
                .table td { 
                    padding: 24px !important; 
                    border-bottom: 1px solid #f1f5f9 !important; 
                    vertical-align: middle !important; 
                }
                .table th:first-child, .table td:first-child { padding-left: 32px !important; }
                .table th:last-child, .table td:last-child { padding-right: 32px !important; }
                
                /* EFEK HOVER PC */
                @media (min-width: 1025px) {
                    .table-row { transition: all 0.2s ease; }
                    .table-row:hover { background-color: #f8fafc; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
                    .table-row:hover button { transform: scale(1.05); }
                    .file-link-hover:hover { background-color: #eff6ff !important; border-color: #bfdbfe !important; transform: translateY(-2px); }
                    .hover-bg-orange:hover { background-color: #fed7aa !important; }
                    .close-btn-mobile:hover { background-color: #e2e8f0 !important; }
                }

                /* ========================================= */
                /* CSS RESPONSIVE UTAMA (MEDIA QUERIES)      */
                /* ========================================= */

                /* UNTUK TABLET (Layar dibawah 1024px) */
                @media (max-width: 1024px) {
                    /* KUNCI PERBAIKAN: Gunakan display block agar panel kiri dan kanan tidak menyusut paksa */
                    .responsive-modal-grid {
                        display: block !important; 
                        overflow-y: auto !important; 
                    }
                    .left-panel-responsive {
                        border-right: none !important;
                        border-bottom: 1px solid #e2e8f0;
                        padding: 24px !important;
                        height: auto !important;
                    }
                    .right-panel-responsive {
                        overflow-y: visible !important;
                        flex: none !important;
                        height: auto !important;
                    }
                    .table td, .table th { padding: 16px 12px !important; }
                }

                /* UNTUK HP / SMARTPHONE (Layar dibawah 768px) */
                @media (max-width: 768px) {
                    /* Jarak Aman Utama */
                    .page-container { padding: 20px 14px !important; }
                    .page-title { font-size: 1.6rem !important; }
                    
                    /* Header & Filter numpuk ke bawah */
                    .header-responsive { flex-direction: column !important; align-items: stretch !important; gap: 16px; margin-bottom: 24px !important; }
                    .legend-box { width: 100%; text-align: left !important; box-sizing: border-box; max-width: 100% !important; }
                    .controls-responsive { flex-direction: column !important; align-items: stretch !important; gap: 12px !important;}
                    .search-box-wrap { width: 100%; flex: none !important; box-sizing: border-box; }
                    .filter-wrapper { width: 100%; flex: none !important; box-sizing: border-box; }

                    /* Modal di HP jadi Full Screen */
                    .modal-overlay-responsive { padding: 0 !important; }
                    .modal-box-responsive { 
                        height: 100vh !important; 
                        width: 100% !important; 
                        border-radius: 0 !important; 
                    }
                    .modal-header-responsive { padding: 16px !important; flex-wrap: wrap; }
                    .mobile-pad { padding: 20px 16px !important; }
                    
                    /* Tab bisa di-scroll ke samping di HP */
                    .tab-container-responsive {
                        overflow-x: auto !important;
                        white-space: nowrap !important;
                        padding: 0 8px !important;
                        -webkit-overflow-scrolling: touch;
                        flex-wrap: nowrap !important;
                    }
                    .tab-btn-responsive { flex: 0 0 auto !important; padding: 12px 16px !important; font-size: 0.85rem !important; }
                    
                    /* Status & Tombol */
                    .status-grid-responsive { grid-template-columns: 1fr !important; gap: 12px !important; }
                    .action-buttons-mobile { flex-direction: column !important; gap: 12px !important; }
                    .action-buttons-mobile button { padding: 14px !important; font-size: 0.95rem !important; }

                    /* Chat & Timeline */
                    .chat-input-mobile { padding: 16px !important; }
                    .mobile-chat-avatar { display: none !important; } /* Sembunyikan avatar chat di HP agar teks muat */
                    .timeline-header-responsive { flex-direction: column !important; align-items: flex-start !important; gap: 4px !important; }
                    .timeline-date-responsive { text-align: left !important; display: flex; gap: 8px; align-items: center; margin-top: 4px; }
                }
            `;
export const styles = {
    container: { fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', padding: '40px', backgroundColor: '#f8fafc', color: '#1e293b', minHeight: '100vh', boxSizing: 'border-box' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    // Header
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 20 },
    title: { fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px', color: '#0f172a' },
    subtitle: { color: '#64748b', margin: '6px 0 0 0', fontSize: '1rem', fontWeight: 500 },
    legendBox: { 
        background: 'white', 
        padding: '16px 24px', 
        borderRadius: 16, 
        border: '1px solid #e2e8f0', 
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' 
        /* textAlign: 'right', flex, dan maxWidth dihapus agar rapi memeluk konten */
    },
    permBadge: { background: '#eff6ff', color: '#2563eb', fontSize: '0.75rem', fontWeight: 800, padding: '6px 12px', borderRadius: 20, border: '1px solid #bfdbfe', display: 'inline-flex', alignItems: 'center', gap: 6 },
    
    // Filters & Controls
    controls: { display: 'flex', gap: 16, marginBottom: 28, flexWrap: 'wrap' },
    searchBox: { flex: '1 1 300px', display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '0 16px', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)', transition: '0.2s' },
    searchInput: { border: 'none', padding: '14px', outline: 'none', width: '100%', fontSize: '0.95rem', background: 'transparent', color: '#0f172a', fontWeight: 500 },
    filterSelect: { 
        padding: '14px 44px', 
        borderRadius: '14px', 
        border: '1px solid #e2e8f0', 
        background: 'white', 
        cursor: 'pointer', 
        fontSize: '0.95rem', 
        fontWeight: 700, 
        color: '#334155', 
        outline: 'none', 
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
        appearance: 'none', 
        WebkitAppearance: 'none',
        width: '100%',
        minWidth: '240px'
    },

    // Table Context
    tableCard: { background: 'white', borderRadius: 20, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)', width: '100%' },
    table: { width: '100%', borderCollapse: 'collapse', minWidth: 900 },
    moneyMeta: { fontSize: '0.75rem', color: '#047857', marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, background: '#ecfdf5', padding: '4px 10px', borderRadius: 6, border: '1px solid #a7f3d0' },
    versionBadge: { background: '#1e293b', color: 'white', padding: '4px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 800, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
    actionBtn: { border: 'none', padding: '10px 20px', borderRadius: 10, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 800, transition: '0.2s', boxShadow: '0 4px 6px rgba(37, 99, 235, 0.15)' },
    statusBadge: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 800 },
    dotPendingContainer: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%', background: '#fffbeb', border: '1px solid #fde68a' },

    // MODAL STYLES
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(4px)', padding: 20, boxSizing: 'border-box' },
    modalBox: { background: 'white', width: '100%', maxWidth: 1200, height: '90vh', borderRadius: 24, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', animation: 'modalFadeIn 0.2s ease-out' },
    modalHeader: { padding: '24px 32px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', flexShrink: 0 },
    versionTag: { background: '#f1f5f9', color: '#475569', fontSize: '0.75rem', padding: '4px 10px', borderRadius: 6, fontWeight: 800 },
    closeBtn: { background: '#f8fafc', width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', color: '#64748b', transition: '0.2s', flexShrink: 0 },
    
    modalGrid: { display: 'grid', gridTemplateColumns: '340px 1fr', flex: 1, overflow: 'hidden' }, 
    leftPanel: { padding: 32, background: '#f8fafc', borderRight: '1px solid #e2e8f0', overflowY: 'auto', display: 'flex', flexDirection: 'column' },
    rightPanel: { display: 'flex', flexDirection: 'column', overflowY: 'auto' },
    
    budgetHighlightCard: { background: 'white', border: '1px solid #e2e8f0', borderRadius: 16, padding: 20, boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    budgetLabel: { fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 800 },
    budgetValue: { fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginTop: 6 },
    
    pdfCard: { background: 'white', borderRadius: 16, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    fileLinkBox: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, textDecoration: 'none', color: '#1e293b', fontSize: '0.85rem', fontWeight: 700, transition: '0.2s' },
    
    tabContainer: { display: 'flex', borderBottom: '1px solid #e2e8f0', background: 'white', padding: '0 24px', flexShrink: 0, gap: 4 },
    tab: { padding: '18px 24px', border: 'none', background: 'white', cursor: 'pointer', color: '#64748b', fontWeight: 700, fontSize: '0.9rem', borderBottom: '3px solid transparent', transition: '0.2s', outline: 'none' },
    tabActive: { padding: '18px 24px', border: 'none', background: 'white', cursor: 'pointer', color: '#2563eb', fontWeight: 800, fontSize: '0.9rem', borderBottom: '3px solid #2563eb', outline: 'none' },
    
    label: { display: 'block', fontSize: '0.9rem', fontWeight: 800, color: '#1e293b', marginBottom: 8 },
    input: { padding: '12px 16px', borderRadius: 12, border: '1px solid #cbd5e1', fontSize: '1rem', width: '100%', outlineColor: '#2563eb', boxSizing: 'border-box' },
    tag: { padding: '8px 16px', borderRadius: 20, border: '1px solid #cbd5e1', background: 'white', color: '#475569', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, transition: '0.2s' },
    tagActive: { padding: '8px 16px', borderRadius: 20, border: '1px solid #2563eb', background: '#eff6ff', color: '#2563eb', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 800 },
    textArea: { width: '100%', padding: '16px', borderRadius: 16, border: '1px solid #cbd5e1', boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.95rem', outlineColor: '#2563eb', resize: 'vertical' },
    uploadArea: { border: '2px dashed #cbd5e1', padding: 24, borderRadius: 16, textAlign: 'center', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: '0.2s' },

    btnApprove: { background: '#10b981', color: 'white', border: 'none', padding: '16px', borderRadius: 14, fontWeight: 800, fontSize: '1rem', cursor: 'pointer', flex: 1, display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', boxShadow: '0 8px 16px rgba(16,185,129,0.25)', transition: '0.2s' },
    btnReject: { background: 'white', color: '#ef4444', border: '2px solid #fecaca', padding: '16px', borderRadius: 14, fontWeight: 800, fontSize: '1rem', cursor: 'pointer', flex: 1, display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', transition: '0.2s' },
    
    // Chat
    chatInputArea: { display: 'flex', gap: 12, padding: '20px 24px', borderTop: '1px solid #e2e8f0', background: 'white', flexShrink: 0 },
    chatInput: { flex: 1, padding: '14px 20px', borderRadius: 30, border: '1px solid #cbd5e1', outline: 'none', background: '#f8fafc', fontSize: '0.95rem', fontFamily: 'inherit', boxSizing: 'border-box' },
    chatSendBtn: { background: '#2563eb', color: 'white', border: 'none', width: 48, height: 48, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(37,99,235,0.3)', transition: '0.2s', flexShrink: 0 },
    
    statusGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
    infoBox: { padding: 24, border: '1px solid #e2e8f0', borderRadius: 16, background: '#f8fafc' },
    metaRow: { marginBottom: 16, fontSize: '0.95rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 12 }
};
