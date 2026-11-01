// Gaya untuk SettingsAdmin.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styles = {
    container: { fontFamily: "'Inter', sans-serif", color: '#1e293b', maxWidth: '1200px', margin: '0 auto', padding: 'clamp(12px, 4vw, 32px)' },
    center: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh', gap: '10px', color: '#64748b' },
    
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' },
    title: { fontSize: '1.8rem', fontWeight: '700', margin: 0 },
    subtitle: { color: '#64748b', marginTop: '4px' },
    
    saveGroup: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' },
    dirtyNote: { fontSize: '0.85rem', color: '#b45309', fontWeight: '600' },
    btnSaveMain: { display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)' },

    card: { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '32px' },
    cardTitle: { marginTop: 0, marginBottom: '16px', fontSize: '1.1rem' },
    addOrgForm: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' },
    
    input: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e0', fontSize: '0.95rem', minWidth: 0, boxSizing: 'border-box' },
    select: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e0', fontSize: '0.95rem', backgroundColor: 'white' },
    btnAddBig: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', backgroundColor: '#0f172a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' },

    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(400px, 100%), 1fr))', gap: '16px' }, // Responsive Grid
    orgCard: { backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', transition: 'box-shadow 0.2s' },
    orgHeader: { padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', flexWrap: 'wrap', gap: '12px' },
    orgInfo: { display: 'flex', gap: '16px', alignItems: 'center', minWidth: 0 },
    iconBox: { flexShrink: 0, width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' },
    orgName: { margin: 0, fontSize: '1rem', fontWeight: '700' },
    orgType: { fontSize: '0.75rem', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '4px', marginRight: '8px', fontWeight: '700' },
    orgId: { fontSize: '0.8rem', color: '#94a3b8', fontFamily: 'monospace', overflowWrap: 'anywhere' },
    
    actions: { display: 'flex', gap: '8px' },
    btnEdit: { padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e0', background: 'white', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500' },
    btnDelete: { padding: '8px', borderRadius: '6px', border: '1px solid #fee2e2', background: '#fef2f2', color: '#ef4444', cursor: 'pointer' },

    orgBody: { padding: 'clamp(12px, 3vw, 24px)', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '24px' },
    section: { display: 'flex', flexDirection: 'column', gap: '8px' },
    label: { fontSize: '0.85rem', fontWeight: '600', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' },
    
    listEditor: { backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' },
    listContainer: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' },
    tag: { display: 'flex', alignItems: 'center', gap: '6px', maxWidth: '100%', overflowWrap: 'anywhere', backgroundColor: '#f1f5f9', padding: '4px 10px', borderRadius: '16px', fontSize: '0.85rem', border: '1px solid #e2e8f0' },
    tagClose: { background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px', display: 'flex' },
    
    inputRow: { display: 'flex', alignItems: 'center', gap: '8px' },
    inputSimple: { border: 'none', outline: 'none', width: '100%', minWidth: 0, fontSize: '0.9rem' },
    btnAddSmall: { flexShrink: 0, background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }
};
