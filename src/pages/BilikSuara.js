// src/pages/BilikSuara.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { db, auth } from '../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { logActivity } from '../utils/logActivity';
import { castVote, isV2 } from '../utils/evotingV2';
import { CheckCircle2, AlertCircle, ShieldCheck, Lock, Info, X, Check, Fingerprint, Clock } from 'lucide-react';

const CountdownTimer = React.memo(({ targetDate }) => {
    const calculateTimeLeft = useCallback(() => {
        const difference = +new Date(targetDate) - +new Date();
        let timeLeft = {};
        if (difference > 0) {
            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            if (days > 0) timeLeft.Hari = days;
            timeLeft.Jam = Math.floor((difference / (1000 * 60 * 60)) % 24);
            timeLeft.Mnt = Math.floor((difference / 1000 / 60) % 60);
            timeLeft.Dtk = Math.floor((difference / 1000) % 60);
        }
        return timeLeft;
    }, [targetDate]);
    
    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);
    
    useEffect(() => {
        if (!targetDate) return;
        const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
        return () => clearInterval(timer);
    }, [targetDate, calculateTimeLeft]);

    if (!Object.keys(timeLeft).length) return <div className="timer-box" style={{borderColor: '#ef4444', color: '#ef4444'}}>WAKTU HABIS</div>;
    return (
        <div className="timer-box">
            {Object.entries(timeLeft).map(([unit, value]) => (
                <div key={unit} className="timer-segment">
                    <span className="timer-num">{String(value).padStart(2, '0')}</span>
                    <span className="timer-lbl">{unit}</span>
                </div>
            ))}
        </div>
    );
});

const BilikSuara = () => {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const kioskData = location.state?.kioskMode ? location.state.voterData : null;

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [user, setUser] = useState(null);
    
    const [showVisiMisiModal, setShowVisiMisiModal] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [votedSuccessfully, setVotedSuccessfully] = useState(false);
    const [errorMessage, setErrorMessage] = useState(null);
    const [now, setNow] = useState(new Date()); // State Waktu Realtime
    
    const placeholderFoto = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%23f1f5f9"/><path d="M200 120c-22.1 0-40 17.9-40 40s17.9 40 40 40 40-17.9 40-40-17.9-40-40-40zm0 100c-44.2 0-120 22.1-120 60v40h240v-40c0-37.9-75.8-60-120-60z" fill="%23cbd5e1"/></svg>';

    useEffect(() => {
        if (!document.getElementById("bilik-suara-styles")) {
            const styleElement = document.createElement("style");
            styleElement.id = "bilik-suara-styles";
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
    }, []);

    useEffect(() => {
        if (kioskData) {
            setUser({ uid: kioskData.uid, displayName: kioskData.nama });
        } else {
            const unsubscribeAuth = onAuthStateChanged(auth, currentUser => {
                if (currentUser) setUser(currentUser);
                // 2026-07-29: '/login-pemilih' tidak pernah terdaftar di App.js (dead
                // route -> blank page). Pola redirect yang konsisten dipakai di
                // seluruh fitur voting (mis. AdminMasterVoting.jsx) adalah '/login'.
                else navigate('/login');
            });
            return () => unsubscribeAuth();
        }
    }, [kioskData, navigate]);
        
    useEffect(() => {
        const eventDocRef = doc(db, 'pemilihan_events', eventId);
        const unsubscribeEvent = onSnapshot(eventDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const eventData = { 
                    id: docSnap.id, ...docSnap.data(),
                    tanggalMulai: docSnap.data().tanggalMulai?.toDate(),
                    tanggalSelesai: docSnap.data().tanggalSelesai?.toDate()
                };
                setEvent(eventData);
            }
            setLoading(false);
        });
        
        // TRIGGER REALTIME SETIAP DETIK (Untuk menendang user jika waktu habis)
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => { unsubscribeEvent(); clearInterval(timer); };
    }, [eventId]);

    useEffect(() => {
        if (votedSuccessfully) {
            const delay = kioskData ? 3000 : 4000;
            const timer = setTimeout(() => {
                // PERBAIKAN (2026-07-30): '/panitia/:eventId/bilik-login' tidak pernah terdaftar
                // di App.js (rute asli: '/evoting/:eventId/bilik-login') -- kiosk yang selesai
                // vote diarahkan ke halaman kosong alih-alih kembali ke layar standby petugas.
                if (kioskData) navigate(`/evoting/${eventId}/bilik-login`, { replace: true });
                else navigate('/admin/dashboard-pemilih', { replace: true });
            }, delay);
            return () => clearTimeout(timer);
        }
    }, [votedSuccessfully, navigate, kioskData, eventId]);

    const voterAccess = useMemo(() => {
        if (!user || !event) return { canVote: false, hasVoted: false, reason: "Inisialisasi sistem..." };
        if (event.isOfflineMode && !kioskData) return { canVote: false, hasVoted: false, reason: "Pemilihan ini menerapkan Mode Offline. Silakan otentikasi di TPS." };
        // E-Voting v2: suara hanya sah lewat firestore.rules (isValidVote). Event lama yang belum di-upgrade
        // ditolak server, jadi jangan biarkan pemilih sampai ke tombol Kirim.
        if (!isV2(event)) return { canVote: false, hasVoted: false, reason: "Pemilihan ini belum memakai sistem suara aman. Hubungi panitia untuk mengaktifkannya." };
        // Pencocokan HANYA lewat UID (sama dengan yang diperiksa rules); fallback email dihapus karena
        // pemilih yang cocok hanya lewat email akan lolos UI tetapi ditolak server.
        const isListed = Array.isArray(event.pemilihUids) && event.pemilihUids.includes(user.uid);
        if (!isListed) return { canVote: false, hasVoted: false, reason: "Identitas Anda tidak terdaftar dalam DPT." };
        
        const matchedUid = user.uid;
        const hasVoted = event.pemilihInfo && event.pemilihInfo[matchedUid]?.telahMemilih;
        return { canVote: true, hasVoted: !!hasVoted, reason: "", matchedUid };
    }, [user, event, kioskData]);
    
    const computedStatus = useMemo(() => {
        if (!event) return 'loading';
        if (event.status === 'berlangsung' || event.status === 'selesai') return event.status;
        if (event.tanggalSelesai && now > event.tanggalSelesai) return 'selesai';
        if (event.tanggalMulai && now >= event.tanggalMulai) return 'berlangsung';
        return 'akan datang';
    }, [event, now]); // Akan re-evaluasi setiap detik karena 'now' berubah

    const handleVote = async () => {
        // 1. Cek Device Fingerprint (Mencegah 1 laptop dipakai 2 kali untuk online vote)
        if (!kioskData && localStorage.getItem(`voted_device_${eventId}`)) {
            setErrorMessage("Perangkat ini telah digunakan untuk memberikan suara. Satu perangkat hanya berlaku untuk satu suara (Anti-Fraud).");
            return;
        }

        if (computedStatus !== 'berlangsung') {
            setErrorMessage("Sesi pemilihan telah berakhir. Suara tidak dapat diproses.");
            return;
        }

        setShowConfirmModal(false);
        setLoading(true);
        setErrorMessage(null);

        try {
            // Satu suara = satu batch atomik yang divalidasi server (firestore.rules): tepat +1 pada tepat
            // satu kandidat, pemilih ada di DPT, belum memilih, bilik terbuka. Untuk kiosk, token ikut dihapus
            // di batch yang sama (sekali pakai).
            await castVote({
                eventId,
                voterUid: voterAccess.matchedUid,
                kandidat: selectedCandidate,
                via: kioskData ? 'kiosk' : 'online',
                kioskToken: kioskData?.tokenDocId,
            });

            // 3. Tanam Device Fingerprint jika bukan mode Kiosk
            if (!kioskData) {
                localStorage.setItem(`voted_device_${eventId}`, 'true');
            }

            // 4. Pembersihan Sesi Total untuk Kiosk (token sudah terhapus atomik di castVote)
            if (kioskData && kioskData.tokenDocId) {
                sessionStorage.clear(); // Bersihkan memori sesi agar tidak nyangkut
            }

            await logActivity(`Memberikan suara (${kioskData ? 'Via TPS Kiosk' : 'Online'})`);
            setVotedSuccessfully(true);
            
        } catch (error) {
            setErrorMessage(error.message || "Gagal memvalidasi suara. Pastikan koneksi stabil.");
            setLoading(false);
            setShowConfirmModal(true);
        }
    };

    // --- RENDER STATES ---
    if (loading || !user) return <div className="bilik-page"><div className="status-card"><div className="loader"></div><h3 style={{marginTop: 24}}>Sinkronisasi Keamanan Bilik...</h3></div></div>;
    
    if (!event || !voterAccess.canVote) {
        return (
            <div className="bilik-page">
                <div className="status-card error">
                    <div className="status-icon-box error"><AlertCircle size={40} /></div>
                    <h1 className="status-title">Akses Ditolak</h1>
                    <p className="status-message">{voterAccess.reason}</p>
                    {kioskData ? (
                        <button onClick={() => navigate(`/evoting/${eventId}/bilik-login`)} className="btn-action">Kembali ke Kiosk Login</button>
                    ) : (
                        <Link to="/admin/dashboard-pemilih" className="btn-action">Kembali ke Dasbor</Link>
                    )}
                </div>
            </div>
        );
    }
    
    if (voterAccess.hasVoted || votedSuccessfully) {
        return (
            <div className="bilik-page">
                <div className="status-card success">
                    <div className="status-icon-box success"><CheckCircle2 size={40} /></div>
                    <h1 className="status-title">Proses Berhasil!</h1>
                    <p className="status-message" style={{color: '#15803d', fontWeight: 700}}>Validasi Suara Tersimpan di Server</p>
                    
                    {/* Tambahan Info Keamanan */}
                    {/* 2026-07-29: Copy lama ("Digital Signature: Terenkripsi" / "Device
                        Fingerprint: Terekam") mengklaim jaminan kripto yang tidak benar-benar
                        diimplementasikan -- mekanisme anti-double-vote aslinya cuma flag
                        localStorage biasa (bisa dihindari lewat mode privat/clear data), dan
                        tidak ada digital signing di codebase ini. Teks diganti agar akurat. */}
                    <div style={{marginTop: '20px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.85rem', color: '#475569'}}>
                        <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px'}}>
                            <ShieldCheck size={16} color="#10b981"/> <strong>Koneksi:</strong> Aman (HTTPS/TLS)
                        </div>
                        <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <Fingerprint size={16} color="#10b981"/> <strong>Perangkat:</strong> Ditandai (mencegah submit ulang di browser ini)
                        </div>
                    </div>

                    <p style={{color: '#94a3b8', fontSize: '0.85rem', marginTop: 24}}>
                        {kioskData ? "Sistem otomatis mereset bilik kiosk (3 detik)..." : "Mengarahkan kembali ke dasbor (4 detik)..."}
                    </p>
                </div>
            </div>
        );
    }
    
    // PEMBLOKIRAN REAL-TIME: Jika waktu habis saat user masih di halaman ini, UI akan langsung berubah.
    if (computedStatus !== 'berlangsung') {
        return (
            <div className="bilik-page">
                <div className="status-card">
                    <div className="status-icon-box" style={{backgroundColor: '#f1f5f9', color: '#64748b'}}><Clock size={40}/></div>
                    <h1 className="status-title">Waktu Pemilihan Habis</h1>
                    <p className="status-message">Sesi pemilihan telah resmi ditutup oleh sistem. Anda tidak dapat lagi memberikan suara.</p>
                    {kioskData ? (
                        <button onClick={() => navigate(`/evoting/${eventId}/bilik-login`)} className="btn-action">Tutup Bilik</button>
                    ) : (
                        <Link to="/admin/dashboard-pemilih" className="btn-action">Kembali ke Dasbor</Link>
                    )}
                </div>
            </div>
        );
    }

    // --- MAIN RENDER (BILIK SUARA) ---
    return (
        <div className="bilik-page">
            <div className="bilik-container">
                <div className="bilik-header">
                    <div className="header-left">
                        <div className="secure-badge-box">
                            <ShieldCheck size={28} color="#059669" />
                        </div>
                        <div>
                            <span className="secure-text"><Lock size={12}/> Sesi Pemungutan Suara Aman</span>
                            <h1 className="bilik-title">{event.namaEvent}</h1>
                        </div>
                    </div>
                    <div className="header-right">
                        {kioskData ? (
                            <div className="kiosk-user-box">
                                <div className="kiosk-label">IDENTITAS DPT TERVALIDASI</div>
                                <div className="kiosk-name">{kioskData.nama}</div>
                            </div>
                        ) : (
                            <CountdownTimer targetDate={event.tanggalSelesai} />
                        )}
                    </div>
                </div>
                
                <div className="instruction-banner">
                    <Info size={24} color="#1e3a8a" style={{flexShrink: 0}} />
                    <p className="instruction-text">Gunakan hak suara Anda dengan menekan salah satu instrumen kartu kandidat di bawah ini.</p>
                </div>
                
                <div className="candidate-grid">
                    {event.kandidat.map((k, index) => {
                        const isSelected = selectedCandidate?.id === k.id;
                        return (
                            <div key={k.id} className={`candidate-card ${isSelected ? 'selected' : ''}`} onClick={() => setSelectedCandidate(k)}>
                                <div className="check-indicator">
                                    {isSelected && <Check size={20} color="#fff" strokeWidth={3} />}
                                </div>
                                <div className="img-wrapper">
                                    <img src={k.fotoUrl || placeholderFoto} alt={k.nama} className="candidate-img" />
                                </div>
                                <div className="card-body">
                                    <span className="candidate-num">Kandidat No. {index + 1}</span>
                                    <h4 className="candidate-name">{k.nama}</h4>
                                    <button onClick={(e) => { e.stopPropagation(); setShowVisiMisiModal(true); setSelectedCandidate(k); }} className="btn-outline">
                                        Dokumen Visi & Misi
                                    </button>
                                </div>
                            </div>
                        );
                    })}

                    {event.allowAbstain && (
                        <div key="abstain" className={`candidate-card ${selectedCandidate?.id === 'abstain' ? 'selected' : ''}`} onClick={() => setSelectedCandidate({ id: 'abstain', nama: 'Abstain (Kotak Kosong)'})}>
                            <div className="check-indicator">
                                {selectedCandidate?.id === 'abstain' && <Check size={20} color="#fff" strokeWidth={3} />}
                            </div>
                            <div className="abstain-wrapper">
                                <div className="abstain-box"></div>
                            </div>
                            <div className="card-body">
                                <span className="candidate-num" style={{backgroundColor: '#f1f5f9', color: '#64748b', borderColor: '#e2e8f0'}}>Opsi Netral</span>
                                <h4 className="candidate-name">Kotak Kosong</h4>
                                <p style={{color: '#64748b', fontSize: '0.85rem', margin: 0, marginTop: 'auto'}}>Pilih instrumen ini jika Anda memutuskan untuk tidak memilih kandidat mana pun (Abstain).</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="submit-bar">
                    <div className="submit-container">
                        <div className="selection-info">
                            <span>Status Pilihan Anda:</span>
                            {selectedCandidate ? (
                                <strong className="selection-name">{selectedCandidate.nama}</strong>
                            ) : (
                                <span className="selection-none">Belum ada instrumen yang dipilih</span>
                            )}
                        </div>
                        <button onClick={() => setShowConfirmModal(true)} disabled={!selectedCandidate} className="btn-submit">
                            <Fingerprint size={20} />
                            {kioskData ? "Verifikasi & Kunci Suara" : "Kirim Suara"}
                        </button>
                    </div>
                </div>

                {showVisiMisiModal && selectedCandidate && (
                    <div className="modal-overlay" onClick={() => setShowVisiMisiModal(false)}>
                        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <div className="modal-title-group">
                                    {selectedCandidate.id !== 'abstain' && (
                                        <img src={selectedCandidate.fotoUrl || placeholderFoto} alt={selectedCandidate.nama} className="modal-avatar" />
                                    )}
                                    <div>
                                        <h3 className="modal-title">{selectedCandidate.nama}</h3>
                                        <span className="modal-subtitle">Dokumen Visi & Misi</span>
                                    </div>
                                </div>
                                <button onClick={() => setShowVisiMisiModal(false)} className="btn-close"><X size={24}/></button>
                            </div>
                            <div className="modal-body-scroll">
                                {selectedCandidate.visiMisi}
                            </div>
                        </div>
                    </div>
                )}

                {showConfirmModal && selectedCandidate && (
                    <div className="modal-overlay">
                        <div className="modal-content" style={{maxWidth: '450px', textAlign: 'center'}}>
                            <div style={{width: 64, height: 64, backgroundColor: '#eff6ff', color: '#1e3a8a', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px'}}>
                                <ShieldCheck size={32} />
                            </div>
                            <h3 className="modal-title">Konfirmasi Final</h3>
                            <p style={{color: '#64748b', margin: '8px 0 0'}}>Sistem akan mengunci pilihan Anda. Proses ini tidak dapat dibatalkan.</p>
                            
                            <div className="confirm-box">
                                {selectedCandidate.id !== 'abstain' && (
                                    <img src={selectedCandidate.fotoUrl || placeholderFoto} alt={selectedCandidate.nama} className="confirm-img" />
                                )}
                                <h2 className="confirm-name">{selectedCandidate.nama}</h2>
                            </div>

                            {errorMessage && <div className="error-alert">{errorMessage}</div>}

                            <div className="modal-actions">
                                <button onClick={() => { setShowConfirmModal(false); setErrorMessage(null); }} className="btn-modal-secondary">Batalkan</button>
                                <button onClick={handleVote} className="btn-modal-primary">Ya, Kunci Suara</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const cssStyles = `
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
    .bilik-page { font-family: 'Inter', sans-serif; background: var(--color-bg-body); position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 9999; overflow-y: auto; padding-top: 24px; padding-bottom: 120px; }
    .bilik-container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
    .bilik-header { padding: 20px 24px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; box-shadow: var(--shadow-sm); }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .secure-badge-box { width: 48px; height: 48px; background-color: #ecfdf5; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; border: 1px solid #a7f3d0;}
    .secure-text { font-size: 0.75rem; font-weight: 700; color: #059669; text-transform: uppercase; letter-spacing: 1px; display: flex; align-items: center; gap: 4px;}
    .bilik-title { color: var(--color-text-dark); font-size: 1.5rem; font-weight: 800; margin: 4px 0 0 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .header-right { display: flex; align-items: center; gap: 16px; }
    .kiosk-user-box { background: #f8fafc; border: 1px solid var(--color-border); padding: 10px 16px; border-radius: var(--radius-md); text-align: right;}
    .kiosk-label { font-size: 0.7rem; color: var(--color-text-light); font-weight: 700; letter-spacing: 0.5px; }
    .kiosk-name { color: var(--color-primary); font-weight: 800; font-size: 1.05rem; margin-top: 2px;}
    .timer-box { background-color: #ffffff; padding: 10px 16px; border-radius: var(--radius-md); border: 2px dashed #cbd5e1; display: flex; gap: 12px; font-weight: 600; color: var(--color-text-dark); }
    .timer-segment { display: flex; flex-direction: column; align-items: center; line-height: 1; min-width: 32px;}
    .timer-num { font-size: 1.3rem; color: var(--color-primary); font-weight: 800; font-variant-numeric: tabular-nums; }
    .timer-lbl { font-size: 0.65rem; color: var(--color-text-medium); text-transform: uppercase; margin-top: 4px; font-weight: 700; }
    .instruction-banner { background-color: #eff6ff; padding: 16px 24px; border-radius: var(--radius-md); border: 1px solid #bfdbfe; display: flex; align-items: center; gap: 12px; margin-bottom: 32px; border-left: 4px solid var(--color-primary);}
    .instruction-text { margin: 0; font-weight: 600; color: var(--color-primary-dark); font-size: 0.95rem;}
    .candidate-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; }
    .candidate-card { background-color: #ffffff; border: 2px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; cursor: pointer; transition: all 0.2s ease; position: relative; display: flex; flex-direction: column;}
    .candidate-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: #94a3b8; }
    .candidate-card.selected { border-color: var(--color-primary); background-color: #f8fafc; transform: translateY(-6px); box-shadow: 0 12px 20px -5px rgba(30, 58, 138, 0.15); }
    .check-indicator { position: absolute; top: 16px; right: 16px; width: 32px; height: 32px; border-radius: 50%; border: 2px solid var(--color-border); background: rgba(255,255,255,0.9); display: flex; align-items: center; justify-content: center; z-index: 10; transition: all 0.2s; backdrop-filter: blur(4px);}
    .selected .check-indicator { background-color: var(--color-primary); border-color: var(--color-primary); box-shadow: 0 4px 10px rgba(30, 58, 138, 0.3); }
    .img-wrapper { width: 100%; aspect-ratio: 3/4; background-color: #f1f5f9; border-bottom: 1px solid var(--color-border); display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative;}
    .candidate-img { width: 100%; height: 100%; object-fit: contain; padding: 12px;}
    .card-body { padding: 24px; display: flex; flex-direction: column; flex-grow: 1;}
    .candidate-num { display: inline-block; align-self: flex-start; background: #e0e7ff; color: var(--color-primary); padding: 4px 12px; border-radius: 4px; font-size: 0.75rem; font-weight: 800; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid #c7d2fe;}
    .candidate-name { margin: 0 0 20px; color: var(--color-text-dark); font-size: 1.35rem; font-weight: 800; line-height: 1.3; }
    .btn-outline { width: 100%; margin-top: auto; padding: 10px; background-color: transparent; color: var(--color-primary); border: 1px solid var(--color-primary); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; transition: 0.2s; }
    .btn-outline:hover { background-color: #eff6ff; }
    .abstain-wrapper { width: 100%; aspect-ratio: 3/4; display: flex; align-items: center; justify-content: center; background-color: #f8fafc; border-bottom: 1px solid var(--color-border); }
    .abstain-box { width: 90px; height: 90px; border: 4px dashed #cbd5e1; border-radius: var(--radius-md); }
    .submit-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 20px 24px; background-color: rgba(255, 255, 255, 0.95); backdrop-filter: blur(12px); border-top: 1px solid var(--color-border); z-index: 50; box-shadow: 0 -4px 20px rgba(0,0,0,0.05); }
    .submit-container { max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap;}
    .selection-info span { color: var(--color-text-medium); font-size: 0.85rem; display: block; margin-bottom: 4px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;}
    .selection-name { font-size: 1.25rem; font-weight: 800; color: var(--color-text-dark); }
    .selection-none { font-size: 1.25rem; font-weight: 700; color: var(--color-text-light); font-style: italic;}
    .btn-submit { display: inline-flex; align-items: center; gap: 10px; padding: 14px 32px; background-color: var(--color-primary); color: #fff; border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1.05rem; transition: all 0.2s; box-shadow: var(--shadow-sm); white-space: nowrap;}
    .btn-submit:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .btn-submit:disabled { background-color: var(--color-border); color: var(--color-text-light); cursor: not-allowed; box-shadow: none; }
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 10000; padding: 20px; }
    .modal-content { background-color: white; padding: 32px; border-radius: var(--radius-lg); max-width: 550px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-height: 85vh; display: flex; flex-direction: column; }
    .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 1px solid var(--color-border); padding-bottom: 16px; }
    .modal-title-group { display: flex; align-items: center; gap: 16px; }
    .modal-avatar { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; border: 2px solid var(--color-border); background: var(--color-bg-body);}
    .modal-title { margin: 0; font-size: 1.35rem; color: var(--color-text-dark); font-weight: 800; }
    .modal-subtitle { font-size: 0.85rem; color: var(--color-text-medium); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .btn-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;}
    .btn-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}
    .modal-body-scroll { flex: 1; overflow-y: auto; padding: 20px; background-color: #f8fafc; border-radius: var(--radius-md); border: 1px solid var(--color-border); color: var(--color-text-medium); line-height: 1.7; font-size: 0.95rem; white-space: pre-wrap; }
    .confirm-box { margin: 24px 0; padding: 24px; background-color: #f8fafc; border-radius: var(--radius-md); border: 1px solid var(--color-border); text-align: center; }
    .confirm-img { width: 88px; height: 88px; border-radius: 12px; object-fit: cover; border: 4px solid white; box-shadow: var(--shadow-sm); margin-bottom: 16px; background: var(--color-bg-body);}
    .confirm-name { margin: 0; color: var(--color-text-dark); font-size: 1.6rem; font-weight: 800; }
    .modal-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 24px; }
    .btn-modal-primary { padding: 14px; background-color: var(--color-primary); color: #fff; border: none; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1rem; transition: 0.2s;}
    .btn-modal-primary:hover { background-color: var(--color-primary-dark); }
    .btn-modal-secondary { padding: 14px; background-color: transparent; color: var(--color-text-medium); border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 1rem; transition: 0.2s;}
    .btn-modal-secondary:hover { background-color: var(--color-bg-body); color: var(--color-text-dark);}
    .status-card { max-width: 500px; margin: 15vh auto; padding: 48px 32px; background-color: #ffffff; border-radius: var(--radius-lg); border: 1px solid var(--color-border); text-align: center; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; align-items: center; border-top: 6px solid var(--color-primary);}
    .status-card.success { border-top-color: #10b981; }
    .status-card.error { border-top-color: #ef4444; }
    .status-icon-box { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 24px; }
    .status-icon-box.success { background-color: #dcfce7; color: #16a34a; }
    .status-icon-box.error { background-color: #fee2e2; color: #dc2626; }
    .status-title { color: var(--color-text-dark); margin: 0 0 12px; font-size: 2rem; font-weight: 800; }
    .status-message { color: var(--color-text-medium); font-size: 1.1rem; font-weight: 500; margin: 0;}
    .btn-action { text-decoration: none; display: inline-block; margin-top: 32px; padding: 14px 32px; background-color: var(--color-primary); color: #fff; border-radius: var(--radius-md); font-weight: 700; transition: 0.2s; border: none; cursor: pointer;}
    .btn-action:hover { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .error-alert { color: #b91c1c; background-color: #fef2f2; padding: 12px; border-radius: var(--radius-md); font-size: 0.9rem; margin-top: 16px; border: 1px solid #fecaca; }
    .loader { border: 4px solid var(--color-border); border-top: 4px solid var(--color-primary); border-radius: 50%; width: 48px; height: 48px; animation: spin 1s linear infinite; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
`;

export default BilikSuara;