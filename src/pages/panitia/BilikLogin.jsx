import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../../firebase/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';
import { usePetugasSession } from '../../utils/petugasAuth';
import { Monitor, AlertTriangle, Lock, Power, Loader2, CheckCircle2 } from 'lucide-react';
import InlineCss from '../../components/common/InlineCss';
import { cssStyles } from './BilikLogin.styles';

// --- MAIN COMPONENT ---
const BilikLogin = () => {
    const { eventId } = useParams();
    const navigate = useNavigate();
    // Petugas = akun Firebase Auth sungguhan (lihat src/utils/petugasAuth.js), bukan lagi sesi anonim + hash.
    const { petugas, loading, login, logout } = usePetugasSession(eventId, 'bilik');
    const profileError = '';

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const [tokenInput, setTokenInput] = useState('');
    const [validating, setValidating] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

    // --- VALIDASI TOKEN (Dipisah jadi fungsi mandiri) ---
    const validateToken = useCallback(async (code) => {
        setValidating(true);
        setStatusMessage({ type: 'loading', text: 'Memeriksa Token...' });

        try {
            // 1. Cek Token
            const kioskRef = doc(db, 'kiosk_tokens', code);
            const tokenSnap = await getDoc(kioskRef);

            if (!tokenSnap.exists()) throw new Error("Token tidak ditemukan.");

            const tokenData = tokenSnap.data();

            // 2. Validasi Rules
            if (tokenData.eventId !== eventId) throw new Error("Token salah event.");
            // expiredAtTs (Timestamp) adalah yang dicek firestore.rules saat suara masuk; ISO lama sebagai cadangan.
            const expiry = tokenData.expiredAtTs?.toDate ? tokenData.expiredAtTs.toDate() : new Date(tokenData.expiredAt);
            if (new Date() > expiry) throw new Error("Token kadaluarsa.");
            if (!tokenData.voterUid) throw new Error("Data korup.");

            // 3. Sukses
            setStatusMessage({ type: 'success', text: 'Token Valid. Mengalihkan...' });
            
            // Delay sedikit biar user lihat centang hijau sebelum pindah
            setTimeout(() => {
                navigate(`/voting/${eventId}`, { 
                    state: { 
                        kioskMode: true,
                        voterData: {
                            uid: tokenData.voterUid,
                            nama: tokenData.voterName,
                            prodi: tokenData.voterProdi,
                            tokenDocId: code
                        }
                    },
                    replace: true 
                });
            }, 800);

        } catch (error) {
            console.error(error);
            setStatusMessage({ type: 'error', text: error.code === 'permission-denied' ? 'Token tidak valid.' : error.message });
            setTokenInput(''); // Reset input
            
            // Efek getar UI
            const container = document.getElementById('slot-container');
            if(container) {
                container.classList.add('shake');
                setTimeout(() => container.classList.remove('shake'), 500);
            }
        } finally {
            setValidating(false);
        }
    }, [eventId, navigate]);

    // --- AUTO SUBMIT SAAT 6 DIGIT ---
    useEffect(() => {
        if (tokenInput.length === 6) {
            validateToken(tokenInput);
        }
    }, [tokenInput, validateToken]);

    // --- KEYBOARD LISTENER (Pengganti Tombol Layar) ---
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!petugas || validating) return;
            
            const key = e.key;
            
            // Hanya terima angka
            if (!isNaN(key) && key !== ' ') {
                if (tokenInput.length < 6) {
                    setTokenInput(prev => prev + key);
                    setStatusMessage({ type: '', text: '' }); // Clear error saat ngetik
                }
            } 
            // Hapus
            else if (key === 'Backspace') {
                setTokenInput(prev => prev.slice(0, -1));
                setStatusMessage({ type: '', text: '' });
            }
            // Reset total
            else if (key === 'Escape') {
                setTokenInput('');
                setStatusMessage({ type: '', text: '' });
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [petugas, tokenInput, validating]);


    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        const res = await login(username, password);
        if (!res.success) setErrorMsg(res.message);
    };

    if (loading) return <div className="kiosk-container center"><Loader2 className="spin" size={40}/></div>;

    // --- VIEW 1: LOGIN PETUGAS ---
    if (!petugas) {
        return (
            <div className="kiosk-container center login-bg">
                <div className="login-card">
                    <div className="icon-box"><Monitor size={32} /></div>
                    <h2>Aktivasi Kiosk</h2>
                    <p>Login Petugas Bilik</p>
                    {errorMsg && <div className="alert-box">{errorMsg}</div>}
                    <form onSubmit={handleLogin}>
                        <input maxLength={300} className="kiosk-input" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
                        <input maxLength={128} className="kiosk-input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
                        <button className="kiosk-btn">Aktifkan</button>
                    </form>
                </div>
                <InlineCss css={cssStyles} />
            </div>
        );
    }

    // --- VIEW 2: STANDBY MINIMALIS (Tanpa Tombol) ---
    return (
        <div className="kiosk-container standby-bg">
            <div className="top-bar">
                <div className="status-chip">
                    <div className="dot"></div> Standby
                </div>
                <button onClick={logout} className="logout-hidden" title="Matikan"><Power size={18}/></button>
            </div>

            {profileError && (
                <div className="alert-box" style={{position: 'absolute', top: 90, left: '50%', transform: 'translateX(-50%)', zIndex: 20, display: 'flex', alignItems: 'center', gap: 8}}>
                    <AlertTriangle size={16} /> {profileError}
                </div>
            )}

            <div className="content-center">
                <div className="lock-animation">
                    {validating ? <Loader2 size={64} className="spin icon-state" /> : 
                     statusMessage.type === 'success' ? <CheckCircle2 size={64} className="icon-state success" /> :
                     <Lock size={64} className="icon-state idle" />}
                </div>

                <h1 className="title-text">
                    {statusMessage.type === 'success' ? 'Berhasil!' : 'Masukkan Kode Token'}
                </h1>
                <p className="subtitle-text">
                    {statusMessage.type === 'error' ? 
                        <span className="text-error"><AlertTriangle size={14} style={{display:'inline'}}/> {statusMessage.text}</span> : 
                        (statusMessage.type === 'loading' ? 'Sedang memverifikasi data...' : 'Ketik 6 digit kode dari meja registrasi')
                    }
                </p>

                {/* SLOT TOKEN DISPLAY */}
                <div id="slot-container" className={`slot-container ${statusMessage.type}`}>
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className={`slot-box ${tokenInput[i] ? 'filled' : ''} ${validating ? 'processing' : ''}`}>
                            {tokenInput[i] || ''}
                        </div>
                    ))}
                </div>
            </div>

            <div className="footer-instruction">
                Gunakan Keyboard Fisik / Keypad untuk mengetik
            </div>

            <InlineCss css={cssStyles} />
        </div>
    );
};


export default BilikLogin;