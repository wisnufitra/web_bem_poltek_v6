// src/components/layanan-berkas/LacakStatus.js
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { safeHref } from '../../utils/safeUrl';
import { db } from '../../firebase/firebaseConfig';
import { collection, query, getDoc, doc, onSnapshot, orderBy } from "firebase/firestore";
import { isSafeUrl } from '../../utils/isSafeUrl';
import { reportSnapshotError } from '../../utils/snapshotError';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../common/InlineCss';
import { INLINE_CSS_1 } from './LacakStatus.styles';

// Nilai status di basis data tetap bahasa Indonesia; hanya tampilannya yang mengikuti bahasa halaman.
const VERIFIER_STATUS_KEYS = { menunggu: 'berkas.vsPending', diverifikasi: 'berkas.vsVerified', revisi: 'berkas.vsRevision' };
const CURRENT_STATUS_KEYS = {
    'Diajukan': 'berkas.csSubmitted',
    'Dalam Proses Verifikasi': 'berkas.csVerifying',
    'Revisi Diperlukan': 'berkas.csRevision',
    'Disetujui': 'berkas.csApproved',
    'Selesai': 'berkas.csDone',
};

/**
 * Komponen untuk halaman "SI-LAKAS" dengan tampilan timeline visual yang disempurnakan.
 */
const LacakStatus = () => {
    const { t, formatDate } = useI18n();
    const location = useLocation();
    // Setelah mengajukan, nomor tiket dibawa ke sini lewat state router agar tidak perlu diketik ulang.
    const [ticketId, setTicketId] = useState((location.state && location.state.ticketId) || '');
    const [submission, setSubmission] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [formFields, setFormFields] = useState([]);

    // Data untuk mempercantik timeline, termasuk ikon untuk setiap tahap.
    const verifierDetails = {
        sekjend: { nameKey: 'berkas.vSekjend', icon: '🗃️' },
        kemendagri: { nameKey: 'berkas.vKemendagri', icon: '🏛️' },
        kemenkeu: { nameKey: 'berkas.vKemenkeu', icon: '💰' },
        banggar: { nameKey: 'berkas.vBanggar', icon: '⚖️' },
        final: { nameKey: 'berkas.vFinal', icon: '🎉' } // Tahap baru
    };

    // Mengambil konfigurasi form untuk mencocokkan fieldName dengan label
    useEffect(() => {
        const q = query(collection(db, "submissionFormFields"), orderBy("position", "asc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setFormFields(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/LacakStatus'); });
        return () => unsubscribe();
    }, []);

    // Fungsi untuk mencari data di Firestore berdasarkan nomor tiket
    const handleSearch = async (e) => {
        e.preventDefault();
        if (!ticketId.trim()) return;

        setLoading(true);
        setError('');
        setSubmission(null);

        try {
            // Dokumen `submissions` sekarang memakai ID = ticketId (bukan lagi auto-id),
            // jadi pelacakan publik memakai getDoc by ID (single-document get, sesuai
            // firestore.rules: allow get: if true) -- bukan query/where + getDocs (list),
            // yang sejak rule diperbarui hanya diizinkan untuk admin.
            // Normalisasi input (trim + uppercase) supaya konsisten dengan format ticketId
            // yang selalu disimpan huruf besar (lihat generateTicketId() di FormPengajuan.js).
            const normalizedTicketId = ticketId.trim().toUpperCase();
            const docSnap = await getDoc(doc(db, "submissions", normalizedTicketId));

            if (!docSnap.exists()) {
                setError(t('berkas.trackNotFound'));
            } else {
                setSubmission({ id: docSnap.id, ...docSnap.data() });
            }
        } catch (err) {
            console.error("Error saat mencari tiket: ", err);
            setError(t('berkas.trackError'));
        } finally {
            setLoading(false);
        }
    };

    // Fungsi untuk memformat timestamp dari Firestore
    const formatTimestamp = (timestamp) => {
        if (!timestamp?.seconds) return '-';
        return formatDate(timestamp, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) || '-';
    };

    const verifierStatusText = (s) => (VERIFIER_STATUS_KEYS[s] ? t(VERIFIER_STATUS_KEYS[s]) : s);
    const currentStatusText = (s) => (CURRENT_STATUS_KEYS[s] ? t(CURRENT_STATUS_KEYS[s]) : s);

    // --- Styles Baru untuk Tampilan yang Disempurnakan ---
    const containerStyle = { maxWidth: '800px', margin: '40px auto', padding: '20px' };
    const cardStyle = { backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.07)' };

    // Styles untuk timeline visual
    const timelineContainerStyle = { position: 'relative', paddingLeft: '40px', marginTop: '20px' };
    const timelineLineStyle = { position: 'absolute', left: '14px', top: 0, bottom: 0, width: '4px', backgroundColor: '#e0e0e0', borderRadius: '2px' };
    const timelineItemStyle = { position: 'relative', marginBottom: '20px' };
    const timelineIconStyle = (status) => {
        const colors = { menunggu: '#ccc', diverifikasi: '#4CAF50', revisi: '#ff9800', disetujui: '#1e88e5', selesai: '#607d8b' };
        return {
            // left -40px = tepi kiri wadah timeline, sehingga pusat ikon (32px) sejajar dengan garis vertikal
            position: 'absolute', left: '-40px', top: '50%', transform: 'translateY(-50%)',
            width: '32px', height: '32px', borderRadius: '50%',
            backgroundColor: colors[status] || '#ccc',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '16px', color: 'white',
            border: '3px solid #f0f2f5' // Warna latar belakang utama
        };
    };
    const timelineContentStyle = { padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' };

    const statusLabelStyle = (status) => {
        const colors = { menunggu: { bg: '#e0e0e0', text: '#333' }, diverifikasi: { bg: '#4CAF50', text: 'white' }, revisi: { bg: '#ff9800', text: 'white' }, diajukan: { bg: '#2196F3', text: 'white' }, 'revisidiperlukan': {bg: '#ff9800', text: 'white'}, disetujui: {bg: '#4CAF50', text: 'white'}, selesai: {bg: '#607d8b', text: 'white'} };
        const s = status ? status.toLowerCase().replace(/\s/g, '') : 'menunggu';
        const color = colors[s] || colors.menunggu;
        return { backgroundColor: color.bg, color: color.text, padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', textTransform: 'capitalize' };
    };

    const lampiran = submission ? formFields.filter(field => field.type === 'file' && submission[field.fieldName]) : [];

    return (
        <div style={containerStyle}>
            <InlineCss css={INLINE_CSS_1} />
            <div className="ls-card" style={cardStyle}>
                <h2 style={{ textAlign: 'center', color: '#00092f', marginTop: 0 }}>{t('berkas.trackTitle')}</h2>
                <p style={{textAlign: 'center', color: '#666', marginBottom: '30px'}}>{t('berkas.trackDesc')}</p>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
                    <input maxLength={300} type="text" value={ticketId} onChange={(e) => setTicketId(e.target.value)} aria-label={t('berkas.trackInputLabel')} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={t('berkas.trackPlaceholder')} style={{ flexGrow: 1, minWidth: '150px', padding: '12px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '15px', minHeight: '44px', boxSizing: 'border-box' }} />
                    <button type="submit" style={{ padding: '12px 22px', backgroundColor: '#00092f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', minHeight: '44px' }} disabled={loading}>{loading ? t('berkas.trackSearching') : t('berkas.trackButton')}</button>
                </form>
            </div>

            {error && <p role="alert" style={{ color: 'red', textAlign: 'center', marginTop: '20px' }}>{error}</p>}

            {submission && (
                <div className="ls-card" style={{ ...cardStyle, marginTop: '30px' }}>
                    <h3 style={{ color: '#00092f', borderBottom: '1px solid #eee', paddingBottom: '10px', overflowWrap: 'anywhere' }}>{t('berkas.detailTicket', { id: submission.ticketId })}</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: '15px 25px', marginBottom: '25px', fontSize: '15px' }}>
                        <div><strong>{t('berkas.organizer')}</strong><p style={{ margin: '5px 0 0', color: '#555', overflowWrap: 'anywhere' }}>{submission.penyelenggara}</p></div>
                        <div><strong>{t('berkas.activityName')}</strong><p style={{ margin: '5px 0 0', color: '#555', overflowWrap: 'anywhere' }}>{submission.namaKegiatan}</p></div>
                        <div><strong>{t('berkas.submittedOn')}</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{formatTimestamp(submission.createdAt)}</p></div>
                        <div><strong>{t('berkas.currentStatus')}</strong><p style={{ margin: '5px 0 0' }}><span style={{...statusLabelStyle(submission.currentStatus), padding: '6px 12px'}}>{currentStatusText(submission.currentStatus)}</span></p></div>
                    </div>

                    <h4 style={{color: '#00092f', borderBottom: '1px solid #eee', paddingBottom: '10px', marginTop: '30px'}}>{t('berkas.progressTitle')}</h4>
                    <div style={timelineContainerStyle}>
                        <div style={timelineLineStyle}></div>
                        {submission.verifiers && Object.entries(submission.verifiers).map(([key, value]) => (
                            <div key={key} style={timelineItemStyle}>
                                <div style={timelineIconStyle(value.status)} aria-hidden="true">{verifierDetails[key] ? verifierDetails[key].icon : '❓'}</div>
                                <div style={timelineContentStyle}>
                                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
                                        <strong style={{ textTransform: 'capitalize' }}>{verifierDetails[key] ? t(verifierDetails[key].nameKey) : key}</strong>
                                        <span style={statusLabelStyle(value.status)}>{verifierStatusText(value.status)}</span>
                                    </div>
                                    {value.catatan && <p style={{color: '#d32f2f', fontSize: '14px', margin: '10px 0 0', backgroundColor: '#fff3f3', padding: '8px', borderRadius: '4px', overflowWrap: 'anywhere'}}><strong>{t('berkas.note')}</strong> {value.catatan}</p>}
                                </div>
                            </div>
                        ))}

                        {(submission.currentStatus === 'Disetujui' || submission.currentStatus === 'Selesai') && (
                            <div style={timelineItemStyle}>
                                <div style={timelineIconStyle(submission.currentStatus.toLowerCase())} aria-hidden="true">{verifierDetails.final.icon}</div>
                                <div style={timelineContentStyle}>
                                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
                                        <strong>{t(verifierDetails.final.nameKey)}</strong>
                                        <span style={statusLabelStyle(submission.currentStatus)}>{currentStatusText(submission.currentStatus)}</span>
                                    </div>
                                    <p style={{margin: '10px 0 0', fontSize: '14px'}}>{t('berkas.finalApprovedNote')}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {submission.currentStatus === 'Selesai' && submission.finalResponse && (
                        <>
                            <h4 style={{color: '#00092f', borderBottom: '1px solid #eee', paddingBottom: '10px', marginTop: '30px' }}>{t('berkas.finalFollowUp')}</h4>
                            <div style={{backgroundColor: '#e8f5e9', padding: '20px', borderRadius: '8px'}}>
                                {submission.finalResponse.catatan && <p style={{marginTop: 0, overflowWrap: 'anywhere'}}><strong>{t('berkas.adminNote')}</strong><br/>{submission.finalResponse.catatan}</p>}
                                {submission.finalResponse.fileUrl && (
                                    <a href={safeHref(submission.finalResponse.fileUrl)} target="_blank" rel="noopener noreferrer" style={{
                                        display: 'inline-block', padding: '12px 20px', backgroundColor: '#00796b', color: 'white',
                                        textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', marginTop: '10px'
                                    }}>
                                        {t('berkas.downloadReply')}
                                    </a>
                                )}
                            </div>
                        </>
                    )}

                    <h4 style={{color: '#00092f', borderBottom: '1px solid #eee', paddingBottom: '10px', marginTop: '30px' }}>{t('berkas.attachments')}</h4>
                    <div style={{fontSize: '14px', lineHeight: '1.8'}}>
                        {lampiran.length === 0 && <p style={{ color: '#666', margin: 0 }}>{t('berkas.noAttachments')}</p>}
                        {lampiran.map(field => {
                            const value = submission[field.fieldName];
                            return (
                                <div key={field.fieldName} className="ls-doc-row" style={{padding: '5px 0'}}>
                                    <strong className="ls-doc-label">{field.label}:</strong>
                                    {/* PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): jangan pernah
                                        render nilai submisi sebagai <a href> tanpa validasi skema -- nilai ini
                                        diketik bebas oleh pengaju anonim (mode "Gunakan Tautan") dan bisa berisi
                                        payload `javascript:...` yang tereksekusi di sesi browser peninjau saat
                                        diklik. Hanya URL http/https yang dirender sebagai tautan yang bisa diklik. */}
                                    {isSafeUrl(value) ? (
                                        <a href={safeHref(value)} target="_blank" rel="noopener noreferrer" style={{color: '#00092f', wordBreak: 'break-all'}}>{value}</a>
                                    ) : (
                                        <span style={{color: '#999', fontStyle: 'italic', wordBreak: 'break-all'}}>{value} {t('berkas.invalidLink')}</span>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default LacakStatus;
