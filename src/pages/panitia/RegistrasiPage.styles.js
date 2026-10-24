// Gaya untuk RegistrasiPage.js (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
                    .login-wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%); font-family: 'Inter', sans-serif; padding: 20px; }
                    .login-card { background: white; width: 100%; max-width: 380px; padding: 40px; border-radius: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.1); }
                    .login-header { text-align: center; margin-bottom: 30px; }
                    .brand-icon { width: 60px; height: 60px; background: #0f172a; color: white; border-radius: 16px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 20px -5px rgba(15,23,42,0.3); }
                    .login-header h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
                    .login-header p { font-size: 0.9rem; color: #64748b; margin: 0; }
                    .form-group { margin-bottom: 20px; }
                    .form-group label { display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 8px; }
                    .input-container { position: relative; }
                    .input-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
                    .input-container input { width: 100%; padding: 12px 16px 12px 42px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 0.95rem; transition: 0.2s; box-sizing: border-box; }
                    .input-container input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
                    .btn-primary { width: 100%; padding: 14px; background: #0f172a; color: white; border: none; border-radius: 10px; font-weight: 600; cursor: pointer; display: flex; justify-content: center; align-items: center; transition: 0.2s; }
                    .btn-primary:hover { background: #1e293b; transform: translateY(-1px); }
                    .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
                    .error-banner { background: #fef2f2; color: #ef4444; padding: 10px; border-radius: 8px; font-size: 0.85rem; display: flex; align-items: center; gap: 8px; margin-bottom: 20px; border: 1px solid #fecaca; }
                    .login-footer { margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 20px; display: flex; justify-content: center; gap: 12px; }
                    .signal-pill { display: flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
                    .signal-pill.excellent { background: #dbfefe; color: #0e7490; }
                    .secure-tag { display: flex; align-items: center; gap: 4px; font-size: 0.75rem; color: #94a3b8; }
                    .spin { animation: spin 1s linear infinite; }
                    @keyframes spin { 100% { transform: rotate(360deg); } }
                `;
export const INLINE_CSS_2 = `
                /* --- RESET & BASE (FULL SCREEN MODE) --- */
                .dashboard-container { 
                    /* Membuat halaman ini menutupi seluruh layar (di atas navbar utama) */
                    position: fixed; 
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    z-index: 9999; /* Pastikan angka ini lebih tinggi dari z-index navbar utama Anda */
                    
                    background-color: #f8fafc; 
                    font-family: 'Inter', sans-serif; 
                    color: #1e293b; 
                    
                    /* Aktifkan scroll di dalam container ini */
                    overflow-y: auto;
                    padding-bottom: 40px;
                    padding-top: 0; /* Tidak perlu padding karena navbar utama tertutup */
                }
                
                /* --- TOP BAR (Header Internal) --- */
                .top-bar { 
                    background: rgba(255,255,255,0.95); 
                    backdrop-filter: blur(10px); 
                    position: sticky; 
                    top: 0; /* Menempel di paling atas layar */
                    z-index: 100;
                    
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    padding: 16px 24px; 
                    border-bottom: 1px solid #e2e8f0; 
                    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
                    margin-bottom: 24px;
                }

                .top-left { display: flex; align-items: center; gap: 12px; }
                .logo-pill { width: 36px; height: 36px; background: #0f172a; color: white; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
                .app-name { font-size: 1rem; font-weight: 700; margin: 0; line-height: 1.2; }
                .event-name { font-size: 0.8rem; color: #64748b; }
                .top-right { display: flex; align-items: center; gap: 16px; }
                .user-profile { display: flex; align-items: center; gap: 8px; background: #f1f5f9; padding: 4px 12px 4px 4px; border-radius: 20px; border: 1px solid #e2e8f0; }
                .avatar { width: 24px; height: 24px; background: #cbd5e1; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; font-weight: 700; }
                .username { font-size: 0.85rem; font-weight: 500; }
                .btn-icon-only { background: white; border: 1px solid #e2e8f0; width: 36px; height: 36px; border-radius: 8px; cursor: pointer; color: #ef4444; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
                .btn-icon-only:hover { background: #fee2e2; border-color: #fca5a5; }

                /* LAYOUT GRID */
                .main-grid { display: grid; grid-template-columns: 1fr 320px; gap: 24px; max-width: 1200px; margin: 0 auto; padding: 0 24px; }
                
                /* SEARCH PANEL */
                .search-panel { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); min-height: 600px; display: flex; flex-direction: column; overflow: hidden; }
                .search-box-wrapper { padding: 24px; border-bottom: 1px solid #f1f5f9; background: #fafbfc; }
                .search-input-group { position: relative; display: flex; align-items: center; }
                .search-icon { position: absolute; left: 16px; color: #94a3b8; pointer-events: none; }
                .search-input-group input { width: 100%; padding: 14px 40px 14px 48px; border: 1px solid #cbd5e1; border-radius: 12px; font-size: 1rem; transition: 0.2s; box-sizing: border-box; }
                .search-input-group input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
                .clear-btn { position: absolute; right: 12px; background: none; border: none; color: #cbd5e1; cursor: pointer; }
                .helper-text { font-size: 0.8rem; color: #94a3b8; margin: 8px 0 0 4px; }

                /* RESULTS */
                .results-container { flex: 1; padding: 20px; overflow-y: auto; }
                .voter-item { display: flex; justify-content: space-between; align-items: center; background: white; border: 1px solid #f1f5f9; padding: 16px; border-radius: 12px; margin-bottom: 12px; transition: all 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.03); }
                .voter-item:hover { border-color: #cbd5e1; transform: translateY(-2px); box-shadow: 0 8px 16px -4px rgba(0,0,0,0.05); }
                .voter-item.status-voted { background: #f8fafc; opacity: 0.6; }
                .voter-item.status-token { border-color: #fde047; background: #fffff7; }
                .voter-info { display: flex; align-items: center; gap: 16px; }
                .voter-icon { width: 40px; height: 40px; background: #f1f5f9; color: #64748b; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
                .status-voted .voter-icon { background: #dcfce7; color: #166534; }
                .voter-name { font-weight: 700; color: #0f172a; }
                .voter-details { font-size: 0.85rem; color: #64748b; margin-top: 2px; }
                
                /* BUTTONS & BADGES */
                .btn-issue-token { background: #0f172a; color: white; padding: 10px 16px; border-radius: 8px; border: none; font-weight: 600; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: 0.2s; }
                .btn-issue-token:hover { background: #2563eb; }
                .btn-issue-token:disabled { background: #cbd5e1; cursor: not-allowed; }
                .badge-voted { background: #f1f5f9; color: #64748b; font-size: 0.8rem; font-weight: 700; padding: 6px 12px; border-radius: 20px; border: 1px solid #e2e8f0; }
                .token-actions { display: flex; align-items: center; gap: 8px; }
                .token-display { display: flex; flex-direction: column; background: #fef9c3; border: 1px solid #fde047; padding: 4px 12px; border-radius: 6px; text-align: center; }
                .token-display span { font-size: 0.65rem; font-weight: 700; color: #a16207; letter-spacing: 1px; }
                .token-display strong { font-size: 1rem; font-weight: 800; color: #854d0e; line-height: 1; }
                .btn-icon { width: 34px; height: 34px; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
                .btn-icon.secondary { background: #eff6ff; color: #2563eb; } 
                .btn-icon.secondary:hover { background: #dbeafe; }
                .btn-icon.danger { background: #fef2f2; color: #ef4444; }
                .btn-icon.danger:hover { background: #fee2e2; }

                /* RIGHT PANEL */
                .info-panel { display: flex; flex-direction: column; gap: 20px; }
                .stat-card, .queue-card, .tips-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
                .card-header { font-size: 0.85rem; font-weight: 700; color: #64748b; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
                .stat-numbers { display: flex; justify-content: space-around; align-items: center; margin-bottom: 20px; }
                .stat-item { text-align: center; }
                .stat-item .val { display: block; font-size: 1.8rem; font-weight: 800; color: #0f172a; line-height: 1; }
                .stat-item .lbl { font-size: 0.75rem; color: #64748b; font-weight: 500; }
                .stat-divider { width: 1px; height: 40px; background: #e2e8f0; }
                .status-indicator { background: #f8fafc; border-radius: 8px; padding: 10px; text-align: center; font-size: 0.85rem; font-weight: 600; color: #334155; display: flex; justify-content: center; align-items: center; gap: 8px; }
                .dot { width: 8px; height: 8px; border-radius: 50%; }
                .dot.green { background: #10b981; box-shadow: 0 0 0 3px #dcfce7; }
                .dot.red { background: #ef4444; box-shadow: 0 0 0 3px #fee2e2; }

                .queue-list { display: flex; flex-direction: column; gap: 8px; }
                .queue-row { display: flex; justify-content: space-between; align-items: center; background: #fffbeb; padding: 10px 12px; border-radius: 8px; border: 1px solid #fef3c7; }
                .q-name { font-weight: 700; color: #92400e; font-size: 0.9rem; display: block; }
                .q-booth { font-size: 0.75rem; color: #b45309; }
                .q-token { font-family: monospace; background: white; padding: 2px 6px; border-radius: 4px; border: 1px solid #fcd34d; color: #b45309; font-weight: 700; }
                .tips-card ul { margin: 0; padding-left: 20px; color: #64748b; font-size: 0.85rem; line-height: 1.6; }

                /* EMPTY STATE */
                .empty-placeholder { text-align: center; padding: 60px 20px; color: #94a3b8; }
                .placeholder-icon { color: #e2e8f0; margin-bottom: 16px; }

                /* TICKET MODAL (PREMIUM) */
                .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.8); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; animation: fadeIn 0.2s; }
                .ticket-paper { background: #f8fafc; width: 340px; border-radius: 20px; overflow: hidden; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.5); animation: slideUp 0.3s ease-out; }
                .ticket-top { background: #0f172a; color: white; padding: 32px 24px 40px; text-align: center; background-image: radial-gradient(#334155 1px, transparent 1px); background-size: 20px 20px; }
                .ticket-heading { font-size: 0.7rem; letter-spacing: 2px; color: #94a3b8; font-weight: 700; margin-bottom: 12px; }
                .voter-name-large { font-size: 1.6rem; font-weight: 800; margin: 0 0 8px; line-height: 1.1; }
                .voter-nim-pill { display: inline-block; background: rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 20px; font-family: monospace; font-weight: 700; font-size: 0.9rem; }
                
                .ticket-rip { position: relative; height: 20px; background: #f8fafc; margin-top: -10px; display: flex; align-items: center; }
                .rip-circle { width: 24px; height: 24px; background: rgba(15, 23, 42, 0.8); border-radius: 50%; position: absolute; top: -12px; }
                .rip-circle.left { left: -12px; }
                .rip-circle.right { right: -12px; }
                .rip-line { flex: 1; border-top: 2px dashed #cbd5e1; margin: 0 16px; }
                
                .ticket-bottom { padding: 24px; text-align: center; }
                .booth-assignment { margin-bottom: 24px; }
                .booth-number { font-size: 2.2rem; font-weight: 900; color: #2563eb; margin-top: 4px; }
                .label { font-size: 0.7rem; font-weight: 700; color: #94a3b8; letter-spacing: 1px; display: block; }
                
                .token-digits { display: flex; justify-content: center; gap: 8px; margin-top: 10px; margin-bottom: 30px; }
                .digit { width: 40px; height: 52px; background: #1e293b; color: white; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; font-weight: 800; box-shadow: 0 4px 0 #0f172a; }
                
                .timer-hint { font-size: 0.85rem; color: #ef4444; font-weight: 700; display: flex; justify-content: center; align-items: center; gap: 6px; margin-bottom: 16px; animation: pulse 2s infinite; }
                .btn-print-done { width: 100%; background: #0f172a; color: white; padding: 14px; border-radius: 12px; border: none; font-weight: 700; cursor: pointer; font-size: 1rem; }
                .btn-print-done:hover { background: #1e293b; }

                .warning-banner { background: #fff7ed; border-bottom: 1px solid #fed7aa; color: #c2410c; padding: 12px 24px; display: flex; align-items: center; gap: 16px; justify-content: center; }
                
                @keyframes slideUp { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
                
                /* LOGIN STYLES */
                .login-wrapper { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%); font-family: 'Inter', sans-serif; padding: 20px; padding-top: 60px; }
                .login-card { background: white; width: 100%; max-width: 380px; padding: 40px; border-radius: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.1); }
                .login-header { text-align: center; margin-bottom: 30px; }
                .brand-icon { width: 60px; height: 60px; background: #0f172a; color: white; border-radius: 16px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 20px -5px rgba(15,23,42,0.3); }
                .login-header h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
                .login-header p { font-size: 0.9rem; color: #64748b; margin: 0; }
                .form-group { margin-bottom: 20px; }
                .form-group label { display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 8px; }
                .input-container { position: relative; }
                .input-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
                .input-container input { width: 100%; padding: 12px 16px 12px 42px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 0.95rem; transition: 0.2s; box-sizing: border-box; }
                .input-container input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
                .btn-primary { width: 100%; padding: 14px; background: #0f172a; color: white; border: none; border-radius: 10px; font-weight: 600; cursor: pointer; display: flex; justify-content: center; align-items: center; transition: 0.2s; }
                .btn-primary:hover { background: #1e293b; transform: translateY(-1px); }
                .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
                .error-banner { background: #fef2f2; color: #ef4444; padding: 10px; border-radius: 8px; font-size: 0.85rem; display: flex; align-items: center; gap: 8px; margin-bottom: 20px; border: 1px solid #fecaca; }
                .login-footer { margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 20px; display: flex; justify-content: center; gap: 12px; }
                .signal-pill { display: flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
                .signal-pill.excellent { background: #dbfefe; color: #0e7490; }
                .signal-pill.good { background: #fef9c3; color: #a16207; }
                .signal-pill.poor { background: #fee2e2; color: #b91c1c; }
                .signal-pill.offline { background: #e2e8f0; color: #475569; }
                .secure-tag { display: flex; align-items: center; gap: 4px; font-size: 0.75rem; color: #94a3b8; }
                .spin { animation: spin 1s linear infinite; }
                
                /* RESPONSIVE */
                @media (max-width: 900px) { 
                    .main-grid { grid-template-columns: 1fr; padding: 0 16px; } 
                    .top-bar { padding: 12px 16px; }
                    .dashboard-container { padding-top: 60px; } /* Padding lebih kecil di HP */
                }
            `;
