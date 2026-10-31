import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { auth, db } from "../firebase/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore"; // onSnapshot dihapus karena tidak dipakai
import logo from "../assets/logo-bempoltek2.png";
import { ChevronDown } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { createStyleElement } from '../utils/cspSafeStyle';
import { styleSheet } from './Navbar.styles';
import { broadcastAuthChange } from '../utils/authSync';

const Navbar = () => {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
    const [infoDropdownOpen, setInfoDropdownOpen] = useState(false);

    const navigate = useNavigate();
    const profileDropdownRef = useRef(null);
    const infoDropdownRef = useRef(null);
    const mobileMenuRef = useRef(null);

    const closeAllMenus = () => {
        setMenuOpen(false);
        setProfileDropdownOpen(false);
        setInfoDropdownOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) setProfileDropdownOpen(false);
            if (infoDropdownRef.current && !infoDropdownRef.current.contains(event.target)) setInfoDropdownOpen(false);
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target) && !event.target.closest('.mobile-hamburger')) setMenuOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        // --- 1. LISTENER AUTH & DATA USER ---
        const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => { 
            // Akun yang emailnya belum diverifikasi (mis. pendaftar yang sedang menunggu di layar "cek email") diperlakukan seperti
            // belum masuk: tanpa avatar, menu akun, atau lonceng pengumuman, dan tanpa membaca data apa pun.
            if (!currentUser || !currentUser.emailVerified) {
                setUser(null);
                setUserData(null);
                return;
            }
            setUser(currentUser);

            setUserData(null);
            
            try {
                // Cek di collection 'users'
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDocSnap = await getDoc(userDocRef);

                if (userDocSnap.exists()) {
                    const data = userDocSnap.data();
                    const finalRole = data.role || data.role_global || 'mahasiswa';
                    
                    setUserData({
                        ...data,
                        role: finalRole 
                    });
                } else {
                    // Cek di collection 'voters' (fallback)
                    const voterDocRef = doc(db, 'voters', currentUser.uid);
                    const voterDocSnap = await getDoc(voterDocRef);

                    if (voterDocSnap.exists()) {
                        const voterData = voterDocSnap.data();
                        setUserData({
                            namaTampilan: voterData.namaLengkap || 'Pemilih',
                            foto: voterData.fotoUrl || null,
                            role: 'pemilih',
                            eventId: voterData.eventId 
                        });
                    }
                }
            } catch (err) {
                console.warn("Gagal memuat profil user (Mungkin masalah koneksi/rules)", err);
            }
        });

        // --- 2. LISTENER SETTINGS (E-VOTING ON/OFF) TELAH DIHAPUS ---

        // --- 3. CSS INJECTION ---
        const styleTag = createStyleElement();
        styleTag.id = 'navbar-styles';
        styleTag.innerHTML = styleSheet;
        document.head.appendChild(styleTag);

        // Cleanup function
        return () => {
            unsubscribeAuth();
            const styleEl = document.getElementById('navbar-styles');
            if (styleEl) styleEl.parentNode.removeChild(styleEl);
        };
    }, []);

    const handleLogout = () => {
        signOut(auth).then(() => { broadcastAuthChange('logout'); closeAllMenus(); navigate("/"); });
    };
    
    const renderDropdownMenu = (isMobile = false) => {
        if (!userData) return null;
        
        const role = userData.role || userData.role_global; 
        const { eventId } = userData; 
        const linkClass = isMobile ? "mobile-link" : "dropdown-item";

        // 1. MASTER / ADMIN ORGANISASI
        if (role === 'admin' || role === 'master') {
            return (<>
                <Link to="/admin" className={linkClass} onClick={closeAllMenus}>Dashboard Admin</Link>
                <Link to="/admin/profil" className={linkClass} onClick={closeAllMenus}>Edit Profil</Link>
                {role === 'master' && <Link to="/admin/verifikasi-pengguna" className={linkClass} onClick={closeAllMenus}>Kelola Pengguna</Link>}
            </>);
        } 
        // 2. PANITIA
        else if (role === 'panitia') {
            return (<>
                {eventId ? (
                    <Link to={`/panitia/${eventId}`} className={linkClass} onClick={closeAllMenus}>Dashboard Panitia</Link>
                ) : (
                    <span className={`${linkClass} disabled`} style={{opacity: 0.5, cursor: 'not-allowed'}}>Dashboard Panitia</span>
                )}
                {eventId && (
                   <Link to={`/panitia/${eventId}/profil`} className={linkClass} onClick={closeAllMenus}>Edit Profil</Link>
                )}
            </>);
        }
        // 3. MAHASISWA BIASA 
        else if (role === 'mahasiswa') { 
            return (<>
                <Link to="/admin" className={linkClass} onClick={closeAllMenus}>Dashboard Mahasiswa</Link>
                <Link to="/admin/profil" className={linkClass} onClick={closeAllMenus}>Edit Profil</Link>
            </>);
        }
        // 4. PEMILIH (Voters E-Voting Only)
        // Saya biarkan ini jika Anda masih butuh rute fallback untuk pemilih dari dropdown
        else if (role === 'pemilih') { 
            return (<>
                <Link to="/pemilihan" className={linkClass} onClick={closeAllMenus}>E-Voting</Link>
            </>);
        }
        
        return null;
    };

    return (
        <>
            <nav className="main-navbar">
                <div className="nav-content">
                    <Link to="/" className="logo-container" onClick={closeAllMenus}>
                        <img src={logo} alt="Logo BEM" />
                    </Link>
                    
                    <div className="desktop-menu">
                        <div className="nav-links-group">
                            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Beranda</NavLink>
                            <NavLink to="/struktur" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Struktur</NavLink>
                            <NavLink to="/layanan" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Layanan</NavLink>
                            
                            <div className="nav-dropdown-container" ref={infoDropdownRef} onMouseEnter={() => setInfoDropdownOpen(true)} onMouseLeave={() => setInfoDropdownOpen(false)}>
                                <button className="nav-link nav-dropdown-toggle"><span>Informasi</span><ChevronDown size={16} /></button>
                                {infoDropdownOpen && (
                                    <div className="nav-dropdown-menu">
                                        <Link to="/kalender" className="dropdown-item" onClick={closeAllMenus}>Penanggalan KM</Link>
                                        <Link to="/keterbukaan-informasi/anggaran" className="dropdown-item" onClick={closeAllMenus}>Transparansi Anggaran</Link>
                                        <Link to="/keterbukaan-informasi/program-kerja" className="dropdown-item" onClick={closeAllMenus}>Program Kerja</Link>
                                        <Link to="/keterbukaan-informasi/risalah-rapat" className="dropdown-item" onClick={closeAllMenus}>Risalah Rapat</Link>
                                        <Link to="/keterbukaan-informasi/inventaris" className="dropdown-item" onClick={closeAllMenus}>Inventaris Aset</Link>
                                    </div>
                                )}
                            </div>
                            
                            <NavLink to="/berita" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Berita</NavLink>
                            <NavLink to="/pengumuman" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Pengumuman</NavLink>
                            <NavLink to="/dokumen" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Dokumen</NavLink>
                            <NavLink to="/publikasi" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Publikasi</NavLink>
                            <NavLink to="/tentang" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>Tentang</NavLink>
                        </div>

                        <div className="nav-actions-group">
                            {/* Tombol E-Voting Desktop telah dihapus */}
                            {user && <NotificationBell profil={userData ? { ...userData, uid: userData.uid || user.uid } : null} />}
                            {user ? (
                                <div className="profile-container" ref={profileDropdownRef}>
                                    <button className="profile-button" onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}>
                                        {userData?.foto ? <img src={userData.foto} alt="Profil" /> : <div className="profile-initial">{(userData?.namaTampilan || 'U').charAt(0)}</div>}
                                    </button>
                                    {profileDropdownOpen && (
                                        <div className="profile-dropdown-menu">
                                            <div className="dropdown-header"><p className="dropdown-name">{userData?.namaTampilan}</p><p className="dropdown-email">{user.email}</p></div>
                                            {renderDropdownMenu(false)}
                                            <hr />
                                            <button onClick={handleLogout} className="dropdown-item logout">Logout</button>
                                        </div>
                                    )}
                                </div>
                            ) : <Link to="/login" className="nav-button login" onClick={closeAllMenus}>Login</Link>}
                        </div>
                    </div>

                    <button className={`mobile-hamburger ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'} aria-expanded={menuOpen}>
                        <div className="line"></div><div className="line"></div><div className="line"></div>
                    </button>
                </div>
            </nav>
            
            {menuOpen && <div className="mobile-menu-overlay open" onClick={closeAllMenus}></div>}
            <div className={`mobile-menu-container ${menuOpen ? 'open' : ''}`} ref={mobileMenuRef}>
                <div className="mobile-menu-scroll">
                    <NavLink to="/" className="mobile-link" onClick={closeAllMenus}>Beranda</NavLink>
                    <NavLink to="/struktur" className="mobile-link" onClick={closeAllMenus}>Struktur</NavLink>
                    <NavLink to="/layanan" className="mobile-link" onClick={closeAllMenus}>Layanan</NavLink>
                    <hr/>
                    <span className="mobile-menu-heading">Informasi</span>
                    <Link to="/kalender" className="mobile-link sub-link" onClick={closeAllMenus}>Penanggalan KM</Link>
                    <NavLink to="/keterbukaan-informasi/anggaran" className="mobile-link sub-link" onClick={closeAllMenus}>Transparansi Anggaran</NavLink>
                    <NavLink to="/keterbukaan-informasi/program-kerja" className="mobile-link sub-link" onClick={closeAllMenus}>Program Kerja</NavLink>
                    <NavLink to="/keterbukaan-informasi/risalah-rapat" className="mobile-link sub-link" onClick={closeAllMenus}>Risalah Rapat</NavLink>
                    <NavLink to="/keterbukaan-informasi/inventaris" className="mobile-link sub-link" onClick={closeAllMenus}>Inventaris Aset</NavLink>
                    <hr/>
                    <NavLink to="/berita" className="mobile-link" onClick={closeAllMenus}>Berita</NavLink>
                    <NavLink to="/pengumuman" className="mobile-link" onClick={closeAllMenus}>Pengumuman</NavLink>
                    <NavLink to="/dokumen" className="mobile-link" onClick={closeAllMenus}>Dokumen</NavLink>
                    <NavLink to="/publikasi" className="mobile-link" onClick={closeAllMenus}>Publikasi</NavLink>
                    <NavLink to="/tentang" className="mobile-link" onClick={closeAllMenus}>Tentang</NavLink>
                    {/* Tombol E-Voting Mobile telah dihapus */}
                    <hr />
                    {user && userData ? (<>
                        {renderDropdownMenu(true)}
                        <a href="/login" onClick={(e) => { e.preventDefault(); handleLogout(); }} className="mobile-link logout">Logout</a>
                    </>) : <NavLink to="/login" className="mobile-link" onClick={closeAllMenus}>Login</NavLink>}
                </div>
            </div>
        </>
    );
};


export default Navbar;