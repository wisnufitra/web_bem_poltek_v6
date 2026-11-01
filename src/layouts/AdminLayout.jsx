// src/layouts/AdminLayout.js
import React, { useState, useEffect, useRef, createContext, useContext, useMemo } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import LoadingSpinner from '../components/LoadingSpinner';
import NotificationBell from '../components/NotificationBell';

import {
    LayoutDashboard, Network, Newspaper, FolderKanban, Handshake,
    Archive, CalendarDays, FileCheck2, Users, Vote, Info, LogOut, PanelLeft, X,
    ChevronDown, Landmark, ClipboardList, Settings, CheckCircle2, UserCheck,
    ShieldCheck, FileText, AlertTriangle, Briefcase, Building2, ChevronsUpDown,
    BookOpenCheck, MessageCircle, UploadCloud, Mail, House, PieChart,
    ListChecks, Box, BarChart3, Megaphone, Clock3, ShieldAlert, Search, Globe, ChevronRight
} from 'lucide-react';
import { notify } from '../utils/notify';
import { createStyleElement } from '../utils/cspSafeStyle';
import { broadcastAuthChange } from '../utils/authSync';
import { useI18n } from '../i18n/I18nProvider';

const AdminContext = createContext();
export const useAdmin = () => useContext(AdminContext);

// Layar penjelasan untuk kondisi akun "menunggu approval" atau "akses ditolak".
// Dipakai sebagai pengganti alert() + logout paksa: penjelasan tampil dulu di
// UI, dan logout (jika diperlukan) dilakukan atas pilihan user sendiri lewat tombol.
const AccessStatusScreen = ({ icon, tone, title, message, onLogout, onRetry, children }) => {
    const { t } = useI18n();
    // 'pending' dan 'error' bernada peringatan (kuning); 'denied' bernada penolakan (merah)
    const isPending = tone === 'pending' || tone === 'error';
    const accentColor = isPending ? '#d97706' : '#dc2626';
    const accentBg = isPending ? '#fffbeb' : '#fef2f2';
    const accentBorder = isPending ? '#fde68a' : '#fecaca';

    return (
        <div role={tone === 'pending' ? 'status' : 'alert'} style={{
            minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center',
            padding: '24px 16px', backgroundColor: '#f8fafc', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box'
        }}>
            <div style={{
                background: '#ffffff', width: '100%', maxWidth: '460px', borderRadius: '16px',
                border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)',
                padding: '40px 24px', textAlign: 'center', boxSizing: 'border-box'
            }}>
                <div style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: '64px', height: '64px', borderRadius: '18px',
                    background: accentBg, color: accentColor, border: `1px solid ${accentBorder}`, marginBottom: '20px'
                }}>
                    {icon}
                </div>
                <h1 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0f172a', margin: '0 0 12px 0' }}>{title}</h1>
                <p style={{ fontSize: '0.95rem', color: '#475569', lineHeight: 1.6, margin: children ? '0 0 16px 0' : '0 0 28px 0' }}>{message}</p>
                {children}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {onRetry && (
                        <button
                            onClick={onRetry}
                            style={{
                                width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #1e3a8a',
                                background: '#1e3a8a', color: '#ffffff', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer'
                            }}
                        >
                            {t('common.retry')}
                        </button>
                    )}
                    <button
                        onClick={onLogout}
                        style={{
                            width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1',
                            background: '#f8fafc', color: '#334155', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer'
                        }}
                    >
                        {t('nav.logout')}
                    </button>
                </div>
            </div>
        </div>
    );
};

const AdminLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useI18n();
    // Efek-efek di bawah (pemantau maintenance) tidak boleh terpasang ulang saat bahasa diganti: baca t terbaru lewat ref.
    const tRef = useRef(t);
    tRef.current = t;

    const [profil, setProfil] = useState(null);
    const [sysConfig, setSysConfig] = useState(null);
    const [loading, setLoading] = useState(true);
    // 'checking' | 'ok' | 'pending' | 'denied' -- dipakai untuk membedakan
    // akun yang masih menunggu approval admin (bukan error) dari akun yang
    // benar-benar tidak berhak akses, supaya tidak langsung alert()+logout paksa.
    const [accessStatus, setAccessStatus] = useState('checking');
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    // Portal E-Voting terbuka sejak awal: itu menu yang paling sering dicari semua peran (mahasiswa, panitia, admin).
    const [openMenus, setOpenMenus] = useState({ portalEVoting: true });
    const [activeRoleIndex, setActiveRoleIndex] = useState(0);
    const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
    const [menuSearch, setMenuSearch] = useState('');
    const [deniedRole, setDeniedRole] = useState(null); // role_global akun yang ditolak (untuk pesan yang tepat)
    const closeBtnRef = useRef(null);
    const menuBtnRef = useRef(null);
    const wasSidebarOpen = useRef(false);
    const [reloadTick, setReloadTick] = useState(0);    // "Coba Lagi" pada layar galat memasang ulang listener profil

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
        if (['/admin/organisasi', '/admin/manajemen-pengguna', '/admin/manajemen-voting', '/admin/konfigurasi-sistem', '/admin/config-sistem', '/admin/konfigurasi-wa'].some(path => location.pathname.startsWith(path))) {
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
                        setDeniedRole(userData.role_global || null);
                        setLoading(false);
                        setAccessStatus('denied');
                    }
                } else { navigate('/login'); }
            }, (err) => {
                // Race saat logout (listener sempat menerima permission-denied) atau jaringan putus: jangan biarkan
                // halaman macet di spinner selamanya, dan jangan memicu error tak tertangani.
                console.warn('Listener profil admin berhenti:', err && err.code);
                setLoading(false);
                // Dulu: loading=false tetapi profil masih kosong -> layar tetap berupa spinner tanpa akhir. Sekarang ada layar
                // galat dengan "Coba Lagi". Saat sudah logout (currentUser kosong) galat ini wajar dan diabaikan.
                if (auth.currentUser) setAccessStatus((s) => (s === 'ok' ? s : 'error'));
            });

            // Dokumen konfigurasi bisa belum ada (instalasi baru) atau tidak terbaca: tanpa nilai bawaan `{}` halaman
            // seperti Ringkasan yang menunggu sysConfig macet di "Memuat Dashboard..." selamanya.
            unsubConfig = onSnapshot(doc(db, 'master_metadata', 'system_config'), (docSnap) => {
                setSysConfig(docSnap.exists() ? docSnap.data() : {});
            }, () => { setSysConfig((prev) => prev || {}); });
        });

        return () => { unsubscribeAuth(); detach(); };
    }, [navigate, reloadTick]);

    // Menu samping ditutup saat halaman berpindah (tombol Kembali peramban, tautan di dalam halaman, dsb.)
    // dan dengan tombol Esc. Dulu hanya tertutup ketika tautan menu di dalamnya diklik.
    useEffect(() => { setSidebarOpen(false); setIsRoleDropdownOpen(false); }, [location.pathname]);
    // Fokus pindah ke tombol tutup saat menu dibuka dan kembali ke tombol menu saat ditutup (pengguna keyboard/pembaca layar).
    useEffect(() => {
        if (isSidebarOpen) closeBtnRef.current?.focus();
        else if (wasSidebarOpen.current) menuBtnRef.current?.focus();
        wasSidebarOpen.current = isSidebarOpen;
    }, [isSidebarOpen]);
    useEffect(() => {
        if (!isSidebarOpen && !isRoleDropdownOpen) return undefined;
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            if (isRoleDropdownOpen) setIsRoleDropdownOpen(false);
            else setSidebarOpen(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isSidebarOpen, isRoleDropdownOpen]);

    useEffect(() => {
        if (sysConfig?.isSystemMaintenance && profil && profil.role_global !== 'master') {
            notify(tRef.current('panel.layout.maintenanceNotice'), 'info');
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
        { to: '/admin', text: t('panel.menu.overview'), icon: <LayoutDashboard size={20} />, show: !isActingAsPanitiaVoting }, // Sembunyikan dari panitia (bukan dari Master)
        { to: 'profil', text: t('panel.menu.profile'), icon: <Users size={20} /> },
        { to: 'pengumuman', text: t('panel.menu.announcements'), icon: <Megaphone size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'berkas', text: t('panel.menu.berkas'), icon: <FileCheck2 size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'histori', text: t('panel.menu.activityLog'), icon: <Archive size={20} />, show: isMaster },
        { to: 'kelola-publikasi', text: t('panel.menu.verifyPublications'), icon: <CheckCircle2 size={20} />, show: isMaster },
    ];

    const menuBemWebsite = [
        { to: 'struktur', text: t('panel.menu.manageStructure'), icon: <Network size={20} /> },
        { to: 'dokumen', text: t('panel.menu.manageDocuments'), icon: <FolderKanban size={20} /> },
        { to: 'layanan', text: t('panel.menu.manageServices'), icon: <Handshake size={20} /> },
        { to: 'kelola-tentang', text: t('panel.menu.manageAbout'), icon: <Info size={20} /> },
        { to: 'kelola-berita', text: t('panel.menu.manageNews'), icon: <Newspaper size={20} /> },
        { to: 'kelola-beranda', text: t('panel.menu.manageHome'), icon: <House size={20} /> },
        { to: 'kelola-publikasi-info', text: t('panel.menu.publicationHelp'), icon: <BookOpenCheck size={20} />, show: isMaster },
    ];

    const menuBemTransparansi = [
        { to: 'anggaran', text: t('panel.menu.manageBudget'), icon: <Landmark size={20} />, show: isKemenkeu },
        { to: 'proker', text: t('panel.menu.managePrograms'), icon: <Briefcase size={20} />, show: isBemPusat },
        { to: 'risalah-rapat', text: t('panel.menu.manageMinutes'), icon: <FileText size={20} />, show: isSekjenPusat },
        { to: 'aset-bem', text: t('panel.menu.manageAssets'), icon: <Building2 size={20} />, show: isKemenkeu },
    ];

    const menuBemBirokrasi = [
        { to: 'kelola-penanggalan', text: t('panel.menu.manageCalendar'), icon: <CalendarDays size={20} />, show: isDagriPusat },
        { to: 'peminjaman-sc', text: t('panel.menu.manageBookings'), icon: <ClipboardList size={20} />, show: isPoraPusat },
        { to: 'settings', text: t('panel.menu.publicationSettings'), icon: <Settings size={20} />, show: isMaster || profil?.role_global === 'admin' },
        { to: 'kelola-form-berkas', text: t('panel.menu.manageBerkasForms'), icon: <FileCheck2 size={20} />, show: isSekjenPusat },
    ];

    const linksManajemenKM = [
        { to: 'perencanaan-rkt', text: t('panel.menu.rakorProposals'), icon: <FileText size={20} /> },
        { to: 'program-divisi', text: t('panel.menu.activitySubmissions'), icon: <Briefcase size={20} /> },
        { to: 'pengajuan-surat', text: t('panel.menu.otherLetters'), icon: <Mail size={20} /> },
        { to: 'verifikasi-internal', text: t('panel.menu.internalVerification'), icon: <CheckCircle2 size={20} />, show: isLeaderInternal },
        { to: 'verifikasi-rkt', text: t('panel.menu.rakorVerification'), icon: <ShieldCheck size={20} />, show: isExternalReviewer },
        { to: 'verifikasi-eksternal', text: t('panel.menu.activityVerification'), icon: <Building2 size={20} />, show: isExternalReviewer },
    ];

    const menuMaster = [
        { to: 'organisasi', text: t('panel.menu.organisationData'), icon: <Building2 size={20} /> },
        { to: 'manajemen-pengguna', text: t('panel.menu.userManagement'), icon: <Users size={20} /> },
        { to: 'manajemen-voting', text: t('panel.menu.evotingManagement'), icon: <Vote size={20} /> },
        { to: 'konfigurasi-sistem', text: t('panel.menu.organisationMetadata'), icon: <Settings size={20} /> },
        { to: 'config-sistem', text: t('panel.menu.rakorSettings'), icon: <Settings size={20} /> },
        { to: 'konfigurasi-wa', text: t('panel.menu.whatsappConfig'), icon: <MessageCircle size={20} /> }
    ];

    const menuAkademik = [
        { to: 'publikasi/submit', text: t('panel.menu.uploadWork'), icon: <UploadCloud size={20} /> },
        { to: 'publikasi/riwayat', text: t('panel.menu.myWorks'), icon: <BookOpenCheck size={20} /> },
    ];

    const menuPanitiaEVoting = [
        { to: `evoting/${assignedEventId}/ringkasan`, text: t('panel.menu.electionOverview'), icon: <PieChart size={20} /> },
        { to: `evoting/${assignedEventId}/pengaturan`, text: t('panel.menu.eventSettings'), icon: <Settings size={20} /> },
        { to: `evoting/${assignedEventId}/kandidat`, text: t('panel.menu.manageCandidates'), icon: <Users size={20} /> },
        { to: `evoting/${assignedEventId}/pemilih`, text: t('panel.menu.verifyVoters'), icon: <UserCheck size={20} /> },
    ];
    const menuEVotingPublik = [
        { to: 'pemilihan', text: t('panel.menu.elections'), icon: <ListChecks size={20} /> },
        { to: 'dashboard-pemilih', text: t('panel.menu.myBooth'), icon: <Box size={20} /> },
        { to: 'hasil-pemilihan', text: t('panel.menu.electionResults'), icon: <BarChart3 size={20} /> },
    ];

    // Judul header mengikuti halaman yang dibuka (dulu tulisan "Dashboard" tetap di semua halaman)
    const adminPath = location.pathname.replace(/^\/admin\/?/, '').replace(/\/$/, '');
    const EXTRA_TITLES = {
        '': t('panel.menu.overview'),
        'perencanaan-rkt/input-program': t('panel.title.inputProgram'),
        'request-pemilihan': t('panel.title.requestElection'),
    };
    const knownLinks = [...linksUtama, ...menuBemWebsite, ...menuBemTransparansi, ...menuBemBirokrasi, ...linksManajemenKM, ...menuMaster, ...menuAkademik, ...menuPanitiaEVoting, ...menuEVotingPublik];
    const pageTitle = EXTRA_TITLES[adminPath]
        || (knownLinks.find((l) => l.to === adminPath) || knownLinks.find((l) => adminPath.startsWith(l.to + '/')) || {}).text
        || (adminPath.startsWith('hasil-pemilihan') ? t('panel.menu.electionResults') : t('panel.title.fallback'));
    const docTitle = t('panel.title.docTitle', { title: pageTitle });
    useEffect(() => { document.title = docTitle; }, [docTitle]);

    // Nama grup + daftar itemnya: dipakai untuk penanda grup yang sedang aktif di sidebar dan "remah roti" di header.
    const isItemActive = (item) => (item.to === '/admin' ? adminPath === '' : (adminPath === item.to || adminPath.startsWith(item.to + '/')));
    const GROUP_LABEL = {
        kelolaEVoting: t('panel.group.committee'), kelolaWebsite: t('panel.group.website'), keterbukaanInformasi: t('panel.group.transparency'),
        birokrasiPusat: t('panel.group.bureaucracy'), manajemenKegiatan: t('panel.group.activities'), masterMenu: t('panel.group.master'),
        portalEVoting: t('panel.group.portal'), akademikPublikasi: t('panel.group.academic')
    };
    const GROUP_ITEMS = {
        kelolaEVoting: menuPanitiaEVoting, kelolaWebsite: menuBemWebsite, keterbukaanInformasi: menuBemTransparansi,
        birokrasiPusat: menuBemBirokrasi, manajemenKegiatan: linksManajemenKM, masterMenu: menuMaster,
        portalEVoting: menuEVotingPublik, akademikPublikasi: menuAkademik
    };
    const activeGroupKey = Object.keys(GROUP_ITEMS).find((k) => GROUP_ITEMS[k].some(isItemActive)) || null;
    const breadcrumbGroup = activeGroupKey ? GROUP_LABEL[activeGroupKey] : null;

    const switchRole = (index) => {
        setActiveRoleIndex(index);
        setIsRoleDropdownOpen(false);
        setSidebarOpen(false);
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

    // Hak akses menu: SATU fungsi untuk render dan pencarian, supaya yang tampil dan yang bisa dicari selalu sama.
    const isItemVisible = (item) => {
        if (item.show === false) return false;
        if (item.masterOnly && !isMaster) return false;
        if (item.reqEntity && !hasAccess(item.reqEntity, item.reqDiv)) return false;
        return true;
    };

    const renderNavLink = (item) => {
        if (!isItemVisible(item)) return null;

        return (
            <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin'}
                className="admin-nav-link"
                onClick={() => setSidebarOpen(false)}
            >
                <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
                <span className="admin-nav-text">{item.text}</span>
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
    const renderGroup = (key, label, IconComp, iconColor, items, featured = false) => {
        const visibleItems = items.filter((item) => isItemVisible(item) && matchesSearch(item));
        if (visibleItems.length === 0) return null;
        const isOpen = menuSearch.trim() ? true : !!openMenus[key];
        // Grup yang berisi halaman yang sedang dibuka diberi penanda titik (terlihat walau grupnya sedang tertutup).
        const hasActive = key === activeGroupKey;
        return (
            <div className={`admin-nav-group${featured ? ' featured' : ''}`}>
                <button
                    type="button"
                    className={`admin-nav-dropdown-toggle${isOpen ? ' is-open' : ''}${hasActive ? ' has-active' : ''}`}
                    onClick={() => toggleMenu(key)}
                    aria-expanded={isOpen}
                >
                    <div className="admin-nav-link-content">
                        <span className="admin-nav-group-icon"><IconComp size={20} color={iconColor} /></span>
                        <span className="admin-nav-group-label">{label}</span>
                    </div>
                    {hasActive && !isOpen && <span className="admin-nav-active-dot" role="img" aria-label={t('panel.layout.groupHasActive')} />}
                    <span className="admin-nav-group-badge">{visibleItems.length}</span>
                    <ChevronDown size={16} className={`admin-chevron ${isOpen ? 'open' : ''}`} aria-hidden="true" />
                </button>
                {isOpen && <div className="admin-nav-submenu">{visibleItems.map(renderNavLink)}</div>}
            </div>
        );
    };
    const handleLogout = () => {
        setSidebarOpen(false);
        signOut(auth)
            .then(() => { broadcastAuthChange('logout'); navigate("/login"); })
            .catch(() => notify(t('panel.layout.logoutFailed'), 'error'));
    };

    // Semua menu yang BENAR-BENAR terlihat oleh peran ini (urutan sama dengan tampilan), dipakai pencarian menu.
    const showPanelKpu = isPanitiaVoting && !!assignedEventId;
    const showBemGroups = !isActingAsPanitiaVoting && isBemPusat;
    // Menu inti (Ringkasan, Profil) tampil lebih dulu, lalu Portal E-Voting, lalu alat admin: supaya Portal tidak terdorong ke bawah pada Master.
    const isCoreLink = (item) => item.to === '/admin' || item.to === 'profil';
    const coreLinks = linksUtama.filter(isCoreLink);
    const adminToolLinks = linksUtama.filter((item) => !isCoreLink(item));
    const searchableItems = [
        ...coreLinks,
        ...(isActingAsPanitiaVoting && showPanelKpu ? menuPanitiaEVoting : []),
        ...menuEVotingPublik,
        ...(!isActingAsPanitiaVoting && showPanelKpu ? menuPanitiaEVoting : []),
        ...adminToolLinks,
        ...(showBemGroups ? [...menuBemWebsite, ...menuBemTransparansi, ...menuBemBirokrasi] : []),
        ...(showActivityMenu ? linksManajemenKM : []),
        ...(isMaster ? menuMaster : []),
        ...menuAkademik
    ].filter((item) => isItemVisible(item) && matchesSearch(item));

    // Enter di kotak pencarian langsung membuka hasil pertama; Esc mengosongkan pencarian.
    const handleSearchKeyDown = (e) => {
        if (e.key === 'Enter' && menuSearch.trim() && searchableItems.length > 0) {
            e.preventDefault();
            const target = searchableItems[0].to;
            setMenuSearch('');
            setSidebarOpen(false);
            navigate(target.startsWith('/') ? target : `/admin/${target}`);
        } else if (e.key === 'Escape' && menuSearch) {
            e.preventDefault();
            e.stopPropagation();
            setMenuSearch('');
        }
    };

    // --- LAYAR KHUSUS: Akun mahasiswa menunggu persetujuan admin ---
    // Ditampilkan sebagai pengganti alert()+logout paksa. User tetap login
    // dan bisa membaca penjelasannya, lalu memilih sendiri kapan mau logout.
    // Tidak ada janji hak pilih di sini: DPT tiap pemilihan ditetapkan panitia, terpisah dari persetujuan akun.
    if (accessStatus === 'pending') {
        return (
            <AccessStatusScreen
                icon={<Clock3 size={32} />}
                tone="pending"
                title={t('panel.access.pendingTitle')}
                message={t('panel.access.pendingMessage')}
                onLogout={handleLogout}
            />
        );
    }

    // --- LAYAR KHUSUS: Status akun tidak dikenali/tidak berhak akses ---
    if (accessStatus === 'denied') {
        const isPoster = deniedRole === 'peserta_poster';
        return (
            <AccessStatusScreen
                icon={<ShieldAlert size={32} />}
                tone="denied"
                title={isPoster ? t('panel.access.posterTitle') : t('panel.access.deniedTitle')}
                message={isPoster ? t('panel.access.posterMessage') : t('panel.access.deniedMessage')}
                onLogout={handleLogout}
            />
        );
    }

    // --- LAYAR KHUSUS: profil gagal dimuat (jaringan/izin) ---
    if (accessStatus === 'error') {
        return (
            <AccessStatusScreen
                icon={<AlertTriangle size={32} />}
                tone="error"
                title={t('panel.access.errorTitle')}
                message={t('panel.access.errorMessage')}
                onRetry={() => { setLoading(true); setAccessStatus('checking'); setReloadTick((n) => n + 1); }}
                onLogout={handleLogout}
            />
        );
    }

    if (loading || !profil) return <LoadingSpinner />;

    const RoleInfo = () => (
        <div className="admin-role-info">
            <div className="admin-role-position">{activeRole?.position || (profil?.role_global === 'mahasiswa' ? t('panel.sidebar.student') : t('panel.sidebar.guest'))}</div>
            {activeRole && <div className="admin-role-division">{activeRole.division || '-'}</div>}
            {activeRole && <div className="admin-role-entity">{activeRole.entity_name || '-'}</div>}
        </div>
    );

    const styles = {
        layout: { display: 'flex', minHeight: `calc(100vh - ${REAL_NAVBAR_HEIGHT})`, backgroundColor: '#f8fafc', position: 'relative', marginTop: MAIN_HEADER_HEIGHT },
        mainContainer: { width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column' },
        mobileHeader: { display: 'flex', alignItems: 'center', padding: '16px', backgroundColor: '#ffffff', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', color: '#1e293b',paddingTop: '30px', zIndex: 900, position: 'sticky', top: `calc(${REAL_NAVBAR_HEIGHT} - 30px)` },
        content: { flex: 1, minWidth: 0, padding: '24px', overflowY: 'auto' },
        overlay: { position: 'fixed', top: MAIN_HEADER_HEIGHT, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(2, 6, 23, 0.55)', zIndex: 1050 }
    };

    return (
        <AdminContext.Provider value={{ profil, sysConfig, activeRole }}>
            <div style={styles.layout}>
                {isSidebarOpen && <div style={styles.overlay} onClick={() => setSidebarOpen(false)}></div>}

                <aside className="admin-sidebar" id="admin-sidebar" aria-label={t('panel.sidebar.ariaLabel')} inert={!isSidebarOpen ? true : undefined} data-open={isSidebarOpen ? 'true' : 'false'}>
                    <div className="admin-sidebar-head">
                        {/* Tombol X (tutup) sebaris dengan lonceng, bukan position:absolute, supaya dua-duanya bisa diklik
                            (dulu tumpang tindih dan klik di area itu selalu ditelan lonceng). */}
                        <div className="admin-profile">
                            <img className="admin-avatar" src={profil?.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(profil?.namaTampilan || 'User')}&background=334155&color=fff&font-size=0.5`} alt={profil?.namaTampilan ? t('panel.sidebar.photoAlt', { name: profil.namaTampilan }) : t('panel.sidebar.photoAltNoName')} />
                            <div className="admin-profile-text">
                                <h2 className="admin-profile-name" title={profil?.namaTampilan || ''}>{profil?.namaTampilan}</h2>
                                {profil?.email && <div className="admin-profile-email" title={profil.email}>{profil.email}</div>}
                                {sysConfig?.isSystemMaintenance && <div className="admin-maint-badge"><AlertTriangle size={10}/> {t('panel.sidebar.maintenance')}</div>}
                            </div>
                            <div className="admin-head-actions">
                                <NotificationBell profil={profil ? { ...profil, uid: profil.uid || auth.currentUser?.uid } : null} />
                                <button type="button" ref={closeBtnRef} className="admin-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label={t('panel.sidebar.closeMenu')}><X size={22} /></button>
                            </div>
                        </div>

                        <div className="admin-role-wrap">
                            {!isMaster && profil.assignments && profil.assignments.length > 1 ? (
                                <>
                                    <button type="button" className="admin-role-switcher" aria-haspopup="listbox" aria-expanded={isRoleDropdownOpen} aria-label={t('panel.sidebar.switchRole')} onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}>
                                        <span className="admin-role-main"><span className="admin-role-caption">{t('panel.sidebar.activeRoleSwitch')}</span><RoleInfo /></span>
                                        <ChevronsUpDown size={16} aria-hidden="true" />
                                    </button>
                                    {isRoleDropdownOpen && (
                                        <div className="admin-role-dropdown" role="listbox" aria-label={t('panel.sidebar.roleList')}>
                                            {profil.assignments.map((role, idx) => (
                                                <button type="button" role="option" aria-selected={idx === activeRoleIndex} key={idx} className={`admin-role-option${idx === activeRoleIndex ? ' active' : ''}`} onClick={() => switchRole(idx)}>
                                                    <strong>{role.position}</strong> - {role.entity_name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="admin-role-card"><span className="admin-role-caption">{t('panel.sidebar.activeRole')}</span><RoleInfo /></div>
                            )}
                        </div>
                    </div>

                    <div className="admin-menu-search">
                        <Search size={15} className="admin-menu-search-icon" />
                        <input maxLength={300}
                            type="text"
                            aria-label={t('panel.sidebar.searchLabel')}
                            placeholder={t('panel.sidebar.searchPlaceholder')}
                            value={menuSearch}
                            onChange={(e) => setMenuSearch(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            className="admin-menu-search-input"
                        />
                        {menuSearch && (
                            <button type="button" className="admin-menu-search-clear" onClick={() => setMenuSearch('')} aria-label={t('panel.sidebar.clearSearch')}>
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <nav className="admin-nav" aria-label={t('panel.sidebar.navLabel')}>
                        {coreLinks.filter((item) => isItemVisible(item) && matchesSearch(item)).map(renderNavLink)}

                        {/* Portal E-Voting tepat sesudah menu inti (menu yang paling sering dicari). Saat sedang berperan sebagai panitia,
                            Panel KPU/Panitia yang tampil lebih dulu. */}
                        <hr className="admin-nav-divider" />
                        {isActingAsPanitiaVoting && showPanelKpu && renderGroup('kelolaEVoting', GROUP_LABEL.kelolaEVoting, Vote, '#60a5fa', menuPanitiaEVoting, true)}
                        {renderGroup('portalEVoting', GROUP_LABEL.portalEVoting, Vote, '#facc15', menuEVotingPublik, !(isActingAsPanitiaVoting && showPanelKpu))}
                        {!isActingAsPanitiaVoting && showPanelKpu && renderGroup('kelolaEVoting', GROUP_LABEL.kelolaEVoting, Vote, '#60a5fa', menuPanitiaEVoting)}

                        {adminToolLinks.some((item) => isItemVisible(item) && matchesSearch(item)) && (
                            <>
                                <hr className="admin-nav-divider" />
                                {adminToolLinks.filter((item) => isItemVisible(item) && matchesSearch(item)).map(renderNavLink)}
                            </>
                        )}

                        {/* Jika BEM Pusat DAN BUKAN sedang menggunakan Role Panitia */}
                        {showBemGroups && (
                            <>
                                <hr className="admin-nav-divider" />
                                {renderGroup('kelolaWebsite', GROUP_LABEL.kelolaWebsite, Network, '#cbd5e0', menuBemWebsite)}
                                {renderGroup('keterbukaanInformasi', GROUP_LABEL.keterbukaanInformasi, Landmark, '#cbd5e0', menuBemTransparansi)}
                                {renderGroup('birokrasiPusat', GROUP_LABEL.birokrasiPusat, ShieldCheck, '#cbd5e0', menuBemBirokrasi)}
                            </>
                        )}

                        {showActivityMenu && (
                            <>
                                <hr className="admin-nav-divider" />
                                {renderGroup('manajemenKegiatan', GROUP_LABEL.manajemenKegiatan, Briefcase, '#cbd5e0', linksManajemenKM)}
                            </>
                        )}

                        {isMaster && (
                            <>
                                <hr className="admin-nav-divider" />
                                {renderGroup('masterMenu', GROUP_LABEL.masterMenu, ShieldAlert, '#f87171', menuMaster)}
                            </>
                        )}

                        <hr className="admin-nav-divider" />
                        {renderGroup('akademikPublikasi', GROUP_LABEL.akademikPublikasi, BookOpenCheck, '#cbd5e0', menuAkademik)}

                        {menuSearch.trim() && searchableItems.length === 0 && (
                            <p className="admin-menu-search-empty" role="status">{t('panel.sidebar.noMatch', { query: menuSearch })}</p>
                        )}
                    </nav>

                    <div className="admin-sidebar-footer">
                        <Link to="/" className="admin-footer-link" onClick={() => setSidebarOpen(false)}>
                            <Globe size={20} aria-hidden="true" /><span>{t('panel.sidebar.viewSite')}</span>
                        </Link>
                        <button type="button" onClick={handleLogout} className="admin-logout-button">
                            <LogOut size={20} aria-hidden="true" /><span>{t('nav.logout')}</span>
                        </button>
                    </div>
                </aside>

                <div style={styles.mainContainer} className="admin-main-container">
                    <header style={styles.mobileHeader} className="admin-mobile-header">
                        <button type="button" ref={menuBtnRef} className="admin-menu-btn" onClick={() => setSidebarOpen(true)} aria-label={t('panel.header.openMenu')} aria-expanded={isSidebarOpen} aria-controls="admin-sidebar">
                            <PanelLeft size={24} aria-hidden="true" /><span className="admin-menu-btn-label" aria-hidden="true">{t('panel.header.menu')}</span>
                        </button>
                        <div className="admin-header-title">
                            {breadcrumbGroup && <span className="admin-breadcrumb">{breadcrumbGroup}<ChevronRight size={12} aria-hidden="true" /></span>}
                            <span className="admin-page-title" data-testid="admin-page-title">{pageTitle}</span>
                        </div>
                        {/* Lonceng pengumuman sudah selalu ada di bilah situs di atas (semua ukuran layar); tidak diulang di sini. */}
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

    /* ===== Sidebar (laci): tetap muncul lewat tombol Menu di semua ukuran layar, menimpa konten, lalu bisa ditutup lagi ===== */
    .admin-sidebar { position: fixed; top: 88px; bottom: 0; left: 0; width: min(300px, 88vw); box-sizing: border-box; display: flex; flex-direction: column; background: #0f172a; color: #e2e8f0; padding: 16px 14px calc(14px + env(safe-area-inset-bottom, 0px)); z-index: 1100; transform: translateX(-100%); transition: transform 0.28s ease; overscroll-behavior: contain; border-right: 1px solid #1e293b; font-family: Inter, sans-serif; }
    .admin-sidebar[data-open="true"] { transform: translateX(0); box-shadow: 12px 0 28px rgba(2, 6, 23, 0.45); }

    /* Kepala: profil + jabatan aktif */
    .admin-sidebar-head { position: relative; padding-bottom: 12px; margin-bottom: 10px; border-bottom: 1px solid #1e293b; }
    .admin-profile { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
    .admin-avatar { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid #334155; background: #1e293b; flex-shrink: 0; }
    .admin-profile-text { flex: 1; min-width: 0; }
    .admin-profile-name { margin: 0; font-size: 0.95rem; font-weight: 700; line-height: 1.25; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .admin-profile-email { margin-top: 1px; font-size: 0.72rem; color: #94a3b8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .admin-maint-badge { display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; padding: 2px 8px; border-radius: 10px; background: #ef4444; color: #ffffff; font-size: 0.7rem; }
    .admin-head-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
    .admin-sidebar-close { display: inline-flex; align-items: center; justify-content: center; min-width: 40px; min-height: 40px; padding: 0; background: none; border: none; border-radius: 10px; color: #94a3b8; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease; }
    .admin-sidebar-close:hover { background: #1e293b; color: #ffffff; }
    .admin-role-wrap { position: relative; }
    .admin-role-card, .admin-role-switcher { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; box-sizing: border-box; padding: 8px 12px; background: #1e293b; border: 1px solid #334155; border-radius: 12px; color: #ffffff; font-family: inherit; text-align: left; }
    .admin-role-card { flex-direction: column; align-items: flex-start; justify-content: flex-start; gap: 0; }
    .admin-role-switcher { cursor: pointer; transition: border-color 0.15s ease; }
    .admin-role-switcher:hover { border-color: #475569; }
    .admin-role-main { display: flex; flex-direction: column; min-width: 0; }
    .admin-role-caption { display: block; margin-bottom: 2px; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #64748b; }
    .admin-role-info { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px; min-width: 0; }
    .admin-role-position { flex-basis: 100%; font-size: 0.9rem; font-weight: 700; color: #f1f5f9; overflow-wrap: anywhere; }
    .admin-role-division { font-size: 0.78rem; color: #cbd5e1; overflow-wrap: anywhere; }
    .admin-role-entity { font-size: 0.72rem; color: #94a3b8; overflow-wrap: anywhere; }
    .admin-role-entity::before { content: '·'; margin-right: 6px; color: #64748b; }
    .admin-role-dropdown { position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 50; max-height: 260px; overflow-y: auto; background: #0f172a; border: 1px solid #334155; border-radius: 12px; box-shadow: 0 12px 24px rgba(0, 0, 0, 0.45); }
    .admin-role-option { display: block; width: 100%; min-height: 44px; padding: 10px 12px; background: transparent; border: none; border-bottom: 1px solid #1e293b; color: #cbd5e1; font-family: inherit; font-size: 0.82rem; text-align: left; cursor: pointer; }
    .admin-role-option:hover { background: #1e293b; color: #ffffff; }
    .admin-role-option.active { background: #2563eb; color: #ffffff; }

    /* Pencarian menu */
    .admin-menu-search { position: relative; display: flex; align-items: center; margin-bottom: 10px; }
    .admin-menu-search-icon { position: absolute; left: 12px; color: #64748b; pointer-events: none; }
    .admin-menu-search-input { width: 100%; box-sizing: border-box; min-height: 40px; padding: 9px 36px 9px 34px; background: #111c33; border: 1px solid #1e293b; border-radius: 10px; color: #e2e8f0; font-family: inherit; font-size: 0.85rem; outline: none; transition: border-color 0.15s ease, background-color 0.15s ease; }
    .admin-menu-search-input::placeholder { color: #64748b; }
    .admin-menu-search-input:focus { border-color: #3b82f6; background: #0b1428; }
    .admin-menu-search-clear { position: absolute; right: 4px; display: inline-flex; align-items: center; justify-content: center; min-width: 32px; min-height: 32px; padding: 0; background: none; border: none; border-radius: 8px; color: #94a3b8; cursor: pointer; }
    .admin-menu-search-clear:hover { color: #ffffff; background: rgba(255, 255, 255, 0.08); }
    .admin-menu-search-empty { margin: 0; padding: 20px 8px; color: #64748b; font-size: 0.85rem; text-align: center; }

    /* Daftar menu */
    .admin-nav { display: flex; flex-direction: column; gap: 2px; flex: 1; min-height: 0; margin-right: -6px; padding-right: 6px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #334155 transparent; }
    .admin-nav::-webkit-scrollbar { width: 6px; }
    .admin-nav::-webkit-scrollbar-thumb { background: #334155; border-radius: 6px; }
    .admin-nav-divider { flex-shrink: 0; width: 100%; margin: 8px 0; border: none; border-top: 1px solid #1e293b; }
    .admin-nav-link { position: relative; display: flex; align-items: center; gap: 12px; min-height: 44px; box-sizing: border-box; padding: 10px 12px; border-radius: 10px; color: #cbd5e1; font-size: 0.9rem; text-decoration: none; transition: background-color 0.15s ease, color 0.15s ease; }
    .admin-nav-icon { display: inline-flex; flex-shrink: 0; color: #94a3b8; transition: color 0.15s ease; }
    .admin-nav-text { min-width: 0; overflow-wrap: anywhere; }
    .admin-nav-link:hover:not(.active) { background: #1e293b; color: #ffffff; }
    .admin-nav-link:hover:not(.active) .admin-nav-icon { color: #e2e8f0; }
    .admin-nav-link.active { background: rgba(59, 130, 246, 0.16); color: #ffffff; font-weight: 600; }
    .admin-nav-link.active .admin-nav-icon { color: #60a5fa; }
    .admin-nav-link.active::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 3px; border-radius: 0 3px 3px 0; background: #3b82f6; }

    .admin-nav-group { display: flex; flex-direction: column; margin-top: 2px; }
    .admin-nav-dropdown-toggle { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; box-sizing: border-box; padding: 10px 12px; background: transparent; border: 1px solid transparent; border-radius: 10px; color: #cbd5e1; font-family: inherit; font-size: 0.9rem; font-weight: 600; text-align: left; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
    .admin-nav-dropdown-toggle:hover, .admin-nav-dropdown-toggle.is-open { background: #1e293b; color: #ffffff; }
    .admin-nav-link-content { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; }
    .admin-nav-group-icon { display: inline-flex; flex-shrink: 0; }
    .admin-nav-group-label { min-width: 0; overflow-wrap: anywhere; }
    .admin-nav-group-badge { flex-shrink: 0; padding: 1px 7px; border-radius: 10px; background: rgba(255, 255, 255, 0.08); color: #94a3b8; font-size: 0.7rem; font-weight: 700; }
    .admin-nav-active-dot { flex-shrink: 0; width: 8px; height: 8px; border-radius: 50%; background: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.25); }
    .admin-chevron { flex-shrink: 0; color: #64748b; transition: transform 0.2s ease-in-out; }
    .admin-chevron.open { transform: rotate(180deg); }
    .admin-nav-group.featured > .admin-nav-dropdown-toggle { background: rgba(250, 204, 21, 0.07); border-color: rgba(250, 204, 21, 0.26); color: #fde68a; }
    .admin-nav-group.featured > .admin-nav-dropdown-toggle:hover { background: rgba(250, 204, 21, 0.12); }
    .admin-nav-submenu { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 6px 20px; padding-left: 10px; border-left: 1px solid #1e293b; }
    .admin-nav-submenu .admin-nav-link { font-size: 0.87rem; }

    /* Kaki: lihat situs + keluar */
    .admin-sidebar-footer { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; padding-top: 12px; border-top: 1px solid #1e293b; }
    .admin-footer-link { display: flex; align-items: center; gap: 12px; min-height: 44px; box-sizing: border-box; padding: 10px 12px; border-radius: 10px; color: #94a3b8; font-size: 0.88rem; text-decoration: none; transition: background-color 0.15s ease, color 0.15s ease; }
    .admin-footer-link:hover { background: #1e293b; color: #ffffff; }
    .admin-logout-button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; box-sizing: border-box; padding: 10px 12px; background: transparent; border: 1px solid #334155; border-radius: 10px; color: #cbd5e1; font-family: inherit; font-size: 0.9rem; text-align: left; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
    .admin-logout-button:hover { background-color: #b91c1c; border-color: #b91c1c; color: #ffffff; }

    /* Header halaman: tombol Menu (berlabel di layar lebar), remah roti, judul */
    .admin-menu-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 44px; min-height: 44px; margin-left: -8px; padding: 0 10px; background: none; border: none; border-radius: 10px; color: #1e293b; font-family: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: background-color 0.15s ease; }
    .admin-menu-btn:hover { background: #f1f5f9; }
    .admin-header-title { display: flex; flex-direction: column; justify-content: center; min-width: 0; margin-left: 10px; line-height: 1.2; }
    .admin-breadcrumb { display: inline-flex; align-items: center; gap: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #64748b; font-size: 0.72rem; }
    .admin-page-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #1e293b; font-size: 1.1rem; font-weight: 600; }
    @media (max-width: 340px) { .admin-menu-btn-label { display: none; } .admin-menu-btn { padding: 0; } .admin-header-title { margin-left: 6px; } }

    /* Fokus keyboard + gerak berkurang */
    .admin-sidebar button:focus-visible, .admin-sidebar a:focus-visible, .admin-sidebar input:focus-visible, .admin-mobile-header button:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .admin-sidebar, .admin-chevron, .admin-nav-link, .admin-nav-dropdown-toggle { transition: none; } }
    /* Catatan perilaku (2026-07-28): sidebar SENGAJA berupa laci di semua ukuran layar (tombol Menu selalu ada, tidak ada ruang
       yang dicadangkan di kiri); jangan menambah blok media-query desktop yang mencadangkan padding-left. */
`;
document.head.appendChild(styleSheet);

export default AdminLayout;