// src/layouts/AdminLayout.js
import React, { useState, useEffect, createContext, useContext, useMemo } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import LoadingSpinner from '../components/LoadingSpinner';
import NotificationBell from '../components/NotificationBell';

import {
    LayoutDashboard, Network, Newspaper, FolderKanban, Handshake,
    Archive, CalendarDays, FileCheck2, Users, Vote, Info, LogOut, Menu, X,
    ChevronDown, Landmark, ClipboardList, Settings, CheckCircle2, UserCheck,
    ShieldCheck, FileText, AlertTriangle, Briefcase, Building2, ChevronsUpDown,
    BookOpenCheck, MessageCircle, UploadCloud, Mail, House, PieChart,
    ListChecks, Box, BarChart3, Megaphone, Clock3, ShieldAlert, Search
} from 'lucide-react';
import { notify } from '../utils/notify';
import { createStyleElement } from '../utils/cspSafeStyle';
import { broadcastAuthChange } from '../utils/authSync';

const AdminContext = createContext();
export const useAdmin = () => useContext(AdminContext);

// Layar penjelasan untuk kondisi akun "menunggu approval" atau "akses ditolak".
// Dipakai sebagai pengganti alert() + logout paksa: penjelasan tampil dulu di
// UI, dan logout (jika diperlukan) dilakukan atas pilihan user sendiri lewat tombol.
const AccessStatusScreen = ({ icon, tone, title, message, onLogout }) => {
    const isPending = tone === 'pending';
    const accentColor = isPending ? '#d97706' : '#dc2626';
    const accentBg = isPending ? '#fffbeb' : '#fef2f2';
    const accentBorder = isPending ? '#fde68a' : '#fecaca';

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center',
            padding: '24px', backgroundColor: '#f8fafc', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box'
        }}>
            <div style={{
                background: '#ffffff', width: '100%', maxWidth: '460px', borderRadius: '16px',
                border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)',
                padding: '40px 32px', textAlign: 'center', boxSizing: 'border-box'
            }}>
                <div style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: '64px', height: '64px', borderRadius: '18px',
                    background: accentBg, color: accentColor, border: `1px solid ${accentBorder}`, marginBottom: '20px'
                }}>
                    {icon}
                </div>
                <h1 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0f172a', margin: '0 0 12px 0' }}>{title}</h1>
                <p style={{ fontSize: '0.95rem', color: '#475569', lineHeight: 1.6, margin: '0 0 28px 0' }}>{message}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button
                        onClick={onLogout}
                        style={{
                            width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1',
                            background: '#f8fafc', color: '#334155', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer'
                        }}
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
};

const AdminLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    
    const [profil, setProfil] = useState(null);
    const [sysConfig, setSysConfig] = useState(null);
    const [loading, setLoading] = useState(true);
    // 'checking' | 'ok' | 'pending' | 'denied' -- dipakai untuk membedakan
    // akun yang masih menunggu approval admin (bukan error) dari akun yang
    // benar-benar tidak berhak akses, supaya tidak langsung alert()+logout paksa.
    const [accessStatus, setAccessStatus] = useState('checking');
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [openMenus, setOpenMenus] = useState({});
    const [activeRoleIndex, setActiveRoleIndex] = useState(0);
    const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
    const [menuSearch, setMenuSearch] = useState('');

    const MAIN_HEADER_HEIGHT = '8px'; 
    const REAL_NAVBAR_HEIGHT = '88px';

    // 1. Auto-Open Dropdown logic
    useEffect(() => {
        if (['/admin/anggaran', '/admin/proker', '/admin/risalah', '/admin/aset-bem'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, keterbukaanInformasi: true }));
        }
        if (['/admin/struktur', '/admin/dokumen', '/admin/layanan', '/admin/kelola-tentang', '/admin/kelola-berita'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, kelolaWebsite: true }));
        }
        if (location.pathname.includes('/admin/evoting/')) {
            setOpenMenus(prev => ({ ...prev, kelolaEVoting: true }));
        }
        if (['/admin/pemilihan', '/admin/dashboard-pemilih', '/admin/hasil'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, portalEVoting: true }));
        }
        // PENINGKATAN UI (2026-07-28): grup2 di bawah ini dulu dirender FLAT (selalu terbuka
        // penuh, tidak collapsible) -- untuk Master yang melihat SEMUA grup sekaligus, sidebar
        // jadi sangat panjang & butuh banyak scroll. Sekarang semua grup collapsible konsisten
        // (lihat render <nav> di bawah), jadi auto-open berbasis rute aktif diperluas ke semuanya.
        if (['/admin/kelola-penanggalan', '/admin/peminjaman-sc', '/admin/settings', '/admin/kelola-form-berkas'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, birokrasiPusat: true }));
        }
        if (['/admin/organisasi', '/admin/verifikasi-pengguna', '/admin/kelola-admin', '/admin/manajemen-voting', '/admin/konfigurasi-sistem', '/admin/config-sistem', '/admin/konfigurasi-wa'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, masterMenu: true }));
        }
        if (['/admin/perencanaan-rkt', '/admin/program-divisi', '/admin/pengajuan-surat', '/admin/verifikasi-internal', '/admin/verifikasi-rkt', '/admin/verifikasi-eksternal'].some(path => location.pathname.startsWith(path))) {
            setOpenMenus(prev => ({ ...prev, manajemenKegiatan: true }));
        }
        if (location.pathname.startsWith('/admin/publikasi')) {
            setOpenMenus(prev => ({ ...prev, akademikPublikasi: true }));
        }
    }, [location.pathname]);

    // 2. Auth & Profile listener
    // BUG FIX (Tahap 3, 2026-10-21): fungsi pembersih (`return () => { unsubProfile(); unsubConfig(); }`) dulu ada DI
    // DALAM callback onAuthStateChanged -- nilai return callback itu diabaikan Firebase, jadi listener onSnapshot
    // profil & konfigurasi TIDAK PERNAH dilepas: bocor setiap mount, dan tetap hidup setelah logout (menghasilkan
    // error permission-denied + bacaan Firestore sia-sia). Sekarang unsubscribe disimpan di variabel dan dilepas
    // saat user berganti/logout maupun saat komponen unmount.
    useEffect(() => {
        let unsubProfile = null;
        let unsubConfig = null;
        const detach = () => {
            if (unsubProfile) { unsubProfile(); unsubProfile = null; }
            if (unsubConfig) { unsubConfig(); unsubConfig = null; }
        };

        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            detach();
            if (!user) { navigate('/login'); return; }

            const userRef = doc(db, 'users', user.uid);
            unsubProfile = onSnapshot(userRef, (docSnap) => {
                if (docSnap.exists()) {
                    const userData = docSnap.data();

                    // Cek apakah user punya setidaknya satu jabatan sebagai 'panitia_voting' di array assignments
                    // PERBAIKAN (audit menyeluruh 2026-07-30): dulu cukup punya entri assignments
                    // dengan entity_id 'panitia_voting' saja untuk lolos gate ini, TANPA mengecek
                    // role_global -- ini pola "percaya assignments tanpa role_global" yang sudah
                    // berkali-kali jadi sumber bug akses di proyek ini (lihat catatan isPanitia() di
                    // firestore.rules): assignments adalah data aplikasi yang lebih kaya tapi TIDAK
                    // bisa dipercaya sendirian (mis. setiap maba lms-poster otomatis dapat entri
                    // assignment yang tidak terkait). role_global tetap satu-satunya sumber kebenaran
                    // untuk tingkat akses, jadi sekarang wajib role_global === 'panitia' JUGA.
                    const hasPanitiaRole = userData.role_global === 'panitia' && userData.assignments && userData.assignments.some(r => r.entity_id === 'panitia_voting');

                    const isAllowed =
                        ['admin', 'master'].includes(userData.role_global) ||
                        (userData.role_global === 'mahasiswa' && userData.isVerifiedStudent) ||
                        hasPanitiaRole;

                    if (isAllowed) {
                        setProfil(userData);
                        setAccessStatus('ok');
                    } else if (userData.role_global === 'mahasiswa') {
                        // Mahasiswa baru yang sudah verifikasi email tapi belum di-approve
                        // admin (isVerifiedStudent masih false). Ini BUKAN error -- tahap
                        // approval kedua memang berlangsung. Jangan alert()+logout paksa,
                        // cukup tampilkan status menunggu dan biarkan user memutuskan sendiri.
                        setLoading(false);
                        setAccessStatus('pending');
                    } else {
                        // Status akun benar-benar tidak valid/tidak dikenali.
                        setLoading(false);
                        setAccessStatus('denied');
                    }
                } else { navigate('/login'); }
            }, (err) => {
                // Race saat logout (listener sempat menerima permission-denied) atau jaringan putus: jangan biarkan
                // halaman macet di spinner selamanya, dan jangan memicu error tak tertangani.
                console.warn('Listener profil admin berhenti:', err && err.code);
                setLoading(false);
            });

            unsubConfig = onSnapshot(doc(db, 'master_metadata', 'system_config'), (docSnap) => {
                if (docSnap.exists()) setSysConfig(docSnap.data());
            }, () => { /* konfigurasi sistem opsional; abaikan error */ });
        });

        return () => { unsubscribeAuth(); detach(); };
    }, [navigate]);

    useEffect(() => {
        if (sysConfig?.isSystemMaintenance && profil && profil.role_global !== 'master') {
            notify("Sistem sedang dalam perbaikan (Maintenance).");
            signOut(auth).then(() => navigate("/login"));
        }
        if (profil) setLoading(false);
    }, [profil, sysConfig, navigate]);

    // 3. Role Engine (Logika Penentuan Jabatan yang Aktif)
    const activeRole = useMemo(() => {
        if (!profil) return null;
        if (profil.role_global === 'master') {
            return { entity_id: 'master', entity_name: 'Super Admin', position: 'Master', division: 'IT' };
        }
        // Pastikan activeRoleIndex tidak melampaui jumlah assignment yang ada
        if (profil.assignments && profil.assignments.length > 0) {
            const validIndex = activeRoleIndex < profil.assignments.length ? activeRoleIndex : 0;
            return profil.assignments[validIndex];
        }
        return null;
    }, [profil, activeRoleIndex]);

    const isMaster = profil?.role_global === 'master';

    // --- DETEKSI PANITIA ---
    // User dianggap Panitia jika Role yang Sedang Aktif adalah panitia_voting ATAU dia adalah Master
    // (supaya Master selalu bisa buka Panel KPU/Panitia lewat URL event, lihat baris ~475).
    const isPanitiaVoting = activeRole?.entity_id === 'panitia_voting' || isMaster;

    // BUG (ditemukan 2026-07-28): `isPanitiaVoting` di atas SENGAJA selalu true untuk Master
    // (supaya akses darurat ke Panel KPU/Panitia manapun), TAPI dulu dipakai juga untuk
    // menyembunyikan menu "Kelola Website"/"Info Transparansi"/"Birokrasi Pusat" (baris ~489,
    // termasuk Kelola Peminjaman SC) via `!isPanitiaVoting && isBemPusat` -- efek sampingnya,
    // Master TIDAK PERNAH bisa melihat menu-menu itu di sidebar sama sekali (harus tahu URL
    // persis). Variabel baru ini HANYA true kalau user benar-benar sedang memilih role
    // panitia_voting lewat role-switcher (tanpa override Master), dipakai khusus untuk
    // gate "sembunyikan menu normal saat sedang berperan sebagai panitia" -- supaya Master
    // (yang tidak pernah benar-benar "memilih" role panitia_voting) tidak ikut kena sembunyikan.
    const isActingAsPanitiaVoting = activeRole?.entity_id === 'panitia_voting';

    // Cek ID Event. 
    // Jika dia Panitia Biasa, ambil dari data jabatannya. 
    // Jika dia Master, izinkan akses ke event manapun dengan cara membaca ID dari URL browser.
    const match = location.pathname.match(/\/evoting\/([^/]+)/);
    const urlEventId = match ? match[1] : null;
    const assignedEventId = activeRole?.eventId || urlEventId;

    // Hak Akses Spesifik BEM (Akan disembunyikan jika dia sedang memilih role panitia)
    const isBemPusat = isMaster || (activeRole?.entity_id === 'bem_pusat');
    
    const isKemenkeu = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const div = (activeRole.division || '').toLowerCase();
        return activeRole.entity_id === 'bem_pusat' && (div.includes('keuangan') || div.includes('bendahara'));
    }, [activeRole, isMaster]);

    const isSekjenPusat = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const div = (activeRole.division || '').toLowerCase();
        const pos = (activeRole.position || '').toLowerCase();
        return activeRole.entity_id === 'bem_pusat' && (
            div.includes('sekretariat') || div.includes('sekjen') || div.includes('sekretaris') || 
            pos.includes('sekretaris') || pos.includes('sekjen')
        );
    }, [activeRole, isMaster]);

    const isDagriPusat = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const div = (activeRole.division || '').toLowerCase();
        return activeRole.entity_id === 'bem_pusat' && (div.includes('dalam negeri') || div.includes('dagri'));
    }, [activeRole, isMaster]);

    const isPoraPusat = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const div = (activeRole.division || '').toLowerCase();
        return activeRole.entity_id === 'bem_pusat' && (div.includes('pemuda') || div.includes('olahraga'));
    }, [activeRole, isMaster]);

    const isLeaderInternal = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const pos = (activeRole.position || '').toLowerCase();
        const div = (activeRole.division || '').toLowerCase();
        return (
            pos.includes('ketua') || pos.includes('presiden') || pos.includes('wakil') || 
            pos.includes('sekretaris') || pos.includes('sekjen') || pos.includes('bendahara') || 
            div.includes('keuangan') || div.includes('sekretaris') || div.includes('sekjen') || 
            div === 'inti' || div.includes('pengurus harian')
        );
    }, [activeRole, isMaster]);

    const isExternalReviewer = useMemo(() => {
        if (isMaster) return true;
        if (!activeRole) return false;
        const eid = activeRole.entity_id;
        const div = (activeRole.division || '').toLowerCase();
        const pos = (activeRole.position || '').toLowerCase(); // <--- Tambahkan deteksi 'pos' di sini

        if (eid === 'bem_pusat') {
            return (
                div.includes('dalam negeri') || div.includes('sekretaris') || div.includes('sekjen') || div.includes('keuangan') || div.includes('inti') ||
                pos.includes('sekretaris') || pos.includes('sekjen') // <--- Berikan akses jika posisinya Sekretaris/Sekjen
            );
        }
        if (eid === 'dpm_pusat') {
            return (
                div.includes('anggaran') || div.includes('inti') || div.includes('pimpinan') || 
                pos.includes('ketua') || pos.includes('wakil')
            );
        }
        return false;
    }, [activeRole, isMaster]);

    // Sembunyikan Menu Kegiatan jika dia HANYA seorang panitia
    const showActivityMenu = useMemo(() => {
        return isMaster || (!!activeRole && activeRole.entity_id !== 'master' && activeRole.entity_id !== 'panitia_voting');
    }, [isMaster, activeRole]);

    // --- MENU CONFIG ---
    const linksUtama = [
        { to: '/admin', text: 'Ringkasan', icon: <LayoutDashboard size={20} />, show: !isActingAsPanitiaVoting }, // Sembunyikan dari panitia (bukan dari Master)
        { to: 'profil', text: 'Profil Saya', icon: <Users size={20} /> },
        { to: 'pengumuman', text: 'Kelola Pengumuman', icon: <Megaphone size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'berkas', text: 'Verifikasi Berkas KM', icon: <FileCheck2 size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'histori', text: 'Log Aktivitas', icon: <Archive size={20} />, show: isMaster },
        { to: 'kelola-publikasi', text: 'Verifikasi Publikasi', icon: <CheckCircle2 size={20} />, show: isMaster },
    ];

    const menuBemWebsite = [
        { to: 'struktur', text: 'Kelola Struktur BEM', icon: <Network size={20} /> },
        { to: 'dokumen', text: 'Kelola Dokumen BEM', icon: <FolderKanban size={20} /> },
        { to: 'layanan', text: 'Kelola Layanan BEM', icon: <Handshake size={20} /> },
        { to: 'kelola-tentang', text: 'Kelola Tentang BEM', icon: <Info size={20} /> },
        { to: 'kelola-berita', text: 'Kelola Berita BEM', icon: <Newspaper size={20} /> },
        { to: 'kelola-beranda', text: 'Kelola Beranda BEM', icon: <House size={20} /> },
        { to: 'kelola-publikasi-info', text: 'Info Bantuan Publikasi', icon: <BookOpenCheck size={20} />, show: isMaster },
    ];

    const menuBemTransparansi = [
        { to: 'anggaran', text: 'Kelola Anggaran KM', icon: <Landmark size={20} />, show: isKemenkeu },
        { to: 'proker', text: 'Kelola Proker KM', icon: <Briefcase size={20} />, show: isBemPusat }, 
        { to: 'risalah-rapat', text: 'Kelola Risalah KM', icon: <FileText size={20} />, show: isSekjenPusat },
        { to: 'aset-bem', text: 'Kelola Aset BEM', icon: <Building2 size={20} />, show: isKemenkeu },
    ];

    const menuBemBirokrasi = [
        { to: 'kelola-penanggalan', text: 'Kelola Penanggalan', icon: <CalendarDays size={20} />, show: isDagriPusat },
        { to: 'peminjaman-sc', text: 'Kelola Peminjaman SC', icon: <ClipboardList size={20} />, show: isPoraPusat },
        { to: 'settings', text: 'Pengaturan Publikasi', icon: <Settings size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'kelola-form-berkas', text: 'Kelola Form Berkas KM', icon: <FileCheck2 size={20} />, show: isSekjenPusat },
    ];

    const linksManajemenKM = [
        { to: 'perencanaan-rkt', text: 'Proposal Rakor', icon: <FileText size={20} /> },
        { to: 'program-divisi', text: 'Pengajuan Kegiatan', icon: <Briefcase size={20} /> },
        { to: 'pengajuan-surat', text: 'Pengajuan Surat Lainya', icon: <Mail size={20} /> },
        { to: 'verifikasi-internal', text: 'Verifikasi Internal', icon: <CheckCircle2 size={20} />, show: isLeaderInternal },
        { to: 'verifikasi-rkt', text: 'Verifikasi Rakor', icon: <ShieldCheck size={20} />, show: isExternalReviewer },
        { to: 'verifikasi-eksternal', text: 'Verifikasi Kegiatan', icon: <Building2 size={20} />, show: isExternalReviewer },
    ];

    const menuMaster = [
        { to: 'organisasi', text: 'Data Organisasi', icon: <Building2 size={20} /> },
        { to: 'verifikasi-pengguna', text: 'Verifikasi User Baru', icon: <Users size={20} /> },
        { to: 'kelola-admin', text: 'Verifikasi User Lama', icon: <Users size={20} /> },
        { to: 'manajemen-voting', text: 'Manajemen E-Voting', icon: <Vote size={20} /> },
        { to: 'konfigurasi-sistem', text: 'Metadata Organisasi', icon: <Settings size={20} /> },
        { to: 'config-sistem', text: 'Setting Rakor', icon: <Settings size={20} /> },
        { to: 'konfigurasi-wa', text: 'Konfigurasi WA', icon: <MessageCircle size={20} /> }
    ];

    const menuAkademik = [
        { to: 'publikasi/submit', text: 'Upload Karya Ilmiah', icon: <UploadCloud size={20} /> },
        { to: 'publikasi/riwayat', text: 'Karya Tulis Saya', icon: <BookOpenCheck size={20} /> },
    ];

    const menuPanitiaEVoting = [
        { to: `evoting/${assignedEventId}/ringkasan`, text: 'Ringkasan Pemilihan', icon: <PieChart size={20} /> },
        { to: `evoting/${assignedEventId}/pengaturan`, text: 'Pengaturan Event', icon: <Settings size={20} /> },
        { to: `evoting/${assignedEventId}/kandidat`, text: 'Kelola Kandidat', icon: <Users size={20} /> },
        { to: `evoting/${assignedEventId}/pemilih`, text: 'Verifikasi Pemilih', icon: <UserCheck size={20} /> },
    ];
    const menuEVotingPublik = [
        { to: 'pemilihan', text: 'Daftar Pemilihan', icon: <ListChecks size={20} /> },
        { to: 'dashboard-pemilih', text: 'Bilik Saya', icon: <Box size={20} /> },
        { to: 'hasil-pemilihan', text: 'Hasil Pemilihan', icon: <BarChart3 size={20} /> },
    ];

    // Judul header mengikuti halaman yang dibuka (dulu tulisan "Dashboard" tetap di semua halaman)
    const adminPath = location.pathname.replace(/^\/admin\/?/, '').replace(/\/$/, '');
    const EXTRA_TITLES = {
        '': 'Ringkasan',
        'perencanaan-rkt/input-program': 'Input Program Kerja',
        'request-pemilihan': 'Ajukan Pemilihan',
    };
    const knownLinks = [...linksUtama, ...menuBemWebsite, ...menuBemTransparansi, ...menuBemBirokrasi, ...linksManajemenKM, ...menuMaster, ...menuAkademik, ...menuPanitiaEVoting, ...menuEVotingPublik];
    const pageTitle = EXTRA_TITLES[adminPath]
        || (knownLinks.find((l) => l.to === adminPath) || knownLinks.find((l) => adminPath.startsWith(l.to + '/')) || {}).text
        || (adminPath.startsWith('hasil-pemilihan') ? 'Hasil Pemilihan' : 'Panel Admin');
    useEffect(() => { document.title = pageTitle + ' | Panel Admin BEM'; }, [pageTitle]);

    const switchRole = (index) => {
        setActiveRoleIndex(index);
        setIsRoleDropdownOpen(false);
        // Jika dia men-switch ke role panitia_voting, arahkan ke halaman ringkasan event tersebut
        const selectedRole = profil.assignments[index];
        if (selectedRole.entity_id === 'panitia_voting' && selectedRole.eventId) {
            navigate(`/admin/evoting/${selectedRole.eventId}/ringkasan`);
        } else {
            navigate('/admin'); 
        }
    };

    const hasAccess = (targetEntityId, targetDivision = null) => {
        if (!activeRole) return false;
        if (profil.role_global === 'master') return true;
        const isEntityMatch = activeRole.entity_id === targetEntityId;
        const isDivMatch = targetDivision ? activeRole.division === targetDivision : true;
        return isEntityMatch && isDivMatch;
    };

    const renderNavLink = (item) => {
        if (item.show === false) return null;
        if (item.masterOnly && !isMaster) return null;
        if (item.reqEntity && !hasAccess(item.reqEntity, item.reqDiv)) return null;

        return (
            <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin'}
                style={({isActive}) => isActive ? styles.activeLink : styles.navLink}
                className="admin-nav-link"
                onClick={() => setSidebarOpen(false)}
            >
                {item.icon} <span>{item.text}</span>
            </NavLink>
        );
    };

    const toggleMenu = (menuName) => setOpenMenus(prev => ({ ...prev, [menuName]: !prev[menuName] }));

    const matchesSearch = (item) => {
        if (!menuSearch.trim()) return true;
        return item.text.toLowerCase().includes(menuSearch.trim().toLowerCase());
    };

    // PENINGKATAN UI (2026-07-28): render grup menu collapsible yang KONSISTEN untuk semua
    // grup (dulu sebagian grup -- Birokrasi Pusat, Master Menu, Manajemen Kegiatan, Akademik
    // & Publikasi -- dirender FLAT/selalu terbuka penuh, bikin sidebar Master jadi sangat
    // panjang karena dia melihat SEMUA grup sekaligus). Saat user mengetik di kotak pencarian
    // menu, grup otomatis dipaksa terbuka kalau ada item yang cocok, dan disembunyikan total
    // kalau tidak ada satu pun item yang cocok.
    const renderGroup = (key, label, IconComp, iconColor, items) => {
        const visibleItems = items.filter((item) => {
            if (item.show === false) return false;
            if (item.masterOnly && !isMaster) return false;
            if (item.reqEntity && !hasAccess(item.reqEntity, item.reqDiv)) return false;
            return matchesSearch(item);
        });
        if (visibleItems.length === 0) return null;
        const isOpen = menuSearch.trim() ? true : !!openMenus[key];
        return (
            <div className="admin-nav-group" style={{ marginTop: 8 }}>
                <button
                    className="admin-nav-dropdown-toggle"
                    onClick={() => toggleMenu(key)}
                    style={{ backgroundColor: isOpen ? '#334155' : 'transparent', color: isOpen ? '#fff' : '#cbd5e0' }}
                >
                    <div className="admin-nav-link-content">
                        <IconComp size={20} color={iconColor} /><span>{label}</span>
                    </div>
                    <span className="admin-nav-group-badge">{visibleItems.length}</span>
                    <ChevronDown size={16} className={`admin-chevron ${isOpen ? 'open' : ''}`} />
                </button>
                {isOpen && <div className="admin-nav-submenu">{visibleItems.map(renderNavLink)}</div>}
            </div>
        );
    };
    const handleLogout = () => { setSidebarOpen(false); signOut(auth).then(() => { broadcastAuthChange('logout'); navigate("/login"); }); };

    // --- LAYAR KHUSUS: Akun mahasiswa menunggu persetujuan admin ---
    // Ditampilkan sebagai pengganti alert()+logout paksa. User tetap login
    // dan bisa membaca penjelasannya, lalu memilih sendiri kapan mau logout.
    if (accessStatus === 'pending') {
        return (
            <AccessStatusScreen
                icon={<Clock3 size={32} />}
                tone="pending"
                title="Akun Anda Sedang Menunggu Persetujuan"
                message="Email Anda sudah terverifikasi. Namun, sebagai mahasiswa baru akun Anda masih perlu disetujui oleh admin BEM/DPM sebelum bisa mengakses dashboard. Silakan cek kembali dalam beberapa saat, atau hubungi admin organisasi Anda jika proses ini memakan waktu lama."
                onLogout={handleLogout}
            />
        );
    }

    // --- LAYAR KHUSUS: Status akun tidak dikenali/tidak berhak akses ---
    if (accessStatus === 'denied') {
        return (
            <AccessStatusScreen
                icon={<ShieldAlert size={32} />}
                tone="denied"
                title="Akun Anda Belum Memiliki Akses"
                message="Sistem tidak menemukan hak akses yang valid untuk akun ini. Kemungkinan jabatan Anda belum diatur oleh Master, atau ada kesalahan data. Silakan hubungi Master/Admin untuk pengecekan lebih lanjut."
                onLogout={handleLogout}
            />
        );
    }

    if (loading || !profil) return <LoadingSpinner />;

    const RoleInfo = () => (
        <div>
            <div style={{fontWeight:'700', fontSize:'0.9rem'}}>{activeRole?.position || 'Guest'}</div>
            <div style={{fontSize:'0.75rem', opacity: 0.8}}>{activeRole?.division || '-'}</div>
            <div style={{fontSize:'0.7rem', color:'#94a3b8'}}>{activeRole?.entity_name || '-'}</div>
        </div>
    );

    const styles = {
        layout: { display: 'flex', minHeight: `calc(100vh - ${REAL_NAVBAR_HEIGHT})`, backgroundColor: '#f8fafc', position: 'relative', marginTop: MAIN_HEADER_HEIGHT },
        sidebar: { position: 'fixed', top: REAL_NAVBAR_HEIGHT, left: 0, width: '280px', height: `calc(100vh - ${REAL_NAVBAR_HEIGHT})`, backgroundColor: '#1e293b', color: '#e2e8f0', padding: '20px', display: 'flex', flexDirection: 'column', zIndex: 1100, transform: 'translateX(-100%)', transition: 'transform 0.3s ease-in-out' },
        sidebarOpen: { transform: 'translateX(0)', boxShadow: '10px 0 20px rgba(0,0,0,0.2)' },
        sidebarHeader: { display: 'flex', flexDirection: 'column', borderBottom: '1px solid #334155', paddingBottom: '20px', marginBottom: '20px', position: 'relative' },
        profileRow: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' },
        profileImage: { width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #475569' },
        profileName: { color: '#ffffff', fontSize: '0.9rem', fontWeight: '600', margin: 0 },
        roleSwitcher: { background: '#334155', border: '1px solid #475569', borderRadius: '8px', padding: '10px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white', fontSize: '0.85rem' },
        roleDropdown: { background: '#1e293b', border: '1px solid #475569', borderRadius: '8px', marginTop: '8px', overflow: 'hidden', position: 'absolute', top: '100%', left: 0, width: '100%', zIndex: 50, boxShadow: '0 4px 6px rgba(0,0,0,0.3)' },
        roleOption: { padding: '10px', cursor: 'pointer', borderBottom: '1px solid #334155', fontSize: '0.85rem', color: '#cbd5e0' },
        roleOptionActive: { background: '#2563eb', color: 'white' },
        nav: { display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, overflowY: 'auto' },
        navLink: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', textDecoration: 'none', color: '#cbd5e0', borderRadius: '8px', transition: 'background-color 0.2s ease, color 0.2s ease' },
        activeLink: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', textDecoration: 'none', borderRadius: '8px', backgroundColor: '#334155', color: '#ffffff', fontWeight: '600' },
        divider: { border: 'none', borderTop: '1px solid #334155', margin: '16px 0' },
        mainContainer: { width: '100%', display: 'flex', flexDirection: 'column' },
        mobileHeader: { display: 'flex', alignItems: 'center', padding: '16px', backgroundColor: '#ffffff', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', color: '#1e293b',paddingTop: '30px', zIndex: 900 },
        hamburgerButton: { background: 'none', border: 'none', cursor: 'pointer', color: '#1e293b', padding: 0, minWidth: 44, minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
        mobileHeaderText: { marginLeft: '16px', fontSize: '1.1rem', fontWeight: '600' },
        closeButton: { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', padding: 4, flexShrink: 0 },
        content: { flex: 1, padding: '24px', overflowY: 'auto' },
        logoutButton: { display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 16px', backgroundColor: 'transparent', color: '#cbd5e0', border: '1px solid #334155', borderRadius: '8px', cursor: 'pointer', textAlign: 'left', fontSize: '1rem', transition: 'background-color 0.2s ease, color 0.2s ease' },
        overlay: { position: 'fixed', top: MAIN_HEADER_HEIGHT, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 1050 },
        maintBadge: { background: '#ef4444', color: 'white', fontSize: '0.7rem', padding: '2px 8px', borderRadius: 10, marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }
    };

    return (
        <AdminContext.Provider value={{ profil, sysConfig, activeRole }}>
            <div style={styles.layout}>
                {isSidebarOpen && <div style={styles.overlay} onClick={() => setSidebarOpen(false)}></div>}

                <aside className="admin-sidebar" style={{...styles.sidebar, ...(isSidebarOpen ? styles.sidebarOpen : {})}}>
                    <div style={styles.sidebarHeader}>
                        {/* PERBAIKAN BUG (2026-07-29): tombol X (tutup sidebar) tadinya
                            position:absolute top-right, TUMPANG TINDIH dengan ikon lonceng
                            NotificationBell yang juga ada di pojok kanan atas baris yang sama --
                            akibatnya klik di area itu selalu "ditelan" ikon lonceng (intercepts
                            pointer events), tombol X TIDAK PERNAH bisa diklik. Sekarang X
                            dipindah jadi item flex biasa sebaris dengan lonceng (bukan absolute),
                            supaya dua-duanya bisa diklik terpisah tanpa tumpang tindih. */}
                        <div style={{...styles.profileRow, justifyContent: 'space-between'}}>
                            <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                                <img src={profil?.foto || `https://ui-avatars.com/api/?name=${profil?.namaTampilan?.replace(/\s/g, '+') || 'User'}&background=334155&color=fff&font-size=0.5`} alt="Profil" style={styles.profileImage} />
                                <div>
                                    <h2 style={styles.profileName}>{profil?.namaTampilan}</h2>
                                    {sysConfig?.isSystemMaintenance && <div style={styles.maintBadge}><AlertTriangle size={10}/> Maintenance</div>}
                                </div>
                            </div>
                            <div style={{display: 'flex', alignItems: 'center', gap: 4}}>
                                <NotificationBell profil={profil ? { ...profil, uid: profil.uid || auth.currentUser?.uid } : null} />
                                <button style={styles.closeButton} className="admin-sidebar-close-button" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu"><X size={22} /></button>
                            </div>
                        </div>

                        {profil.assignments && profil.assignments.length > 1 ? (
                            <div style={{position: 'relative'}}>
                                <div style={styles.roleSwitcher} onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}>
                                    <RoleInfo /><ChevronsUpDown size={16}/>
                                </div>
                                {isRoleDropdownOpen && (
                                    <div style={styles.roleDropdown}>
                                        {profil.assignments.map((role, idx) => (
                                            <div key={idx} style={{...styles.roleOption, ...(idx === activeRoleIndex ? styles.roleOptionActive : {})}} onClick={() => switchRole(idx)}>
                                                <strong>{role.position}</strong> - {role.entity_name}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (<div style={{padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px'}}><RoleInfo /></div>)}
                    </div>

                    <div className="admin-menu-search">
                        <Search size={15} className="admin-menu-search-icon" />
                        <input maxLength={300}
                            type="text"
                            placeholder="Cari menu..."
                            value={menuSearch}
                            onChange={(e) => setMenuSearch(e.target.value)}
                            className="admin-menu-search-input"
                        />
                        {menuSearch && (
                            <button className="admin-menu-search-clear" onClick={() => setMenuSearch('')} aria-label="Bersihkan pencarian">
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    <nav style={styles.nav}>
                        {linksUtama.filter(matchesSearch).map(renderNavLink)}

                        {/* --- MENU PANITIA E-VOTING --- */}
                        {isPanitiaVoting && assignedEventId && (
                            <>
                                <hr style={styles.divider} />
                                {renderGroup('kelolaEVoting', 'Panel KPU / Panitia', Vote, '#60a5fa', menuPanitiaEVoting)}
                            </>
                        )}

                        {/* Jika BEM Pusat DAN BUKAN sedang menggunakan Role Panitia */}
                        {!isActingAsPanitiaVoting && isBemPusat && (
                            <>
                                <hr style={styles.divider} />
                                {renderGroup('kelolaWebsite', 'Kelola Website', Network, '#cbd5e0', menuBemWebsite)}
                                {renderGroup('keterbukaanInformasi', 'Info Transparansi', Landmark, '#cbd5e0', menuBemTransparansi)}
                                {renderGroup('birokrasiPusat', 'Birokrasi Pusat', ShieldCheck, '#cbd5e0', menuBemBirokrasi)}
                            </>
                        )}

                        {showActivityMenu && (
                            <>
                                <hr style={styles.divider} />
                                {renderGroup('manajemenKegiatan', 'Manajemen Kegiatan', Briefcase, '#cbd5e0', linksManajemenKM)}
                            </>
                        )}

                        {isMaster && (
                            <>
                                <hr style={styles.divider} />
                                {renderGroup('masterMenu', 'Master Menu', ShieldAlert, '#f87171', menuMaster)}
                            </>
                        )}

                        <hr style={styles.divider} />
                        {renderGroup('portalEVoting', 'Portal E-Voting', Vote, '#ffd700', menuEVotingPublik)}

                        <hr style={styles.divider} />
                        {renderGroup('akademikPublikasi', 'Akademik & Publikasi', BookOpenCheck, '#cbd5e0', menuAkademik)}

                        {menuSearch.trim() && (
                            [linksUtama, menuPanitiaEVoting, menuBemWebsite, menuBemTransparansi, menuBemBirokrasi, linksManajemenKM, menuMaster, menuEVotingPublik, menuAkademik]
                                .every((group) => group.filter(matchesSearch).length === 0) && (
                                <p className="admin-menu-search-empty">Tidak ada menu yang cocok dengan "{menuSearch}".</p>
                            )
                        )}
                    </nav>

                    <div style={{marginTop: 'auto'}}>
                        <button onClick={handleLogout} style={styles.logoutButton} className="admin-logout-button">
                            <LogOut size={20} /><span>Logout</span>
                        </button>
                    </div>
                </aside>

                <div style={styles.mainContainer} className="admin-main-container">
                    <header style={styles.mobileHeader} className="admin-mobile-header">
                        <button style={styles.hamburgerButton} onClick={() => setSidebarOpen(true)} aria-label="Buka menu admin"><Menu size={28} /></button>
                        <span style={styles.mobileHeaderText} data-testid="admin-page-title">{pageTitle}</span>
                        <div style={{marginLeft: 'auto'}}>
                            <NotificationBell profil={profil ? { ...profil, uid: profil.uid || auth.currentUser?.uid } : null} />
                        </div>
                    </header>
                    <main className="admin-content" style={styles.content}>
                        <Outlet />
                    </main>
                </div>
            </div>
        </AdminContext.Provider>
    );
};

// CSS Injection
//
// PERBAIKAN BUG (2026-07-28): SEMUA nama class di stylesheet global ini dulu memakai kata
// generik tanpa prefix (`.nav-link`, `.nav-dropdown-toggle`, `.chevron`, `.nav-group`,
// `.nav-submenu`, `.overlay`, `.logout-button`, `.mobile-header`, `.main-container`,
// `.sidebar-close-button`) -- karena stylesheet ini di-inject PERMANEN ke document.head satu
// kali (bukan di-scope/dibersihkan per halaman), begitu AdminLayout pernah ter-load sekali
// dalam sesi (mis. user login lihat dashboard), rule CSS generik ini TETAP ADA di seluruh sesi,
// bahkan setelah user pindah ke halaman PUBLIK lain. Dikonfirmasi BENAR-BENAR bentrok dengan
// `.nav-link`/`.nav-dropdown-toggle` di `Navbar.css` (dipakai navbar publik yang tampil di
// SETIAP halaman) dan `.main-container` di `PublicProkerPage.jsx` -- definisi CSS yang beda
// di kedua sisi berebut menang di cascade, menyebabkan gejala "style dari bagian lain nyangkut/
// telat berubah" yang dilaporkan user. Semua nama class generik di sini diberi prefix
// `admin-` (kecuali yang sudah aman: `.admin-layout`/`.admin-sidebar`/`.admin-content`).
const styleSheet = createStyleElement();
styleSheet.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    .admin-layout { display: flex; min-height: 100vh; background-color: #f8fafc; }
    .admin-main-container { flex: 1; display: flex; flex-direction: column; }
    .admin-content { flex: 1; padding: 24px; overflow-y: auto; }
    .admin-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0,0,0,0.5); z-index: 1050; }
    .admin-sidebar { background-color: #1e293b; color: #e2e8f0; width: 280px; position: fixed; top: 0; left: 0; height: 100%; display: flex; flex-direction: column; z-index: 1100; transform: translateX(-100%); transition: transform 0.3s ease-in-out; }
    .admin-sidebar.open { transform: translateX(0); box-shadow: 10px 0 20px rgba(0,0,0,0.2); }
    .admin-nav-link { display: flex; align-items: center; gap: 12px; padding: 12px 16px; text-decoration: none; color: #cbd5e0; border-radius: 8px; transition: all 0.2s ease; }
    .admin-nav-link.active { background-color: #334155; color: #ffffff; font-weight: 600; }
    .admin-nav-link:hover:not(.active) { background-color: #334155; color: #ffffff; }
    .admin-nav-group { display: flex; flex-direction: column; }
    .admin-nav-dropdown-toggle { display: flex; align-items: center; justify-content: space-between; width: 100%; background: none; border: none; cursor: pointer; padding: 12px 16px; color: #cbd5e0; border-radius: 8px; transition: all 0.2s ease; }
    .admin-nav-dropdown-toggle:hover { background-color: #334155; color: #ffffff; }
    .admin-nav-link-content { display: flex; align-items: center; gap: 12px; }
    .admin-nav-group-badge { font-size: 0.7rem; font-weight: 700; color: #94a3b8; background: rgba(255,255,255,0.08); border-radius: 10px; padding: 1px 7px; margin-right: 4px; }
    .admin-chevron { transition: transform 0.2s ease-in-out; flex-shrink: 0; }
    .admin-chevron.open { transform: rotate(180deg); }
    .admin-nav-submenu { display: flex; flex-direction: column; gap: 4px; margin: 4px 0 0 16px; padding-left: 28px; border-left: 1px solid #475569; }
    .admin-logout-button:hover { background-color: #b91c1c !important; border-color: #b91c1c !important; color: #ffffff !important; }
    .admin-menu-search { position: relative; display: flex; align-items: center; margin-bottom: 12px; }
    .admin-menu-search-icon { position: absolute; left: 12px; color: #64748b; pointer-events: none; }
    .admin-menu-search-input { width: 100%; background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 9px 32px 9px 34px; color: #e2e8f0; font-size: 0.85rem; font-family: inherit; outline: none; transition: border-color 0.2s ease; box-sizing: border-box; }
    .admin-menu-search-input::placeholder { color: #64748b; }
    .admin-menu-search-input:focus { border-color: #3b82f6; }
    .admin-menu-search-clear { position: absolute; right: 8px; background: none; border: none; color: #94a3b8; cursor: pointer; padding: 4px; display: flex; border-radius: 4px; }
    .admin-menu-search-clear:hover { color: #ffffff; background: rgba(255,255,255,0.08); }
    .admin-menu-search-empty { color: #64748b; font-size: 0.85rem; text-align: center; padding: 20px 8px; }
    /* PERBAIKAN (2026-07-28, dikoreksi lagi setelah masukan user): sempat dicoba membuat
       sidebar permanen tampil + tombol 3 garis disembunyikan di layar besar (>=1024px), TAPI
       itu salah arah -- user MEMANG mau tombol 3 garis tetap ada di semua ukuran layar, sidebar
       tetap berperilaku overlay drawer (klik buka -> muncul di ATAS konten, klik lagi/klik luar
       -> tertutup balik ke kiri). Bug SEBENARNYA yang perlu diperbaiki cuma satu: dulu ada
       aturan .admin-main-container dengan padding-left 280px di sini yang mencadangkan ruang
       280px permanen di kiri layar besar SEOLAH sidebar selalu ada di situ, padahal sidebar-nya
       sendiri TETAP tersembunyi (translateX(-100%)) sampai tombol 3 garis diklik -- makanya
       terlihat seperti ruang kosong menganggur di kiri. Sekarang blok media-query khusus
       desktop ini DIHAPUS SELURUHNYA supaya perilaku sidebar sama persis di semua ukuran layar
       (konsisten, tidak ada ruang dicadangkan, sidebar cuma muncul saat memang dibuka lewat
       tombol 3 garis, overlay di atas konten seperti drawer, lalu bisa ditutup lagi). */
`;
document.head.appendChild(styleSheet);

export default AdminLayout;