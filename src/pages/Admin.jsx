import React, { useState, useEffect, useMemo } from 'react';
import { useAdmin } from '../layouts/AdminLayout';
import { db } from '../firebase/firebaseConfig';
import { collection, query, where, getDocs, getCountFromServer, doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  Wallet,
  FileText,
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Users,
  Shield,
  Vote,
  Building2,
  LayoutDashboard,
  ChevronRight,
  BookOpen,
  BookOpenCheck,
  UserCheck,
  Calendar as CalendarIcon,
  MapPin,
  UserCircle,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { cssStyles } from './Admin.styles';
import { useI18n } from '../i18n/I18nProvider';
import { rich } from '../utils/richText';

const Admin = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const { t, formatDate } = useI18n();
    
    // State Data
    const [stats, setStats] = useState({
        budgetTotal: 0, budgetUsed: 0, proposalPending: 0, proposalNeedRevision: 0, rktStatus: 'NOT_SUBMITTED',
        totalUsers: 0, totalOrgs: 0, rktPending: 0,
        // "Perlu Tindakan" untuk Master -- real-time (onSnapshot), bukan sekali-ambil, supaya
        // angka selalu terkini tanpa perlu refresh manual saat Master sedang kerja dari dashboard.
        pendingUsers: 0, pendingRktMaster: 0, pendingProposalsMaster: 0, pendingBerkas: 0, pendingPublikasi: 0
    });
    
    const [greeting, setGreeting] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    // Jaring pengaman: bila konfigurasi sistem tak kunjung datang (dokumen belum ada / jaringan lambat), dasbor tetap
    // dimuat dengan periode bawaan setelah 4 detik, bukan menunggu selamanya di "Memuat Dashboard...".
    const [configWaited, setConfigWaited] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setConfigWaited(true), 4000);
        return () => clearTimeout(timer);
    }, []);

    // --- STATE WIDGET KALENDER & MODAL ---
    const [publicEvents, setPublicEvents] = useState([]);
    const [masterOrgs, setMasterOrgs] = useState({});
    const [selectedEvent, setSelectedEvent] = useState(null); // Untuk Modal Detail

    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    useEffect(() => {
        const hour = new Date().getHours();
        // disimpan sebagai kunci kamus; diterjemahkan saat render (ikut berganti bila bahasa diganti)
        if (hour < 11) setGreeting("panel.ov.greetMorning");
        else if (hour < 15) setGreeting("panel.ov.greetNoon");
        else if (hour < 18) setGreeting("panel.ov.greetAfternoon");
        else setGreeting("panel.ov.greetEvening");
    }, []);

    // --- LOGIC DETEKSI TIPE USER ---
    const userType = useMemo(() => {
        if (!profil) return 'GUEST';
        if (profil.role_global === 'master') return 'MASTER';
        if (activeRole) {
            const eid = activeRole.entity_id;
            const div = (activeRole.division || '').toLowerCase();
            if ((eid === 'bem_pusat' && ['inti', 'sekretariat jenderal', 'kementerian keuangan', 'kementerian dalam negeri', 'bendahara'].some(k => div.includes(k))) ||
                (eid === 'dpm_pusat' && div.includes('anggaran'))) {
                return 'REVIEWER';
            }
            return 'ORMAWA';
        }
        return 'MAHASISWA';
    }, [profil, activeRole]);

    // --- FETCH DATA (STATS & KALENDER) ---
    useEffect(() => {
        if (!sysConfig && !configWaited) return undefined;
        let cancelled = false;

        // Fetch Master Organisasi
        const fetchMasterOrgs = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'organization_structure');
                const snap = await getDoc(docRef);
                if (cancelled) return;
                if (snap.exists() && snap.data().entities) {
                    const entities = snap.data().entities;
                    setMasterOrgs(entities);
                    // PERBAIKAN (2026-07-29): dulu totalOrgs hardcode angka 15, sekarang dihitung
                    // sungguhan dari jumlah entitas organisasi yang benar-benar terdaftar.
                    setStats(prev => ({ ...prev, totalOrgs: Object.keys(entities).length }));
                }
            } catch (error) { console.error("Error org:", error); }
        };
        fetchMasterOrgs();

        // Fetch Data Dashboard
        const loadDashboard = async () => {
            setLoading(true);
            setLoadError(false);
            try {
                if (userType === 'MASTER') {
                    const snapUser = await getCountFromServer(collection(db, 'users'));
                    if (cancelled) return;
                    setStats(prev => ({ ...prev, totalUsers: snapUser.data().count }));
                }
                else if (userType === 'ORMAWA' && activeRole) {
                    const rktQ = query(collection(db, 'rkt_submissions'), where('orgId', '==', activeRole.entity_id), where('periode', '==', periodeAktif));
                    const rktSnap = await getDocs(rktQ);
                    let limit = 0, rktSts = 'NOT_SUBMITTED';
                    if (!rktSnap.empty) { const d = rktSnap.docs[0].data(); limit = d.finalBudgetLimit || 0; rktSts = d.status; }

                    const progQ = query(collection(db, 'programs'), where('orgId', '==', activeRole.entity_id), where('periode', '==', periodeAktif));
                    const progSnap = await getDocs(progQ);
                    const used = progSnap.docs.reduce((acc, curr) => acc + (parseInt(curr.data().estimasiBiaya) || 0), 0);

                    const propQ = query(collection(db, 'activity_proposals'), where('orgId', '==', activeRole.entity_id), where('status', 'in', ['REVISION_INTERNAL', 'REVISION_KM']));
                    const propCount = (await getCountFromServer(propQ)).data().count; // hitung saja: 1 baca per 1000 dokumen, bukan baca semua

                    if (cancelled) return;
                    setStats(prev => ({ ...prev, budgetTotal: limit, budgetUsed: used, proposalNeedRevision: propCount, rktStatus: rktSts }));
                }
                else if (userType === 'REVIEWER' && activeRole) {
                    const waitQ = query(collection(db, 'activity_proposals'), where('status', '==', 'WAITING_KM'));
                    const waitCount = (await getCountFromServer(waitQ)).data().count;
                    const rktPendingQ = query(collection(db, 'rkt_submissions'), where('status', '==', 'PENDING_REVIEW'), where('periode', '==', periodeAktif));
                    const rktPendingCount = (await getCountFromServer(rktPendingQ)).data().count;
                    if (cancelled) return;
                    setStats(prev => ({ ...prev, proposalPending: waitCount, rktPending: rktPendingCount }));
                }
            } catch (error) {
                console.error("Dashboard error:", error);
                // angka 0 dari kueri yang gagal tampak seperti data sungguhan: beri tahu pengguna
                if (!cancelled) setLoadError(true);
            } finally { if (!cancelled) setLoading(false); }
        };
        loadDashboard();

        // PANEL "PERLU TINDAKAN" (Master) -- real-time (onSnapshot, bukan sekali-ambil) supaya
        // Master bisa langsung kerja dari dashboard tanpa perlu refresh manual: setiap collection
        // yang butuh review/verifikasi Master dipantau live, tiap kartu link langsung ke halaman
        // kerjanya. Semua query di sini sudah cocok dengan rule isAdmin() (Master lolos).
        const actionUnsubs = [];
        if (userType === 'MASTER') {
            actionUnsubs.push(onSnapshot(
                query(collection(db, 'users'), where('role_global', '==', 'mahasiswa'), where('isVerifiedStudent', '==', false)),
                (snap) => setStats(prev => ({ ...prev, pendingUsers: snap.size })),
                (err) => console.error('Pending users listener error:', err)
            ));
            actionUnsubs.push(onSnapshot(
                query(collection(db, 'rkt_submissions'), where('status', '==', 'PENDING_REVIEW'), where('periode', '==', periodeAktif)),
                (snap) => setStats(prev => ({ ...prev, pendingRktMaster: snap.size })),
                (err) => console.error('Pending RKT listener error:', err)
            ));
            actionUnsubs.push(onSnapshot(
                query(collection(db, 'activity_proposals'), where('status', '==', 'WAITING_KM')),
                (snap) => setStats(prev => ({ ...prev, pendingProposalsMaster: snap.size })),
                (err) => console.error('Pending proposal listener error:', err)
            ));
            actionUnsubs.push(onSnapshot(
                query(collection(db, 'submissions'), where('currentStatus', '==', 'Diajukan')),
                (snap) => setStats(prev => ({ ...prev, pendingBerkas: snap.size })),
                (err) => console.error('Pending berkas listener error:', err)
            ));
            actionUnsubs.push(onSnapshot(
                query(collection(db, 'repository'), where('status', '==', 'pending')),
                (snap) => setStats(prev => ({ ...prev, pendingPublikasi: snap.size })),
                (err) => console.error('Pending publikasi listener error:', err)
            ));
        }

        // Listener untuk Kalender Publik (Hanya yang APPROVED_DAGRI)
        const qEvents = query(collection(db, 'programs'), where('statusPenanggalan', '==', 'APPROVED_DAGRI'));
        const unsub = onSnapshot(qEvents, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            
            // Dapatkan tanggal hari ini (Format YYYY-MM-DD)
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

            // FILTER: Hanya ambil acara yang tanggalnya HARI INI atau DI MASA DEPAN
            const upcomingEvents = list.filter(ev => {
                const eventDate = ev.timestampSort || ev.tglMulai || '9999-12-31';
                return eventDate >= todayStr; 
            });
            
            // Urutkan jadwal yang terdekat di paling atas
            const sortedList = upcomingEvents.sort((a, b) => {
                const dateA = a.timestampSort || a.tglMulai || '9999-12-31';
                const dateB = b.timestampSort || b.tglMulai || '9999-12-31';
                return dateA.localeCompare(dateB);
            });
            
            setPublicEvents(sortedList);
        }, (error) => { reportSnapshotError(error, 'pages/Admin'); });

        return () => { cancelled = true; unsub(); actionUnsubs.forEach((fn) => fn()); };
    }, [activeRole, userType, sysConfig, periodeAktif, configWaited, reloadTick]);

    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num);

    const getNamaOrganisasi = (req) => {
        if (req.orgId && masterOrgs[req.orgId]) return masterOrgs[req.orgId].name;
        return t('panel.ov.internalOrg');
    };

    // Helper H-X
    const getCountdown = (ev) => {
        if (!ev || ev.dateMode === 'TENTATIVE') return null;
        let startDate = ev.tglMulai;
        if (ev.dateMode === 'SERIES' && ev.jadwalSeries?.length > 0) {
            startDate = [...ev.jadwalSeries].sort((a,b) => a.tgl.localeCompare(b.tgl))[0].tgl;
        }
        if (!startDate) return null;

        const today = new Date(); today.setHours(0,0,0,0);
        const target = new Date(startDate); target.setHours(0,0,0,0);
        const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

        if (diffDays > 0) return { text: t('panel.ov.countdownDays', { n: diffDays }), cls: 'badge-blue' };
        if (diffDays === 0) return { text: t('panel.ov.today'), cls: 'badge-red' };
        return { text: t('panel.ov.finished'), cls: 'badge-gray' };
    };

    // --- COMPONENT KHUSUS MAHASISWA (SUDAH DINAMIS) ---
    const StudentProfileCard = ({ user }) => {
        // 1. Ambil data prodi dari database (sesuaikan nama fieldnya jika berbeda)
        const prodiName = user?.prodi || user?.programStudi || t('panel.ov.notSetCap');
        
        // 2. Logika Status Akun (Misalnya akun di-suspend atau belum di-approve)
        // Kita asumsikan defaultnya Aktif, kecuali database secara tegas menulis false/suspended
        const isAccountActive = user?.isActive !== false && user?.status !== 'SUSPENDED';
        // "Verifikasi" hanya berlaku untuk akun mahasiswa; Master/admin/panitia tidak melewati persetujuan itu.
        const isStudent = user?.role_global === 'mahasiswa';
        const ROLE_LABEL = { master: 'Super Admin', admin: 'Admin', panitia: t('panel.ov.roleCommittee') };

        return (
            <div className="student-card">
                <div className="student-header-bg"></div>
                <div className="student-body">
                    <div className="student-avatar">
                        <img loading="lazy" decoding="async" 
                            src={user?.foto || `https://ui-avatars.com/api/?name=${user?.namaTampilan?.replace(/\s/g, '+') || 'User'}&background=3b82f6&color=fff&size=128`} 
                            alt={t('panel.ov.profileAlt')}
                        />
                    </div>
                    <div className="student-info">
                        <h2>{user?.namaTampilan || t('panel.ov.userName')}</h2>
                        <p className="student-nim">{user?.nim || (isStudent ? t('panel.ov.nimMissing') : (user?.email || '-'))}</p>

                        {/* Jika belum disetujui, tambahkan class 'unverified' agar warnanya kuning */}
                        <div className={`verified-badge ${!isStudent || user?.isVerifiedStudent ? '' : 'unverified'}`}>
                            <UserCheck size={14}/> {isStudent ? (user?.isVerifiedStudent ? t('panel.ov.verifiedStudent') : t('panel.ov.awaitingApproval')) : (ROLE_LABEL[user?.role_global] || t('panel.ov.activeAccount'))}
                        </div>
                    </div>
                    <div className="student-meta">
                        <div className="meta-item">
                            <span className="label">{t('panel.ov.prodi')}</span>
                            {/* Jika namanya panjang (Misal: Elektronika Instrumentasi), teks akan menyesuaikan ruang */}
                            <span className="val dynamic-text">{prodiName}</span>
                        </div>
                        <div className="meta-item">
                            <span className="label">{t('panel.ov.accountStatus')}</span>
                            {/* Warna teks akan merah jika Nonaktif, hijau jika Aktif */}
                            <span className={`val ${isAccountActive ? 'active' : 'inactive'}`}>
                                {isAccountActive ? t('panel.ov.active') : t('panel.ov.inactive')}
                            </span>
                        </div>
                    </div>
                    <Link to="/admin/profil" className="btn-edit-profile">{t('panel.ov.editProfile')}</Link>
                </div>
            </div>
        );
    };

    const MenuCard = ({ icon: Icon, title, desc, to, color }) => (
        <Link to={to} className="menu-card">
            <div className="menu-icon" style={{background: `${color}15`, color: color}}><Icon size={24}/></div>
            <div className="menu-text"><h4>{title}</h4><p>{desc}</p></div>
            <ChevronRight size={20} className="menu-arrow"/>
        </Link>
    );

    const StatWidget = ({ title, value, icon: Icon, color, subtext, link }) => (
        <div className="stat-widget" style={{ borderBottom: `4px solid ${color}` }}>
            <div className="stat-header"><div className="stat-icon-bg" style={{ backgroundColor: `${color}15`, color: color }}><Icon size={24} /></div></div>
            <div className="stat-body">
                <h3 className="stat-value">{value}</h3>
                <p className="stat-title">{title}</p>
                {subtext && <p className="stat-sub">{subtext}</p>}
                {link && <Link to={link} className="stat-link" style={{color: color}}>Lihat Detail <ArrowRight size={14}/></Link>}
            </div>
        </div>
    );

    // --- WIDGET AGENDA KAMPUS (LIST VIEW) ---
    const AgendaWidget = () => (
        <div className="agenda-widget">
            <div className="agenda-header">
                <h3><CalendarIcon size={20} color="#2563eb"/> {t('panel.ov.agendaTitle')}</h3>
                <p>{t('panel.ov.agendaDesc')}</p>
            </div>
            <div className="agenda-list">
                {publicEvents.length === 0 ? (
                    <div className="empty-agenda">
                        <CheckCircle2 size={32} color="#94a3b8" style={{marginBottom:10}}/>
                        <p>{t('panel.ov.agendaEmpty')}</p>
                    </div>
                ) : (
                    publicEvents.slice(0, 5).map(ev => { // Tampilkan max 5 agar dashboard tidak kepanjangan
                        const countdown = getCountdown(ev);
                        return (
                            <div key={ev.id} className="agenda-item" role="button" tabIndex={0} aria-label={t('panel.ov.agendaOpen', { name: ev.namaKegiatan || '' })} onClick={() => setSelectedEvent(ev)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEvent(ev); } }}>
                                <div className="ag-date-box">
                                    <div className="ag-month">{ev.dateDisplay ? ev.dateDisplay.split(' ')[1] : '-'}</div>
                                    <div className="ag-day">{ev.dateDisplay ? ev.dateDisplay.split(' ')[0] : '-'}</div>
                                </div>
                                <div className="ag-content">
                                    <div className="ag-title-row">
                                        <h4 className="ag-title">{ev.namaKegiatan}</h4>
                                        {countdown && <span className={`ag-badge ${countdown.cls}`}>{countdown.text}</span>}
                                    </div>
                                    <div className="ag-meta">
                                        <span><Users size={12}/> {getNamaOrganisasi(ev)}</span>
                                        <span><MapPin size={12}/> {ev.lokasi || t('panel.ov.notSet')}</span>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>
            {publicEvents.length > 5 && (
                <div className="agenda-footer">
                    <Link to="/kalender" className="btn-view-all">{t('panel.ov.viewAllCalendar')}</Link>
                </div>
            )}
        </div>
    );

    // --- RENDER SCREEN ---
    if (loading) return <div role="status" aria-live="polite" style={{padding:40, textAlign:'center'}}>{t('panel.ov.loading')}</div>;

    return (
        <div className="dashboard-container">
            <InlineCss css={cssStyles} />

            <div className="welcome-banner">
                <div className="welcome-text">
                    <h1>{greeting ? t(greeting) : ''}, {profil?.namaTampilan?.split(' ')[0]}! 👋</h1>
                    <p>
                        {userType === 'MASTER' ? t('panel.ov.welcomeMaster') :
                         userType === 'MAHASISWA' ? t('panel.ov.welcomeStudent') :
                         <>{rich(t('panel.ov.activeAs'), { role: <span className="role-badge">{activeRole?.position}</span>, org: <strong>{activeRole?.entity_name}</strong> })}</>
                        }
                    </p>
                </div>
                <div className="date-display">
                    <Clock size={16} /><span>{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
            </div>

            {/* --- LAYOUT UTAMA --- */}
            <div className="global-layout">
                
                {/* KOLOM KIRI (KONTEN DASHBOARD UTAMA SESUAI TIPE) */}
                <div className="main-col">
                    {loadError && (
                        <div className="load-error" role="alert">
                            <AlertCircle size={20} />
                            <span>{t('panel.ov.loadError')}</span>
                            <button type="button" onClick={() => setReloadTick((n) => n + 1)}>{t('common.retry')}</button>
                        </div>
                    )}

                    {/* DASHBOARD MAHASISWA */}
                    {userType === 'MAHASISWA' && (
                        <div className="menu-grid">
                            <MenuCard title={t('panel.ov.card.evoting.title')} desc={t('panel.ov.card.evoting.desc')} icon={Vote} color="#F59E0B" to="/admin/pemilihan" />
                            <MenuCard title={t('panel.ov.card.publication.title')} desc={t('panel.ov.card.publication.desc')} icon={BookOpen} color="#0EA5E9" to="/admin/publikasi/submit" />
                            <MenuCard title={t('panel.ov.card.berkas.title')} desc={t('panel.ov.card.berkas.desc')} icon={FileText} color="#059669" to="/layanan/berkaskm" />
                            <MenuCard title={t('panel.ov.card.letters.title')} desc={t('panel.ov.card.letters.desc')} icon={LayoutDashboard} color="#2563EB" to="/layanan" />
                            <MenuCard title={t('panel.ov.card.transparency.title')} desc={t('panel.ov.card.transparency.desc')} icon={Wallet} color="#10B981" to="/keterbukaan-informasi/anggaran" />
                            <MenuCard title={t('panel.ov.card.documents.title')} desc={t('panel.ov.card.documents.desc')} icon={FileText} color="#8B5CF6" to="/dokumen" />
                            <MenuCard title={t('panel.ov.card.news.title')} desc={t('panel.ov.card.news.desc')} icon={BookOpen} color="#DB2777" to="/berita" />
                            <MenuCard title={t('panel.ov.card.structure.title')} desc={t('panel.ov.card.structure.desc')} icon={Users} color="#475569" to="/struktur" />
                        </div>
                    )}

                    {/* DASHBOARD ORMAWA */}
                    {userType === 'ORMAWA' && (
                        <div className="stats-row">
                            <div className="content-card">
                                <div className="card-header"><h3><FileText size={20} color="#64748b"/> Status Proposal Program Kerja Tahunan</h3></div>
                                <div className="card-body-center">
                                    <div className={`status-pill large ${stats.rktStatus}`}>
                                        {stats.rktStatus === 'APPROVED' ? <CheckCircle2 size={20}/> : stats.rktStatus === 'PENDING_REVIEW' ? <Clock size={20}/> : <AlertCircle size={20}/>}
                                        <span>{stats.rktStatus === 'APPROVED' ? 'Disetujui' : stats.rktStatus === 'PENDING_REVIEW' ? 'Menunggu Review' : 'Belum/Revisi'}</span>
                                    </div>
                                    <p className="status-desc">{stats.rktStatus !== 'APPROVED' ? "Segera selesaikan proposal tahunan." : "Proposal kegiatan disetujui. Silakan ajukan kegiatan."}</p>
                                    {stats.rktStatus !== 'APPROVED' && <Link to="/admin/perencanaan-rkt" className="btn-action primary">Cek Proposal</Link>}
                                </div>
                            </div>
                            <div className="content-card">
                                <div className="card-header"><h3><Wallet size={20} color="#64748b"/> Serapan Anggaran</h3></div>
                                <div className="budget-display">
                                    <div className="budget-val">{formatRp(stats.budgetUsed)}</div>
                                    <div className="budget-sub">dari Pagu {formatRp(stats.budgetTotal)}</div>
                                </div>
                                <div className="progress-bg"><div className="progress-fill" style={{ width: stats.budgetTotal > 0 ? `${Math.min((stats.budgetUsed/stats.budgetTotal)*100, 100)}%` : '0%', background: stats.budgetUsed > stats.budgetTotal ? '#ef4444' : '#3b82f6' }}></div></div>
                                <div className="budget-footer"><span>{stats.budgetTotal > 0 ? ((stats.budgetUsed/stats.budgetTotal)*100).toFixed(1) : 0}% Terserap</span></div>
                            </div>
                            <div className="content-card">
                                <div className="card-header"><h3><AlertCircle size={20} color="#ef4444"/> Perlu Tindakan</h3></div>
                                <div className="action-stat"><strong>{stats.proposalNeedRevision}</strong><span>Proposal Butuh Revisi</span></div>
                                {stats.proposalNeedRevision > 0 ? <Link to="/admin/program-divisi" className="btn-action danger">Perbaiki Sekarang</Link> : <div className="all-clear"><CheckCircle2 size={24} color="#10b981"/> Aman.</div>}
                            </div>
                        </div>
                    )}

                    {/* DASHBOARD REVIEWER */}
                    {userType === 'REVIEWER' && (
                        <div className="stats-row">
                            <StatWidget title="Proposal Kegiatan Menunggu" value={stats.rktPending} icon={FileText} color="#2563eb" subtext="Proposal Tahunan Baru" link="/admin/verifikasi-rkt" />
                            <StatWidget title="Proposal Kegiatan" value={stats.proposalPending} icon={Activity} color="#f59e0b" subtext="Event Menunggu Review" link="/admin/verifikasi-eksternal" />
                        </div>
                    )}

                    {/* DASHBOARD MASTER */}
                    {userType === 'MASTER' && (
                        <>
                            <div className="action-needed-header">
                                <h3><AlertCircle size={18} color="#f59e0b"/> Perlu Tindakan Anda</h3>
                                <p>Diperbarui langsung (real-time) -- klik kartu untuk lanjut kerja.</p>
                            </div>
                            <div className="stats-row">
                                <StatWidget title="User Baru Menunggu" value={stats.pendingUsers} icon={UserCheck} color="#ef4444" subtext="Verifikasi Pendaftaran" link="/admin/manajemen-pengguna" />
                                <StatWidget title="RKT Menunggu Review" value={stats.pendingRktMaster} icon={FileText} color="#2563eb" subtext="Proposal Tahunan" link="/admin/verifikasi-rkt" />
                                <StatWidget title="Proposal Kegiatan" value={stats.pendingProposalsMaster} icon={Activity} color="#f59e0b" subtext="Menunggu Verifikasi" link="/admin/verifikasi-eksternal" />
                                <StatWidget title="Berkas KM Menunggu" value={stats.pendingBerkas} icon={BookOpen} color="#0891b2" subtext="Layanan Berkas" link="/admin/berkas" />
                                <StatWidget title="Karya Ilmiah Menunggu" value={stats.pendingPublikasi} icon={BookOpenCheck} color="#7c3aed" subtext="Verifikasi Publikasi" link="/admin/kelola-publikasi" />
                            </div>

                            <div className="stats-row">
                                <StatWidget title="Total User" value={stats.totalUsers} icon={Users} color="#8b5cf6"/>
                                <StatWidget title="Total Organisasi" value={stats.totalOrgs} icon={Shield} color="#10b981"/>
                            </div>
                            <div className="master-panel">
                                <h3>Panel Super Admin</h3>
                                <div className="shortcuts-grid">
                                    <Link to="/admin/konfigurasi-sistem" className="shortcut-card"><div className="icon-box"><Activity/></div><span>Konfigurasi Sistem</span></Link>
                                    <Link to="/admin/manajemen-pengguna" className="shortcut-card"><div className="icon-box"><Users/></div><span>Manajemen Pengguna</span></Link>
                                    <Link to="/admin/organisasi" className="shortcut-card"><div className="icon-box"><Building2/></div><span>Master Organisasi</span></Link>
                                </div>
                            </div>
                        </>
                    )}

                </div>

                {/* KOLOM KANAN (PROFIL & WIDGET AGENDA) */}
                <div className="side-col">
                    <StudentProfileCard user={profil} />
                    <AgendaWidget />
                </div>
            </div>

            {/* --- MODAL POPUP DETAIL AGENDA (READ ONLY PUBLIK) --- */}
            {selectedEvent && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <div className="modal-header">
                            <div>
                                <h2 style={{margin:0, fontSize:'1.4rem', color:'#0f172a'}}>{selectedEvent.namaKegiatan}</h2>
                                <span style={{fontSize:'0.8rem', color:'#2563eb', fontWeight:700, background:'#eff6ff', padding:'2px 8px', borderRadius:4, marginTop:4, display:'inline-block'}}>
                                    {getNamaOrganisasi(selectedEvent)} • {selectedEvent.penanggungJawab}
                                </span>
                            </div>
                            <button aria-label={t('common.close')} className="btn-close" onClick={() => setSelectedEvent(null)}><XCircle size={24}/></button>
                        </div>
                        <div className="modal-body">
                            
                            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20}}>
                                <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                    <div style={{fontSize:'0.75rem', color:'#64748b', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>{t('panel.ov.eventSchedule')}</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#0f172a', display:'flex', alignItems:'center', gap:6}}><CalendarIcon size={16}/> {selectedEvent.dateDisplay || '-'}</div>
                                </div>
                                <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                    <div style={{fontSize:'0.75rem', color:'#64748b', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>{t('panel.ov.eventLocation')}</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#0f172a', display:'flex', alignItems:'center', gap:6}}><MapPin size={16}/> {selectedEvent.dateMode === 'TENTATIVE' ? t('panel.ov.toBeDecided') : (selectedEvent.lokasi || t('panel.ov.notSet'))}</div>
                                </div>
                            </div>

                            <div style={{marginBottom: 20}}>
                                <h4 style={{fontSize:'0.9rem', color:'#334155', borderBottom:'2px solid #e2e8f0', paddingBottom:6, marginBottom:8}}>{t('panel.ov.eventDescription')}</h4>
                                <p style={{margin:0, fontSize:'0.9rem', color:'#475569', lineHeight:1.6}}>
                                    {selectedEvent.deskripsi || <em style={{opacity:0.5}}>{t('panel.ov.eventNoDescription')}</em>}
                                </p>
                            </div>

                            <div style={{background:'#eff6ff', padding:16, borderRadius:12, border:'1px dashed #bfdbfe', display:'flex', alignItems:'center', gap:12}}>
                                <div style={{background:'white', padding:8, borderRadius:'50%'}}><UserCircle size={24} color="#2563eb"/></div>
                                <div>
                                    <div style={{fontSize:'0.75rem', color:'#1e40af', fontWeight:700}}>{t('panel.ov.eventContact')}</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#1e3a8a'}}>{selectedEvent.projectOfficer || t('panel.ov.notSet')}</div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

// --- CSS STYLES ---

export default Admin;