// src/pages/panitia/PanitiaKelolaPemilih.jsx
// Manajemen DPT (Daftar Pemilih Tetap) untuk satu event pemilihan.
//
// Catatan keamanan data (firestore.rules):
//  - `pemilihUids` (array UID polos) menentukan HAK PILIH di rules; `pemilih` (array of map) adalah daftar yang tampil di dasbor.
//    Keduanya harus selalu sama. Semua perubahan di sini memakai runTransaction (baca dokumen TERBARU lalu tulis), bukan salinan
//    lokal yang bisa usang, sehingga dua panitia yang bekerja bersamaan tidak membuat keduanya berselisih.
//  - Sesudah bilik dibuka, panitia hanya boleh MENAMBAH pemilih (panitiaLiveEditOk); mencabut hanya Master.
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, collection, query, where, onSnapshot, runTransaction, deleteField, arrayUnion, arrayRemove } from 'firebase/firestore';
import { eventHasStarted } from '../../utils/evotingV2';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import {
    UserPlus, UserX, Search, ListFilter, Users, Inbox, ChevronLeft, ChevronRight, Loader2, UserCheck, ShieldAlert,
    AlertTriangle, X, Download, Copy, Lock, RefreshCw, CheckCircle2,
} from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import useEventDoc from '../../hooks/useEventDoc';
import EventLoadState from '../../components/panitia/EventLoadState';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './PanitiaKelolaPemilih.styles';
import { Toast } from '../../components/common/Toast';
import {
    KNOWN_PRODI, normalizeText, matchesQuery, prodiKey, canonicalProdi, angkatanFromNim, analyzeVoters, countIssues, ISSUE_LABEL,
    summarizeDpt, checkSync, planSyncRepair, projectDocSize, formatBytes, buildDptCsv, dptFileName,
} from '../../utils/dptTools';

const ITEMS_PER_PAGE = 20;
const STYLE_ID = 'panitia-pemilih-styles-v3';
const BLANK_PRODI_VALUE = '__kosong';
const CONFIRM_WORD = 'CABUT';
const BULK_REMOVE_TYPED_FROM = 10;   // pencabutan massal >= jumlah ini wajib mengetik kata pengaman
const BIG_BATCH = 50;                // jumlah yang dianggap "besar" untuk peringatan massal

const INITIAL_FILTER = { q: '', prodi: 'semua', angkatan: 'semua', onlyCheck: false, status: 'semua', page: 1 };

const userToRecord = (id, d) => ({
    uid: id,
    nama: d.namaTampilan || 'Tanpa Nama',
    email: d.email || '',
    nim: d.nim || '',
    prodi: d.prodi || d.programStudi || '-',
});

// Firestore menolak nilai undefined; semua field disaring agar akun tanpa email/NIM tetap bisa masuk DPT.
const toDptEntry = (v) => ({ uid: v.uid, nama: v.nama || 'Tanpa Nama', email: v.email || '', prodi: v.prodi || '-', nim: v.nim || '' });

const dptError = (userMessage) => Object.assign(new Error(userMessage), { userMessage });

const describeError = (e) => {
    if (e?.userMessage) return e.userMessage;
    switch (e?.code) {
        case 'permission-denied': return 'Ditolak server. Kemungkinan: sesi panitia tidak aktif, event sudah ditutup, atau bilik sudah dibuka sehingga perubahan ini terkunci.';
        case 'unavailable': case 'deadline-exceeded': return 'Koneksi ke server bermasalah. Periksa internet Anda lalu coba lagi.';
        case 'resource-exhausted': return 'Kuota Firestore hari ini habis. Coba lagi besok atau hubungi Master.';
        case 'invalid-argument': return 'Data ditolak server (mungkin dokumen event sudah terlalu besar).';
        case 'aborted': case 'failed-precondition': return 'Data berubah di saat bersamaan oleh pengguna lain. Muat ulang halaman lalu coba lagi.';
        default: return `Terjadi kesalahan tak terduga${e?.code ? ` (${e.code})` : ''}.`;
    }
};

const EmptyState = ({ message }) => (
    <div className="empty-state">
        <Inbox size={44} aria-hidden="true" />
        <p>{message}</p>
    </div>
);

const SkeletonLoader = () => (
    <div className="skeleton-item" aria-hidden="true">
        <div className="skeleton-line title"></div>
        <div className="skeleton-line subtitle"></div>
    </div>
);

const Badge = ({ kind, children }) => <span className={`badge badge-${kind}`}>{children}</span>;

const IssueBadges = ({ codes }) => (codes && codes.length ? (
    <span className="badge-row">
        {codes.map((c) => <Badge key={c} kind={c === 'nim-ganda' || c === 'tidak-terverifikasi' ? 'danger' : 'warn'}>{ISSUE_LABEL[c]}</Badge>)}
    </span>
) : null);

// Dialog umum: Esc menutup, klik latar menutup (kecuali sedang memproses), fokus awal di tombol batal.
const DptDialog = ({ title, danger, children, confirmText, onConfirm, onClose, busy, busyText, confirmDisabled, requireText, error, closeText = 'Batalkan' }) => {
    const [typed, setTyped] = useState('');
    const cancelRef = useRef(null);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);
    useEffect(() => { if (cancelRef.current) cancelRef.current.focus(); }, []);
    const typedOk = !requireText || typed.trim().toUpperCase() === requireText;
    return (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
            <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="dpt-dialog-title">
                <div className="modal-head">
                    <h3 id="dpt-dialog-title" className={`modal-title ${danger ? 'text-danger' : ''}`}>
                        {danger && <AlertTriangle size={22} aria-hidden="true" />} {title}
                    </h3>
                    <button type="button" aria-label="Tutup dialog" onClick={onClose} disabled={busy} className="button-icon-close"><X size={20} /></button>
                </div>
                <div className="modal-body">{children}</div>
                {requireText && onConfirm && (
                    <div className="typed-confirm">
                        <label htmlFor="dpt-typed">Ketik <strong>{requireText}</strong> untuk melanjutkan:</label>
                        <input id="dpt-typed" className="form-input plain" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" maxLength={20} disabled={busy} />
                    </div>
                )}
                {error && <div className="dialog-error" role="alert"><AlertTriangle size={16} aria-hidden="true" /> {error}</div>}
                <div className="modal-actions">
                    <button type="button" ref={cancelRef} className="btn btn-secondary" onClick={onClose} disabled={busy}>{closeText}</button>
                    {onConfirm && (
                        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy || confirmDisabled || !typedOk}>
                            {busy ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> {busyText || 'Memproses...'}</> : confirmText}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    return (
        <nav className="pagination" aria-label="Halaman daftar">
            <button type="button" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} className="btn-page" aria-label="Halaman sebelumnya">
                <ChevronLeft size={16} aria-hidden="true" /> <span className="page-label">Sebelumnya</span>
            </button>
            <span className="page-info">Halaman {currentPage} dari {totalPages}</span>
            <button type="button" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages} className="btn-page" aria-label="Halaman berikutnya">
                <span className="page-label">Berikutnya</span> <ChevronRight size={16} aria-hidden="true" />
            </button>
        </nav>
    );
};

const PanitiaKelolaPemilih = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin();

    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;
    const { event, status: eventStatus } = useEventDoc(eventId, isAuthorized, 'pages/panitia/PanitiaKelolaPemilih');

    // --- Injeksi CSS (dilepas saat halaman ditinggalkan supaya tidak bocor ke halaman panitia lain) ---
    useEffect(() => {
        if (!document.getElementById(STYLE_ID)) {
            const styleElement = createStyleElement();
            styleElement.id = STYLE_ID;
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
        return () => { const s = document.getElementById(STYLE_ID); if (s) s.remove(); };
    }, []);

    const [allVerifiedVoters, setAllVerifiedVoters] = useState([]);
    const [initialLoading, setInitialLoading] = useState(true);
    const [usersError, setUsersError] = useState(false);
    const [busy, setBusy] = useState(false);               // operasi massal / perbaikan sedang berjalan
    const [busyUids, setBusyUids] = useState(() => new Set());
    const [fl, setFl] = useState(INITIAL_FILTER);          // filter kolom kiri (tersedia)
    const [fr, setFr] = useState(INITIAL_FILTER);          // filter kolom kanan (DPT)
    const [mobileTab, setMobileTab] = useState('tersedia');
    const [toast, setToast] = useState({ message: '', type: undefined });
    const [dlg, setDlg] = useState(null);
    const [dlgBusy, setDlgBusy] = useState(false);
    const [dlgError, setDlgError] = useState('');

    const showToast = (message, type) => setToast({ message, type });

    // Kandidat DPT = akun dengan isVerifiedStudent == true (disetujui admin/KPU).
    useEffect(() => {
        if (!isAuthorized) return undefined;
        const q = query(collection(db, 'users'), where('isVerifiedStudent', '==', true));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setAllVerifiedVoters(snapshot.docs.map(d => userToRecord(d.id, d.data())));
            setUsersError(false);
            setInitialLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/panitia/PanitiaKelolaPemilih'); setUsersError(true); setInitialLoading(false); });
        return () => unsubscribe();
    }, [isAuthorized]);

    // ---------- Data turunan ----------
    const dptList = useMemo(() => (Array.isArray(event?.pemilih) ? event.pemilih.filter(p => p && p.uid) : []), [event]);
    const dptUidSet = useMemo(() => new Set([...dptList.map(p => p.uid), ...(Array.isArray(event?.pemilihUids) ? event.pemilihUids : [])]), [dptList, event]);
    const pemilihInfo = event?.pemilihInfo;
    const usersReady = !initialLoading && !usersError;

    const allRecords = useMemo(() => {
        const m = new Map();
        allVerifiedVoters.forEach(v => m.set(v.uid, v));
        dptList.forEach(p => m.set(p.uid, { uid: p.uid, nama: p.nama, email: p.email, nim: p.nim, prodi: p.prodi }));
        return m;
    }, [allVerifiedVoters, dptList]);

    const analysis = useMemo(
        () => analyzeVoters(Array.from(allRecords.values()), usersReady ? new Set(allVerifiedVoters.map(v => v.uid)) : null),
        [allRecords, allVerifiedVoters, usersReady]
    );
    const issues = analysis.issues;

    const tersediaBase = useMemo(
        () => allVerifiedVoters.filter(v => !dptUidSet.has(v.uid)).sort((a, b) => normalizeText(a.nama).localeCompare(normalizeText(b.nama))),
        [allVerifiedVoters, dptUidSet]
    );
    const dptSorted = useMemo(() => [...dptList].sort((a, b) => normalizeText(a.nama).localeCompare(normalizeText(b.nama))), [dptList]);

    const summary = useMemo(() => summarizeDpt(dptList, pemilihInfo), [dptList, pemilihInfo]);
    const syncReport = useMemo(() => checkSync(event), [event]);
    const sizeInfo = useMemo(() => projectDocSize(event), [event]);

    const prodiOptions = useMemo(() => {
        // Prodi baku selalu tersedia; prodi lain (diketik bebas saat mendaftar) dan "Tanpa prodi" hanya bila ada datanya.
        const map = new Map();
        KNOWN_PRODI.forEach(k => map.set(prodiKey(k), canonicalProdi(k)));
        allRecords.forEach(r => { const k = prodiKey(r.prodi); if (!map.has(k)) map.set(k, canonicalProdi(r.prodi)); });
        return Array.from(map.entries()).map(([key, label]) => ({ value: key === '' ? BLANK_PRODI_VALUE : key, label }));
    }, [allRecords]);

    const angkatanInfo = useMemo(() => {
        const years = new Set();
        let unreadable = false;
        allRecords.forEach(r => { const a = angkatanFromNim(r.nim); if (a) years.add(a); else unreadable = true; });
        return { years: Array.from(years).sort((a, b) => b.localeCompare(a)), unreadable };
    }, [allRecords]);

    const makeFilter = (f) => (rec) => {
        if (f.prodi !== 'semua' && (prodiKey(rec.prodi) || BLANK_PRODI_VALUE) !== f.prodi) return false;
        if (f.angkatan !== 'semua' && (angkatanFromNim(rec.nim) || '?') !== f.angkatan) return false;
        if (f.onlyCheck && !issues[rec.uid]) return false;
        if (f.status !== 'semua') {
            const voted = !!pemilihInfo?.[rec.uid]?.telahMemilih;
            if ((f.status === 'sudah') !== voted) return false;
        }
        return matchesQuery(rec, f.q);
    };

    const tersedia = useMemo(() => tersediaBase.filter(makeFilter(fl)), [tersediaBase, fl, issues, pemilihInfo]); // eslint-disable-line react-hooks/exhaustive-deps
    const dptFiltered = useMemo(() => dptSorted.filter(makeFilter(fr)), [dptSorted, fr, issues, pemilihInfo]); // eslint-disable-line react-hooks/exhaustive-deps

    const totalPagesL = Math.max(1, Math.ceil(tersedia.length / ITEMS_PER_PAGE));
    const totalPagesR = Math.max(1, Math.ceil(dptFiltered.length / ITEMS_PER_PAGE));
    const pageL = Math.min(fl.page, totalPagesL);   // halaman dijepit bila data menyusut (tak ada halaman kosong)
    const pageR = Math.min(fr.page, totalPagesR);
    const pagedL = tersedia.slice((pageL - 1) * ITEMS_PER_PAGE, pageL * ITEMS_PER_PAGE);
    const pagedR = dptFiltered.slice((pageR - 1) * ITEMS_PER_PAGE, pageR * ITEMS_PER_PAGE);

    const filterActive = (f, withStatus) => !!(normalizeText(f.q) || f.prodi !== 'semua' || f.angkatan !== 'semua' || f.onlyCheck || (withStatus && f.status !== 'semua'));
    const flActive = filterActive(fl, false);
    const frActive = filterActive(fr, true);

    const describeFilter = (f, withStatus) => {
        const parts = [];
        if (normalizeText(f.q)) parts.push(`kata kunci "${f.q.trim()}"`);
        if (f.prodi !== 'semua') parts.push(`prodi ${prodiOptions.find(o => o.value === f.prodi)?.label || f.prodi}`);
        if (f.angkatan !== 'semua') parts.push(f.angkatan === '?' ? 'angkatan tidak terbaca' : `angkatan ${f.angkatan}`);
        if (withStatus && f.status !== 'semua') parts.push(f.status === 'sudah' ? 'sudah memilih' : 'belum memilih');
        if (f.onlyCheck) parts.push('hanya yang perlu dicek');
        return parts.length ? `Filter aktif: ${parts.join(', ')}.` : '';
    };

    const checkTersedia = useMemo(() => tersediaBase.filter(v => issues[v.uid]).length, [tersediaBase, issues]);
    const checkDpt = useMemo(() => dptList.filter(p => issues[p.uid]).length, [dptList, issues]);

    // ---------- Kunci berdasar keadaan event ----------
    const closed = event?.status === 'selesai';
    const started = eventHasStarted(event);
    const readOnly = closed && !isMaster;
    const removeLocked = readOnly || (started && !isMaster);

    // ---------- Penulisan ke Firestore (transaksi: baca dokumen TERBARU, lalu tulis) ----------
    const eventRef = () => doc(db, 'pemilihan_events', eventId);

    const addVoters = (voters) => runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef());
        if (!snap.exists()) throw dptError('Event tidak ditemukan (mungkin sudah dihapus).');
        const data = snap.data();
        const existing = new Set([...(data.pemilih || []).map(p => p.uid), ...(data.pemilihUids || [])]);
        const fresh = voters.filter(v => !existing.has(v.uid));
        if (fresh.length === 0) return { added: [], skipped: voters.length };
        if (projectDocSize(data, fresh.map(toDptEntry)).level === 'over') {
            throw dptError('Dokumen event akan melebihi batas 1 MB Firestore. Kurangi jumlah pemilih yang ditambahkan.');
        }
        const update = {
            pemilih: [...(data.pemilih || []), ...fresh.map(toDptEntry)],
            pemilihUids: arrayUnion(...fresh.map(v => v.uid)),
        };
        // Jangan menimpa status memilih yang sudah ada (mis. sisa data lama); kunci itu dilindungi rules sesudah bilik dibuka.
        fresh.forEach(v => { if (!data.pemilihInfo || !data.pemilihInfo[v.uid]) update[`pemilihInfo.${v.uid}`] = { telahMemilih: false }; });
        tx.update(eventRef(), update);
        return { added: fresh, skipped: voters.length - fresh.length };
    });

    const removeVoters = (uids, { includeVoted = false } = {}) => runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef());
        if (!snap.exists()) throw dptError('Event tidak ditemukan (mungkin sudah dihapus).');
        const data = snap.data();
        if (eventHasStarted(data) && !isMaster) throw dptError('Bilik sudah dibuka: pencabutan hak pilih hanya bisa dilakukan Master.');
        const info = data.pemilihInfo || {};
        const present = new Set([...(data.pemilih || []).map(p => p.uid), ...(data.pemilihUids || [])]);
        const targets = uids.filter(u => present.has(u));
        const votedOnes = targets.filter(u => info[u] && info[u].telahMemilih);
        if (votedOnes.length && !isMaster) throw dptError('Pemilih yang sudah memilih tidak bisa dicabut oleh panitia. Hubungi Master.');
        const removable = includeVoted ? targets : targets.filter(u => !votedOnes.includes(u));
        if (removable.length === 0) return { removed: [], skippedVoted: votedOnes.length };
        const rm = new Set(removable);
        const update = { pemilih: (data.pemilih || []).filter(p => !rm.has(p.uid)), pemilihUids: arrayRemove(...removable) };
        removable.forEach(u => { update[`pemilihInfo.${u}`] = deleteField(); });
        tx.update(eventRef(), update);
        return { removed: removable, skippedVoted: includeVoted ? 0 : votedOnes.length };
    });

    const repairSync = () => runTransaction(db, async (tx) => {
        const snap = await tx.get(eventRef());
        if (!snap.exists()) throw dptError('Event tidak ditemukan.');
        const data = snap.data();
        const plan = planSyncRepair(data, allRecords);
        const update = {};
        if ((data.pemilih || []).length !== plan.pemilih.length || plan.restored.length) update.pemilih = plan.pemilih.map(toDptEntry);
        if (plan.addUids.length) update.pemilihUids = arrayUnion(...plan.addUids);
        plan.restored.forEach(r => { if (!data.pemilihInfo || !data.pemilihInfo[r.uid]) update[`pemilihInfo.${r.uid}`] = { telahMemilih: false }; });
        if (Object.keys(update).length) tx.update(eventRef(), update);
        return plan;
    });

    const safeLog = async (text) => { try { await logActivity(text); } catch (e) { /* log gagal tidak boleh membatalkan hasil */ } };

    // Jalankan aksi dari dalam dialog: dialog tetap terbuka dengan indikator proses; galat tampil di dalam dialog.
    const runDialogAction = async (fn) => {
        setDlgError('');
        setDlgBusy(true);
        setBusy(true);
        try { await fn(); setDlg(null); }
        catch (e) { console.error('[DPT]', e); setDlgError(describeError(e)); }
        finally { setDlgBusy(false); setBusy(false); }
    };
    const closeDialog = () => { if (!dlgBusy) { setDlg(null); setDlgError(''); } };
    const openDialog = (d) => { setDlgError(''); setDlg(d); };

    // ---------- Aksi: tambah ----------
    const tambahSatu = async (voter) => {
        setBusyUids(prev => new Set(prev).add(voter.uid));
        try {
            const r = await addVoters([voter]);
            if (r.added.length) { await safeLog(`Menambahkan pemilih ${voter.nama} ke DPT`); showToast(`${voter.nama} masuk ke DPT.`, 'success'); }
            else showToast(`${voter.nama} ternyata sudah ada di DPT (mungkin ditambahkan panitia lain).`, 'info');
        } catch (e) {
            console.error('[DPT]', e);
            showToast(`Gagal memasukkan ${voter.nama}: ${describeError(e)}`, 'error');
        } finally {
            setBusyUids(prev => { const n = new Set(prev); n.delete(voter.uid); return n; });
        }
    };

    const klikTambah = (voter) => {
        if (issues[voter.uid]) openDialog({ kind: 'addOne', voter });
        else tambahSatu(voter);
    };

    const bukaTambahSemua = () => {
        const flagged = tersedia.filter(v => issues[v.uid]);
        const clean = tersedia.filter(v => !issues[v.uid]);
        openDialog({ kind: 'addAll', voters: tersedia, flagged, clean, includeFlagged: false, filterText: describeFilter(fl, false), filtered: flActive });
    };

    const konfirmasiTambahSemua = () => {
        const toAdd = dlg.includeFlagged ? dlg.voters : dlg.clean;
        runDialogAction(async () => {
            const r = await addVoters(toAdd);
            if (r.added.length) {
                await safeLog(`Menambahkan ${r.added.length} pemilih secara massal ke DPT${dlg.includeFlagged && dlg.flagged.length ? ` (termasuk ${dlg.flagged.length} akun yang ditandai perlu dicek)` : ''}`);
                showToast(`${r.added.length} pemilih berhasil diinput ke DPT.${r.skipped ? ` ${r.skipped} dilewati karena sudah masuk DPT.` : ''}`, 'success');
                setFl(p => ({ ...p, page: 1 }));
            } else {
                showToast('Semua pemilih terpilih ternyata sudah ada di DPT (mungkin ditambahkan panitia lain).', 'info');
            }
        });
    };

    // ---------- Aksi: cabut ----------
    const klikCabut = (rec) => {
        const voted = !!pemilihInfo?.[rec.uid]?.telahMemilih;
        if (readOnly) return showToast('Event sudah ditutup: DPT hanya bisa diubah Master.', 'error');
        if (started && !isMaster) return showToast('Bilik sudah dibuka: pencabutan hak pilih hanya bisa dilakukan Master.', 'error');
        if (voted && !isMaster) return showToast(`${rec.nama} sudah memilih dan tidak bisa dicabut oleh panitia. Hubungi Master bila ada koreksi.`, 'error');
        openDialog({ kind: 'removeOne', rec, voted });
    };

    const konfirmasiCabutSatu = () => {
        const { rec, voted } = dlg;
        runDialogAction(async () => {
            const r = await removeVoters([rec.uid], { includeVoted: voted });
            if (r.removed.length) {
                await safeLog(`Mencabut hak pilih DPT untuk ${rec.nama}${voted ? ' (sudah memilih; status memilih ikut terhapus)' : ''}`);
                showToast(`Hak pilih ${rec.nama} dicabut dari DPT.`, 'success');
            } else showToast(`${rec.nama} sudah tidak ada di DPT.`, 'info');
        });
    };

    const bukaCabutMassal = () => {
        if (removeLocked) return showToast(readOnly ? 'Event sudah ditutup: DPT hanya bisa diubah Master.' : 'Bilik sudah dibuka: pencabutan hak pilih hanya bisa dilakukan Master.', 'error');
        const votedSkipped = dptFiltered.filter(p => pemilihInfo?.[p.uid]?.telahMemilih);
        const targets = dptFiltered.filter(p => !pemilihInfo?.[p.uid]?.telahMemilih);
        openDialog({ kind: 'removeMany', targets, votedSkipped, filterText: describeFilter(fr, true), filtered: frActive });
    };

    const konfirmasiCabutMassal = () => {
        const { targets } = dlg;
        runDialogAction(async () => {
            const r = await removeVoters(targets.map(p => p.uid));
            await safeLog(`Mencabut ${r.removed.length} pemilih dari DPT secara massal`);
            showToast(`${r.removed.length} pemilih dicabut dari DPT.${r.skippedVoted ? ` ${r.skippedVoted} yang sudah memilih dilewati.` : ''}`, 'success');
            setFr(p => ({ ...p, page: 1 }));
        });
    };

    // ---------- Aksi: sinkronisasi ----------
    const bukaPerbaikan = () => {
        const plan = planSyncRepair(event, allRecords);
        openDialog({ kind: 'repair', plan });
    };
    const konfirmasiPerbaikan = () => runDialogAction(async () => {
        const plan = await repairSync();
        await safeLog(`Menyinkronkan DPT (pemilih/pemilihUids): +${plan.addUids.length} hak pilih, ${plan.restored.length} dipulihkan ke daftar`);
        showToast('Daftar pemilih dan hak pilih berhasil disinkronkan.', 'success');
    });

    // ---------- Aksi: salin email & ekspor ----------
    const salinEmail = async (list) => {
        const emails = Array.from(new Set(list.map(p => String(p.email || '').trim()).filter(Boolean)));
        if (emails.length === 0) return showToast('Tidak ada alamat email untuk disalin.', 'error');
        const text = emails.join(', ');
        const noEmail = list.length - emails.length;
        try {
            if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('clipboard-tidak-tersedia');
            await navigator.clipboard.writeText(text);
            showToast(`Berhasil menyalin ${emails.length} email${noEmail > 0 ? ` (${noEmail} pemilih tanpa email dilewati)` : ''}. Tempel di kolom BCC.${emails.length > 500 ? ' Gmail membatasi ±500 penerima per pesan; kirim bertahap.' : ''}`, 'success');
        } catch (e) {
            openDialog({ kind: 'salin', text, count: emails.length });
        }
    };

    const eksporCsv = async () => {
        try {
            const csv = `﻿${buildDptCsv(dptList, pemilihInfo)}`;
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = dptFileName(event.namaEvent);
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            await safeLog(`Mengekspor DPT (${dptList.length} pemilih) ke CSV`);
            showToast(`DPT (${dptList.length} pemilih) diekspor ke CSV.`, 'success');
        } catch (e) {
            console.error('[DPT]', e);
            showToast('Gagal membuat berkas CSV.', 'error');
        }
    };

    const lihatPerluDicek = (side) => {
        if (side === 'dpt') { setFr({ ...INITIAL_FILTER, onlyCheck: true }); setMobileTab('dpt'); }
        else { setFl({ ...INITIAL_FILTER, onlyCheck: true }); setMobileTab('tersedia'); }
    };

    // ---------- Render: penjaga akses ----------
    if (!isAuthorized) {
        return (
            <div className="manage-voters-wrapper">
                <div className="guard-container">
                    <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: 16 }} aria-hidden="true" />
                    <h2>Akses Tertutup</h2>
                    <p>Wewenang operasional Anda tidak mencakup pengaturan DPT event ini.</p>
                    <Link to="/admin" className="btn btn-primary" style={{ marginTop: 20 }}>Kembali ke Dasbor Utama</Link>
                </div>
            </div>
        );
    }

    if (!isMaster && hasPanitiaRights && !isRoleActive) {
        return (
            <div className="manage-voters-wrapper">
                <div className="guard-container warning">
                    <AlertTriangle size={64} color="#d97706" aria-hidden="true" />
                    <h2>Sesi Panitia Tidak Aktif</h2>
                    <p>Ubah peran (Role) Anda menjadi <strong>"Panitia E-Voting"</strong> melalui menu navigasi untuk mengelola DPT.</p>
                </div>
            </div>
        );
    }

    if (!event) return <EventLoadState status={eventStatus} loadingText="Inisialisasi Data Pemilih..." />;

    // ---------- Render: bagian ----------
    const issueDetail = (rec) => {
        const dup = analysis.duplicateOf[rec.uid] || [];
        return (
            <li key={rec.uid}>
                <strong>{rec.nama}</strong> <span className="muted">({rec.nim || 'tanpa NIM'}{rec.email ? `, ${rec.email}` : ''})</span>
                <IssueBadges codes={issues[rec.uid]} />
                {dup.length > 0 && (
                    <div className="dup-line">NIM sama dengan: {dup.map(d => `${d.nama} (${d.email || 'tanpa email'})${dptUidSet.has(d.uid) ? ' - sudah di DPT' : ''}`).join('; ')}</div>
                )}
            </li>
        );
    };

    const sizeNote = (extra) => {
        const p = projectDocSize(event, extra.map(toDptEntry));
        if (p.level === 'ok') return null;
        return (
            <div className={`dialog-note ${p.level === 'warn' ? 'note-warn' : 'note-danger'}`}>
                Perkiraan ukuran dokumen event sesudah ini {formatBytes(p.projectedBytes)} dari batas {formatBytes(p.limit)} ({Math.round(p.ratio * 100)}%).
                {p.level === 'over' ? ' Ini MELEBIHI batas dan akan ditolak server.' : ' Mendekati batas; sisakan ruang untuk status memilih.'}
            </div>
        );
    };

    const renderDialog = () => {
        if (!dlg) return null;
        if (dlg.kind === 'addAll') {
            const toAdd = dlg.includeFlagged ? dlg.voters : dlg.clean;
            const over = projectDocSize(event, toAdd.map(toDptEntry)).level === 'over';
            const big = toAdd.length >= BIG_BATCH;
            return (
                <DptDialog title="Penambahan Massal DPT" confirmText="Ya, Masukkan Semua" onConfirm={konfirmasiTambahSemua} onClose={closeDialog}
                    busy={dlgBusy} busyText={`Memproses ${toAdd.length} pemilih...`} error={dlgError} confirmDisabled={toAdd.length === 0 || over}>
                    <p className="modal-message">
                        Sistem akan memasukkan <strong>{toAdd.length}</strong> pemilih ke Daftar Pemilih Tetap event ini.
                    </p>
                    {dlg.filtered
                        ? <div className="dialog-note">{dlg.filterText}</div>
                        : <div className="dialog-note note-warn">Tidak ada filter yang aktif: SEMUA mahasiswa terverifikasi yang belum masuk DPT akan ditambahkan.</div>}
                    {big && <div className="dialog-note note-warn">Jumlahnya besar ({toAdd.length}). Pastikan ini memang yang Anda maksud sebelum melanjutkan.</div>}
                    {dlg.flagged.length > 0 && (
                        <div className="dialog-note note-danger">
                            <strong>{dlg.flagged.length} akun perlu dicek</strong> ({Object.entries(countIssues(dlg.flagged.map(v => v.uid), issues)).map(([c, n]) => `${ISSUE_LABEL[c]}: ${n}`).join(', ')}).
                            {' '}Akun ini TIDAK ikut ditambahkan kecuali Anda menyertakannya.
                            <ul className="issue-list">{dlg.flagged.slice(0, 8).map(issueDetail)}</ul>
                            {dlg.flagged.length > 8 && <p className="muted">... dan {dlg.flagged.length - 8} akun lain (filter dengan "Perlu dicek" untuk melihat semuanya).</p>}
                            <label className="check-line">
                                <input type="checkbox" checked={dlg.includeFlagged} onChange={(e) => setDlg(d => ({ ...d, includeFlagged: e.target.checked }))} disabled={dlgBusy} />
                                Sertakan juga {dlg.flagged.length} akun yang perlu dicek
                            </label>
                        </div>
                    )}
                    {sizeNote(toAdd)}
                    {toAdd.length === 0 && <p className="muted">Tidak ada akun yang bisa ditambahkan dengan pilihan ini.</p>}
                </DptDialog>
            );
        }
        if (dlg.kind === 'addOne') {
            const v = dlg.voter;
            return (
                <DptDialog title="Akun Ini Perlu Dicek" danger confirmText="Ya, Tetap Tambahkan" onConfirm={() => runDialogAction(async () => {
                    const r = await addVoters([v]);
                    if (r.added.length) { await safeLog(`Menambahkan pemilih ${v.nama} ke DPT (ditandai perlu dicek: ${(issues[v.uid] || []).map(c => ISSUE_LABEL[c]).join(', ')})`); showToast(`${v.nama} masuk ke DPT.`, 'success'); }
                    else showToast(`${v.nama} sudah ada di DPT.`, 'info');
                })} onClose={closeDialog} busy={dlgBusy} error={dlgError}>
                    <p className="modal-message">Akun berikut memiliki data yang meragukan. Pastikan ia memang mahasiswa yang berhak memilih dan tidak punya akun lain di DPT (satu orang, satu suara).</p>
                    <ul className="issue-list">{issueDetail(v)}</ul>
                </DptDialog>
            );
        }
        if (dlg.kind === 'removeOne') {
            const { rec, voted } = dlg;
            return (
                <DptDialog title="Pencabutan Hak Pilih" danger confirmText="Ya, Cabut Hak Pilih" onConfirm={konfirmasiCabutSatu} onClose={closeDialog} busy={dlgBusy} error={dlgError}>
                    <p className="modal-message">Anda akan mencabut hak pilih <strong>"{rec.nama}"</strong> dan mengeluarkannya dari DPT event ini. Ia tidak akan bisa mencoblos lagi.</p>
                    {voted ? (
                        <div className="dialog-note note-danger">
                            Pemilih ini SUDAH memilih. Suara yang sudah masuk tidak ikut terhapus (hitungan ada di dokumen hasil dan tidak berubah),
                            tetapi status "sudah memilih"-nya ikut hilang sehingga angka partisipasi turun dan tidak lagi cocok dengan total suara.
                            Lakukan hanya untuk koreksi data yang disengaja.
                        </div>
                    ) : (
                        <div className="dialog-note">Ia belum memilih, jadi tidak ada suara yang terkait dengan pencabutan ini.</div>
                    )}
                </DptDialog>
            );
        }
        if (dlg.kind === 'removeMany') {
            const n = dlg.targets.length;
            const needTyped = n >= BULK_REMOVE_TYPED_FROM;
            return (
                <DptDialog title="Pencabutan Massal DPT" danger confirmText="Ya, Cabut Hak Pilih Terfilter" onConfirm={konfirmasiCabutMassal} onClose={closeDialog}
                    busy={dlgBusy} busyText={`Mencabut ${n} pemilih...`} error={dlgError} confirmDisabled={n === 0} requireText={needTyped ? CONFIRM_WORD : undefined}>
                    <p className="modal-message">Sistem akan mencabut hak pilih <strong>{n}</strong> pemilih dari DPT (dari total {summary.total}). Mereka tidak akan bisa mencoblos lagi.</p>
                    {dlg.filtered
                        ? <div className="dialog-note">{dlg.filterText}</div>
                        : <div className="dialog-note note-danger">Tidak ada filter yang aktif: SELURUH isi DPT akan dicabut.</div>}
                    {n >= BIG_BATCH && <div className="dialog-note note-warn">Jumlahnya besar ({n}). Periksa kembali filter Anda.</div>}
                    {dlg.votedSkipped.length > 0 && (
                        <div className="dialog-note">{dlg.votedSkipped.length} pemilih yang sudah memilih TIDAK ikut dicabut (menjaga kecocokan jumlah suara dan partisipasi).</div>
                    )}
                    {n === 0 && <p className="muted">Tidak ada pemilih yang dapat dicabut dengan filter ini.</p>}
                </DptDialog>
            );
        }
        if (dlg.kind === 'repair') {
            const { plan } = dlg;
            return (
                <DptDialog title="Sinkronkan Daftar Pemilih" confirmText="Ya, Sinkronkan" onConfirm={konfirmasiPerbaikan} onClose={closeDialog} busy={dlgBusy} error={dlgError}
                    confirmDisabled={plan.addUids.length === 0 && plan.restored.length === 0 && plan.pemilih.length === dptList.length}>
                    <p className="modal-message">Perbaikan ini bersifat aman: tidak ada hak pilih yang dicabut.</p>
                    <ul className="plain-list">
                        <li>{plan.addUids.length} pemilih di daftar akan diberi hak pilih (ditambahkan ke pemilihUids).</li>
                        <li>{plan.restored.length} pemilih yang sudah punya hak pilih tetapi tidak tampil akan dipulihkan ke daftar{plan.restored.length ? `: ${plan.restored.slice(0, 5).map(r => r.nama).join(', ')}${plan.restored.length > 5 ? ', ...' : ''}` : ''}.</li>
                        <li>{dptList.length - (plan.pemilih.length - plan.restored.length)} entri ganda di daftar akan dibuang.</li>
                    </ul>
                    {plan.unresolved.length > 0 && (
                        <div className="dialog-note note-warn">{plan.unresolved.length} UID punya hak pilih tetapi datanya tidak ditemukan sehingga tidak bisa ditampilkan. Hak pilihnya dibiarkan; hubungi Master untuk memeriksanya di Firestore.</div>
                    )}
                </DptDialog>
            );
        }
        if (dlg.kind === 'salin') {
            return (
                <DptDialog title="Salin Email Secara Manual" onClose={closeDialog} closeText="Selesai">
                    <p className="modal-message">Browser tidak mengizinkan penyalinan otomatis. Pilih teks di bawah lalu salin ({dlg.count} email).</p>
                    <textarea className="form-input plain email-box" readOnly value={dlg.text} rows={6} aria-label="Daftar email" onFocus={(e) => e.target.select()} />
                </DptDialog>
            );
        }
        return null;
    };

    const renderFilters = (f, setF, { withStatus, idPrefix, placeholder, checkCount }) => (
        <div className="filter-container">
            <div className="input-with-icon">
                <Search size={16} className="icon-input" aria-hidden="true" />
                <input maxLength={300} id={`${idPrefix}-q`} aria-label={placeholder} className="input form-input" value={f.q}
                    onChange={(e) => setF(p => ({ ...p, q: e.target.value, page: 1 }))} placeholder={placeholder} />
            </div>
            <div className="filter-row-small">
                <div className="input-with-icon">
                    <ListFilter size={16} className="icon-input" aria-hidden="true" />
                    <select aria-label="Filter program studi" className="input form-input" value={f.prodi} onChange={(e) => setF(p => ({ ...p, prodi: e.target.value, page: 1 }))}>
                        <option value="semua">Semua prodi</option>
                        {prodiOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </div>
                <div className="input-with-icon">
                    <ListFilter size={16} className="icon-input" aria-hidden="true" />
                    <select aria-label="Filter angkatan" className="input form-input" value={f.angkatan} onChange={(e) => setF(p => ({ ...p, angkatan: e.target.value, page: 1 }))}>
                        <option value="semua">Semua angkatan</option>
                        {angkatanInfo.years.map(y => <option key={y} value={y}>{y}</option>)}
                        {angkatanInfo.unreadable && <option value="?">Angkatan tidak terbaca</option>}
                    </select>
                </div>
            </div>
            <div className="chip-row">
                {withStatus && (
                    <div className="input-with-icon status-select">
                        <UserCheck size={16} className="icon-input" aria-hidden="true" />
                        <select aria-label="Filter status memilih" className="input form-input" value={f.status} onChange={(e) => setF(p => ({ ...p, status: e.target.value, page: 1 }))}>
                            <option value="semua">Semua status</option>
                            <option value="sudah">Sudah memilih</option>
                            <option value="belum">Belum memilih</option>
                        </select>
                    </div>
                )}
                <button type="button" className={`chip ${f.onlyCheck ? 'chip-on' : ''}`} aria-pressed={f.onlyCheck} onClick={() => setF(p => ({ ...p, onlyCheck: !p.onlyCheck, page: 1 }))}>
                    <AlertTriangle size={14} aria-hidden="true" /> Perlu dicek ({checkCount})
                </button>
                {(f.q || f.prodi !== 'semua' || f.angkatan !== 'semua' || f.onlyCheck || f.status !== 'semua') && (
                    <button type="button" className="chip chip-clear" onClick={() => setF(INITIAL_FILTER)}><X size={14} aria-hidden="true" /> Hapus filter</button>
                )}
            </div>
        </div>
    );

    const voterMeta = (rec) => {
        const ang = angkatanFromNim(rec.nim);
        return (
            <p className="voter-detail">
                <span className="nim-text">{rec.nim || 'NIM kosong'}</span>
                <span className="dot" aria-hidden="true">•</span>
                <span className="prodi-tag">{canonicalProdi(rec.prodi)}</span>
                {ang && <span className="angkatan-tag">Angk. {ang}</span>}
            </p>
        );
    };

    const maxDocPct = Math.round(sizeInfo.ratio * 100);
    const pct = summary.total > 0 ? ((summary.sudah / summary.total) * 100).toFixed(1) : '0.0';

    return (
        <div className="manage-voters-wrapper">
            {toast.message && <Toast message={toast.message} type={toast.type} duration={toast.type === 'error' ? 7000 : 4000} onClose={() => setToast({ message: '', type: undefined })} />}
            {renderDialog()}

            <div className="manage-voters-inner">
                <header className="page-header">
                    <div>
                        <h1 className="page-title">Manajemen DPT (Daftar Pemilih Tetap)</h1>
                        <p className="page-subtitle">Saring dan tetapkan mahasiswa yang memiliki hak suara pada pemilihan ini.</p>
                    </div>
                    <div className="header-actions">
                        <button type="button" className="btn btn-secondary" onClick={eksporCsv} disabled={dptList.length === 0}>
                            <Download size={16} aria-hidden="true" /> Ekspor DPT (CSV)
                        </button>
                    </div>
                </header>

                {/* --- Banner keadaan & peringatan --- */}
                {readOnly && (
                    <div className="banner banner-info" role="status"><Lock size={18} aria-hidden="true" /><span>Event sudah ditutup (selesai). DPT terkunci; hanya Master yang dapat mengubahnya.</span></div>
                )}
                {!readOnly && started && !isMaster && (
                    <div className="banner banner-info" role="status"><Lock size={18} aria-hidden="true" /><span>Bilik sudah dibuka. Penambahan pemilih baru masih diizinkan, tetapi pencabutan hak pilih terkunci (hanya Master) agar hasil tidak bisa dimanipulasi.</span></div>
                )}
                {!readOnly && started && isMaster && (
                    <div className="banner banner-warn" role="status"><AlertTriangle size={18} aria-hidden="true" /><span>Bilik sudah dibuka. Sebagai Master Anda masih bisa mencabut hak pilih, tetapi pemilih yang sudah memilih akan kehilangan status "sudah memilih".</span></div>
                )}
                {!syncReport.inSync && (
                    <div className="banner banner-danger" role="alert">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <div className="banner-body">
                            <strong>Daftar pemilih dan hak pilih tidak sinkron.</strong> Hak mencoblos ditentukan oleh <code>pemilihUids</code>, sedangkan dasbor menampilkan daftar <code>pemilih</code>.
                            <ul className="plain-list">
                                {syncReport.onlyInPemilih.length > 0 && <li>{syncReport.onlyInPemilih.length} orang tampil di DPT tetapi belum punya hak pilih (tidak akan bisa mencoblos).</li>}
                                {syncReport.onlyInUids.length > 0 && <li>{syncReport.onlyInUids.length} UID punya hak pilih tetapi tidak tampil di daftar DPT.</li>}
                                {syncReport.duplicateUids.length > 0 && <li>{syncReport.duplicateUids.length} orang tercatat lebih dari sekali di daftar.</li>}
                            </ul>
                            {!readOnly && <button type="button" className="btn btn-danger btn-small" onClick={bukaPerbaikan} disabled={busy}><RefreshCw size={14} aria-hidden="true" /> Sinkronkan sekarang</button>}
                        </div>
                    </div>
                )}
                {sizeInfo.level !== 'ok' && (
                    <div className={`banner ${sizeInfo.level === 'warn' ? 'banner-warn' : 'banner-danger'}`} role="alert">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <span>
                            Dokumen event sudah ±{formatBytes(sizeInfo.currentBytes)} ({maxDocPct}%) dari batas {formatBytes(sizeInfo.limit)} milik Firestore.
                            Perkiraan hanya muat ±{sizeInfo.roomForMore} pemilih lagi (status memilih juga menambah ukuran). Bila terlampaui, penyimpanan akan ditolak; hubungi Master untuk memisahkan DPT.
                        </span>
                    </div>
                )}
                {usersError && (
                    <div className="banner banner-danger" role="alert"><AlertTriangle size={18} aria-hidden="true" /><span>Daftar mahasiswa terverifikasi gagal dimuat, sehingga kolom "Pemilih Tersedia" kosong dan pemeriksaan data tidak lengkap. Muat ulang halaman atau periksa koneksi.</span></div>
                )}
                {(checkDpt > 0 || checkTersedia > 0) && (
                    <div className="banner banner-warn" role="status">
                        <AlertTriangle size={18} aria-hidden="true" />
                        <div className="banner-body">
                            <strong>Ada akun yang perlu dicek</strong> ({checkDpt} di DPT, {checkTersedia} di daftar tersedia): NIM ganda, tanpa NIM/prodi/email, atau tak lagi terverifikasi.
                            Satu orang tidak boleh memiliki dua akun di DPT. Akun bertanda ini tidak ikut "Input Semua" kecuali Anda menyertakannya.
                            {analysis.duplicateGroups.length > 0 && (
                                <details className="dup-details">
                                    <summary>Rincian NIM ganda ({analysis.duplicateGroups.length})</summary>
                                    <ul className="plain-list">
                                        {analysis.duplicateGroups.slice(0, 20).map(g => (
                                            <li key={g.nim}>NIM <strong>{g.nim}</strong>: {g.members.map(m => `${m.nama} (${m.email || 'tanpa email'}${dptUidSet.has(m.uid) ? ', di DPT' : ''})`).join('; ')}</li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                            <div className="banner-actions">
                                {checkDpt > 0 && <button type="button" className="btn btn-secondary btn-small" onClick={() => lihatPerluDicek('dpt')}>Lihat di DPT</button>}
                                {checkTersedia > 0 && <button type="button" className="btn btn-secondary btn-small" onClick={() => lihatPerluDicek('tersedia')}>Lihat di Tersedia</button>}
                            </div>
                        </div>
                    </div>
                )}

                {/* --- Ringkasan --- */}
                <section className="summary-grid" aria-label="Ringkasan DPT">
                    <div className="stat-tile"><span className="stat-label">Total DPT</span><strong className="stat-number">{summary.total}</strong></div>
                    <div className="stat-tile tile-green"><span className="stat-label">Sudah memilih</span><strong className="stat-number">{summary.sudah}</strong><span className="stat-sub">{pct}% dari DPT</span></div>
                    <div className="stat-tile"><span className="stat-label">Belum memilih</span><strong className="stat-number">{summary.belum}</strong></div>
                    <div className="stat-tile tile-blue"><span className="stat-label">Tersedia (belum di DPT)</span><strong className="stat-number">{initialLoading ? '…' : tersediaBase.length}</strong></div>
                    <div className={`stat-tile ${checkDpt + checkTersedia > 0 ? 'tile-amber' : ''}`}><span className="stat-label">Perlu dicek</span><strong className="stat-number">{checkDpt + checkTersedia}</strong></div>
                </section>

                {summary.perProdi.length > 0 && (
                    <section className="prodi-panel" aria-label="DPT per program studi">
                        <h2 className="prodi-title">DPT per program studi</h2>
                        <ul className="prodi-list">
                            {summary.perProdi.map(p => (
                                <li key={p.label}>
                                    <div className="prodi-line"><span className="prodi-name">{p.label}</span><span className="prodi-count">{p.sudah}/{p.total} sudah memilih</span></div>
                                    <div className="bar-bg" role="progressbar" aria-label={`Partisipasi ${p.label}`} aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.sudah}>
                                        <div className="bar-fill" style={{ width: `${p.total ? (p.sudah / p.total) * 100 : 0}%` }}></div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <p className="size-line">Ukuran dokumen event ≈ {formatBytes(sizeInfo.currentBytes)} dari {formatBytes(sizeInfo.limit)} ({maxDocPct}%)</p>
                    </section>
                )}

                <div className="mobile-tabs" role="group" aria-label="Pilih daftar">
                    <button type="button" className={mobileTab === 'tersedia' ? 'on' : ''} aria-pressed={mobileTab === 'tersedia'} onClick={() => setMobileTab('tersedia')}>Tersedia ({tersediaBase.length})</button>
                    <button type="button" className={mobileTab === 'dpt' ? 'on' : ''} aria-pressed={mobileTab === 'dpt'} onClick={() => setMobileTab('dpt')}>DPT ({summary.total})</button>
                </div>

                <div className="main-grid">
                    {/* --- KARTU KIRI: MAHASISWA TERSEDIA (BELUM MASUK DPT) --- */}
                    <div className={`card split-card ${mobileTab === 'tersedia' ? '' : 'mobile-hidden'}`}>
                        <div className="card-header-sticky">
                            <div className="card-title-row">
                                <h3 className="card-title"><Users size={18} aria-hidden="true" /> Pemilih Tersedia ({tersediaBase.length})</h3>
                            </div>
                            {renderFilters(fl, setFl, { withStatus: false, idPrefix: 'tersedia', placeholder: 'Cari nama, NIM, atau email...', checkCount: checkTersedia })}
                            {flActive && <p className="result-line" aria-live="polite">Menampilkan {tersedia.length} dari {tersediaBase.length}</p>}
                            <button type="button" onClick={bukaTambahSemua} className="btn btn-outline-primary btn-block" disabled={busy || readOnly || tersedia.length === 0}>
                                <UserPlus size={16} aria-hidden="true" /> Input Semua Hasil Filter ke DPT ({tersedia.length})
                            </button>
                        </div>

                        <div className="voter-list">
                            {initialLoading ? [...Array(5)].map((_, i) => <SkeletonLoader key={i} />)
                                : pagedL.length > 0 ? pagedL.map(voter => (
                                    <div key={voter.uid} className="voter-item">
                                        <div className="voter-info-block">
                                            <p className="voter-name" title={voter.nama}>{voter.nama}</p>
                                            {voterMeta(voter)}
                                            <p className="voter-email" title={voter.email}>{voter.email || 'Email kosong'}</p>
                                            <IssueBadges codes={issues[voter.uid]} />
                                        </div>
                                        <button type="button" onClick={() => klikTambah(voter)} className="btn-action-icon success" disabled={busy || readOnly || busyUids.has(voter.uid)}
                                            title="Input ke DPT" aria-label={`Input ${voter.nama} ke DPT`}>
                                            {busyUids.has(voter.uid) ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
                                        </button>
                                    </div>
                                ))
                                    : <EmptyState message={tersediaBase.length === 0 ? 'Semua mahasiswa terverifikasi sudah masuk DPT.' : 'Tidak ada pemilih yang cocok dengan filter.'} />}
                        </div>
                        <PaginationControls currentPage={pageL} totalPages={totalPagesL} onPageChange={(p) => setFl(prev => ({ ...prev, page: p }))} />
                    </div>

                    {/* --- KARTU KANAN: DPT EVENT INI --- */}
                    <div className={`card split-card highlight-card ${mobileTab === 'dpt' ? '' : 'mobile-hidden'}`}>
                        <div className="card-header-sticky highlight-header">
                            <div className="card-title-row">
                                <h3 className="card-title text-primary"><UserCheck size={18} aria-hidden="true" /> Validasi DPT ({summary.total})</h3>
                            </div>
                            <div className="tool-row">
                                <button type="button" onClick={() => salinEmail(dptList)} className="btn btn-primary btn-small" disabled={dptList.length === 0}>
                                    <Copy size={14} aria-hidden="true" /> Salin Semua Email ({summary.total})
                                </button>
                                {frActive && dptFiltered.length !== dptList.length && (
                                    <button type="button" onClick={() => salinEmail(dptFiltered)} className="btn btn-secondary btn-small" disabled={dptFiltered.length === 0}>
                                        <Copy size={14} aria-hidden="true" /> Salin Hasil Filter ({dptFiltered.length})
                                    </button>
                                )}
                            </div>
                            {renderFilters(fr, setFr, { withStatus: true, idPrefix: 'dpt', placeholder: 'Cari nama pemilih DPT, NIM, atau email...', checkCount: checkDpt })}
                            {frActive && <p className="result-line" aria-live="polite">Menampilkan {dptFiltered.length} dari {summary.total}</p>}
                            <button type="button" onClick={bukaCabutMassal} className="btn btn-outline-danger btn-block" disabled={busy || removeLocked || dptFiltered.length === 0}
                                title={removeLocked ? 'Terkunci: pencabutan hanya bisa dilakukan Master' : undefined}>
                                {removeLocked ? <Lock size={16} aria-hidden="true" /> : <UserX size={16} aria-hidden="true" />} Cabut Massal Hasil Filter ({dptFiltered.length})
                            </button>
                        </div>

                        <div className="voter-list">
                            {dptList.length > 0 ? (
                                pagedR.length > 0 ? pagedR.map(p => {
                                    const info = pemilihInfo?.[p.uid];
                                    const voted = !!info?.telahMemilih;
                                    const locked = removeLocked || (voted && !isMaster);
                                    const lockReason = removeLocked ? 'Terkunci: pencabutan hanya bisa dilakukan Master' : 'Sudah memilih: tidak bisa dicabut oleh panitia';
                                    return (
                                        <div key={p.uid} className="voter-item in-dpt">
                                            <div className="voter-info-block">
                                                <p className="voter-name" title={p.nama}>{p.nama}</p>
                                                {voterMeta(p)}
                                                <p className="voter-email" title={p.email}>{p.email || 'Email kosong'}</p>
                                                <span className="badge-row">
                                                    {info && (voted
                                                        ? <Badge kind="ok"><CheckCircle2 size={12} aria-hidden="true" /> Sudah memilih{info.via ? ` (${info.via})` : ''}</Badge>
                                                        : <Badge kind="muted">Belum memilih</Badge>)}
                                                </span>
                                                <IssueBadges codes={issues[p.uid]} />
                                            </div>
                                            {locked ? (
                                                <button type="button" className="btn-action-icon danger" disabled title={lockReason} aria-label={`${lockReason} (${p.nama})`}><Lock size={18} aria-hidden="true" /></button>
                                            ) : (
                                                <button type="button" onClick={() => klikCabut(p)} className="btn-action-icon danger" disabled={busy} title="Cabut dari DPT" aria-label={`Cabut ${p.nama} dari DPT`}>
                                                    <UserX size={18} aria-hidden="true" />
                                                </button>
                                            )}
                                        </div>
                                    );
                                }) : <EmptyState message="Tidak ada pemilih DPT yang cocok dengan filter." />
                            ) : (
                                <EmptyState message="Daftar Pemilih Tetap (DPT) masih kosong." />
                            )}
                        </div>
                        <PaginationControls currentPage={pageR} totalPages={totalPagesR} onPageChange={(p) => setFr(prev => ({ ...prev, page: p }))} />
                    </div>
                </div>
                <div className="page-bottom-space"></div>
            </div>
        </div>
    );
};

export default PanitiaKelolaPemilih;
