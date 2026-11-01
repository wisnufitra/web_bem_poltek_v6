// Gaya untuk VerifikasiEksternal.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }
                .modern-table { width: 100%; border-collapse: separate; border-spacing: 0; }
                .modern-table th { text-align: left; padding: 14px 16px; background: #F8FAFC; color: #64748B; font-size: 0.75rem; font-weight: 700; border-bottom: 1px solid #E2E8F0; text-transform: uppercase; letter-spacing: 0.05em; }
                .modern-table td { padding: 16px; border-bottom: 1px solid #F1F5F9; vertical-align: middle; }
                .modern-table tr:hover td { background: #F8FAFC; }
                .rab-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
                .rab-table th { background: #F1F5F9; padding: 10px; text-align: left; color: #475569; border-bottom: 1px solid #E2E8F0; }
                .rab-table td { padding: 10px; border-bottom: 1px solid #F1F5F9; }
                .rab-table tr:last-child td { border-bottom: none; }
                .modern-table { min-width: 760px; }
                .rab-table { min-width: 420px; }
                .ve-modal-body { overflow-x: hidden; }
                @media (max-width: 900px) {
                    .ve-split { flex-direction: column; gap: 20px !important; height: auto !important; }
                }
                @media (max-width: 640px) {
                    .ve-modal { width: 100% !important; height: 100% !important; border-radius: 0 !important; }
                    .ve-modal-body { padding: 16px !important; }
                    .ve-tabs { padding: 0 8px !important; overflow-x: auto; white-space: nowrap; }
                    .ve-tabs button { flex: 0 0 auto; }
                    .ve-modal .rab-table { display: block; overflow-x: auto; }
                }
            `;
export const styles = {
    container: { padding: 'clamp(14px, 4vw, 32px)', fontFamily: '"Plus Jakarta Sans", sans-serif', maxWidth: 1400, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 },
    title: { fontSize: 'clamp(1.4rem, 5vw, 1.8rem)', fontWeight: 800, margin: 0, color: '#0f172a' },
    subtitle: { color: '#64748b', margin: 0 },
    roleBadge: { display: 'flex', alignItems: 'center', gap: 8, background: '#1E293B', color: '#FFF', padding: '8px 16px', borderRadius: 20, fontSize: '0.9rem', fontWeight: 700 },
    
    tabs: { display: 'flex', gap: 6, marginBottom: 24, background: '#F1F5F9', padding: 6, borderRadius: 14, width:'fit-content', maxWidth: '100%', flexWrap: 'wrap' },
    tab: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', border: 'none', background: 'transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', borderRadius: 10 },
    tabActive: { 
        display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', 
        border: 'none', background: '#FFF', color: '#2563EB', fontWeight: 700, 
        cursor: 'pointer', borderRadius: 10, boxShadow:'0 2px 4px rgba(0,0,0,0.05)' 
    },
    badgeCount: { 
        background: '#EF4444', 
        color: '#FFF', 
        fontSize: '0.7rem', 
        fontWeight: 700,
        padding: '2px 8px', // Padding kiri kanan biar agak lebar
        borderRadius: 20,   // Radius besar biar lonjong
        minWidth: '18px',   // Minimal lebar biar angka 1 digit tetap bagus
        textAlign: 'center'
    },
    
    searchBar: { display: 'flex', alignItems: 'center', gap: 10, background: 'white', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, marginBottom: 20, height: 48 },
    searchInput: { border: 'none', outline: 'none', width: '100%', fontSize: '0.9rem' },

    tableCard: { background: '#FFF', borderRadius: 20, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.05)' },
    rowTitle: { fontWeight: 700, color: '#0F172A', fontSize: '0.95rem' },
    moneyBadge: { display: 'inline-block', fontSize: '0.75rem', background: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: 4, marginTop: 4, fontWeight: 700 },
    
    btnActionSmall: { background: '#FFF', color: '#0F172A', border: '1px solid #E2E8F0', minHeight: 32, minWidth: 32, padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontSize: '0.7rem', fontWeight: 600, display:'flex', alignItems:'center', gap:4, margin:'0 auto' },
    badgeSmall: { display: 'inline-flex', padding: '4px', borderRadius: 6, fontSize: '0.7rem', alignItems:'center', fontWeight:700 },
    
    btnUpload: { background: '#f59e0b', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 },
    btnSuccess: { background: '#10b981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' },
    
    // Modal
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: 'white', width: '90%', maxWidth: 1200, height: '90vh', borderRadius: 24, display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow:'hidden' },
    modalContentSmall: { background: 'white', width: '450px', maxWidth: '94vw', maxHeight: '92vh', overflowY: 'auto', borderRadius: 16, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' },
    modalHeader: { padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom:'1px solid #E2E8F0' },
    modalTitle: { margin: 0, fontSize: '1.4rem', fontWeight: 800, color:'#0F172A' },
    closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', minWidth: 40, minHeight: 40, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
    
    tabContainer: { display: 'flex', padding: '0 32px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 8, overflowX: 'auto' },
    modalBody: { padding: 32, overflowY: 'auto', flex: 1 },
    splitLayout: { display: 'flex', gap: 32, height: '100%' },
    
    sectionTitle: { fontSize: '1rem', fontWeight: 700, marginBottom: 16, color:'#334155' },
    labelMini: { fontSize:'0.75rem', fontWeight:700, color:'#64748B', marginBottom:8 },
    fileLink: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px', background: '#FFF', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: '0.85rem', textDecoration: 'none', color: '#2563EB', fontWeight: 600, marginBottom:8 },
    descText: { fontSize:'0.9rem', color:'#334155', lineHeight:1.6 },
    
    infoBox: { background: '#F8FAFC', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0' },
    rabTableContainer: { border: '1px solid #E2E8F0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },

    actionCard: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', marginBottom:24 },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 8, color: '#334155' },
    textarea: { width: '100%', padding: 12, borderRadius: 12, border: '1px solid #CBD5E1', fontSize: '0.9rem', marginBottom: 16, outline: 'none', minHeight:100, fontFamily:'inherit' },
    input: { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' },
    uploadArea: { border: '1px dashed #CBD5E1', padding: 12, borderRadius: 12, background: '#F8FAFC', marginBottom: 24, display:'flex', alignItems:'center' },
    btnGrid: { display: 'flex', gap: 16 },
    btnApprove: { flex: 1, padding: 14, background: '#16A34A', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    btnReject: { flex: 1, padding: 14, background: '#FFF', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    
    chatContainer: { display: 'flex', flexDirection: 'column', height: 500, background:'#FFF', border:'1px solid #E2E8F0', borderRadius:16, overflow:'hidden' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: 24, background: '#f0f2f5' },
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background:'#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', outline: 'none', background:'#F8FAFC' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    docList: { display: 'flex', flexDirection: 'column', gap: 12, marginBottom:24 },
    docItem: { background: '#FFF', border: '1px solid #E2E8F0', padding: 16, borderRadius: 12 },
    docIcon: { background: '#EFF6FF', padding: 12, borderRadius: 12 },
    docName: { fontWeight: 700, fontSize: '0.95rem', color:'#1E293B' },
    docType: { fontSize: '0.75rem', color: '#64748B', marginTop:4 },
    badgeLatest: { background:'#DCFCE7', color:'#166534', fontSize:'0.65rem', padding:'2px 8px', borderRadius:20, fontWeight:800, marginLeft:8 },
    btnSmall: { fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 600, border: '1px solid #BFDBFE', padding: '6px 12px', borderRadius: 8, display:'inline-flex', alignItems:'center', gap:6, background:'#EFF6FF' },
    historyDropdown: { marginTop: 12, borderTop: '1px dashed #E2E8F0', paddingTop: 12, paddingLeft: 8 },
    histHeaderTitle: { fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8 },
    histLink: { fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#475569', alignItems:'center' },
    iconBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4 },
    attachmentLink: { display:'inline-flex', alignItems:'center', gap: 8, marginTop: 8, padding: '8px 16px', borderRadius: 20, border: '1px solid #E2E8F0', fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none', background: '#FFF' },
    timeline: { paddingLeft: 16 }
};
