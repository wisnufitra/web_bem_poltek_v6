// Komponen kecil untuk ProfilOrganisasiAdmin.jsx: bagian yang bisa dilipat, kolom berlabel, tombol ikon, pemilih gambar, alat baris daftar.
import React, { useId } from 'react';
import { ChevronDown, ArrowUp, ArrowDown, Trash2, UploadCloud, Loader2, Image as ImageIcon } from 'lucide-react';

export const Section = ({ id, icon, title, count, errorCount, open, onToggle, hint, children }) => (
    <section className="po-sec" id={`po-sec-${id}`} aria-labelledby={`po-sec-h-${id}`}>
        <h2 style={{ margin: 0 }} id={`po-sec-h-${id}`}>
            <button type="button" className="po-sec-toggle" aria-expanded={open} aria-controls={`po-sec-body-${id}`} onClick={() => onToggle(id)}>
                <span className="po-sec-ico" aria-hidden="true">{icon}</span>
                <span className="po-sec-name">{title}</span>
                {errorCount > 0 && <span className="po-sec-err">{errorCount} galat</span>}
                {count !== undefined && count !== null && <span className="po-sec-count">{count}</span>}
                <ChevronDown size={20} className="po-chev" data-open={open ? 'true' : 'false'} aria-hidden="true" />
            </button>
        </h2>
        <div className="po-sec-body" id={`po-sec-body-${id}`} hidden={!open}>
            {hint && <p className="po-sec-hint">{hint}</p>}
            {children}
        </div>
    </section>
);

// Kolom berlabel: teks bantuan, penghitung karakter, dan pesan galat dihubungkan lewat aria-describedby. `children` menerima props input.
export const Field = ({ label, hint, error, value, max, wide, children }) => {
    const uid = useId();
    const inputId = `po-f-${uid}`;
    const descId = `po-d-${uid}`;
    const len = typeof value === 'string' ? value.length : 0;
    const describedBy = [hint ? `${descId}-h` : '', error ? `${descId}-e` : ''].filter(Boolean).join(' ') || undefined;
    return (
        <div className={`po-field${wide ? ' po-grid-wide' : ''}`}>
            <div className="po-label-row">
                <label className="po-label" htmlFor={inputId}>{label}</label>
                {max ? <span className="po-count" data-near={len > max * 0.9 ? 'true' : 'false'} aria-hidden="true">{len}/{max}</span> : null}
            </div>
            {children({ id: inputId, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': describedBy, className: 'po-input', maxLength: max || undefined })}
            {hint && <p className="po-help" id={`${descId}-h`}>{hint}</p>}
            {error && <p className="po-error" id={`${descId}-e`} role="alert">{error}</p>}
        </div>
    );
};

export const IconBtn = ({ label, onClick, disabled, danger, children }) => (
    <button type="button" className={`po-icon${danger ? ' po-icon-danger' : ''}`} onClick={onClick} disabled={disabled} aria-label={label} title={label}>{children}</button>
);

// Alat satu baris daftar: naik, turun, hapus.
export const RowTools = ({ index, total, onMove, onRemove, what }) => (
    <div className="po-item-tools">
        <IconBtn label={`Naikkan ${what} ${index + 1}`} onClick={() => onMove(index, -1)} disabled={index === 0}><ArrowUp size={18} /></IconBtn>
        <IconBtn label={`Turunkan ${what} ${index + 1}`} onClick={() => onMove(index, 1)} disabled={index === total - 1}><ArrowDown size={18} /></IconBtn>
        <IconBtn label={`Hapus ${what} ${index + 1}`} onClick={() => onRemove(index)} danger><Trash2 size={18} /></IconBtn>
    </div>
);

// Gambar tunggal (logo/banner): pratinjau, unggah (diubah ukurannya lalu ke Drive), atau tempel URL.
export const ImageField = ({ label, shape, value, error, busy, onUrl, onFile, hint }) => {
    const uid = useId();
    return (
        <div className="po-img-field">
            <div className="po-label-row"><span className="po-label" id={`po-i-${uid}`}>{label}</span></div>
            <div className="po-img-row" role="group" aria-labelledby={`po-i-${uid}`}>
                <div className="po-img-prev" data-shape={shape}>
                    {value ? <img src={value} alt={`Pratinjau ${label.toLowerCase()}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" /> : <ImageIcon size={32} aria-hidden="true" />}
                </div>
                <div className="po-img-ctl">
                    <label className="po-btn" style={{ position: 'relative' }} aria-disabled={busy ? 'true' : undefined}>
                        {busy ? <Loader2 size={18} className="po-spin" aria-hidden="true" /> : <UploadCloud size={18} aria-hidden="true" />}
                        {busy ? 'Mengunggah...' : 'Unggah gambar'}
                        <input className="po-file" type="file" accept="image/*" disabled={busy} aria-label={`Unggah ${label.toLowerCase()}`}
                            onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} />
                    </label>
                    <div className="po-field" style={{ marginTop: 10 }}>
                        <input className="po-input" type="url" inputMode="url" placeholder="atau tempel tautan gambar https://..." aria-label={`Tautan ${label.toLowerCase()}`}
                            value={value} maxLength={700} aria-invalid={error ? 'true' : undefined} onChange={(e) => onUrl(e.target.value)} />
                    </div>
                    {hint && <p className="po-help">{hint}</p>}
                    {error && <p className="po-error" role="alert">{error}</p>}
                    {value && <button type="button" className="po-btn po-btn-danger" onClick={() => onUrl('')}><Trash2 size={16} aria-hidden="true" /> Hapus gambar</button>}
                </div>
            </div>
        </div>
    );
};
