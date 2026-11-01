// Gaya untuk PublikasiSubmit.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styleSheet = `
  .dash-pub-wrapper { font-family: 'Plus Jakarta Sans', sans-serif; background-color: transparent; padding-bottom: 50px; }
  
  .dash-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
  .dash-title { margin: 0; font-size: 1.8rem; color: #0f172a; font-weight: 800; letter-spacing: -0.5px; }
  .dash-subtitle { color: #64748b; font-size: 0.95rem; }
  .auto-save-badge { background: #dcfce7; color: #16a34a; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 4px; border: 1px solid #bbf7d0; }

  /* WIZARD LAYOUT */
  .wizard-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 30px; align-items: start; }
  .card { background-color: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
  .form-card { padding: 32px; overflow: hidden; }
  
  .stepper-modern { display: flex; gap: 10px; margin-bottom: 24px; }
  .step-dot { flex: 1; height: 6px; background: #e2e8f0; border-radius: 4px; transition: 0.3s; position: relative; display:flex; align-items:center; justify-content:center; color:transparent; font-size:0; }
  .step-dot.active { background: #93c5fd; }
  .step-dot.current { background: #2563eb; }
  
  .animate-fade { animation: fadeIn 0.3s ease-out; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

  .section-title { font-size: 1.1rem; font-weight: 800; color: #1e293b; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
  
  /* FORMS */
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .full-width { grid-column: span 2; }
  .mb-4 { margin-bottom: 16px; }
  .mt-4 { margin-top: 16px; }
  .form-group label { display: block; font-weight: 700; font-size: 0.85rem; color: #475569; margin-bottom: 6px; }
  .req { color: #ef4444; }
  .hint-text { color: #94a3b8; font-size: 0.75rem; margin-top: 4px; display: block; }
  
  .input { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #cbd5e0; font-size: 0.9rem; transition: 0.2s; box-sizing: border-box; font-family: inherit; background: #fff; }
  .input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .readonly-input { background-color: #f8fafc; color: #64748b; cursor: not-allowed; border-color: #e2e8f0; }
  
  .textarea { resize: vertical; min-height: 80px; }
  .input-with-icon { position: relative; display: flex; align-items: center; }
  .input-with-icon svg { position: absolute; left: 12px; color: #94a3b8; }
  .input-with-icon input { padding-left: 38px; }

  /* TAGS & AI */
  .tags-input-container { background: #fff; border: 1px solid #cbd5e0; border-radius: 8px; padding: 6px; min-height: 44px; transition: 0.2s; }
  .tags-input-container:focus-within { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
  .tags-wrapper { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .tag-chip { background: #eff6ff; color: #1d4ed8; font-size: 0.75rem; font-weight: 700; padding: 4px 10px; border-radius: 20px; display: flex; align-items: center; gap: 4px; border: 1px solid #bfdbfe; }
  .tag-close { cursor: pointer; opacity: 0.6; } .tag-close:hover { opacity: 1; color: #ef4444; }
  .tag-input { border: none; background: transparent; outline: none; font-size: 0.85rem; padding: 4px; flex-grow: 1; min-width: 120px; font-family: inherit; }

  .label-with-ai { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 6px; }
  .label-with-ai label { margin-bottom: 0 !important; }
  .btn-ai-magic { background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); color: white; border: none; padding: 6px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.3s; box-shadow: 0 4px 10px rgba(168, 85, 247, 0.3); }
  .btn-ai-magic:hover:not(:disabled) { transform: translateY(-2px) scale(1.02); box-shadow: 0 6px 15px rgba(168, 85, 247, 0.4); }
  .btn-ai-magic:disabled { opacity: 0.7; cursor: not-allowed; }

  /* COVER & FILES */
  .cover-upload-box { border: 1px dashed #cbd5e1; border-radius: 8px; background: #f8fafc; transition: 0.2s; }
  .cover-upload-box:hover { border-color: #3b82f6; background: #eff6ff; }
  .cover-label { display: block; padding: 16px; cursor: pointer; text-align: center; }
  .cover-placeholder { color: #64748b; font-size: 0.85rem; display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 600; }
  .cover-selected { color: #10b981; font-size: 0.85rem; display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 700; }

  .file-upload-group { margin-bottom: 20px; }
  .file-upload-group label { display: block; font-weight: 700; font-size: 0.85rem; color: #1e293b; margin-bottom: 8px; }
  .upload-zone { border: 2px dashed #cbd5e1; border-radius: 12px; background: #f8fafc; padding: 20px; display: flex; align-items: center; gap: 16px; cursor: pointer; transition: 0.2s; color: #64748b; }
  .upload-zone:hover { border-color: #3b82f6; background: #eff6ff; color: #2563eb; }
  .upload-zone.filled { border-color: #10b981; background: #f0fdf4; color: #10b981; border-style: solid; }
  .zone-text { display: flex; flex-direction: column; font-size: 0.9rem; }

  /* NEW: Link to existing file */
  .existing-file-alert { margin-top: 8px; font-size: 0.8rem; color: #64748b; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border-left: 3px solid #2563eb; display: flex; align-items: center; gap: 6px; }
  .existing-file-alert a { color: #2563eb; font-weight: 700; text-decoration: none; margin-left: auto; }
  .existing-file-alert a:hover { text-decoration: underline; }

  /* AUTHOR CARDS */
  .author-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
  .author-card.primary { background: #eff6ff; border-color: #bfdbfe; }
  .author-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 0.8rem; font-weight: 700; color: #475569; text-transform: uppercase; }
  .author-card.primary .author-header { color: #1e40af; display:flex; gap:6px; justify-content:flex-start; }
  .author-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 10px; }
  .full-row { grid-column: span 2; }
  .btn-del-mini { background: #fef2f2; color: #ef4444; border: 1px solid #fecaca; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 4px; }
  .btn-add-dashed { width: 100%; border: 1px dashed #cbd5e1; background: white; color: #3b82f6; padding: 12px; border-radius: 10px; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-add-dashed:hover { border-color: #3b82f6; background: #eff6ff; }

  /* AGREEMENT */
  .agreement-box-modern { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; display: flex; gap: 12px; align-items: flex-start; margin-top: 24px; }
  .agreement-box-modern input[type="checkbox"] { width: 18px; height: 18px; margin-top: 2px; accent-color: #16a34a; cursor: pointer; }
  .agreement-text strong { display: block; color: #166534; font-size: 0.9rem; margin-bottom: 4px; }
  .agreement-text p { margin: 0; color: #14532d; font-size: 0.8rem; line-height: 1.5; }

  /* ACTIONS */
  .wizard-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 32px; padding-top: 20px; border-top: 1px solid #f1f5f9; }
  .btn-pri { background: #0f172a; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-pri:hover { background: #1e293b; transform: translateY(-1px); }
  .btn-pri.final { background: #2563eb; }
  .btn-pri.final:hover:not(:disabled) { background: #1d4ed8; }
  .btn-pri:disabled { background: #94a3b8; cursor: not-allowed; transform: none; }
  .btn-sec { background: white; color: #475569; border: 1px solid #cbd5e1; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: 0.2s; }
  .btn-sec:hover { background: #f8fafc; }

  /* --- RIGHT COLUMN: PREVIEW STYLES --- */
  .preview-sticky { position: sticky; top: 100px; display: flex; flex-direction: column; gap: 20px; }
  .meter-card { padding: 16px; }
  .meter-head { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; margin-bottom: 12px; color: #0f172a; }
  .meter-score { font-weight: 800; color: #f59e0b; }
  .meter-bar-bg { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; margin-bottom: 10px; }
  .meter-bar-fill { height: 100%; transition: width 0.5s ease-out, background 0.3s; }
  .meter-desc { font-size: 0.75rem; color: #64748b; margin: 0; line-height: 1.4; }

  .live-preview-card { padding: 0; overflow: hidden; }
  .preview-label { background: #f8fafc; padding: 10px 16px; font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 6px; }
  .preview-content { padding: 20px; }
  .preview-cover { height: 120px; border-radius: 8px; margin-bottom: 16px; display: flex; align-items: center; justify-content: center; }
  .preview-type { font-size: 0.7rem; color: #2563eb; font-weight: 800; text-transform: uppercase; margin-bottom: 6px; }
  .preview-title { font-size: 1.1rem; font-weight: 800; color: #0f172a; margin-bottom: 8px; line-height: 1.3; }
  .preview-authors { font-size: 0.85rem; color: #10b981; font-weight: 600; margin-bottom: 12px; }
  .preview-abstract { font-size: 0.8rem; color: #475569; line-height: 1.6; margin-bottom: 16px; }
  .preview-tags { display: flex; gap: 6px; flex-wrap: wrap; }
  .preview-tags span { font-size: 0.65rem; background: #f1f5f9; color: #64748b; padding: 2px 8px; border-radius: 4px; font-weight: 600; }

  .citation-preview { padding: 16px; background: #fffbeb; border-color: #fde68a; }
  .citation-preview .preview-label { background: transparent; border: none; padding: 0; margin-bottom: 8px; color: #d97706; }
  .citation-preview p { margin: 0; font-family: 'Times New Roman', serif; font-size: 0.85rem; color: #92400e; font-style: italic; line-height: 1.5; }

  /* OVERLAY LOADING */
  .loading-overlay { position: fixed; inset: 0; background: rgba(255,255,255,0.85); backdrop-filter: blur(4px); z-index: 9999; display: flex; align-items: center; justify-content: center; }
  .loading-box { text-align: center; background: white; padding: 40px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; }
  .spinner-lg { width: 40px; height: 40px; color: #2563eb; animation: spin 1s linear infinite; margin-bottom: 16px; }
  .loading-box p { color: #64748b; font-size: 0.85rem; margin-top: 8px; }
  @keyframes spin { 100% { transform: rotate(360deg); } }

  /* --- SUCCESS SCREEN MODERN STYLES --- */
  .success-container { max-width: 800px; margin: 0 auto; padding-top: 20px; animation: fadeIn 0.5s ease-out; }
  .success-hero-card { padding: 50px 20px; text-align: center; margin-bottom: 24px; border-top: 4px solid #10b981; }
  .success-icon-wrap { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
  .success-icon-wrap.success { background: #dcfce7; color: #16a34a; }
  .success-icon-wrap.draft { background: #f1f5f9; color: #475569; border-top-color: #64748b; }
  .success-hero-card:has(.draft) { border-top-color: #64748b; }
  .success-title { font-size: 2rem; color: #0f172a; margin: 0 0 12px 0; font-weight: 800; }
  .success-subtitle { color: #475569; font-size: 1.05rem; line-height: 1.6; max-width: 600px; margin: 0 auto; }
  .email-fail-note { display: flex; align-items: center; justify-content: center; gap: 6px; color: #b45309; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 14px; font-size: 0.85rem; max-width: 460px; margin: 14px auto 0; }
  .success-details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 30px; }
  .info-box, .next-steps-box { padding: 24px; }
  .info-head { margin: 0 0 16px 0; font-size: 1.1rem; color: #1e293b; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; }
  .info-row { display: flex; flex-direction: column; margin-bottom: 16px; }
  .info-row:last-child { margin-bottom: 0; }
  .info-row .lbl { font-size: 0.8rem; color: #64748b; text-transform: uppercase; font-weight: 700; margin-bottom: 4px; }
  .info-row .val { font-size: 1rem; color: #0f172a; font-weight: 600; }
  .info-row .code { font-family: monospace; color: #2563eb; background: #eff6ff; padding: 4px 8px; border-radius: 6px; display: inline-block; width: fit-content; font-size: 1.1rem; }
  .info-row .title-trunc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.4; }
  .info-row .badge { display: inline-block; width: fit-content; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; }
  .info-row .badge.pending { background: #fef3c7; color: #d97706; }
  .info-row .badge.draft { background: #f1f5f9; color: #64748b; }
  .steps-list { margin: 0; padding-left: 20px; color: #475569; font-size: 0.95rem; }
  .steps-list li { margin-bottom: 12px; line-height: 1.5; }
  .steps-list li:last-child { margin-bottom: 0; }
  .steps-list strong { color: #1e293b; }
  .success-actions { display: flex; justify-content: center; }
  .btn-pri-large { display: inline-flex; align-items: center; gap: 10px; background: #2563eb; color: white; padding: 16px 32px; border-radius: 30px; font-size: 1.1rem; font-weight: 800; text-decoration: none; box-shadow: 0 10px 25px -5px rgba(37,99,235,0.4); transition: 0.3s; }
  .btn-pri-large:hover { background: #1d4ed8; transform: translateY(-3px); box-shadow: 0 15px 30px -5px rgba(37,99,235,0.5); }

  /* Teks bahasa Inggris lebih panjang: label + tombol AI boleh turun baris, ikon tombol tidak menyusut, kartu/teks panjang membungkus. */
  .label-with-ai { flex-wrap: wrap; gap: 6px; }
  .btn-ai-magic, .btn-pri, .btn-sec, .btn-add-dashed, .btn-del-mini { text-align: left; }
  .btn-ai-magic svg, .btn-pri svg, .btn-sec svg, .btn-add-dashed svg, .btn-del-mini svg, .auto-save-badge svg, .email-fail-note svg { flex-shrink: 0; }
  .author-header span, .meter-desc, .agreement-text strong { overflow-wrap: anywhere; }
  .zone-text { min-width: 0; overflow-wrap: anywhere; }
  .info-row .lbl { overflow-wrap: anywhere; }

  .wizard-actions { flex-wrap: wrap; gap: 10px; }
  .wizard-actions-end { display: flex; gap: 10px; flex-wrap: wrap; }
  .btn-pri, .btn-sec { min-height: 44px; }
  .btn-pri:focus-visible, .btn-sec:focus-visible, .btn-ai-magic:focus-visible, .upload-zone:focus-within { outline: 3px solid #2563eb; outline-offset: 2px; }

  /* RESPONSIVE */
  @media (max-width: 900px) {
    .form-card { padding: 20px; }
    .dash-header { flex-direction: column; align-items: flex-start; gap: 8px; }
    .label-with-ai { flex-wrap: wrap; gap: 6px; }
    .wizard-layout { grid-template-columns: 1fr; }
    .wizard-preview-col { display: none; }
    .form-grid { grid-template-columns: 1fr; }
    .full-width { grid-column: span 1; }
    .author-grid { grid-template-columns: 1fr; }
    .full-row { grid-column: span 1; }
    .success-details-grid { grid-template-columns: 1fr; }
  }
`;
