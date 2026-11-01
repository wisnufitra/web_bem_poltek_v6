// Gaya untuk RktPengajuan.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styles = {
    container: { fontFamily: 'Inter, sans-serif', padding: '32px', color: '#1e293b', maxWidth: 1280, margin: '0 auto', minHeight: '100vh' },
    loadingContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh' },
    errorState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center', color: '#64748b', gap:16, fontWeight:600 },
    
    // Header
    header: { marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 20 },
    badgeTop: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#e0e7ff', color: '#4338ca', padding: '6px 12px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 700, marginBottom: 12 },
    title: { fontSize: '2.2rem', fontWeight: 800, margin: 0, letterSpacing: '-1px', color: '#0f172a' },
    subtitle: { color: '#475569', marginTop: 8, fontSize: '1.1rem', fontWeight: 400 },
    deadlineBox: { display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, padding: '8px 16px', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600 },
    
    // Cards
    mainGrid: { display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32 },
    card: { background: 'white', borderRadius: 20, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)' },
    cardHeader: { padding: '24px', borderBottom: '1px solid #f1f5f9', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    cardTitle: { margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 },
    
    // Upload Form
    uploadCard: { background: 'white', borderRadius: 24, border: '1px solid #e2e8f0', maxWidth: 650, margin: '0 auto', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)', overflow: 'hidden' },
    uploadHeader: { padding: '40px 32px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign:'center' },
    iconCircleBig: { width: 80, height: 80, borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' },
    formBody: { padding: 40 },
    inputGroup: { marginBottom: 24 },
    label: { display: 'block', fontSize: '0.9rem', fontWeight: 700, color: '#1e293b', marginBottom: 8 },
    inputIconWrapper: { display: 'flex', alignItems: 'stretch', border: `1px solid #cbd5e1`, borderRadius: 12, background: 'white', overflow:'hidden', transition:'0.2s' },
    inputNoBorder: { border: 'none', padding: '14px 16px', fontSize: '1.05rem', width: '100%', outline: 'none', fontWeight: 600, color: '#0f172a' },
    dropZone: { border: '2px dashed #cbd5e1', borderRadius: 16, padding: '40px 20px', textAlign: 'center', background: '#f8fafc', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: '0.2s' },
    customFileBtn: { marginTop: 16, padding: '10px 20px', background: 'white', border: '1px solid #cbd5e1', borderRadius: 8, fontWeight: 700, color: '#0f172a', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
    fileItemRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '12px 16px', borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
    fileNameText: { fontSize: '0.9rem', color: '#334155', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' },
    btnRemoveFile: { background: '#fef2f2', border: 'none', color: '#ef4444', padding: 6, borderRadius: 6, cursor: 'pointer', display:'flex' },
    textArea: { width: '100%', padding: '16px', borderRadius: 12, border: '1px solid #cbd5e1', fontSize: '0.95rem', fontFamily: 'inherit', resize: 'vertical', outlineColor:'#2563eb' },
    formActions: { display: 'flex', gap: 16, marginTop: 32 },
    
    // Buttons
    btnPrimary: { flex: 1, background: '#2563eb', color: 'white', border: 'none', padding: '16px', borderRadius: 12, fontWeight: 700, fontSize:'1.05rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: '0.2s', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' },
    btnSecondary: { background: 'white', color: '#475569', border: '1px solid #cbd5e1', padding: '16px 24px', borderRadius: 12, fontWeight: 700, cursor: 'pointer' },
    btnPulseDanger: { marginTop: 16, width: '100%', background: '#dc2626', color: 'white', border: 'none', padding: '14px', borderRadius: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)' },

    // Dashboard Info
    attachedFileBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '12px', borderRadius: 12, border: '1px solid #e2e8f0' },
    fileIconWrap: { width: 36, height: 36, background: '#eff6ff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    linkOut: { background: 'white', border: '1px solid #e2e8f0', padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
    smallLink: { color: '#2563eb', fontSize: '0.75rem', textDecoration: 'none', fontWeight: 700, background: '#eff6ff', padding: '4px 10px', borderRadius: 6, border: '1px solid #bfdbfe' },
    alertBox: { marginTop: 32, padding: 24, background: '#fef2f2', borderRadius: 16, border: '1px solid #fecaca', display: 'flex', flexDirection: 'column' },

    // Chat Info
    chatInputArea: { display: 'flex', gap: 12, padding: 16, borderTop: '1px solid #E2E8F0', background: '#FFF' },
    chatInput: { flex: 1, padding: '12px 16px', borderRadius: 24, border: '1px solid #CBD5E1', outline: 'none', background: '#F8FAFC', fontFamily: 'inherit' },
    chatSendBtn: { background: '#2563EB', color: 'white', border: 'none', width: 44, height: 44, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(37,99,235,0.2)' },

    // Stepper Custom
    stepperContainer: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', maxWidth: 800, margin: '0 auto' },
    stepWrapper: { display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 2, flex: 1, minWidth: 100 }, // Menggunakan flex: 1 agar merata
    stepLabelBox: { textAlign: 'center', marginTop: 12 },
    stepLabel: { fontSize: '0.85rem', fontWeight: 800, color: '#1e293b' },
    stepSubLabel: { fontSize: '0.7rem', color: '#64748b', marginTop: 2, fontWeight: 600 },
    rejectTooltip: { position: 'absolute', top: -50, background: '#dc2626', color: 'white', padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', boxShadow: '0 4px 6px rgba(220,38,38,0.3)' },

    // Accordion History
    accordionHeader: { width: '100%', padding: '20px 24px', background: '#f8fafc', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid #e2e8f0' },
    versionBadge: { padding: '4px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700 },
    timelineContainer: { marginTop: 20 },
    timelineItem: { display: 'flex', gap: 16, position: 'relative', marginBottom: 24 },
    timelineLeft: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: 36 },
    timelineDot: { width: 36, height: 36, borderRadius: '50%', background: '#1e293b', color: 'white', fontSize: '0.8rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid white', zIndex: 2 },
    timelineLine: { width: 2, flex: 1, background: '#e2e8f0', minHeight: 30, margin: '4px 0' },
    timelineContent: { flex: 1, minWidth: 0, overflow: 'hidden', background: '#f8fafc', padding: '16px', borderRadius: 12, border: '1px solid #e2e8f0' },
    versionNote: { marginTop: 8, background: 'white', padding: '10px 14px', borderRadius: 8, fontSize: '0.9rem', color: '#475569', borderLeft: '3px solid #3b82f6', fontStyle: 'italic', wordWrap: 'break-word', overflowWrap: 'break-word' },
};
export const globalCss = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    /* 1. RESET DASAR: Ubah 100vw jadi 100% agar tidak bocor ke kanan */
    *, *::before, *::after { box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: #f8fafc; overflow-x: hidden; width: 100%; margin: 0; padding: 0; }
    
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    
    .pulse-btn { animation: pulseBtn 2s infinite; }
    @keyframes pulseBtn { 0% { box-shadow: 0 0 0 0 rgba(220,38,38,0.7); } 70% { box-shadow: 0 0 0 15px rgba(220,38,38,0); } 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0); } }

    /* 2. KUNCI ANTI-TERPOTONG: Paksa Grid Item menyusut sesuai layar */
    .page-container { overflow-x: hidden; width: 100%; max-width: 100%; }
    .main-grid > div { min-width: 0; max-width: 100%; } 
    
    /* ----------------------------------------- */
    /* DESAIN PESAN PENOLAKAN & STEPPER          */
    /* ----------------------------------------- */
    
    .step-info { 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        margin-top: 12px;
        gap: 10px; /* KUNCI 1: Memaksa ada jarak aman antara nama dan kotak merah */
        width: 100%; /* KUNCI 2: Mencegah elemen tumpah ke luar batas kiri/kanan */
        padding: 0 4px;
    }

    .reject-note { 
        background: #fef2f2; 
        color: #dc2626; 
        padding: 8px; 
        border-radius: 8px; 
        font-size: 0.75rem; 
        border: 1px solid #fecaca; 
        line-height: 1.4; 
        text-align: center; 
        box-shadow: 0 2px 4px rgba(220,38,38,0.1);
        width: 100%; /* KUNCI 3: Kotak merah hanya selebar ruang yang tersedia */
        max-width: 140px; 
        word-wrap: break-word;
        box-sizing: border-box;
    }

    .step-circle { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: white; z-index: 2; transition: 0.3s; flex-shrink: 0; }
    .step-circle.waiting { border: 3px solid #cbd5e1; color: #94a3b8; }
    .step-circle.approved { border: 3px solid #10b981; background: #10b981; color: white; box-shadow: 0 4px 10px rgba(16,185,129,0.3); }
    .step-circle.rejected { border: 3px solid #ef4444; background: #ef4444; color: white; animation: shake 0.5s ease-in-out; box-shadow: 0 4px 10px rgba(239,68,68,0.3); }
    
    .step-line { flex: 1; height: 4px; background: #e2e8f0; position: relative; top: 22px; margin: 0 -10px; z-index: 1; border-radius: 4px; transition: 0.5s; }
    .step-line.line-active { background: #10b981; }

    @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    
    /* ========================================= */
    /* ATURAN KHUSUS UNTUK HP DAN TABLET         */
    /* ========================================= */
    
    @media (max-width: 1024px) {
        .main-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 24px !important; }
        .page-container { padding: 16px !important; }
    }

    @media (max-width: 768px) {
        /* General Constraints */
        html, body { overflow-x: hidden !important; width: 100% !important; }
        .page-container { padding: 12px !important; width: 100% !important; box-sizing: border-box; }
        
        /* Pangkas otomatis jarak (padding) card yang terlalu lebar di HP */
        div[style*="padding: 32px 24px"], div[style*="padding: 24px"] { 
            padding: 16px !important; 
        }

        /* Stepper Mobile */
        .stepper-container { flex-direction: column !important; align-items: stretch !important; gap: 24px !important; padding-left: 0 !important; width: 100%; box-sizing: border-box; }
        .step-wrapper { flex-direction: row !important; align-items: flex-start !important; width: 100% !important; gap: 12px !important; }
        .step-info { align-items: flex-start !important; margin-top: 0 !important; flex: 1; min-width: 0; width: 100%; }
        .step-label-box { text-align: left !important; margin-top: 0 !important; width: 100%; }
        .step-line { display: none !important; }
        
        /* Note Penolakan Mobile */
        .reject-note { max-width: 100% !important; width: 100% !important; text-align: left !important; box-sizing: border-box; white-space: normal; word-wrap: break-word; }

        /* Alert Box Merah Mobile */
        .alert-box { padding: 16px !important; width: 100% !important; box-sizing: border-box !important; }
        .alert-box > div:first-child { align-items: flex-start !important; gap: 12px !important; width: 100%; flex-wrap: nowrap; }
        .alert-box > div:first-child > div:nth-child(2) { flex: 1; min-width: 0; word-wrap: break-word; overflow-wrap: break-word; }

        /* Tombol Wrap Teks Mobile */
        .pulse-btn { height: auto !important; white-space: normal !important; line-height: 1.4 !important; font-size: 0.9rem !important; padding: 12px !important; }

        div[style*="max-height: 400px"], div[style*="maxHeight: 400px"] {
            padding: 0 12px 24px 12px !important;
        }

        /* Formulir unggah & judul agar tidak sesak di layar kecil */
        .rkt-title { font-size: 1.5rem !important; letter-spacing: -0.5px !important; overflow-wrap: anywhere; }
        .rkt-upload-header { padding: 24px 16px !important; }
        .rkt-form-body { padding: 20px 16px !important; }
        .rkt-dropzone { padding: 24px 12px !important; }
        .rkt-form-actions { flex-direction: column-reverse !important; gap: 12px !important; }
        .rkt-form-actions button { width: 100% !important; }
        .rkt-page .reject-note { max-width: 100% !important; }
    }
`;
