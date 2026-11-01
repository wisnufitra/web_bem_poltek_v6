// src/components/layanan-berkas/FormPengajuan.js
import React, { useState, useEffect, useRef } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { useNavigate } from 'react-router-dom';
import { db } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { logActivity } from '../../utils/logActivity';
import { isSafeUrl } from '../../utils/isSafeUrl';
import { reportSnapshotError } from '../../utils/snapshotError';
import { notify } from '../../utils/notify';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../common/InlineCss';
import { INLINE_CSS_1 } from './FormPengajuan.styles';

// Generator ticketId. PERBAIKAN KEAMANAN: format lama (`BEM-tahun-5digit-terakhir-timestamp`)
// cuma punya ~100.000 kemungkinan per tahun dan berbasis waktu submit (mudah ditebak/diarahkan
// kalau timestamp submit kira-kira diketahui). Sekarang memakai akhiran acak alfanumerik dari
// crypto.getRandomValues (bukan Math.random) sepanjang 8 karakter tanpa huruf/angka yang mudah
// tertukar (0/O, 1/I), supaya tiketId (yang jadi ID dokumen publik yang bisa di-"get" siapa saja
// yang tahu ID-nya) tidak mudah ditebak lewat brute-force, tapi tetap pendek & mudah diketik ulang.
const TICKET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 karakter (256 % 32 === 0 -> tanpa bias)
const generateTicketId = () => {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    let random = '';
    for (let i = 0; i < bytes.length; i++) random += TICKET_ALPHABET[bytes[i] % TICKET_ALPHABET.length];
    return `BEM-${new Date().getFullYear()}-${random}`;
};

// Komponen Canggih untuk Upload File Hibrida
const HybridFileUploader = ({ field, value, onUpload, onLinkChange }) => {
    const { t } = useI18n();
    const [uploadMethod, setUploadMethod] = useState('upload');
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const inputRef = useRef(null);

    // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya cuma cek ukuran file, tipe file apa
    // saja diterima lalu di-base64-kan. Samakan dengan whitelist tipe file yang sudah dipakai
    // di src/pages/admin/activity/PengajuanSurat.jsx (PDF/Word/Excel/PPT) supaya konsisten
    // dengan formulir surat-menyurat lain di situs ini.
    const ALLOWED_FILE_TYPES = [
        'application/pdf',
        'application/msword', // .doc
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
        'application/vnd.ms-excel', // .xls
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-powerpoint', // .ppt
        'application/vnd.openxmlformats-officedocument.presentationml.presentation' // .pptx
    ];

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            if (!ALLOWED_FILE_TYPES.includes(selectedFile.type)) {
                notify(t('berkas.fileTypeNotSupported'));
                e.target.value = '';
                return;
            }
            if (selectedFile.size > 5 * 1024 * 1024) {
                notify(t('berkas.fileTooLarge'));
                e.target.value = '';
                return;
            }
            setFile(selectedFile);
            handleUpload(selectedFile);
        }
    };

    const handleUpload = (fileToUpload) => {
        if (!fileToUpload) return;
        setUploading(true);
        const reader = new FileReader();
        reader.readAsDataURL(fileToUpload);
        reader.onload = () => {
            const fileDataString = `${reader.result};name=${fileToUpload.name}`;
            onUpload(field.fieldName, fileDataString);
            setUploading(false);
        };
        reader.onerror = (error) => {
            console.error("Error saat membaca file:", error);
            setUploading(false);
            notify(t('berkas.fileReadFailed'));
        };
    };

    const toggleContainerStyle = { display: 'flex', border: '1px solid #ccc', borderRadius: '6px', overflow: 'hidden', marginBottom: '15px' };
    const toggleButtonStyle = (isActive) => ({ flex: 1, padding: '10px', border: 'none', background: isActive ? '#00092f' : '#f0f2f5', color: isActive ? 'white' : '#333', cursor: 'pointer', fontWeight: 'bold', transition: 'background 0.2s', minHeight: '44px' });
    const uploadButtonStyle = { padding: '10px 16px', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer', backgroundColor: '#f9f9f9', minHeight: '44px' };
    const fileInfoStyle = { display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', backgroundColor: '#f0f2f5', padding: '10px', borderRadius: '6px', overflowWrap: 'anywhere' };
    const inputStyle = { width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box' };
    const helperTextStyle = { fontSize: '12px', color: '#666', marginTop: '5px', lineHeight: '1.5' };

    return (
        <div style={{ marginTop: '10px' }}>
            <div style={toggleContainerStyle}>
                <button type="button" aria-pressed={uploadMethod === 'upload'} onClick={() => setUploadMethod('upload')} style={toggleButtonStyle(uploadMethod === 'upload')}>{t('berkas.uploadFile')}</button>
                <button type="button" aria-pressed={uploadMethod === 'link'} onClick={() => setUploadMethod('link')} style={toggleButtonStyle(uploadMethod === 'link')}>{t('berkas.useLink')}</button>
            </div>
            {uploadMethod === 'upload' ? (
                <>
                    <input type="file" ref={inputRef} style={{ display: 'none' }} onChange={handleFileChange} aria-label={field.label} />
                    <button type="button" onClick={() => inputRef.current.click()} style={uploadButtonStyle} disabled={uploading}>{uploading ? t('berkas.processing') : t('berkas.chooseFile')}</button>
                    <p style={helperTextStyle}>{t('berkas.fileHint')}</p>
                    {file && <div style={fileInfoStyle}><span><span aria-hidden="true">📄</span> {file.name}</span></div>}
                </>
            ) : (
                <>
                    <input maxLength={500} name={field.fieldName} aria-label={field.label} value={(value && value.startsWith('data:')) ? '' : value || ''} onChange={onLinkChange} placeholder={t('berkas.linkPlaceholder')} style={inputStyle} />
                    <p style={helperTextStyle}>{t('berkas.linkHint')}</p>
                    {/* PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): peringatan langsung
                        saat mengetik tautan yang tidak aman (bukan http/https, mis. skema
                        `javascript:`). Ini hanya umpan balik visual -- gerbang penolakan yang
                        sebenarnya ada di validateStep()/handleSubmit di FormPengajuan supaya
                        pengajuan dengan tautan berbahaya benar-benar tidak bisa dikirim/disimpan. */}
                    {value && !value.startsWith('data:') && !isSafeUrl(value) && (
                        <p role="alert" style={{ fontSize: '12px', color: '#d32f2f', marginTop: '5px' }}>
                            {t('berkas.linkInvalid')}
                        </p>
                    )}
                </>
            )}
        </div>
    );
};


const FormPengajuan = () => {
    const { t } = useI18n();
    const [step, setStep] = useState(1);
    const [formFields, setFormFields] = useState([]);
    const [formData, setFormData] = useState({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [error, setError] = useState('');
    const [submittedTicket, setSubmittedTicket] = useState(null);
    const navigate = useNavigate();
    // PERBAIKAN (audit menyeluruh 2026-07-30): setLoading(true) baru berlaku setelah re-render,
    // jadi dua klik cepat (atau double-tap) sebelum re-render pertama bisa sama-sama lolos
    // validasi dan sama-sama lanjut upload+setDoc, menghasilkan tiket duplikat. Ref dicek
    // SECARA SINKRON di awal handleSubmit, sebelum kerja async/update state apa pun.
    const submittingRef = useRef(false);
    const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxqOBupHLikJrsh8WiE8MdXGBFSKlnLyd2rJvLLMBjwwJo5VJUvE3WJcNwc3eIwC-396Q/exec";

    useEffect(() => {
        const q = query(collection(db, "submissionFormFields"), orderBy("position", "asc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fields = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setFormFields(fields);
            const initialData = {};
            fields.forEach(field => { initialData[field.fieldName] = field.defaultValue || ''; });
            // Gabungkan, bukan timpa: bila admin mengubah konfigurasi formulir saat pengguna sedang mengisi, isiannya tidak hilang.
            setFormData(prev => ({ ...initialData, ...prev }));
            setLoadError(false);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/FormPengajuan'); setLoadError(true); setLoading(false); });
        return () => unsubscribe();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleUpload = (fieldName, fileDataString) => {
        setFormData(prev => ({ ...prev, [fieldName]: fileDataString }));
    };

    const validateStep = (currentStep) => {
        for (const field of formFields) {
            if (field.step === currentStep && field.required && !String(formData[field.fieldName] ?? '').trim()) {
                setError(t('berkas.errFillField', { label: field.label }));
                return false;
            }
            // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): tolak pengajuan kalau
            // kolom bertipe 'file' diisi lewat mode "Gunakan Tautan" dengan nilai yang bukan
            // URL http/https (mis. payload `javascript:...`). Nilai hasil unggah file asli
            // selalu berformat `data:...;name=...` sehingga tidak kena cek ini. Ini adalah
            // gerbang penolakan sesungguhnya -- bukan sekadar disembunyikan secara kosmetik --
            // supaya nilai berbahaya tidak pernah sampai tersimpan ke Firestore.
            if (field.step === currentStep && field.type === 'file') {
                const val = formData[field.fieldName];
                if (typeof val === 'string' && val && !val.startsWith('data:') && !isSafeUrl(val)) {
                    setError(t('berkas.errInvalidLink', { label: field.label }));
                    return false;
                }
            }
        }
        setError('');
        return true;
    };

    const nextStep = () => { if (validateStep(step)) setStep(prev => prev + 1); };
    const prevStep = () => { setError(''); setStep(prev => prev - 1); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submittingRef.current) return;
        submittingRef.current = true;
        if (!validateStep(1) || !validateStep(2)) {
            setError(t('berkas.errCheckAll'));
            submittingRef.current = false;
            return;
        }
        setLoading(true);

        try {
            // 1. Kirim ke Apps Script dan tunggu respons
            const response = await fetch(SCRIPT_URL, {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            if (!response.ok) throw new Error(t('berkas.errServerConnect'));

            const result = await response.json();
            if (result.status !== 'success') throw new Error(result.message || t('berkas.errBackend'));

            const finalData = result.data; // Data bersih dengan link G-Drive yang benar

            // 2. Simpan data final ke Firestore
            // ID dokumen = ticketId (bukan lagi auto-id) supaya publik bisa "get by known ID"
            // untuk lacak status (lihat firestore.rules: allow get: if true; allow list: hanya admin).
            // setDoc di sini otomatis dievaluasi sebagai `create` oleh Firestore rules selama
            // dokumen dengan ID ini belum ada -- kalau (sangat jarang) ticketId bertabrakan
            // dengan dokumen yang sudah ada, Firestore akan memperlakukannya sebagai `update`
            // yang ditolak untuk publik (allow update: if isAdmin()), jadi tidak ada risiko
            // menimpa data pengajuan orang lain.
            const ticketId = generateTicketId();
            const submissionData = {
                ticketId,
                ...finalData,
                currentStatus: 'Diajukan',
                verifiers: { sekjend: { status: "menunggu", updatedAt: null, catatan: "" }, kemendagri: { status: "menunggu", updatedAt: null, catatan: "" }, kemenkeu: { status: "menunggu", updatedAt: null, catatan: "" }, banggar: { status: "menunggu", updatedAt: null, catatan: "" } },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };
            await setDoc(doc(db, "submissions", ticketId), submissionData);
            await logActivity(`Mengajukan berkas baru: "${finalData.namaKegiatan}" (Tiket: ${ticketId})`);
            setSubmittedTicket(ticketId);

        } catch (err) {
            console.error("Gagal saat submit:", err);
            setError(t('berkas.errSubmit', { message: err.message }));
        } finally {
            setLoading(false);
            submittingRef.current = false;
        }
    };

    const copyTicket = () => {
        if (!navigator.clipboard || !navigator.clipboard.writeText) { notify(t('berkas.copyUnsupported', { id: submittedTicket })); return; }
        navigator.clipboard.writeText(submittedTicket).then(() => notify(t('berkas.copied'))).catch(() => notify(t('berkas.copyFailed', { id: submittedTicket })));
    };

    const renderField = (field) => {
        const value = formData[field.fieldName] || '';
        const commonProps = { id: `fp-${field.fieldName}`, name: field.fieldName, value, onChange: handleChange, style: { width: '100%', padding: '12px', marginTop: '10px', borderRadius: '6px', border: '1px solid #ccc', boxSizing: 'border-box', fontSize: '15px' }, placeholder: field.placeholder, required: field.required };
        switch (field.type) {
            case 'select':
                return (
                    <select {...commonProps}>
                        <option value="" disabled>{field.placeholder || t('berkas.selectOption')}</option>
                        {field.options && field.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                );
            case 'file':
                return <HybridFileUploader field={field} value={value} onUpload={handleUpload} onLinkChange={handleChange} />;
            default:
                return <input type={field.type} {...commonProps} />;
        }
    };

    // --- Styles ---
    const formContainerStyle = { maxWidth: '750px', margin: '24px auto', padding: '0 12px', boxSizing: 'border-box' };
    const formHeaderStyle = { backgroundColor: 'white', padding: '20px', borderTopLeftRadius: '12px', borderTopRightRadius: '12px', borderTop: '10px solid #00092f' };
    const questionCardStyle = { backgroundColor: 'white', padding: '20px', borderRadius: '12px', marginBottom: '15px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' };
    const buttonStyle = { padding: '12px 22px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px', minHeight: '44px' };
    const progressBarStyle = { display: 'flex', justifyContent: 'space-between', marginBottom: '30px', position: 'relative' };
    const progressBarStepStyle = (isActive) => ({ backgroundColor: isActive ? '#00092f' : '#ccc', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1, fontWeight: 'bold', transition: 'background-color 0.3s' });
    const progressBarLineStyle = { position: 'absolute', height: '2px', backgroundColor: '#ccc', zIndex: 0 };

    if (loading && formFields.length === 0) return <p role="status" style={{textAlign: 'center', marginTop: '50px'}}>{t('berkas.loadingForm')}</p>;

    if (submittedTicket) return (
        <div style={{ ...formContainerStyle, width: 'calc(100% - 24px)', textAlign: 'center', padding: '40px 20px', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}>
            <span style={{ fontSize: '64px' }} aria-hidden="true">✅</span>
            <h2 style={{ color: '#00092f' }}>{t('berkas.successTitle')}</h2>
            <p>{t('berkas.successDesc')}</p>
            <div style={{ backgroundColor: '#e3f2fd', padding: '20px', borderRadius: '8px', margin: '20px 0', border: '1px solid #bde0fe' }}>
                <p style={{ margin: 0 }}>{t('berkas.yourTicket')}</p>
                <h3 style={{ margin: '5px 0', fontSize: '24px', color: '#00092f', overflowWrap: 'anywhere' }}>{submittedTicket}</h3>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" onClick={copyTicket} style={{ ...buttonStyle, backgroundColor: '#fff', color: '#00092f', border: '1px solid #00092f' }}>{t('berkas.copyTicket')}</button>
                <button type="button" onClick={() => navigate('/layanan/berkaskm/lacak', { state: { ticketId: submittedTicket } })} style={buttonStyle}>{t('berkas.trackNow')}</button>
            </div>
        </div>
    );

    if (loadError || formFields.length === 0) return (
        <div style={{ ...formContainerStyle, width: 'calc(100% - 24px)', textAlign: 'center', padding: '40px 20px', backgroundColor: 'white', borderRadius: '12px' }} role="alert">
            <h2 style={{ color: '#00092f' }}>{loadError ? t('berkas.formErrorTitle') : t('berkas.formEmptyTitle')}</h2>
            <p>{loadError ? t('berkas.formErrorDesc') : t('berkas.formEmptyDesc')}</p>
        </div>
    );

    return (
        <div style={formContainerStyle}>
            <InlineCss css={INLINE_CSS_1} />
            <div style={formHeaderStyle}><h2 style={{ margin: 0 }}>{t('berkas.formTitle')}</h2></div>
            <div style={{ backgroundColor: 'white', padding: '20px', borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
                <div style={progressBarStyle} role="img" aria-label={t('berkas.stepAria', { n: step })}>
                    <div className="fp-progress-line" style={progressBarLineStyle}></div>
                    <div className="fp-progress-step" style={progressBarStepStyle(step >= 1)}>1</div>
                    <div className="fp-progress-step" style={progressBarStepStyle(step >= 2)}>2</div>
                    <div className="fp-progress-step" style={progressBarStepStyle(step >= 3)}>3</div>
                </div>
                {error && <p role="alert" style={{ color: 'red', fontSize: '14px', textAlign: 'center', marginBottom: '15px' }}>{error}</p>}

                {step === 1 && (
                    <div>
                        <h3 style={{color: '#00092f'}}>{t('berkas.stepBasic')}</h3>
                        {formFields.filter(f => f.step === 1).map(field => (
                            <div key={field.fieldName} style={questionCardStyle}>
                                <label htmlFor={field.type === 'file' ? undefined : `fp-${field.fieldName}`} style={{fontWeight: '600'}}>{field.label} {field.required && '*'}</label>
                                {renderField(field)}
                            </div>
                        ))}
                    </div>
                )}
                {step === 2 && (
                     <div>
                        <h3 style={{color: '#00092f'}}>{t('berkas.stepFiles')}</h3>
                        {formFields.filter(f => f.step === 2).map(field => (
                            <div key={field.fieldName} style={questionCardStyle}>
                                <label htmlFor={field.type === 'file' ? undefined : `fp-${field.fieldName}`} style={{fontWeight: '600'}}>{field.label} {field.required && '*'}</label>
                                {renderField(field)}
                            </div>
                        ))}
                    </div>
                )}
                {step === 3 && (
                    <div>
                        <h3 style={{color: '#00092f'}}>{t('berkas.stepConfirm')}</h3>
                        <div style={{...questionCardStyle, lineHeight: '1.8'}}>
                            <p>{t('berkas.confirmHint')}</p>
                            <hr style={{border: 'none', borderTop: '1px solid #eee', margin: '15px 0'}} />
                            {formFields.filter(f => formData[f.fieldName]).map(field => {
                                const value = formData[field.fieldName];
                                let displayName = value;
                                if (typeof value === 'string' && value.startsWith('data:')) {
                                    displayName = t('berkas.fileUploaded', { name: value.split(';name=')[1] || 'file' });
                                } else if (typeof value === 'string' && isSafeUrl(value)) {
                                    displayName = <a href={safeHref(value)} target="_blank" rel="noopener noreferrer" style={{color: '#00092f'}}>{value}</a>;
                                }
                                return (
                                    <div key={field.fieldName} className="fp-confirm-row" style={{padding: '8px 0', display: 'grid'}}>
                                        <strong style={{color: '#333'}}>{field.label}:</strong>
                                        <span style={{color: '#555'}}>{displayName}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    {step > 1 ? <button type="button" onClick={prevStep} style={{...buttonStyle, backgroundColor: '#6c757d'}}>{t('berkas.back')}</button> : <div></div>}
                    {step < 3 && <button type="button" onClick={nextStep} style={buttonStyle}>{t('berkas.next')}</button>}
                    {step === 3 && <button type="button" onClick={handleSubmit} style={buttonStyle} disabled={loading}>{loading ? t('berkas.sending') : t('berkas.submit')}</button>}
                </div>
            </div>
        </div>
    );
};

export default FormPengajuan;
