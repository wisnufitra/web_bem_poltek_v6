import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { db } from '../../firebase/firebaseConfig';
import { doc, setDoc, deleteDoc, serverTimestamp, Timestamp, onSnapshot, collection, query, where } from 'firebase/firestore';
import { usePetugasSession } from '../../utils/petugasAuth';
import {
  Search,
  LogOut,
  Ticket,
  AlertCircle,
  CheckCircle2,
  Monitor,
  HelpCircle,
  XCircle,
  User,
  Activity,
  Clock,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
  Lock,
} from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import { notify, confirmAsync } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1, INLINE_CSS_2 } from './RegistrasiPage.styles';

// Token 6 digit kriptografis (bukan Math.random). Kode tabrakan tidak menimpa token lain karena
// firestore.rules melarang update kiosk_tokens -- handleGenerateToken mencoba ulang dengan kode baru.
const generateToken = () => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return String(100000 + (buf[0] % 900000));
};

// --- MAIN COMPONENT ---
const RegistrasiPage = () => {
    const { eventId } = useParams();
    // Petugas = akun Firebase Auth sungguhan (lihat src/utils/petugasAuth.js), bukan lagi sesi anonim + hash.
    const { petugas, login, logout } = usePetugasSession(eventId, 'registrasi');
    const isProfileReady = !!petugas;
    const profileError = '';
    
    // State
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [eventData, setEventData] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedToken, setGeneratedToken] = useState(null);
    const [assignedBooth, setAssignedBooth] = useState(1);
    const [selectedVoter, setSelectedVoter] = useState(null);
    const [activeTokens, setActiveTokens] = useState([]);
    const [totalVoted, setTotalVoted] = useState(0);
    const [networkQuality, setNetworkQuality] = useState('unknown'); 
    const [networkInfo, setNetworkInfo] = useState({ speed: 0 });

    // Network Monitoring
    useEffect(() => {
        const handleConnectionChange = () => {
            if (!navigator.onLine) { setNetworkQuality('offline'); return; }
            const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (connection) {
                const speed = connection.downlink; 
                const rtt = connection.rtt; 
                setNetworkInfo({ speed: speed });
                if (rtt > 500 || speed < 0.5) setNetworkQuality('poor'); 
                else if (rtt > 150 || speed < 2) setNetworkQuality('good'); 
                else setNetworkQuality('excellent'); 
            } else { setNetworkQuality('excellent'); }
        };
        window.addEventListener('online', handleConnectionChange);
        window.addEventListener('offline', handleConnectionChange);
        if (navigator.connection) navigator.connection.addEventListener('change', handleConnectionChange);
        handleConnectionChange();
        return () => {
            window.removeEventListener('online', handleConnectionChange);
            window.removeEventListener('offline', handleConnectionChange);
            if (navigator.connection) navigator.connection.removeEventListener('change', handleConnectionChange);
        };
    }, []);

    // Load Data
    useEffect(() => {
        if (petugas && eventId) {
            const docRef = doc(db, 'pemilihan_events', eventId);
            const unsub = onSnapshot(docRef, (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setEventData(data);
                    const votedCount = Object.values(data.pemilihInfo || {}).filter(p => p.telahMemilih).length;
                    setTotalVoted(votedCount);
                }
            }, (error) => { reportSnapshotError(error, 'pages/panitia/RegistrasiPage'); });
            return () => unsub();
        }
    }, [petugas, eventId]);

    useEffect(() => {
        if (petugas && isProfileReady && eventId) {
            const q = query(collection(db, 'kiosk_tokens'), where('eventId', '==', eventId));
            const unsubTokens = onSnapshot(q, (snapshot) => {
                const tokens = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                tokens.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
                setActiveTokens(tokens);
            }, (err) => console.log("Menunggu sinkronisasi..."));
            return () => unsubTokens();
        }
    }, [petugas, isProfileReady, eventId]);

    // Handlers
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        setIsLoggingIn(true);
        const result = await login(username, password);
        if (!result.success) setLoginError(result.message);
        setIsLoggingIn(false);
    };

    const handleSearch = (e) => {
        const queryText = e.target.value;
        setSearchQuery(queryText);
        
        if (!eventData || !eventData.pemilih || queryText.length < 3) {
            setSearchResults([]);
            return;
        }

        const results = eventData.pemilih.filter(p => 
            p.nama.toLowerCase().includes(queryText.toLowerCase()) || 
            (p.nim && p.nim.includes(queryText))
        );
        
        const enrichedResults = results.map(p => {
            const info = eventData.pemilihInfo?.[p.uid];
            const activeToken = activeTokens.find(t => t.voterUid === p.uid);
            return { ...p, hasVoted: info?.telahMemilih || false, activeToken: activeToken };
        });

        setSearchResults(enrichedResults.slice(0, 5));
    };

    const handleBatalkanToken = async (tokenDocId) => {
        if (!await confirmAsync("Batalkan token ini? Pemilih harus antri ulang.")) return;
        try { await deleteDoc(doc(db, 'kiosk_tokens', tokenDocId)); } catch (error) { notify("Gagal membatalkan token."); }
    };

    const handleGenerateToken = async (voter) => {
        if (!eventData?.isOfflineMode) { notify("Mode Offline sedang tidak aktif."); return; }
        if (voter.hasVoted) return;
        
        if (voter.activeToken) {
            const confirm = await confirmAsync(`Pemilih ini SUDAH punya token aktif (${voter.activeToken.token}). Ganti baru?`);
            if (!confirm) return;
            try { await deleteDoc(doc(db, 'kiosk_tokens', voter.activeToken.id)); } catch (e) { console.error(e); }
        }
        
        setIsGenerating(true);
        try {
            const totalBilik = eventData.jumlahBilik || 1;
            const nextBooth = (activeTokens.length % totalBilik) + 1;
            const expiredAt = new Date();
            expiredAt.setMinutes(expiredAt.getMinutes() + 5);

            // Coba kode baru kalau tabrakan (firestore.rules menolak menimpa token yang sudah ada).
            let token = null;
            for (let attempt = 0; attempt < 6 && !token; attempt++) {
                const candidate = generateToken();
                try {
                    await setDoc(doc(db, 'kiosk_tokens', candidate), {
                        token: candidate,
                        eventId: eventId,
                        voterUid: voter.uid,
                        voterName: voter.nama,
                        voterProdi: voter.prodi,
                        booth: nextBooth,
                        createdAt: serverTimestamp(),
                        expiredAt: expiredAt.toISOString(),
                        // Timestamp ini yang divalidasi firestore.rules saat suara kiosk masuk
                        expiredAtTs: Timestamp.fromDate(expiredAt),
                        createdBy: petugas.username
                    });
                    token = candidate;
                } catch (e) {
                    if (e?.code !== 'permission-denied' || attempt === 5) throw e;
                }
            }

            setGeneratedToken(token);
            setAssignedBooth(nextBooth);
            setSelectedVoter(voter);
        } catch (error) {
            notify(`Gagal membuat token: ${error.message}`);
        } finally {
            setIsGenerating(false);
        }
    };

    const closeTokenModal = () => {
        setGeneratedToken(null);
        setSelectedVoter(null);
        setSearchQuery('');
        setSearchResults([]);
    };

    const renderSignalBadge = () => {
        let colorClass = 'good';
        let text = 'Online';
        if (networkQuality === 'offline') { colorClass = 'offline'; text = 'Offline'; }
        else if (networkQuality === 'poor') { colorClass = 'poor'; text = `Lemah (${networkInfo.speed}M)`; }
        else if (networkQuality === 'excellent') { colorClass = 'excellent'; text = 'Stabil'; }

        return <div className={`signal-pill ${colorClass}`}>{networkQuality === 'offline' ? <WifiOff size={12}/> : <Wifi size={12}/>} {text}</div>;
    };

    const isOfflineActive = eventData?.isOfflineMode;

    // ---------------- VIEW: LOGIN PAGE ----------------
    if (!petugas) {
        return (
            <div className="login-wrapper">
                <div className="login-card">
                    <div className="login-header">
                        <div className="brand-icon"><Ticket size={32} strokeWidth={2}/></div>
                        <h1>Akses Kiosk</h1>
                        <p>Masuk untuk mengelola antrian pemilihan</p>
                    </div>
                    {loginError && <div className="error-banner"><AlertCircle size={16}/> {loginError}</div>}
                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label>Username</label>
                            <div className="input-container">
                                <User size={18} className="input-icon"/>
                                <input maxLength={300} type="text" placeholder="ID Petugas" value={username} onChange={e => setUsername(e.target.value)} autoFocus required />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Password</label>
                            <div className="input-container">
                                <Lock size={18} className="input-icon"/>
                                <input maxLength={128} type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
                            </div>
                        </div>
                        <button type="submit" className="btn-primary" disabled={isLoggingIn}>
                            {isLoggingIn ? <RefreshCw className="spin" size={18}/> : 'Masuk Sistem'}
                        </button>
                    </form>
                    <div className="login-footer">
                        {renderSignalBadge()}
                        <span className="secure-tag"><Lock size={10}/> Enkripsi TLS</span>
                    </div>
                </div>
                <InlineCss css={INLINE_CSS_1} />
            </div>
        );
    }

    // ---------------- VIEW: DASHBOARD PAGE ----------------
    return (
        <div className="dashboard-container">
            <header className="top-bar">
                <div className="top-left">
                    <div className="logo-pill"><Ticket size={18}/></div>
                    <div>
                        <h1 className="app-name">Pos Registrasi</h1>
                        <span className="event-name">{eventData?.namaEvent || 'Memuat...'}</span>
                    </div>
                </div>
                <div className="top-right">
                    {renderSignalBadge()}
                    <div className="user-profile">
                        <div className="avatar">{petugas.username.charAt(0).toUpperCase()}</div>
                        <span className="username">{petugas.username}</span>
                    </div>
                    <button onClick={logout} className="btn-icon-only" title="Keluar"><LogOut size={18}/></button>
                </div>
            </header>

            {profileError && (
                <div className="warning-banner" style={{background: '#fef2f2', borderBottomColor: '#fecaca', color: '#b91c1c'}}>
                    <AlertCircle size={20}/>
                    <div>
                        <strong>Sesi Bermasalah</strong>
                        <p>{profileError}</p>
                    </div>
                </div>
            )}

            {!isOfflineActive && (
                <div className="warning-banner">
                    <AlertCircle size={20}/>
                    <div>
                        <strong>Mode Offline Nonaktif</strong>
                        <p>Pembuatan token baru ditutup sementara oleh Admin.</p>
                    </div>
                </div>
            )}

            <main className="main-grid">
                {/* LEFT COLUMN: SEARCH & RESULTS */}
                <section className="search-panel">
                    <div className="search-box-wrapper">
                        <div className="search-input-group">
                            <Search className="search-icon" size={20}/>
                            <input maxLength={300} 
                                value={searchQuery} 
                                onChange={handleSearch} 
                                placeholder="Cari Nama atau NIM Pemilih..." 
                                autoFocus 
                                disabled={!isOfflineActive} 
                            />
                            {searchQuery && <button aria-label="Tutup" onClick={() => {setSearchQuery(''); setSearchResults([])}} className="clear-btn"><XCircle size={16}/></button>}
                        </div>
                        <p className="helper-text">Masukkan minimal 3 karakter untuk pencarian cepat.</p>
                    </div>

                    <div className="results-container">
                        {searchResults.length > 0 ? (
                            <div className="results-list">
                                {searchResults.map(voter => (
                                    <div key={voter.uid} className={`voter-item ${voter.hasVoted ? 'status-voted' : ''} ${voter.activeToken ? 'status-token' : ''}`}>
                                        <div className="voter-info">
                                            <div className="voter-icon">{voter.hasVoted ? <CheckCircle2 size={20}/> : <User size={20}/>}</div>
                                            <div>
                                                <div className="voter-name">{voter.nama}</div>
                                                <div className="voter-details">{voter.nim} • {voter.prodi}</div>
                                            </div>
                                        </div>
                                        <div className="voter-action">
                                            {voter.hasVoted ? (
                                                <span className="badge-voted">Selesai</span>
                                            ) : voter.activeToken ? (
                                                <div className="token-actions">
                                                    <div className="token-display">
                                                        <span>TOKEN</span>
                                                        <strong>{voter.activeToken.token}</strong>
                                                    </div>
                                                    <button onClick={() => handleGenerateToken(voter)} className="btn-icon secondary" title="Regenerate"><RefreshCw size={16}/></button>
                                                    <button onClick={() => handleBatalkanToken(voter.activeToken.id)} className="btn-icon danger" title="Hapus"><Trash2 size={16}/></button>
                                                </div>
                                            ) : (
                                                <button onClick={() => handleGenerateToken(voter)} className="btn-issue-token" disabled={isGenerating || !isOfflineActive}>
                                                    <Ticket size={16}/> Buat Token
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="empty-placeholder">
                                <div className="placeholder-icon">
                                    {searchQuery.length > 0 ? <AlertCircle size={40} strokeWidth={1}/> : <Monitor size={40} strokeWidth={1}/>}
                                </div>
                                <h3>{searchQuery.length > 0 ? 'Data Tidak Ditemukan' : 'Siap Melayani'}</h3>
                                <p>{searchQuery.length > 0 ? 'Coba kata kunci lain atau pastikan NIM benar.' : 'Gunakan kolom pencarian di atas.'}</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* RIGHT COLUMN: STATS & QUEUE */}
                <aside className="info-panel">
                    <div className="stat-card">
                        <div className="card-header">
                            <Activity size={16}/> <span>Status Kiosk</span>
                        </div>
                        <div className="stat-numbers">
                            <div className="stat-item">
                                <span className="val">{activeTokens.length}</span>
                                <span className="lbl">Antrian</span>
                            </div>
                            <div className="stat-divider"></div>
                            <div className="stat-item">
                                <span className="val">{totalVoted}</span>
                                <span className="lbl">Selesai</span>
                            </div>
                        </div>
                        <div className="status-indicator">
                            <div className={`dot ${isOfflineActive ? 'green' : 'red'}`}></div>
                            {isOfflineActive ? 'Sistem Aktif' : 'Sistem Nonaktif'}
                        </div>
                    </div>

                    {activeTokens.length > 0 && (
                        <div className="queue-card">
                            <div className="card-header">
                                <Clock size={16}/> <span>Sedang di Bilik</span>
                            </div>
                            <div className="queue-list">
                                {activeTokens.map(t => (
                                    <div key={t.token} className="queue-row">
                                        <div className="q-info">
                                            <span className="q-name">{t.voterName}</span>
                                            <span className="q-booth">Bilik {t.booth}</span>
                                        </div>
                                        <span className="q-token">{t.token}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="tips-card">
                        <div className="card-header"><HelpCircle size={16}/> <span>Panduan</span></div>
                        <ul>
                            <li>Pastikan identitas fisik pemilih sesuai (KTM).</li>
                            <li>Token hanya berlaku <strong>5 menit</strong>.</li>
                            <li>Jika token hangus, buatkan token baru.</li>
                        </ul>
                    </div>
                </aside>
            </main>

            {/* TICKET MODAL */}
            {generatedToken && (
                <div className="modal-overlay">
                    <div className="ticket-paper">
                        <div className="ticket-top">
                            <div className="ticket-heading">AKSES BILIK SUARA</div>
                            <h2 className="voter-name-large">{selectedVoter?.nama}</h2>
                            <div className="voter-nim-pill">{selectedVoter?.nim}</div>
                        </div>
                        <div className="ticket-rip">
                            <div className="rip-circle left"></div>
                            <div className="rip-line"></div>
                            <div className="rip-circle right"></div>
                        </div>
                        <div className="ticket-bottom">
                            <div className="booth-assignment">
                                <span className="label">MENUJU KE</span>
                                <div className="booth-number">BILIK {assignedBooth}</div>
                            </div>
                            <div className="token-code-wrapper">
                                <span className="label">KODE TOKEN</span>
                                <div className="token-digits">
                                    {generatedToken.split('').map((char, i) => (
                                        <span key={i} className="digit">{char}</span>
                                    ))}
                                </div>
                            </div>
                            <div className="ticket-actions">
                                <div className="timer-hint"><Clock size={14}/> Berlaku 5 Menit</div>
                                <button onClick={closeTokenModal} className="btn-print-done">Selesai & Tutup</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <InlineCss css={INLINE_CSS_2} />
        </div>
    );
};

export default RegistrasiPage;