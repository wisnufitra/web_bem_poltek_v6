// src/components/layanan-berkas/AdminBerkas.js
import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import { collection, onSnapshot, query, doc, updateDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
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
    const [userProfile, setUserProfile] = useState(null);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [catatanVerifikasi, setCatatanVerifikasi] = useState("");
    const navigate = useNavigate();
    const [formFields, setFormFields] = useState([]);
    // Peran yang dipilih lewat dropdown "Verifikasi sebagai" -- dipakai baik oleh Master
    // (bisa bertindak sebagai peran apa saja) maupun akun multi-jabatan biasa (bisa
    // bertindak sebagai lebih dari satu peran verifikator, lihat myVerifierRoles di bawah).
    const [selectedVerifierRole, setSelectedVerifierRole] = useState('sekjend');

    const [searchTerm, setSearchTerm] = useState("");
    const [displayLimit, setDisplayLimit] = useState(10);
    const [statusFilter, setStatusFilter] = useState("Semua");
    const [finalResponse, setFinalResponse] = useState({ catatan: '', fileUrl: '', fileName: '' });

    const roleMapping = { 'Sekretariat Jenderal': 'sekjend', 'Kementerian Dalam Negeri': 'kemendagri', 'Kementerian Keuangan': 'kemenkeu', 'Banggar DPM': 'banggar' };
    const verifierRoleLabels = { sekjend: 'Sekretaris Jenderal', kemendagri: 'Kementerian Dalam Negeri', kemenkeu: 'Kementerian Keuangan', banggar: 'Badan Anggaran DPM' };

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                const userDocRef = doc(db, 'users', currentUser.uid);
                const unsubProfile = onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        // GERBANG MASUK: gabungkan cek LEGACY (field flat `role`) dengan cek MODERN
                        // (`role_global`) selama masa transisi data, supaya akun admin/master modern
                        // yang tidak punya field `role` legacy tidak salah ditendang ke /login, dan
                        // akun lama yang belum punya `role_global` tetap bisa lolos seperti sebelumnya.
                        const legacyRoleMatch = data.role === 'admin' || data.role === 'master' || data.role === 'banggar';
                        const modernRoleMatch = data.role_global === 'admin' || data.role_global === 'master';
                        const assignmentBanggarMatch = Array.isArray(data.assignments) && data.assignments.some(
                            (a) => (a?.division || '').toLowerCase().includes('banggar')
                        );
                        if (legacyRoleMatch || modernRoleMatch || assignmentBanggarMatch) {
                            setUserProfile(data);
                        } else {
                            navigate('/login');
                        }
                    } else {
                        navigate('/login');
                    }
                }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/AdminBerkas'); });
                return () => unsubProfile();
            } else { navigate('/login'); }
        });
        const qSubmissions = query(collection(db, "submissions"), orderBy('createdAt', 'desc'));
        const unsubscribeSubmissions = onSnapshot(qSubmissions, (snapshot) => {
            setSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/AdminBerkas'); setLoading(false); });
        const qFields = query(collection(db, "submissionFormFields"), orderBy("position", "asc"));
        const unsubscribeFields = onSnapshot(qFields, (snapshot) => {
            setFormFields(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'components/layanan-berkas/AdminBerkas'); });
        return () => { unsubscribeAuth(); unsubscribeSubmissions(); unsubscribeFields(); };
    }, [navigate]);
    
    const filteredSubmissions = useMemo(() => {
        return submissions
            .filter(sub => {
                const matchesStatus = statusFilter === "Semua" || sub.currentStatus === statusFilter;
                const matchesSearch = (sub.namaKegiatan || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
                                    (sub.penyelenggara || '').toLowerCase().includes(searchTerm.toLowerCase());
                return matchesStatus && matchesSearch;
            });
    }, [submissions, searchTerm, statusFilter]);

    // GERBANG VERIFIKASI (Tugas 2): getVerifierKeyForUser() lama hanya membaca field LEGACY
    // `userProfile.kementerian` (tidak pernah diisi lagi oleh sistem manajemen pengguna modern)
    // dan `userProfile.role === 'master'` (field lama, sekarang `role_global`) -- akibatnya
    // semua akun modern (termasuk Master) tidak pernah lolos gerbang ini.
    //
    // Diganti dengan deteksi MODERN: iterasi SELURUH `userProfile.assignments[]` (bukan cuma
    // satu "activeRole" tunggal seperti pola myPermissions di RktVerifikasi.jsx -- halaman ini
    // tidak punya konsep role-switcher/activeRole) dan kumpulkan SET peran verifikator yang
    // dia kualifikasi, supaya akun multi-jabatan terdeteksi benar. Field lama (`role`,
    // `kementerian`) TETAP dicek sebagai fallback tambahan (OR), bukan dihapus, untuk berjaga
    // kalau masih ada akun lama yang belum termigrasi ke `assignments[]`/`role_global`.
    const isMasterUser = (profile) => {
        if (!profile) return false;
        return profile.role_global === 'master' || profile.role === 'master';
    };

    const getVerifierRolesForUser = (profile) => {
        const roles = new Set();
        if (!profile) return roles;

        // Fallback LEGACY: field flat `kementerian`.
        if (profile.kementerian && roleMapping[profile.kementerian]) {
            roles.add(roleMapping[profile.kementerian]);
        }

        // MODERN: cek ke semua assignment, bukan cuma satu peran aktif.
        const assignments = Array.isArray(profile.assignments) ? profile.assignments : [];
        assignments.forEach((a) => {
            const div = (a?.division || '').toLowerCase();
            const pos = (a?.position || '').toLowerCase();
            const eid = a?.entity_id;

            if (div.includes('sekretaris') || div.includes('jendral') || div.includes('sekjen') || div.includes('sekretariat') || pos.includes('sekretaris') || pos.includes('sekjen')) {
                roles.add('sekjend');
            }
            if (div.includes('dalam negeri') || div.includes('dagri')) {
                roles.add('kemendagri');
            }
            if (div.includes('keuangan') || div.includes('bendahara') || pos.includes('bendahara')) {
                roles.add('kemenkeu');
            }
            if (eid === 'dpm_pusat' && (div.includes('anggaran') || div.includes('banggar') || div.includes('inti') || div.includes('pimpinan') || pos.includes('inti') || pos.includes('pimpinan'))) {
                roles.add('banggar');
            }
        });

        return roles;
    };

    const userIsMaster = isMasterUser(userProfile);
    const myVerifierRoles = useMemo(() => getVerifierRolesForUser(userProfile), [userProfile]); // eslint-disable-line react-hooks/exhaustive-deps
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
    const containerStyle = { maxWidth: '1200px', margin: '40px auto', padding: '20px' };
    const cardStyle = (status) => ({ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', marginBottom: '15px', cursor: 'pointer', borderLeft: `5px solid ${{ 'Revisi Diperlukan': '#ff9800', 'Disetujui': '#4CAF50', 'Selesai': '#607d8b', 'Diajukan': '#2196F3' }[status] || '#00092f'}` });
    const modalOverlayStyle = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 2000, padding: "20px" };
    const modalContentStyle = { backgroundColor: "white", borderRadius: "12px", width: "100%", maxWidth: "800px", maxHeight: '90vh', overflowY: 'auto' };
    const buttonStyle = { padding: "10px 20px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" };
    const verifierStatusBoxStyle = (status) => ({ ...statusLabelStyle(status), padding: '6px 12px', width: '100px', textAlign: 'center' });
    const statusLabelStyle = (status) => {
        const colors = { menunggu: { bg: '#e0e0e0', text: '#333' }, diverifikasi: { bg: '#4CAF50', text: 'white' }, revisi: { bg: '#ff9800', text: 'white' }, diajukan: { bg: '#2196F3', text: 'white' }, revisidiperlukan: { bg: '#ff9800', text: 'white' }, disetujui: { bg: '#4CAF50', text: 'white' }, selesai: {bg: '#607d8b', text: 'white'} };
        const s = status ? status.toLowerCase().replace(/\s/g, '') : 'menunggu';
        const color = colors[s] || colors.menunggu;
        return { backgroundColor: color.bg, color: color.text, padding: '4px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' };
    };
    return (
        <div style={containerStyle}>
            <InlineCss css={`
                .ab-modal-content { padding: 30px; }
                @media (max-width: 480px) {
                    .ab-modal-content { padding: 16px; }
                }
            `} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '20px' }}>
                <h1 style={{ color: "#00092f", margin: 0 }}>Panel Admin Berkas</h1>
                <input maxLength={300}
                    type="text"
                    placeholder="Cari kegiatan atau penyelenggara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ccc', width: '100%', maxWidth: '300px' }}
                />
            </div>
            
            <div style={{display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap'}}>
                {["Semua", "Dalam Proses Verifikasi", "Revisi Diperlukan", "Disetujui", "Selesai"].map(status => (
                    <button key={status} onClick={() => setStatusFilter(status)} style={{...buttonStyle, backgroundColor: statusFilter === status ? '#00092f' : '#e0e0e0', color: statusFilter === status ? 'white' : '#333'}}>
                        {status}
                    </button>
                ))}
            </div>

            {loading ? <p style={{ textAlign: 'center' }}>Memuat data pengajuan...</p> : filteredSubmissions.length === 0 ? <p style={{ textAlign: 'center' }}>Tidak ada pengajuan berkas yang cocok.</p> : (
                <>
                    {filteredSubmissions.slice(0, displayLimit).map(sub => (
                        <div key={sub.id} style={cardStyle(sub.currentStatus)} onClick={() => setSelectedSubmission(sub)}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                <div>
                                    <h4 style={{ margin: 0, color: '#00092f' }}>{sub.namaKegiatan}</h4>
                                    <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>Oleh: {sub.penyelenggara} - Tiket: {sub.ticketId}</p>
                                </div>
                                <div style={{textAlign: 'right'}}>
                                    <span style={statusLabelStyle(sub.currentStatus)}>{sub.currentStatus}</span>
                                    <p style={{ margin: '5px 0 0', color: '#aaa', fontSize: '12px' }}>{formatTimestamp(sub.createdAt)}</p>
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
                           <h2 style={{ color: '#00092f', margin: 0, fontSize: '24px' }}>Detail Tiket: {selectedSubmission.ticketId}</h2>
                           <button onClick={() => setSelectedSubmission(null)} style={{ ...buttonStyle, backgroundColor: '#6c757d' }}>Tutup</button>
                        </div>
                        <h4 style={{ color: '#00092f', marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '10px' }}>Informasi Pengajuan</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: '15px 25px', marginBottom: '25px', fontSize: '15px' }}>
                            <div><strong>Nama Kegiatan:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.namaKegiatan}</p></div>
                            <div><strong>Penyelenggara:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.penyelenggara}</p></div>
                            <div><strong>Kontak:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{selectedSubmission.kontak}</p></div>
                            <div><strong>Tanggal Diajukan:</strong><p style={{ margin: '5px 0 0', color: '#555' }}>{formatTimestamp(selectedSubmission.createdAt)}</p></div>
                        </div>
                        <h4 style={{ color: '#00092f', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>Dokumen Terlampir</h4>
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
                                            <a href={safeHref(value)} target="_blank" rel="noopener noreferrer" style={{color: '#00092f', fontWeight: 'bold', wordBreak: 'break-all', display: 'block', marginTop: '5px'}}>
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
                        <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #eee' }} />
                        <h4 style={{ color: '#00092f' }}>Status Verifikasi:</h4>
                        {selectedSubmission.verifiers && Object.entries(selectedSubmission.verifiers).map(([key, value]) => (
                            <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                                <div><strong style={{ textTransform: 'capitalize' }}>{key}</strong>{value.catatan && <p style={{ color: '#d32f2f', fontSize: '13px', margin: '5px 0 0' }}>Catatan: {value.catatan}</p>}</div>
                                <span style={verifierStatusBoxStyle(value.status)}>{value.status}</span>
                            </div>
                        ))}
                        {(canVerify && !['Disetujui', 'Selesai'].includes(selectedSubmission.currentStatus)) && (
                            <>
                                <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #eee' }} />
                                <h4 style={{ color: '#00092f' }}>Tindakan Anda</h4>
                                <div style={{ backgroundColor: '#f9f9f9', padding: '15px', borderRadius: '8px' }}>
                                    {availableVerifierRoles.length > 1 && (<div style={{marginBottom: '15px'}}><label>Verifikasi sebagai:</label><select value={activeVerifierRole} onChange={(e) => setSelectedVerifierRole(e.target.value)} style={{width: '100%', padding: '8px', marginTop: '5px', borderRadius: '6px', border: '1px solid #ccc'}}>{availableVerifierRoles.map(role => <option key={role} value={role}>{verifierRoleLabels[role]}</option>)}</select></div>)}
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                        {selectedSubmission.verifiers[activeVerifierRole]?.status !== 'diverifikasi' ? (
                                            <>
                                                <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'diverifikasi')} style={{ ...buttonStyle, backgroundColor: '#4CAF50' }}>✅ Verifikasi</button>
                                                <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'revisi')} style={{ ...buttonStyle, backgroundColor: '#ff9800' }}>⚠️ Minta Revisi</button>
                                                <textarea value={catatanVerifikasi} onChange={(e) => setCatatanVerifikasi(e.target.value)} placeholder="Tulis catatan di sini (wajib jika revisi)..." style={{ flexGrow: 1, padding: '8px', borderRadius: '6px', border: '1px solid #ccc', minHeight: '40px' }} />
                                            </>
                                        ) : (
                                            <button onClick={() => handleUpdateVerification(selectedSubmission.id, activeVerifierRole, 'menunggu')} style={{ ...buttonStyle, backgroundColor: '#757575' }}>❌ Batal Verifikasi</button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                        {userProfile && (userIsMaster || myVerifierRoles.has('sekjend')) && selectedSubmission.verifiers && Object.values(selectedSubmission.verifiers).every(v => v.status === 'diverifikasi') && selectedSubmission.currentStatus !== 'Disetujui' && selectedSubmission.currentStatus !== 'Selesai' && (
                            <>
                                <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #eee' }} />
                                <h4 style={{ color: '#00092f' }}>Persetujuan Final</h4>
                                <button onClick={() => handleFinalApproval(selectedSubmission.id)} style={{ ...buttonStyle, width: '100%', backgroundColor: '#1e88e5', fontSize: '16px' }}>👍 ACC BERKAS INI</button>
                            </>
                        )}
                        {userProfile && (userIsMaster || myVerifierRoles.has('sekjend')) && selectedSubmission.currentStatus === 'Disetujui' && (
                             <>
                                <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #eee' }} />
                                <h4 style={{ color: '#00092f' }}>Tindak Lanjut Final</h4>
                                <div style={{ backgroundColor: '#e8f5e9', padding: '15px', borderRadius: '8px' }}>
                                    <div>
                                        <label>Unggah Surat Balasan (Opsional):</label>
                                        <FinalResponseUploader onUploadComplete={(url, name) => setFinalResponse(prev => ({...prev, fileUrl: url, fileName: name}))} />
                                    </div>
                                    <div style={{marginTop: '15px'}}><label>Catatan Final (Opsional):</label><textarea value={finalResponse.catatan} onChange={(e) => setFinalResponse(prev => ({...prev, catatan: e.target.value}))} placeholder="Contoh: Surat fisik dapat diambil di sekretariat BEM." style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc', minHeight: '60px', marginTop: '5px' }} /></div>
                                    <button onClick={() => handleFinalResponse(selectedSubmission.id)} style={{ ...buttonStyle, backgroundColor: '#00796b', marginTop: '15px' }}>Tandai Selesai & Kirim</button>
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

