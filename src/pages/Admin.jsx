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

const Admin = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    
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

    // --- STATE WIDGET KALENDER & MODAL ---
    const [publicEvents, setPublicEvents] = useState([]);
    const [masterOrgs, setMasterOrgs] = useState({});
    const [selectedEvent, setSelectedEvent] = useState(null); // Untuk Modal Detail

    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 11) setGreeting("Selamat Pagi");
        else if (hour < 15) setGreeting("Selamat Siang");
        else if (hour < 18) setGreeting("Selamat Sore");
        else setGreeting("Selamat Malam");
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
        if (!sysConfig) return;
        
        // Fetch Master Organisasi
        const fetchMasterOrgs = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'organization_structure');
                const snap = await getDoc(docRef);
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
            try {
                if (userType === 'MASTER') {
                    const snapUser = await getCountFromServer(collection(db, 'users'));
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
                    const propSnap = await getDocs(propQ);

                    setStats(prev => ({ ...prev, budgetTotal: limit, budgetUsed: used, proposalNeedRevision: propSnap.size, rktStatus: rktSts }));
                }
                else if (userType === 'REVIEWER' && activeRole) {
                    const waitQ = query(collection(db, 'activity_proposals'), where('status', '==', 'WAITING_KM'));
                    const waitSnap = await getDocs(waitQ);
                    const rktPendingQ = query(collection(db, 'rkt_submissions'), where('status', '==', 'PENDING_REVIEW'), where('periode', '==', periodeAktif));
                    const rktPendingSnap = await getDocs(rktPendingQ);
                    setStats(prev => ({ ...prev, proposalPending: waitSnap.size, rktPending: rktPendingSnap.size }));
                }
            } catch (error) { console.error("Dashboard error:", error); } finally { setLoading(false); }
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
        });

        return () => { unsub(); actionUnsubs.forEach((fn) => fn()); };
    }, [activeRole, userType, sysConfig, periodeAktif]);

    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num);

    const getNamaOrganisasi = (req) => {
        if (req.orgId && masterOrgs[req.orgId]) return masterOrgs[req.orgId].name;
        return 'Organisasi Internal';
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

        if (diffDays > 0) return { text: `H-${diffDays}`, cls: 'badge-blue' };
        if (diffDays === 0) return { text: `Hari Ini!`, cls: 'badge-red' };
        return { text: `Selesai`, cls: 'badge-gray' };
    };

    // --- COMPONENT KHUSUS MAHASISWA (SUDAH DINAMIS) ---
    const StudentProfileCard = ({ user }) => {
        // 1. Ambil data prodi dari database (sesuaikan nama fieldnya jika berbeda)
        const prodiName = user?.prodi || user?.programStudi || 'Belum Diatur';
        
        // 2. Logika Status Akun (Misalnya akun di-suspend atau belum di-approve)
        // Kita asumsikan defaultnya Aktif, kecuali database secara tegas menulis false/suspended
        const isAccountActive = user?.isActive !== false && user?.status !== 'SUSPENDED';

        return (
            <div className="student-card">
                <div className="student-header-bg"></div>
                <div className="student-body">
                    <div className="student-avatar">
                        <img 
                            src={user?.foto || `https://ui-avatars.com/api/?name=${user?.namaTampilan?.replace(/\s/g, '+') || 'User'}&background=3b82f6&color=fff&size=128`} 
                            alt="Profil" 
                        />
                    </div>
                    <div className="student-info">
                        <h2>{user?.namaTampilan || 'Nama Pengguna'}</h2>
                        <p className="student-nim">{user?.nim || 'NIM Tidak Terdata'}</p>
                        
                        {/* Jika belum verifikasi, tambahkan class 'unverified' agar warnanya kuning/kemerahan */}
                        <div className={`verified-badge ${user?.isVerifiedStudent ? '' : 'unverified'}`}>
                            <UserCheck size={14}/> {user?.isVerifiedStudent ? 'Mahasiswa Terverifikasi' : 'Belum Verifikasi'}
                        </div>
                    </div>
                    <div className="student-meta">
                        <div className="meta-item">
                            <span className="label">Prodi</span>
                            {/* Jika namanya panjang (Misal: Elektronika Instrumentasi), teks akan menyesuaikan ruang */}
                            <span className="val dynamic-text">{prodiName}</span>
                        </div>
                        <div className="meta-item">
                            <span className="label">Status Akun</span>
                            {/* Warna teks akan merah jika Nonaktif, hijau jika Aktif */}
                            <span className={`val ${isAccountActive ? 'active' : 'inactive'}`}>
                                {isAccountActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                        </div>
                    </div>
                    <Link to="/admin/profil" className="btn-edit-profile">Edit Profil Saya</Link>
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
                <h3><CalendarIcon size={20} color="#2563eb"/> Agenda KM Terdekat</h3>
                <p>Jadwal kegiatan mahasiswa KM Poltek Nuklir.</p>
            </div>
            <div className="agenda-list">
                {publicEvents.length === 0 ? (
                    <div className="empty-agenda">
                        <CheckCircle2 size={32} color="#94a3b8" style={{marginBottom:10}}/>
                        <p>Belum ada jadwal kegiatan dalam waktu dekat.</p>
                    </div>
                ) : (
                    publicEvents.slice(0, 5).map(ev => { // Tampilkan max 5 agar dashboard tidak kepanjangan
                        const countdown = getCountdown(ev);
                        return (
                            <div key={ev.id} className="agenda-item" onClick={() => setSelectedEvent(ev)}>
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
                                        <span><MapPin size={12}/> {ev.lokasi || 'Belum diatur'}</span>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
            </div>
            {publicEvents.length > 5 && (
                <div className="agenda-footer">
                    <Link to="/kalender" className="btn-view-all">Lihat Semua Kalender</Link>
                </div>
            )}
        </div>
    );

    // --- RENDER SCREEN ---
    if (loading) return <div style={{padding:40, textAlign:'center'}}>Memuat Dashboard...</div>;

    return (
        <div className="dashboard-container">
            <style>{cssStyles}</style>

            <div className="welcome-banner">
                <div className="welcome-text">
                    <h1>{greeting}, {profil?.namaTampilan?.split(' ')[0]}! 👋</h1>
                    <p>
                        {userType === 'MASTER' ? 'Anda login sebagai Super Admin System.' : 
                         userType === 'MAHASISWA' ? 'Selamat datang di Portal Layanan Kemahasiswaan.' :
                         <>Anda sedang aktif sebagai <span className="role-badge">{activeRole?.position}</span> di <strong>{activeRole?.entity_name}</strong>.</>
                        }
                    </p>
                </div>
                <div className="date-display">
                    <Clock size={16} /><span>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
            </div>

            {/* --- LAYOUT UTAMA --- */}
            <div className="global-layout">
                
                {/* KOLOM KIRI (KONTEN DASHBOARD UTAMA SESUAI TIPE) */}
                <div className="main-col">
                    
                    {/* DASHBOARD MAHASISWA */}
                    {userType === 'MAHASISWA' && (
                        <div className="menu-grid">
                            <MenuCard title="E-Voting Pemira" desc="Gunakan hak suara Anda dalam pemilihan." icon={Vote} color="#F59E0B" to="/admin/pemilihan" />
                            <MenuCard title="Publikasi Karya Ilmiah" desc="Ajukan atau kelola karya tulis/tugas akhir Anda." icon={BookOpen} color="#0EA5E9" to="/admin/publikasi/submit" />
                            <MenuCard title="Layanan Berkas KM" desc="Ajukan berkas administrasi KM dan lacak statusnya." icon={FileText} color="#059669" to="/layanan/berkaskm" />
                            <MenuCard title="Layanan Surat" desc="Pengajuan surat dan administrasi." icon={LayoutDashboard} color="#2563EB" to="/layanan" />
                            <MenuCard title="Transparansi" desc="Lihat laporan keuangan organisasi." icon={Wallet} color="#10B981" to="/keterbukaan-informasi/anggaran" />
                            <MenuCard title="Arsip Dokumen" desc="Akses dokumen publik dan SK." icon={FileText} color="#8B5CF6" to="/dokumen" />
                            <MenuCard title="Berita Kampus" desc="Berita terkini seputar kampus." icon={BookOpen} color="#DB2777" to="/berita" />
                            <MenuCard title="Struktur KM" desc="Lihat bagan organisasi." icon={Users} color="#475569" to="/struktur" />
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
                                <StatWidget title="User Baru Menunggu" value={stats.pendingUsers} icon={UserCheck} color="#ef4444" subtext="Verifikasi Pendaftaran" link="/admin/verifikasi-pengguna" />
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
                                    <Link to="/admin/verifikasi-pengguna" className="shortcut-card"><div className="icon-box"><Users/></div><span>Kelola User</span></Link>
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
                            <button className="btn-close" onClick={() => setSelectedEvent(null)}><XCircle size={24}/></button>
                        </div>
                        <div className="modal-body">
                            
                            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20}}>
                                <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                    <div style={{fontSize:'0.75rem', color:'#64748b', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>Jadwal Pelaksanaan</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#0f172a', display:'flex', alignItems:'center', gap:6}}><CalendarIcon size={16}/> {selectedEvent.dateDisplay || '-'}</div>
                                </div>
                                <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                    <div style={{fontSize:'0.75rem', color:'#64748b', fontWeight:700, textTransform:'uppercase', marginBottom:4}}>Lokasi / Tempat</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#0f172a', display:'flex', alignItems:'center', gap:6}}><MapPin size={16}/> {selectedEvent.dateMode === 'TENTATIVE' ? 'Akan ditentukan' : (selectedEvent.lokasi || 'Belum diatur')}</div>
                                </div>
                            </div>

                            <div style={{marginBottom: 20}}>
                                <h4 style={{fontSize:'0.9rem', color:'#334155', borderBottom:'2px solid #e2e8f0', paddingBottom:6, marginBottom:8}}>Deskripsi Kegiatan</h4>
                                <p style={{margin:0, fontSize:'0.9rem', color:'#475569', lineHeight:1.6}}>
                                    {selectedEvent.deskripsi || <em style={{opacity:0.5}}>Tidak ada deskripsi yang dicantumkan penyelenggara.</em>}
                                </p>
                            </div>

                            <div style={{background:'#eff6ff', padding:16, borderRadius:12, border:'1px dashed #bfdbfe', display:'flex', alignItems:'center', gap:12}}>
                                <div style={{background:'white', padding:8, borderRadius:'50%'}}><UserCircle size={24} color="#2563eb"/></div>
                                <div>
                                    <div style={{fontSize:'0.75rem', color:'#1e40af', fontWeight:700}}>Ketua Pelaksana (Contact Person)</div>
                                    <div style={{fontSize:'1rem', fontWeight:800, color:'#1e3a8a'}}>{selectedEvent.projectOfficer || 'Belum diatur'}</div>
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
const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .dashboard-container { font-family: 'Inter', sans-serif; color: #1e293b; max-width: 1400px; margin: 0 auto; padding: 20px; }

    /* LAYOUT UTAMA */
    .dashboard-container { 
        font-family: 'Inter', sans-serif; 
        color: #1e293b; 
        max-width: 1400px; 
        margin: 0 auto; 
        padding: clamp(12px, 3vw, 24px); /* Padding dinamis: kecil di HP, agak besar di PC */
    }

    .global-layout { 
        display: grid; 
        grid-template-columns: 2.5fr 1fr; 
        gap: clamp(16px, 2vw, 24px); /* Jarak antar kolom merenggang otomatis */
        align-items: start; 
    }

    /* Breakpoint Tablet & HP */
    @media (max-width: 1024px) { 
        .global-layout { grid-template-columns: 1fr; } 
        /* Membawa profil (side-col) ke atas konten utama di HP agar user langsung lihat profilnya */
        .side-col { display: flex; flex-direction: column; gap: 16px; order: -1; }
    }

    .main-col { display: flex; flex-direction: column; gap: clamp(16px, 2vw, 24px); }
    .side-col { display: flex; flex-direction: column; gap: 24px; }

    /* Welcome Banner */
    .welcome-banner { 
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%); 
        color: white; 
        padding: clamp(20px, 4vw, 32px); /* Otomatis menyesuaikan layar */
        border-radius: 16px; 
        margin-bottom: clamp(16px, 2vw, 24px); 
        display: flex; 
        justify-content: space-between; 
        align-items: center; /* Diubah ke center agar sejajar vertikal */
        box-shadow: 0 10px 25px -5px rgba(30, 41, 59, 0.3); 
        flex-wrap: wrap; /* Mencegah elemen bertumpuk bertabrakan */
        gap: 16px;
    }

    .welcome-text { flex: 1 1 min-content; } /* Memastikan teks membentang sempurna */

    .welcome-text h1 { 
        margin: 0 0 8px 0; 
        font-size: clamp(1.4rem, 3vw, 1.8rem); /* Font mengecil mulus di HP */
        font-weight: 800; 
        line-height: 1.2;
    }
    .welcome-text p { margin: 0; color: #94a3b8; font-size: clamp(0.85rem, 2vw, 0.95rem); line-height: 1.5; }
    .role-badge { background: #f59e0b; padding: 2px 8px; border-radius: 6px; color: #fff; font-weight: 700; font-size: 0.85rem; text-transform: uppercase; }
    .date-display { display: flex; align-items: center; gap: 8px; background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 8px; font-size: 0.9rem; color: #cbd5e0; }

    /* STUDENT CARD (PROFIL KANAN) */
    .student-card { background: white; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); text-align: center; }
    .student-header-bg { height: 70px; background: linear-gradient(135deg, #2563eb, #1e40af); }
    .student-body { padding: 0 20px 20px; position: relative; margin-top: -35px; }
    .student-avatar { width: 70px; height: 70px; margin: 0 auto 12px; border-radius: 50%; border: 4px solid white; background: white; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    .student-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .student-info h2 { font-size: 1.1rem; margin: 0; color: #0f172a; font-weight: 800; }
    .student-nim { color: #64748b; font-size: 0.85rem; margin: 4px 0 10px; font-family: monospace; }
    .verified-badge { display: inline-flex; align-items: center; gap: 6px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem; font-weight: 700; }
    .student-meta { margin-top: 16px; padding-top: 16px; border-top: 1px dashed #e2e8f0; display: flex; flex-direction: column; gap: 10px; }
    .meta-item { display: flex; justify-content: space-between; font-size: 0.8rem; }
    .meta-item .label { color: #64748b; }
    .meta-item .val { font-weight: 700; color: #334155; }
    .meta-item .val.active { color: #16a34a; }
    .btn-edit-profile { display: block; margin-top: 16px; width: 100%; padding: 8px; background: #f8fafc; border: 1px solid #cbd5e0; border-radius: 8px; color: #334155; font-weight: 600; text-decoration: none; transition: 0.2s; font-size: 0.85rem; }
    .btn-edit-profile:hover { background: #e2e8f0; }

    /* WIDGET AGENDA KAMPUS MAKSIMAL */
    .agenda-widget { 
        background: white; 
        border-radius: 16px; 
        border: 1px solid #e2e8f0; 
        overflow: hidden; 
        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); /* Shadow lebih premium */
        display: flex; 
        flex-direction: column; 
    }

    .agenda-header { padding: clamp(16px, 3vw, 20px); border-bottom: 1px solid #f1f5f9; background: #f8fafc; }
    .agenda-header h3 { margin: 0 0 4px; font-size: clamp(1rem, 2vw, 1.1rem); color: #0f172a; display: flex; align-items: center; gap: 8px; font-weight: 800; }
    .agenda-header p { margin: 0; font-size: clamp(0.8rem, 2vw, 0.85rem); color: #64748b; }

    .agenda-list { display: flex; flex-direction: column; }
    .empty-agenda { padding: 40px 20px; text-align: center; color: #64748b; font-size: 0.85rem; display: flex; flex-direction: column; align-items: center; gap: 10px; }

    /* Item Agenda & Efek Hover Keren */
    .agenda-item { 
        display: flex; 
        padding: clamp(12px, 2vw, 16px) clamp(16px, 3vw, 20px); 
        border-bottom: 1px solid #f1f5f9; 
        gap: clamp(12px, 2vw, 16px); 
        cursor: pointer; 
        transition: all 0.2s ease-out; 
        position: relative; 
    }
    .agenda-item:hover { 
        background: #f8fafc; 
        box-shadow: inset 4px 0 0 0 #2563eb; /* Garis biru muncul di kiri saat di-hover */
    }
    .agenda-item:last-child { border-bottom: none; }

    /* Desain Kotak Tanggal ala Kalender Mini */
    .ag-date-box { 
        background: white; 
        border: 1px solid #e2e8f0; 
        border-radius: 12px; 
        width: 56px; 
        height: 60px; 
        display: flex; 
        flex-direction: column; 
        align-items: center; 
        overflow: hidden; 
        flex-shrink: 0; 
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); 
    }
    .ag-month { 
        background: #eff6ff; 
        width: 100%; 
        text-align: center; 
        font-size: 0.65rem; 
        font-weight: 800; 
        color: #2563eb; 
        text-transform: uppercase; 
        padding: 4px 0; 
        border-bottom: 1px solid #e2e8f0; 
    }
    .ag-day { 
        font-size: 1.3rem; 
        font-weight: 800; 
        color: #0f172a; 
        line-height: 1; 
        flex: 1; 
        display: flex; 
        align-items: center; 
        justify-content: center; 
    }

    /* Konten Agenda & Keamanan Teks di Layar HP */
    .ag-content { flex: 1; min-width: 0; /* Mencegah teks mendorong layout ke luar batas */ }
    .ag-title-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px; }

    /* Membatasi teks judul max 2 baris agar rapi di HP */
    .ag-title { 
        margin: 0; 
        font-size: clamp(0.9rem, 2vw, 0.95rem); 
        font-weight: 700; 
        color: #0f172a; 
        display: -webkit-box; 
        -webkit-line-clamp: 2; 
        -webkit-box-orient: vertical; 
        overflow: hidden; 
        line-height: 1.4; 
    }

    /* Teks Info Organisasi & Lokasi */
    .ag-meta { display: flex; flex-direction: column; gap: 6px; font-size: 0.75rem; color: #64748b; }
    .ag-meta span { 
        display: flex; 
        align-items: center; 
        gap: 6px; 
        white-space: nowrap; 
        overflow: hidden; 
        text-overflow: ellipsis; /* Menambahkan '...' jika teks terlalu panjang */
    }

    /* Badge H-X */
    .ag-badge { 
        font-size: 0.65rem; 
        padding: 3px 8px; 
        border-radius: 6px; 
        font-weight: 700; 
        height: fit-content; 
        flex-shrink: 0; 
    }
    .badge-blue { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
    .badge-red { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
    .badge-gray { background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; }

    .agenda-footer { padding: clamp(12px, 2vw, 16px); background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; }
    .btn-view-all { font-size: 0.85rem; font-weight: 700; color: #2563eb; text-decoration: none; transition: 0.2s; }
    .btn-view-all:hover { color: #1e3a8a; }

    /* STATS ROW & CARDS (ORMAWA & ADMIN) */
    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 16px; margin-bottom: 24px; }
    .action-needed-header { margin-bottom: 12px; }
    .action-needed-header h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 4px; color: #1e293b; font-size: 1.1rem; }
    .action-needed-header p { margin: 0; color: #64748b; font-size: 0.85rem; }
    .content-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); display: flex; flex-direction: column; }
    .card-header { border-bottom: 1px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 16px; }
    .card-header h3 { margin: 0; font-size: 1.05rem; display: flex; align-items: center; gap: 8px; color: #334155; }
    
    .card-body-center { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; }
    .status-pill.large { font-size: 1rem; padding: 8px 16px; border-radius: 20px; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; margin-bottom: 8px; }
    .status-pill.APPROVED { background: #dcfce7; color: #166534; }
    .status-pill.PENDING_REVIEW { background: #fef3c7; color: #92400e; }
    .status-pill.NOT_SUBMITTED { background: #f1f5f9; color: #64748b; }
    .status-desc { font-size: 0.85rem; color: #64748b; margin-bottom: 16px; }
    
    .budget-val { font-size: 1.6rem; font-weight: 800; color: #0f172a; }
    .budget-sub { font-size: 0.8rem; color: #64748b; margin-bottom: 12px; }
    .progress-bg { background: #f1f5f9; height: 8px; border-radius: 4px; overflow: hidden; margin-bottom: 8px; }
    .progress-fill { height: 100%; border-radius: 4px; }
    .budget-footer { text-align: right; font-size: 0.8rem; font-weight: 700; color: #2563eb; }

    .action-stat { text-align: center; margin-bottom: 16px; }
    .action-stat strong { display: block; font-size: 2.5rem; line-height: 1; color: #ef4444; }
    .action-stat span { font-size: 0.85rem; color: #64748b; font-weight: 600; }
    .all-clear { display: flex; justify-content: center; align-items: center; gap: 8px; color: #10b981; font-weight: 700; background: #f0fdf4; padding: 12px; border-radius: 8px; }
    
    .btn-action { display: block; width: 100%; text-align: center; padding: 10px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; text-decoration: none; transition: 0.2s; }
    .btn-action.primary { background: #2563eb; color: white; } .btn-action.primary:hover { background: #1d4ed8; }
    .btn-action.danger { background: #ef4444; color: white; } .btn-action.danger:hover { background: #dc2626; }

    /* MENU GRID (GUEST/MHS) */
    .menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 16px; }
    .menu-card { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 16px; text-decoration: none; transition: 0.2s; }
    .menu-card:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); border-color: #cbd5e0; }
    .menu-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .menu-text h4 { margin: 0; color: #0f172a; font-size: 1rem; font-weight: 700; }
    .menu-text p { margin: 2px 0 0; color: #64748b; font-size: 0.8rem; }
    .menu-arrow { color: #cbd5e0; margin-left: auto; transition: 0.2s; }
    .menu-card:hover .menu-arrow { transform: translateX(4px); color: #3b82f6; }

    /* STAT WIDGETS (REVIEWER & MASTER) */
    .stat-widget { background: white; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; transition: 0.2s; }
    .stat-widget:hover { transform: translateY(-2px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); }
    .stat-header { margin-bottom: 12px; }
    .stat-icon-bg { width: 44px; height: 44px; border-radius: 12px; display: flex; justify-content: center; align-items: center; }
    .stat-value { margin: 0; font-size: 2rem; font-weight: 800; color: #0f172a; }
    .stat-title { margin: 4px 0; font-size: 0.9rem; font-weight: 700; color: #64748b; }
    .stat-sub { margin: 0 0 16px; font-size: 0.8rem; color: #94a3b8; }
    .stat-link { font-size: 0.85rem; font-weight: 700; text-decoration: none; display: flex; align-items: center; gap: 4px; margin-top: auto; }

    /* MASTER PANEL */
    .master-panel { margin-top: 24px; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
    .master-panel h3 { margin: 0 0 16px; color: #1e293b; font-size: 1.1rem; }
    .shortcuts-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 16px; }
    .shortcut-card { background: white; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center; text-decoration: none; color: #334155; font-weight: 600; font-size: 0.9rem; transition: 0.2s; }
    .shortcut-card:hover { border-color: #3b82f6; color: #2563eb; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.1); }
    .shortcut-card .icon-box { background: #eff6ff; color: #2563eb; width: 40px; height: 40px; border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 12px; }

    /* MODAL POPUP DETAIL AGENDA (READ ONLY) */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 9999; display: flex; justify-content: center; align-items: center; padding: 16px; animation: fadeIn 0.2s ease-out; }

    .modal-box { 
        background: white; 
        width: 100%; 
        max-width: 600px; 
        max-height: 90vh; /* Memastikan modal tidak tembus layar atas/bawah di HP */
        display: flex; 
        flex-direction: column; /* Membuat header tetap di atas saat konten di-scroll */
        border-radius: 20px; 
        overflow: hidden; 
        box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); 
        animation: slideUpModal 0.3s cubic-bezier(0.16, 1, 0.3, 1); 
    }

    .modal-header { padding: clamp(16px, 3vw, 20px) clamp(16px, 3vw, 24px); border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-start; background: #f8fafc; flex-shrink: 0; }
    .modal-body { padding: clamp(16px, 3vw, 24px); overflow-y: auto; }

    /* Mengamankan tampilan grid dalam modal untuk layar HP */
    @media (max-width: 640px) {
        .modal-body > div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important; /* Memaksa info jadwal & lokasi turun ke bawah jika layar terlalu sempit */
        }
    }
    .btn-close { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; }
    .btn-close:hover { color: #dc2626; transform: rotate(90deg); }

    /* Warna Badge Jika Belum Verifikasi */
    .verified-badge { display: inline-flex; align-items: center; gap: 6px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 20px; font-size: 0.7rem; font-weight: 700; }
    .verified-badge.unverified { background: #fffbeb; color: #d97706; border-color: #fde68a; }

    /* Warna Status Akun */
    .meta-item .val { font-weight: 700; color: #334155; }
    .meta-item .val.active { color: #16a34a; }
    .meta-item .val.inactive { color: #dc2626; }
    
    /* Memastikan nama prodi yang panjang terbungkus rapi ke bawah */
    .meta-item .dynamic-text { text-align: right; max-width: 140px; line-height: 1.3; font-size: 0.8rem; }
    
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUpModal { from { transform: translateY(20px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
`;

export default Admin;