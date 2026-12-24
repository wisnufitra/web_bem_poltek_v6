// src/components/layanan-berkas/AdminBerkas.jsx -- "Verifikasi Berkas KM": ruang kerja verifikator untuk pengajuan SI-BERKAS (/layanan/berkaskm)
import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { Link } from 'react-router-dom';
import { db } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, query, doc, updateDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { useAdmin } from '../../layouts/AdminLayout';
import { VERIFIER_LABELS, isBerkasMaster, verifierRolesFor, canAccessBerkas } from '../../utils/berkasRoles';
import { logActivity } from '../../utils/logActivity';
import { uploadToGoogleDrive } from '../../utils/driveUpload'; // Proyek ini tidak pakai Firebase Storage -- upload lewat Google Drive
import { isSafeUrl } from '../../utils/isSafeUrl';
import { reportSnapshotError } from '../../utils/snapshotError';
import { notify } from '../../utils/notify';
import InlineCss from '../common/InlineCss';

// --- PERBAIKAN: Menambahkan kembali komponen yang hilang ---
// Komponen kecil untuk mengunggah file balasan oleh admin
const FinalResponseUploader = ({ onUploadComplete }) => {
    const [uploading, setUploading] = useState(false);
    const [fileName, setFileName] = useState('');

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setUploading(true);
            try {
                const downloadURL = await uploadToGoogleDrive(selectedFile, ["Pengajuan_Berkas", "Final_Responses"]);
                onUploadComplete(downloadURL, selectedFile.name);
                setFileName(selectedFile.name);
            } catch (error) {
                console.error("Upload error:", error);
            } finally {
                setUploading(false);
            }
        }
    };
    
    if (fileName) return <p style={{color: '#4CAF50', fontWeight: 'bold'}}>✅ Berkas balasan berhasil diunggah: {fileName}</p>;
    
    return (
        <input type="file" onChange={handleFileChange} disabled={uploading} style={{width: '100%'}}/>
    );
};


const AdminBerkas = () => {
    // Profil diambil dari panel admin (AdminLayout) -- tidak lagi memuat ulang dokumen pengguna sendiri.
    const { profil: userProfile } = useAdmin();
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [catatanVerifikasi, setCatatanVerifikasi] = useState("");
    const [formFields, setFormFields] = useState([]);
    // Peran yang dipilih lewat dropdown "Verifikasi sebagai" -- dipakai baik oleh Master
    // (bisa bertindak sebagai peran apa saja) maupun akun multi-jabatan biasa (bisa
    // bertindak sebagai lebih dari satu peran verifikator, lihat myVerifierRoles di bawah).
    const [selectedVerifierRole, setSelectedVerifierRole] = useState('sekjend');

    const [searchTerm, setSearchTerm] = useState("");
    const [displayLimit, setDisplayLimit] = useState(10);
    const [statusFilter, setStatusFilter] = useState("Semua");
    const [finalResponse, setFinalResponse] = useState({ catatan: '', fileUrl: '', fileName: '' });

    const verifierRoleLabels = VERIFIER_LABELS;
    // Hanya Master dan empat peran verifikator (Sekjen/Dagri/Keuangan BEM Pusat, Banggar DPM Pusat) yang boleh membuka daftar:
    // aturan Firestore `submissions` melarang admin organisasi lain membaca daftar (berisi nama + kontak pengaju).
    const hasAccess = canAccessBerkas(userProfile);

    useEffect(() => {
        if (!hasAccess) { setLoading(false); return undefined; }
        const qSubmissions = query(collection(db, "submissions"), orderBy('createdAt', 'desc'));
        const unsubscribeSubmissions = onSnapshot(qSubmissions, (snapshot) => {
            setSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/AdminBerkas'); setLoading(false); });
        const qFields = query(collection(db, "submissionFormFields"), orderBy("position", "asc"));
        const unsubscribeFields = onSnapshot(qFields, (snapshot) => {
            setFormFields(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/AdminBerkas'); });
        return () => { unsubscribeSubmissions(); unsubscribeFields(); };
    }, [hasAccess]);

    const filteredSubmissions = useMemo(() => {
        return submissions
            .filter(sub => {
                const matchesStatus = statusFilter === "Semua" || sub.currentStatus === statusFilter;
                const matchesSearch = (sub.namaKegiatan || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                                    (sub.penyelenggara || '').toLowerCase().includes(searchTerm.toLowerCase());
                return matchesStatus && matchesSearch;
            });
    }, [submissions, searchTerm, statusFilter]);

    // GERBANG VERIFIKASI: aturan peran ada di src/utils/berkasRoles.ts (dipakai juga oleh menu panel). Seluruh
    // `assignments[]` dibaca, bukan satu "peran aktif", supaya akun multi-jabatan terdeteksi benar.
    const userIsMaster = isBerkasMaster(userProfile);
    const myVerifierRoles = useMemo(() => verifierRolesFor(userProfile), [userProfile]);
    // Daftar peran yang bisa dipilih lewat dropdown "Verifikasi sebagai": Master bisa
    // bertindak sebagai peran apa saja (4 peran), akun biasa dibatasi ke peran yang dia
    // kualifikasi saja (bisa lebih dari satu kalau multi-jabatan).
    const availableVerifierRoles = userIsMaster ? Object.keys(verifierRoleLabels) : Array.from(myVerifierRoles);
    const canVerify = userIsMaster || myVerifierRoles.size > 0;
    // Peran aktif yang benar-benar dipakai saat menekan tombol aksi: pakai pilihan dropdown
    // kalau masih valid untuk user ini, kalau tidak (mis. baru ganti-ganti submission dan
    // pilihan lama tidak relevan lagi) jatuh balik ke opsi pertama yang tersedia.
    const activeVerifierRole = availableVerifierRoles.includes(selectedVerifierRole) ? selectedVerifierRole : availableVerifierRoles[0];

    const handleUpdateVerification = async (submissionId, verifierRoleKey, newStatus) => {
        if (!verifierRoleKey) return notify("Peran Anda tidak terdefinisi.");
        if (newStatus === 'revisi' && !catatanVerifikasi) {
            notify("Catatan verifikasi wajib diisi saat meminta revisi.");
            return;
        }
        const docRef = doc(db, "submissions", submissionId);
        const updatePath = `verifiers.${verifierRoleKey}`;
        const newCurrentStatus = newStatus === 'revisi' ? 'Revisi Diperlukan' : 'Dalam Proses Verifikasi';
        const catatan = newStatus === 'menunggu' ? '' : catatanVerifikasi;

        // PERBAIKAN (audit menyeluruh 2026-07-30): gerbang akses UI halaman ini lebih LONGGAR
        // daripada firestore.rules (mis. akun `role === 'banggar'` legacy atau match lewat
        // assignments belum tentu lolos isAdmin()/isAdminOfEntity() di rules). Tanpa try/catch,
        // penolakan oleh rules jadi unhandled promise rejection -- tombol terlihat tidak
        // bereaksi sama sekali. Tangkap & beri umpan balik eksplisit ke pengguna.
        try {
            await updateDoc(docRef, {
                [updatePath]: { status: newStatus, catatan: catatan, updatedAt: serverTimestamp() },
                currentStatus: newCurrentStatus, updatedAt: serverTimestamp()
            });
            await logActivity(`Memperbarui status tiket ${selectedSubmission.ticketId} oleh ${verifierRoleKey} menjadi ${newStatus}`);
            setCatatanVerifikasi("");
            setSelectedSubmission(prev => ({
                ...prev,
                currentStatus: newCurrentStatus,
                verifiers: { ...prev.verifiers, [verifierRoleKey]: { ...prev.verifiers[verifierRoleKey], status: newStatus, catatan: catatan } }
            }));
        } catch (error) {
            console.error("Gagal memperbarui status verifikasi:", error);
            notify('Gagal menyimpan: izin ditolak atau terjadi kesalahan.');
        }
    };

    const handleFinalApproval = async (submissionId) => {
        const docRef = doc(db, "submissions", submissionId);
        try {
            await updateDoc(docRef, { currentStatus: 'Disetujui', updatedAt: serverTimestamp() });
            await logActivity(`Menyetujui (ACC) tiket ${selectedSubmission.ticketId}`);
            setSelectedSubmission(prev => ({...prev, currentStatus: 'Disetujui'}));
        } catch (error) {
            console.error("Gagal menyetujui (ACC) berkas:", error);
            notify('Gagal menyimpan: izin ditolak atau terjadi kesalahan.');
        }
    };

    const handleFinalResponse = async (submissionId) => {
        if (!finalResponse.catatan && !finalResponse.fileUrl) {
            notify("Harap isi catatan atau berikan tautan surat balasan.");
            return;
        }
        const docRef = doc(db, "submissions", submissionId);
        try {
            await updateDoc(docRef, {
                finalResponse: finalResponse,
                currentStatus: 'Selesai'
            });
            await logActivity(`Memberikan tindak lanjut final untuk tiket ${selectedSubmission.ticketId}`);
            setSelectedSubmission(prev => ({...prev, currentStatus: 'Selesai', finalResponse: finalResponse}));
            setFinalResponse({ catatan: '', fileUrl: '', fileName: '' });
        } catch (error) {
            console.error("Gagal mengirim tindak lanjut final:", error);
            notify('Gagal menyimpan: izin ditolak atau terjadi kesalahan.');
        }
    };
    
    const formatTimestamp = (timestamp) => {
        if (!timestamp?.seconds) return 'N/A';
        return new Date(timestamp.seconds * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    };

    // --- Styles ---
    const containerStyle = { maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 56px' };
    const cardStyle = (status) => ({ borderLeft: `4px solid ${statusColor(status)}` });
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(15,23,42,0.6)", backdropFilter: 'blur(3px)', display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000, padding: '16px' };
    const modalContentStyle = { backgroundColor: "white", borderRadius: "16px", width: "100%", maxWidth: "820px", maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 60px rgba(15,23,42,0.35)' };
    const buttonStyle = { padding: "10px 18px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: 700, fontSize: '14px', fontFamily: 'inherit' };
    const verifierStatusBoxStyle = (status) => ({ ...statusLabelStyle(status), padding: '6px 12px', minWidth: '110px', textAlign: 'center' });
    const STATUS_PALET = {
        menunggu: { bg: '#f1f5f9', text: '#475569', bar: '#cbd5e1' },
        diverifikasi: { bg: '#dcfce7', text: '#166534', bar: '#22c55e' },
        revisi: { bg: '#ffedd5', text: '#9a3412', bar: '#f97316' },
        revisidiperlukan: { bg: '#ffedd5', text: '#9a3412', bar: '#f97316' },
        diajukan: { bg: '#dbeafe', text: '#1e40af', bar: '#3b82f6' },
        dalamprosesverifikasi: { bg: '#e0e7ff', text: '#3730a3', bar: '#6366f1' },
        disetujui: { bg: '#dcfce7', text: '#166534', bar: '#22c55e' },
        selesai: { bg: '#e2e8f0', text: '#334155', bar: '#64748b' },
    };
    const paletOf = (status) => STATUS_PALET[status ? String(status).toLowerCase().replace(/\s/g, '') : 'menunggu'] || STATUS_PALET.menunggu;
    const statusColor = (status) => paletOf(status).bar;
    const statusLabelStyle = (status) => {
        const c = paletOf(status);
        return { backgroundColor: c.bg, color: c.text, padding: '4px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap', display: 'inline-block' };
    };
    return (
        <div style={containerStyle}>
            <InlineCss css={`
                .ab-title { color: #0f172a; margin: 0; font-size: 30px; font-weight: 800; letter-spacing: -0.02em; }
                .ab-desc { margin: 8px 0 0; color: #64748b; font-size: 14px; line-height: 1.6; max-width: 660px; }
                .ab-desc a { color: #2563eb; font-weight: 700; text-decoration: none; }
                .ab-desc a:hover { text-decoration: underline; }
                .ab-head { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; flex-wrap: wrap; gap: 20px; }
                .ab-search { padding: 12px 14px; border-radius: 12px; border: 1px solid #e2e8f0; background: #fff; width: 100%; max-width: 320px; font-size: 14px; font-family: inherit; box-sizing: border-box; }
                .ab-search:focus, .ab-select:focus, .ab-textarea:focus { outline: 2px solid #2563eb33; border-color: #2563eb; }
                .ab-tabs { display: inline-flex; gap: 4px; background: #f1f5f9; padding: 5px; border-radius: 14px; margin-bottom: 20px; flex-wrap: wrap; }
                .ab-tab { border: none; background: transparent; color: #64748b; padding: 9px 16px; border-radius: 10px; font-weight: 700; font-size: 13px; cursor: pointer; font-family: inherit; }
                .ab-tab:hover { color: #0f172a; }
                .ab-tab.is-on { background: #fff; color: #2563eb; box-shadow: 0 1px 4px rgba(15,23,42,0.1); }
                .ab-card { background: #fff; border: 1px solid #e2e8f0; padding: 18px 20px; border-radius: 14px; margin-bottom: 12px; cursor: pointer; transition: box-shadow .15s, transform .15s; }
                .ab-card:hover { box-shadow: 0 8px 22px rgba(15,23,42,0.08); transform: translateY(-1px); }
                .ab-card-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
                .ab-card-title { margin: 0; color: #0f172a; font-size: 16px; font-weight: 700; }
                .ab-card-sub { margin: 4px 0 0; color: #64748b; font-size: 13px; }
                .ab-card-side { text-align: right; }
                .ab-card-date { margin: 6px 0 0; color: #94a3b8; font-size: 12px; }
                .ab-empty { text-align: center; padding: 40px 10px; color: #64748b; background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; }
                .ab-modal-content { padding: 28px; }
                .ab-modal-title { color: #0f172a; margin: 0; font-size: 22px; font-weight: 800; }
                .ab-section { color: #0f172a; font-size: 13px; text-transform: uppercase; letter-spacing: .06em; margin: 24px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
                .ab-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; }
                .ab-box.is-done { background: #f0fdf4; border-color: #bbf7d0; }
                .ab-select, .ab-textarea { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid #cbd5e1; font-family: inherit; font-size: 14px; box-sizing: border-box; margin-top: 6px; }
                @media (max-width: 480px) {
                    .ab-modal-content { padding: 16px; }
                    .ab-title { font-size: 24px; }
                    .ab-card-side { text-align: left; }
                }
            `} />
            <div className="ab-head">
                <div>
                    <h1 className="ab-title">Verifikasi Berkas KM</h1>
                    <p className="ab-desc">
                        Pengajuan yang masuk lewat layanan publik <Link to="/layanan/berkaskm">SI-BERKAS</Link> (proposal, surat izin, LPJ/SPJ, surat lainnya).
                        Empat pihak memverifikasi (Sekjen, Dagri, Keuangan, Banggar DPM), lalu Sekjen memberi ACC dan surat balasan.
                        {(userIsMaster || myVerifierRoles.has('sekjend')) && <> Isi formulir pengajuan diatur di <Link to="/admin/kelola-form-berkas">Kelola Form Berkas KM</Link>.</>}
                    </p>
                </div>
                <input maxLength={300}
                    type="text"
                    className="ab-search"
                    aria-label="Cari kegiatan atau penyelenggara"
                    placeholder="Cari kegiatan atau penyelenggara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="ab-tabs" role="tablist">
                {["Semua", "Dalam Proses Verifikasi", "Revisi Diperlukan", "Disetujui", "Selesai"].map(status => (
                    <button key={status} role="tab" aria-selected={statusFilter === status} onClick={() => setStatusFilter(status)} className={`ab-tab${statusFilter === status ? ' is-on' : ''}`}>
                        {status}
                    </button>
                ))}
            </div>

            {!hasAccess ? <p role="status" className="ab-empty">Halaman ini khusus untuk Master dan verifikator berkas: Sekretaris Jenderal, Kementerian Dalam Negeri, dan Kementerian Keuangan BEM Pusat, serta Badan Anggaran DPM Pusat.</p> : loading ? <p style={{ textAlign: 'center' }}>Memuat data pengajuan...</p> : filteredSubmissions.length === 0 ? <p style={{ textAlign: 'center' }}>Tidak ada pengajuan berkas yang cocok.</p> : (
                <>
                    {filteredSubmissions.slice(0, displayLimit).map(sub => (
                        <div key={sub.id} className="ab-card" style={cardStyle(sub.currentStatus)} onClick={() => setSelectedSubmission(sub)}>
                            <div className="ab-card-row">
                                <div>
                                    <h4 className="ab-card-title">{sub.namaKegiatan}</h4>
                                    <p className="ab-card-sub">{sub.penyelenggara} · Tiket {sub.ticketId}</p>
                                </div>
                                <div className="ab-card-side">
                                    <span style={statusLabelStyle(sub.currentStatus)}>{sub.currentStatus}</span>
                                    <p className="ab-card-date">{formatTimestamp(sub.createdAt)}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {filteredSubmissions.length > displayLimit && (
                        <div style={{textAlign: 'center', marginTop: '30px'}}>
                            <button onClick={() => setDisplayLimit(prev => prev + 10)} style={buttonStyle}>Muat Lebih Banyak</button>
                        </div>
                    )}
                </>
            )}
            
            {selectedSubmission && (
                <div style={modalOverlayStyle}>
                    <div className="ab-modal-content" style={modalContentStyle}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', flexWrap: 'wrap', gap: '10px' }}>
                           <h2 className="ab-modal-title">Detail Tiket: {selectedSubmission.ticketId}</h2>
                           <button onClick={() => setSelectedSubmission(null)} style={{ ...buttonStyle, backgroundColor: '#64748b' }}>Tutup</button>
                        </div>
                        <h4 className="ab-section" style={{ marginTop: 0 }}>Informasi Pengajuan</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: '15px 25px', marginBottom: '25px', fontSize: '15px' }}>
                            <div><strong>Nama Kegiatan:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.namaKegiatan}</p></div>
                            <div><strong>Penyelenggara:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.penyelenggara}</p></div>
                            <div><strong>Kontak:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.kontak}</p></div>
                            <div><strong>Tanggal Diajukan:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{formatTimestamp(selectedSubmission.createdAt)}</p></div>
                        </div>
                        <h4 className="ab-section">Dokumen Terlampir</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: '15px', marginBottom: '25px', fontSize: '15px' }}>
                           {formFields.filter(field => field.type === 'file' && selectedSubmission[field.fieldName]).map(field => {
                                const value = selectedSubmission[field.fieldName];
                                return (
                                    <div key={field.fieldName}>
                                        <strong>{field.label}:</strong>
                                        {/* PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): jangan render
                                            nilai submisi sebagai <a href> tanpa validasi skema -- ini adalah panel
                                            admin, jadi payload `javascript:...` yang lolos tersimpan (mis. via
                                            mode "Gunakan Tautan" di form publik) akan tereksekusi dengan hak akses
                                            admin saat diklik saat meninjau. Hanya URL http/https yang jadi tautan. */}
                                        {isSafeUrl(value) ? (
                                            <a href={safeHref(value)} target="_blank" rel="noopener noreferrer" style={{color: '#2563eb', fontWeight: 700, wordBreak: 'break-all', display: 'block', marginTop: '5px'}}>
                                                {value}
                                            </a>
                                        ) : (
                                            <span style={{color: '#999', fontStyle: 'italic', wordBreak: 'break-all', display: 'block', marginTop: '5px'}}>
                                                {value} (bukan tautan yang valid)
                                            </span>
                                        )}
                                    </div>
                                )
                           })}
                        </div>
                        
                        <h4 className="ab-section">Status Verifikasi:</h4>
                        {selectedSubmission.verifiers && Object.entries(selectedSubmission.verifiers).map(([key, value]) => (
                            <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                                <div><strong style={{ textTransform: 'capitalize' }}>{key}</strong>{value.catatan && <p style={{ color: '#d32f2f', fontSize: '13px', margin: '5px 0 0' }}>Catatan: {value.catatan}</p>}</div>
                                <span style={verifierStatusBoxStyle(value.status)}>{value.status}</span>
                            </div>
                        ))}
                        {(canVerify && !['Disetujui', 'Selesai'].includes(selectedSubmission.currentStatus)) && (
                            <>
                                
                                <h4 className="ab-section">Tindakan Anda</h4>
                                <div className="ab-box">
                                    {availableVerifierRoles.length > 1 && (<div style={{marginBottom: '15px'}}><label>Verifikasi sebagai:</label><select className="ab-select" value={activeVerifierRole} onChange={(e) => setSelectedVerifierRole(e.target.value)}>{availableVerifierRoles.map(role => <option key={role} value={role}>{verifierRoleLabels[role]}</option>)}</select></div>)}
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                        {selectedSubmission.verifiers[activeVerifierRole]?.status !== 'diverifikasi' ? (
                                            <>
                                                <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'diverifikasi')} style={{ ...buttonStyle, backgroundColor: '#16a34a' }}>Verifikasi</button>
                                                <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'revisi')} style={{ ...buttonStyle, backgroundColor: '#ea580c' }}>Minta Revisi</button>
                                                <textarea className="ab-textarea" value={catatanVerifikasi} onChange={(e) => setCatatanVerifikasi(e.target.value)} placeholder="Tulis catatan di sini (wajib jika revisi)..." style={{ flex: '1 1 220px', minHeight: 44, marginTop: 0 }} />
                                            </>
                                        ) : (
                                            <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'menunggu')} style={{ ...buttonStyle, backgroundColor: '#64748b' }}>Batalkan Verifikasi</button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                        {userProfile && (userIsMaster || myVerifierRoles.has('sekjend')) && selectedSubmission.verifiers && Object.values(selectedSubmission.verifiers).every(v => v.status === 'diverifikasi') && selectedSubmission.currentStatus !== 'Disetujui' && selectedSubmission.currentStatus !== 'Selesai' && (
                            <>
                                
                                <h4 className="ab-section">Persetujuan Final</h4>
                                <button onClick={() => handleFinalApproval(selectedSubmission.id)} style={{ ...buttonStyle, width: '100%', backgroundColor: '#2563eb', fontSize: '15px' }}>ACC Berkas Ini</button>
                            </>
                        )}
                        {userProfile && (userIsMaster || myVerifierRoles.has('sekjend')) && selectedSubmission.currentStatus === 'Disetujui' && (
                             <>
                                
                                <h4 className="ab-section">Tindak Lanjut Final</h4>
                                <div className="ab-box is-done">
                                    <div>
                                        <label>Unggah Surat Balasan (Opsional):</label>
                                        <FinalResponseUploader onUploadComplete={(url, name) => setFinalResponse(prev => ({...prev, fileUrl: url, fileName: name}))} />
                                    </div>
                                    <div style={{marginTop: '15px'}}><label>Catatan Final (Opsional):</label><textarea className="ab-textarea" value={finalResponse.catatan} onChange={(e) => setFinalResponse(prev => ({...prev, catatan: e.target.value}))} placeholder="Contoh: Surat fisik dapat diambil di sekretariat BEM." style={{ minHeight: 60 }} /></div>
                                    <button onClick={() => handleFinalResponse(selectedSubmission.id)} style={{ ...buttonStyle, backgroundColor: '#0f766e', marginTop: '15px' }}>Tandai Selesai & Kirim</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
export default AdminBerkas;

