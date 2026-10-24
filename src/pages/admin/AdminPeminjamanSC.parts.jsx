// Komponen pendukung untuk AdminPeminjamanSC.js (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { useState, useEffect, useCallback } from 'react';
import { Save, X } from 'lucide-react';

// --- Komponen Modal untuk Pratinjau Foto ---
export const PhotoViewerModal = ({ isOpen, onClose, photoData, title }) => {
    if (!isOpen) return null;
    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content photo-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button aria-label="Tutup" onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body photo-body">
                    {photoData ? <img loading="lazy" decoding="async" src={photoData} alt={title} /> : <p>Foto tidak tersedia.</p>}
                </div>
            </div>
        </div>
    );
};

// --- Komponen Modal Editor Field ---
export const FieldEditorModal = ({ isOpen, onClose, onSave, fieldData, setFieldData, isEditing }) => {
    if (!isOpen) return null;
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (name === 'id') setFieldData(prev => ({ ...prev, id: value.replace(/\s/g, '') }));
        else setFieldData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };
    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{isEditing ? 'Ubah Isian Formulir' : 'Tambah Isian Formulir Baru'}</h2>
                    <button aria-label="Tutup" onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label>ID Field (unik, tanpa spasi)</label>
                        <input maxLength={300} type="text" name="id" value={fieldData.id || ''} onChange={handleChange} disabled={isEditing} className="admin-input" />
                        {isEditing && <small className="input-hint">ID tidak dapat diubah setelah dibuat.</small>}
                    </div>
                    <div className="form-group">
                        <label>Label Tampilan</label>
                        <input maxLength={300} type="text" name="label" value={fieldData.label || ''} onChange={handleChange} className="admin-input" />
                    </div>
                    <div className="form-group">
                        <label>Tipe Input</label>
                        <select name="type" value={fieldData.type || 'text'} onChange={handleChange} className="admin-input">
                            <option value="text">Teks Singkat</option>
                            <option value="textarea">Teks Panjang</option>
                            <option value="date">Tanggal</option>
                            <option value="time">Waktu</option>
                            <option value="select">Pilihan (Dropdown)</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Placeholder (opsional)</label>
                        <input maxLength={300} type="text" name="placeholder" value={fieldData.placeholder || ''} onChange={handleChange} className="admin-input" />
                    </div>
                    <div className="form-group-checkbox">
                        <input type="checkbox" name="required" id="required-check" checked={fieldData.required || false} onChange={handleChange} />
                        <label htmlFor="required-check">Wajib diisi?</label>
                    </div>
                </div>
                <div className="modal-footer">
                    <button onClick={onClose} className="btn-admin-secondary">Batal</button>
                    <button onClick={onSave} className="btn-admin-primary"><Save size={16}/> Simpan</button>
                </div>
            </div>
        </div>
    );
};

// --- Komponen Modal untuk Mengedit Peminjaman ---
export const BookingEditorModal = ({ isOpen, onClose, bookingData, onSave, locations, formFields }) => {
    const [localData, setLocalData] = useState(null);

    useEffect(() => { setLocalData(bookingData); }, [bookingData]);

    const handleChange = useCallback((e) => setLocalData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);

    const renderFormField = useCallback((field) => {
        const commonProps = { id: field.id, name: field.id, value: localData[field.id] || '', onChange: handleChange, required: field.required, placeholder: field.placeholder || '', className: 'admin-input' };
        switch (field.type) {
            case 'text': return <input type="text" {...commonProps} />;
            case 'textarea': return <textarea rows="3" {...commonProps}></textarea>;
            case 'date': return <input type="date" {...commonProps} />;
            case 'time': return <input type="time" {...commonProps} />;
            case 'select': return (
                <select {...commonProps}>
                    <option value="" disabled>-- Pilih Lokasi --</option>
                    {locations.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
            );
            default: return null;
        }
    }, [localData, locations, handleChange]);

    if (!isOpen || !localData) return null;

    return (
        <div className="admin-sc-modal-overlay" onClick={onClose}>
            <div className="admin-sc-modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Ubah Detail #{localData.ticketCode}</h2>
                    <button aria-label="Tutup" onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="modal-body">
                    {formFields.map(field => (
                        <div key={field.id} className="form-group">
                            <label htmlFor={field.id}>{field.label}</label>
                            {renderFormField(field)}
                        </div>
                    ))}
                </div>
                <div className="modal-footer">
                    <button onClick={onClose} className="btn-admin-secondary">Batal</button>
                    <button onClick={() => onSave(localData)} className="btn-admin-primary"><Save size={16}/> Simpan</button>
                </div>
            </div>
        </div>
    );
};
