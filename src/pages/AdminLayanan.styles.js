// Gaya untuk AdminLayanan.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .access-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
                    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
                    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
                    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
                    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
                    .btn-back-home:hover { opacity: 0.8; }
                `;
export const CSS_STYLES = `
    .admin-layanan-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .admin-layanan-page * { box-sizing: border-box; }
    
    .al-header { margin-bottom: 24px; } 
    .al-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .al-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; }
    
    .al-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .al-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }
    
    .al-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 1rem; transition: 0.2s;}
    .al-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1);}
    
    .al-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }
    
    .al-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .al-btn-primary { background-color: #2563eb; color: white; } .al-btn-primary:hover { background-color: #1d4ed8; }
    .al-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .al-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a;}
    .al-btn-success { background-color: #16a34a; color: white; } .al-btn-success:hover { background-color: #15803d; }
    .al-btn-danger { background-color: #ef4444; color: white; } .al-btn-danger:hover { background-color: #dc2626; }
    .al-btn-full { width: 100%; }
    
    .al-form-grid { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0;}
    .al-form-group { width: 100%; }
    .al-form-flex { display: flex; flex-direction: column; gap: 16px; }
    
    .al-icon-picker-wrap { position: relative; }
    .al-icon-btn { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px; background-color: white; cursor: pointer; }
    .al-icon-dropdown { position: absolute; background-color: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1); z-index: 100; max-height: 300px; overflow-y: auto; margin-top: 8px; width: 320px; }
    .al-icon-dropdown h5 { margin: 12px 0 8px 0; font-size: 0.75rem; color: #64748b; text-transform: uppercase; font-weight: 800;}
    .al-icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 8px; }
    .al-icon-grid button { border: 1px solid transparent; background: #f1f5f9; cursor: pointer; padding: 8px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #475569; transition: 0.2s;}
    .al-icon-grid button:hover { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }
    
    .al-list-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
    .al-input-icon { position: relative; } 
    .al-icon-left { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none;}
    .al-select-pad { padding-left: 40px; background: #f8fafc;}
    
    .al-service-list { display: flex; flex-direction: column; gap: 12px; }
    .al-service-item { display: flex; align-items: center; gap: 16px; padding: 16px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; transition: 0.2s;}
    .al-service-item:hover { box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-color: #cbd5e1;}
    .al-service-item.unpublished { background-color: #f8fafc; opacity: 0.8;} 
    
    .al-drag-handle { cursor: grab; color: #94a3b8; } .al-drag-handle:active { cursor: grabbing;}
    .al-service-icon { color: #3b82f6; background: #eff6ff; padding: 10px; border-radius: 10px;}
    
    .al-service-content { flex-grow: 1; min-width: 0; } 
    .al-service-content strong { color: #1e293b; display: block; font-size: 1.05rem; margin-bottom: 2px;} 
    .al-service-content small { display: block; color: #64748b; font-size: 0.85rem;}
    
    .al-service-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .al-status-btn { font-size: 0.8rem; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: none; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; transition: 0.2s;}
    .al-status-btn.active { background-color: #dcfce7; color: #166534; }
    .al-status-btn:not(.active) { background-color: #f1f5f9; color: #475569; }
    
    .al-action-btn { padding: 8px; border-radius: 8px; border: none; background-color: #f1f5f9; color: #475569; cursor: pointer; transition: 0.2s;}
    .al-action-btn:hover { background-color: #e2e8f0; color: #0f172a;}
    .al-action-btn.danger { background: #fef2f2; color: #ef4444;}
    .al-action-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }
    
    .toast-notification { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: slideDown 0.3s ease; font-weight: 600;}
    
    .al-modal-overlay { position: fixed; inset: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .al-modal-content { background-color: white; padding: 24px; border-radius: 16px; width: 100%; max-width: 600px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);}
    .al-modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0;}
    .al-modal-header h3 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0; }
    .al-close-btn { background: none; border: none; cursor: pointer; color: #94a3b8; transition: 0.2s;} .al-close-btn:hover { color: #ef4444; transform: rotate(90deg);}
    .al-modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
    
    .small-modal { max-width: 400px; text-align: center; }
    .al-modal-title { margin: 0 0 20px 0; font-size: 1.1rem; color: #1e293b; line-height: 1.5;}
    
    .al-empty-state { text-align: center; padding: 60px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1;}
    .al-empty-state svg { color: #94a3b8; margin-bottom: 16px; }
    .al-empty-state-text { font-size: 1.2rem; font-weight: 700; color: #1e293b; margin: 0; }
    .al-empty-state-subtext { margin: 8px 0 0; color: #64748b; }
    
    .animate-spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (min-width: 768px) {
        .al-form-flex { flex-direction: row; align-items: flex-end; }
        .al-list-header { flex-direction: row; justify-content: space-between; align-items: center; }
        .al-input-icon { max-width: 250px; }
    }
    @media (max-width: 767px) {
        .al-service-item { flex-wrap: wrap; gap: 12px; padding: 12px;}
        .al-service-content { flex-basis: 100%; order: 3; }
        .al-service-actions { flex-basis: 100%; order: 4; justify-content: flex-start; margin-top: 4px; border-top: 1px dashed #e2e8f0; padding-top: 12px;}
        .admin-layanan-page { padding: 16px; }
        .al-card { padding: 16px; }
        .al-drag-handle { order: 1; }
        .al-service-icon { order: 2; }
    }
`;
