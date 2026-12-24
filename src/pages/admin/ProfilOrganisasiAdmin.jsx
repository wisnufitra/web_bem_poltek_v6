// src/pages/admin/ProfilOrganisasiAdmin.jsx
// Pengelola PROFIL PUBLIK organisasi untuk admin tiap organisasi (HIMA/UKM/BEM/DPM/MM) dan Master.
// - Organisasi aktif: Master memilih bebas; admin hanya organisasi yang ia pegang (assignments / assignedEntityIds)
//   atau dokumen yang adminUID-nya = uid-nya (dokumen berid acak).
// - Simpan: validasi -> bersihkan (kontrak src/utils/orgProfile.ts) -> updateDoc HANYA kolom ORG_PROFILE_FIELDS yang berubah,
//   dalam kelompok (daftar besar satu per satu) karena Aturan Firestore dibatasi 1000 ekspresi per permintaan.
// - Nama, kategori, dan adminUID tidak pernah ditulis dari halaman ini (hak Master; ditolak juga oleh firestore.rules).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import {
    Building2, ExternalLink, Save, Loader2, Plus, Trophy, Target, FileText, Image as ImageIcon, Images, Phone, UserPlus, Tags, Network, RotateCcw, Sparkles, AlertTriangle, CheckCircle2, X,
} from 'lucide-react';
import { db, auth } from '../../firebase/firebaseConfig';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { notify, confirmAsync } from '../../utils/notify';
import { reportSnapshotError } from '../../utils/snapshotError';
import { resizeImageToFile, uploadToGoogleDrive } from '../../utils/driveUpload';
import { isFileSizeOk } from '../../utils/fileSizeLimit';
import { ORG_LIMITS, PRESTASI_TINGKAT, SOCIAL_KEYS, isKnownCategory, profileCompleteness, sanitizeOrgProfile } from '../../utils/orgProfile';
import {
    MISSING_LABEL, SECTION_OF, SECTION_OF_ERROR, addTags, changedFields, docToForm, fieldErrors, moveItem, newPrestasi, newProgram, planWrites,
} from '../../utils/orgProfileForm';
import InlineCss from '../../components/common/InlineCss';
import { CSS_STYLES } from './ProfilOrganisasiAdmin.styles';
import { Field, ImageField, IconBtn, RowTools, Section } from './ProfilOrganisasiAdmin.parts';

const LABEL_SOSIAL = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn', facebook: 'Facebook', x: 'X (Twitter)', website: 'Situs web' };
const HINT_SOSIAL = { instagram: '@namaakun atau tautan profil', tiktok: '@namaakun atau tautan', youtube: '@namakanal atau tautan', linkedin: 'nama halaman atau tautan', facebook: 'nama halaman atau tautan', x: '@namaakun atau tautan', website: 'contoh: himaelins.id' };
const ID_INVALID = new Set(['master', 'panitia_voting']);
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024; // berkas asli terlalu besar membebani kanvas peramban; hasil kompresi tetap dibatasi MAX_UPLOAD_SIZE_BYTES

const formatWaktu = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
};
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const optionLabel = (o) => `${o.nama}${o.kategori ? ` (${o.kategori})` : ''}${o.exists ? '' : ' - belum dibuat'}`;

const ProfilOrganisasiAdmin = () => {
    const navigate = useNavigate();
    const { profil, activeRole } = useAdmin();
    const isMaster = profil?.role_global === 'master';
    const uid = auth.currentUser ? auth.currentUser.uid : '';
    const nowYear = new Date().getFullYear();

    const [options, setOptions] = useState([]);
    const [optsState, setOptsState] = useState('loading'); // loading | ok | error
    const [optsTick, setOptsTick] = useState(0);
    const [orgId, setOrgId] = useState('');
    const [loadState, setLoadState] = useState('idle'); // idle | loading | ready | missing | error
    const [loadTick, setLoadTick] = useState(0);
    const [orgDoc, setOrgDoc] = useState(null);
    const [form, setForm] = useState(() => docToForm(null));
    const [base, setBase] = useState(() => docToForm(null));
    const [errors, setErrors] = useState({});
    const [open, setOpen] = useState({ identitas: true, tentang: true });
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(0);
    const [tagDraft, setTagDraft] = useState('');
    const [urlDraft, setUrlDraft] = useState('');
    const [urlDraftErr, setUrlDraftErr] = useState('');

    // ---- organisasi yang boleh dipilih ----
    const candidateKey = useMemo(() => {
        const ids = [activeRole?.entity_id, ...((profil?.assignments || []).map((a) => a && a.entity_id)), ...(profil?.assignedEntityIds || [])]
            .filter((id) => typeof id === 'string' && id && !ID_INVALID.has(id) && !id.startsWith('poster_'));
        return Array.from(new Set(ids)).join('|');
    }, [activeRole, profil]);

    useEffect(() => {
        if (!profil) return undefined;
        let off = false;
        setOptsState('loading');
        (async () => {
            try {
                let list = [];
                if (isMaster) {
                    const snap = await getDocs(collection(db, 'organisasi'));
                    list = snap.docs.map((d) => ({ id: d.id, nama: String(d.data().nama || d.id), kategori: String(d.data().kategori || ''), exists: true }))
                        .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
                } else {
                    const ids = candidateKey ? candidateKey.split('|') : [];
                    const namaJabatan = {};
                    (profil.assignments || []).forEach((a) => { if (a && a.entity_id && a.entity_name) namaJabatan[a.entity_id] = a.entity_name; });
                    const found = new Map();
                    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'organisasi', id)).catch(() => null)));
                    snaps.forEach((s, i) => {
                        const id = ids[i];
                        found.set(id, s && s.exists()
                            ? { id, nama: String(s.data().nama || id), kategori: String(s.data().kategori || ''), exists: true }
                            : { id, nama: namaJabatan[id] || id, kategori: '', exists: false });
                    });
                    if (uid) {
                        const q = await getDocs(query(collection(db, 'organisasi'), where('adminUID', '==', uid)));
                        q.docs.forEach((d) => found.set(d.id, { id: d.id, nama: String(d.data().nama || d.id), kategori: String(d.data().kategori || ''), exists: true }));
                    }
                    list = Array.from(found.values());
                }
                if (!off) { setOptions(list); setOptsState('ok'); }
            } catch (err) {
                if (!off) { reportSnapshotError(err, 'pages/admin/ProfilOrganisasiAdmin'); setOptsState('error'); }
            }
        })();
        return () => { off = true; };
    }, [profil, isMaster, uid, candidateKey, optsTick]);

    // ---- perubahan belum disimpan ----
    const dirty = useMemo(() => Object.keys(changedFields(base, form, nowYear)).length > 0, [base, form, nowYear]);
    const dirtyRef = useRef(false);
    dirtyRef.current = dirty;

    // Pilihan awal: organisasi dari jabatan aktif bila boleh dipilih, selain itu yang pertama. Berpindah jabatan di sidebar ikut berpindah (bila tak ada perubahan).
    const preferred = activeRole?.entity_id;
    const prevPreferred = useRef(preferred);
    useEffect(() => {
        if (optsState !== 'ok') return;
        setOrgId((cur) => {
            if (cur && options.some((o) => o.id === cur)) return cur;
            const pref = options.find((o) => o.id === preferred);
            return (pref || options[0] || {}).id || '';
        });
    }, [optsState, options, preferred]);
    useEffect(() => {
        if (prevPreferred.current === preferred) return;
        prevPreferred.current = preferred;
        if (optsState === 'ok' && !dirtyRef.current && options.some((o) => o.id === preferred)) setOrgId(preferred);
    }, [preferred, optsState, options]);

    // ---- muat dokumen organisasi terpilih (satu pembacaan) ----
    useEffect(() => {
        if (!orgId) { setLoadState('idle'); return undefined; }
        let off = false;
        setLoadState('loading');
        setErrors({});
        getDoc(doc(db, 'organisasi', orgId)).then((snap) => {
            if (off) return;
            if (!snap.exists()) { setOrgDoc(null); setLoadState('missing'); return; }
            const data = snap.data();
            const f = docToForm(data);
            setOrgDoc({ id: snap.id, ...data });
            setForm(f);
            setBase(f);
            setLoadState('ready');
        }).catch((err) => {
            if (off) return;
            reportSnapshotError(err, 'pages/admin/ProfilOrganisasiAdmin');
            setLoadState('error');
        });
        return () => { off = true; };
    }, [orgId, loadTick]);

    // ---- peringatan sebelum meninggalkan halaman bila ada perubahan ----
    useEffect(() => {
        if (!dirty) return undefined;
        const onBefore = (e) => { e.preventDefault(); e.returnValue = ''; };
        const onClick = async (e) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
            let url;
            try { url = new URL(a.href, window.location.href); } catch (err) { return; }
            if (url.origin !== window.location.origin) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search) return;
            e.preventDefault();
            e.stopPropagation();
            const ok = await confirmAsync('Ada perubahan profil yang belum disimpan. Tinggalkan halaman ini dan buang perubahan?', { danger: true, confirmLabel: 'Tinggalkan', cancelLabel: 'Tetap di sini' });
            if (ok) { dirtyRef.current = false; navigate(`${url.pathname}${url.search}${url.hash}`); }
        };
        window.addEventListener('beforeunload', onBefore);
        document.addEventListener('click', onClick, true);
        return () => { window.removeEventListener('beforeunload', onBefore); document.removeEventListener('click', onClick, true); };
    }, [dirty, navigate]);

    const requestOrgChange = async (nextId) => {
        if (!nextId || nextId === orgId) return;
        if (dirtyRef.current && !(await confirmAsync('Perubahan pada organisasi ini belum disimpan dan akan hilang bila Anda berpindah. Lanjutkan berpindah?', { danger: true, confirmLabel: 'Ya, pindah' }))) return;
        setOrgId(nextId);
    };

    // ---- bantu ----
    const setField = useCallback((name, value) => setForm((f) => ({ ...f, [name]: value })), []);
    const setNested = (name, key, value) => setForm((f) => ({ ...f, [name]: { ...f[name], [key]: value } }));
    const patchItem = (name, index, patch) => setForm((f) => ({ ...f, [name]: f[name].map((it, i) => (i === index ? { ...it, ...patch } : it)) }));
    const moveIn = (name) => (index, dir) => setForm((f) => ({ ...f, [name]: moveItem(f[name], index, dir) }));
    const removeFrom = (name) => (index) => setForm((f) => ({ ...f, [name]: f[name].filter((_, i) => i !== index) }));
    const toggleSection = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));
    const err = (k) => errors[k];

    const jumpTo = (sectionId) => {
        setOpen((o) => ({ ...o, [sectionId]: true }));
        window.setTimeout(() => {
            const el = document.getElementById(`po-sec-${sectionId}`);
            if (!el) return;
            el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
            const first = el.querySelector('input:not([type=file]):not([type=checkbox]), textarea, select');
            if (first) first.focus({ preventScroll: true });
        }, 60);
    };

    const namaOrg = (orgDoc && orgDoc.nama) || (options.find((o) => o.id === orgId) || {}).nama || orgId;

    // ---- unggah gambar ----
    const uploadImage = async (file, kind) => {
        if (!file) return '';
        if (!/^image\//.test(file.type || '')) { notify('Pilih berkas gambar (JPG, PNG, atau WebP).', 'error'); return ''; }
        if (file.size > MAX_ORIGINAL_BYTES) { notify('Gambar terlalu besar (maksimal 25 MB). Pilih gambar yang lebih kecil.', 'error'); return ''; }
        setUploading((n) => n + 1);
        try {
            const resized = await resizeImageToFile(file, kind === 'logo' ? 400 : kind === 'banner' ? 1600 : 1280, 0.85, kind === 'logo' ? 'image/png' : 'image/jpeg');
            if (!isFileSizeOk(resized)) { notify('Ukuran gambar setelah dikompres masih melebihi 10 MB. Pilih gambar lain.', 'error'); return ''; }
            const folder = kind === 'logo' ? 'Logo_Organisasi' : kind === 'banner' ? 'Banner_Organisasi' : 'Galeri_Organisasi';
            const url = await uploadToGoogleDrive(resized, [folder, namaOrg || orgId || 'organisasi'], true);
            return typeof url === 'string' ? url : '';
        } catch (e) {
            console.error('Unggah gambar profil organisasi gagal:', e);
            notify(typeof e === 'string' ? e : 'Gagal mengunggah gambar. Periksa koneksi lalu coba lagi.', 'error');
            return '';
        } finally {
            setUploading((n) => n - 1);
        }
    };
    const onSingleFile = async (file, kind) => {
        const url = await uploadImage(file, kind);
        if (url) { setField(kind, url); notify('Gambar terunggah. Tekan Simpan untuk menerapkannya.', 'info'); }
    };
    const onGalleryFiles = async (files) => {
        const list = Array.from(files || []);
        if (!list.length) return;
        const room = ORG_LIMITS.galeri - form.galeriFoto.length;
        if (room <= 0) { notify(`Galeri sudah penuh (maksimal ${ORG_LIMITS.galeri} foto).`, 'warning'); return; }
        if (list.length > room) notify(`Hanya ${room} foto pertama yang diunggah (batas galeri ${ORG_LIMITS.galeri}).`, 'warning');
        // Berurutan (bukan serentak) supaya gerbang unggah Google Apps Script tidak kewalahan; yang gagal dilewati dan dilaporkan satu per satu.
        const urls = [];
        for (const f of list.slice(0, room)) {
            const u = await uploadImage(f, 'galeri');
            if (u) urls.push(u);
        }
        if (urls.length) {
            setForm((f) => ({ ...f, galeriFoto: [...f.galeriFoto, ...urls].slice(0, ORG_LIMITS.galeri) }));
            notify(`${urls.length} foto terunggah. Tekan Simpan untuk menerapkannya.`, 'info');
        }
    };
    const addGalleryUrl = () => {
        const u = urlDraft.trim();
        if (!/^https?:\/\//i.test(u)) { setUrlDraftErr('Tautan harus diawali http:// atau https://.'); return; }
        if (u.length > ORG_LIMITS.banner) { setUrlDraftErr(`Tautan terlalu panjang (maksimal ${ORG_LIMITS.banner} karakter).`); return; }
        if (form.galeriFoto.length >= ORG_LIMITS.galeri) { setUrlDraftErr(`Galeri sudah penuh (maksimal ${ORG_LIMITS.galeri} foto).`); return; }
        setUrlDraftErr('');
        setUrlDraft('');
        setForm((f) => ({ ...f, galeriFoto: [...f.galeriFoto, u] }));
    };
    const addTagNow = () => {
        if (!tagDraft.trim()) return;
        setForm((f) => ({ ...f, tags: addTags(f.tags, tagDraft) }));
        setTagDraft('');
    };

    // ---- simpan ----
    const handleSave = async () => {
        if (!dirty || saving || uploading > 0 || !orgId || loadState !== 'ready') return;
        const errs = fieldErrors(form, nowYear);
        setErrors(errs);
        const keys = Object.keys(errs);
        if (keys.length) {
            const secs = Array.from(new Set(keys.map(SECTION_OF_ERROR)));
            setOpen((o) => { const n = { ...o }; secs.forEach((s) => { n[s] = true; }); return n; });
            notify(`Ada ${keys.length} isian yang perlu diperbaiki sebelum disimpan.`, 'error');
            window.setTimeout(() => {
                const bad = document.querySelector('.po-page [aria-invalid="true"], .po-page [data-invalid="true"]');
                if (bad) bad.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
            }, 80);
            return;
        }
        const plan = planWrites(base, form, nowYear);
        if (!plan.length) return;
        setSaving(true);
        const ref = doc(db, 'organisasi', orgId);
        const stamp = new Date().toISOString();
        const oleh = String(profil?.namaTampilan || (auth.currentUser && auth.currentUser.email) || 'Admin').slice(0, ORG_LIMITS.pembinaNama);
        const cleanForm = docToForm({ ...sanitizeOrgProfile(form, nowYear), sosmed: '' });
        const done = [];
        try {
            for (const w of plan) {
                // Hanya kolom profil + meta; nama, kategori, adminUID tidak pernah disertakan.
                await updateDoc(ref, { ...w.data, profilDiperbaruiPada: stamp, profilDiperbaruiOleh: oleh });
                done.push(...w.fields);
                setBase((b) => { const n = { ...b }; w.fields.forEach((f) => { n[f] = f === 'sosmed' ? '' : cleanForm[f]; }); return n; });
                setForm((f) => { const n = { ...f }; w.fields.forEach((fld) => { n[fld] = fld === 'sosmed' ? '' : cleanForm[fld]; }); return n; });
            }
            setOrgDoc((d) => (d ? { ...d, profilDiperbaruiPada: stamp, profilDiperbaruiOleh: oleh } : d));
            setErrors({});
            await logActivity(`Memperbarui profil organisasi "${namaOrg}" (${done.join(', ')})`);
            notify('Profil organisasi tersimpan.', 'success');
        } catch (e) {
            console.error('Simpan profil organisasi gagal:', e);
            const code = e && e.code;
            let msg;
            if (code === 'permission-denied') msg = 'Penyimpanan ditolak. Pastikan jabatan Anda tercatat di organisasi ini (hubungi Master bila belum) dan isian tidak melebihi batas panjang.';
            else if (code === 'not-found') msg = 'Dokumen organisasi tidak ditemukan; mungkin sudah dihapus Master. Muat ulang halaman.';
            else if (code === 'unavailable' || code === 'deadline-exceeded') msg = 'Koneksi ke server bermasalah. Periksa internet Anda lalu tekan Simpan lagi.';
            else if (code === 'unauthenticated') msg = 'Sesi Anda berakhir. Silakan login kembali.';
            else msg = 'Gagal menyimpan profil organisasi. Coba lagi.';
            if (done.length) msg += ` Sebagian sudah tersimpan (${done.join(', ')}).`;
            notify(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!dirty || saving) return;
        if (!(await confirmAsync('Buang semua perubahan yang belum disimpan dan kembali ke isi terakhir yang tersimpan?', { danger: true, confirmLabel: 'Ya, buang' }))) return;
        setForm(base);
        setErrors({});
    };

    // ---- turunan tampilan ----
    const clean = useMemo(() => sanitizeOrgProfile(form, nowYear), [form, nowYear]);
    const comp = useMemo(() => profileCompleteness(clean), [clean]);
    const errCountOf = (sec) => Object.keys(errors).filter((k) => SECTION_OF_ERROR(k) === sec).length;
    const bemAccess = isMaster || activeRole?.entity_id === 'bem_pusat';
    const kategori = (orgDoc && orgDoc.kategori) || (options.find((o) => o.id === orgId) || {}).kategori || '';
    const diperbarui = orgDoc && orgDoc.profilDiperbaruiPada ? formatWaktu(orgDoc.profilDiperbaruiPada) : '';

    // ---- keadaan non-formulir ----
    let body = null;
    if (!profil || optsState === 'loading') {
        body = <div className="po-center" role="status"><Loader2 className="po-spin" size={28} aria-hidden="true" /><p>Memuat organisasi Anda...</p></div>;
    } else if (optsState === 'error') {
        body = (
            <div className="po-note" data-tone="bad" role="alert">
                Daftar organisasi gagal dimuat. Periksa koneksi lalu coba lagi.
                <div className="po-actions"><button type="button" className="po-btn" onClick={() => setOptsTick((n) => n + 1)}><RotateCcw size={16} aria-hidden="true" /> Coba lagi</button></div>
            </div>
        );
    } else if (options.length === 0) {
        body = <div className="po-note" data-tone="warn" role="status">Anda belum memegang jabatan di organisasi mana pun, dan tidak ada dokumen organisasi yang menunjuk Anda sebagai admin. Hubungi Master bila ini keliru.</div>;
    }

    const showForm = !body && loadState === 'ready';

    return (
        <div className="po-page">
            <InlineCss css={CSS_STYLES} />
            <header className="po-head">
                <div className="po-head-top">
                    {showForm && form.logo ? <img className="po-logo" src={form.logo} alt="" referrerPolicy="no-referrer" /> : <span className="po-logo-ph" aria-hidden="true"><Building2 size={28} /></span>}
                    <div className="po-title-wrap">
                        <h1 className="po-title">{orgId ? namaOrg : 'Profil Organisasi'}</h1>
                        <p className="po-sub">{orgId ? 'Kelola tampilan profil publik organisasi Anda.' : 'Kelola tampilan profil publik organisasi.'}</p>
                        {kategori && <span className="po-badge" data-cat={isKnownCategory(kategori) ? kategori : undefined}>{kategori}</span>}
                    </div>
                </div>

                {options.length > 0 && (isMaster || options.length > 1) && (
                    <div className="po-picker">
                        <div className="po-field" style={{ marginTop: 0 }}>
                            <div className="po-label-row"><label className="po-label" htmlFor="po-org-select">{isMaster ? 'Pilih organisasi (Master)' : 'Organisasi yang Anda kelola'}</label></div>
                            <select id="po-org-select" className="po-input" value={orgId} onChange={(e) => requestOrgChange(e.target.value)} disabled={saving}>
                                {options.map((o) => <option key={o.id} value={o.id}>{optionLabel(o)}</option>)}
                            </select>
                        </div>
                    </div>
                )}

                {showForm && (
                    <>
                        <div className="po-meter">
                            <div className="po-meter-row"><span>Kelengkapan profil</span><span>{comp.percent}% ({comp.filled}/{comp.total})</span></div>
                            <div className="po-bar" role="progressbar" aria-label="Kelengkapan profil" aria-valuemin={0} aria-valuemax={100} aria-valuenow={comp.percent}>
                                <div className="po-bar-fill" data-low={comp.percent < 60 ? 'true' : 'false'} style={{ width: `${comp.percent}%` }} />
                            </div>
                            {comp.missing.length > 0 ? (
                                <>
                                    <p className="po-miss-title">Belum diisi (ketuk untuk menuju bagiannya):</p>
                                    <ul className="po-miss-list">
                                        {comp.missing.map((k) => (
                                            <li key={k}><button type="button" className="po-miss" onClick={() => jumpTo(SECTION_OF[k] || 'tentang')}>{MISSING_LABEL[k] || k}</button></li>
                                        ))}
                                    </ul>
                                </>
                            ) : <p className="po-done"><CheckCircle2 size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Profil sudah lengkap. Terima kasih!</p>}
                        </div>
                        <div className="po-actions">
                            <a className="po-btn" href={`/organisasi/${encodeURIComponent(orgId)}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" /> Lihat Halaman Publik</a>
                        </div>
                        {diperbarui && <p className="po-sub" style={{ marginTop: 10 }}>Terakhir diperbarui {diperbarui}{orgDoc.profilDiperbaruiOleh ? ` oleh ${orgDoc.profilDiperbaruiOleh}` : ''}.</p>}
                    </>
                )}
            </header>

            {body}

            {!body && loadState === 'loading' && <div className="po-center" role="status"><Loader2 className="po-spin" size={28} aria-hidden="true" /><p>Memuat profil...</p></div>}
            {!body && loadState === 'error' && (
                <div className="po-note" data-tone="bad" role="alert">
                    Profil organisasi gagal dimuat. Periksa koneksi lalu coba lagi.
                    <div className="po-actions"><button type="button" className="po-btn" onClick={() => setLoadTick((n) => n + 1)}><RotateCcw size={16} aria-hidden="true" /> Coba lagi</button></div>
                </div>
            )}
            {!body && loadState === 'missing' && (
                isMaster ? (
                    <div className="po-note" data-tone="warn" role="status">
                        Dokumen profil untuk organisasi ini belum ada. Buat dulu lewat <Link to="/admin/organisasi">Kelola Organisasi</Link> (tombol &quot;Seed dari Metadata&quot; atau &quot;Tambah Organisasi&quot;).
                    </div>
                ) : (
                    <div className="po-note" data-tone="warn" role="status">
                        Profil organisasi ini belum dibuat Master; hubungi Master agar dokumen organisasinya dibuat. Setelah itu Anda bisa mengisinya di halaman ini.
                    </div>
                )
            )}

            {showForm && (
                <fieldset className="po-fieldset" disabled={saving}>
                    <legend className="po-sr">Formulir profil organisasi</legend>

                    <Section id="identitas" icon={<ImageIcon size={20} />} title="Identitas visual" open={!!open.identitas} onToggle={toggleSection} errorCount={errCountOf('identitas')}
                        hint="Logo tampil di kartu direktori dan kepala profil; banner menjadi gambar lebar di bagian atas halaman publik.">
                        <ImageField label="Logo" shape="logo" value={form.logo} error={err('logo')} busy={uploading > 0} onUrl={(v) => setField('logo', v)} onFile={(f) => onSingleFile(f, 'logo')} hint="Disarankan persegi, latar transparan atau polos." />
                        <ImageField label="Banner" shape="banner" value={form.banner} error={err('banner')} busy={uploading > 0} onUrl={(v) => setField('banner', v)} onFile={(f) => onSingleFile(f, 'banner')} hint="Disarankan lebar (sekitar 1600 x 600 piksel)." />
                    </Section>

                    <Section id="tentang" icon={<FileText size={20} />} title="Tentang" open={!!open.tentang} onToggle={toggleSection} errorCount={errCountOf('tentang')}>
                        <div className="po-grid">
                            <Field label="Tagline" max={ORG_LIMITS.tagline} value={form.tagline} hint="Satu kalimat pendek yang menggambarkan organisasi." wide>
                                {(p) => <input {...p} type="text" value={form.tagline} onChange={(e) => setField('tagline', e.target.value)} />}
                            </Field>
                            <Field label="Deskripsi singkat" max={ORG_LIMITS.deskripsi} value={form.deskripsi} error={err('deskripsi')} hint="Tampil di kartu direktori dan hasil pencarian." wide>
                                {(p) => <textarea {...p} rows={3} value={form.deskripsi} onChange={(e) => setField('deskripsi', e.target.value)} />}
                            </Field>
                            <Field label="Tentang organisasi (panjang)" max={ORG_LIMITS.tentang} value={form.tentang} error={err('tentang')} hint="Sejarah, kegiatan, dan siapa yang cocok bergabung. Minimal 80 karakter agar dihitung lengkap." wide>
                                {(p) => <textarea {...p} rows={8} value={form.tentang} onChange={(e) => setField('tentang', e.target.value)} />}
                            </Field>
                            <Field label="Tahun berdiri" error={err('tahunBerdiri')}>
                                {(p) => <input {...p} type="text" inputMode="numeric" maxLength={4} placeholder="contoh: 2015" value={form.tahunBerdiri} onChange={(e) => setField('tahunBerdiri', e.target.value.replace(/\D/g, '').slice(0, 4))} />}
                            </Field>
                            <Field label="Pembina / dosen pembina" max={ORG_LIMITS.pembinaNama} value={form.pembinaNama}>
                                {(p) => <input {...p} type="text" value={form.pembinaNama} onChange={(e) => setField('pembinaNama', e.target.value)} />}
                            </Field>
                        </div>
                    </Section>

                    <Section id="visi" icon={<Target size={20} />} title="Visi dan Misi" count={`${form.misi.length}/${ORG_LIMITS.misi} misi`} open={!!open.visi} onToggle={toggleSection}>
                        <Field label="Visi" max={ORG_LIMITS.visi} value={form.visi}>
                            {(p) => <textarea {...p} rows={3} value={form.visi} onChange={(e) => setField('visi', e.target.value)} />}
                        </Field>
                        <ol className="po-list" aria-label="Daftar misi">
                            {form.misi.map((m, i) => (
                                <li className="po-item" key={`misi-${i}`}>
                                    <div className="po-item-head"><span className="po-item-no">Misi {i + 1}</span><RowTools index={i} total={form.misi.length} onMove={moveIn('misi')} onRemove={removeFrom('misi')} what="misi" /></div>
                                    <textarea className="po-input" rows={2} maxLength={ORG_LIMITS.misiItem} aria-label={`Isi misi ${i + 1}`} value={m}
                                        onChange={(e) => setForm((f) => ({ ...f, misi: f.misi.map((x, j) => (j === i ? e.target.value : x)) }))} />
                                </li>
                            ))}
                        </ol>
                        <button type="button" className="po-btn po-add" disabled={form.misi.length >= ORG_LIMITS.misi} onClick={() => setForm((f) => ({ ...f, misi: [...f.misi, ''] }))}><Plus size={16} aria-hidden="true" /> Tambah misi</button>
                    </Section>

                    <Section id="program" icon={<Sparkles size={20} />} title="Program Unggulan" count={`${form.programUnggulan.length}/${ORG_LIMITS.programUnggulan}`} open={!!open.program} onToggle={toggleSection}
                        errorCount={errCountOf('program')} hint="Kartu program andalan yang tampil di profil publik. Butir tanpa judul dibuang saat disimpan.">
                        <ol className="po-list" aria-label="Daftar program unggulan">
                            {form.programUnggulan.map((p, i) => (
                                <li className="po-item" key={p._k} data-invalid={err(`programUnggulan.${i}`) ? 'true' : undefined}>
                                    <div className="po-item-head"><span className="po-item-no">Program {i + 1}</span><RowTools index={i} total={form.programUnggulan.length} onMove={moveIn('programUnggulan')} onRemove={removeFrom('programUnggulan')} what="program" /></div>
                                    <Field label="Judul" max={ORG_LIMITS.programJudul} value={p.judul} error={err(`programUnggulan.${i}`)}>
                                        {(pp) => <input {...pp} type="text" value={p.judul} onChange={(e) => patchItem('programUnggulan', i, { judul: e.target.value })} />}
                                    </Field>
                                    <Field label="Deskripsi" max={ORG_LIMITS.programDeskripsi} value={p.deskripsi}>
                                        {(pp) => <textarea {...pp} rows={3} value={p.deskripsi} onChange={(e) => patchItem('programUnggulan', i, { deskripsi: e.target.value })} />}
                                    </Field>
                                </li>
                            ))}
                        </ol>
                        <button type="button" className="po-btn po-add" disabled={form.programUnggulan.length >= ORG_LIMITS.programUnggulan} onClick={() => setForm((f) => ({ ...f, programUnggulan: [...f.programUnggulan, newProgram()] }))}><Plus size={16} aria-hidden="true" /> Tambah program</button>
                    </Section>

                    <Section id="prestasi" icon={<Trophy size={20} />} title="Prestasi" count={`${form.prestasi.length}/${ORG_LIMITS.prestasi}`} open={!!open.prestasi} onToggle={toggleSection} errorCount={errCountOf('prestasi')}>
                        <ol className="po-list" aria-label="Daftar prestasi">
                            {form.prestasi.map((p, i) => (
                                <li className="po-item" key={p._k} data-invalid={err(`prestasi.${i}`) ? 'true' : undefined}>
                                    <div className="po-item-head"><span className="po-item-no">Prestasi {i + 1}</span><RowTools index={i} total={form.prestasi.length} onMove={moveIn('prestasi')} onRemove={removeFrom('prestasi')} what="prestasi" /></div>
                                    <div className="po-grid">
                                        <Field label="Judul prestasi" max={ORG_LIMITS.prestasiJudul} value={p.judul} error={err(`prestasi.${i}`)} wide>
                                            {(pp) => <input {...pp} type="text" value={p.judul} onChange={(e) => patchItem('prestasi', i, { judul: e.target.value })} />}
                                        </Field>
                                        <Field label="Tahun">
                                            {(pp) => <input {...pp} type="text" inputMode="numeric" maxLength={4} placeholder="2025" value={p.tahun} onChange={(e) => patchItem('prestasi', i, { tahun: e.target.value.replace(/\D/g, '').slice(0, 4) })} />}
                                        </Field>
                                        <Field label="Tingkat">
                                            {(pp) => (
                                                <select {...pp} value={p.tingkat} onChange={(e) => patchItem('prestasi', i, { tingkat: e.target.value })}>
                                                    <option value="">Pilih tingkat</option>
                                                    {PRESTASI_TINGKAT.map((t) => <option key={t} value={t}>{t}</option>)}
                                                </select>
                                            )}
                                        </Field>
                                        <Field label="Keterangan" max={ORG_LIMITS.prestasiDeskripsi} value={p.deskripsi} wide>
                                            {(pp) => <textarea {...pp} rows={2} value={p.deskripsi} onChange={(e) => patchItem('prestasi', i, { deskripsi: e.target.value })} />}
                                        </Field>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <button type="button" className="po-btn po-add" disabled={form.prestasi.length >= ORG_LIMITS.prestasi} onClick={() => setForm((f) => ({ ...f, prestasi: [...f.prestasi, newPrestasi()] }))}><Plus size={16} aria-hidden="true" /> Tambah prestasi</button>
                    </Section>

                    <Section id="kontak" icon={<Phone size={20} />} title="Kontak dan Media Sosial" open={!!open.kontak} onToggle={toggleSection} errorCount={errCountOf('kontak')}>
                        <div className="po-grid">
                            <Field label="E-mail" max={ORG_LIMITS.email} value={form.email} error={err('email')}>
                                {(p) => <input {...p} type="email" inputMode="email" autoComplete="off" placeholder="sekretariat@contoh.ac.id" value={form.email} onChange={(e) => setField('email', e.target.value)} />}
                            </Field>
                            <Field label="WhatsApp" error={err('whatsapp')} hint="Tulis dengan kode negara atau awali 0, contoh 0812xxxxxxx.">
                                {(p) => <input {...p} type="tel" inputMode="tel" autoComplete="off" maxLength={ORG_LIMITS.whatsapp + 8} placeholder="081234567890" value={form.whatsapp} onChange={(e) => setField('whatsapp', e.target.value)} />}
                            </Field>
                            <Field label="Alamat sekretariat" max={ORG_LIMITS.alamat} value={form.alamat} wide>
                                {(p) => <textarea {...p} rows={2} value={form.alamat} onChange={(e) => setField('alamat', e.target.value)} />}
                            </Field>
                            <Field label="Jadwal kegiatan" max={ORG_LIMITS.jadwalKegiatan} value={form.jadwalKegiatan} wide hint="Contoh: Rapat rutin setiap Jumat 16.00 di Ruang Organisasi.">
                                {(p) => <input {...p} type="text" value={form.jadwalKegiatan} onChange={(e) => setField('jadwalKegiatan', e.target.value)} />}
                            </Field>
                            {SOCIAL_KEYS.map((k) => (
                                <Field key={k} label={LABEL_SOSIAL[k]} max={ORG_LIMITS.sosialItem} value={form.sosial[k]} hint={HINT_SOSIAL[k]}>
                                    {(p) => <input {...p} type="text" autoComplete="off" value={form.sosial[k]} onChange={(e) => setNested('sosial', k, e.target.value)} />}
                                </Field>
                            ))}
                        </div>
                        {form.kontak && !form.email && !form.whatsapp && (
                            <p className="po-note" data-tone="warn">Kontak lama yang tersimpan: <strong>{form.kontak}</strong>. Salin ke kolom e-mail atau WhatsApp di atas agar tampil rapi di profil publik.</p>
                        )}
                    </Section>

                    <Section id="rekrutmen" icon={<UserPlus size={20} />} title="Pendaftaran Anggota" count={form.rekrutmen.buka ? 'Dibuka' : 'Ditutup'} open={!!open.rekrutmen} onToggle={toggleSection} errorCount={errCountOf('rekrutmen')}
                        hint="Bila dibuka, profil publik menampilkan tombol pendaftaran sampai batas tanggal.">
                        <label className="po-switch">
                            <input type="checkbox" role="switch" checked={form.rekrutmen.buka} onChange={(e) => setNested('rekrutmen', 'buka', e.target.checked)} />
                            <span className="po-track" aria-hidden="true" />
                            <span>{form.rekrutmen.buka ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}</span>
                        </label>
                        {err('rekrutmen') && <p className="po-error" role="alert">{err('rekrutmen')}</p>}
                        <div className="po-grid">
                            <Field label="Judul" max={ORG_LIMITS.rekrutmenJudul} value={form.rekrutmen.judul} wide>
                                {(p) => <input {...p} type="text" placeholder="Open Recruitment 2026" value={form.rekrutmen.judul} onChange={(e) => setNested('rekrutmen', 'judul', e.target.value)} />}
                            </Field>
                            <Field label="Keterangan" max={ORG_LIMITS.rekrutmenDeskripsi} value={form.rekrutmen.deskripsi} wide>
                                {(p) => <textarea {...p} rows={3} value={form.rekrutmen.deskripsi} onChange={(e) => setNested('rekrutmen', 'deskripsi', e.target.value)} />}
                            </Field>
                            <Field label="Tautan formulir" error={err('rekrutmen.tautan')} hint="Harus diawali https://">
                                {(p) => <input {...p} type="url" inputMode="url" maxLength={ORG_LIMITS.rekrutmenTautan} placeholder="https://forms.gle/..." value={form.rekrutmen.tautan} onChange={(e) => setNested('rekrutmen', 'tautan', e.target.value)} />}
                            </Field>
                            <Field label="Batas pendaftaran" hint="Kosongkan bila tanpa batas tanggal.">
                                {(p) => <input {...p} type="date" value={form.rekrutmen.batas} onChange={(e) => setNested('rekrutmen', 'batas', e.target.value)} />}
                            </Field>
                        </div>
                    </Section>

                    <Section id="tags" icon={<Tags size={20} />} title="Tag" count={`${form.tags.length}/${ORG_LIMITS.tags}`} open={!!open.tags} onToggle={toggleSection}
                        hint="Kata kunci pendek untuk pencarian di direktori (huruf kecil, maksimal 24 karakter per tag).">
                        <Field label="Tambah tag" hint="Ketik lalu tekan Enter atau koma.">
                            {(p) => (
                                <div className="po-row">
                                    <input {...p} type="text" maxLength={ORG_LIMITS.tagItem} value={tagDraft} disabled={form.tags.length >= ORG_LIMITS.tags}
                                        onChange={(e) => { const v = e.target.value; if (v.includes(',')) { setForm((f) => ({ ...f, tags: addTags(f.tags, v) })); setTagDraft(''); } else setTagDraft(v); }}
                                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTagNow(); } }} />
                                    <button type="button" className="po-btn" onClick={addTagNow} disabled={!tagDraft.trim() || form.tags.length >= ORG_LIMITS.tags}><Plus size={16} aria-hidden="true" /> Tambah</button>
                                </div>
                            )}
                        </Field>
                        {form.tags.length > 0 && (
                            <ul className="po-chips" aria-label="Daftar tag">
                                {form.tags.map((t, i) => (
                                    <li className="po-chip" key={`${t}-${i}`}>
                                        <span className="po-chip-txt">{t}</span>
                                        <button type="button" className="po-chip-x" aria-label={`Hapus tag ${t}`} onClick={() => removeFrom('tags')(i)}><X size={16} aria-hidden="true" /></button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    <Section id="galeri" icon={<Images size={20} />} title="Galeri Foto" count={`${form.galeriFoto.length}/${ORG_LIMITS.galeri}`} open={!!open.galeri} onToggle={toggleSection}
                        hint="Foto kegiatan. Urutan di sini = urutan di profil publik.">
                        <div className="po-actions">
                            <label className="po-btn" style={{ position: 'relative' }}>
                                {uploading > 0 ? <Loader2 size={18} className="po-spin" aria-hidden="true" /> : <Images size={18} aria-hidden="true" />}
                                {uploading > 0 ? 'Mengunggah...' : 'Unggah foto (bisa banyak)'}
                                <input className="po-file" type="file" accept="image/*" multiple disabled={uploading > 0 || form.galeriFoto.length >= ORG_LIMITS.galeri} aria-label="Unggah foto galeri"
                                    onChange={(e) => { const files = e.target.files; const arr = files ? Array.from(files) : []; e.target.value = ''; onGalleryFiles(arr); }} />
                            </label>
                        </div>
                        <Field label="atau tempel tautan foto" error={urlDraftErr}>
                            {(p) => (
                                <div className="po-row">
                                    <input {...p} type="url" inputMode="url" maxLength={ORG_LIMITS.banner} placeholder="https://..." value={urlDraft} aria-invalid={urlDraftErr ? 'true' : undefined}
                                        onChange={(e) => { setUrlDraft(e.target.value); setUrlDraftErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addGalleryUrl(); } }} />
                                    <button type="button" className="po-btn" onClick={addGalleryUrl} disabled={!urlDraft.trim()}><Plus size={16} aria-hidden="true" /> Tambah</button>
                                </div>
                            )}
                        </Field>
                        {form.galeriFoto.length === 0 ? <p className="po-help">Belum ada foto galeri.</p> : (
                            <ul className="po-gal" aria-label="Foto galeri">
                                {form.galeriFoto.map((u, i) => (
                                    <li className="po-gal-item" key={`${u}-${i}`}>
                                        <img className="po-gal-img" src={u} alt={`Foto galeri ${i + 1}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                                        <div className="po-gal-tools">
                                            <IconBtn label={`Geser foto ${i + 1} ke depan`} onClick={() => moveIn('galeriFoto')(i, -1)} disabled={i === 0}><span aria-hidden="true">&larr;</span></IconBtn>
                                            <IconBtn label={`Geser foto ${i + 1} ke belakang`} onClick={() => moveIn('galeriFoto')(i, 1)} disabled={i === form.galeriFoto.length - 1}><span aria-hidden="true">&rarr;</span></IconBtn>
                                            <IconBtn label={`Hapus foto ${i + 1}`} onClick={() => removeFrom('galeriFoto')(i)} danger><X size={18} aria-hidden="true" /></IconBtn>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    <section className="po-sec" id="po-sec-struktur" aria-labelledby="po-sec-h-struktur">
                        <div className="po-sec-body" style={{ borderTop: 0, paddingTop: 16 }}>
                            <h2 id="po-sec-h-struktur" style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}><Network size={20} aria-hidden="true" style={{ verticalAlign: '-4px', marginRight: 8, color: '#2563eb' }} />Struktur dan Anggota</h2>
                            {bemAccess ? (
                                <>
                                    <p className="po-sec-hint">Susunan pengurus, divisi, dan anggota dikelola di halaman terpisah.</p>
                                    <div className="po-actions"><Link className="po-btn" to="/admin/struktur"><Network size={16} aria-hidden="true" /> Kelola Struktur &amp; Anggota</Link></div>
                                </>
                            ) : (
                                <p className="po-sec-hint">Halaman struktur kabinet saat ini hanya dapat dibuka oleh Master dan pengurus BEM Pusat. Untuk mengubah susunan pengurus organisasi Anda, hubungi mereka.</p>
                            )}
                        </div>
                    </section>
                </fieldset>
            )}

            {showForm && (
                <div className="po-savebar" role="region" aria-label="Penyimpanan profil">
                    <div className="po-savebar-in">
                        <span className="po-state" data-dirty={dirty ? 'true' : 'false'} role="status" aria-live="polite">
                            {saving ? 'Menyimpan...' : uploading > 0 ? 'Mengunggah gambar...' : dirty ? (<><AlertTriangle size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Ada perubahan belum disimpan</>) : 'Semua perubahan tersimpan'}
                        </span>
                        <div className="po-savebar-btns">
                            <button type="button" className="po-btn" onClick={handleReset} disabled={!dirty || saving}><RotateCcw size={16} aria-hidden="true" /> Batalkan</button>
                            <button type="button" className="po-btn po-btn-primary" onClick={handleSave} disabled={!dirty || saving || uploading > 0}>
                                {saving ? <Loader2 size={16} className="po-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />} Simpan
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfilOrganisasiAdmin;
