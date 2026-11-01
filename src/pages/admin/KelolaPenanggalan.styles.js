// Gaya untuk KelolaPenanggalan.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
            @keyframes shimmer { 0% { background-position: -1000px 0; } 100% { background-position: 1000px 0; } }
            .skel { background: #f1f5f9; background-image: linear-gradient(90deg, #f1f5f9 0px, #e2e8f0 40px, #f1f5f9 80px); background-size: 1000px 100%; animation: shimmer 2s infinite linear; border-radius: 8px; }
        `;
export const styleSheet = `
    .dagri-wrapper { font-family: 'Plus Jakarta Sans', sans-serif; background: #f8fafc; min-height: 100vh; display: flex; flex-direction: column; }
    .spin { animation: spin 1s linear infinite; } @keyframes spin { 100% { transform: rotate(360deg); } }
    
    /* CUSTOM DIALOG */
    .custom-dialog-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 9999; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.2s ease-out; padding: 20px; }
    .custom-dialog-box { background: white; width: 100%; max-width: 450px; border-radius: 20px; padding: 24px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); animation: slideUpModal 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .dialog-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .dialog-icon { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .dialog-title { margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a; }
    .dialog-message { margin: 0; font-size: 0.95rem; color: #475569; line-height: 1.5; }
    .dialog-textarea { width: 100%; padding: 12px; border-radius: 10px; border: 1px solid #cbd5e1; margin-top: 16px; resize: none; font-family: inherit; font-size: 0.9rem; background: #f8fafc; outline: none; transition: border-color 0.2s; }
    .dialog-textarea:focus { border-color: #3b82f6; background: #fff; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
    .btn-dialog { padding: 10px 18px; border-radius: 10px; font-weight: 700; cursor: pointer; border: none; font-size: 0.95rem; transition: 0.2s; display: flex; align-items: center; gap: 6px; }
    .btn-dialog:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-dialog-cancel { background: #f1f5f9; color: #475569; }
    .btn-dialog-cancel:hover:not(:disabled) { background: #e2e8f0; }

    /* METRICS DASHBOARD (BIRD'S EYE) */
    .metrics-container { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 20px; padding: 0 32px 24px 32px; background: white; border-bottom: 1px solid #e2e8f0; }
    .metric-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; display: flex; align-items: center; gap: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: 0.2s; }
    .metric-card.conflict { cursor: pointer; }
    .metric-card.conflict:hover { border-color: #fca5a5; background: #fef2f2; }
    .metric-icon { width: 50px; height: 50px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .metric-icon.blue { background: #eff6ff; color: #2563eb; }
    .metric-icon.yellow { background: #fef3c7; color: #d97706; }
    .metric-icon.red { background: #fee2e2; color: #dc2626; }
    .metric-label { font-size: 0.85rem; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .metric-value { font-size: 1.8rem; font-weight: 800; color: #0f172a; line-height: 1.2; }
    @keyframes pulse-red { 0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(220, 38, 38, 0); } 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); } }
    .pulse { animation: pulse-red 2s infinite; }

    .global-conflict-dropdown { margin: 0 32px 24px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; animation: slideUpModal 0.2s ease-out; }

    /* PILL FILTERS */
    .filter-pills { display: flex; gap: 8px; background: #f1f5f9; padding: 4px; border-radius: 10px; }
    .pill { background: transparent; border: none; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; color: #64748b; cursor: pointer; transition: 0.2s; }
    .pill.active { background: white; color: #0f172a; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUpModal { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }

    .access-denied-wrapper { height: 100vh; display: flex; align-items: center; justify-content: center; background: #f8fafc; padding: 20px; }
    .denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
    .denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
    .denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
    .btn-back-home { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
    
    .dagri-header { background: white; padding: 20px 32px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
    .dagri-header h1 { margin: 0 0 4px; font-size: 1.5rem; display: flex; align-items: center; gap: 10px; color: #0f172a; }
    .dagri-header p { margin: 0; color: #64748b; font-size: 0.95rem; }
    .header-actions { display: flex; align-items: center; gap: 16px; }
    @media (max-width: 700px) {
        .dagri-header { flex-direction: column; align-items: flex-start; gap: 12px; padding: 16px; }
        .dagri-header h1 { font-size: 1.15rem; }
        .header-actions { flex-wrap: wrap; gap: 10px; width: 100%; }
        .metrics-container { padding: 0 16px 16px 16px; gap: 12px; }
        .metric-card { padding: 14px; gap: 12px; min-width: 0; }
        .metric-label { font-size: 0.75rem; overflow-wrap: anywhere; }
        .metric-value { font-size: 1.5rem; }
        .main-content { padding: 12px; }
        .detail-body-scrollable { padding: 16px; }
    }
    .admin-badge { background: #fee2e2; color: #dc2626; border: 1px solid #fca5a5; padding: 6px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; display: flex; align-items: center; gap: 6px; }
    .btn-export { background: #0f172a; color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }

    .dagri-layout { display: flex; flex: 1; overflow: hidden; height: calc(100vh - 180px); }

    /* SIDEBAR QUEUE */
    .sidebar-queue { width: 340px; background: white; border-right: 1px solid #e2e8f0; display: flex; flex-direction: column; z-index: 10; }
    .queue-header { padding: 16px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
    .queue-header h3 { margin: 0; font-size: 1rem; color: #1e293b; display: flex; align-items: center; gap: 8px; }
    .badge-count { background: #ef4444; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 800; }
    
    .queue-list { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .empty-queue { text-align: center; color: #94a3b8; font-size: 0.9rem; padding: 40px 20px; }
    
    .queue-card { padding: 14px; border: 1px solid #e2e8f0; border-radius: 12px; cursor: pointer; transition: 0.2s; border-left: 4px solid #f59e0b; background: white; }
    .queue-card:hover { border-color: #cbd5e1; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .queue-card.active { border-color: #3b82f6; background: #eff6ff; }
    
    .queue-card-header { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .divisi-badge { font-size: 0.7rem; font-weight: 700; background: #f1f5f9; color: #475569; padding: 2px 8px; border-radius: 6px; }
    .org-badge { font-size: 0.7rem; font-weight: 800; background: #312e81; color: white; padding: 2px 8px; border-radius: 6px; }
    .reschedule-badge { font-size: 0.7rem; font-weight: 700; background: #fee2e2; color: #dc2626; padding: 2px 8px; border-radius: 6px; }
    .tentative-badge { font-size: 0.7rem; font-weight: 700; background: #fef3c7; color: #b45309; padding: 2px 8px; border-radius: 6px; }
    .queue-card h4 { margin: 0 0 6px; font-size: 0.95rem; color: #0f172a; line-height: 1.3; }
    .queue-date { font-size: 0.8rem; color: #64748b; display: flex; align-items: center; gap: 6px; }

    /* MAIN CALENDAR AREA */
    .main-content { flex: 1; display: flex; flex-direction: column; padding: 24px; background: #f8fafc; overflow-y: auto; }
    .calendar-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; background: white; padding: 12px 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.02); flex-wrap: wrap; gap: 16px; }
    .month-nav { display: flex; align-items: center; gap: 16px; }
    .month-nav h2 { margin: 0; font-size: 1.3rem; color: #0f172a; min-width: 180px; text-align: center; }
    .month-nav button { background: #f1f5f9; border: none; padding: 8px; border-radius: 8px; cursor: pointer; color: #475569; display: flex; align-items: center; transition: 0.2s; }
    .month-nav button:hover { background: #e2e8f0; color: #0f172a; }
    .btn-today { font-weight: 600; padding: 8px 16px !important; }
    
    .calendar-filters { display: flex; align-items: center; gap: 10px; background: #f8fafc; padding: 6px 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
    .calendar-filters select { border: none; background: transparent; font-weight: 600; color: #475569; outline: none; cursor: pointer; }

    .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: #e2e8f0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .cal-header-day { background: #f8fafc; padding: 12px; text-align: center; font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
    .cal-cell { background: white; min-height: 120px; padding: 8px; display: flex; flex-direction: column; transition: 0.2s; }
    .cal-cell:hover { background: #f8fafc; }
    .cal-cell.blank { background: #f1f5f9; }
    .cal-cell.today { background: #f0fdf4; }
    .cal-cell.today .cal-date-number { background: #2563eb; color: white; width: 24px; height: 24px; display: flex; justify-content: center; align-items: center; border-radius: 50%; }
    .cal-date-number { font-size: 0.9rem; font-weight: 600; color: #475569; margin-bottom: 8px; align-self: flex-end; }
    
    .cal-events-wrapper { display: flex; flex-direction: column; gap: 4px; flex: 1; overflow-y: auto; }
    .cal-events-wrapper::-webkit-scrollbar { display: none; }
    .cal-event-pill { font-size: 0.7rem; padding: 4px 6px; border-radius: 4px; cursor: pointer; display: flex; flex-direction: column; line-height: 1.2; border-left: 3px solid; transition: transform 0.1s; }
    .cal-event-pill:hover { transform: scale(1.02); z-index: 10; }
    .ev-time { font-weight: 700; opacity: 0.7; font-size: 0.65rem; }
    .ev-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
    .cal-event-pill.approved { background: #dbeafe; color: #1e40af; border-color: #3b82f6; } 
    .cal-event-pill.pending { background: #fef3c7; color: #92400e; border-color: #f59e0b; border-style: dashed; } 
    .cal-event-pill.rejected { background: #fee2e2; color: #b91c1c; border-color: #ef4444; text-decoration: line-through; }

    /* SUPER DETAIL PANEL */
    .event-detail-panel { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-top: 1px solid #cbd5e1; box-shadow: 0 -20px 40px rgba(0,0,0,0.15); z-index: 100; max-height: 85vh; display: flex; flex-direction: column; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    
    .detail-header { padding: 16px 32px; background: #0f172a; color: white; display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; }
    .detail-header h3 { margin: 0; font-size: 1.1rem; font-weight: 700; }
    .status-pill { font-size: 0.7rem; font-weight: 700; padding: 4px 10px; border-radius: 20px; text-transform: uppercase; background: rgba(255,255,255,0.2); }
    .status-pill.APPROVED_DAGRI { background: #10b981; }
    .status-pill.WAITING_DAGRI { background: #f59e0b; }
    .btn-close { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; }
    .btn-close:hover { color: white; transform: rotate(90deg); }

    .detail-body-scrollable { overflow-y: auto; flex: 1; padding: 24px 32px; }
    .detail-complex-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 32px; }
    .detail-col { display: flex; flex-direction: column; gap: 20px; }
    .border-left { border-left: 1px solid #e2e8f0; padding-left: 32px; }
    .bg-gray { background: #f8fafc; margin: -24px -32px -24px 0; padding: 24px 32px; border-left: 1px solid #e2e8f0; }

    .detail-col h2 { margin: 0 0 12px; font-size: 1.8rem; color: #0f172a; line-height: 1.2; }
    .meta-tags { display: flex; gap: 8px; flex-wrap: wrap; }
    .meta-tag { font-size: 0.75rem; font-weight: 700; padding: 4px 10px; border-radius: 6px; display: flex; align-items: center; gap: 4px; }
    .meta-tag.blue { background: #eff6ff; color: #2563eb; }
    .meta-tag.purple { background: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; }
    .meta-tag.gray { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
    .meta-tag.green { background: #d1fae5; color: #059669; }
    .meta-tag.orange { background: #ffedd5; color: #c2410c; border: 1px solid #fed7aa; }

    .info-box-gray { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; display: flex; flex-direction: column; gap: 12px; }
    .info-row { display: flex; align-items: center; gap: 10px; font-size: 0.95rem; color: #334155; }
    .info-row strong { color: #0f172a; min-width: 100px; }
    .desc-section h4 { margin: 0 0 8px; font-size: 1rem; color: #1e293b; display: flex; align-items: center; gap: 8px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
    .desc-section p { margin: 0; font-size: 0.95rem; color: #475569; line-height: 1.6; }

    .contact-card { background: white; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .contact-card h4 { margin: 0 0 12px; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; color: #1e293b; }
    .contact-info { font-size: 0.9rem; color: #475569; display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
    .btn-wa { width: 100%; background: #25D366; color: white; border: none; padding: 10px; border-radius: 8px; font-weight: 700; display: flex; justify-content: center; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
    .btn-wa:hover { background: #128C7E; }

    .budget-target-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .mini-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; display: flex; flex-direction: column; gap: 6px; }
    .mini-card span { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .mini-card strong { font-size: 1.1rem; color: #0f172a; }

    .alert-dagri-note { background: #f1f5f9; border-left: 4px solid #94a3b8; padding: 12px; font-size: 0.85rem; color: #475569; font-style: italic; }

    .conflict-radar h4 { margin: 0 0 16px; font-size: 1rem; color: #1e293b; border-bottom: 2px solid #cbd5e1; padding-bottom: 8px; }
    .conflict-safe { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 12px; color: #166534; display: flex; gap: 12px; font-size: 0.95rem; font-weight: 600; }
    .conflict-tentative { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 16px; border-radius: 12px; color: #475569; display: flex; gap: 12px; font-size: 0.9rem; font-style: italic; }
    
    .conflict-alert { background: #fef2f2; border: 2px solid #fecaca; padding: 16px; border-radius: 12px; color: #991b1b; }
    .conflict-alert-header { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 1rem; color: #dc2626; margin-bottom: 8px; }
    .conflict-alert p { margin: 0 0 8px; font-size: 0.9rem; }
    .conflict-list { margin: 0 0 12px; padding-left: 20px; font-size: 0.85rem; color: #7f1d1d; }

    .execution-panel { margin-top: 32px; }
    .action-text { margin: 0 0 12px; font-size: 0.9rem; font-weight: 600; color: #475569; }
    .btn-action { width: 100%; padding: 14px; border-radius: 10px; border: none; font-size: 0.95rem; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: 0.2s; margin-bottom: 10px; }
    .btn-action.approve { background: #10b981; color: white; }
    .btn-action.approve:hover { background: #059669; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(16,185,129,0.3); }
    .btn-action.unlock { background: #f59e0b; color: white; }
    .btn-action.unlock:hover { background: #d97706; transform: translateY(-2px); }
    .btn-action.reject { background: white; color: #ef4444; border: 1px solid #fca5a5; }
    .btn-action.reject:hover { background: #fef2f2; }

    /* MODERN INFO CARDS (DETAIL PANEL) */
    .modern-info-card { display: flex; align-items: center; gap: 12px; background: white; border: 1px solid #e2e8f0; padding: 12px 16px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.02); }
    .icon-wrap { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .icon-wrap.blue { background: #eff6ff; color: #2563eb; }
    .icon-wrap.purple { background: #f5f3ff; color: #9333ea; }
    .card-lbl { display: block; font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
    .card-val { display: block; font-size: 0.95rem; font-weight: 800; color: #0f172a; }

    /* MODERN CALENDAR GRID ENHANCEMENTS */
    .calendar-grid { background: transparent; border: none; box-shadow: none; gap: 8px; padding: 4px; }
    .cal-header-day { background: transparent; color: #64748b; font-weight: 800; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 4px; letter-spacing: 0.5px; }
    .cal-header-day.weekend-text { color: #dc2626; } /* Hari Minggu/Sabtu jadi merah */
    
    .cal-cell { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: all 0.2s ease; }
    .cal-cell:hover { border-color: #94a3b8; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); transform: translateY(-2px); z-index: 5; }
    .cal-cell.blank { background: transparent; border: none; box-shadow: none; }
    .cal-cell.weekend-cell { background: #fef2f2; border-color: #fee2e2; } /* Background akhir pekan agak kemerahan */
    
    /* TODAY HIGHLIGHT */
    .cal-cell.today { border: 2px solid #2563eb; background: #eff6ff; }
    .cal-cell.today .cal-date-number { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; border-radius: 8px; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 1rem; box-shadow: 0 4px 6px rgba(37,99,235,0.3); }
    
    /* EVENT PILLS REDESIGN */
    .cal-event-pill { border-radius: 6px; padding: 6px 8px; border-left: 4px solid; margin-bottom: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
    .cal-event-pill .ev-time { font-size: 0.65rem; opacity: 0.8; letter-spacing: 0.5px; }
    .cal-event-pill .ev-title { font-size: 0.8rem; margin-top: 2px; }
    .cal-event-pill.approved { background: white; color: #0f172a; border-left-color: #10b981; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; }
    .cal-event-pill.approved .ev-time { color: #10b981; font-weight: 800; }
    .cal-event-pill.pending { background: #fffbeb; color: #92400e; border-left-color: #f59e0b; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; }

    .cal-cell:not(.today) .holiday-number { color: #dc2626 !important; font-weight: 800; }
    .holiday-badge { 
        font-size: 0.55rem; 
        color: #991b1b; 
        background: #fee2e2; 
        padding: 2px 6px; 
        border-radius: 4px; 
        font-weight: 800; 
        white-space: nowrap; 
        overflow: hidden; 
        text-overflow: ellipsis; 
        max-width: 65%; 
        border: 1px solid #fca5a5;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    .toolbar-right-actions { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .search-box { position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 12px; }
    .search-input { padding: 8px 16px 8px 36px; border-radius: 20px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; font-size: 0.85rem; width: 220px; transition: 0.2s; }
    .search-input:focus { border-color: #2563eb; width: 260px; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
    .org-select { margin-left: 12px; padding: 8px 12px; border-radius: 20px; border: 1px solid #cbd5e1; outline: none; background: white; color: #475569; font-weight: 600; cursor: pointer; }
    
    .view-toggle { display: flex; background: #f1f5f9; padding: 4px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .view-toggle button { background: transparent; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; color: #64748b; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
    .view-toggle button.active { background: white; color: #2563eb; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    /* TAMPILAN AGENDA LIST VIEW */
    .list-view-container { display: flex; flex-direction: column; gap: 12px; padding-bottom: 20px; }
    .agenda-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; display: flex; overflow: hidden; cursor: pointer; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .agenda-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); border-color: #cbd5e1; }
    .agenda-indicator { width: 6px; flex-shrink: 0; }
    .bg-green { background: #10b981; } .bg-yellow { background: #f59e0b; } .bg-red { background: #ef4444; }
    
    .agenda-content { display: flex; gap: 20px; padding: 16px; width: 100%; align-items: center; }
    .agenda-date-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; min-width: 70px; text-align: center; padding: 8px; flex-shrink: 0; }
    .ag-month { font-size: 0.7rem; font-weight: 800; color: #dc2626; text-transform: uppercase; margin-bottom: 2px; }
    .ag-date { font-size: 1.3rem; font-weight: 800; color: #0f172a; line-height: 1; }
    
    .agenda-details { flex: 1; }
    .status-pill-mini { font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; font-weight: 800; }
    .status-pill-mini.approved { background: #dcfce7; color: #166534; }
    .status-pill-mini.pending { background: #fef3c7; color: #92400e; }
    .ag-title { margin: 0 0 6px; font-size: 1.1rem; color: #0f172a; }
    .ag-meta { display: flex; gap: 16px; font-size: 0.85rem; color: #64748b; }
    .ag-meta span { display: flex; align-items: center; gap: 4px; }
    
    .cal-event-pill.tentative-event { opacity: 0.85; border-style: dotted; background-image: repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(255,255,255,0.4) 5px, rgba(255,255,255,0.4) 10px); }

    @media (max-width: 1200px) { .detail-complex-grid { grid-template-columns: 1fr 1fr; } .bg-gray { grid-column: 1 / -1; margin: 0; border-left: none; border-top: 1px solid #e2e8f0; } }
    @media (max-width: 900px) { .dagri-layout { flex-direction: column; } .sidebar-queue { width: 100%; height: 250px; border-right: none; border-bottom: 1px solid #e2e8f0; } .detail-complex-grid { grid-template-columns: 1fr; gap: 24px; } .border-left { border-left: none; padding-left: 0; padding-top: 24px; border-top: 1px dashed #cbd5e1; } }
`;
