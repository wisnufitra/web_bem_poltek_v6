// src/pages/admin/activity/ProkerDivisi.jsx

import React, { useState, useEffect, useMemo } from 'react'; // useRef tetap dipakai di child component
import { db } from '../../../firebase/firebaseConfig';
import { toLocalDateString } from '../../../utils/wibTime';
import { safeHref } from '../../../utils/safeUrl';
import {
    collection, query, where, doc, setDoc, onSnapshot, updateDoc, arrayUnion, getDocs, getDoc
} from 'firebase/firestore';
import { uploadToGoogleDrive } from '../../../utils/driveUpload';
import { isFileSizeOk, MAX_UPLOAD_SIZE_BYTES } from '../../../utils/fileSizeLimit';
import { logActivity } from '../../../utils/logActivity';
import { useAdmin } from '../../../layouts/AdminLayout';
import {
  Calendar,
  Loader2,
  CheckCircle2,
  Search,
  Send,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Archive,
  Plus,
  Lock,
  FileCheck,
  Clock,
  Unlock,
  ShieldCheck,
  Eye,
  UserCircle,
} from 'lucide-react';
import { reportSnapshotError } from '../../../utils/snapshotError';
import InlineCss from '../../../components/common/InlineCss';
import { INLINE_CSS_1, styles } from './ProkerDivisi.styles';
import { Toast } from '../../../components/common/Toast';
import { BudgetInput, BudgetRealizationSummary, ChatInterface, DispositionCard, DocumentItem, ExternalFeedbackAlert, NextStepGuide, RevisionHistoryWidget, ScheduleInput, StatusStepper, TimelineItem, formatRp } from './ProkerDivisi.parts';
import { bolehMengajukan, isPimpinan } from '../../../utils/jabatan';
import BannerHanyaLihat from '../../../components/common/BannerHanyaLihat';
import { periodeAktifDari } from '../../../utils/periode';

// --- UTILS ---
const cleanPayload = (obj) => {
    return Object.entries(obj).reduce((acc, [key, value]) => {
        if (value !== undefined) acc[key] = value;
        return acc;
    }, {});
};

const parseRp = (str) => parseInt(str.replace(/\D/g, '')) || 0;

// --- MAIN COMPONENT ---

const ProkerDivisi = () => {
    const { profil, sysConfig, activeRole } = useAdmin();
    const myOrgId = activeRole?.entity_id;
    const myDivision = activeRole?.division;
    // Ketua/Wakil (pimpinan) melihat dan bisa bertindak atas program SEMUA divisi di organisasinya (audit ke bawah); peran lain hanya divisinya.
    const lihatSemuaDivisi = isPimpinan(activeRole);
    const myOrgName = activeRole?.entity_name;
    const periodeAktif = periodeAktifDari(sysConfig);
    const [memberOptions, setMemberOptions] = useState([]);

    // State Data
    const [loading, setLoading] = useState(true);
    const [programs, setPrograms] = useState([]);
    const [activeProposals, setActiveProposals] = useState({});
    
    // UI State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('PROPOSAL');
    const [selectedItem, setSelectedItem] = useState(null);
    const [toast, setToast] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isRescheduling, setIsRescheduling] = useState(false);
    const [rescheduleReason, setRescheduleReason] = useState('');

    // Esc menutup modal detail (kecuali saat sedang menyimpan)
    useEffect(() => {
        if (!isModalOpen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !isSubmitting) setIsModalOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isModalOpen, isSubmitting]);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');

    const filteredPrograms = useMemo(() => {
        return programs.filter(p => {
            const prop = activeProposals[p.id];
            const pStatus = prop?.status || 'BELUM MULAI';
            
            const matchSearch = p.namaKegiatan?.toLowerCase().includes(searchTerm.toLowerCase());
            
            let matchStatus = true;
            if (filterStatus === 'BELUM_MULAI') matchStatus = pStatus === 'BELUM MULAI';
            if (filterStatus === 'ON_PROGRESS') matchStatus = pStatus !== 'BELUM MULAI' && pStatus !== 'DONE';
            if (filterStatus === 'DONE') matchStatus = pStatus === 'DONE';

            return matchSearch && matchStatus;
        });
    }, [programs, activeProposals, searchTerm, filterStatus]);

    // Form State
    const [formData, setFormData] = useState({
        description: '',
        activityDate: '',
        dateMode: 'SINGLE', 
        startDate: '', endDate: '', startTime: '', endTime: '', 
        dateSeries: [], // Ini nanti menampung [{tgl: '', jam: '', lokasi: ''}]
        lokasi: '', // [PENTING] Field lokasi utama
        projectOfficer: '',
        waPjKegiatan: '',
        secretary: '',
        treasurer: '',
        budgetDetails: []
    });

    const [docList, setDocList] = useState([]); 
    const [lpjDocList, setLpjDocList] = useState([]); 
    const [lpjForm, setLpjForm] = useState({ realizedBudget: '' });

    const totalBudgetCalculated = useMemo(() => {
        return formData.budgetDetails.reduce((acc, curr) => acc + (curr.total || 0), 0);
    }, [formData.budgetDetails]);

    const checkConflict = useMemo(() => {
        if (!programs.length || !formData) return { status: 'SAFE', message: '', conflicts: [] };
        
        // 1. Dapatkan daftar tanggal yang dipilih panitia (Draft)
        let selectedDates = [];
        if (formData.dateMode === 'SINGLE' && formData.startDate) selectedDates.push(formData.startDate);
        else if (formData.dateMode === 'RANGE' && formData.startDate && formData.endDate) {
            let curr = new Date(formData.startDate + "T00:00:00");
            let end = new Date(formData.endDate + "T00:00:00");
            while (curr <= end) {
                selectedDates.push(toLocalDateString(curr));
                curr.setDate(curr.getDate() + 1);
            }
        } else if (formData.dateMode === 'SERIES') {
            formData.dateSeries?.forEach(s => { if (s.tgl) selectedDates.push(s.tgl); });
        } else if (formData.dateMode === 'TENTATIVE') {
             // Tentative terlalu luas, tidak bisa dicek bentroknya secara presisi
             return { status: 'TENTATIVE', message: 'Radar tidak memindai acara tentatif.', conflicts: [] };
        }

        if (selectedDates.length === 0) return { status: 'SAFE', message: '', conflicts: [] };

        let conflicts = [];

        // Helper untuk ekstrak tanggal dari program lain di database
        const getDatesOfProgram = (p) => {
            let dates = [];
            if (p.dateMode === 'SINGLE') dates.push(p.tglMulai);
            else if (p.dateMode === 'RANGE' && p.tglMulai && p.tglSelesai) {
                let curr = new Date(p.tglMulai + "T00:00:00");
                let end = new Date(p.tglSelesai + "T00:00:00");
                while (curr <= end) { dates.push(toLocalDateString(curr)); curr.setDate(curr.getDate() + 1); }
            } else if (p.dateMode === 'SERIES' && p.jadwalSeries) {
                p.jadwalSeries.forEach(s => dates.push(s.tgl));
            }
            return dates.filter(Boolean);
        };

        const isTimeOverlap = (s1, e1, s2, e2) => (!s1 || !e1 || !s2 || !e2) ? true : (s1 < e2 && e1 > s2);
        const isLocOverlap = (loc1, loc2) => {
            if (!loc1 || !loc2) return false;
            return loc1.toLowerCase().replace(/[^a-z0-9]/gi, '') === loc2.toLowerCase().replace(/[^a-z0-9]/gi, '');
        };

        // 2. Bandingkan dengan seluruh program yang berstatus APPROVED_DAGRI
        programs.forEach(p => {
            // Jangan bandingkan dengan diri sendiri atau yang belum disahkan
            if (p.id === selectedItem?.id || p.id === selectedItem?.programId || p.statusPenanggalan !== 'APPROVED_DAGRI') return;

            const pDates = getDatesOfProgram(p);
            const commonDates = selectedDates.filter(d => pDates.includes(d));

            if (commonDates.length > 0) {
                // Hari sama! Cek jam..
                // Catatan: Untuk mode SERIES, logika ini butuh mapping per hari, tapi untuk kemudahan kita asumsikan pakai start/endTime global atau abaikan jam jika beda mode.
                const tOverlap = isTimeOverlap(formData.startTime, formData.endTime, p.jamMulai, p.jamSelesai);
                
                if (tOverlap) {
                     // Jam tabrakan! Cek Lokasi..
                     const lOverlap = isLocOverlap(formData.lokasi, p.lokasi);
                     
                     conflicts.push({
                         nama: p.namaKegiatan,
                         divisi: p.penanggungJawab,
                         level: lOverlap ? 'HARD' : 'SOFT',
                         msg: lOverlap ? 'Ruangan & Waktu sama!' : 'Waktu bersamaan (Beda Ruang)'
                     });
                }
            }
        });

        if (conflicts.length === 0) return { status: 'SAFE', message: 'Aman dari bentrok jadwal.', conflicts: [] };
        
        const hasFatal = conflicts.some(c => c.level === 'HARD');
        return { 
            status: hasFatal ? 'HARD' : 'SOFT', 
            message: hasFatal ? 'Terdeteksi bentrok ruangan & waktu yang FATAL.' : 'Ada irisan waktu dengan acara lain.',
            conflicts 
        };

    }, [formData, programs, selectedItem]);

    // Fetch Members (Autocomplete)
    useEffect(() => {
        const fetchMembers = async () => {
            try {
                // Dulu membaca SELURUH koleksi users (NIM, email, dsb. ikut terunduh ke tiap anggota); sekarang hanya direktori nama.
                const snap = await getDocs(collection(db, 'users_directory'));
                const list = snap.docs.map(d => ({
                    id: d.id,
                    // Prioritaskan namaTampilan di awal
                    name: d.data().namaTampilan || "Tanpa Nama"
                }));
                list.sort((a, b) => a.name.localeCompare(b.name));
                setMemberOptions(list);
            } catch (error) { console.error("Error fetching members:", error); }
        };
        fetchMembers();
    }, []);

    // --- FETCH RKT & PROPOSAL DATA ---
    useEffect(() => {
        // Akun tanpa organisasi/divisi (mis. mahasiswa biasa): tidak ada yang dimuat. Dulu 'loading' dibiarkan true
        // sehingga halaman macet di spinner selamanya.
        if (!myOrgId || !myDivision) { setLoading(false); return; }

        const qPrograms = query(collection(db, 'programs'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif), ...(lihatSemuaDivisi ? [] : [where('penanggungJawab', '==', myDivision)]));
        const qProposals = query(collection(db, 'activity_proposals'), where('orgId', '==', myOrgId), ...(lihatSemuaDivisi ? [] : [where('divisionName', '==', myDivision)]), where('periode', '==', periodeAktif));

        // Dua listener dipasang sekali dan keduanya dilepas saat efek berakhir. Dulu listener proposal dibuat ulang di dalam
        // callback proposer program tanpa pernah dilepas (bocor, bacaan Firestore berlipat) dan efek dipasang ulang tiap modal dibuka.
        let programList = [];
        let proposalMap = {};
        let gotPrograms = false;
        let gotProposals = false;
        const publish = () => {
            if (!gotPrograms || !gotProposals) return;
            setActiveProposals(proposalMap);
            setPrograms(programList);
            // Realtime update saat modal terbuka (termasuk komentar terbaru); pertahankan state lokal UI
            setSelectedItem(prev => {
                if (!prev) return prev;
                const updatedData = proposalMap[prev.programId];
                return updatedData ? { ...prev, ...updatedData, dateMode: prev.dateMode } : prev;
            });
            setLoading(false);
        };
        const onErr = (error) => { reportSnapshotError(error, 'pages/admin/activity/ProkerDivisi'); setLoading(false); };

        const unsubPrograms = onSnapshot(qPrograms, (snap) => {
            programList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            gotPrograms = true;
            publish();
        }, onErr);
        const unsubProposals = onSnapshot(qProposals, (snapP) => {
            const map = {};
            snapP.docs.forEach(d => { map[d.data().programId] = { id: d.id, ...d.data() }; });
            proposalMap = map;
            gotProposals = true;
            publish();
        }, onErr);
        return () => { unsubPrograms(); unsubProposals(); };
    }, [myOrgId, myDivision, periodeAktif, lihatSemuaDivisi]);

    const showToast = (msg, type = 'success') => setToast({ msg, type });
    const bolehKirim = profil?.role_global === 'master' || bolehMengajukan(activeRole);

    const handleOpenModal = (program) => {
        const prop = activeProposals[program.id];
        
        const combinedData = { 
            ...program, ...prop, 
            programName: program.namaKegiatan,
            programId: prop?.programId || program.id, 
            rktId: prop?.rktId || program.rktId || null, 
            status: prop?.status || 'DRAFT',
            rktBudgetLimit: program.estimasiBiaya || 0 
        };

        setSelectedItem(combinedData);

        const sourceData = prop?.id ? prop : program; 

        setFormData({
            description: prop?.description || program.deskripsi || '',
            dateMode: sourceData.dateMode || (sourceData.tglMulai && !sourceData.tglSelesai ? 'SINGLE' : 'TENTATIVE'),
            startDate: sourceData.tglMulai || sourceData.bulanTentatif || '', 
            endDate: sourceData.tglSelesai || '', 
            startTime: sourceData.jamMulai || '', 
            endTime: sourceData.jamSelesai || '',
            
            // [UPDATE] Ambil data series (termasuk lokasi per pertemuan)
            dateSeries: sourceData.jadwalSeries || [], 
            
            // [UPDATE] Ambil lokasi utama
            lokasi: sourceData.lokasi || '', 
            
            activityDate: sourceData.tglMulai || '', 
            projectOfficer: prop?.committee?.projectOfficer || '', 
            waPjKegiatan: prop?.committee?.waPjKegiatan || '',
            secretary: prop?.committee?.secretary || '', 
            treasurer: prop?.committee?.treasurer || '',
            budgetDetails: prop?.budgetDetails || [] 
        });

        // Setup Docs
        const rawDocs = prop?.documents || [];
        const normalizedDocs = rawDocs.map(d => ({
            label: d.label, type: d.type || 'Pendukung',
            currentFile: d.currentFile || (d.url ? { url: d.url, uploadedAt: d.uploadedAt, fileName: d.fileName } : null),
            history: d.history || [], pendingFile: null 
        }));
        if (normalizedDocs.length === 0) {
            normalizedDocs.push({ label: 'Proposal Kegiatan', type: 'PROPOSAL', history: [], currentFile: null });
        }
        setDocList(normalizedDocs);

        // Setup LPJ
        const rawLpjDocs = prop?.reporting?.documents || [];
        let normalizedLpjDocs = rawLpjDocs.map(d => ({
            label: d.label, type: d.type,
            currentFile: d.currentFile, history: d.history || [], pendingFile: null
        }));
        if (normalizedLpjDocs.length === 0) {
            normalizedLpjDocs = [
                { label: 'LPJ', type: 'LPJ_DOC', history: [], currentFile: null },
                { label: 'SPJ', type: 'SPJ_DOC', history: [], currentFile: null }
            ];
        }
        setLpjDocList(normalizedLpjDocs);
        setLpjForm({ realizedBudget: prop?.reporting?.realizedBudget ? formatRp(prop.reporting.realizedBudget) : '' });

        // Tab Logic
        if (['COMPLETED','WAITING_REVIEW','REVISION_LPJ','WAITING_KM_LPJ','REVISION_LPJ_EXTERNAL','DONE'].includes(prop?.status)) {
            setActiveTab('LPJ');
        } else if (['APPROVED','SUBMITTED_TO_CAMPUS'].includes(prop?.status)) {
            setActiveTab('DISPOSISI');
        } else {
            setActiveTab('PROPOSAL');
        }

        setIsRescheduling(false);
        setRescheduleReason('');
        setIsModalOpen(true);
    };

    const submitProposal = async (isDraft) => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        if (!isDraft && sysConfig?.proposalLeadTime > 0) {
            const minDays = sysConfig.proposalLeadTime;
            const today = new Date();
            const startDate = new Date(formData.startDate);
            const diffTime = startDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < minDays) return showToast(`Gagal: Pengajuan minimal H-${minDays} hari sebelum kegiatan.`, "error");
        }
        
        if (!formData.description) return showToast("Deskripsi kegiatan wajib diisi!", "error");
        
        // --- 1. VALIDASI LOGIKA WAKTU ---
        if (formData.dateMode === 'SINGLE') {
            if (!formData.startDate) return showToast("Tanggal pelaksanaan wajib diisi!", "error");
            if (formData.startTime && formData.endTime && formData.endTime < formData.startTime) {
                return showToast("Jam selesai tidak boleh lebih awal dari jam mulai!", "error");
            }
        } else if (formData.dateMode === 'RANGE') {
            if (!formData.startDate || !formData.endDate) return showToast("Tanggal mulai dan selesai wajib diisi!", "error");
            if (formData.endDate < formData.startDate) return showToast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!", "error");
        } else if (formData.dateMode === 'SERIES') {
            if (!formData.dateSeries || formData.dateSeries.length === 0) return showToast("Jadwal runtutan minimal 1 hari!", "error");
            if (formData.dateSeries.some(s => !s.tgl)) return showToast("Ada tanggal yang kosong di jadwal runtutan!", "error");
        } else if (formData.dateMode === 'TENTATIVE') {
            if (!formData.startDate) return showToast("Estimasi bulan wajib diisi!", "error");
        }

        if (!isDraft) {
            if (!formData.projectOfficer) return showToast("Ketua Pelaksana wajib diisi!", "error");
            if (formData.budgetDetails.length === 0) return showToast("Rincian anggaran belum diisi!", "error");

            // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya RAB yang melebihi estimasi awal
            // hanya diberi window.confirm() yang bisa di-OK begitu saja, dan angka barunya tidak
            // pernah disinkron ke pagu org-wide -- jadi tracker anggaran (RktProgramList.jsx) bisa
            // menampilkan sisa pagu yang keliru. Di sini kita tegakkan HARD BLOCK terhadap pagu final
            // RKT org-wide (bukan cuma estimasi kegiatan ini sendiri), meniru persis logika
            // usedBudget/remainingBudget di RktProgramList.jsx.
            try {
                const rktDocId = `rkt_${myOrgId}_${periodeAktif.replace('/', '-')}`;
                const rktSnap = await getDoc(doc(db, 'rkt_submissions', rktDocId));
                const orgBudgetLimit = rktSnap.exists() ? (rktSnap.data().finalBudgetLimit || 0) : 0;

                if (orgBudgetLimit > 0) {
                    const validProgramIdCheck = selectedItem.programId || selectedItem.id;
                    const qOrgPrograms = query(collection(db, 'programs'), where('orgId', '==', myOrgId), where('periode', '==', periodeAktif));
                    const orgProgramsSnap = await getDocs(qOrgPrograms);
                    let otherProgramsUsedBudget = 0;
                    orgProgramsSnap.forEach(d => {
                        if (d.id === validProgramIdCheck) return; // Kegiatan ini sendiri dihitung terpisah di bawah (pakai nilai RAB baru)
                        const data = d.data();
                        if (data.statusPenanggalan === 'REJECTED_DAGRI') return;
                        otherProgramsUsedBudget += (data.estimasiBiaya || 0);
                    });

                    const projectedOrgTotal = otherProgramsUsedBudget + totalBudgetCalculated;
                    if (projectedOrgTotal > orgBudgetLimit) {
                        return showToast(`Gagal: Total RAB seluruh organisasi (${formatRp(projectedOrgTotal)}) akan melebihi Pagu Final RKT (${formatRp(orgBudgetLimit)}). Sisa pagu tidak cukup.`, "error");
                    }
                }
            } catch (e) {
                console.error("Gagal validasi pagu org-wide:", e);
            }

            const hasUploadedDoc = docList.some(d => d.currentFile || d.pendingFile);
            if (!hasUploadedDoc) return showToast("Wajib upload dokumen proposal!", "error");
        }
        
        // --- 2. FORMAT TAMPILAN & SORTING ---
        let dateDisplay = "-";
        let timestampSort = "";

        if (formData.dateMode === 'SINGLE') {
            dateDisplay = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            if(formData.startTime) dateDisplay += ` • ${formData.startTime}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'RANGE') {
            const d1 = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            const d2 = new Date(formData.endDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            dateDisplay = `${d1} s.d. ${d2}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'SERIES') {
            const sortedSeries = [...formData.dateSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
            const firstDate = new Date(sortedSeries[0].tgl).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            dateDisplay = `${sortedSeries.length} Pertemuan (Mulai: ${firstDate})`;
            timestampSort = sortedSeries[0].tgl;
        } else if (formData.dateMode === 'TENTATIVE') {
            const [y, m] = formData.startDate.split('-');
            if(y && m) dateDisplay = new Date(y, m-1).toLocaleString('id-ID', {month:'long', year:'numeric'});
            timestampSort = `${formData.startDate}-01`;
        }

        // --- 3. SANITASI DATA (Pembersihan Sampah Data) ---
        const cleanDateData = {
            dateMode: formData.dateMode,
            tglMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startDate : "",
            tglSelesai: formData.dateMode === 'RANGE' ? formData.endDate : "",
            jamMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startTime : "",
            jamSelesai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.endTime : "",
            bulanTentatif: formData.dateMode === 'TENTATIVE' ? formData.startDate : "",
            jadwalSeries: formData.dateMode === 'SERIES' ? formData.dateSeries : [],
            lokasi: formData.dateMode === 'SERIES' ? "" : (formData.lokasi || "")
        };

        setIsSubmitting(true);
        try {
            const validProgramId = selectedItem.programId || selectedItem.id;
            const proposalId = selectedItem.id && selectedItem.id.startsWith('act_') ? selectedItem.id : `act_${validProgramId}`;
            const folder = [periodeAktif.replace('/','-'), myOrgName, (selectedItem?.penanggungJawab || selectedItem?.divisionName || myDivision), selectedItem.programName, "Pengajuan"];
            
            const processedDocs = await Promise.all(docList.map(async (docItem) => {
                if (docItem.pendingFile) {
                    const url = await uploadToGoogleDrive(docItem.pendingFile, folder);
                    const newFileObj = { url, uploadedAt: new Date().toISOString(), fileName: docItem.pendingFile.name, uploadedBy: profil.namaTampilan };
                    let newHistory = docItem.history || [];
                    if (docItem.currentFile) newHistory.push({ ...docItem.currentFile, archivedAt: new Date().toISOString() });
                    return { label: docItem.label, type: docItem.type, currentFile: newFileObj, history: newHistory, pendingFile: null };
                }
                return { label: docItem.label, type: docItem.type, currentFile: docItem.currentFile, history: docItem.history || [] };
            }));

            let newStatus = isDraft ? 'DRAFT' : 'WAITING_INTERNAL';
            if (!isDraft) {
                if (selectedItem.status === 'REVISION_INTERNAL') newStatus = 'WAITING_INTERNAL';
                else if (selectedItem.status === 'REVISION_KM') newStatus = 'WAITING_KM'; 
            }

            let resetData = {};
            if (!isDraft) {
                 if (newStatus === 'WAITING_INTERNAL') {
                    resetData = { 'approvals.internal.ketua.status': 'WAITING', 'approvals.internal.sekjen.status': 'WAITING', 'approvals.internal.bendahara.status': 'WAITING' };
                } else if (newStatus === 'WAITING_KM') {
                    resetData = { 'approvalsKM.bem_dagri.status': 'WAITING', 'approvalsKM.bem_sekjen.status': 'WAITING', 'approvalsKM.bem_keu.status': 'WAITING', 'approvalsKM.dpm_banggar.status': 'WAITING' };
                }
            }

            // --- 4. SINKRONISASI KE DAGRI (programs) ---
            if (!isDraft) {
                const programUpdatePayload = {
                    projectOfficer: formData.projectOfficer || "",
                    waPjKegiatan: formData.waPjKegiatan || "",
                    description: formData.description || "",
                    // JIKA Dagri membuka gembok, kita push tanggal barunya ke Dagri dan kembalikan statusnya jadi WAITING
                    ...(selectedItem.isScheduleLocked === false && {
                        ...cleanDateData, // Masukkan data bersih
                        dateDisplay: dateDisplay,
                        timestampSort: timestampSort,
                        statusPenanggalan: 'WAITING_DAGRI'
                    })
                };
                // PERBAIKAN (audit menyeluruh 2026-07-30): sebelumnya RAB detail (totalBudgetCalculated)
                // yang lebih besar dari estimasi awal RKT (selectedItem.rktBudgetLimit, berasal dari
                // programs.estimasiBiaya) tidak pernah ditulis balik ke sini -- tracker anggaran org-wide
                // (RktProgramList.jsx) jadi tidak pernah tahu RAB real sudah membengkak.
                if (totalBudgetCalculated !== (selectedItem.rktBudgetLimit || 0)) {
                    programUpdatePayload.estimasiBiaya = totalBudgetCalculated;
                }
                await updateDoc(doc(db, 'programs', validProgramId), programUpdatePayload);
            }

            // --- 5. EKSEKUSI SIMPAN PROPOSAL ---
            const rawPayload = {
                id: proposalId, programId: validProgramId, rktId: selectedItem.rktId || null, 
                orgId: myOrgId, orgName: myOrgName, divisionName: (selectedItem?.penanggungJawab || selectedItem?.divisionName || myDivision), periode: periodeAktif,
                activityName: selectedItem.programName,
                
                ...cleanDateData, // Masukkan data bersih ke proposal juga
                dateDisplay: dateDisplay, 
                description: formData.description || "", 
                
                committee: { projectOfficer: formData.projectOfficer, waPjKegiatan: formData.waPjKegiatan, secretary: formData.secretary, treasurer: formData.treasurer },
                wa_pj_kegiatan: formData.waPjKegiatan,
                budgetDetails: formData.budgetDetails,
                budgetRequested: totalBudgetCalculated, 

                documents: processedDocs,
                status: newStatus,
                lastUpdated: new Date().toISOString(),
                ...resetData
            };

            await setDoc(doc(db, 'activity_proposals', proposalId), cleanPayload(rawPayload), { merge: true });
            
            await updateDoc(doc(db, 'activity_proposals', proposalId), {
                history: arrayUnion({
                    action: isDraft ? 'DRAFT_SAVED' : 'SUBMIT_PROPOSAL',
                    actor: profil.namaTampilan, timestamp: new Date().toISOString(),
                    note: selectedItem.status === 'REVISION_KM' ? 'Mengirim perbaikan ke BEM/DPM.' : 'Mengirim pengajuan.'
                })
            });

            // PERBAIKAN (audit menyeluruh 2026-07-30): pengajuan proposal proker sebelumnya
            // tidak tercatat sama sekali di log aktivitas sistem (histori).
            if (!isDraft) {
                logActivity(`Mengajukan proposal kegiatan "${selectedItem.programName}" (${(selectedItem?.penanggungJawab || selectedItem?.divisionName || myDivision)}, ${myOrgName})`)
                    .catch(err => console.error("Gagal mencatat log aktivitas:", err));
            }

            showToast(isDraft ? "Draft tersimpan" : "Pengajuan terkirim!");
            if (!isDraft) setIsModalOpen(false);

        } catch (e) {
            console.error("Submit Error:", e);
            showToast(e?.code === 'permission-denied'
                ? "Akun Anda tidak berwenang menyimpan perubahan ini (ditolak aturan basis data). Hubungi admin pusat."
                : "Gagal menyimpan pengajuan: " + (e?.message || "kesalahan tidak dikenal"), "error");
        } finally { setIsSubmitting(false); }
    };

    const submitLPJ = async () => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        // 1. Validasi Input Dasar
        if (!lpjForm.realizedBudget) return showToast("Isi Realisasi Anggaran!", "error");
        
        // Cek apakah ada file yang diupload (baik file baru atau file lama yang dipertahankan)
        const hasFile = lpjDocList.some(d => d.currentFile || d.pendingFile);
        if (!hasFile) return showToast("Wajib upload dokumen LPJ/SPJ!", "error");

        setIsSubmitting(true);
        try {
            const proposalId = selectedItem.id;
            
            // Gunakan struktur folder yang rapi di Google Drive untuk LPJ
            const folder = [periodeAktif.replace('/','-'), myOrgName, (selectedItem?.penanggungJawab || selectedItem?.divisionName || myDivision), selectedItem.programName, "LPJ_Final"];

            // 2. Proses Upload Dokumen & Versioning
            const processedLpjDocs = await Promise.all(lpjDocList.map(async (docItem) => {
                // Jika panitia memilih file baru (Upload Baru / Revisi)
                if (docItem.pendingFile) {
                    const url = await uploadToGoogleDrive(docItem.pendingFile, folder);
                    
                    const newFileObj = { 
                        url, 
                        uploadedAt: new Date().toISOString(), 
                        fileName: docItem.pendingFile.name, 
                        uploadedBy: profil.namaTampilan 
                    };

                    // *** LOGIC VERSIONING ***
                    // Pindahkan file lama ke history (Arsip) agar tidak hilang
                    let newHistory = docItem.history || [];
                    if (docItem.currentFile) {
                        newHistory.push({ 
                            ...docItem.currentFile, 
                            archivedAt: new Date().toISOString() 
                        });
                    }

                    return { label: docItem.label, type: docItem.type, currentFile: newFileObj, history: newHistory, pendingFile: null };
                }
                
                // Jika tidak ada perubahan file pada item ini, kembalikan seperti semula
                return { label: docItem.label, type: docItem.type, currentFile: docItem.currentFile, history: docItem.history || [] };
            }));

            // 3. Tentukan Routing Status (Internal vs Eksternal)
            const isExternalRevision = selectedItem.status === 'REVISION_LPJ_EXTERNAL';
            
            // Jika ini perbaikan dari BEM/DPM, arahkan kembali ke BEM/DPM (WAITING_KM_LPJ).
            // Jika ini submit pertama kali ATAU revisi internal, arahkan status utama ke COMPLETED.
            const nextStatus = isExternalRevision ? 'WAITING_KM_LPJ' : 'COMPLETED'; 

            let resetData = {};
            if (isExternalRevision) {
                // Reset persetujuan BEM/DPM karena file baru saja direvisi
                resetData = { 
                    'approvalsKM.bem_dagri.status': 'WAITING', 
                    'approvalsKM.bem_sekjen.status': 'WAITING', 
                    'approvalsKM.bem_keu.status': 'WAITING', 
                    'approvalsKM.dpm_banggar.status': 'WAITING'
                };
            } else {
                // Set sub-status reporting ke WAITING_REVIEW (Masuk ke antrean Audit Internal Ketua/Sekjen Divisi)
                resetData = { 'reporting.status': 'WAITING_REVIEW' };
            }

            // 4. Eksekusi Simpan ke Firestore
            await updateDoc(doc(db, 'activity_proposals', proposalId), {
                'reporting.realizedBudget': parseRp(lpjForm.realizedBudget),
                'reporting.documents': processedLpjDocs, 
                ...resetData,
                status: nextStatus,
                history: arrayUnion({ 
                    action: 'LPJ_SUBMITTED', 
                    actor: profil.namaTampilan, 
                    timestamp: new Date().toISOString(), 
                    note: isExternalRevision ? 'Mengirim perbaikan LPJ ke BEM/DPM.' : 'Mengirim Laporan Akhir (LPJ) untuk Audit Internal.' 
                })
            });

            // PERBAIKAN (audit menyeluruh 2026-07-30): pengiriman LPJ sebelumnya tidak tercatat
            // sama sekali di log aktivitas sistem (histori).
            logActivity(`Mengirim LPJ kegiatan "${selectedItem.programName}" (${(selectedItem?.penanggungJawab || selectedItem?.divisionName || myDivision)}, ${myOrgName})`)
                .catch(err => console.error("Gagal mencatat log aktivitas:", err));

            showToast("Laporan berhasil dikirim!");
            setIsModalOpen(false);
        } catch(e) {
            console.error("Error submit LPJ:", e);
            showToast("Gagal upload LPJ", "error"); 
        } finally { 
            setIsSubmitting(false); 
        }
    };

    // [UPDATED] Send Comment Function (Tanpa chatMsg state)
    const sendComment = async (textToSend) => {
        const message = textToSend; 
        if (!message || !message.trim()) return;

        // [LOGIC BARU] Kirim Nama Divisi sebagai 'Position'
        const newComment = {
            id: Date.now().toString(),
            text: message,
            sender: profil.namaTampilan,
            role: 'DIVISI', // Role system
            position: myDivision || 'Anggota Divisi', // [BARU] Tampilkan nama divisi (misal: 'KOMINFO')
            timestamp: new Date().toISOString()
        };

        // Optimistic Update
        setSelectedItem(prev => ({
            ...prev,
            comments: [...(prev.comments || []), newComment]
        }));

        try {
            await updateDoc(doc(db, 'activity_proposals', selectedItem.id), { 
                comments: arrayUnion(newComment) 
            });
        } catch (e) { 
            console.error("Gagal kirim chat:", e);
            showToast("Gagal kirim pesan", "error");
        }
    };

    const submitScheduleOnly = async (isRescheduleMode = false) => {
        if (!bolehKirim) return showToast("Jabatan Anda hanya dapat melihat. Pengajuan dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.", "error");
        // --- 1. VALIDASI LOGIKA WAKTU (Anti Human-Error) ---
        if (formData.dateMode === 'SINGLE') {
            if (!formData.startDate) return showToast("Tanggal pelaksanaan wajib diisi!", "error");
            if (formData.startTime && formData.endTime && formData.endTime < formData.startTime) {
                return showToast("Jam selesai tidak boleh lebih awal dari jam mulai!", "error");
            }
        } else if (formData.dateMode === 'RANGE') {
            if (!formData.startDate || !formData.endDate) return showToast("Tanggal mulai dan selesai wajib diisi!", "error");
            if (formData.endDate < formData.startDate) return showToast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai!", "error");
        } else if (formData.dateMode === 'SERIES') {
            if (!formData.dateSeries || formData.dateSeries.length === 0) return showToast("Jadwal runtutan minimal 1 hari!", "error");
            if (formData.dateSeries.some(s => !s.tgl)) return showToast("Ada tanggal yang kosong di jadwal runtutan!", "error");
        } else if (formData.dateMode === 'TENTATIVE') {
            if (!formData.startDate) return showToast("Estimasi bulan wajib diisi!", "error");
        }

        // Alasan perubahan jadwal diisi lewat kolom di kotak "Mode Pengajuan Reschedule" (pengganti prompt() bawaan browser).
        let alasanReschedule = "";
        if (isRescheduleMode) {
            alasanReschedule = rescheduleReason.trim();
            if (!alasanReschedule) return showToast("Isi alasan perubahan jadwal terlebih dulu.", "error");
        }

        // --- 2. FORMAT TAMPILAN & SORTING ---
        let dateDisplay = "-";
        let timestampSort = "";

        if (formData.dateMode === 'SINGLE') {
            dateDisplay = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            if(formData.startTime) dateDisplay += ` • ${formData.startTime}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'RANGE') {
            const d1 = new Date(formData.startDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            const d2 = new Date(formData.endDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
            dateDisplay = `${d1} s.d. ${d2}`;
            timestampSort = formData.startDate;
        } else if (formData.dateMode === 'SERIES') {
            const sortedSeries = [...formData.dateSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
            const firstDate = new Date(sortedSeries[0].tgl).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
            dateDisplay = `${sortedSeries.length} Pertemuan (Mulai: ${firstDate})`;
            timestampSort = sortedSeries[0].tgl;
        } else if (formData.dateMode === 'TENTATIVE') {
            const [y, m] = formData.startDate.split('-');
            if(y && m) dateDisplay = new Date(y, m-1).toLocaleString('id-ID', {month:'long', year:'numeric'});
            timestampSort = `${formData.startDate}-01`;
        }

        // --- 3. SANITASI DATA (Pembersihan Sampah Data) ---
        // Logika: Memaksa data yang tidak relevan dengan mode yang dipilih menjadi Kosong!
        const cleanDateData = {
            dateMode: formData.dateMode,
            tglMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startDate : "",
            tglSelesai: formData.dateMode === 'RANGE' ? formData.endDate : "",
            jamMulai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.startTime : "",
            jamSelesai: ['SINGLE', 'RANGE'].includes(formData.dateMode) ? formData.endTime : "",
            bulanTentatif: formData.dateMode === 'TENTATIVE' ? formData.startDate : "",
            jadwalSeries: formData.dateMode === 'SERIES' ? formData.dateSeries : [],
            lokasi: formData.dateMode === 'SERIES' ? "" : (formData.lokasi || "")
        };

        setIsSubmitting(true);
        try {
            const validProgramId = selectedItem.programId || selectedItem.id;
            const nextStatus = isRescheduleMode ? 'WAITING_RESCHEDULE_DAGRI' : 'WAITING_DAGRI';

            // --- EKSEKUSI UPDATE KE FIREBASE ---
            await updateDoc(doc(db, 'programs', validProgramId), {
                // [TAMBAHKAN 2 BARIS INI AGAR DAGRI BISA BACA SIAPA KETUANYA]
                projectOfficer: formData.projectOfficer || "",
                waPjKegiatan: formData.waPjKegiatan || "",
                
                ...cleanDateData, 
                dateDisplay: dateDisplay,
                timestampSort: timestampSort,
                statusPenanggalan: nextStatus, 
                isScheduleLocked: true, 
                ...(isRescheduleMode && { catatanReschedule: alasanReschedule })
            });

            showToast(isRescheduleMode ? "Pengajuan perubahan jadwal terkirim ke Dagri." : "Pengajuan jadwal terkirim ke Dagri.");
            setIsModalOpen(false);
            setIsRescheduling(false);
            setRescheduleReason('');
        } catch (e) {
            console.error(e);
            showToast(e?.code === 'permission-denied'
                ? "Akun Anda tidak berwenang mengubah status jadwal (ditolak aturan basis data). Hubungi admin pusat/Dagri."
                : "Gagal mengirim jadwal. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const isEditable = !selectedItem?.status || ['DRAFT', 'REVISION_INTERNAL', 'REVISION_KM', 'REVISION_LPJ_EXTERNAL'].includes(selectedItem.status);
    const hasDisposition = ['APPROVED', 'COMPLETED', 'WAITING_KM_LPJ', 'REVISION_LPJ_EXTERNAL', 'DONE', 'SUBMITTED_TO_CAMPUS'].includes(selectedItem?.status);
    // Izinkan edit jika status APPROVED (sudah disposisi), atau sedang Revisi LPJ
    const isLpjEditable = ['APPROVED', 'SUBMITTED_TO_CAMPUS', 'COMPLETED', 'REVISION_LPJ', 'REVISION_LPJ_EXTERNAL'].includes(selectedItem?.status);
    const comments = selectedItem?.comments || [];
    const isDagriApproved = selectedItem?.statusPenanggalan === 'APPROVED_DAGRI';
    const canRequestReschedule = !selectedItem?.status || ['DRAFT', 'REVISION_INTERNAL', 'REVISION_KM'].includes(selectedItem.status);
    
    if (loading) return <div style={styles.loadingContainer}><InlineCss css={INLINE_CSS_1} /><Loader2 className="spin" size={40} color="#2563EB"/></div>;

    // Tanpa organisasi/divisi aktif (mis. mahasiswa biasa) halaman ini tidak punya data; jelaskan, jangan tampil kosong.
    if (!myOrgId || !myDivision) {
        return (
            <div style={styles.container}>
                <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>🔒</div>
                    <h3 style={{color: '#1E293B', marginBottom: 8}}>Halaman Khusus Anggota Divisi</h3>
                    <p style={{color: '#64748B', maxWidth: 460, margin: '0 auto', lineHeight: 1.6}}>
                        Anda belum memiliki jabatan pada divisi di organisasi mana pun, sehingga tidak ada program kerja yang dapat ditampilkan. Jika Anda sudah menjadi pengurus, pilih jabatan yang sesuai di menu samping atau hubungi pengurus inti organisasi Anda.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            {!bolehKirim && <BannerHanyaLihat />}
            <datalist id="memberOptionsList">{memberOptions.map((m) => <option key={m.id} value={m.name} />)}</datalist>
            <InlineCss css={INLINE_CSS_1} />

            <header className="pd-header" style={styles.header}>
                <div style={styles.headerLeft}>
                    <div>
                        <div style={styles.breadcrumb}>Ruang Kerja Divisi • {periodeAktif}</div>
                        <h1 style={styles.pageTitle}>Program Kerja <span style={{color: '#2563EB'}}>{lihatSemuaDivisi ? 'Semua Divisi' : myDivision}</span></h1>
                        <div style={styles.orgBadge}>{myOrgName}</div>
                    </div>
                </div>

                <div style={styles.headerRight}>
                    <div style={styles.statCard}>
                        <div style={styles.statItem}>
                            <div style={styles.statValue}>{programs.length}</div>
                            <div style={styles.statLabel}>Total Proker</div>
                        </div>
                        <div style={styles.statDivider}></div>
                        <div style={styles.statItem}>
                            <div style={{...styles.statValue, color: '#D97706'}}>
                                {programs.filter(p => activeProposals[p.id]?.status !== 'DONE' && activeProposals[p.id]?.status).length}
                            </div>
                            <div style={styles.statLabel}>Sedang Proses</div>
                        </div>
                        <div style={styles.statDivider}></div>
                        <div style={styles.statItem}>
                            <div style={{...styles.statValue, color: '#16A34A'}}>
                                {programs.filter(p => activeProposals[p.id]?.status === 'DONE').length}
                            </div>
                            <div style={styles.statLabel}>Telah Selesai</div>
                        </div>
                    </div>
                </div>
            </header>

            <div style={styles.controlsArea}>
                <div style={styles.controlRow}>
                    <div style={styles.searchBar}>
                        <Search size={18} color="#94a3b8" style={{marginLeft: 16}}/>
                        <input maxLength={300} placeholder="Cari kegiatan divisi..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={styles.searchInput} />
                    </div>
                    <div style={styles.filterGroup}>
                        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={styles.selectFilter}>
                            <option value="ALL">Semua Status Acara</option>
                            <option value="BELUM_MULAI">Belum Mulai</option>
                            <option value="ON_PROGRESS">Dalam Proses</option>
                            <option value="DONE">Selesai (LPJ ACC)</option>
                        </select>
                    </div>
                </div>
            </div>

            {filteredPrograms.length === 0 ? (
                <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>📂</div>
                    <h3 style={{color: '#1E293B', marginBottom: 8}}>Tidak Ada Kegiatan</h3>
                    <p style={{color: '#64748B', maxWidth: 400, margin: '0 auto'}}>Belum ada program kerja yang sesuai dengan pencarian atau filter status ini.</p>
                </div>
            ) : (
                <div style={styles.grid}>
                    {filteredPrograms.map(prog => {
                        const prop = activeProposals[prog.id];
                        const status = prop?.status || 'BELUM MULAI';
                        
                        const statusDagri = prog.statusPenanggalan || 'WAITING_DAGRI';
                        const isDagriApproved = statusDagri === 'APPROVED_DAGRI';
                        
                        return (
                            <div key={prog.id} style={{...styles.card, opacity: isDagriApproved ? 1 : 0.85}}>
                                <div style={styles.cardHeader}>
                                    <span style={styles.catBadge}>{prog.kategori}</span>
                                    
                                    {!isDagriApproved ? (
                                        <span style={{fontSize:'0.65rem', fontWeight:800, color:'#B45309', background:'#FEF3C7', padding:'4px 8px', borderRadius:6, display:'flex', alignItems:'center', gap:4, border:'1px solid #FDE68A'}}>
                                            <Lock size={12}/> MENUNGGU DAGRI
                                        </span>
                                    ) : (
                                        <span style={{fontSize:'0.7rem', fontWeight:700, background: status === 'BELUM MULAI' ? '#F1F5F9' : (status.includes('REVISION') ? '#FEF2F2' : (status === 'DONE' || status === 'APPROVED' ? '#F0FDF4' : '#EFF6FF')), color: status.includes('REVISION') ? '#DC2626' : (status === 'DONE' || status === 'APPROVED' ? '#16A34A' : '#2563EB'), padding: '4px 8px', borderRadius: 6}}>
                                            {status.replace(/_/g, ' ')}
                                        </span>
                                    )}
                                </div>
                                <h3 style={styles.cardTitle}>{prog.namaKegiatan}</h3>
                                <div style={styles.cardInfo}><Calendar size={14}/> {prog.dateDisplay}</div>
                                {prog.estimasiBiaya > 0 && <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:12}}>Pagu: {formatRp(prog.estimasiBiaya)}</div>}
                                
                                <button 
                                    onClick={() => handleOpenModal(prog)} 
                                    style={{
                                        ...styles.btnCard, 
                                        background: 'white',
                                        color: '#0F172A',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {status !== 'BELUM MULAI' ? 'Lihat Detail Acara' : 'Buka Pengajuan'} 
                                    <ChevronRight size={16}/>
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {isModalOpen && selectedItem && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent} role="dialog" aria-modal="true" aria-label={selectedItem.programName}>
                        <div style={styles.modalHeader}>
                            <div><h2 style={styles.modalTitle}>{selectedItem.programName}</h2></div>
                            <button aria-label="Tutup" onClick={()=>setIsModalOpen(false)} style={styles.closeBtn}><XCircle size={24}/></button>
                        </div>
                        <div style={{padding:'0 24px'}}>
                            <StatusStepper 
                                status={selectedItem.status} 
                                reportingStatus={selectedItem.reporting?.status} // Tambahkan ini
                            />
                        </div>
                        
                        <div style={styles.tabContainer}>
                            <button onClick={()=>setActiveTab('PROPOSAL')} style={activeTab === 'PROPOSAL' ? styles.tabActive : styles.tab}>1. Dokumen Pengajuan</button>
                            <button onClick={()=>setActiveTab('DISPOSISI')} disabled={!hasDisposition} style={activeTab === 'DISPOSISI' ? styles.tabActive : (!hasDisposition ? styles.tabDisabled : styles.tab)}>
                                2. Disposisi {!hasDisposition && <Lock size={12}/>}
                            </button>
                            <button onClick={()=>setActiveTab('DISKUSI')} style={activeTab === 'DISKUSI' ? styles.tabActive : styles.tab}>
                                Diskusi {comments.length > 0 && <span style={styles.badge}>{comments.length}</span>}
                            </button>
                            <button onClick={()=>setActiveTab('LPJ')} disabled={!hasDisposition} style={activeTab === 'LPJ' ? styles.tabActive : (!hasDisposition ? styles.tabDisabled : styles.tab)}>
                                3. LPJ Akhir {!hasDisposition && <Lock size={12}/>}
                            </button>
                            <button onClick={()=>setActiveTab('HISTORY')} style={activeTab === 'HISTORY' ? styles.tabActive : styles.tab}>Riwayat</button>
                        </div>

                        <div style={styles.modalBody}>
                            {activeTab === 'PROPOSAL' && (
                                <div style={styles.fadeIn}>
                                    
                                    {/* --- SECTION 1: NOTIFIKASI & KONTEKS REVISI --- */}

                                    {/* 1. ALERT REVISI EKSTERNAL */}
                                    <ExternalFeedbackAlert history={selectedItem.history} status={selectedItem.status} />

                                    {/* 2. ALERT REVISI INTERNAL (Hanya muncul TEGAS jika status sedang REVISI) */}
                                    {(selectedItem.status === 'REVISION_INTERNAL' && !selectedItem.status.includes('LPJ')) && (
                                        <div style={styles.revisionBox}>
                                            <div style={{display:'flex', gap:12}}>
                                                <AlertTriangle size={24} color="#DC2626"/>
                                                <div>
                                                    <h4 style={{margin:0, color:'#991B1B', fontSize:'1rem'}}>Perbaikan Internal Diperlukan</h4>
                                                    <p style={{fontSize:'0.9rem', color:'#7F1D1D', margin:'4px 0'}}>
                                                        Proposal dikembalikan. Mohon perbaiki sesuai catatan di bawah ini.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* [UPDATED] 3. WIDGET RIWAYAT REVISI (SELALU MUNCUL JIKA ADA HISTORY) */}
                                    {/* Widget ini sekarang pintar: 
                                        - Jika tidak ada history revisi -> Tidak render apa-apa
                                        - Jika ada history revisi -> Render (Default terbuka jika status REVISION, tertutup jika WAITING/DRAFT) 
                                    */}
                                    <RevisionHistoryWidget history={selectedItem.history} currentStatus={selectedItem.status} />


                                    {/* --- SECTION 2: FORM INPUT DATA --- */}
                                    <div style={{display:'flex', gap: 24, flexDirection: 'column'}}>
                                        
                                        {/* Layout Grid: Kiri (Info) - Kanan (Budget) */}
                                        <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: 24}}>
                                            
                                            {/* KOLOM KIRI: INFORMASI KEGIATAN */}
                                            <div style={styles.formSection}>
                                                <h4 style={styles.sectionTitle}>Informasi Kegiatan</h4>
                                                
                                                {/* Deskripsi */}
                                                <div style={{marginBottom: 16}}>
                                                    <label style={styles.label}>Deskripsi Latar Belakang</label>
                                                    <textarea 
                                                        rows={4} 
                                                        style={styles.textarea} 
                                                        disabled={!isEditable} 
                                                        value={formData.description} 
                                                        onChange={e=>setFormData({...formData, description:e.target.value})}
                                                        placeholder="Jelaskan latar belakang, tujuan, dan gambaran umum kegiatan..."
                                                    />
                                                </div>
                                                
                                                {/* Struktur Panitia */}
                                                <div style={{marginTop: 20}}>
                                                    <label style={styles.label}>Susunan Kepanitiaan</label>
                                                    <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:12, fontStyle:'italic'}}>
                                                        *Ketik nama untuk mencari dari database anggota, atau ketik manual jika tidak ada.
                                                    </div>

                                                    <div style={{display:'flex', flexDirection:'column', gap:16}}>
                                                        
                                                        {/* Ketua Pelaksana */}
                                                        <div>
                                                            <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Ketua Pelaksana (Project Officer)</div>
                                                            <div style={{display:'flex', gap: 12}}>
                                                                <div style={{position:'relative', flex: 1.5}}>
                                                                    <UserCircle size={18} style={{position:'absolute', left:12, top:12, color:'#2563EB'}}/>
                                                                    <input maxLength={300} 
                                                                        type="text" 
                                                                        list={formData.projectOfficer ? "memberOptionsList" : ""} 
                                                                        style={{...styles.input, paddingLeft:40}} 
                                                                        placeholder="Nama Ketua Pelaksana"
                                                                        disabled={!isEditable}
                                                                        value={formData.projectOfficer}
                                                                        onChange={e=>setFormData({...formData, projectOfficer:e.target.value})}
                                                                        autoComplete="off" 
                                                                    />
                                                                </div>
                                                                <div style={{flex: 1}}>
                                                                    <input maxLength={20} 
                                                                        type="tel" 
                                                                        style={styles.input} 
                                                                        placeholder="WA PJ: 08..."
                                                                        disabled={!isEditable}
                                                                        value={formData.waPjKegiatan}
                                                                        onChange={e=>setFormData({...formData, waPjKegiatan:e.target.value})}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div style={{display:'flex', gap:16}}>
                                                            {/* Sekretaris */}
                                                            <div style={{flex:1}}>
                                                                <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Sekretaris</div>
                                                                <div style={{position:'relative'}}>
                                                                    <input maxLength={300} 
                                                                        type="text" list={formData.secretary ? "memberOptionsList" : ""}
                                                                        style={{...styles.input}} 
                                                                        placeholder="Nama Sekretaris"
                                                                        disabled={!isEditable}
                                                                        value={formData.secretary}
                                                                        onChange={e=>setFormData({...formData, secretary:e.target.value})}
                                                                        autoComplete="off"
                                                                    />
                                                                </div>
                                                            </div>

                                                            {/* Bendahara */}
                                                            <div style={{flex:1}}>
                                                                <div style={{fontSize:'0.75rem', color:'#64748B', marginBottom:4, fontWeight:600}}>Bendahara</div>
                                                                <div style={{position:'relative'}}>
                                                                    <input maxLength={300} 
                                                                        type="text" list={formData.secretary ? "memberOptionsList" : ""}
                                                                        style={{...styles.input}} 
                                                                        placeholder="Nama Bendahara"
                                                                        disabled={!isEditable}
                                                                        value={formData.treasurer}
                                                                        onChange={e=>setFormData({...formData, treasurer:e.target.value})}
                                                                        autoComplete="off"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Komponen Jadwal Kompleks (Single/Range/Series) */}
                                                        <div style={{position: 'relative'}}>
                                                            <ScheduleInput 
                                                                data={formData}
                                                                // LOGIKA PENGUNCIAN YANG DIPERBAIKI:
                                                                disabled={
                                                                    // 1. Jika sedang klik "Ajukan Perubahan Jadwal", form TERBUKA
                                                                    isRescheduling ? false : 
                                                                    // 2. Jika Dagri "Buka Gembok" (misal ada revisi), form TERBUKA
                                                                    (selectedItem.isScheduleLocked === false) ? false : 
                                                                    // 3. Jika statusnya sudah di-ACC Dagri, form TERKUNCI (harus via tombol Reschedule)
                                                                    isDagriApproved ? true : 
                                                                    // 4. Jika sedang diajukan (WAITING_DAGRI) dan belum di-ACC, form TERKUNCI
                                                                    (selectedItem.statusPenanggalan === 'WAITING_DAGRI' || selectedItem.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI') ? true :
                                                                    // 5. Default jika baru buat (DRAFT / BELUM ADA STATUS): form TERBUKA
                                                                    false
                                                                } 
                                                                onChange={(newTimeData) => setFormData({ ...formData, ...newTimeData })}
                                                            />

                                                            {(isRescheduling || !isDagriApproved) && formData.dateMode !== 'TENTATIVE' && formData.startDate && (
                                                                <div style={{
                                                                    marginTop: 12, padding: '12px 16px', borderRadius: 8, fontSize: '0.85rem',
                                                                    background: checkConflict.status === 'SAFE' ? '#F0FDF4' : (checkConflict.status === 'HARD' ? '#FEF2F2' : '#FFFBEB'),
                                                                    border: `1px solid ${checkConflict.status === 'SAFE' ? '#BBF7D0' : (checkConflict.status === 'HARD' ? '#FECACA' : '#FDE68A')}`,
                                                                }}>
                                                                    <div style={{display:'flex', alignItems:'center', gap:8, fontWeight:700, color: checkConflict.status === 'SAFE' ? '#16A34A' : (checkConflict.status === 'HARD' ? '#DC2626' : '#D97706'), marginBottom: checkConflict.conflicts.length > 0 ? 8 : 0}}>
                                                                        {checkConflict.status === 'SAFE' ? <CheckCircle2 size={16}/> : <AlertTriangle size={16}/>}
                                                                        {checkConflict.status === 'SAFE' ? 'Radar: Jadwal Terlihat Kosong & Aman' : 'Radar: Terdeteksi Irisan Jadwal'}
                                                                    </div>
                                                                    
                                                                    {checkConflict.conflicts.length > 0 && (
                                                                        <ul style={{margin:0, paddingLeft:20, color: checkConflict.status === 'HARD' ? '#991B1B' : '#92400E', lineHeight:1.5}}>
                                                                            {checkConflict.conflicts.map((c, i) => (
                                                                                <li key={i}>
                                                                                    <strong>{c.nama}</strong> ({c.divisi}) - <em>{c.msg}</em>
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    )}
                                                                </div>
                                                            )}
                                                            
                                                            {/* Overlay Kunci Transparan & Tombol Reschedule */}
                                                            {isDagriApproved && selectedItem.isScheduleLocked !== false && (
                                                                <div style={{marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FEF2F2', padding: '10px 14px', borderRadius: 8, border: '1px solid #FECACA'}}>
                                                                    <div style={{fontSize: '0.8rem', color: '#991B1B', display: 'flex', alignItems: 'center', gap: 6}}>
                                                                        <Lock size={14}/> Tanggal telah disahkan Dagri.
                                                                    </div>
                                                                    
                                                                    {/* LOGIKA PENAMPILAN TOMBOL */}
                                                                    {selectedItem.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI' ? (
                                                                        <div style={{fontSize:'0.75rem', fontWeight:700, color:'#B45309'}}>⏳ Menunggu ACC Perubahan</div>
                                                                    ) : canRequestReschedule ? (
                                                                        // Jika masih Draft / Revisi, tampilkan tombol Reschedule
                                                                        !isRescheduling ? (
                                                                            <button 
                                                                                onClick={() => setIsRescheduling(true)} 
                                                                                style={{background: '#DC2626', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'}}
                                                                            >
                                                                                Ajukan Perubahan Jadwal
                                                                            </button>
                                                                        ) : (
                                                                            <button 
                                                                                onClick={() => { setIsRescheduling(false); setRescheduleReason(''); }}
                                                                                style={{background: '#FEE2E2', color: '#DC2626', border: '1px solid #FECACA', padding: '6px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'}}
                                                                            >
                                                                                Batal Reschedule
                                                                            </button>
                                                                        )
                                                                    ) : (
                                                                        // Jika Sedang Verifikasi / Sudah ACC Proposal, sembunyikan tombol dan beri info
                                                                        <div style={{fontSize:'0.7rem', color:'#7F1D1D', fontStyle:'italic', maxWidth:'200px', textAlign:'right'}}>
                                                                            Tidak dapat diubah karena proposal sedang diproses / sudah disetujui. Hubungi Dagri untuk keadaan darurat.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {/* INFO JIKA DAGRI MEMBUKA GEMBOK MANUAL (Keadaan Istimewa) */}
                                                            {selectedItem.isScheduleLocked === false && (
                                                                <div style={{marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', background: '#FFFBEB', padding: '10px 14px', borderRadius: 8, border: '1px solid #FDE68A'}}>
                                                                    <Unlock size={16} color="#B45309"/>
                                                                    <div style={{fontSize: '0.8rem', color: '#92400E'}}>
                                                                        <strong>Akses Edit Dibuka Dagri!</strong> Silakan perbaiki tanggal kegiatan Anda.
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* KOLOM KANAN: RAB CALCULATOR */}
                                            <div>
                                                <BudgetInput 
                                                    items={formData.budgetDetails} 
                                                    onChange={(items) => setFormData({...formData, budgetDetails: items})} 
                                                    disabled={!isEditable} 
                                                    maxBudget={selectedItem.rktBudgetLimit} // Pass Limit RKT untuk validasi
                                                />
                                            </div>
                                        </div>

                                        {/* --- SECTION 3: DOKUMEN --- */}
                                        <div style={styles.section}>
                                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12}}>
                                                <div>
                                                    <h3 style={styles.sectionTitle}>Berkas Dokumen Proposal</h3>
                                                    <p style={{margin:0, fontSize:'0.8rem', color:'#64748B'}}>Upload dokumen pendukung (TOR, RAB Detail, Surat Permohonan) dalam format PDF.</p>
                                                </div>
                                                {isEditable && (
                                                    <button onClick={() => setDocList([...docList, { label: 'Dokumen Tambahan', type: 'Pendukung', history: [] }])} style={styles.btnAdd}>
                                                        <Plus size={14}/> Tambah File
                                                    </button>
                                                )}
                                            </div>

                                            {/* List Dokumen */}
                                            <div style={{display:'flex', flexDirection:'column', gap: 12}}>
                                                {docList.map((doc, i) => (
                                                    <DocumentItem 
                                                        key={i} 
                                                        doc={doc} 
                                                        index={i} 
                                                        isEditable={isEditable}
                                                        onLabelChange={(idx, newVal) => {
                                                            const newDocs = [...docList];
                                                            newDocs[idx].label = newVal;
                                                            setDocList(newDocs);
                                                        }}
                                                        onReplace={(idx, file) => {
                                                            // PERBAIKAN (audit menyeluruh 2026-07-30): validasi ukuran file
                                                            // SEBELUM diantrekan untuk upload (bukan setelah upload gagal/hang),
                                                            // konsisten dengan batas 10MB yang sudah dipakai RktPengajuan.jsx.
                                                            if (!isFileSizeOk(file)) {
                                                                showToast(`Ukuran file maksimal ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB!`, "error");
                                                                return;
                                                            }
                                                            const newDocs = [...docList];
                                                            newDocs[idx].pendingFile = file;
                                                            setDocList(newDocs);
                                                        }}
                                                        onCancelReplace={(idx) => {
                                                            const newDocs = [...docList]; 
                                                            newDocs[idx].pendingFile = null; 
                                                            setDocList(newDocs);
                                                        }}
                                                        onDelete={(idx) => {
                                                            const newDocs = [...docList]; 
                                                            newDocs.splice(idx, 1); 
                                                            setDocList(newDocs);
                                                        }}
                                                    />
                                                ))}
                                                {docList.length === 0 && (
                                                    <div style={{padding:20, textAlign:'center', border:'1px dashed #CBD5E1', borderRadius:12, color:'#94A3B8', fontSize:'0.9rem'}}>
                                                        Belum ada dokumen yang dilampirkan. Wajib upload minimal 1 dokumen utama.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- SECTION 4: ACTIONS (FOOTER) --- */}
                                    {isRescheduling && (
                                        <div style={{background: '#FFFBEB', border: '1px solid #FDE68A', padding: 16, borderRadius: 12, marginTop: 24}}>
                                            <div style={{display:'flex', gap:10, alignItems:'center', color:'#B45309', fontWeight:700, marginBottom:8}}>
                                                <AlertTriangle size={18}/> Mode Pengajuan Reschedule Jadwal
                                            </div>
                                            <p style={{fontSize:'0.85rem', color:'#92400E', margin:'0 0 12px 0'}}>
                                                Silakan ubah tanggal/lokasi di form atas, tulis alasannya, lalu klik tombol di bawah ini untuk meminta persetujuan ulang ke Dagri.
                                            </p>
                                            <textarea
                                                rows={2}
                                                maxLength={500}
                                                aria-label="Alasan perubahan jadwal"
                                                value={rescheduleReason}
                                                onChange={(e) => setRescheduleReason(e.target.value)}
                                                placeholder="Alasan perubahan jadwal (contoh: pemateri berhalangan hadir)"
                                                style={{...styles.textarea, marginBottom: 12}}
                                            />
                                            <button onClick={() => submitScheduleOnly(true)} disabled={isSubmitting} style={{...styles.btnPri, width: '100%', justifyContent: 'center', background: '#D97706'}}>
                                                {isSubmitting ? <Loader2 className="spin" size={16}/> : <Calendar size={16}/>} 
                                                Kirim Pengajuan Reschedule ke Dagri
                                            </button>
                                        </div>
                                    )}

                                    {/* TAMPILAN 2: BUKAN MODE RESCHEDULE (Alur Normal) */}
                                    {!isRescheduling && isEditable && (
                                        <div style={{...styles.actionRow, flexDirection: 'column', gap: 16}}>
                                            
                                            {/* 2A. JIKA JADWAL BELUM DI-ACC DAGRI (Tampilkan Peringatan & Tombol Khusus Jadwal) */}
                                            {!isDagriApproved && (
                                                <div style={{background: '#FFFBEB', border: '1px solid #FDE68A', padding: 16, borderRadius: 12}}>
                                                    <div style={{display:'flex', gap:10, alignItems:'center', color:'#B45309', fontWeight:700, marginBottom:8}}>
                                                        {selectedItem.isScheduleLocked === false ? <Unlock size={18}/> : <AlertTriangle size={18}/>} 
                                                        {selectedItem.isScheduleLocked === false ? 'Akses Edit Jadwal Terbuka' : 'Perhatian: Jadwal Belum Disahkan Dagri'}
                                                    </div>
                                                    
                                                    <p style={{fontSize:'0.85rem', color:'#92400E', margin:'0 0 12px 0'}}>
                                                        {selectedItem.isScheduleLocked === false 
                                                            ? "Kementerian Dalam Negeri telah membuka gembok akses. Silakan perbaiki tanggal/lokasi kegiatan Anda di atas, lalu kirim ulang."
                                                            : selectedItem.statusPenanggalan?.includes('WAITING') 
                                                                ? "Pengajuan jadwal Anda sedang diproses oleh Kementerian Dalam Negeri. Harap tunggu."
                                                                : "Anda tidak dapat mengajukan Proposal / RAB sebelum jadwal dan lokasi disahkan oleh Kementerian Dalam Negeri."
                                                        }
                                                    </p>

                                                    {/* LOGIKA BARU: Tampilkan tombol JIKA belum waiting, ATAU JIKA gembok sengaja dibuka oleh Dagri */}
                                                    {(!selectedItem.statusPenanggalan?.includes('WAITING') || selectedItem.isScheduleLocked === false) && (
                                                        <button onClick={() => submitScheduleOnly(false)} disabled={isSubmitting} style={{...styles.btnPri, width: '100%', justifyContent: 'center'}}>
                                                            {isSubmitting ? <Loader2 className="spin" size={16}/> : <Calendar size={16}/>} 
                                                            {selectedItem.isScheduleLocked === false ? 'Kirim Perbaikan Jadwal ke Dagri' : 'Kirim Pengajuan Jadwal ke Dagri'}
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            {/* 2B. JIKA JADWAL SUDAH DI-ACC DAGRI (Tampilkan Tombol Proposal Normal) */}
                                            {isDagriApproved && (
                                                <div style={{display: 'flex', gap: 12, width: '100%'}}>
                                                    <button onClick={()=>submitProposal(true)} disabled={isSubmitting} style={{...styles.btnSec, flex: 1, justifyContent: 'center'}}>
                                                        <Archive size={16}/> Simpan Draft Proposal
                                                    </button>
                                                    <button onClick={()=>submitProposal(false)} disabled={isSubmitting} style={{...styles.btnPri, flex: 2, justifyContent: 'center'}}>
                                                        {isSubmitting ? <Loader2 className="spin" size={16}/> : <Send size={16}/>} 
                                                        {selectedItem.status?.includes('REVISION') ? 'Kirim Perbaikan Proposal' : 'Ajukan Proposal Sekarang'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'DISPOSISI' && (
                                <div style={styles.fadeIn}>
                                    
                                    {/* Banner Sukses Besar */}
                                    <div style={{
                                        background: 'linear-gradient(135deg, #166534 0%, #15803d 100%)', 
                                        borderRadius: 16, 
                                        padding: 32, 
                                        color: 'white', 
                                        marginBottom: 32,
                                        boxShadow: '0 10px 25px -5px rgba(22, 101, 52, 0.4)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                                    }}>
                                        <div>
                                            <h2 style={{margin:0, fontSize:'1.8rem', fontWeight:800}}>Proposal Disetujui!</h2>
                                            <p style={{margin:'8px 0 0', opacity: 0.9, fontSize:'1rem', maxWidth: 500}}>
                                                Selamat! Kegiatan <strong>"{selectedItem.programName}"</strong> telah lolos verifikasi penuh. Silakan unduh dokumen legalitas dan dana di bawah ini.
                                            </p>
                                        </div>
                                        <div style={{background:'rgba(255,255,255,0.2)', borderRadius:'50%', padding:16}}>
                                            <CheckCircle2 size={48} color="white"/>
                                        </div>
                                    </div>

                                    <h3 style={styles.sectionTitle}>Dokumen Resmi (Siap Unduh)</h3>
                                    
                                    {/* Grid Dokumen */}
                                    <div style={{display:'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 20}}>
                                        {selectedItem.dispositionDocuments?.map((doc, i) => (
                                            <DispositionCard key={i} doc={doc} />
                                        ))}
                                        
                                        {/* Fallback jika tidak ada dokumen */}
                                        {(!selectedItem.dispositionDocuments || selectedItem.dispositionDocuments.length === 0) && (
                                            <div style={{gridColumn: '1 / -1', textAlign:'center', padding: 40, background:'#F8FAFC', borderRadius:12, border:'1px dashed #CBD5E1', color:'#64748B'}}>
                                                <Loader2 size={32} className="spin" style={{marginBottom:12}}/>
                                                <div>Dokumen sedang disiapkan oleh Sekretaris Jenderal...</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Panduan SOP (BARU) */}
                                    <NextStepGuide />

                                </div>
                            )}

                            {activeTab === 'LPJ' && (
                                <div style={styles.splitView}>
                                    
                                    {/* KOLOM KIRI: Data Referensi (Read Only) */}
                                    <div style={styles.splitLeft}>
                                        <div style={styles.splitHeader}><ShieldCheck size={16}/> Data Acuan (Disetujui)</div>
                                        
                                        <div style={{marginBottom: 20}}>
                                            <label style={styles.labelMini}>Nama Program</label>
                                            <div style={{fontWeight:600, color:'#334155'}}>{selectedItem.programName}</div>
                                        </div>

                                        <div style={{marginBottom: 20}}>
                                            <label style={styles.labelMini}>Tanggal Pelaksanaan</label>
                                            <div style={{fontWeight:600, color:'#334155'}}>{selectedItem.dateDisplay}</div>
                                        </div>

                                        <label style={styles.labelMini}>Dokumen Proposal Final</label>
                                        <div style={{display:'flex', flexDirection:'column', gap:8}}>
                                            {docList.map((d, i) => d.currentFile && (
                                                <a key={i} href={safeHref(d.currentFile.url)} target="_blank" rel="noreferrer" style={styles.miniDocLink}>
                                                    <FileCheck size={14} color="#2563EB"/> 
                                                    <span style={{flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{d.label}</span>
                                                    <Eye size={12} color="#94A3B8"/>
                                                </a>
                                            ))}
                                        </div>
                                    </div>

                                    {/* KOLOM KANAN: Form LPJ */}
                                    <div style={styles.splitRight}>
                                        <div style={styles.splitHeader}><Archive size={16}/> Laporan Pertanggungjawaban</div>
                                        
                                        {/* ALERT STATUS LPJ: Jika Ditolak Eksternal */}
                                        {selectedItem.status === 'REVISION_LPJ_EXTERNAL' && (
                                            <div style={{background:'#FEF2F2', border:'1px solid #FECACA', padding:16, borderRadius:12, marginBottom:20}}>
                                                <div style={{display:'flex', gap:10, alignItems:'center', color:'#991B1B', fontWeight:700, marginBottom:4}}><AlertTriangle size={18}/> Ditolak Eksternal</div>
                                                <p style={{fontSize:'0.85rem', color:'#7F1D1D', margin:0}}>LPJ dikembalikan oleh BEM/DPM. Silakan perbaiki data di bawah ini.</p>
                                            </div>
                                        )}
                                        
                                        {/* ALERT STATUS LPJ: Jika Ditolak Internal */}
                                        {/* Logic: Jika status Revision LPJ, atau reporting statusnya revisi */}
                                        {(selectedItem.status === 'REVISION_LPJ' || selectedItem.reporting?.status === 'REVISION_LPJ') && (
                                            <div style={{background:'#FEF2F2', border:'1px solid #FECACA', padding:16, borderRadius:12, marginBottom:20}}>
                                                <div style={{display:'flex', gap:10, alignItems:'center', color:'#991B1B', fontWeight:700, marginBottom:4}}><AlertTriangle size={18}/> Revisi Internal</div>
                                                <p style={{fontSize:'0.85rem', color:'#7F1D1D', margin:0}}>LPJ dikembalikan oleh verifikator internal. Cek catatan di bawah.</p>
                                            </div>
                                        )}

                                        {/* [UPDATED] WIDGET RIWAYAT REVISI (Selalu dipanggil, dia handle visibility sendiri) */}
                                        <RevisionHistoryWidget history={selectedItem.history} currentStatus={selectedItem.status} />
                                        
                                        {/* COMPONENT FINANCIAL DASHBOARD */}
                                        {(selectedItem.status !== 'DONE' && selectedItem.status !== 'WAITING_KM_LPJ') ? (
                                            // Mode Edit/Input
                                            <BudgetRealizationSummary 
                                                approved={selectedItem.budgetRequested} 
                                                realizedStr={lpjForm.realizedBudget}
                                                onChange={e => setLpjForm({...lpjForm, realizedBudget: formatRp(e.target.value.replace(/\D/g, ''))})}
                                                disabled={!isLpjEditable}
                                            />
                                        ) : (
                                            // Mode View Only (Jika sudah selesai/waiting)
                                            <div style={{background:'#F8FAFC', padding:16, borderRadius:12, border:'1px solid #E2E8F0', marginBottom:24}}>
                                                <label style={styles.label}>Total Realisasi Dana</label>
                                                <div style={{fontSize:'1.5rem', fontWeight:800, color:'#0F172A'}}>{lpjForm.realizedBudget}</div>
                                                <div style={{fontSize:'0.8rem', color:'#64748B'}}>dari Pagu {formatRp(selectedItem.budgetRequested)}</div>
                                            </div>
                                        )}

                                        {/* DOKUMEN UPLOAD */}
                                        <div style={{marginTop:16}}>
                                            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12}}>
                                                <label style={styles.label}>Kelengkapan Dokumen</label>
                                                {isLpjEditable && (
                                                    <button onClick={() => setLpjDocList([...lpjDocList, { label: 'Dokumen Tambahan', type: 'Lampiran', history: [] }])} style={{fontSize:'0.75rem', color:'#2563EB', background:'none', border:'none', cursor:'pointer', fontWeight:700}}>+ Tambah File</button>
                                                )}
                                            </div>
                                            
                                            <div style={{marginBottom:16, display:'flex', flexDirection:'column', gap: 12}}>
                                                {lpjDocList.map((doc, i) => (
                                                    <DocumentItem key={i} doc={doc} index={i} isEditable={isLpjEditable}
                                                        onLabelChange={(idx, newVal) => {
                                                            const newDocs = [...lpjDocList];
                                                            newDocs[idx].label = newVal;
                                                            setLpjDocList(newDocs);
                                                        }}
                                                        onReplace={(idx, file) => {
                                                            // PERBAIKAN (audit menyeluruh 2026-07-30): scan LPJ/SPJ sering berukuran
                                                            // besar -- validasi 10MB SEBELUM diantrekan, sama seperti proposal di atas.
                                                            if (!isFileSizeOk(file)) {
                                                                showToast(`Ukuran file maksimal ${MAX_UPLOAD_SIZE_BYTES / (1024*1024)}MB!`, "error");
                                                                return;
                                                            }
                                                            const newDocs = [...lpjDocList]; newDocs[idx].pendingFile = file; setLpjDocList(newDocs);
                                                        }}
                                                        onCancelReplace={(idx) => {const newDocs = [...lpjDocList]; newDocs[idx].pendingFile = null; setLpjDocList(newDocs);}}
                                                        onDelete={(idx) => {const newDocs = [...lpjDocList]; newDocs.splice(idx, 1); setLpjDocList(newDocs);}}
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        {/* ACTION BUTTONS LPJ */}
                                        <div style={{marginTop:24}}>
                                            {/* KONDISI 1: Menunggu Review Eksternal (BEM/DPM) */}
                                            {selectedItem.status === 'WAITING_KM_LPJ' ? (
                                                <div style={{background:'#FFF7ED', border:'1px solid #FDBA74', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#9A3412', fontWeight:700, marginBottom:4}}><Clock size={18}/> Menunggu Audit Eksternal</div>
                                                    <p style={{fontSize:'0.85rem', color:'#C2410C', margin:0}}>LPJ sedang diperiksa oleh BEM Pusat & DPM.</p>
                                                </div>
                                            
                                            // KONDISI 2: Menunggu Review Internal (Ketua/Sekjen Divisi sendiri)
                                            ) : selectedItem.reporting?.status === 'WAITING_REVIEW' ? (
                                                <div style={{background:'#EFF6FF', border:'1px solid #BFDBFE', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#1E40AF', fontWeight:700, marginBottom:4}}><Clock size={18}/> Menunggu Audit Internal</div>
                                                    <p style={{fontSize:'0.85rem', color:'#1E3A8A', margin:0}}>LPJ sedang diperiksa oleh Ketua/Sekjen Internal.</p>
                                                </div>

                                            // KONDISI 3: Selesai (DONE)
                                            ) : selectedItem.status === 'DONE' ? (
                                                <div style={{background:'#F0FDF4', border:'1px solid #BBF7D0', padding:16, borderRadius:12, textAlign:'center'}}>
                                                    <div style={{display:'flex', justifyContent:'center', gap:10, alignItems:'center', color:'#15803D', fontWeight:700}}><CheckCircle2 size={18}/> LPJ Diterima</div>
                                                    <p style={{fontSize:'0.85rem', color:'#166534', margin:'4px 0 0'}}>Seluruh proses administrasi dinyatakan selesai.</p>
                                                </div>

                                            // KONDISI 4: Bisa Edit (APPROVED / REVISI / DRAFT LPJ)
                                            ) : isLpjEditable ? (
                                                <button onClick={submitLPJ} disabled={isSubmitting} style={styles.btnFull}>
                                                    {isSubmitting ? <Loader2 className="spin" size={18}/> : <Send size={18}/>} 
                                                    {selectedItem.status?.includes('REVISION') ? ' Kirim Perbaikan LPJ' : ' Kirim Laporan Akhir'}
                                                </button>
                                            
                                            // KONDISI 5: Default Fallback (Tidak bisa edit)
                                            ) : (
                                                <div style={{textAlign:'center', color:'#64748B', fontSize:'0.9rem', fontStyle:'italic'}}>
                                                    Status dokumen belum memungkinkan untuk upload LPJ.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'DISKUSI' && (
                                <ChatInterface 
                                    comments={comments} 
                                    onSend={(text) => sendComment(text)} 
                                />
                            )}

                            {activeTab === 'HISTORY' && (
                                <div style={{paddingTop: 8}}>
                                    <div style={{marginBottom: 24, padding: '0 8px'}}>
                                        <h3 style={{margin:'0 0 4px', fontSize:'1.1rem', color:'#1E293B'}}>Jejak Aktivitas</h3>
                                        <p style={{margin:0, fontSize:'0.85rem', color:'#64748B'}}>Rekam jejak seluruh proses verifikasi dan perubahan dokumen.</p>
                                    </div>

                                    <div style={styles.historyList}>
                                        {(!selectedItem.history || selectedItem.history.length === 0) ? (
                                            <div style={styles.chatEmpty}>Belum ada riwayat aktivitas.</div>
                                        ) : (
                                            selectedItem.history
                                                .slice()
                                                .reverse() // Urutkan dari yang terbaru di atas
                                                .map((log, i, arr) => (
                                                    <TimelineItem key={i} log={log} isLast={i === arr.length - 1} />
                                                ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STYLES (Clean & Consistent) ---

export default ProkerDivisi;