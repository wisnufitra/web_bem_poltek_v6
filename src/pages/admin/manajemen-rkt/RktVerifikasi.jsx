// src/pages/admin/manajemen-rkt/RktVerifikasi.jsx

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { safeHref } from '../../../utils/safeUrl';
import { db } from '../../../firebase/firebaseConfig';
import {
    collection, query, where, onSnapshot, doc, updateDoc, arrayUnion, getDocs
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { logActivity } from '../../../utils/logActivity';
import { sendWaNotification } from '../../../utils/sendWaNotification';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { useAdmin } from '../../../layouts/AdminLayout';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Building2,
  ArrowLeft,
  Search,
  ExternalLink,
  UploadCloud,
  Calendar,
  LockKeyhole,
  MessageSquare,
  History,
  DollarSign,
  Loader2,
  Send,
  ChevronDown,
  Filter,
  CheckCircle2,
  FileCheck,
  Layers,
  Info,
  ClipboardCheck,
  MessageCircle,
  ScrollText,
} from 'lucide-react';
import { reportSnapshotError } from '../../../utils/snapshotError';
import InlineCss from '../../../components/common/InlineCss';
import { INLINE_CSS_1, INLINE_CSS_2, styles } from './RktVerifikasi.styles';
import { Toast } from '../../../components/common/Toast';
import { ChatBubble, QuickStats, RevisionHistoryWidget, TimelineItem, getRoleLabel } from './RktVerifikasi.parts';

// PERBAIKAN (audit menyeluruh 2026-07-30): urutan tahap approval yang WAJIB dipatuhi
// secara berurutan, sesuai urutan kolom & visual stepper yang sudah ditampilkan di tabel
// (Kemendagri -> Sekjen -> Bendahara -> Banggar). Sebelumnya urutan ini hanya visual,
// tidak pernah benar-benar ditegakkan di logika approval.
const APPROVAL_STAGE_ORDER = ['bem_dagri', 'bem_sekjen', 'bem_bendahara', 'dpm_banggar'];

// PERBAIKAN (audit menyeluruh 2026-07-30): sendWaNotification() tipe 'SURAT_BARU_MASUK' menyeleksi
// nomor tujuan berdasarkan key role persuratan ('bem_dagri', 'bem_sekjen', 'bem_keu', 'dpm_banggar'),
// yang penamaannya sedikit beda dari key tahap approval RKT di atas ('bem_bendahara' vs 'bem_keu').
// Map ini menjembatani supaya notifikasi WA ke tahap berikutnya sampai ke nomor yang benar.
const WA_ROLE_KEY_MAP = { bem_dagri: 'bem_dagri', bem_sekjen: 'bem_sekjen', bem_bendahara: 'bem_keu', dpm_banggar: 'dpm_banggar' };

// Tanggal unggah terbaru sebuah pengajuan: dokumen tidak punya field uploadedAt di akarnya, jadi ambil dari versi terakhir.
const getUploadedAt = (item) => {
    const v = item?.versions;
    return item?.uploadedAt || (Array.isArray(v) && v.length ? v[v.length - 1]?.uploadedAt : null) || null;
};
const STATUS_ID = { APPROVED: 'Disetujui', REJECTED: 'Ditolak', WAITING: 'Menunggu' };

const RktVerifikasi = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const navigate = useNavigate();
    const periodeAktif = sysConfig?.activePeriod || "2025/2026";

    // --- STATE ---
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [toast, setToast] = useState(null);

    // PERBAIKAN (audit menyeluruh 2026-07-30): sama seperti RktProgramList.jsx -- begitu
    // Master mengganti activePeriod di SystemConfig, RKT periode sebelumnya jadi tidak
    // terjangkau lagi lewat halaman verifikasi ini (query selalu terkunci ke periodeAktif).
    // selectedPeriod memungkinkan verifikator meninjau (dan tetap bisa bertindak atas)
    // pengajuan RKT dari periode lama, default-nya tetap periodeAktif.
    const [selectedPeriod, setSelectedPeriod] = useState(periodeAktif);
    const [availablePeriods, setAvailablePeriods] = useState([]);

    // Modal & Form
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [reviewingRole, setReviewingRole] = useState(null);
    const [modalTab, setModalTab] = useState('INFO'); 

    const [reviewNote, setReviewNote] = useState('');
    const [quickTags, setQuickTags] = useState([]);
    const [feedbackFile, setFeedbackFile] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    
    const [budgetInput, setBudgetInput] = useState('');

    // PERBAIKAN (audit menyeluruh 2026-07-30): state terpisah untuk aksi "Cabut Persetujuan"
    // (revoke) pada RKT yang sudah sah penuh, dipisah dari alur review biasa agar tidak
    // bisa "diubah" secara kasual lewat tombol yang sama seperti review normal.
    const [revokeTarget, setRevokeTarget] = useState(null); // { item, roleKey }
    const [revokeReason, setRevokeReason] = useState('');
    const [isRevoking, setIsRevoking] = useState(false);

    // Chat
    const [chatMsg, setChatMsg] = useState('');
    const chatContainerRef = useRef(null);

    // --- HELPERS ---
    const showToast = (msg, type = 'success') => setToast({ message: msg, type });
    const formatRp = (num) => new Intl.NumberFormat('id-ID').format(num);

    const formatDate = (isoString) => {
        if (!isoString) return '-';
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }).format(new Date(isoString));
    };

    const handleBudgetChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        setBudgetInput(raw ? formatRp(raw) : '');
    };

    // --- 1. SMART PERMISSION ENGINE ---
    const myPermissions = useMemo(() => {
        const perms = { bem_dagri: false, bem_sekjen: false, bem_bendahara: false, dpm_banggar: false };
        if (profil?.role_global === 'master') return { bem_dagri: true, bem_sekjen: true, bem_bendahara: true, dpm_banggar: true };
        if (!activeRole) return perms;

        const eid = activeRole.entity_id;
        const div = (activeRole.division || '').toLowerCase();
        const pos = (activeRole.position || '').toLowerCase();

        if (eid === 'bem_pusat') {
            // 1. Cek DAGRI (Cocok dengan "Kementerian Dalam Negeri")
            if (div.includes('dalam negeri') || div.includes('dagri')) {
                perms.bem_dagri = true;
            }
            
            // 2. Cek SEKJEN (Cocok dengan "Sekretaris Jendral" atau "Sekretariat")
            if (div.includes('sekretaris') || div.includes('jendral') || div.includes('sekretariat') || div.includes('sekjen') || pos.includes('sekretaris')) {
                perms.bem_sekjen = true;
            }
            
            // 3. Cek KEUANGAN / BENDAHARA (Cocok dengan "Kementerian Keuangan")
            if (div.includes('keuangan') || div.includes('bendahara') || pos.includes('bendahara')) {
                perms.bem_bendahara = true;
            }
            
            // Opsi tambahan jika Sekjen/Bendum masuk di divisi "Pengurus Harian" / "Inti"
            if (div === 'inti' || div.includes('pengurus harian')) {
                if (pos.includes('sekretaris')) perms.bem_sekjen = true;
                if (pos.includes('bendahara')) perms.bem_bendahara = true;
            }
        }
        
        // LOGIKA PENGECEKAN DPM PUSAT
        if (eid === 'dpm_pusat') {
            // 4. Cek BANGGAR (Cocok dengan "Badan Anggaran")
            if (div.includes('anggaran') || div.includes('banggar') || div.includes('inti') || div.includes('pimpinan')) {
                perms.dpm_banggar = true;
            }
        }
        return perms;
    }, [profil, activeRole]);

    const activePermissionKey = useMemo(() => {
        const keys = Object.keys(myPermissions).filter(k => myPermissions[k]);
        return keys.length > 0 ? keys[0] : null;
    }, [myPermissions]);

    // Dihitung di sini (sebelum effect fetch) supaya listener data sensitif
    // hanya dipasang untuk user yang benar-benar berwenang. Deklarasi ulang
    // dengan formula yang sama dipakai lagi di bagian render di bawah.
    const isAuthorized = profil?.role_global === 'master' || Object.values(myPermissions).some(v => v === true);

    // PERBAIKAN (audit menyeluruh 2026-07-30): daftar periode yang pernah ada di seluruh
    // rkt_submissions (sekali baca, tidak perlu realtime) untuk mengisi dropdown selector.
    // periodeAktif selalu disisipkan walau belum ada dokumen untuk periode itu.
    useEffect(() => {
        if (!isAuthorized) return;
        const fetchPeriods = async () => {
            try {
                const snap = await getDocs(collection(db, 'rkt_submissions'));
                const periods = Array.from(new Set(snap.docs.map(d => d.data().periode).filter(Boolean)));
                setAvailablePeriods(periods);
            } catch (e) { console.error("Gagal memuat daftar periode:", e); }
        };
        fetchPeriods();
    }, [isAuthorized]);

    const periodOptions = useMemo(() => {
        return Array.from(new Set([periodeAktif, ...availablePeriods])).sort().reverse();
    }, [periodeAktif, availablePeriods]);

    // --- 2. FETCH DATA ---
    useEffect(() => {
        if (!isAuthorized) {
            setLoading(false);
            return;
        }
        const q = query(collection(db, 'rkt_submissions'), where('periode', '==', selectedPeriod));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => {
                if (a.status === 'PENDING_REVIEW' && b.status !== 'PENDING_REVIEW') return -1;
                if (a.status !== 'PENDING_REVIEW' && b.status === 'PENDING_REVIEW') return 1;
                const dateA = new Date(getUploadedAt(a) || 0).getTime() || 0;
                const dateB = new Date(getUploadedAt(b) || 0).getTime() || 0;
                return dateB - dateA;
            });
            setSubmissions(list);

            // Sinkronkan item yang sedang dibuka tanpa memasang ulang listener (dulu tiap buka/tutup modal = berlangganan ulang seluruh koleksi).
            setSelectedItem(prev => (prev ? (list.find(p => p.id === prev.id) || prev) : prev));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/admin/manajemen-rkt/RktVerifikasi'); setLoading(false); });
        return () => unsubscribe();
    }, [selectedPeriod, isAuthorized]);

    const filteredList = useMemo(() => {
        return submissions.filter(item => {
            const matchSearch = (item.orgName || '').toLowerCase().includes(searchTerm.toLowerCase());
            
            let matchFilter = true;
            if (filterStatus === 'PENDING_REVIEW') matchFilter = item.status === 'PENDING_REVIEW';
            if (filterStatus === 'APPROVED') matchFilter = item.status === 'APPROVED';
            if (filterStatus === 'NEED_MY_ACTION' && activePermissionKey) {
                matchFilter = item.status === 'PENDING_REVIEW' && (item.approvals?.[activePermissionKey]?.status || 'WAITING') === 'WAITING';
            }

            return matchSearch && matchFilter;
        });
    }, [submissions, searchTerm, filterStatus, activePermissionKey]);

    // --- ACTIONS ---
    const openReviewModal = (item, roleKey) => {
        setSelectedItem(item);
        setReviewingRole(roleKey);
        setReviewNote(item.approvals?.[roleKey]?.note || '');
        const existingBudget = item.approvals?.[roleKey]?.nominal;
        setBudgetInput(existingBudget ? formatRp(existingBudget) : '');
        setQuickTags([]);
        setFeedbackFile(null);
        setModalTab('INFO'); 
        setIsModalOpen(true);
        // Cegah gulir latar saat modal terbuka (dipulihkan di closeReviewModal dan saat halaman ditutup)
        document.body.style.overflow = 'hidden';
    };

    const closeReviewModal = () => {
        setIsModalOpen(false);
        document.body.style.overflow = '';
    };

    const handleTagClick = (tag) => {
        if (quickTags.includes(tag)) setQuickTags(quickTags.filter(t => t !== tag));
        else setQuickTags([...quickTags, tag]);
    };

    const handleSubmitReview = async (decision) => {
        // PERBAIKAN (audit menyeluruh 2026-07-30): RKT yang sudah sah penuh tidak boleh
        // diubah lewat form review biasa ini lagi. Perubahan pasca-sah wajib lewat aksi
        // "Cabut Persetujuan" yang terpisah, eksplisit, dan tercatat di log.
        if (selectedItem.status === 'APPROVED') {
            return showToast("RKT ini sudah sah sepenuhnya. Gunakan aksi 'Cabut Persetujuan' untuk membatalkannya.", "error");
        }

        // PERBAIKAN (audit menyeluruh 2026-07-30): tegakkan urutan tahap approval yang
        // selama ini hanya ditampilkan secara visual (stepper), tapi tidak pernah dicek
        // di logika-nya. Tahap sebelumnya wajib APPROVED dulu sebelum tahap ini boleh bertindak.
        const stageIdx = APPROVAL_STAGE_ORDER.indexOf(reviewingRole);
        const priorStages = stageIdx > 0 ? APPROVAL_STAGE_ORDER.slice(0, stageIdx) : [];
        const unapprovedPrior = priorStages.find(r => selectedItem.approvals?.[r]?.status !== 'APPROVED');
        if (unapprovedPrior) {
            return showToast(`Tahap ${getRoleLabel(unapprovedPrior)} belum disetujui, tidak bisa lanjut ke tahap ini.`, "error");
        }

        if (decision === 'REJECTED' && !reviewNote.trim() && quickTags.length === 0) {
            return showToast("Wajib memberikan catatan atau tag alasan jika menolak!", "error");
        }

        const isFinanceRole = reviewingRole === 'bem_bendahara' || reviewingRole === 'dpm_banggar';
        const nominalValue = parseInt(budgetInput.replace(/\./g, '')) || 0;

        if (decision === 'APPROVED' && isFinanceRole && nominalValue <= 0) {
            return showToast("Wajib memasukkan Nominal Anggaran yang disetujui!", "error");
        }

        setIsProcessing(true);
        try {
            let feedbackUrl = null;
            if (feedbackFile) {
                const folder = [periodeAktif.replace('/', '-'), selectedItem.orgName, "Feedback Reviewer"];
                feedbackUrl = await uploadToGoogleDrive(feedbackFile, folder); 
            }

            const docRef = doc(db, 'rkt_submissions', selectedItem.id);
            const now = new Date().toISOString();
            
            const finalNote = [
                quickTags.length > 0 ? `[TAGS: ${quickTags.join(', ')}]` : '',
                reviewNote
            ].filter(Boolean).join('\n');

            const updates = {
                [`approvals.${reviewingRole}.status`]: decision,
                [`approvals.${reviewingRole}.note`]: finalNote,
                [`approvals.${reviewingRole}.reviewedAt`]: now,
                [`approvals.${reviewingRole}.reviewerName`]: profil.namaTampilan,
                [`approvals.${reviewingRole}.feedbackUrl`]: feedbackUrl || selectedItem.approvals?.[reviewingRole]?.feedbackUrl || null,
                [`approvals.${reviewingRole}.nominal`]: isFinanceRole ? nominalValue : null
            };

            if (decision === 'APPROVED' && reviewingRole === 'dpm_banggar') {
                updates.finalBudgetLimit = nominalValue;
            }

            const currentApprovals = { ...(selectedItem.approvals || {}) };
            currentApprovals[reviewingRole] = { status: decision };

            const isAllApproved = APPROVAL_STAGE_ORDER.every(r => currentApprovals[r]?.status === 'APPROVED');

            let systemHistoryEntry = null;
            if (isAllApproved) {
                updates.status = 'APPROVED';
                systemHistoryEntry = {
                    action: 'SYSTEM_FULL_APPROVAL', actor: 'SISTEM', role: 'Otomatis',
                    timestamp: now, note: 'Seluruh reviewer telah menyetujui. Rencana Program Kerja disahkan.',
                    version: selectedItem.currentVersion
                };
            } else if (decision === 'REJECTED') {
                updates.status = 'PENDING_REVIEW';
                // PERBAIKAN (audit menyeluruh 2026-07-30): jika tahap yang sebelumnya sudah
                // APPROVED sekarang ditolak, pagu final (finalBudgetLimit) wajib dikosongkan
                // juga di write yang sama, agar UI Ormawa tidak menampilkan angka pagu lama
                // yang sudah tidak valid berbarengan dengan status non-APPROVED.
                if (selectedItem.approvals?.[reviewingRole]?.status === 'APPROVED') {
                    updates.finalBudgetLimit = null;
                }
            }

            // PERBAIKAN (audit menyeluruh 2026-07-30): field `nominal` sebelumnya selalu disertakan
            // di entry log ini walau reviewer bukan peran keuangan (bem_dagri/bem_sekjen tidak
            // pernah mengisi nominal, nilainya selalu 0) -- kini hanya disertakan untuk peran
            // keuangan (bem_bendahara/dpm_banggar), konsisten dengan field approvals.*.nominal di atas.
            const historyEntry = {
                action: decision === 'APPROVED' ? 'REVIEW_APPROVE' : 'REVIEW_REJECT',
                actor: profil.namaTampilan, role: getRoleLabel(reviewingRole),
                timestamp: now, note: finalNote, version: selectedItem.currentVersion,
                attachmentUrl: feedbackUrl
            };
            if (isFinanceRole) historyEntry.nominal = nominalValue;
            // Satu arrayUnion untuk kedua entri: dulu entri pengesahan otomatis tertimpa baris ini sehingga tidak pernah tercatat.
            updates.history = systemHistoryEntry ? arrayUnion(historyEntry, systemHistoryEntry) : arrayUnion(historyEntry);

            await updateDoc(docRef, updates);

            // PERBAIKAN (audit menyeluruh 2026-07-30): reviewer/organisasi sebelumnya tidak
            // pernah diberitahu lewat WA setelah keputusan review RKT dibuat -- hanya bisa tahu
            // dengan mengecek halaman ini secara manual, yang bisa berarti keterlambatan berhari-hari
            // pada sesuatu yang memblokir input Program Kerja seluruh organisasi. Reuse template
            // yang sudah ada (REVISI/APPROVED untuk notif ke Ormawa, SURAT_BARU_MASUK untuk notif
            // ke tahap reviewer berikutnya) daripada bikin konfigurasi template baru.
            const waPayload = {
                nama_org: selectedItem.orgName,
                nama_proker: `Rencana Kerja Tahunan ${periodeAktif}`,
                reviewer: getRoleLabel(reviewingRole),
                catatan: finalNote,
                link_portal: window.location.origin
            };
            if (decision === 'REJECTED') {
                // Ditolak/butuh revisi -> beri tahu organisasi pengusul.
                sendWaNotification('REVISI', selectedItem.orgId, waPayload)
                    .catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
            } else if (isAllApproved) {
                // Tahap terakhir baru saja disetujui -> RKT sah penuh, beri tahu organisasi pengusul.
                sendWaNotification('APPROVED', selectedItem.orgId, waPayload)
                    .catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
            } else {
                // Disetujui tapi belum tahap terakhir -> beri tahu reviewer tahap berikutnya (sequential).
                const nextStageRole = APPROVAL_STAGE_ORDER[stageIdx + 1];
                if (nextStageRole) {
                    sendWaNotification('SURAT_BARU_MASUK', WA_ROLE_KEY_MAP[nextStageRole] || nextStageRole, {
                        nama_org: selectedItem.orgName,
                        hal_surat: `RKT "${selectedItem.orgName}" menunggu review tahap ${getRoleLabel(nextStageRole)}`,
                        tujuan: getRoleLabel(nextStageRole),
                        link_portal: window.location.origin
                    }).catch(err => console.error("Gagal kirim notifikasi WA RKT:", err));
                }
            }

            logActivity(`${decision === 'APPROVED' ? 'Menyetujui' : 'Menolak'} tahap ${getRoleLabel(reviewingRole)} untuk RKT "${selectedItem.orgName}"${isAllApproved ? ' — seluruh tahap disetujui, RKT disahkan' : ''}`)
                .catch(err => console.error("Gagal mencatat log aktivitas:", err));

            showToast('Review berhasil disimpan.');
            closeReviewModal();

        } catch (error) { showToast(error?.code === 'permission-denied' ? 'Akun Anda tidak berwenang menyimpan keputusan ini (ditolak aturan basis data).' : 'Gagal menyimpan review: ' + (error?.message || 'kesalahan tidak dikenal'), 'error'); }
        finally { setIsProcessing(false); }
    };

    // PERBAIKAN (audit menyeluruh 2026-07-30): aksi "Cabut Persetujuan" — satu-satunya cara
    // membatalkan tahap yang sudah APPROVED setelah RKT sah penuh. Sengaja dipisah dari
    // handleSubmitReview: wajib alasan, wajib konfirmasi via ConfirmDialog, dan tercatat
    // di log aktivitas (logActivity) supaya jejaknya jelas.
    const openRevokeConfirm = (item, roleKey) => {
        setRevokeTarget({ item, roleKey });
        setRevokeReason('');
    };

    const closeRevokeConfirm = () => {
        if (isRevoking) return;
        setRevokeTarget(null);
        setRevokeReason('');
    };

    const handleRevokeApproval = async () => {
        if (!revokeTarget) return;
        if (!revokeReason.trim()) {
            return showToast("Wajib mengisi alasan pencabutan persetujuan!", "error");
        }

        const { item, roleKey } = revokeTarget;
        setIsRevoking(true);
        try {
            const docRef = doc(db, 'rkt_submissions', item.id);
            const now = new Date().toISOString();
            const note = `[CABUT PERSETUJUAN] ${revokeReason.trim()}`;

            const updates = {
                [`approvals.${roleKey}.status`]: 'REJECTED',
                [`approvals.${roleKey}.note`]: note,
                [`approvals.${roleKey}.reviewedAt`]: now,
                [`approvals.${roleKey}.reviewerName`]: profil.namaTampilan,
                status: 'PENDING_REVIEW',
                // Pagu final wajib dikosongkan bersamaan agar tidak ada UI yang menampilkan
                // angka pagu "disetujui Banggar" yang sudah tidak valid.
                finalBudgetLimit: null,
                history: arrayUnion({
                    action: 'REVOKE_APPROVAL', actor: profil.namaTampilan, role: getRoleLabel(roleKey),
                    timestamp: now, note, version: item.currentVersion
                })
            };

            await updateDoc(docRef, updates);
            await logActivity(`Cabut persetujuan RKT tahap ${getRoleLabel(roleKey)} untuk "${item.orgName}" — alasan: ${revokeReason.trim()}`);
            showToast("Persetujuan berhasil dicabut.");
            setRevokeTarget(null);
            setRevokeReason('');
        } catch (error) {
            showToast(error?.code === 'permission-denied' ? 'Akun Anda tidak berwenang mencabut persetujuan ini (ditolak aturan basis data).' : 'Gagal mencabut persetujuan: ' + (error?.message || 'kesalahan tidak dikenal'), 'error');
        } finally {
            setIsRevoking(false);
        }
    };

    const sendComment = async () => {
        if (!chatMsg.trim() || !selectedItem) return;
        const newComment = {
            id: Date.now().toString(), text: chatMsg, sender: profil.namaTampilan,
            role: getRoleLabel(reviewingRole || activePermissionKey).toUpperCase(), timestamp: new Date().toISOString()
        };
        try {
            await updateDoc(doc(db, 'rkt_submissions', selectedItem.id), { comments: arrayUnion(newComment) });
            setChatMsg('');
        } catch (e) { showToast('Gagal mengirim pesan.', 'error'); }
    };

    // Esc menutup modal review (kecuali saat memproses atau saat dialog cabut persetujuan terbuka)
    useEffect(() => {
        if (!isModalOpen) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape' && !isProcessing && !revokeTarget) {
                setIsModalOpen(false);
                document.body.style.overflow = '';
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isModalOpen, isProcessing, revokeTarget]);

    // Pastikan gulir halaman pulih bila pengguna berpindah halaman saat modal masih terbuka.
    useEffect(() => () => { document.body.style.overflow = ''; }, []);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [selectedItem?.comments, modalTab]);

    // --- UI COMPONENTS ---
    const StatusCell = ({ item, roleKey }) => {
        const statusData = item.approvals?.[roleKey];
        const canEdit = myPermissions[roleKey];
        const status = statusData?.status || 'WAITING';
        // PERBAIKAN (audit menyeluruh 2026-07-30): setelah RKT sah penuh, jangan tampilkan
        // tombol "Ubah" biasa lagi — ganti dengan aksi "Cabut Persetujuan" yang terpisah
        // & lebih berat (wajib alasan + konfirmasi), agar tidak bisa dibuka ulang secara kasual.
        const isFullyApproved = item.status === 'APPROVED';

        // Tahap sebelumnya harus disetujui dulu (ditegakkan di handleSubmitReview); jangan tawarkan tombol Review yang pasti ditolak.
        const blockedBy = APPROVAL_STAGE_ORDER.slice(0, Math.max(APPROVAL_STAGE_ORDER.indexOf(roleKey), 0)).find(r => item.approvals?.[r]?.status !== 'APPROVED');
        const isBlocked = canEdit && !isFullyApproved && status === 'WAITING' && !!blockedBy;

        let style = { bg: '#f1f5f9', color: '#64748b', icon: <Clock size={14}/>, border: '#e2e8f0', text: 'Menunggu' };
        if (status === 'APPROVED') style = { bg: '#dcfce7', color: '#166534', icon: <CheckCircle size={14}/>, border: '#bbf7d0', text: 'Disetujui' };
        if (status === 'REJECTED') style = { bg: '#fee2e2', color: '#991b1b', icon: <XCircle size={14}/>, border: '#fecaca', text: 'Ditolak' };

        return (
            <div style={{display: 'flex', justifyContent: 'center'}}>
                {canEdit && isFullyApproved ? (
                    <button
                        onClick={() => openRevokeConfirm(item, roleKey)}
                        style={{ ...styles.actionBtn, background: '#FFF', color: '#dc2626', border: '1px solid #fecaca' }}
                        title="RKT sudah sah sepenuhnya. Aksi ini membatalkan persetujuan tahap ini."
                    >
                        Cabut Persetujuan
                    </button>
                ) : isBlocked ? (
                    <div style={{...styles.statusBadge, background: '#f8fafc', color: '#94a3b8', border: '1px dashed #cbd5e1', cursor: 'default'}} title={`Menunggu tahap ${getRoleLabel(blockedBy)} disetujui lebih dulu`}>
                        <Clock size={14}/> <span>Antre</span>
                    </div>
                ) : canEdit ? (
                    <button
                        onClick={() => openReviewModal(item, roleKey)}
                        style={{
                            ...styles.actionBtn,
                            background: status === 'WAITING' ? '#2563eb' : '#FFF',
                            color: status === 'WAITING' ? '#FFF' : '#2563eb',
                            border: `1px solid ${status === 'WAITING' ? '#2563eb' : '#e2e8f0'}`
                        }}
                    >
                        {status === 'WAITING' ? 'Review' : 'Ubah'}
                    </button>
                ) : (
                    <div 
                        style={{...styles.statusBadge, background: style.bg, color: style.color, border: `1px solid ${style.border}`, cursor: 'default'}} 
                        title={statusData?.reviewerName ? `Direview oleh: ${statusData.reviewerName}` : 'Menunggu Review'}
                    >
                        {style.icon} <span>{style.text}</span>
                    </div>
                )}
            </div>
        );
    };

    if (loading) return <div style={styles.loadingContainer}><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="denied-card">
                    <div className="icon-wrap-denied"><LockKeyhole size={40} color="#ef4444" /></div>
                    <h2>Akses Terkunci</h2>
                    <p style={{color: '#64748b', lineHeight: 1.6}}>Anda bukan verifikator RKT. Hanya pengurus BEM Pusat yang berwenang (Kemendagri, Sekretaris Jenderal, Bendahara) dan Badan Anggaran DPM yang dapat membuka halaman ini.</p>
                    <button className="ab-btn" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali ke Dashboard</button>
                </div>
            </div>
        );
    }

    const renderFiles = selectedItem?.currentFiles || (selectedItem?.versions ? selectedItem.versions[selectedItem.versions.length - 1]?.uploadedFiles : []);

    return (
        <div style={styles.container} className="page-container">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* PERBAIKAN (audit menyeluruh 2026-07-30): konfirmasi wajib + alasan untuk aksi
                "Cabut Persetujuan" pada RKT yang sudah sah, supaya tidak bisa terjadi tanpa sengaja. */}
            <ConfirmDialog
                open={!!revokeTarget}
                title="Cabut Persetujuan RKT?"
                danger
                isProcessing={isRevoking}
                confirmLabel="Ya, Cabut Persetujuan"
                cancelLabel="Batal"
                onCancel={closeRevokeConfirm}
                onConfirm={handleRevokeApproval}
                message={
                    <div style={{ textAlign: 'left' }}>
                        <p style={{ margin: '0 0 12px' }}>
                            Tindakan ini akan membatalkan status <strong>{revokeTarget ? getRoleLabel(revokeTarget.roleKey) : ''}</strong> yang
                            sudah disetujui untuk <strong>{revokeTarget?.item?.orgName}</strong>, mengembalikan status RKT ke
                            <em> Menunggu Review</em>, dan mengosongkan pagu final yang sudah ditetapkan. Organisasi mungkin sudah mulai
                            menyusun Program Kerja berdasarkan pagu ini — gunakan hanya jika benar-benar diperlukan.
                        </p>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: 6, color: '#334155' }}>
                            Alasan Pencabutan (wajib)
                        </label>
                        <textarea
                            rows={3}
                            value={revokeReason}
                            onChange={(e) => setRevokeReason(e.target.value)}
                            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '0.9rem', boxSizing: 'border-box' }}
                            placeholder="Jelaskan alasan pencabutan persetujuan..."
                        />
                    </div>
                }
            />

            <div style={{maxWidth: 1200, margin: '0 auto'}}>
                {/* --- Header Area --- */}
                <div style={styles.header} className="header-responsive">
                    <div>
                        <h1 style={styles.title} className="page-title">Verifikasi RKT Tahunan</h1>
                        <p style={styles.subtitle}>Sistem Monitoring & Evaluasi Periode {selectedPeriod}{selectedPeriod !== periodeAktif ? ' (Arsip)' : ''}</p>
                    </div>
                    
                    <div style={styles.legendBox} className="legend-box">
                        <div style={{fontSize: '0.75rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8}}>Otoritas Akun Anda</div>
                        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
                            {Object.entries(myPermissions).map(([key, has]) => has && (
                                <span key={key} style={styles.permBadge}>
                                    <CheckCircle2 size={14}/> {getRoleLabel(key)}
                                </span>
                            ))}
                            {Object.values(myPermissions).every(v => !v) && (
                                <span style={{...styles.permBadge, background: '#fef2f2', color: '#ef4444', border: 'none'}}>Tidak Memiliki Otoritas</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- Filter & Controls --- */}
                <div style={styles.controls} className="controls-responsive">
                    <div style={styles.searchBox} className="search-box-wrap">
                        <Search size={18} color="#94a3b8" />
                        <input maxLength={300} 
                            placeholder="Cari Organisasi Pengusul..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            style={styles.searchInput}
                        />
                    </div>
                    
                    {/* PERBAIKAN (audit menyeluruh 2026-07-30): selector periode agar RKT periode lama
                        tetap terjangkau/reviewable setelah activePeriod berganti di SystemConfig. */}
                    {periodOptions.length > 1 && (
                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }} className="filter-wrapper">
                            <Calendar size={18} color="#64748b" style={{ position: 'absolute', left: '16px', pointerEvents: 'none' }} />
                            <select
                                value={selectedPeriod}
                                onChange={(e) => setSelectedPeriod(e.target.value)}
                                style={styles.filterSelect}
                                className="filter-dropdown"
                            >
                                {periodOptions.map(p => <option key={p} value={p}>Periode {p}{p === periodeAktif ? ' (Aktif)' : ''}</option>)}
                            </select>
                            <ChevronDown size={18} color="#64748b" style={{ position: 'absolute', right: '16px', pointerEvents: 'none' }} />
                        </div>
                    )}

                    {/* INI KUNCI PERBAIKANNYA: Bungkus khusus untuk dropdown */}
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }} className="filter-wrapper">
                        {/* Ikon Filter di kiri */}
                        <Filter size={18} color="#64748b" style={{ position: 'absolute', left: '16px', pointerEvents: 'none' }} />
                        
                        <select 
                            value={filterStatus} 
                            onChange={(e) => setFilterStatus(e.target.value)} 
                            style={styles.filterSelect}
                            className="filter-dropdown"
                        >
                            <option value="ALL">Semua Dokumen</option>
                            {activePermissionKey && <option value="NEED_MY_ACTION">Butuh Review Saya</option>}
                            <option value="PENDING_REVIEW">Menunggu Review Total</option>
                            <option value="APPROVED">Telah Disetujui (Sah)</option>
                        </select>
                        
                        {/* Ikon Panah kustom di kanan */}
                        <ChevronDown size={18} color="#64748b" style={{ position: 'absolute', right: '16px', pointerEvents: 'none' }} />
                    </div>
                </div>

                {/* --- Table Card --- */}
                <div style={styles.tableCard}>
                    <div className="table-scroll-wrapper" style={{overflowX: 'auto', WebkitOverflowScrolling: 'touch'}}>
                        <table className="table" style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={{paddingLeft: 24, minWidth: 250}}>Organisasi Pengusul</th>
                                    <th style={{textAlign: 'center', minWidth: 100}}>Versi</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Dagri</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Sekjen</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Bendahara</th>
                                    <th style={{textAlign: 'center', minWidth: 130}}>Banggar</th>
                                    <th style={{textAlign: 'center', minWidth: 80}}>Final</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredList.map(item => {
                                    const isRejected = Object.values(item.approvals || {}).some(x => x?.status === 'REJECTED');
                                    return (
                                        <tr key={item.id} className="table-row">
                                            <td style={{paddingLeft: 24}}>
                                                <div style={{fontWeight: 800, color: '#0f172a', fontSize: '1rem'}}>{item.orgName}</div>
                                                <div style={styles.moneyMeta}>
                                                    <DollarSign size={12}/> Plafon: Rp {formatRp(item.proposedBudgetTotal || 0)}
                                                </div>
                                                <div style={{marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: '#64748b'}}>
                                                    <Layers size={14}/> {item.currentFiles?.length || 0} dokumen lampiran
                                                </div>
                                            </td>
                                            <td style={{textAlign: 'center'}}>
                                                <span style={styles.versionBadge}>V{item.currentVersion || 1}</span>
                                                <div style={{fontSize:'0.7rem', color:'#94a3b8', marginTop: 8, fontWeight: 500}}>
                                                    {getUploadedAt(item) ? new Date(getUploadedAt(item)).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                                </div>
                                            </td>
                                            <td><StatusCell item={item} roleKey="bem_dagri"/></td>
                                            <td><StatusCell item={item} roleKey="bem_sekjen"/></td>
                                            <td><StatusCell item={item} roleKey="bem_bendahara"/></td>
                                            <td><StatusCell item={item} roleKey="dpm_banggar"/></td>
                                            <td style={{textAlign: 'center'}}>
                                                <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                                                    {item.status === 'APPROVED' ? (
                                                        <div style={{background: '#dcfce7', padding: 6, borderRadius: '50%'}}><CheckCircle size={20} color="#16a34a"/></div>
                                                    ) : isRejected ? (
                                                        <div style={{background: '#fee2e2', padding: 6, borderRadius: '50%'}} title="Ada Penolakan"><AlertCircle size={20} color="#dc2626"/></div>
                                                    ) : (
                                                        <div style={styles.dotPendingContainer} title="Sedang Berproses">
                                                            <div className="pulse-dot"></div>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                                {filteredList.length === 0 && (
                                    <tr>
                                        <td colSpan="7" style={{textAlign: 'center', padding: '60px 20px'}}>
                                            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
                                                <div style={{background: '#f1f5f9', padding: 16, borderRadius: '50%', marginBottom: 12}}>
                                                    <FileCheck size={32} color="#cbd5e1"/>
                                                </div>
                                                <span style={{fontSize: '0.9rem', fontWeight: 600, color: '#64748b'}}>Tidak ada dokumen RKT yang ditemukan.</span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* --- MODAL COCKPIT (THE REVIEW STATION) --- */}
            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay} className="modal-overlay-responsive">
                    <div style={styles.modalBox} className="modal-box-responsive">
                        
                        {/* Modal Header */}
                        <div style={styles.modalHeader} className="modal-header-responsive">
                            <div>
                                <h2 style={{margin: 0, fontSize: '1.4rem', color: '#0f172a', fontWeight: 800, lineHeight: 1.2}}>{selectedItem.orgName}</h2>
                                <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap'}}>
                                    <span style={styles.versionTag}>V{selectedItem.currentVersion}</span>
                                    <span style={{fontSize: '0.8rem', color: '#64748b'}}>
                                        Bertindak sebagai: <strong style={{color: '#2563eb'}}>{getRoleLabel(reviewingRole)}</strong>
                                    </span>
                                </div>
                            </div>
                            <button aria-label="Tutup" onClick={closeReviewModal} style={styles.closeBtn} className="close-btn-mobile"><XCircle size={28}/></button>
                        </div>

                        {/* Tabs */}
                        <div style={styles.tabContainer} className="tab-container-responsive">
                            {[
                                { id: 'INFO', label: 'Info', icon: <Info size={18} /> },
                                { id: 'REVIEW', label: 'Form Keputusan', icon: <ClipboardCheck size={18} /> },
                                { id: 'DISKUSI', label: `Diskusi ${selectedItem.comments?.length > 0 ? `(${selectedItem.comments.length})` : ''}`, icon: <MessageCircle size={18} /> },
                                { id: 'HISTORY', label: 'Log', icon: <ScrollText size={18} /> }
                            ].map(tab => (
                                <button 
                                    key={tab.id}
                                    onClick={() => setModalTab(tab.id)} 
                                    style={modalTab === tab.id ? styles.tabActive : styles.tab}
                                    className="tab-btn-responsive"
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                                        {React.cloneElement(tab.icon, { 
                                            // Efek warna dinamis: Ikon ikut berubah warna saat tab aktif
                                            color: modalTab === tab.id ? '#2563eb' : '#64748b',
                                            strokeWidth: modalTab === tab.id ? 2.5 : 2
                                        })}
                                        <span>{tab.label}</span>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Modal Body Grid */}
                        <div style={styles.modalGrid} className="responsive-modal-grid">
                            
                            {/* KIRI: PANEL PENDUKUNG (File & Stat) */}
                            {modalTab !== 'HISTORY' && (
                                <div style={styles.leftPanel} className="left-panel-responsive">
                                    <QuickStats uploadedAt={getUploadedAt(selectedItem)} history={selectedItem.history} />
                                    
                                    {/* Multi-File Viewer */}
                                    <div style={{...styles.pdfCard, padding: 20}}>
                                        <h4 style={{fontSize: '0.8rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 16}}>Dokumen Pengajuan</h4>
                                        <div style={{display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 250, overflowY: 'auto', paddingRight: 4}}>
                                            {renderFiles && renderFiles.length > 0 ? (
                                                renderFiles.map((docItem, idx) => (
                                                    <a key={idx} href={safeHref(docItem.fileUrl)} target="_blank" rel="noreferrer" style={styles.fileLinkBox} className="file-link-hover">
                                                        <FileText size={18} color="#2563eb" style={{flexShrink: 0}}/>
                                                        <span style={{whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{docItem.originalName || docItem.fileName}</span>
                                                        <ExternalLink size={14} color="#94a3b8" style={{marginLeft: 'auto', flexShrink: 0}}/>
                                                    </a>
                                                ))
                                            ) : selectedItem.currentFileUrl ? (
                                                <a href={safeHref(selectedItem.currentFileUrl)} target="_blank" rel="noreferrer" style={styles.fileLinkBox} className="file-link-hover">
                                                    <FileText size={18} color="#2563eb" />
                                                    <span>Dokumen Proposal (Legacy)</span>
                                                    <ExternalLink size={14} color="#94a3b8" style={{marginLeft: 'auto'}}/>
                                                </a>
                                            ) : (
                                                <span style={{fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic'}}>File tidak ditemukan.</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Budget Info */}
                                    <div style={{marginTop: 24}}>
                                        <h4 style={{fontSize: '0.8rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12}}>Ringkasan Anggaran</h4>
                                        <div style={styles.budgetHighlightCard}>
                                            <div style={styles.budgetLabel}>Pagu Diajukan (Rp)</div>
                                            <div style={styles.budgetValue}>{formatRp(selectedItem.proposedBudgetTotal || 0)}</div>
                                            
                                            {selectedItem.finalBudgetLimit > 0 && (
                                                <div style={{marginTop: 16, paddingTop: 16, borderTop: '1px dashed #e2e8f0'}}>
                                                    <div style={styles.budgetLabel}>Disetujui Banggar</div>
                                                    <div style={{...styles.budgetValue, color:'#16a34a'}}>{formatRp(selectedItem.finalBudgetLimit)}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div style={{marginTop: 24}}>
                                        <RevisionHistoryWidget history={selectedItem.history} />
                                    </div>
                                </div>
                            )}

                            {/* KANAN: KONTEN UTAMA SESUAI TAB */}
                            <div style={modalTab === 'HISTORY' ? {padding: '40px 24px', overflowY:'auto', gridColumn: '1 / -1', background: '#f8fafc'} : styles.rightPanel} className="right-panel-responsive">
                                
                                {modalTab === 'INFO' && (
                                    <div style={{padding: '32px 24px'}} className="mobile-pad">
                                        <div style={styles.infoBox}>
                                            <h4 style={{margin: '0 0 20px', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800}}>Detail Administrasi</h4>
                                            <div style={styles.metaRow}><Building2 size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Organisasi</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{selectedItem.orgName}</span></div>
                                            <div style={styles.metaRow}><Calendar size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Periode</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{selectedItem.periode}</span></div>
                                            <div style={styles.metaRow}><History size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Versi</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>V{selectedItem.currentVersion}</span></div>
                                            <div style={styles.metaRow}><Clock size={18} color="#64748b" style={{flexShrink:0}}/> <span style={{width: 100, fontWeight: 700}}>Diunggah pd</span>: <span style={{color: '#0f172a', fontWeight: 600, flex:1}}>{formatDate(getUploadedAt(selectedItem))}</span></div>
                                        </div>
                                        
                                        <div style={{marginTop: 40}}>
                                            <h4 style={{margin: '0 0 20px', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800}}>Status Persetujuan Kolektif</h4>
                                            <div style={styles.statusGrid} className="status-grid-responsive">
                                                {['bem_dagri', 'bem_sekjen', 'bem_bendahara', 'dpm_banggar'].map(r => {
                                                    const d = selectedItem.approvals?.[r] || { status: 'WAITING' };
                                                    return (
                                                        <div key={r} style={{padding: 16, border: '1px solid #e2e8f0', borderRadius: 16, background: d.status==='APPROVED'?'#f0fdf4': d.status==='REJECTED'?'#fef2f2':'#fff'}}>
                                                            <div style={{fontSize:'0.75rem', fontWeight:800, color:'#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px'}}>{getRoleLabel(r)}</div>
                                                            <div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize:'0.9rem', fontWeight:800, color: d.status==='APPROVED'?'#16a34a': d.status==='REJECTED'?'#dc2626':'#64748b'}}>
                                                                {d.status === 'APPROVED' ? <CheckCircle2 size={18}/> : d.status === 'REJECTED' ? <XCircle size={18}/> : <Clock size={18}/>}
                                                                {STATUS_ID[d.status] || 'Menunggu'}
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'REVIEW' && (
                                    <div style={{padding: '32px 24px'}} className="mobile-pad">
                                        <h4 style={{fontSize: '1.3rem', color: '#0f172a', fontWeight: 800, marginBottom: 24}}>Form Keputusan Review</h4>
                                        
                                        {(reviewingRole === 'bem_bendahara' || reviewingRole === 'dpm_banggar') && (
                                            <div style={{marginBottom: 32, background: '#f0fdf4', padding: 20, borderRadius: 16, border: '1px solid #bbf7d0'}}>
                                                <label style={{...styles.label, color: '#166534', fontSize: '0.95rem'}}>
                                                    {reviewingRole === 'dpm_banggar' ? 'Penetapan Pagu Final Organisasi' : 'Rekomendasi Nominal Anggaran'}
                                                </label>
                                                <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 12}}>
                                                    <span style={{fontWeight: 800, color: '#16a34a', fontSize: '1.3rem'}}>Rp</span>
                                                    <input maxLength={300} 
                                                        type="text" 
                                                        style={{...styles.input, fontWeight: 800, fontSize:'1.4rem', border: 'none', background: 'transparent', borderBottom: '3px solid #16a34a', borderRadius: 0, padding: '4px 0', color: '#0f172a'}} 
                                                        placeholder="0"
                                                        value={budgetInput}
                                                        onChange={handleBudgetChange}
                                                    />
                                                </div>
                                                <small style={{color:'#15803d', fontWeight: 500, display: 'block', marginTop: 12, lineHeight: 1.4}}>
                                                    {reviewingRole === 'dpm_banggar' ? 'Peringatan: Nominal ini akan mengunci batas maksimal input proker Ormawa.' : 'Nominal ini akan menjadi referensi bagi Banggar DPM.'}
                                                </small>
                                            </div>
                                        )}

                                        <div style={{marginBottom: 24}}>
                                            <label style={styles.label}>Pilih Tag Cepat (Alasan Utama)</label>
                                            <div style={{display:'flex', flexWrap:'wrap', gap: 10, marginTop: 10}}>
                                                {['Format Salah', 'Anggaran Tidak Rasional', 'Typo/Ejaan', 'Tanda Tangan Kurang', 'Program Tidak Sesuai GBHK'].map(tag => (
                                                    <button key={tag} type="button" aria-pressed={quickTags.includes(tag)} onClick={() => handleTagClick(tag)} style={quickTags.includes(tag) ? styles.tagActive : styles.tag}>{tag}</button>
                                                ))}
                                            </div>
                                        </div>

                                        <div style={{marginBottom: 24}}>
                                            <label style={styles.label}>Catatan Detail (Wajib jika menolak)</label>
                                            <textarea rows={5} style={{...styles.textArea, marginTop: 10}} placeholder="Tuliskan masukan spesifik untuk direvisi..." value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} />
                                        </div>

                                        <div style={{marginBottom: 32}}>
                                            <label style={styles.label}>Upload File Coretan (Opsional)</label>
                                            <div style={styles.uploadArea}>
                                                <UploadCloud size={28} color="#94a3b8" style={{marginBottom: 12}}/> 
                                                <label htmlFor="feedbackFile" style={{cursor:'pointer', fontSize:'0.9rem', color:'#2563eb', fontWeight: 700, display: 'block'}}>
                                                    {feedbackFile ? feedbackFile.name : 'Pilih file PDF feedback'}
                                                </label>
                                                <input type="file" id="feedbackFile" accept="application/pdf" hidden onChange={e=>{ const f = e.target.files[0]; if (f && f.type !== 'application/pdf') { showToast('Berkas coretan harus berformat PDF.', 'error'); e.target.value = ''; return; } setFeedbackFile(f || null); }}/>
                                                {feedbackFile && <button type="button" onClick={()=>setFeedbackFile(null)} style={{marginTop: 12, background:'#fef2f2', border:'none', color:'#ef4444', padding: '6px 16px', borderRadius: 20, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer'}}>Batal Upload</button>}
                                            </div>
                                        </div>

                                        <div style={{display:'flex', gap: 16}} className="action-buttons-mobile">
                                            <button onClick={()=>handleSubmitReview('REJECTED')} disabled={isProcessing} style={styles.btnReject}>{isProcessing ? <Loader2 className="spin" size={18}/> : <XCircle size={18}/>} Tolak / Revisi</button>
                                            <button onClick={()=>handleSubmitReview('APPROVED')} disabled={isProcessing} style={styles.btnApprove}>{isProcessing ? <Loader2 className="spin" size={18}/> : <CheckCircle2 size={18}/>} Sahkan Dokumen</button>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'DISKUSI' && (
                                    <div style={{height: '100%', display:'flex', flexDirection:'column'}}>
                                        <div style={{flex:1, overflowY:'auto', padding: '24px 16px', background: '#f8fafc'}} ref={chatContainerRef}>
                                            {selectedItem.comments?.length > 0 ? (
                                                selectedItem.comments.map((c, i) => <ChatBubble key={i} comment={c} isMe={c.role !== 'ORMAWA'} />)
                                            ) : (
                                                <div style={{textAlign: 'center', color: '#94a3b8', marginTop: 60}}>
                                                    <MessageSquare size={48} style={{opacity: 0.3, marginBottom: 16}}/>
                                                    <p style={{fontSize: '1.1rem', color: '#64748b', fontWeight: 600}}>Belum ada obrolan.</p>
                                                    <p style={{fontSize: '0.9rem', padding: '0 20px'}}>Mulai diskusi dengan Ormawa jika ada hal yang kurang jelas.</p>
                                                </div>
                                            )}
                                        </div>
                                        <div style={styles.chatInputArea} className="chat-input-mobile">
                                            <input maxLength={300} style={styles.chatInput} value={chatMsg} onChange={e=>setChatMsg(e.target.value)} placeholder="Ketik pesan..." onKeyDown={e=>e.key==='Enter' && sendComment()}/>
                                            <button aria-label="Kirim" onClick={sendComment} style={styles.chatSendBtn}><Send size={18}/></button>
                                        </div>
                                    </div>
                                )}

                                {modalTab === 'HISTORY' && (
                                    <div style={{maxWidth: 800, margin: '0 auto', paddingBottom: 40}}>
                                        <h3 style={{fontSize: '1.2rem', color: '#0f172a', fontWeight: 800, marginBottom: 24}}>Log Aktivitas Sistem</h3>
                                        <div style={{paddingLeft: 4}}>
                                            {selectedItem.history?.slice().reverse().map((log, i, arr) => (
                                                <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            <InlineCss css={INLINE_CSS_2} />
        </div>
    );
};

// --- STYLES (PURE INLINE APPROACH) ---

export default RktVerifikasi;