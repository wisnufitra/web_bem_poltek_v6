import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { auth, db } from "../firebase/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore"; // onSnapshot dihapus karena tidak dipakai
import logo from "../assets/logo-bempoltek2.png";
import { ChevronDown } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { createStyleElement } from '../utils/cspSafeStyle';
import { styleSheet } from './Navbar.styles';
import { broadcastAuthChange } from '../utils/authSync';
import { useI18n } from '../i18n/I18nProvider';
import LanguageSwitcher from './LanguageSwitcher';

const Navbar = () => {
    const { t } = useI18n();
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

    // Tutup semua menu saat rute berganti (tombol Kembali/Maju peramban, tautan di dalam halaman) dan saat tekan Esc;
    // saat menu geser terbuka, halaman di belakangnya tidak ikut tergulir
    const location = useLocation();
    useEffect(() => {
        setMenuOpen(false);
        setProfileDropdownOpen(false);
        setInfoDropdownOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') { setMenuOpen(false); setProfileDropdownOpen(false); setInfoDropdownOpen(false); } };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (!menuOpen) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, [menuOpen]);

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
                <Link to="/admin" className={linkClass} onClick={closeAllMenus}>{t('nav.adminDashboard')}</Link>
                <Link to="/admin/profil" className={linkClass} onClick={closeAllMenus}>{t('nav.editProfile')}</Link>
                {role === 'master' && <Link to="/admin/manajemen-pengguna" className={linkClass} onClick={closeAllMenus}>{t('nav.userManagement')}</Link>}
            </>);
        } 
        // 2. PANITIA
        else if (role === 'panitia') {
            return (<>
                {eventId ? (
                    <Link to={`/panitia/${eventId}`} className={linkClass} onClick={closeAllMenus}>{t('nav.committeeDashboard')}</Link>
                ) : (
                    <span className={`${linkClass} disabled`} style={{opacity: 0.5, cursor: 'not-allowed'}}>{t('nav.committeeDashboard')}</span>
                )}
                {eventId && (
                   <Link to={`/panitia/${eventId}/profil`} className={linkClass} onClick={closeAllMenus}>{t('nav.editProfile')}</Link>
                )}
            </>);
        }
        // 3. MAHASISWA BIASA 
        else if (role === 'mahasiswa') { 
            return (<>
                <Link to="/admin" className={linkClass} onClick={closeAllMenus}>{t('nav.studentDashboard')}</Link>
                <Link to="/admin/profil" className={linkClass} onClick={closeAllMenus}>{t('nav.editProfile')}</Link>
            </>);
        }
        // 4. PEMILIH (Voters E-Voting Only)
        // Saya biarkan ini jika Anda masih butuh rute fallback untuk pemilih dari dropdown
        else if (role === 'pemilih') { 
            return (<>
                {/* rute pemilihan ada di bawah /admin; "/pemilihan" polos jatuh ke halaman 404 */}
                <Link to="/admin/pemilihan" className={linkClass} onClick={closeAllMenus}>{t('nav.evoting')}</Link>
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
                            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.home')}</NavLink>
                            <NavLink to="/struktur" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.structure')}</NavLink>
                            <NavLink to="/layanan" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.services')}</NavLink>
                            
                            <div className="nav-dropdown-container" ref={infoDropdownRef} onMouseEnter={() => setInfoDropdownOpen(true)} onMouseLeave={() => setInfoDropdownOpen(false)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setInfoDropdownOpen(false); }}>
                                <button className="nav-link nav-dropdown-toggle" aria-haspopup="true" aria-expanded={infoDropdownOpen} onClick={() => setInfoDropdownOpen(true)}><span>{t('nav.info')}</span><ChevronDown size={16} /></button>
                                {infoDropdownOpen && (
                                    <div className="nav-dropdown-menu">
                                        <Link to="/cara-memilih" className="dropdown-item" onClick={closeAllMenus}>{t('nav.howToVote')}</Link>
                                        <Link to="/kalender" className="dropdown-item" onClick={closeAllMenus}>{t('nav.calendar')}</Link>
                                        <Link to="/direktori" className="dropdown-item" onClick={closeAllMenus}>{t('nav.directory')}</Link>
                                        <Link to="/keterbukaan-informasi/anggaran" className="dropdown-item" onClick={closeAllMenus}>{t('nav.budget')}</Link>
                                        <Link to="/keterbukaan-informasi/program-kerja" className="dropdown-item" onClick={closeAllMenus}>{t('nav.programs')}</Link>
                                        <Link to="/keterbukaan-informasi/risalah-rapat" className="dropdown-item" onClick={closeAllMenus}>{t('nav.minutes')}</Link>
                                        <Link to="/keterbukaan-informasi/inventaris" className="dropdown-item" onClick={closeAllMenus}>{t('nav.assets')}</Link>
                                    </div>
                                )}
                            </div>
                            
                            <NavLink to="/berita" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.news')}</NavLink>
                            <NavLink to="/pengumuman" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.announcements')}</NavLink>
                            <NavLink to="/dokumen" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.documents')}</NavLink>
                            <NavLink to="/publikasi" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.publications')}</NavLink>
                            <NavLink to="/tentang" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={closeAllMenus}>{t('nav.about')}</NavLink>
                        </div>

                        <div className="nav-actions-group">
                            {/* Tombol E-Voting Desktop telah dihapus */}
                            <LanguageSwitcher />
                            {user && <NotificationBell profil={userData ? { ...userData, uid: userData.uid || user.uid } : null} />}
                            {user ? (
                                <div className="profile-container" ref={profileDropdownRef}>
                                    <button className="profile-button" aria-haspopup="true" aria-expanded={profileDropdownOpen} aria-label={userData?.namaTampilan || user.email} onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}>
                                        {userData?.foto ? <img src={userData.foto} alt="" /> : <div className="profile-initial">{(userData?.namaTampilan || 'U').charAt(0)}</div>}
                                    </button>
                                    {profileDropdownOpen && (
                                        <div className="profile-dropdown-menu">
                                            <div className="dropdown-header"><p className="dropdown-name">{userData?.namaTampilan}</p><p className="dropdown-email">{user.email}</p></div>
                                            {renderDropdownMenu(false)}
                                            <hr />
                                            <button onClick={handleLogout} className="dropdown-item logout">{t('nav.logout')}</button>
                                        </div>
                                    )}
                                </div>
                            ) : <Link to="/login" className="nav-button login" onClick={closeAllMenus}>{t('nav.login')}</Link>}
                        </div>
                    </div>

                    {/* Lonceng pengumuman di HP/tablet: dulu hanya ada di menu desktop sehingga pengguna login di HP tidak melihatnya */}
                    {user && <div className="mobile-bell"><NotificationBell profil={userData ? { ...userData, uid: userData.uid || user.uid } : null} /></div>}
                    <button className={`mobile-hamburger ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')} aria-expanded={menuOpen}>
                        <div className="line"></div><div className="line"></div><div className="line"></div>
                    </button>
                </div>
            </nav>
            
            {menuOpen && <div className="mobile-menu-overlay open" onClick={closeAllMenus}></div>}
            <div className={`mobile-menu-container ${menuOpen ? 'open' : ''}`} ref={mobileMenuRef}>
                <div className="mobile-menu-scroll">
                    <NavLink to="/" className="mobile-link" onClick={closeAllMenus}>{t('nav.home')}</NavLink>
                    <NavLink to="/struktur" className="mobile-link" onClick={closeAllMenus}>{t('nav.structure')}</NavLink>
                    <NavLink to="/layanan" className="mobile-link" onClick={closeAllMenus}>{t('nav.services')}</NavLink>
                    <hr/>
                    <span className="mobile-menu-heading">{t('nav.info')}</span>
                    <Link to="/cara-memilih" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.howToVote')}</Link>
                    <Link to="/kalender" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.calendar')}</Link>
                    <Link to="/direktori" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.directory')}</Link>
                    <NavLink to="/keterbukaan-informasi/anggaran" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.budget')}</NavLink>
                    <NavLink to="/keterbukaan-informasi/program-kerja" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.programs')}</NavLink>
                    <NavLink to="/keterbukaan-informasi/risalah-rapat" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.minutes')}</NavLink>
                    <NavLink to="/keterbukaan-informasi/inventaris" className="mobile-link sub-link" onClick={closeAllMenus}>{t('nav.assets')}</NavLink>
                    <hr/>
                    <NavLink to="/berita" className="mobile-link" onClick={closeAllMenus}>{t('nav.news')}</NavLink>
                    <NavLink to="/pengumuman" className="mobile-link" onClick={closeAllMenus}>{t('nav.announcements')}</NavLink>
                    <NavLink to="/dokumen" className="mobile-link" onClick={closeAllMenus}>{t('nav.documents')}</NavLink>
                    <NavLink to="/publikasi" className="mobile-link" onClick={closeAllMenus}>{t('nav.publications')}</NavLink>
                    <NavLink to="/tentang" className="mobile-link" onClick={closeAllMenus}>{t('nav.about')}</NavLink>
                    {/* Tombol E-Voting Mobile telah dihapus */}
                    <div className="mobile-lang"><LanguageSwitcher /></div>
                    <hr />
                    {user ? (<>
                        <div className="mobile-user">{userData?.namaTampilan ? `${userData.namaTampilan} · ` : ''}{user.email}</div>
                        {renderDropdownMenu(true)}
                        <button type="button" onClick={handleLogout} className="mobile-link logout">{t('nav.logout')}</button>
                    </>) : <NavLink to="/login" className="mobile-link" onClick={closeAllMenus}>{t('nav.login')}</NavLink>}
                </div>
            </div>
        </>
    );
};


export default Navbar;