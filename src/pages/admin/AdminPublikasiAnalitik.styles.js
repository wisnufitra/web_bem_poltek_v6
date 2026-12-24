export const INLINE_CSS_1 = `
  .an-page { max-width: 1240px; margin: 0 auto; padding: 28px 20px 64px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; font-family: 'Inter', sans-serif; }
  .an-page > .an-back, .an-page > .an-head, .an-page > .an-kpis, .an-card.wide, .an-page > .an-empty { grid-column: 1 / -1; }
  .an-back { display: inline-flex; align-items: center; gap: 6px; color: #64748b; text-decoration: none; font-weight: 600; font-size: .9rem; width: fit-content; }
  .an-back:hover { color: #0f172a; }
  .an-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; }
  .an-head h1 { margin: 0; font-size: 1.9rem; font-weight: 800; color: #0f172a; letter-spacing: -.02em; }
  .an-head p { margin: 6px 0 0; color: #64748b; max-width: 620px; line-height: 1.55; }
  .an-filters { display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end; }
  .an-filters label { display: flex; flex-direction: column; gap: 4px; font-size: .75rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  .an-filters select { padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff; font: inherit; font-size: .9rem; color: #0f172a; min-height: 42px; }
  .an-btn { display: inline-flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 16px; border: none; border-radius: 10px; background: #0f172a; color: #fff; font: inherit; font-weight: 700; font-size: .9rem; cursor: pointer; }
  .an-btn:hover { background: #1e293b; }
  .an-filters select:focus-visible, .an-btn:focus-visible, .an-table a:focus-visible { outline: 3px solid #2563eb55; outline-offset: 2px; }

  .an-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
  .an-kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; display: flex; gap: 14px; align-items: flex-start; }
  .an-kpi-ic { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: #dbeafe; color: #2563eb; }
  .an-kpi-ic.green { background: #dcfce7; color: #16a34a; } .an-kpi-ic.amber { background: #fef3c7; color: #b45309; }
  .an-kpi-ic.red { background: #fee2e2; color: #dc2626; } .an-kpi-ic.purple { background: #ede9fe; color: #7c3aed; } .an-kpi-ic.teal { background: #ccfbf1; color: #0f766e; }
  .an-kpi-val { font-size: 1.7rem; font-weight: 800; color: #0f172a; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .an-kpi-lbl { font-size: .85rem; font-weight: 600; color: #475569; margin-top: 2px; }
  .an-kpi-hint { font-size: .75rem; color: #94a3b8; margin-top: 4px; line-height: 1.4; }

  .an-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 22px; min-width: 0; }
  .an-card h2 { margin: 0; font-size: 1.05rem; font-weight: 800; color: #0f172a; }
  .an-card h3 { margin: 12px 0 0; font-size: .8rem; text-transform: uppercase; letter-spacing: .05em; color: #64748b; }
  .an-sub { margin: 4px 0 14px; color: #64748b; font-size: .85rem; }
  .an-card h2 + :not(.an-sub) { margin-top: 14px; }
  .an-empty { padding: 28px 12px; text-align: center; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; }
  .an-stack { display: flex; gap: 2px; height: 22px; border-radius: 8px; overflow: hidden; }
  .an-legend { list-style: none; display: flex; gap: 20px; flex-wrap: wrap; margin: 12px 0 0; padding: 0; color: #475569; font-size: .9rem; }
  .an-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
  .an-triple { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .an-scroll { overflow-x: auto; margin-top: 12px; }
  .an-table, .an-table-view table { width: 100%; border-collapse: collapse; font-size: .88rem; }
  .an-table th, .an-table td, .an-table-view th, .an-table-view td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; text-align: left; }
  .an-table th, .an-table-view th { font-size: .72rem; text-transform: uppercase; letter-spacing: .05em; color: #64748b; background: #f8fafc; }
  .an-table td:nth-child(n+2):not(:nth-child(2)), .an-table td { font-variant-numeric: tabular-nums; }
  .an-table a { color: #1d4ed8; font-weight: 600; text-decoration: none; } .an-table a:hover { text-decoration: underline; }
  .an-table-view { margin-top: 10px; } .an-table-view summary { cursor: pointer; color: #2563eb; font-weight: 600; font-size: .85rem; }
  .an-table-view table { margin-top: 8px; }
  .an-mini { display: flex; gap: 14px; align-items: flex-start; padding: 14px 0; border-bottom: 1px solid #f1f5f9; color: #475569; line-height: 1.5; }
  .an-mini:last-child { border-bottom: none; } .an-mini strong { color: #0f172a; font-size: 1.15rem; } .an-mini span { font-size: .8rem; color: #94a3b8; }
  .an-mini svg { color: #2563eb; flex-shrink: 0; margin-top: 3px; }

  @media (max-width: 900px) { .an-page { grid-template-columns: minmax(0, 1fr); } .an-triple { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 480px) { .an-head h1 { font-size: 1.5rem; } .an-filters > * { flex: 1 1 100%; } .an-card { padding: 16px; } }
`;
