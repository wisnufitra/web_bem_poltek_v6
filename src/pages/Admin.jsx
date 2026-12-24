import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAdmin } from '../layouts/AdminLayout';
import { db } from '../firebase/firebaseConfig';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer, doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  Wallet, FileText, Activity, AlertCircle, CheckCircle2, Clock, Users, Shield, Vote, Building2, LayoutDashboard,
  BookOpen, BookOpenCheck, UserCheck, RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { cssStyles } from './Admin.styles';
import { useI18n } from '../i18n/I18nProvider';
import { rich } from '../utils/richText';
import { subscribePengumuman, isPengumumanTampil } from '../utils/pengumumanFeed';
import {
  MenuCard, StatWidget, StudentProfileCard, AgendaWidget, EventModal,
  ContentPanel, ActivityPanel, MyWorksPanel, AnnouncementsPanel,
} from './AdminDashboardParts';
import { periodeAktifDari } from '../utils/periode';

const REVIEWER_DIVS = ['inti', 'sekretariat jenderal', 'kementerian keuangan', 'kementerian dalam negeri', 'bendahara'];

const Admin = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const { t, formatDate } = useI18n();

    const [stats, setStats] = useState({
        budgetTotal: 0, budgetUsed: 0, proposalPending: 0, proposalNeedRevision: 0, rktStatus: 'NOT_SUBMITTED',
        totalUsers: 0, totalOrgs: 0, rktPending: 0,
        // "Perlu Tindakan" Master: real-time (onSnapshot) supaya angka selalu terkini tanpa refresh manual.
        pendingUsers: 0, pendingRktMaster: 0, pendingProposalsMaster: 0, pendingBerkas: 0, pendingPublikasi: 0
    });
    // Ringkasan konten situs & aktivitas terbaru (Master). null = belum/tidak dapat dimuat (kartu tidak menampilkan angka).
    const [contentCounts, setContentCounts] = useState({ beritaCount: null, dokumenCount: null });
    const [recentActivity, setRecentActivity] = useState([]);
    const [activityError, setActivityError] = useState(false);
    // Panel mahasiswa
    const [karyaCounts, setKaryaCounts] = useState({});
    const [karyaTotal, setKaryaTotal] = useState(0);
    const [karyaLoading, setKaryaLoading] = useState(true);
    const [rawPengumuman, setRawPengumuman] = useState([]);

    const [greeting, setGreeting] = useState("");
    // Kerangka halaman langsung tampil; hanya angka yang menunggu (kartu menampilkan kerangka abu-abu).
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);
    // Jaring pengaman: bila konfigurasi sistem tak kunjung datang, dasbor tetap dimuat dengan periode bawaan setelah 4 detik.
    const [configWaited, setConfigWaited] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setConfigWaited(true), 4000);
        return () => clearTimeout(timer);
    }, []);

    const [publicEvents, setPublicEvents] = useState([]);
    const [masterOrgs, setMasterOrgs] = useState({});
    const [selectedEvent, setSelectedEvent] = useState(null);
    const closeEvent = useCallback(() => setSelectedEvent(null), []);

    const periodeAktif = periodeAktifDari(sysConfig);
    const uid = profil?.uid;

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 11) setGreeting("panel.ov.greetMorning");
        else if (hour < 15) setGreeting("panel.ov.greetNoon");
        else if (hour < 18) setGreeting("panel.ov.greetAfternoon");
        else setGreeting("panel.ov.greetEvening");
    }, []);

    const userType = useMemo(() => {
        if (!profil) return 'GUEST';
        if (profil.role_global === 'master') return 'MASTER';
        if (activeRole) {
            const eid = activeRole.entity_id;
            const div = (activeRole.division || '').toLowerCase();
            if ((eid === 'bem_pusat' && REVIEWER_DIVS.some(k => div.includes(k))) ||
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

        const fetchMasterOrgs = async () => {
            try {
                const snap = await getDoc(doc(db, 'master_metadata', 'organization_structure'));
                if (cancelled) return;
                if (snap.exists() && snap.data().entities) {
                    const entities = snap.data().entities;
                    setMasterOrgs(entities);
                    setStats(prev => ({ ...prev, totalOrgs: Object.keys(entities).length }));
                }
            } catch (error) { console.error("Error org:", error); }
        };
        fetchMasterOrgs();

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
                    let limitDana = 0, rktSts = 'NOT_SUBMITTED';
                    if (!rktSnap.empty) { const d = rktSnap.docs[0].data(); limitDana = d.finalBudgetLimit || 0; rktSts = d.status; }

                    const progQ = query(collection(db, 'programs'), where('orgId', '==', activeRole.entity_id), where('periode', '==', periodeAktif));
                    const progSnap = await getDocs(progQ);
                    const used = progSnap.docs.reduce((acc, curr) => acc + (parseInt(curr.data().estimasiBiaya) || 0), 0);

                    const propQ = query(collection(db, 'activity_proposals'), where('orgId', '==', activeRole.entity_id), where('status', 'in', ['REVISION_INTERNAL', 'REVISION_KM']));
                    const propCount = (await getCountFromServer(propQ)).data().count;

                    if (cancelled) return;
                    setStats(prev => ({ ...prev, budgetTotal: limitDana, budgetUsed: used, proposalNeedRevision: propCount, rktStatus: rktSts }));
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
                if (!cancelled) setLoadError(true);
            } finally { if (!cancelled) setLoading(false); }
        };
        loadDashboard();

        // Ringkasan tambahan Master (tidak memicu pesan galat utama bila gagal: panel cukup tanpa angka).
        if (userType === 'MASTER') {
            const hitung = async (nama, kunci) => {
                try {
                    const n = (await getCountFromServer(collection(db, nama))).data().count;
                    if (!cancelled) setContentCounts(prev => ({ ...prev, [kunci]: n }));
                } catch (e) { console.warn(`Hitungan ${nama} tidak tersedia:`, e.code || e.message); }
            };
            hitung('berita', 'beritaCount');
            hitung('dokumen', 'dokumenCount');
            (async () => {
                try {
                    const snap = await getDocs(query(collection(db, 'histori'), orderBy('timestamp', 'desc'), limit(6)));
                    if (cancelled) return;
                    setRecentActivity(snap.docs.map(d => ({ id: d.id, ...d.data() })));
                    setActivityError(false);
                } catch (e) { if (!cancelled) setActivityError(true); }
            })();
        }

        // PANEL "PERLU TINDAKAN" (Master) -- real-time; semua query cocok dengan rule isAdmin().
        const actionUnsubs = [];
        if (userType === 'MASTER') {
            const pantau = (q, kunci, label) => actionUnsubs.push(onSnapshot(
                q,
                (snap) => setStats(prev => ({ ...prev, [kunci]: snap.size })),
                (err) => console.error(`Pending ${label} listener error:`, err)
            ));
            pantau(query(collection(db, 'users'), where('role_global', '==', 'mahasiswa'), where('isVerifiedStudent', '==', false)), 'pendingUsers', 'users');
            pantau(query(collection(db, 'rkt_submissions'), where('status', '==', 'PENDING_REVIEW'), where('periode', '==', periodeAktif)), 'pendingRktMaster', 'RKT');
            pantau(query(collection(db, 'activity_proposals'), where('status', '==', 'WAITING_KM')), 'pendingProposalsMaster', 'proposal');
            pantau(query(collection(db, 'submissions'), where('currentStatus', '==', 'Diajukan')), 'pendingBerkas', 'berkas');
            pantau(query(collection(db, 'repository'), where('status', '==', 'pending')), 'pendingPublikasi', 'publikasi');
        }

        // Kalender publik (hanya APPROVED_DAGRI), disaring ke hari ini dan seterusnya.
        const qEvents = query(collection(db, 'programs'), where('statusPenanggalan', '==', 'APPROVED_DAGRI'));
        const unsub = onSnapshot(qEvents, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            const tgl = (ev) => ev.timestampSort || ev.tglMulai || '9999-12-31';
            setPublicEvents(list.filter(ev => tgl(ev) >= todayStr).sort((a, b) => tgl(a).localeCompare(tgl(b))));
        }, (error) => { reportSnapshotError(error, 'pages/Admin'); });

        return () => { cancelled = true; unsub(); actionUnsubs.forEach((fn) => fn()); };
    }, [activeRole, userType, sysConfig, periodeAktif, configWaited, reloadTick]);

    // --- Panel mahasiswa: status karya sendiri + pengumuman terbaru ---
    useEffect(() => {
        if (userType !== 'MAHASISWA' || !uid) { setKaryaLoading(false); return undefined; }
        setKaryaLoading(true);
        return onSnapshot(
            query(collection(db, 'repository'), where('uploader_uid', '==', uid)),
            (snap) => {
                const c = {};
                snap.docs.forEach(d => { const s = d.data().status || 'draft'; c[s] = (c[s] || 0) + 1; });
                setKaryaCounts(c); setKaryaTotal(snap.size); setKaryaLoading(false);
            },
            (err) => { reportSnapshotError(err, 'pages/Admin#karya'); setKaryaLoading(false); }
        );
    }, [userType, uid]);

    useEffect(() => {
        if (userType !== 'MAHASISWA' || !profil) { setRawPengumuman([]); return undefined; }
        return subscribePengumuman(setRawPengumuman);
    }, [userType, profil]);

    const pengumumanTerbaru = useMemo(() => {
        const pembaca = { uid, role: profil?.role, role_global: profil?.role_global, assignments: profil?.assignments || [] };
        const now = Date.now();
        return rawPengumuman.filter(it => isPengumumanTampil(it, pembaca, now)).slice(0, 3);
    }, [rawPengumuman, uid, profil]);

    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num);

    const getNamaOrganisasi = useCallback((req) => {
        if (req.orgId && masterOrgs[req.orgId]) return masterOrgs[req.orgId].name;
        return t('panel.ov.internalOrg');
    }, [masterOrgs, t]);

    const getCountdown = useCallback((ev) => {
        if (!ev || ev.dateMode === 'TENTATIVE') return null;
        let startDate = ev.tglMulai;
        if (ev.dateMode === 'SERIES' && ev.jadwalSeries?.length > 0) {
            startDate = [...ev.jadwalSeries].sort((a, b) => a.tgl.localeCompare(b.tgl))[0].tgl;
        }
        if (!startDate) return null;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const target = new Date(startDate); target.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
        if (diffDays > 0) return { text: t('panel.ov.countdownDays', { n: diffDays }), cls: 'badge-blue' };
        if (diffDays === 0) return { text: t('panel.ov.today'), cls: 'badge-red' };
        return { text: t('panel.ov.finished'), cls: 'badge-gray' };
    }, [t]);

    const namaDepan = (profil?.namaTampilan || '').trim().split(/\s+/)[0];
    const sapaan = `${greeting ? t(greeting) : t('panel.ov.greetNoName')}${namaDepan ? `, ${namaDepan}` : ''}!`;
    const persenAnggaran = stats.budgetTotal > 0 ? (stats.budgetUsed / stats.budgetTotal) * 100 : 0;
    const belumVerifikasi = userType === 'MAHASISWA' && profil?.role_global === 'mahasiswa' && profil.isVerifiedStudent !== true;

    return (
        <div className="dashboard-container">
            <InlineCss css={cssStyles} />

            <div className="welcome-banner">
                <div className="welcome-text">
                    <h1>{sapaan} <span aria-hidden="true">👋</span></h1>
                    <p>
                        {userType === 'MASTER' ? t('panel.ov.welcomeMaster') :
                         userType === 'MAHASISWA' ? t('panel.ov.welcomeStudent') :
                         <>{rich(t('panel.ov.activeAs'), { role: <span className="role-badge">{activeRole?.position}</span>, org: <strong>{activeRole?.entity_name}</strong> })}</>
                        }
                    </p>
                </div>
                <div className="banner-side">
                    <div className="date-display">
                        <Clock size={16} aria-hidden="true" /><span>{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                    {userType !== 'MAHASISWA' && (
                        <button type="button" className="btn-refresh" onClick={() => setReloadTick((n) => n + 1)} disabled={loading} aria-label={t('panel.ov.refresh')} title={t('panel.ov.refresh')}>
                            <RefreshCw size={16} className={loading ? 'spin' : ''} aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            <div className="global-layout" aria-busy={loading}>
                <div className="main-col">
                    {loadError && (
                        <div className="load-error" role="alert">
                            <AlertCircle size={20} aria-hidden="true" />
                            <span>{t('panel.ov.loadError')}</span>
                            <button type="button" onClick={() => setReloadTick((n) => n + 1)}>{t('common.retry')}</button>
                        </div>
                    )}

                    {belumVerifikasi && (
                        <div className="notice-info" role="status">
                            <Clock size={18} aria-hidden="true" /><span>{t('panel.ov.unverifiedNote')}</span>
                        </div>
                    )}

                    {/* DASHBOARD MAHASISWA */}
                    {userType === 'MAHASISWA' && (
                        <>
                            <div className="stats-row two-col">
                                <MyWorksPanel counts={karyaCounts} total={karyaTotal} loading={karyaLoading} />
                                <AnnouncementsPanel items={pengumumanTerbaru} />
                            </div>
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
                        </>
                    )}

                    {/* DASHBOARD ORMAWA */}
                    {userType === 'ORMAWA' && (
                        <div className="stats-row">
                            <div className="content-card">
                                <div className="card-header"><h3><FileText size={20} color="#64748b" aria-hidden="true" /> {t('panel.ov.ormawa.rktTitle')}</h3></div>
                                {loading ? <div className="dash-skel" style={{ height: 110 }} aria-hidden="true" /> : (
                                    <div className="card-body-center">
                                        <div className={`status-pill large ${stats.rktStatus}`}>
                                            {stats.rktStatus === 'APPROVED' ? <CheckCircle2 size={20} aria-hidden="true" /> : stats.rktStatus === 'PENDING_REVIEW' ? <Clock size={20} aria-hidden="true" /> : <AlertCircle size={20} aria-hidden="true" />}
                                            <span>{stats.rktStatus === 'APPROVED' ? t('panel.ov.ormawa.approved') : stats.rktStatus === 'PENDING_REVIEW' ? t('panel.ov.ormawa.pending') : t('panel.ov.ormawa.notYet')}</span>
                                        </div>
                                        <p className="status-desc">{stats.rktStatus !== 'APPROVED' ? t('panel.ov.ormawa.descNot') : t('panel.ov.ormawa.descOk')}</p>
                                        {stats.rktStatus !== 'APPROVED' && <Link to="/admin/perencanaan-rkt" className="btn-action primary">{t('panel.ov.ormawa.checkRkt')}</Link>}
                                    </div>
                                )}
                            </div>
                            <div className="content-card">
                                <div className="card-header"><h3><Wallet size={20} color="#64748b" aria-hidden="true" /> {t('panel.ov.ormawa.budgetTitle')}</h3></div>
                                {loading ? <div className="dash-skel" style={{ height: 110 }} aria-hidden="true" /> : (
                                    <>
                                        <div className="budget-display">
                                            <div className="budget-val">{formatRp(stats.budgetUsed)}</div>
                                            <div className="budget-sub">{t('panel.ov.ormawa.budgetOf', { total: formatRp(stats.budgetTotal) })}</div>
                                        </div>
                                        <div className="progress-bg" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(persenAnggaran, 100))}>
                                            <div className="progress-fill" style={{ width: `${Math.min(persenAnggaran, 100)}%`, background: stats.budgetUsed > stats.budgetTotal ? '#ef4444' : '#3b82f6' }}></div>
                                        </div>
                                        <div className="budget-footer"><span>{t('panel.ov.ormawa.absorbed', { pct: persenAnggaran.toFixed(1) })}</span></div>
                                    </>
                                )}
                            </div>
                            <div className="content-card">
                                <div className="card-header"><h3><AlertCircle size={20} color="#ef4444" aria-hidden="true" /> {t('panel.ov.ormawa.needAction')}</h3></div>
                                {loading ? <div className="dash-skel" style={{ height: 110 }} aria-hidden="true" /> : (
                                    <>
                                        <div className="action-stat"><strong>{stats.proposalNeedRevision}</strong><span>{t('panel.ov.ormawa.needRevision')}</span></div>
                                        {stats.proposalNeedRevision > 0
                                            ? <Link to="/admin/program-divisi" className="btn-action danger">{t('panel.ov.ormawa.fixNow')}</Link>
                                            : <div className="all-clear"><CheckCircle2 size={24} color="#10b981" aria-hidden="true" /> {t('panel.ov.ormawa.allClear')}</div>}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {/* DASHBOARD REVIEWER (judul dulu tertukar: angka RKT berjudul "Proposal Kegiatan") */}
                    {userType === 'REVIEWER' && (
                        <div className="stats-row">
                            <StatWidget loading={loading} title={t('panel.ov.reviewer.rkt')} value={stats.rktPending} icon={FileText} color="#2563eb" subtext={t('panel.ov.reviewer.rktSub')} link="/admin/verifikasi-rkt" />
                            <StatWidget loading={loading} title={t('panel.ov.reviewer.events')} value={stats.proposalPending} icon={Activity} color="#f59e0b" subtext={t('panel.ov.reviewer.eventsSub')} link="/admin/verifikasi-eksternal" />
                        </div>
                    )}

                    {/* DASHBOARD MASTER */}
                    {userType === 'MASTER' && (
                        <>
                            <div className="action-needed-header">
                                <h3><AlertCircle size={18} color="#f59e0b" aria-hidden="true" /> {t('panel.ov.master.actionTitle')}</h3>
                                <p>{t('panel.ov.master.actionDesc')}</p>
                            </div>
                            <div className="stats-row">
                                <StatWidget title={t('panel.ov.master.newUsers')} value={stats.pendingUsers} icon={UserCheck} color="#ef4444" subtext={t('panel.ov.master.newUsersSub')} link="/admin/manajemen-pengguna" />
                                <StatWidget title={t('panel.ov.master.rkt')} value={stats.pendingRktMaster} icon={FileText} color="#2563eb" subtext={t('panel.ov.master.rktSub')} link="/admin/verifikasi-rkt" />
                                <StatWidget title={t('panel.ov.master.proposals')} value={stats.pendingProposalsMaster} icon={Activity} color="#f59e0b" subtext={t('panel.ov.master.proposalsSub')} link="/admin/verifikasi-eksternal" />
                                <StatWidget title={t('panel.ov.master.berkas')} value={stats.pendingBerkas} icon={BookOpen} color="#0891b2" subtext={t('panel.ov.master.berkasSub')} link="/admin/berkas" />
                                <StatWidget title={t('panel.ov.master.karya')} value={stats.pendingPublikasi} icon={BookOpenCheck} color="#7c3aed" subtext={t('panel.ov.master.karyaSub')} link="/admin/kelola-publikasi" />
                            </div>

                            <div className="stats-row">
                                <StatWidget loading={loading} title={t('panel.ov.master.totalUsers')} value={stats.totalUsers} icon={Users} color="#8b5cf6" />
                                <StatWidget loading={loading} title={t('panel.ov.master.totalOrgs')} value={stats.totalOrgs} icon={Shield} color="#10b981" />
                            </div>

                            <ContentPanel counts={contentCounts} />
                            <ActivityPanel items={recentActivity} error={activityError} />

                            <div className="master-panel">
                                <h3>{t('panel.ov.master.panelTitle')}</h3>
                                <div className="shortcuts-grid">
                                    <Link to="/admin/konfigurasi-sistem" className="shortcut-card"><div className="icon-box"><Activity aria-hidden="true" /></div><span>{t('panel.ov.master.sysConfig')}</span></Link>
                                    <Link to="/admin/manajemen-pengguna" className="shortcut-card"><div className="icon-box"><Users aria-hidden="true" /></div><span>{t('panel.ov.master.userMgmt')}</span></Link>
                                    <Link to="/admin/organisasi" className="shortcut-card"><div className="icon-box"><Building2 aria-hidden="true" /></div><span>{t('panel.ov.master.masterOrg')}</span></Link>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="side-col">
                    <StudentProfileCard user={profil} />
                    <AgendaWidget events={publicEvents} onSelect={setSelectedEvent} namaOrganisasi={getNamaOrganisasi} countdown={getCountdown} />
                </div>
            </div>

            {selectedEvent && (
                <EventModal event={selectedEvent} onClose={closeEvent} orgName={getNamaOrganisasi(selectedEvent)} />
            )}
        </div>
    );
};

export default Admin;
