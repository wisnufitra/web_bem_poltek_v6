// src/pages/admin/manajemen-rkt/RktProgramList.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../../firebase/firebaseConfig';
import {
    collection, query, where, doc, addDoc, deleteDoc, onSnapshot, getDoc, getDocs, runTransaction
} from 'firebase/firestore';
import { useAdmin } from '../../../layouts/AdminLayout';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Calendar,
  Pencil,
  Loader2,
  MapPin,
  Search,
  LayoutGrid,
  List,
  Users,
  Lock,
  Download,
  PieChart,
  Copy,
  ArrowRight,
  FileText,
  Save,
  X,
} from 'lucide-react';
import { reportSnapshotError } from '../../../utils/snapshotError';
import InlineCss from '../../../components/common/InlineCss';
import { globalCss } from './RktProgramList.styles';
import { Toast } from '../../../components/common/Toast';
import ConfirmDialog from '../../../components/common/ConfirmDialog';
import { bolehMengajukan } from '../../../utils/jabatan';
import BannerHanyaLihat from '../../../components/common/BannerHanyaLihat';
import { periodeAktifDari } from '../../../utils/periode';

// Label status penanggalan (Dagri) berbahasa Indonesia.
const DAGRI_LABEL = {
    WAITING_DAGRI: 'Menunggu Dagri',
    WAITING_RESCHEDULE_DAGRI: 'Menunggu Persetujuan Perubahan',
    APPROVED_DAGRI: 'Jadwal Disetujui',
    REJECTED_DAGRI: 'Ditolak Dagri'
};
const getDagriLabel = (s) => DAGRI_LABEL[s] || 'Menunggu Dagri';
const getDagriTone = (s) => {
    if (s === 'APPROVED_DAGRI') return { background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' };
    if (s === 'REJECTED_DAGRI') return { background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' };
    return { background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' };
};

// Pesan galat tulis yang jujur: aturan basis data menolak (permission-denied) bukan "kesalahan server".
const describeWriteError = (error, fallback) => {
    if (error?.code === 'permission-denied') return "Akun Anda tidak berwenang melakukan perubahan ini (ditolak aturan basis data). Hubungi admin pusat.";
    if (error?.code === 'unavailable') return "Koneksi bermasalah. Periksa internet Anda lalu coba lagi.";
    return fallback;
};

const RktProgramList = () => {
    const { profil, sysConfig, activeRole } = useAdmin(); 
    const navigate = useNavigate();
    
    // --- STATE DATA ---
    const [loading, setLoading] = useState(true);
    const [rktData, setRktData] = useState(null); 
    const [programs, setPrograms] = useState([]);
    const [divisions, setDivisions] = useState([]); 
    const [toast, setToast] = useState(null);

    const activePeriod = periodeAktifDari(sysConfig);
    const myOrgId = activeRole?.entity_id;
    const myOrgName = activeRole?.entity_name;

    // PERBAIKAN (audit menyeluruh 2026-07-30): activePeriod di SystemConfig bisa berubah
    // sewaktu-waktu oleh Master. Tanpa selector ini, begitu periode berganti, seluruh data
    // RKT/proker periode sebelumnya jadi tidak terjangkau lagi lewat UI (datanya tetap ada
    // di Firestore, hanya query di bawah selalu mengunci ke activePeriod). selectedPeriod
    // memungkinkan admin memilih periode lama untuk ditinjau, defaultnya tetap activePeriod.
    const [selectedPeriod, setSelectedPeriod] = useState(activePeriod);
    const [availablePeriods, setAvailablePeriods] = useState([]);

    // --- STATE UI ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('ALL');
    const [viewMode, setViewMode] = useState('list'); 
    const [showAnalytics, setShowAnalytics] = useState(false);

    // --- STATE FORM & MODAL ---
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState(1); 
    const [isSaving, setIsSaving] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deleteModal, setDeleteModal] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [form, setForm] = useState({
        namaKegiatan: '', kategori: 'Rapat', penanggungJawab: '', 
        dateMode: 'TENTATIVE', bulanTentatif: '', 
        tglMulai: '', jamMulai: '', tglSelesai: '', jamSelesai: '',
        jadwalSeries: [], estimasiBiayaStr: '', lokasi: '', targetPeserta: '', deskripsi: ''
    });

    // Esc menutup formulir proker (kecuali saat menyimpan; dialog hapus ditangani ConfirmDialog sendiri)
    useEffect(() => {
        if (!isModalOpen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !isSaving && !deleteModal) setIsModalOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isModalOpen, isSaving, deleteModal]);

    const showToast = (msg, type = 'success') => setToast({ message: msg, type });
    const bolehKirim = profil?.role_global === 'master' || bolehMengajukan(activeRole);
    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);
    const parseRp = (str) => parseInt(str.toString().replace(/\D/g, '')) || 0;

    // --- CALCULATIONS ---
    const budgetLimit = rktData?.finalBudgetLimit || 0;
    // Program yang statusPenanggalan-nya REJECTED_DAGRI (ditolak/dibatalkan) tidak boleh
    // ikut menyerap pagu anggaran, sama seperti filter yang dipakai di KelolaPenanggalan.jsx.
    const usedBudget = programs.reduce((acc, curr) => curr.statusPenanggalan === 'REJECTED_DAGRI' ? acc : acc + (curr.estimasiBiaya || 0), 0);
    const remainingBudget = budgetLimit - usedBudget;
    const percentage = budgetLimit > 0 ? Math.min((usedBudget / budgetLimit) * 100, 100) : 0;

    const categoryStats = useMemo(() => {
        const stats = { 'Rapat': 0, 'Event': 0, 'Lomba': 0, 'Sosialisasi': 0, 'Lainnya': 0 };
        let maxVal = 0;
        programs.forEach(p => {
            // Selaras dengan usedBudget: proker yang ditolak Dagri tidak menyerap pagu, jadi jangan ikut persentase.
            if (p.statusPenanggalan === 'REJECTED_DAGRI') return;
            const cat = stats[p.kategori] !== undefined ? p.kategori : 'Lainnya';
            stats[cat] += (p.estimasiBiaya || 0);
            if (stats[cat] > maxVal) maxVal = stats[cat];
        });
        return { data: stats, max: maxVal };
    }, [programs]);

    // PERBAIKAN (audit menyeluruh 2026-07-30): ambil daftar periode yang pernah dipakai
    // organisasi ini (sekali baca, tidak perlu realtime) untuk mengisi dropdown selector.
    // activePeriod selalu disisipkan walau belum ada dokumen RKT untuk periode itu.
    useEffect(() => {
        if (!myOrgId) return;
        const fetchPeriods = async () => {
            try {
                const qPeriods = query(collection(db, 'rkt_submissions'), where('orgId', '==', myOrgId));
                const snap = await getDocs(qPeriods);
                const periods = Array.from(new Set(snap.docs.map(d => d.data().periode).filter(Boolean)));
                setAvailablePeriods(periods);
            } catch (e) { console.error("Gagal memuat daftar periode:", e); }
        };
        fetchPeriods();
    }, [myOrgId]);

    const periodOptions = useMemo(() => {
        return Array.from(new Set([activePeriod, ...availablePeriods])).sort().reverse();
    }, [activePeriod, availablePeriods]);

    // --- 1. FETCH DATA ---
    useEffect(() => {
        // Akun tanpa jabatan organisasi (mis. mahasiswa biasa): tidak ada yang dimuat. Dulu 'loading' dibiarkan true
        // sehingga halaman macet di "Memuat Data Program Kerja..." selamanya.
        if (!myOrgId) { setLoading(false); return; }
        if (!selectedPeriod) return;
        setLoading(true);

        const qRkt = query(collection(db, 'rkt_submissions'), where('orgId', '==', myOrgId), where('periode', '==', selectedPeriod));

        // Listener proker disimpan agar dilepas saat RKT berubah / komponen ditutup (dulu bocor: tiap snapshot RKT menambah listener baru).
        let unsubProg = null;
        let cancelled = false;
        const unsubRkt = onSnapshot(qRkt, (snap) => {
            if (unsubProg) { unsubProg(); unsubProg = null; }
            if (!snap.empty) {
                const data = { id: snap.docs[0].id, ...snap.docs[0].data() };
                setRktData(data);

                const qProg = query(collection(db, 'programs'), where('rktId', '==', data.id));
                unsubProg = onSnapshot(qProg, (snapProg) => {
                    const list = snapProg.docs.map(d => ({ id: d.id, ...d.data() }));
                    list.sort((a,b) => (a.timestampSort || '').localeCompare(b.timestampSort || ''));
                    setPrograms(list);
                    setLoading(false);
                }, (error) => { reportSnapshotError(error, 'pages/admin/manajemen-rkt/RktProgramList'); setLoading(false); });
            } else {
                setRktData(null);
                setPrograms([]);
                setLoading(false);
            }
        }, (error) => { reportSnapshotError(error, 'pages/admin/manajemen-rkt/RktProgramList'); setLoading(false); });

        const fetchDivs = async () => {
            try {
                const metaRef = doc(db, 'master_metadata', 'organization_structure');
                const metaSnap = await getDoc(metaRef);
                if (!cancelled && metaSnap.exists() && metaSnap.data().entities?.[myOrgId]) {
                    setDivisions(metaSnap.data().entities[myOrgId].divisions || []);
                }
            } catch (e) { console.error('Gagal memuat daftar divisi:', e); }
        };
        fetchDivs();

        return () => { cancelled = true; unsubRkt(); if (unsubProg) unsubProg(); };
    }, [myOrgId, selectedPeriod]);

    // --- 3. FILTER LOGIC ---
    const filteredPrograms = useMemo(() => {
        return programs.filter(p => {
            const matchSearch = p.namaKegiatan?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchCat = filterCategory === 'ALL' || p.kategori === filterCategory;
            return matchSearch && matchCat;
        });
    }, [programs, searchTerm, filterCategory]);

    // --- 4. ACTIONS ---
    const handleExportCSV = () => {
        if (programs.length === 0) return showToast("Tidak ada data untuk diekspor.", "error");
        // Tanda kutip di dalam sel digandakan; sel yang diawali = + - @ diberi awalan agar tidak dibaca sebagai rumus oleh Excel.
        const cell = (v) => {
            let s = String(v ?? '');
            if (/^[=+\-@]/.test(s)) s = "'" + s;
            return `"${s.replace(/"/g, '""')}"`;
        };
        const headers = ["Nama Kegiatan,Kategori,Divisi,Jadwal,Lokasi,Estimasi Biaya (Rp),Target Peserta,Status Jadwal"];
        const rows = programs.map(p => [p.namaKegiatan, p.kategori, p.penanggungJawab, p.dateDisplay, p.lokasi || '-', p.estimasiBiaya || 0, p.targetPeserta || '-', getDagriLabel(p.statusPenanggalan)].map(cell).join(','));
        // Blob (bukan data: URI) agar karakter '#' dan baris baru di dalam sel tidak memotong berkas; BOM supaya Excel membaca UTF-8.
        const blob = new Blob(["﻿" + headers.concat(rows).join("\r\n")], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Proker_${(myOrgName || 'organisasi').replace(/[\\/:*?"<>|\s]+/g, '_')}_${selectedPeriod.replace('/','-')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const handleDuplicate = async (program) => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        if (sysConfig?.allowProgramInput === false) return showToast("Sesi input ditutup.", "error");
        if (budgetLimit > 0 && (usedBudget + (program.estimasiBiaya || 0)) > budgetLimit) {
            return showToast("Gagal duplikasi: Sisa anggaran tidak cukup.", "error");
        }
        try {
            const { id, catatanReschedule, ...rest } = program;
            const newProgram = {
                ...rest,
                namaKegiatan: `${program.namaKegiatan} (Salinan)`,
                createdAt: new Date().toISOString(),
                // Salinan adalah kegiatan baru: jadwalnya wajib menunggu persetujuan Dagri lagi. Dulu status "disetujui"/"ditolak"
                // dan gembok jadwal ikut tersalin sehingga salinan lolos tanpa pernah diperiksa Dagri.
                statusPenanggalan: 'WAITING_DAGRI',
                isScheduleLocked: false,
                catatanDagri: ''
            };
            await addDoc(collection(db, 'programs'), newProgram);
            showToast("Kegiatan berhasil diduplikasi. Jadwalnya perlu disetujui Dagri.");
        } catch (error) { showToast(describeWriteError(error, "Gagal menduplikasi."), "error"); }
    };

    const handleEdit = (program) => {
        setEditingId(program.id);
        setForm({
            namaKegiatan: program.namaKegiatan || '', 
            kategori: program.kategori || 'Rapat',
            penanggungJawab: program.penanggungJawab || '',
            dateMode: program.dateMode || 'TENTATIVE',
            bulanTentatif: program.bulanTentatif || '',
            tglMulai: program.tglMulai || '', jamMulai: program.jamMulai || '',
            tglSelesai: program.tglSelesai || '', jamSelesai: program.jamSelesai || '',
            jadwalSeries: (program.jadwalSeries || []).map(item => ({
                tgl: item.tgl || '', jamMulai: item.jamMulai || '', jamSelesai: item.jamSelesai || '', lokasi: item.lokasi || ''
            })),
            estimasiBiayaStr: program.estimasiBiaya ? new Intl.NumberFormat('id-ID').format(program.estimasiBiaya) : '',
            lokasi: program.lokasi || '', targetPeserta: program.targetPeserta || '', deskripsi: program.deskripsi || ''
        });
        setActiveTab(1);
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        if (sysConfig?.allowProgramInput === false) return showToast("Sesi input ditutup oleh Admin Pusat.", "error");
        if (!form.namaKegiatan.trim() || !form.estimasiBiayaStr || !form.penanggungJawab) return showToast("Lengkapi nama kegiatan, divisi, dan biaya.", "error");
        if (form.dateMode === 'RANGE' && form.tglMulai && form.tglSelesai && form.tglSelesai < form.tglMulai) return showToast("Hari terakhir tidak boleh lebih awal dari hari pertama.", "error");
        if (form.dateMode === 'SINGLE' && form.tglMulai && form.jamMulai && form.jamSelesai && form.jamSelesai < form.jamMulai) return showToast("Jam selesai tidak boleh lebih awal dari jam mulai.", "error");
        if (form.dateMode === 'SERIES' && form.jadwalSeries.some(s => !s.tgl)) return showToast("Ada pertemuan yang tanggalnya belum diisi.", "error");

        const cost = parseRp(form.estimasiBiayaStr);
        let projectedTotal = usedBudget;
        
        if (editingId) {
            const oldItem = programs.find(p => p.id === editingId);
            projectedTotal -= (oldItem?.estimasiBiaya || 0);
        }
        projectedTotal += cost;

        if (budgetLimit > 0 && projectedTotal > budgetLimit) {
            return showToast(`Gagal Simpan! Total melebihi Sisa Pagu.`, "error");
        }

        setIsSaving(true);
        try {
            let finalDateDisplay = "Waktu Belum Ditentukan";
            let timestampSort = "9999-99-99"; 

            if (form.dateMode === 'TENTATIVE' && form.bulanTentatif) {
                const [year, month] = form.bulanTentatif.split('-');
                const monthName = new Date(year, month - 1).toLocaleString('id-ID', { month: 'long' });
                finalDateDisplay = `${monthName} ${year}`;
                timestampSort = `${form.bulanTentatif}-01`; 
            } else if (form.dateMode === 'SINGLE' && form.tglMulai) {
                const d = new Date(form.tglMulai + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
                const time = form.jamMulai ? ` (${form.jamMulai}${form.jamSelesai ? ' - '+form.jamSelesai : ''})` : '';
                finalDateDisplay = `${d}${time}`;
                timestampSort = form.tglMulai;
            } else if (form.dateMode === 'RANGE' && form.tglMulai && form.tglSelesai) {
                const d1 = new Date(form.tglMulai + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
                const d2 = new Date(form.tglSelesai + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
                finalDateDisplay = `${d1} s.d. ${d2}`;
                timestampSort = form.tglMulai;
            } else if (form.dateMode === 'SERIES' && form.jadwalSeries.length > 0) {
                const sortedSeries = [...form.jadwalSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
                const firstDate = new Date(sortedSeries[0].tgl + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
                finalDateDisplay = `${sortedSeries.length} Hari (Mulai: ${firstDate})`;
                timestampSort = sortedSeries[0].tgl;
            }

            // --- LOGIKA STATUS FINAL ---
            let finalStatusData = {};

            if (!editingId) {
                // Jika proker BARU, langsung masukkan ke antrean
                finalStatusData = {
                    createdAt: new Date().toISOString(),
                    statusPenanggalan: 'WAITING_DAGRI',
                    isScheduleLocked: false,
                    catatanDagri: ''
                };
            } else {
                // Jika MENGEDIT proker yang sudah ada
                const oldItem = programs.find(p => p.id === editingId);
                // Cek apakah tanggal/waktu diubah
                const isDateChanged = oldItem?.dateDisplay !== finalDateDisplay;

                if (isDateChanged && oldItem?.statusPenanggalan === 'APPROVED_DAGRI') {
                    // Jika tanggal diubah dan sebelumnya sudah di-ACC, masukkan antrean reschedule
                    finalStatusData = {
                        statusPenanggalan: 'WAITING_RESCHEDULE_DAGRI',
                        isScheduleLocked: false,
                        catatanReschedule: 'Tanggal/waktu diubah oleh pelaksana.'
                    };
                }
            }

            // --- DATA YANG AKAN DISIMPAN ---
            const dataToSave = {
                rktId: rktData.id, orgId: myOrgId, periode: selectedPeriod,
                namaKegiatan: form.namaKegiatan, kategori: form.kategori, penanggungJawab: form.penanggungJawab,
                dateMode: form.dateMode,
                tglMulai: form.tglMulai || '', tglSelesai: form.tglSelesai || '',
                jamMulai: form.jamMulai || '', jamSelesai: form.jamSelesai || '',
                bulanTentatif: form.bulanTentatif || '', jadwalSeries: form.jadwalSeries || [],
                estimasiBiaya: cost, lokasi: form.lokasi, targetPeserta: form.targetPeserta, deskripsi: form.deskripsi,
                dateDisplay: finalDateDisplay, timestampSort, 
                ...finalStatusData // <- PERBAIKAN DI SINI: Menyisipkan status yang sudah diproses di atas
            };

            // PERBAIKAN (audit menyeluruh 2026-07-30): cek pagu di atas (projectedTotal > budgetLimit)
            // dihitung dari state `programs` hasil listener realtime, yang bisa basi jika ada
            // user lain di organisasi yang sama menambah/mengubah proker nyaris bersamaan --
            // keduanya bisa lolos cek karena masing-masing membaca snapshot lama sebelum saling
            // menulis. Bungkus baca-ulang & tulis dalam satu runTransaction: Firestore otomatis
            // retry transaksi ini kalau salah satu dokumen yang dibaca berubah sebelum commit,
            // sehingga cek pagu di bawah ini selalu memakai data ter-fresh saat commit terjadi,
            // bukan snapshot lama di state. Cek di atas tetap dipertahankan sebagai fast-fail UX
            // saja (hindari transaksi yang jelas-jelas akan gagal); transaction inilah yang
            // benar-benar menegakkan batas pagu.
            const rktRef = doc(db, 'rkt_submissions', rktData.id);
            const targetRef = editingId ? doc(db, 'programs', editingId) : doc(collection(db, 'programs'));

            await runTransaction(db, async (transaction) => {
                const rktSnap = await transaction.get(rktRef);
                if (!rktSnap.exists()) throw new Error('RKT_NOT_FOUND');
                const freshBudgetLimit = rktSnap.data().finalBudgetLimit || 0;

                // Baca ulang seluruh dokumen proker lain (di luar yang sedang diedit) yang
                // saat ini diketahui klien, agar nilai estimasiBiaya-nya benar-benar terbaru
                // pada saat transaksi di-commit.
                const otherRefs = programs.filter(p => p.id !== editingId).map(p => doc(db, 'programs', p.id));
                const otherSnaps = await Promise.all(otherRefs.map(ref => transaction.get(ref)));

                let freshUsedBudget = 0;
                otherSnaps.forEach(snap => {
                    if (!snap.exists()) return;
                    const d = snap.data();
                    if (d.statusPenanggalan === 'REJECTED_DAGRI') return;
                    freshUsedBudget += (d.estimasiBiaya || 0);
                });

                const freshProjectedTotal = freshUsedBudget + cost;
                if (freshBudgetLimit > 0 && freshProjectedTotal > freshBudgetLimit) {
                    throw new Error('BUDGET_EXCEEDED');
                }

                if (editingId) transaction.update(targetRef, dataToSave);
                else transaction.set(targetRef, dataToSave);
            });

            setIsModalOpen(false); resetForm(); showToast("Data Proker berhasil disimpan!");
        } catch (error) {
            console.error(error);
            if (error.message === 'BUDGET_EXCEEDED') {
                showToast(`Gagal Simpan! Total melebihi Sisa Pagu.`, "error");
            } else {
                showToast(describeWriteError(error, "Gagal menyimpan proker. Coba lagi beberapa saat lagi."), "error");
            }
        } finally { setIsSaving(false); }
    };

    const handleDelete = async () => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        if (!deleteModal || isDeleting) return;
        if (sysConfig?.allowProgramInput === false) { setDeleteModal(null); return showToast("Sesi input ditutup oleh Admin Pusat, proker tidak dapat dihapus.", "error"); }
        setIsDeleting(true);
        try {
            await deleteDoc(doc(db, 'programs', deleteModal.id));
            showToast("Proker berhasil dihapus.");
            setDeleteModal(null);
        } catch (error) { showToast(describeWriteError(error, "Gagal menghapus proker."), "error"); }
        finally { setIsDeleting(false); }
    };

    const resetForm = () => {
        setEditingId(null);
        setForm({
            namaKegiatan: '', kategori: 'Rapat', penanggungJawab: '', dateMode: 'TENTATIVE', bulanTentatif: '', 
            tglMulai: '', jamMulai: '', tglSelesai: '', jamSelesai: '', jadwalSeries: [], 
            estimasiBiayaStr: '', lokasi: '', targetPeserta: '', deskripsi: ''
        });
        setActiveTab(1);
    };

    const handleMoneyChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        // Tanpa awalan "Rp": kotak isian sudah punya label "Rp" di sisi kirinya (dulu tampil ganda "Rp Rp 1.000").
        setForm({...form, estimasiBiayaStr: raw ? new Intl.NumberFormat('id-ID').format(Number(raw)) : ''});
    };

    const addSeriesDate = () => setForm(prev => ({...prev, jadwalSeries: [...prev.jadwalSeries, { tgl: '', jamMulai: '', jamSelesai: '', lokasi: '' }]}));
    const removeSeriesDate = (index) => { const n = [...form.jadwalSeries]; n.splice(index, 1); setForm({ ...form, jadwalSeries: n }); };
    const updateSeriesDate = (index, field, value) => { const n = [...form.jadwalSeries]; n[index][field] = value; setForm({ ...form, jadwalSeries: n }); };

    // --- VIEW LOGIC ---
    if (loading) return <div style={styles.loadingContainer}><InlineCss css={globalCss} /><Loader2 className="spin" size={40} color="#2563eb"/><p style={{fontWeight:600, color:'#64748b'}}>Memuat Data Program Kerja...</p></div>;

    // Akun tanpa jabatan di organisasi mana pun (mis. mahasiswa biasa): halaman ini memang bukan untuknya.
    if (!myOrgId) {
        return (
            <div style={styles.pageBackground}>
                <div style={styles.container}>
                    <div style={styles.lockedState}>
                        <div style={{background: '#f1f5f9', padding: 24, borderRadius: '50%', marginBottom: 16}}><Lock size={64} color="#94a3b8"/></div>
                        <h2 style={{color: '#0f172a', margin:0}}>Halaman Khusus Pengurus Organisasi</h2>
                        <p style={{maxWidth: 500, lineHeight: 1.6, marginTop: 8}}>Anda belum memiliki jabatan di organisasi mana pun, sehingga belum dapat menyusun program kerja. Jika ini keliru, hubungi pengurus organisasi Anda agar jabatan Anda dicatat di Manajemen Pengguna, atau pilih jabatan yang sesuai di menu samping.</p>
                        <button onClick={() => navigate('/admin')} style={{...styles.primaryBtn, marginTop: 24, flex: '0 0 auto'}}>Kembali ke Ringkasan</button>
                    </div>
                </div>
            </div>
        );
    }

    if (!rktData || rktData.status !== 'APPROVED') {
        return (
            <div style={styles.pageBackground}>
                <div style={styles.container}>
                    <div style={styles.lockedState}>
                        <div style={{background: '#f1f5f9', padding: 24, borderRadius: '50%', marginBottom: 16}}><Lock size={64} color="#94a3b8"/></div>
                        <h2 style={{color: '#0f172a', margin:0}}>Akses Input Proker Terkunci</h2>
                        <p style={{maxWidth: 500, lineHeight: 1.6, marginTop: 8}}>Anda belum dapat menginput rincian program kerja karena <strong>Proposal RKT Tahunan</strong> organisasi Anda belum disetujui sepenuhnya oleh Banggar.</p>
                        <div style={styles.statusBadge}>Status RKT: {rktData ? (Object.values(rktData.approvals || {}).some(a => a?.status === 'REJECTED') ? 'Butuh Revisi' : 'Menunggu Verifikasi') : 'Belum Mengajukan'} • Periode {selectedPeriod}</div>
                        {/* PERBAIKAN (audit menyeluruh 2026-07-30): jika periode yang sedang dipilih belum
                            punya RKT yang sah, admin tetap bisa pindah ke periode lama yang datanya masih ada. */}
                        {periodOptions.length > 1 && (
                            <select aria-label="Pilih periode" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)} style={{...styles.selectFilter, marginTop: 16, maxWidth: 220}}>
                                {periodOptions.map(p => <option key={p} value={p}>Periode {p}</option>)}
                            </select>
                        )}
                        <button onClick={() => navigate('/admin/perencanaan-rkt')} style={{...styles.primaryBtn, marginTop: 24}}>Cek Status Pengajuan RKT</button>
                    </div>
                </div>
            </div>
        );
    }

    const getBadgeStyle = (cat) => {
        switch(cat) {
            case 'Rapat': return { background: '#fef3c7', color: '#d97706', border: '1px solid #fcd34d' };
            case 'Event': return { background: '#dbeafe', color: '#2563eb', border: '1px solid #bfdbfe' };
            case 'Lomba': return { background: '#fce7f3', color: '#db2777', border: '1px solid #fbcfe8' };
            default: return { background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' };
        }
    };

    return (
        <div style={styles.pageBackground}>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            {!bolehKirim && <BannerHanyaLihat />}
            <InlineCss css={globalCss} />
            
            <div style={styles.container}>
                {/* --- HEADER --- */}
                <header style={styles.header}>
                    <div style={styles.headerLeft}>
                        <button onClick={() => navigate('/admin/perencanaan-rkt')} style={styles.backBtn} aria-label="Kembali"><ArrowLeft size={20}/></button>
                        <div>
                            <div style={{display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6}}>
                                <div style={{...styles.breadcrumb, marginBottom: 0}}>Pusat Komando Kegiatan</div>
                                {/* PERBAIKAN (audit menyeluruh 2026-07-30): selector periode agar data RKT/proker
                                    periode lama tetap terjangkau setelah activePeriod berganti di SystemConfig. */}
                                {periodOptions.length > 1 ? (
                                    <select aria-label="Pilih periode" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)} style={{...styles.selectFilter, height: 32, padding: '0 10px', fontSize: '0.8rem', minWidth: 'auto'}}>
                                        {periodOptions.map(p => <option key={p} value={p}>{p}{p === activePeriod ? ' (Aktif)' : ''}</option>)}
                                    </select>
                                ) : (
                                    <span style={{fontSize: '0.85rem', color: '#2563eb', fontWeight: 700}}>{selectedPeriod}</span>
                                )}
                            </div>
                            <h1 style={styles.pageTitle}>Program Kerja Digital</h1>
                            <div style={styles.orgBadge}>{myOrgName}</div>
                        </div>
                    </div>

                    <div style={styles.headerRight}>
                        {/* BUDGET WIDGET - REALTIME */}
                        <div style={{...styles.budgetCard, border: remainingBudget < 0 ? '2px solid #ef4444' : 'none'}}>
                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom: 12}}>
                                <div>
                                    <small style={{display: 'block', opacity: 0.8, fontSize: '0.8rem', marginBottom: 2}}>Pagu Disetujui Banggar</small>
                                    <div style={{fontSize: '1.25rem', fontWeight: 800}}>{formatRp(budgetLimit)}</div>
                                </div>
                                <div style={{textAlign: 'right'}}>
                                    <small style={{display: 'block', opacity: 0.8, fontSize: '0.8rem', marginBottom: 2}}>Telah Diplot</small>
                                    <div style={{fontSize: '1.25rem', fontWeight: 800, color: remainingBudget < 0 ? '#fca5a5' : '#ffffff'}}>{formatRp(usedBudget)}</div>
                                </div>
                            </div>
                            <div style={styles.progressBg}>
                                <div style={{...styles.progressFill, width: `${percentage}%`, background: remainingBudget < 0 ? '#ef4444' : (percentage > 90 ? '#f59e0b' : '#4ade80')}}></div>
                            </div>
                            <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.75rem', fontWeight: 700}}>
                                <span>{percentage.toFixed(1)}% Terpakai</span>
                                <span style={{color: remainingBudget < 0 ? '#fca5a5' : '#86efac'}}>{remainingBudget < 0 ? `Overbudget ${formatRp(Math.abs(remainingBudget))}` : `Sisa ${formatRp(remainingBudget)}`}</span>
                            </div>
                        </div>
                    </div>
                </header>

                <div style={styles.controlsArea}>
                    {/* TOGGLE ANALYTICS VISUAL */}
                    <div style={{width: '100%', marginBottom: showAnalytics ? 24 : 0, transition: '0.3s'}}>
                        {showAnalytics && (
                            <div style={styles.analyticsRow}>
                                <div style={{width: '100%', marginBottom: 16}}>
                                    <h3 style={{margin:0, fontSize:'1.1rem', color:'#0f172a', fontWeight:800}}>Serapan Dana per Kategori</h3>
                                    <p style={{margin:0, fontSize:'0.85rem', color:'#64748b'}}>Visualisasi alokasi budget berdasarkan jenis kegiatan yang direncanakan.</p>
                                </div>
                                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, width: '100%'}}>
                                    {Object.entries(categoryStats.data).map(([cat, val]) => {
                                        if (val === 0) return null;
                                        const percentOfMax = (val / categoryStats.max) * 100;
                                        const percentOfTotal = ((val / usedBudget) * 100).toFixed(1);
                                        return (
                                            <div key={cat} style={styles.analyticsItem}>
                                                <div style={{display:'flex', justifyContent:'space-between', marginBottom: 6}}>
                                                    <span style={{fontSize:'0.8rem', color:'#475569', fontWeight:700}}>{cat}</span>
                                                    <span style={{fontSize:'0.8rem', color:'#2563eb', fontWeight:800}}>{percentOfTotal}%</span>
                                                </div>
                                                <div style={{width:'100%', height:8, background:'#f1f5f9', borderRadius:4, overflow:'hidden', marginBottom: 6}}>
                                                    <div style={{height:'100%', width:`${percentOfMax}%`, background:'#3b82f6', borderRadius:4}}></div>
                                                </div>
                                                <div style={{fontSize:'0.9rem', fontWeight:800, color:'#0f172a'}}>{formatRp(val)}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* CONTROL BAR */}
                    <div style={styles.controlRow}>
                        <div style={styles.searchBar}>
                            <Search size={18} color="#94a3b8" style={{marginLeft: 16}}/>
                            <input maxLength={300} placeholder="Cari nama kegiatan..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={styles.searchInput} />
                        </div>
                        
                        <div style={styles.filterGroup}>
                            <button onClick={() => setShowAnalytics(!showAnalytics)} aria-pressed={showAnalytics} aria-label="Tampilkan analitik per kategori" style={{...styles.btnSecondary, background: showAnalytics ? '#eff6ff' : 'white', borderColor: showAnalytics ? '#bfdbfe' : '#e2e8f0'}} title="Analitik Kategori">
                                <PieChart size={18} color={showAnalytics ? '#2563eb' : '#64748b'}/>
                            </button>

                            <select aria-label="Saring menurut kategori" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={styles.selectFilter}>
                                <option value="ALL">Semua Kategori</option>
                                <option value="Rapat">Rapat</option>
                                <option value="Event">Event</option>
                                <option value="Lomba">Lomba</option>
                                <option value="Sosialisasi">Sosialisasi</option>
                                <option value="Lainnya">Lainnya</option>
                            </select>

                            <div style={styles.toggleGroup}>
                                <button aria-label="Tampilan daftar" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')} style={viewMode === 'list' ? styles.toggleBtnActive : styles.toggleBtn}><List size={18}/></button>
                                <button aria-label="Tampilan kartu" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')} style={viewMode === 'grid' ? styles.toggleBtnActive : styles.toggleBtn}><LayoutGrid size={18}/></button>
                            </div>

                            <button onClick={handleExportCSV} style={styles.btnSecondary} title="Unduh daftar proker (CSV, dapat dibuka di Excel)"><Download size={18}/> Ekspor</button>

                            {sysConfig?.allowProgramInput === false ? (
                                <div style={styles.lockedBtn}><Lock size={16}/> Input Ditutup</div>
                            ) : (
                                <button onClick={() => {resetForm(); setIsModalOpen(true)}} style={styles.primaryBtn}>
                                    <Plus size={18} strokeWidth={2.5}/> <span>Tambah Proker</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- CONTENT AREA (DATA) --- */}
                <div style={styles.contentArea}>
                    {filteredPrograms.length === 0 ? (
                        <div style={styles.emptyState}>
                            <div style={styles.emptyIcon}>🚀</div>
                            {programs.length > 0 ? (
                                <>
                                    <h3 style={{color: '#1e293b', marginBottom: 8}}>Tidak Ada Proker yang Cocok</h3>
                                    <p style={{color: '#64748b', maxWidth: 400, margin: '0 auto'}}>Tidak ada kegiatan yang sesuai dengan pencarian atau kategori yang dipilih. Ubah kata kunci atau pilih "Semua Kategori".</p>
                                </>
                            ) : (
                                <>
                                    <h3 style={{color: '#1e293b', marginBottom: 8}}>Ruang Kendali Masih Kosong</h3>
                                    <p style={{color: '#64748b', maxWidth: 400, margin: '0 auto'}}>Klik tombol <strong>Tambah Proker</strong> di atas untuk mulai menyusun timeline kegiatan organisasi Anda.</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <>
                            {viewMode === 'list' ? (
                                <div style={styles.tableWrapper}>
                                    <table style={styles.table}>
                                        <thead>
                                            <tr>
                                                {/* Disesuaikan lebar kolomnya karena Status dihilangkan */}
                                                <th width="40%">DETAIL KEGIATAN</th>
                                                <th width="25%">JADWAL & LOKASI</th>
                                                <th width="25%">ANGGARAN & TARGET</th>
                                                <th width="10%" style={{textAlign:'center'}}>AKSI</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredPrograms.map((p) => (
                                                <tr key={p.id} className="table-row">
                                                    <td>
                                                        <div style={{display: 'flex', gap: 16, alignItems: 'flex-start'}}>
                                                            <div style={styles.rowIcon}><FileText size={20} strokeWidth={1.5} color="#2563eb" /></div>
                                                            <div>
                                                                <div style={{display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap'}}>
                                                                    <span style={styles.rowTitle}>{p.namaKegiatan}</span>
                                                                    <span style={{...styles.categoryBadge, ...getBadgeStyle(p.kategori)}}>{p.kategori}</span>
                                                                    <span style={{...styles.categoryBadge, ...getDagriTone(p.statusPenanggalan)}} title="Status persetujuan jadwal oleh Kementerian Dalam Negeri">{getDagriLabel(p.statusPenanggalan)}</span>
                                                                </div>
                                                                <div style={styles.rowDesc}>{p.deskripsi || <em style={{opacity: 0.5}}>Tidak ada deskripsi</em>}</div>
                                                                <div style={{marginTop: 8}}><span style={styles.divisiBadge}>{p.penanggungJawab}</span></div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div style={styles.metaItem}><Calendar size={14} className="icon"/> {p.dateDisplay}</div>
                                                        {p.dateMode === 'SERIES' ? (
                                                            <div style={styles.metaItem}>
                                                                <MapPin size={14} className="icon"/> 
                                                                <span style={{fontStyle:'italic', color:'#3b82f6'}}>Multi Lokasi (Lihat Detail)</span>
                                                            </div>
                                                        ) : (
                                                            p.lokasi && <div style={styles.metaItem}><MapPin size={14} className="icon"/> {p.lokasi}</div>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div style={styles.moneyText}>{formatRp(p.estimasiBiaya)}</div>
                                                        <div style={styles.metaItem}><Users size={14} className="icon"/> {p.targetPeserta || 'Internal'}</div>
                                                    </td>
                                                    <td>
                                                        <div style={styles.actionGroup}>
                                                            <button onClick={() => handleDuplicate(p)} style={styles.actionBtnCopy} title="Duplikasi proker" aria-label={`Duplikasi proker ${p.namaKegiatan}`}><Copy size={16}/></button>
                                                            <button onClick={() => handleEdit(p)} style={styles.actionBtnEdit} title="Lihat/ubah detail" aria-label={`Lihat atau ubah proker ${p.namaKegiatan}`}><Pencil size={16}/></button>
                                                            <button onClick={() => setDeleteModal({id: p.id, name: p.namaKegiatan, approved: p.statusPenanggalan === 'APPROVED_DAGRI'})} style={styles.actionBtnDelete} title="Hapus proker" aria-label={`Hapus proker ${p.namaKegiatan}`}><Trash2 size={16}/></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div style={styles.gridContainer}>
                                    {filteredPrograms.map((p) => (
                                        <div key={p.id} style={styles.card}>
                                            <div style={styles.cardHeader}>
                                                <span style={{...styles.categoryBadge, ...getBadgeStyle(p.kategori), width:'fit-content'}}>{p.kategori}</span>
                                                <div style={styles.cardActions}>
                                                    <button aria-label={`Duplikasi proker ${p.namaKegiatan}`} title="Duplikasi proker" onClick={() => handleDuplicate(p)} style={styles.iconBtn}><Copy size={14}/></button>
                                                    <button aria-label={`Lihat atau ubah proker ${p.namaKegiatan}`} title="Lihat/ubah detail" onClick={() => handleEdit(p)} style={styles.iconBtn}><Pencil size={14}/></button>
                                                    <button aria-label={`Hapus proker ${p.namaKegiatan}`} title="Hapus proker" onClick={() => setDeleteModal({id: p.id, name: p.namaKegiatan, approved: p.statusPenanggalan === 'APPROVED_DAGRI'})} style={{...styles.iconBtn, color: '#ef4444'}}><Trash2 size={14}/></button>
                                                </div>
                                            </div>
                                            <span style={{...styles.categoryBadge, ...getDagriTone(p.statusPenanggalan), width: 'fit-content', marginBottom: 10}}>{getDagriLabel(p.statusPenanggalan)}</span>
                                            <h3 style={styles.cardTitle}>{p.namaKegiatan}</h3>
                                            <div style={styles.cardMeta}><Calendar size={14} color="#94a3b8"/> {p.dateDisplay}</div>
                                            <div style={styles.cardMeta}><Users size={14} color="#94a3b8"/> {p.penanggungJawab}</div>
                                            <div style={styles.cardFooter}>
                                                <span style={styles.moneyText}>{formatRp(p.estimasiBiaya)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* --- MODAL FORM PROKER --- */}
            {isModalOpen && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent} role="dialog" aria-modal="true" aria-label={editingId ? 'Detail Program Kerja' : 'Tambah Program Kerja'}>
                        <div style={styles.modalHeader}>
                            <h2 style={styles.modalTitle}>{editingId ? 'Detail Program Kerja' : 'Tambah Program Kerja'}</h2>
                            <button aria-label="Tutup" onClick={() => setIsModalOpen(false)} style={styles.closeBtn}><X size={24}/></button>
                        </div>

                        <div style={styles.tabContainer}>
                            {[1, 2, 3].map(step => (
                                <button key={step} onClick={() => setActiveTab(step)} aria-current={activeTab === step ? 'step' : undefined} style={activeTab === step ? styles.tabActive : styles.tabItem}>
                                    {step === 1 ? '1. Info Dasar' : step === 2 ? '2. Waktu & Lokasi' : '3. Biaya & Target'}
                                </button>
                            ))}
                        </div>
                        
                        <div style={styles.modalBody}>
                            {activeTab === 1 && (
                                <div style={styles.formStack}>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Nama Kegiatan <span style={styles.req}>*</span></label>
                                        <input maxLength={300} style={styles.input} value={form.namaKegiatan} onChange={e => setForm({...form, namaKegiatan: e.target.value})} placeholder="Contoh: LKMM Nasional 2025"/>
                                    </div>
                                    <div style={styles.rowTwo}>
                                        <div style={styles.formGroup}>
                                            <label style={styles.label}>Kategori Kegiatan</label>
                                            <select style={styles.input} value={form.kategori} onChange={e => setForm({...form, kategori: e.target.value})}>
                                                <option value="Rapat">Rapat / Sidang</option>
                                                <option value="Event">Event / Festival</option>
                                                <option value="Lomba">Perlombaan</option>
                                                <option value="Sosialisasi">Sosialisasi / Pelatihan</option>
                                                <option value="Lainnya">Lainnya</option>
                                            </select>
                                        </div>
                                        <div style={styles.formGroup}>
                                            <label style={styles.label}>Divisi Penanggung Jawab <span style={styles.req}>*</span></label>
                                            <select style={styles.input} value={form.penanggungJawab} onChange={e => setForm({...form, penanggungJawab: e.target.value})}>
                                                <option value="">-- Pilih Divisi --</option>
                                                {divisions.map((div, i) => <option key={i} value={div}>{div}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 2 && (
                                <div style={styles.formStack}>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Mode Penanggalan</label>
                                        <select style={styles.input} value={form.dateMode} onChange={(e) => setForm({...form, dateMode: e.target.value})}>
                                            <option value="TENTATIVE">Bulan Tentatif (Belum Fix)</option>
                                            <option value="SINGLE">Satu Hari Penuh (Fix)</option>
                                            <option value="RANGE">Rentang Beberapa Hari</option>
                                            <option value="SERIES">Kegiatan Rutin (Beberapa Pertemuan)</option>
                                        </select>
                                    </div>

                                    {form.dateMode === 'TENTATIVE' && (
                                        <div style={styles.formGroup}>
                                            <label style={styles.label}>Pilih Bulan Rencana</label>
                                            <input type="month" style={styles.input} value={form.bulanTentatif} onChange={e => setForm({...form, bulanTentatif: e.target.value})}/>
                                        </div>
                                    )}

                                    {form.dateMode === 'SINGLE' && (
                                        <div style={styles.rowTwo}>
                                            <div style={styles.formGroup}>
                                                <label style={styles.label}>Tanggal Pelaksanaan</label>
                                                <input type="date" style={styles.input} value={form.tglMulai} onChange={e => setForm({...form, tglMulai: e.target.value, tglSelesai: e.target.value})}/>
                                            </div>
                                            <div style={styles.formGroup}>
                                                <label style={styles.label}>Waktu (Mulai - Selesai)</label>
                                                <div style={{display:'flex', alignItems:'center', gap:8}}>
                                                    <input type="time" style={styles.input} value={form.jamMulai} onChange={e=>setForm({...form, jamMulai: e.target.value})}/>
                                                    <span style={{color:'#94a3b8'}}>-</span>
                                                    <input type="time" style={styles.input} value={form.jamSelesai} onChange={e=>setForm({...form, jamSelesai: e.target.value})}/>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {form.dateMode === 'RANGE' && (
                                        <div style={{display:'flex', flexDirection:'column', gap:12, background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                            <div style={styles.rowTwo}>
                                                <div style={styles.formGroup}>
                                                    <label style={{...styles.label, color:'#2563eb'}}>Hari Pertama</label>
                                                    <input type="date" style={styles.input} value={form.tglMulai} onChange={e=>setForm({...form, tglMulai: e.target.value})}/>
                                                    <input type="time" style={{...styles.input, marginTop:8}} value={form.jamMulai} onChange={e=>setForm({...form, jamMulai: e.target.value})} placeholder="Jam Mulai"/>
                                                </div>
                                                <div style={{display:'flex', alignItems:'center', paddingTop:24}}><ArrowRight size={20} color="#94a3b8"/></div>
                                                <div style={styles.formGroup}>
                                                    <label style={{...styles.label, color:'#ea580c'}}>Hari Terakhir</label>
                                                    <input type="date" style={styles.input} value={form.tglSelesai} onChange={e=>setForm({...form, tglSelesai: e.target.value})}/>
                                                    <input type="time" style={{...styles.input, marginTop:8}} value={form.jamSelesai} onChange={e=>setForm({...form, jamSelesai: e.target.value})} placeholder="Jam Selesai"/>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {form.dateMode === 'SERIES' && (
                                        <div style={{background:'#f8fafc', padding:16, borderRadius:12, border:'1px solid #e2e8f0'}}>
                                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12}}>
                                                <label style={{...styles.label, margin:0}}>Jadwal Pertemuan Rutin</label>
                                                <span style={{fontSize:'0.75rem', background:'#e2e8f0', padding:'2px 8px', borderRadius:20}}>{form.jadwalSeries.length} Hari</span>
                                            </div>
                                            
                                            {form.jadwalSeries.map((item, idx) => (
                                                <div key={idx} style={{ background: 'white', padding: 16, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 12 }}>
                                                    <div style={{display:'flex', gap:12, marginBottom:12, alignItems:'flex-start'}}>
                                                        <div style={{flex: 1.5}}>
                                                            <span style={{fontSize:'0.75rem', fontWeight:700, color:'#64748b', display:'block', marginBottom:4}}>Tgl Pertemuan</span>
                                                            <input type="date" style={{...styles.input, padding:'8px'}} value={item.tgl} onChange={e=>updateSeriesDate(idx, 'tgl', e.target.value)} />
                                                        </div>
                                                        <div style={{flex: 1}}>
                                                            <span style={{fontSize:'0.75rem', fontWeight:700, color:'#64748b', display:'block', marginBottom:4}}>Jam</span>
                                                            <input type="time" style={{...styles.input, padding:'8px'}} value={item.jamMulai} onChange={e=>updateSeriesDate(idx, 'jamMulai', e.target.value)} />
                                                        </div>
                                                        <button aria-label="Hapus" onClick={()=>removeSeriesDate(idx)} style={{color:'#ef4444', background:'#fef2f2', border:'none', borderRadius:8, cursor:'pointer', marginTop: 20, padding:'8px 12px'}}>
                                                            <Trash2 size={18}/>
                                                        </button>
                                                    </div>
                                                    <div style={{display:'flex', alignItems:'center', gap:8, background:'#f8fafc', borderRadius:8, padding:'4px 12px', border:'1px dashed #cbd5e0'}}>
                                                        <MapPin size={16} color="#64748b"/>
                                                        <input maxLength={300} type="text" style={{...styles.inputNoBorder, fontSize:'0.9rem', padding:'8px 0', background:'transparent'}} placeholder={`Lokasi Khusus Hari ${idx+1} (Cth: Lab Fisika)`} value={item.lokasi} onChange={e=>updateSeriesDate(idx, 'lokasi', e.target.value)} />
                                                    </div>
                                                </div>
                                            ))}
                                            <button onClick={addSeriesDate} style={{...styles.btnSecondary, width:'100%', fontSize:'0.9rem', padding:'12px', borderStyle:'dashed', borderColor:'#94a3b8', color:'#3b82f6'}}>
                                                <Plus size={18}/> Tambah Pertemuan Baru
                                            </button>
                                        </div>
                                    )}

                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Lokasi Utama / Tempat Kegiatan</label>
                                        <div style={styles.inputIconWrapper}>
                                            <MapPin size={18} color="#94a3b8" style={{marginLeft:16}}/>
                                            <input maxLength={300} style={styles.inputNoBorder} value={form.lokasi} onChange={e => setForm({...form, lokasi: e.target.value})} placeholder="Nama Gedung / Ruangan Utama"/>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 3 && (
                                <div style={styles.formStack}>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Dana yang Dibutuhkan (Rp) <span style={styles.req}>*</span></label>
                                        <div style={{...styles.inputIconWrapper, borderColor: '#3b82f6', boxShadow: '0 0 0 3px rgba(59,130,246,0.1)'}}>
                                            <div style={{background:'#eff6ff', padding:'14px 16px', color:'#2563eb', fontWeight:800, borderRight:'1px solid #bfdbfe'}}>Rp</div>
                                            <input maxLength={300} inputMode="numeric" aria-label="Dana yang dibutuhkan (Rp)" style={{...styles.inputNoBorder, fontSize: '1.2rem'}} value={form.estimasiBiayaStr} onChange={handleMoneyChange} placeholder="0"/>
                                        </div>
                                        {budgetLimit > 0 && (
                                            <div style={{display:'flex', justifyContent:'space-between', marginTop: 8, fontSize:'0.85rem', fontWeight:600, color:'#64748b', background:'#f8fafc', padding:'8px 12px', borderRadius:8}}>
                                                <span>Sisa Pagu Tersedia:</span>
                                                <span style={{color: '#10b981'}}>Rp {new Intl.NumberFormat('id-ID').format(remainingBudget + (editingId ? (programs.find(p=>p.id===editingId)?.estimasiBiaya||0) : 0))}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Target Sasaran Peserta</label>
                                        <div style={styles.inputIconWrapper}>
                                            <Users size={18} color="#94a3b8" style={{marginLeft:16}}/>
                                            <input maxLength={300} style={styles.inputNoBorder} value={form.targetPeserta} onChange={e => setForm({...form, targetPeserta: e.target.value})} placeholder="Contoh: 100 Mahasiswa Baru Poltek Nuklir"/>
                                        </div>
                                    </div>
                                    <div style={styles.formGroup}>
                                        <label style={styles.label}>Deskripsi & Tujuan Kegiatan</label>
                                        <textarea rows={4} style={styles.textarea} value={form.deskripsi} onChange={e => setForm({...form, deskripsi: e.target.value})} placeholder="Jelaskan secara singkat apa tujuan dari kegiatan ini..."/>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <div style={styles.modalFooter}>
                            <button onClick={() => setIsModalOpen(false)} disabled={isSaving} style={styles.btnSecondary}>Batalkan</button>
                            <div style={{display:'flex', gap: 12}}>
                                {activeTab > 1 && <button onClick={() => setActiveTab(p => p-1)} style={styles.btnSecondary}>Sebelumnya</button>}
                                {activeTab < 3 ? (
                                    <button onClick={() => setActiveTab(p => p+1)} style={styles.btnPrimary}>Selanjutnya <ArrowRight size={18}/></button>
                                ) : (
                                    <button onClick={handleSave} disabled={isSaving} style={styles.btnPrimary}>
                                        {isSaving ? <Loader2 className="spin" size={18}/> : <Save size={18}/>} 
                                        {isSaving ? ' Menyimpan...' : ' Simpan Proker'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE MODAL */}
            <ConfirmDialog
                open={!!deleteModal}
                title="Hapus Proker?"
                danger
                isProcessing={isDeleting}
                confirmLabel="Hapus Permanen"
                cancelLabel="Batal"
                onCancel={() => { if (!isDeleting) setDeleteModal(null); }}
                onConfirm={handleDelete}
                message={deleteModal ? `Anda yakin ingin menghapus kegiatan "${deleteModal.name}"? Data yang dihapus tidak dapat dikembalikan dan pagu akan dihitung ulang.${deleteModal.approved ? ' Jadwal kegiatan ini sudah disetujui Dagri; pengajuan proposal yang mungkin sudah dibuat divisi tidak ikut terhapus.' : ''}` : ''}
            />
        </div>
    );
};

const colors = { primary: '#2563eb', bg: '#f8fafc', surface: '#ffffff', textMain: '#0f172a', textSec: '#64748b', border: '#e2e8f0', danger: '#ef4444' };

const styles = {
    // 1. Perbaikan Layout Utama
    pageBackground: { minHeight: '100vh', background: colors.bg, padding: '32px 24px', paddingBottom: 100 },
    container: { maxWidth: 1300, margin: '0 auto', width: '100%' },
    loadingContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', color: colors.textSec, gap: 16 },
    
    // 2. Header & Widgets (Dibuat otomatis membungkus/wrap)
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40, flexWrap: 'wrap', gap: 24 },
    headerLeft: { display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
    backBtn: { width: 48, height: 48, borderRadius: 14, border: `1px solid ${colors.border}`, background: colors.surface, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: colors.textMain, transition: '0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' },
    breadcrumb: { fontSize: '0.85rem', color: colors.primary, fontWeight: 700, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' },
    pageTitle: { fontSize: '2rem', fontWeight: 800, color: colors.textMain, margin: 0, letterSpacing: '-0.5px' },
    orgBadge: { display: 'inline-block', marginTop: 8, fontSize: '0.9rem', background: '#e2e8f0', color: '#334155', padding: '4px 12px', borderRadius: 20, fontWeight: 600 },
    
    /* 3. Budget Card: Hapus minWidth mati, ganti dengan flex-basis agar responsif */
    budgetCard: { background: 'linear-gradient(135deg, #0f172a, #1e293b)', color: 'white', padding: '24px 32px', borderRadius: 20, width: '100%', maxWidth: '400px', flex: '1 1 300px', boxShadow: '0 15px 35px -5px rgba(15, 23, 42, 0.3)' },
    progressBg: { width: '100%', height: 10, background: 'rgba(255,255,255,0.15)', borderRadius: 10, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 10, transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)' },

    // 4. Controls & Analytics (Diberi izin flex-wrap)
    controlsArea: { display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 },
    controlRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
    analyticsRow: { display: 'flex', flexDirection:'column', gap: 16, padding: '24px', background: 'white', borderRadius: 16, border: `1px solid ${colors.border}`, boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    analyticsItem: { flex: 1, minWidth: 150 },

    searchBar: { flex: '1 1 280px', display: 'flex', alignItems: 'center', background: colors.surface, border: `1px solid ${colors.border}`, borderRadius: 12, boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' },
    searchInput: { border: 'none', padding: '14px 12px', outline: 'none', width: '100%', fontSize: '0.95rem', borderRadius: 12, background: 'transparent' },
    filterGroup: { display: 'flex', gap: 12, flexWrap: 'wrap', flex: '2 1 400px', justifyContent: 'flex-end' },
    selectFilter: { padding: '0 16px', height: 48, borderRadius: 12, border: `1px solid ${colors.border}`, background: colors.surface, fontSize: '0.95rem', cursor: 'pointer', outline: 'none', fontWeight: 600, color: '#334155', flex: '1 1 150px' },
    toggleGroup: { display: 'flex', background: '#f1f5f9', padding: 4, borderRadius: 12, border: `1px solid ${colors.border}` },
    toggleBtn: { padding: '8px 12px', borderRadius: 8, border: 'none', background: 'transparent', color: colors.textSec, cursor: 'pointer', transition:'0.2s' },
    toggleBtnActive: { padding: '8px 12px', borderRadius: 8, border: 'none', background: colors.surface, color: colors.primary, cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', fontWeight:700 },
    primaryBtn: { background: colors.primary, color: 'white', border: 'none', padding: '0 24px', height: 48, borderRadius: 12, fontWeight: 700, fontSize:'1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)', transition: '0.2s', flex: '1 1 auto' },
    lockedBtn: { background: '#fee2e2', color: '#dc2626', border: 'none', padding: '0 24px', height: 48, borderRadius: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flex: '1 1 auto' },
    
    lockedState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', textAlign: 'center', color: '#64748b' },
    statusBadge: { background: '#f1f5f9', padding: '8px 16px', borderRadius: 20, fontWeight: 800, fontSize: '0.9rem', color: '#475569', marginTop: 16 },

    contentArea: { minHeight: 400 },
    emptyState: { textAlign: 'center', padding: '80px 20px', background: 'white', borderRadius: 24, border: '1px dashed #cbd5e1' },
    emptyIcon: { fontSize: '4rem', marginBottom: 20 },

    /* 5. Tabel: Dibungkus wrapper responsif agar bisa di-scroll horizontal di HP */
    tableWrapper: { background: colors.surface, borderRadius: 20, border: `1px solid ${colors.border}`, overflow: 'hidden', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)', overflowX: 'auto', width: '100%' },
    table: { width: '100%', borderCollapse: 'collapse', minWidth: 900 },
    rowIcon: { width: 44, height: 44, borderRadius: 12, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    rowTitle: { fontWeight: 800, color: '#0f172a', fontSize: '1.05rem', lineHeight: 1.3 },
    rowDesc: { fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5, marginTop: 4, maxWidth: 350, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
    categoryBadge: { fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', padding: '4px 10px', borderRadius: 8, letterSpacing: '0.5px' },
    divisiBadge: { background: '#f8fafc', color: '#334155', border: '1px solid #e2e8f0', padding: '4px 10px', borderRadius: 6, fontSize: '0.8rem', fontWeight: 700, display: 'inline-block' },
    metaItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', color: colors.textSec, marginTop: 8, fontWeight: 500 },
    moneyText: { fontFamily: 'Inter', fontWeight: 800, color: '#166534', fontSize: '1.1rem', background: '#dcfce7', padding: '6px 12px', borderRadius: 8, display: 'inline-block' },
    actionGroup: { display: 'flex', justifyContent: 'center', gap: 10 },
    actionBtnEdit: { width: 36, height: 36, borderRadius: 10, border: 'none', background: '#eff6ff', color: colors.primary, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition:'0.2s' },
    actionBtnDelete: { width: 36, height: 36, borderRadius: 10, border: 'none', background: '#fef2f2', color: colors.danger, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition:'0.2s' },
    actionBtnCopy: { width: 36, height: 36, borderRadius: 10, border: 'none', background: '#f8fafc', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition:'0.2s' },

    gridContainer: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 },
    card: { background: colors.surface, borderRadius: 20, border: `1px solid ${colors.border}`, padding: 24, display: 'flex', flexDirection: 'column', transition: 'transform 0.2s, box-shadow 0.2s', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' },
    cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    cardActions: { display: 'flex', gap: 8 },
    iconBtn: { background: '#f1f5f9', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', color: colors.textSec },
    cardTitle: { fontSize: '1.2rem', fontWeight: 800, color: colors.textMain, margin: '0 0 16px 0', lineHeight: 1.3 },
    cardMeta: { display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', color: colors.textSec, marginBottom: 10, fontWeight: 500 },
    cardFooter: { marginTop: 'auto', paddingTop: 20, borderTop: `1px solid #f1f5f9`, display: 'flex', justifyContent: 'flex-start', alignItems: 'center' },

    // 6. MODAL & FORM RESPONSIVE
    modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 },
    modalContent: { background: colors.surface, width: '90%', maxWidth: 700, borderRadius: 24, overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' },
    modalHeader: { padding: '24px 32px', borderBottom: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white' },
    modalTitle: { margin: 0, fontSize: '1.4rem', fontWeight: 800, color: colors.textMain },
    closeBtn: { background: '#f1f5f9', width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', color: colors.textSec },
    
    /* Tab yang melipat jika kepanjangan */
    tabContainer: { display: 'flex', borderBottom: `1px solid ${colors.border}`, background: '#f8fafc', padding: '0 16px', flexWrap: 'wrap' },
    tabItem: { flex: '1 1 120px', padding: '16px 8px', textAlign: 'center', border: 'none', background: 'transparent', color: '#94a3b8', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', borderBottom: '3px solid transparent' },
    tabActive: { flex: '1 1 120px', padding: '16px 8px', textAlign: 'center', border: 'none', background: 'transparent', color: colors.primary, fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', borderBottom: `3px solid ${colors.primary}` },
    
    modalBody: { padding: 32, overflowY: 'auto' },
    modalFooter: { padding: '20px 32px', borderTop: `1px solid ${colors.border}`, background: '#f8fafc', display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
    
    formStack: { display: 'flex', flexDirection: 'column', gap: 20 },
    
    /* KUNCI FORM RESPONSIVE: Izin flex-wrap dan flex-basis */
    rowTwo: { display: 'flex', gap: 20, flexWrap: 'wrap' },
    formGroup: { flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 8 },
    label: { fontSize: '0.9rem', fontWeight: 700, color: '#334155' },
    input: { padding: '14px 16px', borderRadius: 10, border: `1px solid ${colors.border}`, fontSize: '1rem', width: '100%', boxSizing: 'border-box', outlineColor: colors.primary, background: 'white', color: '#0f172a' },
    textarea: { padding: '14px 16px', borderRadius: 10, border: `1px solid ${colors.border}`, fontSize: '1rem', width: '100%', boxSizing: 'border-box', outlineColor: colors.primary, fontFamily: 'inherit', resize: 'vertical' },
    req: { color: colors.danger },
    
    inputIconWrapper: { display: 'flex', alignItems: 'center', padding: '0', border: `1px solid ${colors.border}`, borderRadius: 10, background: 'white', overflow: 'hidden' },
    inputNoBorder: { border: 'none', padding: '14px 16px', fontSize: '1rem', width: '100%', outline: 'none', color: '#0f172a' },
    
    btnSecondary: { padding: '14px 24px', borderRadius: 12, border: `1px solid ${colors.border}`, background: 'white', color: colors.textMain, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flex: '1 1 auto' },

    btnPrimary: { padding: '14px 24px', borderRadius: 12, border: 'none', background: colors.primary, color: 'white', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flex: '1 1 auto', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)', transition: '0.2s' },
};

// CSS Injection

export default RktProgramList;