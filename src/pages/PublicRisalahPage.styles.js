// Gaya untuk PublicRisalahPage.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const styleSheet = `
    .public-page-wrapper{font-family:'Inter',sans-serif;background-color:#f8fafc}.page-header{padding:48px 0;background-color:#eff6ff;border-bottom:1px solid #dbeafe}.header-content-wrapper{max-width:1200px;margin:0 auto;padding:0 24px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;color:#1e293b}.page-header svg{color:#1d4ed8;margin-bottom:8px}.page-title{font-size:2.5rem;font-weight:800;margin:0}.page-subtitle{color:#64748b;font-size:1.1rem;margin:8px auto 0;max-width:600px}.public-page-content{max-width:960px;margin:48px auto;padding:0 24px 48px;display:flex;flex-direction:column;gap:40px}.card{background-color:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 4px 6px -1px rgba(0,0,0,.04);padding:32px}.section-title{font-size:1.75rem;font-weight:700;color:#1e293b;margin:0 0 24px;padding-bottom:16px;border-bottom:1px solid #e2e8f0}.input-with-icon{position:relative;display:flex;align-items:center}.input-with-icon svg{position:absolute;left:14px;color:#9ca3af;pointer-events:none}.input{display:block;width:100%;padding:12px 16px 12px 44px;border-radius:8px;border:1px solid #cbd5e0;font-size:1rem;background-color:#fff}.empty-state{text-align:center;padding:40px;background-color:#f9fafb;border-radius:12px}.empty-state svg{color:#cbd5e1;margin-bottom:16px}.empty-state-text{font-size:1.2rem;color:#475569;margin:0}.empty-state-subtext{font-size:1rem;color:#9ca3af;margin:8px 0 0}
    .risalah-list{display:flex;flex-direction:column;gap:16px}
    .risalah-card{padding:0;overflow:hidden;transition:all .3s ease}
    .risalah-card.expanded{border-color:#3b82f6;box-shadow:0 10px 20px -5px rgba(0,0,0,0.08)}
    .risalah-card-header{width:100%;background:none;border:none;padding:20px 24px;display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:16px;cursor:pointer;text-align:left}
    .risalah-card-header:hover .item-main-info h3{color:#1d4ed8}
    .item-main-info h3{margin:0;font-size:1.2rem;color:#1e293b;transition:color .2s}.item-main-info small{margin-top:4px;color:#64748b;font-size:.8rem;display:flex;align-items:center;gap:6px}
    .item-meta-indicators{display:flex;gap:20px;align-items:center;color:#64748b;font-size:.9rem}.item-meta-indicators span{display:flex;align-items:center;gap:6px}
    .chevron-icon{color:#9ca3af;transition:transform .3s ease}.risalah-card.expanded .chevron-icon{transform:rotate(180deg)}
    .risalah-card-body{padding:0 24px 24px;display:flex;flex-direction:column;gap:24px;animation:fadeInBody .5s ease}
    @keyframes fadeInBody{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
    .risalah-section h4{font-size:1rem;font-weight:600;color:#1e293b;margin:0 0 12px;padding-bottom:8px;border-bottom:1px solid #f1f5f9}
    .risalah-section p,.risalah-section ol{margin:0;color:#334155;line-height:1.7;white-space:pre-wrap}.risalah-section ol{padding-left:20px}
    .action-item-list,.attachment-list{display:flex;flex-direction:column;gap:8px}
    .action-item,.attachment-item{display:flex;align-items:center;gap:12px;padding:10px;background-color:#f8fafc;border-radius:6px;border:1px solid #e2e8f0;font-size:.9rem}
    .action-item.done span{text-decoration:line-through;color:#9ca3af}.action-item.done svg{color:#16a34a}
    .attachment-item{text-decoration:none;color:#1d4ed8;font-weight:500}.attachment-item:hover{background-color:#f0f4ff}
    .risalah-section p,.risalah-section ol,.action-item span,.attachment-item,.item-main-info h3{overflow-wrap:anywhere}
    .risalah-card-header:focus-visible,.input:focus-visible{outline:3px solid #2563eb;outline-offset:-3px}
    .item-meta-indicators{flex-wrap:wrap}
    @media(max-width:767px){.page-header{padding:32px 0}.page-title{font-size:1.75rem}.public-page-content{margin-top:32px;padding:0 16px 32px}.card{padding:24px}.section-title{font-size:1.5rem}.filter-controls{flex-direction:column}
    .risalah-card-header{grid-template-columns:1fr auto;gap:12px}.item-main-info{grid-column:1/-1}.item-meta-indicators{justify-self:start}.chevron-icon{justify-self:end}}
`;
