// src/pages/admin/AdminPengumuman.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../firebase/firebaseConfig';
import {
    collection, addDoc, deleteDoc, onSnapshot, doc, query, orderBy,
    updateDoc, where, getDoc, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { isSafeUrl } from '../../utils/isSafeUrl';
import { reportSnapshotError } from '../../utils/snapshotError';
import {
    formatTanggalPengumuman, isPengumumanKedaluwarsa, pengumumanExpiresMs, tanggalKeAkhirHari
} from '../../utils/pengumumanFeed';
import {
    Megaphone, Plus, X, Save, Trash2, Pencil, Eye, EyeOff, Loader2,
    ShieldAlert, ArrowLeft, Link as LinkIcon, Info, Users, Globe, GraduationCap, ShieldCheck,
    AlertTriangle, Clock, Search, FileText, CheckCircle2, FilePenLine, Wand2, CalendarDays, User
} from 'lucide-react';
import { Toast, useToast } from '../../components/common/Toast';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import InlineCss from '../../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './AdminPengumuman.styles';

const EmptyState = () => (
    <div className="ap-empty-state">
        <Megaphone size={48} />
        <p className="ap-empty-state-text">Belum ada pengumuman</p>
        <p className="ap-empty-state-subtext">Mulai tambahkan pengumuman baru di formulir di atas.</p>
    </div>
);

const KATEGORI_OPTIONS = [
    { value: 'info', label: 'Info', bg: '#dbeafe', text: '#2563eb' },
    { value: 'penting', label: 'Penting', bg: '#fef3c7', text: '#b45309' },
    { value: 'sukses', label: 'Sukses', bg: '#dcfce7', text: '#15803d' },
    { value: 'peringatan', label: 'Peringatan', bg: '#fee2e2', text: '#b91c1c' },
];

const getKategoriInfo = (value) => KATEGORI_OPTIONS.find(k => k.value === value) || KATEGORI_OPTIONS[0];

// Siapa yang melihat tiap tipe target. Penjelasan ini tampil di formulir. 'semua' = alias LAMA 'mahasiswa'.
const TARGET_OPTIONS = [
    { value: 'umum', label: 'Umum (Publik)', Icon: Globe, desc: 'Siapa saja yang membuka situs, termasuk pengunjung tanpa login.' },
    { value: 'mahasiswa', label: 'Semua Mahasiswa', Icon: GraduationCap, desc: 'Semua akun yang sudah login.' },
    { value: 'pengurus', label: 'Khusus Pengurus/Admin', Icon: ShieldCheck, desc: 'Akun berperan admin, panitia, atau Master (bukan mahasiswa biasa).' },
    { value: 'organisasi', label: 'Organisasi Tertentu', Icon: Users, desc: 'Hanya pemegang jabatan di organisasi yang dipilih.' },
];

const normalizeTargetType = (t) => (t === 'semua' ? 'mahasiswa' : t);

const MAX_ISI = 5000;
const MAX_JUDUL = 300;

// Template cepat: mengisi judul/isi/kategori/tautan (dan target untuk Master). Teks bertanda [..] harus dilengkapi pengirim.
const SITE = 'https://bem-poltek.web.app';
// Menjelang/di awal tahun: "tahun baru" yang dimaksud. Juli-Desember menyambut tahun depan, Januari-Juni tahun berjalan.
const buatTemplates = (kini = new Date()) => {
    const tahun = kini.getMonth() >= 6 ? kini.getFullYear() + 1 : kini.getFullYear();
    return [
    { id: 'verif', nama: 'Verifikasi email & lengkapi profil', kategori: 'penting', target: 'mahasiswa', tautan: `${SITE}/login`,
      judul: 'Sudah Verifikasi Email dan Lengkapi Profil?',
      isi: 'Pastikan email akun Anda sudah terverifikasi dan profil (program studi, NIM, foto) sudah lengkap agar seluruh layanan website BEM bisa dipakai.\n\nBelum menerima email verifikasi? Cek folder Spam, atau hubungi admin BEM di bempolteknuklir@gmail.com dengan menyebutkan NIM Anda.' },
    { id: 'repo', nama: 'Repositori karya ilmiah', kategori: 'info', target: 'mahasiswa', tautan: `${SITE}/publikasi`,
      judul: 'Punya Karya Ilmiah? Publikasikan di Repositori BEM',
      isi: 'Unggah karya ilmiah Anda lewat Repositori BEM. Setelah disetujui, Anda mendapat surat LoA dan tanda terima, dan karya yang terbuka dapat ditemukan di Google Scholar.\n\nPanduan lengkapnya ada di menu Publikasi.' },
    { id: 'layanan', nama: 'Layanan berkas & surat', kategori: 'info', target: 'mahasiswa', tautan: `${SITE}/layanan`,
      judul: 'Ajukan Berkas dan Surat Lewat Website',
      isi: 'Pengajuan berkas dan surat kini bisa dilakukan lewat menu Layanan, lengkap dengan pelacakan status pengajuannya. Buka menu Layanan untuk mulai.' },
    { id: 'pinjam', nama: 'Peminjaman Sekretariat', kategori: 'info', target: 'mahasiswa', tautan: '',
      judul: 'Meminjam Ruang atau Aset Sekretariat',
      isi: 'Butuh ruang atau perlengkapan untuk kegiatan? Ajukan peminjaman Sekretariat melalui website BEM. Jadwal dan status peminjaman bisa dilihat langsung.\n\n[Tambahkan syarat atau jam layanan di sini.]' },
    { id: 'en', nama: 'Versi bahasa Inggris', kategori: 'sukses', target: 'umum', tautan: '',
      judul: 'Website BEM Kini Tersedia dalam Bahasa Inggris',
      isi: 'Website BEM Poltek Nuklir kini bisa dibuka dalam Bahasa Indonesia dan English. Ganti bahasa lewat tombol bahasa di bagian atas halaman.' },
    { id: 'org', nama: 'Direktori organisasi', kategori: 'info', target: 'umum', tautan: '',
      judul: 'Kenali Organisasi dan UKM di Kampus',
      isi: 'Lihat profil, struktur, dan pengurus organisasi kemahasiswaan di Poltek Nuklir lewat direktori organisasi di website BEM. Tertarik bergabung? Hubungi organisasinya langsung.' },
    { id: 'pengurus', nama: 'Pengingat untuk pengurus', kategori: 'penting', target: 'pengurus', tautan: '',
      judul: 'Pengingat: Lengkapi Data Organisasi dan Pengajuan',
      isi: 'Para pengurus, mohon periksa profil organisasi masing-masing dan pastikan program kerja serta pengajuan RKT sudah sesuai tahap.\n\nKendala? Hubungi Master/Admin BEM.' },
    { id: 'tahunbaru', nama: 'Ucapan tahun baru', kategori: 'sukses', target: 'umum', tautan: '',
      judul: `Selamat Menyambut Tahun Baru ${tahun}`,
      isi: `Terima kasih atas dukungan seluruh sivitas Politeknik Teknologi Nuklir Indonesia sepanjang ${tahun - 1}. Mari bersama membangun KM Poltek Nuklir yang lebih baik di ${tahun}.` },
    ];
};

// Teks isian template yang belum dilengkapi, mis. "[Tambahkan syarat atau jam layanan di sini.]".
const BELUM_DILENGKAPI = /\[[^\]]*di sini[^\]]*\]/i;
const PESAN_BELUM_LENGKAP = 'Masih ada teks bertanda [ ... ] belum dilengkapi. Lengkapi atau hapus dulu sebelum diterbitkan.';

const TARGET_ICON = { umum: Globe, mahasiswa: GraduationCap, semua: GraduationCap, pengurus: ShieldCheck, organisasi: Users };

// Helper: Firestore Timestamp -> string "yyyy-mm-dd" untuk <input type="date">
const timestampToDateInput = (ts) => {
    if (!ts) return '';
    try {
        const d = ts.toDate ? ts.toDate() : new Date(ts);
        if (Number.isNaN(d.getTime())) return '';
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    } catch {
        return '';
    }
};

const todayInput = () => timestampToDateInput(new Date());

// Pemilih target audiens (khusus Master) dipakai formulir tambah & modal edit.
const TargetPicker = ({ idPrefix, value, onChange, orgIds, onToggleOrg, orgEntities, orgLoadError }) => {
    const entities = Object.values(orgEntities);
    const selected = TARGET_OPTIONS.find((o) => o.value === value);
    return (
        <fieldset className="ap-fieldset">
            <legend className="ap-label">Target Audiens:</legend>
            <div className="ap-target-options">
                {TARGET_OPTIONS.map(({ value: v, label, Icon, desc }) => (
                    <label key={v} htmlFor={`${idPrefix}-target-${v}`} className={`ap-target-option ${value === v ? 'selected' : ''}`}>
                        <input
                            id={`${idPrefix}-target-${v}`}
                            type="radio"
                            name={`${idPrefix}-target`}
                            checked={value === v}
                            onChange={() => onChange(v)}
                        />
                        <span className="ap-target-option-text">
                            <span className="ap-target-option-title"><Icon size={16} /> {label}</span>
                            <span className="ap-target-option-desc">{desc}</span>
                        </span>
                    </label>
                ))}
            </div>

            {value === 'organisasi' && (
                <div className="ap-org-checklist" role="group" aria-label="Pilih organisasi tujuan">
                    {entities.length === 0 && (
                        <small className="ap-muted">{orgLoadError ? 'Daftar organisasi gagal dimuat. Muat ulang halaman.' : 'Memuat daftar organisasi...'}</small>
                    )}
                    {entities.map((ent) => (
                        <label key={ent.id} htmlFor={`${idPrefix}-org-${ent.id}`} className="ap-org-checkbox">
                            <input
                                id={`${idPrefix}-org-${ent.id}`}
                                type="checkbox"
                                checked={orgIds.includes(ent.id)}
                                onChange={() => onToggleOrg(ent.id)}
                            />
                            {ent.name}
                        </label>
                    ))}
                </div>
            )}

            {value === 'umum' && (
                <div className="ap-target-warning" role="note">
                    <AlertTriangle size={16} className="ap-icon-fixed" />
                    <span>Pengumuman ini akan tampil di situs untuk semua pengunjung tanpa login.</span>
                </div>
            )}
            {selected && selected.value !== 'umum' && (
                <small className="ap-muted ap-target-note">
                    Pembatasan audiens hanya mengatur tampilan di situs. Jangan memuat informasi rahasia di pengumuman.
                </small>
            )}
        </fieldset>
    );
};

const AdminPengumuman = () => {
    const navigate = useNavigate();

    // ✅ SISTEM KEAMANAN TERPUSAT
    const { activeRole, profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';
    const isAdmin = profil?.role_global === 'admin' || isMaster;

    const [pengumumanList, setPengumumanList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [orgEntities, setOrgEntities] = useState({});
    const [orgLoadError, setOrgLoadError] = useState(false);

    const [isFormVisible, setIsFormVisible] = useState(false);
    const [judul, setJudul] = useState('');
    const [isi, setIsi] = useState('');
    const [kategori, setKategori] = useState('info');
    const [tautan, setTautan] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    // Master TIDAK diberi target bawaan: bawaan 'umum' membuat orang tak sengaja menerbitkan ke publik.
    const [targetType, setTargetType] = useState('');
    const [targetOrgIds, setTargetOrgIds] = useState([]);
    const [saving, setSaving] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    const [showEditModal, setShowEditModal] = useState(false);
    const [editData, setEditData] = useState(null);
    const [editTarget, setEditTarget] = useState({ type: '', orgIds: [] });
    const [updating, setUpdating] = useState(false);
    const [confirmProps, setConfirmProps] = useState({ show: false });
    const [cari, setCari] = useState('');
    const [statusFilter, setStatusFilter] = useState('semua');
    const [kategoriFilter, setKategoriFilter] = useState('semua');
    const { toast, showToast, clearToast } = useToast();
    const showError = (message) => showToast(message, 'error');
    const showSuccess = (message) => showToast(message, 'success');

    const ringkasan = useMemo(() => {
        const now = Date.now();
        const r = { total: pengumumanList.length, aktif: 0, draft: 0, kedaluwarsa: 0 };
        pengumumanList.forEach((i) => {
            if (!i.isPublished) r.draft += 1;
            else if (isPengumumanKedaluwarsa(i, now)) r.kedaluwarsa += 1;
            else r.aktif += 1;
        });
        return r;
    }, [pengumumanList]);

    const daftarTampil = useMemo(() => {
        const term = cari.trim().toLowerCase();
        const now = Date.now();
        return pengumumanList.filter((i) => {
            const exp = isPengumumanKedaluwarsa(i, now);
            if (statusFilter === 'aktif' && !(i.isPublished && !exp)) return false;
            if (statusFilter === 'draft' && i.isPublished) return false;
            if (statusFilter === 'kedaluwarsa' && !(i.isPublished && exp)) return false;
            if (kategoriFilter !== 'semua' && (i.kategori || 'info') !== kategoriFilter) return false;
            return !term || (i.judul || '').toLowerCase().includes(term) || (i.isi || '').toLowerCase().includes(term);
        });
    }, [pengumumanList, cari, statusFilter, kategoriFilter]);

    const templates = buatTemplates();
    const terapkanTemplate = (id) => {
        const tpl = templates.find((x) => x.id === id);
        if (!tpl) return;
        const pakai = () => {
            setJudul(tpl.judul); setIsi(tpl.isi); setKategori(tpl.kategori); setTautan(tpl.tautan);
            if (isMaster) { setTargetType(tpl.target); setTargetOrgIds([]); }
        };
        // Tulisan sendiri (bukan template yang belum diubah) tidak ditimpa tanpa bertanya.
        const adaTulisan = !!(judul.trim() || isi.trim() || tautan.trim())
            && !templates.some((x) => x.judul === judul && x.isi === isi && x.tautan === tautan);
        if (!adaTulisan) { pakai(); return; }
        setConfirmProps({
            show: true,
            title: 'Ganti tulisan dengan template?',
            message: 'Judul, isi, dan tautan yang sudah Anda ketik akan diganti.',
            confirmLabel: 'Ya, Ganti',
            danger: false,
            onConfirm: () => { setConfirmProps({ show: false }); pakai(); },
        });
    };

    // --- Ambil daftar organisasi (hanya diperlukan untuk Master) ---
    useEffect(() => {
        if (!isMaster) return;
        const fetchEntities = async () => {
            try {
                const snap = await getDoc(doc(db, 'master_metadata', 'organization_structure'));
                if (snap.exists() && snap.data().entities) {
                    setOrgEntities(snap.data().entities);
                }
            } catch (error) {
                console.error('Gagal mengambil daftar organisasi:', error);
                setOrgLoadError(true);
            }
        };
        fetchEntities();
    }, [isMaster]);

    // --- Ambil daftar pengumuman (Master = semua, Admin = miliknya sendiri saja) ---
    useEffect(() => {
        if (!isAdmin) { setLoading(false); return; }

        let q;
        if (isMaster) {
            q = query(collection(db, 'pengumuman'), orderBy('createdAt', 'desc'));
        } else {
            const uid = auth.currentUser?.uid;
            if (!uid) { setLoading(false); return; }
            // Filter di sisi query Firestore (bukan filter tampilan) agar admin non-master
            // hanya menerima dokumen miliknya sendiri.
            q = query(
                collection(db, 'pengumuman'),
                where('pembuatUid', '==', uid),
                orderBy('createdAt', 'desc')
            );
        }

        const unsub = onSnapshot(q, (snapshot) => {
            setPengumumanList(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
            setLoadError(false);
            setLoading(false);
        }, (error) => {
            reportSnapshotError(error, 'admin/AdminPengumuman');
            setLoadError(true);
            setLoading(false);
        });

        return () => unsub();
    }, [isAdmin, isMaster]);

    // Esc menutup modal edit (kecuali sedang menyimpan atau dialog konfirmasi sedang terbuka -- ia punya Esc sendiri).
    useEffect(() => {
        if (!showEditModal) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape' && !updating && !confirmProps.show) setShowEditModal(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showEditModal, updating, confirmProps.show]);

    const resetForm = () => {
        setJudul(''); setIsi(''); setKategori('info'); setTautan(''); setExpiresAt('');
        setTargetType(''); setTargetOrgIds([]);
    };

    const toggleTargetOrg = (orgId) => {
        setTargetOrgIds((prev) => prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]);
    };

    const toggleEditOrg = (orgId) => {
        setEditTarget((prev) => ({
            ...prev,
            orgIds: prev.orgIds.includes(orgId) ? prev.orgIds.filter((id) => id !== orgId) : [...prev.orgIds, orgId],
        }));
    };

    // Menyusun data target. Master memilih bebas; Admin (non-master) terkunci ke organisasi aktifnya (activeRole)
    // -- rules juga menolak admin non-master yang menargetkan selain 'organisasi'.
    // `targetEntityIds`/`targetEntityNames` selalu array supaya halaman & lonceng cukup 1 pola penyaringan.
    // Mengembalikan { error } bila belum lengkap.
    const buildTargetData = (type, orgIds) => {
        if (isMaster) {
            if (!type) return { error: 'Pilih target audiens terlebih dahulu.' };
            if (type === 'organisasi') {
                if (orgIds.length === 0) return { error: 'Pilih minimal satu organisasi tujuan.' };
                const names = orgIds.map((id) => orgEntities[id]?.name || id);
                return { data: { targetType: 'organisasi', targetEntityIds: orgIds, targetEntityNames: names } };
            }
            return { data: { targetType: type, targetEntityIds: [], targetEntityNames: [] } };
        }
        if (!activeRole?.entity_id) return { error: 'Anda tidak memiliki organisasi aktif untuk membuat pengumuman.' };
        return { data: { targetType: 'organisasi', targetEntityIds: [activeRole.entity_id], targetEntityNames: [activeRole.entity_name || activeRole.entity_id] } };
    };

    const isFormLocked = !isMaster && !activeRole?.entity_id;

    // Validasi tautan (opsional): hanya http/https.
    const validateTautan = (value) => {
        const t = (value || '').trim();
        if (!t) return null;
        return isSafeUrl(t) ? null : 'Tautan harus diawali http:// atau https://';
    };

    // Dialog sebelum sesuatu menjadi tampil ke publik tanpa login.
    const confirmPublik = (onOk) => {
        setConfirmProps({
            show: true,
            title: 'Terbitkan ke publik?',
            message: 'Pengumuman ini akan langsung tampil di situs untuk semua pengunjung tanpa login. Lanjutkan?',
            confirmLabel: 'Ya, Terbitkan',
            danger: false,
            onConfirm: () => { setConfirmProps({ show: false }); onOk(); },
        });
    };

    const simpanBaru = async (publish, targetData) => {
        const user = auth.currentUser;
        if (!user) { showError('Sesi berakhir. Silakan login kembali.'); return; }

        setSaving(true);
        try {
            const batas = tanggalKeAkhirHari(expiresAt);
            await addDoc(collection(db, 'pengumuman'), {
                judul: judul.trim(),
                isi: isi.trim(),
                kategori,
                ...targetData,
                isPublished: publish,
                tautan: tautan.trim() || null,
                pembuat: profil?.namaTampilan || user.email,
                pembuatUid: user.uid,
                createdAt: serverTimestamp(),
                // Berlaku sampai AKHIR hari yang dipilih (waktu setempat), bukan 00.00 UTC (= 07.00 WIB).
                expiresAt: batas ? Timestamp.fromDate(batas) : null,
            });
            await logActivity(`Membuat pengumuman: "${judul.trim()}"`);
            resetForm();
            setIsFormVisible(false);
            showSuccess(publish ? 'Pengumuman berhasil diterbitkan!' : 'Pengumuman berhasil disimpan sebagai draft!');
        } catch (error) {
            console.error('Gagal menyimpan pengumuman:', error);
            showError('Gagal menyimpan pengumuman. Periksa koneksi lalu coba lagi.');
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = (publish) => {
        if (saving) return;
        if (!judul.trim() || !isi.trim()) {
            showError('Judul dan isi pengumuman tidak boleh kosong.');
            return;
        }
        const linkError = validateTautan(tautan);
        if (linkError) { showError(linkError); return; }
        if (expiresAt && !tanggalKeAkhirHari(expiresAt)) { showError('Tanggal kedaluwarsa tidak valid.'); return; }
        if (expiresAt && expiresAt < todayInput()) { showError('Tanggal kedaluwarsa sudah lewat. Pilih hari ini atau sesudahnya.'); return; }
        const { data: targetData, error } = buildTargetData(targetType, targetOrgIds);
        if (error) { showError(error); return; }
        if (publish && BELUM_DILENGKAPI.test(`${judul}\n${isi}`)) { showError(PESAN_BELUM_LENGKAP); return; }

        if (publish && targetData.targetType === 'umum') {
            confirmPublik(() => simpanBaru(true, targetData));
        } else {
            simpanBaru(publish, targetData);
        }
    };

    const handleHapus = (item) => {
        setConfirmProps({
            show: true,
            message: `Yakin ingin menghapus pengumuman "${item.judul}"?`,
            confirmLabel: 'Ya, Hapus',
            danger: true,
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, 'pengumuman', item.id));
                    await logActivity(`Menghapus pengumuman: "${item.judul}"`);
                    showSuccess('Pengumuman berhasil dihapus!');
                } catch (error) {
                    console.error('Gagal menghapus pengumuman:', error);
                    showError('Gagal menghapus pengumuman.');
                } finally {
                    setConfirmProps({ show: false });
                }
            }
        });
    };

    const doTogglePublished = async (item) => {
        setTogglingId(item.id);
        try {
            await updateDoc(doc(db, 'pengumuman', item.id), { isPublished: !item.isPublished });
            await logActivity(`Mengubah status publikasi pengumuman: "${item.judul}"`);
            showSuccess(item.isPublished ? 'Pengumuman dikembalikan menjadi draft.' : 'Pengumuman diterbitkan.');
        } catch (error) {
            console.error('Gagal mengubah status publikasi:', error);
            showError('Gagal mengubah status publikasi. Periksa koneksi atau hak akses Anda.');
        } finally {
            setTogglingId(null);
        }
    };

    const handleTogglePublished = (item) => {
        if (togglingId) return;
        if (!item.isPublished && BELUM_DILENGKAPI.test(`${item.judul}\n${item.isi}`)) { showError(PESAN_BELUM_LENGKAP); return; }
        if (!item.isPublished && item.targetType === 'umum') {
            confirmPublik(() => doTogglePublished(item));
        } else {
            doTogglePublished(item);
        }
    };

    const openEditModal = (item) => {
        setEditData({ ...item, expiresAtInput: timestampToDateInput(item.expiresAt) });
        const ids = Array.isArray(item.targetEntityIds) ? item.targetEntityIds : (item.targetEntityId ? [item.targetEntityId] : []);
        setEditTarget({ type: normalizeTargetType(item.targetType) || '', orgIds: ids });
        setShowEditModal(true);
    };

    const simpanPerubahan = async (targetPatch) => {
        setUpdating(true);
        try {
            const batas = tanggalKeAkhirHari(editData.expiresAtInput);
            await updateDoc(doc(db, 'pengumuman', editData.id), {
                judul: editData.judul.trim(),
                isi: editData.isi.trim(),
                kategori: editData.kategori,
                tautan: (editData.tautan || '').trim() || null,
                expiresAt: batas ? Timestamp.fromDate(batas) : null,
                ...targetPatch,
            });
            await logActivity(`Mengedit pengumuman: "${editData.judul.trim()}"`);
            setShowEditModal(false);
            showSuccess('Pengumuman berhasil diperbarui!');
        } catch (error) {
            console.error('Gagal memperbarui pengumuman:', error);
            showError('Gagal memperbarui pengumuman. Periksa koneksi atau hak akses Anda.');
        } finally {
            setUpdating(false);
        }
    };

    const handleUpdate = () => {
        if (updating || !editData || !editData.id) return;
        if (!editData.judul?.trim() || !editData.isi?.trim()) {
            showError('Judul dan isi pengumuman tidak boleh kosong.');
            return;
        }
        const linkError = validateTautan(editData.tautan);
        if (linkError) { showError(linkError); return; }
        if (editData.isPublished && BELUM_DILENGKAPI.test(`${editData.judul}\n${editData.isi}`)) { showError(PESAN_BELUM_LENGKAP); return; }
        const input = editData.expiresAtInput;
        if (input && !tanggalKeAkhirHari(input)) { showError('Tanggal kedaluwarsa tidak valid.'); return; }
        // Tanggal lama yang memang sudah lewat boleh dibiarkan; hanya tanggal yang BARU diubah ke masa lalu ditolak.
        if (input && input < todayInput() && input !== timestampToDateInput(editData.expiresAt)) {
            showError('Tanggal kedaluwarsa sudah lewat. Pilih hari ini atau sesudahnya.');
            return;
        }

        // Target hanya ditulis bila Master mengubahnya (dokumen lama beralias 'semua' dibiarkan apa adanya).
        let targetPatch = {};
        let jadiPublik = false;
        if (isMaster) {
            const { data, error } = buildTargetData(editTarget.type, editTarget.orgIds);
            if (error) { showError(error); return; }
            const idsLama = (Array.isArray(editData.targetEntityIds) ? editData.targetEntityIds : []).join('|');
            const berubah = data.targetType !== normalizeTargetType(editData.targetType)
                || (data.targetType === 'organisasi' && data.targetEntityIds.slice().sort().join('|') !== idsLama.split('|').sort().join('|'));
            if (berubah) {
                targetPatch = data;
                jadiPublik = data.targetType === 'umum' && !!editData.isPublished;
            }
        }

        if (jadiPublik) {
            confirmPublik(() => simpanPerubahan(targetPatch));
        } else {
            simpanPerubahan(targetPatch);
        }
    };

    // 'semua' adalah alias LAMA untuk 'mahasiswa' (nama field lama sebelum tier 'umum' publik
    // ditambahkan 2026-07-28) -- dipertahankan supaya dokumen lama tetap terbaca benar.
    const targetLabel = (item) => {
        if (item.targetType === 'umum') return 'Umum (Publik)';
        if (item.targetType === 'pengurus') return 'Khusus Pengurus/Admin';
        if (item.targetType === 'semua' || item.targetType === 'mahasiswa') return 'Semua Mahasiswa';
        const names = item.targetEntityNames || (item.targetEntityName ? [item.targetEntityName] : []);
        return names.length > 0 ? names.join(', ') : 'Organisasi';
    };

    if (loading) {
        return (
            <div className="ap-loading-wrapper">
                <Loader2 className="ap-animate-spin" size={48} color="#2563eb" />
                <InlineCss css={CSS_STYLES} />
            </div>
        );
    }

    // ✅ TAMPILAN BLOKIR (pola sama dengan AdminLayanan.js)
    if (!isAdmin) {
        return (
            <div className="ap-access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="ap-denied-card">
                    <ShieldAlert size={80} color="#ef4444" style={{ margin: '0 auto' }} />
                    <h2>Akses Ditolak</h2>
                    <p>Hanya Admin organisasi atau Master yang dapat mengelola pengumuman.</p>
                    <button className="ap-btn-back-home" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={18} /> Kembali ke Beranda
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-pengumuman-page">
            <ConfirmDialog
                open={!!confirmProps.show}
                title={confirmProps.title}
                message={confirmProps.message}
                confirmLabel={confirmProps.confirmLabel || 'Ya, Hapus'}
                cancelLabel="Batal"
                danger={confirmProps.danger ?? true}
                onConfirm={confirmProps.onConfirm}
                onCancel={() => setConfirmProps({ show: false })}
            />
            {toast && <Toast message={toast.message} type={toast.type} onClose={clearToast} />}

            <header className="ap-hero">
                <div className="ap-hero-text">
                    <span className="ap-hero-icon"><Megaphone size={26} /></span>
                    <div>
                        <h1 className="ap-title">Kelola Pengumuman</h1>
                        <p className="ap-subtitle">Buat, edit, dan publikasikan pengumuman untuk publik, mahasiswa, pengurus, atau organisasi tertentu.</p>
                    </div>
                </div>
                <div className="ap-stats">
                    <div className="ap-stat"><FileText size={18} /><strong>{ringkasan.total}</strong><span>Total</span></div>
                    <div className="ap-stat green"><CheckCircle2 size={18} /><strong>{ringkasan.aktif}</strong><span>Aktif</span></div>
                    <div className="ap-stat slate"><FilePenLine size={18} /><strong>{ringkasan.draft}</strong><span>Draft</span></div>
                    <div className="ap-stat amber"><Clock size={18} /><strong>{ringkasan.kedaluwarsa}</strong><span>Kedaluwarsa</span></div>
                </div>
            </header>

            <div className="ap-card">
                <button type="button" onClick={() => setIsFormVisible(!isFormVisible)} className="ap-btn ap-btn-primary ap-btn-full" aria-expanded={isFormVisible}>
                    {isFormVisible ? <><X size={16} /> Tutup Form</> : <><Plus size={16} /> Tambah Pengumuman Baru</>}
                </button>

                {isFormVisible && (
                    // Tombol di bawah bertipe "button": menekan Enter di kolom isian tidak boleh menerbitkan pengumuman diam-diam.
                    <form onSubmit={(e) => e.preventDefault()} className="ap-form-grid" noValidate>
                        <div className="ap-form-group ap-template-box">
                            <label className="ap-label" htmlFor="ap-template"><Wand2 size={14} className="ap-icon-inline" /> Mulai dari template (opsional):</label>
                            <select id="ap-template" className="ap-input" value="" onChange={(e) => terapkanTemplate(e.target.value)}>
                                <option value="">Pilih template untuk mengisi otomatis...</option>
                                {templates.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
                            </select>
                            <small className="ap-muted">Isi, kategori, dan target terisi otomatis dan masih bisa Anda ubah. Lengkapi teks yang bertanda [ ... ].</small>
                        </div>
                        <div className="ap-form-group">
                            <label className="ap-label" htmlFor="ap-judul">Judul Pengumuman:</label>
                            <input id="ap-judul" maxLength={MAX_JUDUL} type="text" placeholder="e.g., Pendaftaran Beasiswa Dibuka" value={judul} onChange={(e) => setJudul(e.target.value)} className="ap-input" />
                            <small className="ap-counter">{judul.length}/{MAX_JUDUL}</small>
                        </div>
                        <div className="ap-form-group">
                            <label className="ap-label" htmlFor="ap-isi">Isi Pengumuman:</label>
                            <textarea id="ap-isi" className="ap-input" rows="5" maxLength={MAX_ISI} value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tuliskan detail pengumuman di sini..." />
                            <small className="ap-counter">{isi.length}/{MAX_ISI}</small>
                        </div>
                        <div className="ap-form-flex">
                            <div className="ap-form-group">
                                <label className="ap-label" htmlFor="ap-kategori">Kategori:</label>
                                <select id="ap-kategori" className="ap-input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
                                    {KATEGORI_OPTIONS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                                </select>
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label" htmlFor="ap-expires">Tanggal Kedaluwarsa (opsional):</label>
                                <input id="ap-expires" type="date" min={todayInput()} className="ap-input" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                                <small className="ap-muted">Pengumuman tampil sampai akhir hari yang dipilih.</small>
                            </div>
                        </div>
                        <div className="ap-form-group">
                            <label className="ap-label" htmlFor="ap-tautan">Tautan (opsional):</label>
                            <input id="ap-tautan" maxLength={500} type="text" inputMode="url" autoComplete="off" placeholder="https://..." value={tautan} onChange={(e) => setTautan(e.target.value)} className="ap-input" />
                        </div>

                        {/* --- TARGET AUDIENS --- */}
                        {isMaster ? (
                            <TargetPicker
                                idPrefix="ap"
                                value={targetType}
                                onChange={setTargetType}
                                orgIds={targetOrgIds}
                                onToggleOrg={toggleTargetOrg}
                                orgEntities={orgEntities}
                                orgLoadError={orgLoadError}
                            />
                        ) : (
                            <div className="ap-form-group">
                                <span className="ap-label">Target Audiens:</span>
                                {activeRole?.entity_id ? (
                                    <div className="ap-target-info">
                                        <Info size={16} className="ap-icon-fixed" />
                                        <span>Pengumuman hanya tampil untuk pemegang jabatan di: <strong>{activeRole.entity_name}</strong></span>
                                    </div>
                                ) : (
                                    <div className="ap-target-warning">
                                        <ShieldAlert size={16} className="ap-icon-fixed" /> <span>Anda tidak memiliki organisasi aktif untuk membuat pengumuman.</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {(judul || isi) && (() => {
                            const kp = getKategoriInfo(kategori);
                            const tl = isMaster ? (TARGET_OPTIONS.find((o) => o.value === targetType)?.label || 'Target belum dipilih') : (activeRole?.entity_name || 'Organisasi Anda');
                            return (
                                <div className="ap-preview" aria-label="Pratinjau pengumuman">
                                    <span className="ap-preview-label">Pratinjau tampilan</span>
                                    <div className="ap-preview-card" style={{ '--acc': kp.text }}>
                                        <span className="ap-kategori-badge" style={{ backgroundColor: kp.bg, color: kp.text }}>{kp.label}</span>
                                        <h4>{judul || 'Judul pengumuman'}</h4>
                                        <p>{(isi || 'Isi pengumuman').slice(0, 220)}{isi.length > 220 ? '...' : ''}</p>
                                        <div className="ap-preview-meta"><span><CalendarDays size={12} /> Hari ini</span><span className="ap-chip">{tl}</span></div>
                                    </div>
                                </div>
                            );
                        })()}

                        <small className="ap-muted">Draft hanya terlihat oleh Anda dan Master. Pengumuman baru tampil ke audiensnya setelah diterbitkan.</small>

                        <div className="ap-form-actions">
                            <button type="button" onClick={() => handleSubmit(false)} disabled={saving || isFormLocked} className="ap-btn ap-btn-secondary">
                                {saving ? <Loader2 size={16} className="ap-animate-spin" /> : <Save size={16} />} Simpan sebagai Draft
                            </button>
                            <button type="button" onClick={() => handleSubmit(true)} disabled={saving || isFormLocked} className="ap-btn ap-btn-success">
                                {saving ? <Loader2 size={16} className="ap-animate-spin" /> : <Megaphone size={16} />} Terbitkan Sekarang
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <div className="ap-card">
                <div className="ap-list-header">
                    <h2 className="ap-card-title">Daftar Pengumuman <span className="ap-count">{daftarTampil.length}</span></h2>
                </div>
                {pengumumanList.length > 0 && (
                    <div className="ap-filterbar">
                        <div className="ap-search">
                            <Search size={16} aria-hidden="true" />
                            <input type="search" aria-label="Cari pengumuman" placeholder="Cari judul atau isi..." maxLength={200} value={cari} onChange={(e) => setCari(e.target.value)} />
                        </div>
                        <div className="ap-chips" role="group" aria-label="Filter status">
                            {[['semua', 'Semua', ringkasan.total], ['aktif', 'Aktif', ringkasan.aktif], ['draft', 'Draft', ringkasan.draft], ['kedaluwarsa', 'Kedaluwarsa', ringkasan.kedaluwarsa]].map(([k, n, c]) => (
                                <button key={k} type="button" aria-pressed={statusFilter === k} className={`ap-chip-btn ${statusFilter === k ? 'on' : ''}`} onClick={() => setStatusFilter(k)}>{n} <b>{c}</b></button>
                            ))}
                        </div>
                        <select aria-label="Filter kategori" className="ap-input ap-select-sm" value={kategoriFilter} onChange={(e) => setKategoriFilter(e.target.value)}>
                            <option value="semua">Semua kategori</option>
                            {KATEGORI_OPTIONS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                        </select>
                    </div>
                )}
                {loadError ? (
                    <div className="ap-target-warning" role="alert">
                        <AlertTriangle size={16} className="ap-icon-fixed" />
                        <span>Daftar pengumuman gagal dimuat. Periksa koneksi atau hak akses Anda, lalu muat ulang halaman.</span>
                    </div>
                ) : pengumumanList.length === 0 ? <EmptyState /> : daftarTampil.length === 0 ? (
                    <div className="ap-empty-state"><Search size={40} /><p className="ap-empty-state-text">Tidak ada pengumuman yang cocok</p><p className="ap-empty-state-subtext">Ubah kata kunci atau filter di atas.</p></div>
                ) : (
                    <div className="ap-announcement-list">
                        {daftarTampil.map((item) => {
                            const kInfo = getKategoriInfo(item.kategori);
                            const kedaluwarsa = isPengumumanKedaluwarsa(item);
                            const batasMs = pengumumanExpiresMs(item.expiresAt);
                            return (
                                <div key={item.id} className={`ap-announcement-item ${!item.isPublished ? 'unpublished' : ''}`} style={{ '--acc': kInfo.text }}>
                                    <div className="ap-announcement-content">
                                        <div className="ap-announcement-top">
                                            <span className="ap-kategori-badge" style={{ backgroundColor: kInfo.bg, color: kInfo.text }}>{kInfo.label}</span>
                                            {!item.isPublished && <span className="ap-draft-badge"><FilePenLine size={12} /> Draft</span>}
                                            {kedaluwarsa && <span className="ap-expired-badge"><Clock size={12} /> Kedaluwarsa</span>}
                                        </div>
                                        <strong className="ap-announcement-title">{item.judul}</strong>
                                        <p className="ap-announcement-snippet">{item.isi}</p>
                                        <div className="ap-announcement-chips">
                                            {(() => { const TI = TARGET_ICON[item.targetType] || Users; return <span className="ap-chip"><TI size={12} /> {targetLabel(item)}</span>; })()}
                                            <span className="ap-chip plain"><User size={12} /> {item.pembuat || '-'}</span>
                                            <span className="ap-chip plain"><CalendarDays size={12} /> {formatTanggalPengumuman(item.createdAt, 'menyimpan...')}</span>
                                            <span className={`ap-chip plain ${kedaluwarsa ? 'warn' : ''}`}><Clock size={12} /> {batasMs === null ? 'Tanpa batas waktu' : `${kedaluwarsa ? 'Berakhir' : 'Sampai'} ${formatTanggalPengumuman(batasMs)}`}</span>
                                        </div>
                                    </div>
                                    <div className="ap-announcement-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleTogglePublished(item)}
                                            disabled={togglingId === item.id}
                                            className={`ap-status-btn ${item.isPublished && !kedaluwarsa ? 'active' : ''}`}
                                            title={item.isPublished ? 'Klik untuk menjadikan draft' : 'Klik untuk menerbitkan'}
                                        >
                                            {item.isPublished ? <><Eye size={14} /> {kedaluwarsa ? 'Terbit' : 'Aktif'}</> : <><EyeOff size={14} /> Draft</>}
                                        </button>
                                        <button type="button" aria-label={`Edit pengumuman ${item.judul}`} onClick={() => openEditModal(item)} className="ap-action-btn"><Pencil size={14} /></button>
                                        <button type="button" aria-label={`Hapus pengumuman ${item.judul}`} onClick={() => handleHapus(item)} className="ap-action-btn danger"><Trash2 size={14} /></button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showEditModal && editData && (
                <div className="ap-modal-overlay">
                    <div className="ap-modal-content" role="dialog" aria-modal="true" aria-labelledby="ap-edit-title">
                        <div className="ap-modal-header">
                            <h3 id="ap-edit-title">Edit Pengumuman</h3>
                            <button type="button" aria-label="Tutup" onClick={() => setShowEditModal(false)} disabled={updating} className="ap-close-btn"><X size={20} /></button>
                        </div>
                        <div className="ap-form-grid ap-form-grid-modal">
                            <div className="ap-form-group">
                                <label className="ap-label" htmlFor="ape-judul">Judul:</label>
                                <input id="ape-judul" maxLength={300} autoFocus className="ap-input" value={editData.judul || ''} onChange={(e) => setEditData(p => ({ ...p, judul: e.target.value }))} />
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label" htmlFor="ape-isi">Isi:</label>
                                <textarea id="ape-isi" className="ap-input" rows="4" maxLength={MAX_ISI} value={editData.isi || ''} onChange={(e) => setEditData(p => ({ ...p, isi: e.target.value }))} />
                            </div>
                            <div className="ap-form-flex">
                                <div className="ap-form-group">
                                    <label className="ap-label" htmlFor="ape-kategori">Kategori:</label>
                                    <select id="ape-kategori" className="ap-input" value={editData.kategori || 'info'} onChange={(e) => setEditData(p => ({ ...p, kategori: e.target.value }))}>
                                        {KATEGORI_OPTIONS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                                    </select>
                                </div>
                                <div className="ap-form-group">
                                    <label className="ap-label" htmlFor="ape-expires">Tanggal Kedaluwarsa:</label>
                                    <input id="ape-expires" type="date" className="ap-input" value={editData.expiresAtInput || ''} onChange={(e) => setEditData(p => ({ ...p, expiresAtInput: e.target.value }))} />
                                    <small className="ap-muted">Kosongkan bila tanpa batas waktu.</small>
                                </div>
                            </div>
                            <div className="ap-form-group">
                                <label className="ap-label" htmlFor="ape-tautan"><LinkIcon size={14} className="ap-icon-inline" /> Tautan (opsional):</label>
                                <input id="ape-tautan" maxLength={500} inputMode="url" autoComplete="off" placeholder="https://..." className="ap-input" value={editData.tautan || ''} onChange={(e) => setEditData(p => ({ ...p, tautan: e.target.value }))} />
                            </div>
                            {isMaster ? (
                                <TargetPicker
                                    idPrefix="ape"
                                    value={editTarget.type}
                                    onChange={(type) => setEditTarget((p) => ({ ...p, type }))}
                                    orgIds={editTarget.orgIds}
                                    onToggleOrg={toggleEditOrg}
                                    orgEntities={orgEntities}
                                    orgLoadError={orgLoadError}
                                />
                            ) : (
                                <div className="ap-target-info">
                                    <Info size={16} className="ap-icon-fixed" />
                                    <span>Target: <strong>{targetLabel(editData)}</strong> (tidak dapat diubah)</span>
                                </div>
                            )}
                        </div>
                        <div className="ap-modal-actions">
                            <button type="button" onClick={() => setShowEditModal(false)} disabled={updating} className="ap-btn ap-btn-secondary">Batal</button>
                            <button type="button" onClick={handleUpdate} disabled={updating} className="ap-btn ap-btn-success">
                                {updating ? <Loader2 size={16} className="ap-animate-spin" /> : <Save size={16} />} Simpan Perubahan
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};


export default AdminPengumuman;
