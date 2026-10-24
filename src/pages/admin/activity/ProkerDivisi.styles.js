// Gaya untuk ProkerDivisi.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                * { box-sizing: border-box; }
                body { overflow-x: hidden; width: 100%; margin: 0; }
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                
                /* 1. EFEK HOVER KARTU DI PC */
                @media (min-width: 1025px) {
                    div[style*="transition: all 0.3s"]:hover {
                        transform: translateY(-6px) !important;
                        box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1) !important;
                        border-color: #CBD5E1 !important;
                    }
                    div[style*="transition: all 0.3s"]:hover button {
                        background: #EFF6FF !important;
                        color: #2563EB !important;
                        border-color: #BFDBFE !important;
                    }
                }

                /* ======================================================== */
                /* 2. OPTIMASI TAMPILAN HP (TIDAK MEPET, TAPI TIDAK KEPOTONG) */
                /* ======================================================== */
                @media (max-width: 768px) {
                    /* --- A. Jarak Aman Layar HP --- */
                    div[style*="max-width: 1280"] {
                        padding: 24px 20px !important;
                    }
                    h1 { font-size: 1.6rem !important; }

                    /* --- B. Header & Statistik --- */
                    /* KUNCI PERBAIKAN: Gunakan :not(.mobile-header) agar tidak merusak layout AdminLayout */
                    .pd-header {
                        flex-direction: column !important;
                        gap: 20px !important;
                        margin-bottom: 24px !important;
                    }
                    .pd-header > div { width: 100% !important; }
                    
                    /* Kartu Statistik */
                    div[style*="max-width: 420"] {
                        max-width: 100% !important;
                        padding: 16px !important;
                        gap: 8px !important;
                    }
                    div[style*="max-width: 420"] > div > div:first-child {
                        font-size: 1.3rem !important;
                    }
                    div[style*="max-width: 420"] > div > div:last-child {
                        font-size: 0.65rem !important;
                        text-align: center;
                    }

                    /* --- C. Search & Filter (Lebar Penuh) --- */
                    div[style*="flex-wrap: wrap"][style*="gap: 16"] {
                        flex-direction: column !important;
                        align-items: stretch !important;
                        gap: 12px !important;
                    }
                    div[style*="flex: 1 1 280px"], div[style*="flex: 1 1 200px"] {
                        width: 100% !important;
                        flex: none !important;
                    }
                    div[style*="flex-wrap: wrap"] select { width: 100% !important; }

                    /* --- D. Kartu Proker --- */
                    div[style*="minmax(320px"] {
                        grid-template-columns: 1fr !important;
                        gap: 16px !important;
                    }
                    div[style*="padding: 24px"][style*="border-radius: 20px"] {
                        padding: 16px !important;
                    }

                    /* --- E. Trik Khusus Form & Modal --- */
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] {
                        grid-template-columns: 1fr 1fr !important;
                        gap: 12px !important;
                        padding-bottom: 12px;
                        border-bottom: 1px dashed #CBD5E1;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > input:first-child {
                        grid-column: 1 / -1;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > div {
                        grid-column: 1 / 2; text-align: left !important;
                    }
                    div[style*="grid-template-columns: minmax(100px, 2fr)"] > button {
                        grid-column: 2 / 3; margin-left: auto;
                    }
                    div[style*="width: 20%"] > div:last-child { display: none; }
                    div[style*="maxWidth: 1000"] {
                        width: 100% !important; height: 100% !important; max-height: 100% !important; border-radius: 0 !important;
                    }
                    div[style*="padding: 24px"] { padding: 16px !important; }
                }
            `;
export const styles = {
    container: { fontFamily: '"Plus Jakarta Sans", sans-serif', padding: '32px', maxWidth: 1280, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    header: { marginBottom: 32 },
    title: { fontSize: '1.8rem', fontWeight: 800, margin: 0 },
    subtitle: { color: '#64748B', margin: '4px 0 0' },

    headerLeft: { display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
    breadcrumb: { fontSize: '0.85rem', color: '#2563EB', fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' },
    pageTitle: { fontSize: '2rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.5px' },
    orgBadge: { display: 'inline-block', marginTop: 8, fontSize: '0.9rem', background: '#E2E8F0', color: '#334155', padding: '4px 12px', borderRadius: 20, fontWeight: 600 },
    
    headerRight: { flex: '1 1 300px', display: 'flex', justifyContent: 'flex-end' },
    statCard: { 
        display: 'flex', 
        background: 'white', 
        border: '1px solid #E2E8F0', 
        borderRadius: 20, // Samakan lengkungan dengan kartu
        padding: '20px 28px', // Ruang napas diperbesar
        gap: 24, // Jarak antar angka diperlebar
        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', 
        width: '100%', 
        maxWidth: 420, // Beri sedikit ekstra lebar
        justifyContent: 'space-between' 
    },
    statItem: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
    statValue: { fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' },
    statLabel: { fontSize: '0.75rem', color: '#64748B', fontWeight: 600, marginTop: 4 },
    statDivider: { width: 1, background: '#E2E8F0' },

    controlsArea: { display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 },
    controlRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
    searchBar: { flex: '1 1 280px', display: 'flex', alignItems: 'center', background: 'white', border: `1px solid #E2E8F0`, borderRadius: 12, boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' },
    searchInput: { border: 'none', padding: '14px 12px', outline: 'none', width: '100%', fontSize: '0.95rem', borderRadius: 12, background: 'transparent' },
    filterGroup: { display: 'flex', gap: 12, flexWrap: 'wrap', flex: '1 1 200px', justifyContent: 'flex-end' },
    selectFilter: { padding: '0 16px', height: 48, borderRadius: 12, border: `1px solid #E2E8F0`, background: 'white', fontSize: '0.95rem', cursor: 'pointer', outline: 'none', fontWeight: 600, color: '#334155', flex: '1 1 100%' },
    emptyState: { textAlign: 'center', padding: '80px 20px', background: 'white', borderRadius: 24, border: '1px dashed #CBD5E1' },
    emptyIcon: { fontSize: '4rem', marginBottom: 20 },
    
    // Grid Card Responsif (Otomatis turun ke bawah di HP)
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }, // Gap diperbesar jadi 24
    
    card: { 
        background: 'white', 
        borderRadius: 20, // Sudut lebih melengkung manis
        border: '1px solid #E2E8F0', 
        padding: 24, // Ruang dalam (napas) diperbesar
        display: 'flex', 
        flexDirection: 'column', 
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', // Animasi lebih halus
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', // Bayangan dasar lembut
        cursor: 'default' // Tambahkan ini agar siap untuk hover effect di CSS nanti
    },
    cardHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: 12, alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 },
    catBadge: { fontSize: '0.7rem', fontWeight: 700, background: '#F1F5F9', padding: '4px 8px', borderRadius: 6 },
    cardTitle: { fontSize: '1.1rem', fontWeight: 700, margin: '0 0 8px', lineHeight: 1.4 },
    cardInfo: { fontSize: '0.85rem', color: '#64748B', marginBottom: 16 },
    btnCard: { 
        marginTop: 'auto', 
        width: '100%', 
        background: '#F8FAFC', // Ubah latar jadi abu-abu super muda
        border: '1px solid #E2E8F0', // Border lebih soft
        padding: '12px', // Padding diperbesar agar nyaman diklik
        borderRadius: 12, 
        cursor: 'pointer', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        gap: 8,
        fontWeight: 600,
        transition: '0.2s'
    },
    
    // Modal Styles
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: 'white', width: '90%', maxWidth: 1000, maxHeight: '90vh', borderRadius: 20, display: 'flex', flexDirection: 'column', boxShadow:'0 20px 25px -5px rgba(0,0,0,0.1)' },
    modalHeader: { padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalTitle: { margin: 0, fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.3, paddingRight: 16 },
    closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', flexShrink: 0 },
    modalBody: { padding: 24, overflowY: 'auto', flex: 1, overflowX: 'hidden' },
    
    // Stepper
    stepperContainer: { display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: 20 },
    stepperLine: { position: 'absolute', top: 12, left: 0, right: 0, height: 2, background: '#E2E8F0', zIndex: 0 },
    stepItem: { position: 'relative', zIndex: 1, textAlign: 'center', width: '20%' },
    stepDot: { width: 24, height: 24, borderRadius: '50%', margin: '0 auto 8px', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 },
    stepLabel: { fontSize: '0.75rem' },

    // Tabs - Diperbaiki dengan flex-wrap agar tidak sesak di mobile
    tabContainer: { display: 'flex', padding: '0 16px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 4, flexWrap: 'wrap' },
    tab: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', outline: 'none', transition: 'all 0.2s ease', flex: '1 1 auto', textAlign: 'center', fontSize: '0.85rem' },
    tabActive: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid #2563EB', color: '#2563EB', fontWeight: 700, cursor: 'pointer', outline: 'none', flex: '1 1 auto', textAlign: 'center', fontSize: '0.85rem' },
    tabDisabled: { padding: '14px 12px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: '#CBD5E1', cursor: 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, outline: 'none', flex: '1 1 auto', fontSize: '0.85rem' },
    badge: { background: '#EF4444', color: '#FFF', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, marginLeft: 6 },
    
    // Forms & Inputs
    formSection: { background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: 16 },
    sectionTitle: { fontSize: '0.9rem', fontWeight: 700, margin: '0 0 12px', color: '#334155' },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 6, color: '#334155' },
    input: { width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem', boxSizing: 'border-box' },
    inputSmall: { padding: '8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.85rem', boxSizing: 'border-box' },
    textarea: { width: '100%', padding: '10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem', fontFamily: 'inherit', boxSizing: 'border-box' },
    
    // Doc Items
    docCard: { background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 12, padding: 16, marginBottom: 12 },
    docIcon: { background: '#F1F5F9', padding: 12, borderRadius: 12, height:'fit-content' },
    docName: { fontWeight: 700, fontSize: '0.95rem', color: '#1E293B', wordBreak: 'break-word' },
    docMeta: { fontSize: '0.8rem', color: '#64748B', marginTop: 4, wordBreak: 'break-word' },
    versionBadge: { background: '#FEF3C7', color: '#D97706', fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, fontWeight: 700, marginLeft: 8 },
    
    // Buttons Small
    btnSmall: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#EFF6FF', color: '#2563EB', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none', justifyContent: 'center', flex: '1 1 auto' },
    btnSmallAction: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F1F5F9', color: '#0F172A', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', border: '1px solid #CBD5E1', justifyContent: 'center', flex: '1 1 auto' },
    btnSmallRed: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#FEF2F2', color: '#DC2626', padding: '8px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, border: 'none', cursor: 'pointer', textDecoration: 'none', justifyContent: 'center', flex: '1 1 auto' },
    iconBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' },
    iconBtnDelete: { background: '#FEF2F2', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer', color: '#DC2626' },
    btnAdd: { display: 'flex', alignItems: 'center', gap: 6, background: '#EFF6FF', color: '#2563EB', border: 'none', padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' },

    // History Dropdown
    historyDropdown: { marginTop: 12, paddingTop: 12, borderTop: '1px dashed #E2E8F0', paddingLeft: 12 },
    histTitle: { fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: 8 },
    histItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', fontSize: '0.85rem', marginBottom: 8, color: '#475569', gap: 8, flexWrap: 'wrap' },
    
    // Actions
    actionRow: { display: 'flex', gap: 12, marginTop: 24, paddingTop: 16, borderTop: '1px solid #F1F5F9', flexWrap: 'wrap' },
    btnPri: { display: 'inline-flex', alignItems: 'center', gap: 8, background: '#2563EB', color: 'white', border: 'none', padding: '12px 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', fontSize: '0.9rem', transition: '0.2s', flex: '1 1 auto' },
    btnSec: { display: 'inline-flex', alignItems: 'center', gap: 8, background: 'white', color: '#475569', border: '1px solid #CBD5E1', padding: '12px 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', fontSize: '0.9rem', transition: '0.2s', flex: '1 1 auto' },

    // LPJ Split View - Ditambahkan flex-wrap agar menumpuk di mobile
    splitView: { display: 'flex', gap: 24, height: '100%', flexWrap: 'wrap' },
    splitLeft: { flex: '1 1 300px', background: '#F8FAFC', padding: 20, borderRadius: 16, border: '1px solid #E2E8F0' },
    splitRight: { flex: '2 1 400px' },
    splitHeader: { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 16, color: '#334155', borderBottom: '1px solid #E2E8F0', paddingBottom: 12 },
    labelMini: { fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 },
    valueBig: { fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' },
    miniDocLink: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px', background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: '0.85rem', textDecoration: 'none', color: '#2563EB', fontWeight: 600 },
    btnFull: { width: '100%', padding: '14px', background: '#2563EB', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', marginTop: 16 },

    // Chat
    chatContainer: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: '400px', background:'#FFF' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: '16px 20px', background: '#f0f2f5', border: '1px solid #E2E8F0', borderBottom: 'none', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
    chatFooter: { padding: '12px 16px', border: '1px solid #E2E8F0', borderTop: 'none', background: '#FFF', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
    quickReplyChip: { padding: '6px 12px', borderRadius: 20, border: '1px solid #E2E8F0', background: '#FFF', color: '#64748B', fontSize: '0.75rem', cursor: 'pointer', whiteSpace: 'nowrap' },
    chatInputArea: { display: 'flex', gap: 10, alignItems: 'flex-end', marginTop: 8 },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', background: '#F8FAFC', resize: 'none', outline: 'none', maxHeight: '100px', fontFamily: 'inherit', boxSizing: 'border-box' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    chatEmpty: { textAlign: 'center', color: '#94A3B8', fontSize: '0.9rem', marginTop: 80, opacity: 0.8 },

    // History Log
    historyList: { display: 'flex', flexDirection: 'column', gap: 16 },

    // Alerts
    revisionBox: { background: '#FEF2F2', border: '1px solid #FECACA', padding: 16, borderRadius: 12, marginBottom: 24 },
    successBox: { background: '#F0FDF4', border: '1px solid #BBF7D0', padding: 20, borderRadius: 12, marginBottom: 24, display: 'flex', gap: 16, alignItems: 'center' },
    infoBox: { background: '#EFF6FF', padding: 12, borderRadius: 8, fontSize: '0.85rem', color: '#1E40AF', border: '1px dashed #BFDBFE' },
    dispCard: { display: 'flex', gap: 16, alignItems: 'center', padding: 16, background: '#FFF', border: '1px solid #BBF7D0', borderRadius: 12, textDecoration: 'none', marginBottom: 12 },
    
    fadeIn: { animation: 'fadeIn 0.3s ease-out' }
};
