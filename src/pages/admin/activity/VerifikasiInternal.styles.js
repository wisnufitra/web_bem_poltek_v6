// Gaya untuk VerifikasiInternal.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 80px); display: flex; align-items: center; justify-content: center; background: #f8fafc; font-family: 'Plus Jakarta Sans', sans-serif;}
                    .denied-card { background: white; padding: 48px; border-radius: 24px; text-align: center; max-width: 450px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.1); border: 1px solid #fee2e2; width: 90%; }
                    .denied-card h2 { color: #0f172a; margin: 20px 0 8px; font-size: 1.6rem; font-weight: 800; }
                    .ab-btn { background: #0f172a; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-top: 24px; width: 100%;}
                    .icon-wrap-denied { width: 80px; height: 80px; background: #fef2f2; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: inset 0 0 0 10px white, 0 0 0 1px #fca5a5;}
                `;
export const INLINE_CSS_2 = `
                .spin { animation: spin 1s linear infinite; } 
                @keyframes spin { 100% { transform: rotate(360deg); } }
                .modern-table { width: 100%; border-collapse: separate; border-spacing: 0; }
                .modern-table th { text-align: left; padding: 14px 16px; background: #F8FAFC; color: #64748B; font-size: 0.75rem; font-weight: 700; border-bottom: 1px solid #E2E8F0; text-transform: uppercase; letter-spacing: 0.05em; }
                .modern-table td { padding: 16px; border-bottom: 1px solid #F1F5F9; vertical-align: middle; }
                .modern-table tr:hover td { background: #F8FAFC; }
                .rab-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
                .rab-table th { background: #F1F5F9; padding: 10px; text-align: left; color: #475569; border-bottom: 1px solid #E2E8F0; }
                .rab-table td { padding: 10px; border-bottom: 1px solid #F1F5F9; }
                .rab-table tr:last-child td { border-bottom: none; }
                .modern-table { min-width: 720px; }
                .rab-table { min-width: 420px; }
                .vi-modal-body { overflow-x: hidden; }
                @media (max-width: 900px) {
                    .vi-review-grid { grid-template-columns: 1fr !important; }
                    .vi-split { flex-direction: column; gap: 20px !important; height: auto !important; }
                }
                @media (max-width: 640px) {
                    .vi-modal { width: 100% !important; height: 100% !important; max-height: 100% !important; border-radius: 0 !important; }
                    .vi-modal-body { padding: 16px !important; }
                    .vi-tabs { padding: 0 8px !important; overflow-x: auto; white-space: nowrap; flex-wrap: nowrap; }
                    .vi-tabs button { flex: 0 0 auto; }
                    .vi-modal .rab-table { display: block; overflow-x: auto; }
                }
            `;
export const styles = {
    container: { fontFamily: '"Plus Jakarta Sans", sans-serif', padding: 'clamp(14px, 4vw, 32px)', maxWidth: 1400, margin: '0 auto', color: '#0F172A' },
    loadingContainer: { height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    
    // Header
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 12 },
    title: { fontSize: 'clamp(1.5rem, 5vw, 2rem)', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' },
    subtitle: { color: '#64748B', margin: '4px 0 0', fontSize: '1rem' },
    roleBadge: { display: 'flex', alignItems: 'center', gap: 8, background: '#1E293B', color: '#FFF', padding: '10px 20px', borderRadius: 30, fontSize: '0.85rem', fontWeight: 700, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' },
    
    // Controls
    controlBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 },
    tabs: { display: 'flex', gap: 6, background: '#F1F5F9', padding: 6, borderRadius: 14, flexWrap: 'wrap' },
    tab: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', border: 'none', background: 'transparent', color: '#64748B', fontWeight: 600, cursor: 'pointer', borderRadius: 10, transition: 'all 0.2s', fontSize:'0.9rem' },
    tabActive: { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', border: 'none', background: '#FFF', color: '#2563EB', fontWeight: 700, cursor: 'pointer', borderRadius: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.05)', fontSize:'0.9rem' },
    badgeCount: { background: '#EF4444', color: '#FFF', fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10 },
    
    // Filters
    filters: { display: 'flex', gap: 12, flexWrap: 'wrap' },
    searchWrap: { display: 'flex', alignItems: 'center', gap: 10, background: '#FFF', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, height: 48, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    searchInput: { border: 'none', outline: 'none', fontSize: '0.9rem', width: 200, maxWidth: '100%', minWidth: 0 },
    filterWrap: { display: 'flex', alignItems: 'center', gap: 10, background: '#FFF', border: '1px solid #E2E8F0', padding: '0 16px', borderRadius: 12, height: 48, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    select: { border: 'none', background: 'transparent', outline: 'none', fontSize: '0.9rem', fontWeight: 600, color: '#475569', cursor: 'pointer' },

    // Table
    tableCard: { background: '#FFF', borderRadius: 20, border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' },
    emptyRow: { padding: 60, textAlign: 'center', color: '#94A3B8', fontSize:'1rem' },
    tagProp: { background: '#EFF6FF', color: '#2563EB', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 800 },
    tagLPJ: { background: '#FDF2F8', color: '#DB2777', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 800 },
    tagDiv: { background: '#F8FAFC', color: '#475569', padding: '4px 10px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700, display:'flex', alignItems:'center', gap:4 },
    rowTitle: { fontWeight: 700, color: '#0F172A', marginTop: 6, fontSize: '1rem' },
    metaInfo: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#64748B', marginTop: 6 },
    trackerGrid: { display: 'flex', gap: 16 },
    trackerItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', fontWeight: 600, color: '#475569' },
    btnAction: { background: '#FFF', border: '1px solid #E2E8F0', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: '#0F172A', transition: 'background 0.2s', ':hover':{background:'#F8FAFC'} },
    statusExternal: { fontSize:'0.75rem', color:'#D97706', marginTop:6, display:'flex', alignItems:'center', gap:6, fontWeight:700, background:'#FFF7ED', padding:'4px 8px', borderRadius:6, width:'fit-content' },

    // Modal
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
    modalContent: { background: '#FFF', width: '90%', maxWidth: 1200, height: '90vh', maxHeight: '100vh', borderRadius: 24, display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow:'hidden' },
    modalHeader: { padding: '24px 32px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background:'#FFF' },
    modalTitle: { margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' },
    modalSub: { margin: '4px 0 0', color: '#64748B', fontSize: '0.9rem' },
    closeBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4, borderRadius:8, ':hover':{background:'#F1F5F9'} },
    tabContainer: { display: 'flex', padding: '0 32px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', gap: 8, overflowX: 'auto' },
    modalBody: { padding: 32, overflowY: 'auto', flex: 1, background:'#FFF' },
    
    // Split Layout
    splitLayout: { display: 'flex', gap: 32, height: '100%' },
    
    // Section & Content
    sectionTitle: { display: 'flex', alignItems: 'center', gap: 10, fontSize: '1rem', fontWeight: 700, marginBottom: 20, color:'#334155' },
    infoBox: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0' },
    descText: { fontSize: '0.95rem', lineHeight: 1.6, color: '#334155', marginBottom: 24 },
    metaRow: { display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', color: '#475569', paddingBottom:12, borderBottom:'1px dashed #F1F5F9' },
    
    // RAB Table Container
    rabTableContainer: { border: '1px solid #E2E8F0', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },

    // Action Card
    actionCard: { background: '#FFF', padding: 24, borderRadius: 16, border: '1px solid #E2E8F0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', position:'sticky', top:0 },
    label: { display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 8, color:'#334155' },
    textarea: { width: '100%', padding: 16, borderRadius: 12, border: '1px solid #CBD5E1', fontSize: '0.95rem', marginBottom: 16, outline: 'none', minHeight:100, fontFamily:'inherit' },
    uploadArea: { border: '1px dashed #CBD5E1', padding: 16, borderRadius: 12, background: '#F8FAFC', marginBottom: 24, display:'flex', alignItems:'center' },
    btnGrid: { display: 'flex', gap: 16 },
    btnApprove: { flex: 1, padding: 14, background: '#16A34A', color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontSize:'0.95rem', boxShadow: '0 4px 6px -1px rgba(22, 163, 74, 0.4)' },
    btnReject: { flex: 1, padding: 14, background: '#FFF', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontSize:'0.95rem' },
    infoBoxSuccess: { background: '#F0FDF4', border: '1px solid #BBF7D0', padding: 20, borderRadius: 12, display: 'flex', gap: 16, alignItems: 'center', color: '#166534', fontSize: '0.9rem' },
    
    // Audit Box
    auditBox: { marginTop: 24, background: '#FFF', padding: 20, borderRadius: 16, border: '1px solid #E2E8F0' },
    auditTitle: { margin: '0 0 16px', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#334155' },
    auditRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 8 },

    // Chat
    chatContainer: { display: 'flex', flexDirection: 'column', height: 500, background:'#FFF', border:'1px solid #E2E8F0', borderRadius:16, overflow:'hidden' },
    chatWindow: { flex: 1, overflowY: 'auto', padding: 24, background: '#f0f2f5', backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' },
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background:'#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', fontSize: '0.95rem', outline: 'none', background:'#F8FAFC' },
    chatSendBtn: { background: '#2563EB', color: '#FFF', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow:'0 4px 6px rgba(37, 99, 235, 0.2)' },
    emptyState: { textAlign: 'center', color: '#94A3B8', fontSize: '0.9rem', marginTop: 100 },
    badge: { background: '#EF4444', color: '#FFF', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, marginLeft: 6 },

    tabDisabled: { padding: '10px 20px', background: 'transparent', border: 'none', color: '#CBD5E1', cursor: 'not-allowed', display: 'flex', alignItems: 'center', gap: 6, fontSize:'0.9rem' },

    // Docs & Timeline
    docList: { display: 'flex', flexDirection: 'column', gap: 12 },
    docItem: { background: '#FFF', border: '1px solid #E2E8F0', padding: 16, borderRadius: 12, transition:'0.2s', ':hover':{borderColor:'#BFDBFE'} },
    docIcon: { background: '#EFF6FF', padding: 12, borderRadius: 12 },
    docName: { fontWeight: 700, fontSize: '0.95rem', color:'#1E293B' },
    docType: { fontSize: '0.75rem', color: '#64748B', marginTop:4 },
    badgeLatest: { background:'#DCFCE7', color:'#166534', fontSize:'0.65rem', padding:'2px 8px', borderRadius:20, fontWeight:800, marginLeft:8 },
    btnSmall: { fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 600, border: '1px solid #BFDBFE', padding: '6px 12px', borderRadius: 8, display:'inline-flex', alignItems:'center', gap:6, background:'#EFF6FF' },
    historyDropdown: { marginTop: 12, borderTop: '1px dashed #E2E8F0', paddingTop: 12, paddingLeft: 8 },
    histHeaderTitle: { fontSize:'0.75rem', fontWeight:700, color:'#94A3B8', marginBottom:8 },
    histLink: { fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#475569', alignItems:'center' },
    iconBtn: { background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8', padding:4 },
    attachmentLink: { display:'inline-flex', alignItems:'center', gap: 8, marginTop: 8, padding: '8px 16px', borderRadius: 20, border: '1px solid #E2E8F0', fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none', background: '#FFF', boxShadow:'0 1px 2px rgba(0,0,0,0.05)' },
    timeline: { paddingLeft: 16 }
};
