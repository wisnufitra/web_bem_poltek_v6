// src/pages/RequestPemilihan.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore';
import { useAdmin } from '../layouts/AdminLayout'; 
import { logActivity } from '../utils/logActivity';

import { FileText, Link2, Send, Loader2, CheckCircle2, AlertCircle, ArrowLeft, Info, Building2, Clock, XCircle } from 'lucide-react';
import { createStyleElement } from '../utils/cspSafeStyle';

// --- CSS INJECTION (Dioptimasi untuk Tema Resmi Institusi) ---
const styleSheet = createStyleElement();
styleSheet.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    :root {
        --color-primary: #1e3a8a;
        --color-primary-dark: #172554;
        --color-accent: #d97706;
        --color-text-dark: #0f172a;
        --color-text-medium: #334155;
        --color-text-light: #64748b;
        --color-bg-body: #f1f5f9;
        --color-border: #e2e8f0;
        --radius-md: 8px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .request-page { font-family: 'Inter', sans-serif; width: 100%; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; padding: 40px 24px; }
    .page-center { display: flex; align-items: center; justify-content: center; min-height: 80vh; }

    /* Container Form Resmi */
    .request-container { 
        max-width: 720px; 
        margin: 0 auto; 
        background-color: #ffffff; 
        border-radius: var(--radius-lg); 
        border: 1px solid var(--color-border); 
        border-top: 6px solid var(--color-primary);
        box-shadow: var(--shadow-md);
        overflow: hidden;
    }

    /* Header Form */
    .form-header {
        display: flex;
        align-items: center;
        gap: 20px;
        padding: 32px;
        background-color: #ffffff;
        border-bottom: 2px solid var(--color-bg-body);
    }
    .header-icon-box {
        width: 64px;
        height: 64px;
        border-radius: var(--radius-md);
        background-color: #eff6ff;
        border: 1px solid #bfdbfe;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    .page-title { font-size: 1.75rem; font-weight: 800; margin: 0 0 4px 0; color: var(--color-text-dark); letter-spacing: -0.5px; text-transform: uppercase;}
    .page-subtitle { color: var(--color-text-medium); font-size: 0.95rem; margin: 0; line-height: 1.5; }

    /* Instruction Box (Formal) */
    .instruction-box {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        margin: 24px 32px 0;
        padding: 16px 20px;
        background-color: #f8fafc;
        border-left: 4px solid var(--color-accent);
        border-radius: 0 var(--radius-md) var(--radius-md) 0;
        color: var(--color-text-medium);
        font-size: 0.9rem;
        line-height: 1.6;
    }
    .instruction-box p { margin: 0; }
    .instruction-box strong { color: var(--color-text-dark); }
    
    /* Error Box */
    .error-box {
        display: flex; align-items: center; gap: 12px; margin: 24px 32px 0; padding: 16px 20px;
        background-color: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; border-radius: var(--radius-md);
        font-weight: 600; font-size: 0.9rem;
    }

    /* Catatan Verifikasi Ormawa (2026-07-29) */
    .ormawa-note { display: flex; align-items: flex-start; gap: 8px; margin-top: 8px; padding: 10px 12px; border-radius: var(--radius-md); font-size: 0.82rem; line-height: 1.5; }
    .ormawa-note.locked { background-color: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; }
    .ormawa-note.warning { background-color: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
    .input:disabled { background-color: #f1f5f9; color: #475569; cursor: not-allowed; }

    /* Form Body */
    .request-form { padding: 32px; }
    .form-group { margin-bottom: 24px; }
    .label { display: block; margin-bottom: 8px; font-size: 0.9rem; color: var(--color-text-dark); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    
    /* Inputs */
    .input-with-icon { position: relative; }
    .input-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--color-text-light); pointer-events: none; }
    .input { 
        width: 100%; box-sizing: border-box; padding: 14px 16px 14px 44px; 
        border-radius: var(--radius-md); border: 1px solid var(--color-border); 
        font-size: 0.95rem; background-color: #ffffff; color: var(--color-text-dark); 
        transition: all 0.2s ease; font-family: 'Inter', sans-serif;
    }
    .textarea-input { padding: 16px; resize: vertical; min-height: 100px; background-color: #ffffff; }
    .input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1); }
    .input::placeholder { color: #94a3b8; }

    /* Buttons */
    .form-actions { margin-top: 40px; border-top: 1px dashed var(--color-border); padding-top: 24px; display: flex; justify-content: flex-end; gap: 16px;}
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 24px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.95rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s;}
    .btn-primary { background-color: var(--color-primary); color: #fff; }
    .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .btn-secondary { background-color: transparent; color: var(--color-text-medium); border-color: var(--color-border); }
    .btn-secondary:hover { background-color: var(--color-bg-body); color: var(--color-text-dark); }
    .btn:disabled { background-color: var(--color-border); color: var(--color-text-light); cursor: not-allowed; }

    /* Tanda Terima (Success Card) */
    .receipt-card { max-width: 550px; width: 100%; padding: 48px 40px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); border-top: 6px solid #10b981; text-align: center; box-shadow: var(--shadow-lg); }
    .receipt-icon { width: 80px; height: 80px; background: #ecfdf5; color: #10b981; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; border: 4px solid #d1fae5; }
    .receipt-card h1 { font-size: 1.8rem; margin: 0 0 12px 0; color: var(--color-text-dark); font-weight: 800; text-transform: uppercase;}
    .receipt-card p { color: var(--color-text-medium); margin: 0 0 32px; font-size: 1rem; line-height: 1.6; }
    .receipt-card strong { color: var(--color-text-dark); }
    .receipt-details { background: #f8fafc; padding: 16px; border-radius: var(--radius-md); border: 1px dashed var(--color-border); margin-bottom: 32px; text-align: left; font-size: 0.9rem;}
    .detail-row { display: flex; justify-content: space-between; margin-bottom: 8px;}
    .detail-row:last-child { margin-bottom: 0;}
    .detail-label { color: var(--color-text-light); font-weight: 600;}
    .detail-value { color: var(--color-text-dark); font-weight: 700;}
    
    /* Pengajuan Anda (status) */
    .my-requests { margin: 24px 32px 0; padding: 16px 20px; background: #f8fafc; border: 1px solid var(--color-border); border-radius: var(--radius-md); }
    .my-requests h3 { margin: 0 0 12px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--color-text-medium); }
    .my-req-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 10px 0; border-top: 1px dashed var(--color-border); }
    .my-req-row:first-of-type { border-top: none; }
    .my-req-title { font-weight: 700; color: var(--color-text-dark); font-size: 0.92rem; }
    .my-req-sub { color: var(--color-text-light); font-size: 0.8rem; margin-top: 2px; }
    .my-req-reason { color: #b91c1c; font-size: 0.82rem; margin-top: 4px; }
    .my-req-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
    .my-req-badge.menunggu { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
    .my-req-badge.disetujui { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
    .my-req-badge.ditolak { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }

    /* Animations */
    .animate-spin { animation: spin 1s linear infinite; }
    .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    .animate-fade-in-up { opacity: 0; animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-shake { animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both; }
    
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes shake { 10%, 90% { transform: translate3d(-1px, 0, 0); } 20%, 80% { transform: translate3d(2px, 0, 0); } 30%, 50%, 70% { transform: translate3d(-4px, 0, 0); } 40%, 60% { transform: translate3d(4px, 0, 0); } }
`;
document.head.appendChild(styleSheet);

const STATUS_LABEL = { menunggu: 'Menunggu Verifikasi', disetujui: 'Disetujui', ditolak: 'Ditolak' };

// Daftar pengajuan milik user ini. Dulu pengajuan yang sudah diproses dihapus Master sehingga pengaju tidak pernah
// tahu disetujui atau ditolak; sekarang dokumennya dipertahankan dengan status + alasan.
const MyRequests = () => {
    const [items, setItems] = useState([]);
    useEffect(() => {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        // tanpa orderBy supaya tidak butuh index komposit; diurutkan di klien
        const unsub = onSnapshot(query(collection(db, 'pemilihan_requests'), where('pengajuId', '==', uid)),
            (snap) => setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.diajukanPada?.seconds || 0) - (a.diajukanPada?.seconds || 0))),
            () => setItems([]));
        return () => unsub();
    }, []);
    if (items.length === 0) return null;
    return (
        <div className="my-requests" data-testid="my-requests">
            <h3>Pengajuan Anda</h3>
            {items.map(r => {
                const st = r.status || 'menunggu';
                const Icon = st === 'disetujui' ? CheckCircle2 : st === 'ditolak' ? XCircle : Clock;
                return (
                    <div className="my-req-row" key={r.id}>
                        <div>
                            <div className="my-req-title">{r.namaEvent}</div>
                            <div className="my-req-sub">{r.ormawa}{r.diajukanPada?.toDate ? ' · ' + r.diajukanPada.toDate().toLocaleDateString('id-ID', { dateStyle: 'medium' }) : ''}</div>
                            {st === 'ditolak' && r.alasanPenolakan && <div className="my-req-reason">Alasan: {r.alasanPenolakan}</div>}
                            {st === 'disetujui' && <div className="my-req-sub">Panitia (KPU) sudah ditunjuk Master. Pengaturan pemilihan dilakukan oleh panitia tersebut.</div>}
                        </div>
                        <span className={`my-req-badge ${st}`}><Icon size={13}/> {STATUS_LABEL[st] || st}</span>
                    </div>
                );
            })}
        </div>
    );
};

const RequestPemilihan = () => {
    const { profil } = useAdmin(); 
    
    const [ormawa, setOrmawa] = useState(profil?.ormawa || '');
    // 2026-07-29: rules `pemilihan_requests` (allow create: if true) menerima ormawa apa pun yang
    // diklaim client -- tidak ada cara server memvalidasi. Satu-satunya asosiasi organisasi yang
    // benar-benar tercatat di akun adalah field `users.ormawa` (diisi Master/Admin lewat KelolaAdmin).
    // Kalau field itu ada, kunci input ke nilai tersebut supaya requester tidak bisa mengetik nama
    // organisasi lain sembarangan. Kalau tidak ada, biarkan bebas diisi tapi beri peringatan.
    const isOrmawaLocked = !!profil?.ormawa;
    const [namaEvent, setNamaEvent] = useState('');
    const [deskripsi, setDeskripsi] = useState('');
    const [fileSuratUrl, setFileSuratUrl] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [requestSubmitted, setRequestSubmitted] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!ormawa || !namaEvent || !fileSuratUrl) {
            setError('Nama Institusi/Organisasi, Nama Agenda Pemilihan, dan Tautan Dokumen wajib dilengkapi.');
            return;
        }
        
        if (!fileSuratUrl.startsWith('http://') && !fileSuratUrl.startsWith('https://')) {
            setError('Tautan dokumen tidak valid. Pastikan diawali dengan http:// atau https://');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await addDoc(collection(db, 'pemilihan_requests'), {
                ormawa, 
                namaEvent, 
                deskripsi, 
                fileSuratUrl, 
                status: 'menunggu',
                diajukanPada: serverTimestamp(),
                diajukanOleh: auth.currentUser?.email || 'Unknown',
                pengajuId: auth.currentUser?.uid || 'Unknown',
                namaPengaju: profil?.namaTampilan || 'Pengurus Ormawa'
            });
            await logActivity(`Pengajuan agenda pemilihan baru dari "${ormawa}"`);
            setRequestSubmitted(true);
        } catch (err) {
            console.error("Error submitting request:", err);
            setError('Sistem gagal memproses pengajuan. Silakan periksa koneksi internet Anda dan coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    // TAMPILAN SUKSES (Tanda Terima)
    if (requestSubmitted) {
        const today = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date());
        return (
            <div className="request-page">
                <div className="page-center">
                    <div className="receipt-card animate-fade-in">
                        <div className="receipt-icon">
                            <CheckCircle2 size={40} />
                        </div>
                        <h1>Pengajuan Terekam</h1>
                        <p>Dokumen usulan untuk <strong>{namaEvent}</strong> telah berhasil masuk ke dalam antrean sistem dan sedang menunggu validasi dari otoritas KPU Pusat.</p>
                        
                        <div className="receipt-details">
                            <div className="detail-row">
                                <span className="detail-label">Tanggal Pengajuan</span>
                                <span className="detail-value">{today}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Status</span>
                                <span className="detail-value" style={{color: '#d97706'}}>Menunggu Verifikasi</span>
                            </div>
                        </div>

                        <MyRequests />

                        <div style={{marginTop: 24}}>
                            <Link to="/admin/dashboard-pemilih" className="btn btn-primary" style={{width: '100%'}}>
                                <ArrowLeft size={18} /> 
                                <span>Kembali ke Dasbor Utama</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // TAMPILAN FORMULIR
    return (
        <div className="request-page">
            <div className="request-container animate-fade-in-up">
                
                <header className="form-header">
                    <div className="header-icon-box">
                        <FileText size={32} color="#1e3a8a" />
                    </div>
                    <div>
                        <h1 className="page-title">Registrasi Agenda Pemilihan</h1>
                        <p className="page-subtitle">Formulir pendaftaran resmi penyelenggaraan E-Voting untuk Organisasi Mahasiswa.</p>
                    </div>
                </header>

                <MyRequests />

                <div className="instruction-box">
                    <Info size={24} color="#d97706" style={{flexShrink: 0, marginTop: '2px'}} />
                    <p><strong>Instruksi Keamanan Akses Dokumen:</strong><br/>Pastikan tautan (link) dokumen Surat Keputusan/Proposal di Google Drive telah diatur hak aksesnya menjadi <strong>"Siapa saja yang memiliki link"</strong> (Viewer/Pelihat) agar dapat divalidasi oleh panitia pusat.</p>
                </div>

                {error && (
                    <div className="error-box animate-shake">
                        <AlertCircle size={20} style={{flexShrink: 0}} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="request-form">
                    <div className="form-group">
                        <label className="label">Nama Institusi / Organisasi</label>
                        <div className="input-with-icon">
                            <Building2 size={18} className="input-icon" />
                            <input maxLength={300}
                                className="input"
                                value={ormawa}
                                onChange={(e) => setOrmawa(e.target.value)}
                                placeholder="Cth: Badan Eksekutif Mahasiswa"
                                required
                                readOnly={isOrmawaLocked}
                                disabled={isOrmawaLocked}
                            />
                        </div>
                        {isOrmawaLocked ? (
                            <div className="ormawa-note locked">
                                <Info size={16} style={{flexShrink: 0, marginTop: '1px'}} />
                                <span>Nama organisasi dikunci sesuai data akun Anda yang tercatat di sistem. Hubungi Master jika Anda perlu mengajukan atas nama organisasi lain.</span>
                            </div>
                        ) : (
                            <div className="ormawa-note warning">
                                <AlertCircle size={16} style={{flexShrink: 0, marginTop: '1px'}} />
                                <span>Akun Anda belum tercatat mewakili organisasi tertentu di sistem. Master akan memverifikasi manual keabsahan klaim organisasi ini sebelum pengajuan disetujui — pastikan dokumen legalitas yang dilampirkan membuktikan keterkaitan Anda.</span>
                            </div>
                        )}
                    </div>
                    
                    <div className="form-group">
                        <label className="label">Nama Agenda Pemilihan</label>
                        <div className="input-with-icon">
                            <FileText size={18} className="input-icon" />
                            <input 
                                className="input" 
                                value={namaEvent} 
                                onChange={(e) => setNamaEvent(e.target.value)} 
                                maxLength={200}
                                placeholder="Cth: Pemilihan Raya Ketua BEM 2026" 
                                required 
                            />
                        </div>
                    </div>
                    
                    <div className="form-group">
                        <label className="label">Deskripsi Pelaksanaan (Opsional)</label>
                        <textarea 
                            className="input textarea-input" 
                            rows="4" 
                            maxLength={3000}
                            value={deskripsi} 
                            onChange={(e) => setDeskripsi(e.target.value)} 
                            placeholder="Uraikan secara singkat ringkasan acara, rentang waktu pelaksanaan, atau informasi tambahan lainnya..." 
                        />
                    </div>
                    
                    <div className="form-group">
                        <label className="label">Tautan Dokumen Legalitas (Google Drive)</label>
                        <div className="input-with-icon">
                            <Link2 size={18} className="input-icon" />
                            <input maxLength={500} 
                                type="url" 
                                className="input" 
                                value={fileSuratUrl} 
                                onChange={(e) => setFileSuratUrl(e.target.value)} 
                                placeholder="https://drive.google.com/file/d/..." 
                                required 
                            />
                        </div>
                    </div>
                    
                    <div className="form-actions">
                        <Link to="/admin/dashboard-pemilih" className="btn btn-secondary">
                            Batal
                        </Link>
                        <button type="submit" className="btn btn-primary" disabled={loading} style={{minWidth: '200px'}}>
                            {loading ? (
                                <><Loader2 size={18} className="animate-spin" /> Memproses Data...</>
                            ) : (
                                <><Send size={18}/> Ajukan Dokumen</>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RequestPemilihan;