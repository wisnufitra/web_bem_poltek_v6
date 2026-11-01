// Gaya untuk AdminSettings.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
        .settings-page { font-family: 'Inter', sans-serif; max-width: 1200px; margin: 0 auto; }
        
        .page-header { margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
        .page-header h1 { margin: 0; font-size: 1.8rem; color: #0f172a; }
        .page-header p { margin: 4px 0 0; color: #64748b; }

        .alert-info { background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 12px 16px; border-radius: 8px; display: flex; align-items: center; gap: 10px; font-size: 0.9rem; margin-bottom: 30px; }

        .grid-container { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(350px, 100%), 1fr)); gap: 24px; }

        .config-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: 0.2s; }
        .config-card:hover { box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); transform: translateY(-2px); }

        .card-head { padding: 16px 20px; display: flex; align-items: center; gap: 12px; font-weight: 700; border-bottom: 1px solid #f1f5f9; }
        .card-head h3 { margin: 0; font-size: 1rem; }
        .head-icon { width: 32px; height: 32px; border-radius: 6px; display: flex; align-items: center; justify-content: center; }
        
        .card-head.blue { background: #eff6ff; color: #1e40af; } .card-head.blue .head-icon { background: #dbeafe; }
        .card-head.green { background: #f0fdf4; color: #15803d; } .card-head.green .head-icon { background: #dcfce7; }
        .card-head.purple { background: #faf5ff; color: #6b21a8; } .card-head.purple .head-icon { background: #f3e8ff; }

        .card-content { padding: 20px; flex: 1; display: flex; flex-direction: column; }
        
        .tags-container { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; min-height: 100px; align-content: flex-start; }
        .data-tag { max-width: 100%; overflow-wrap: anywhere; background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 10px 6px 14px; border-radius: 20px; font-size: 0.85rem; color: #334155; display: flex; align-items: center; gap: 8px; font-weight: 500; }
        .btn-del { flex-shrink: 0; background: #e2e8f0; border: none; cursor: pointer; color: #64748b; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
        .btn-del:hover { background: #ef4444; color: white; }
        .empty-tag { font-style: italic; color: #94a3b8; font-size: 0.9rem; }

        .input-row { display: flex; gap: 8px; margin-top: auto; }
        .input-row input { flex: 1; min-width: 0; padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; transition: 0.2s; }
        .input-row input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px #bfdbfe; }
        .btn-add { background: #0f172a; color: white; border: none; width: 42px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
        .btn-add:hover { background: #3b82f6; }

        /* INIT STATE */
        .init-wrapper { height: 60vh; display: flex; align-items: center; justify-content: center; }
        .init-card { text-align: center; padding: clamp(20px, 6vw, 40px); background: white; border-radius: 16px; border: 1px dashed #cbd5e1; max-width: 500px; }
        .icon-db { color: #cbd5e1; margin-bottom: 20px; }
        .btn-init { background: #3b82f6; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; margin: 24px auto 0; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.5); }
        .btn-init:hover { background: #2563eb; transform: translateY(-2px); }
        
        .loading-center { display: flex; justify-content: center; align-items: center; height: 50vh; }
        .spinner { border: 3px solid #e2e8f0; border-top: 3px solid #3b82f6; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `;
