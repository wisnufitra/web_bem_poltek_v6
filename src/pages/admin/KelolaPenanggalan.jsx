import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { sanitizeHtml } from '../../utils/sanitizeHtml';
import { db } from '../../firebase/firebaseConfig';
import { collection, query, onSnapshot, doc, updateDoc, getDoc, where, getDocs } from 'firebase/firestore';
import { useAdmin } from '../../layouts/AdminLayout';
import { askGemini } from "../../utils/gasGateway"; // AI Gemini lewat gateway Apps Script (kunci tidak ada di klien)
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Download,
  Filter,
  Search,
  MapPin,
  Check,
  Users,
  Banknote,
  FileText,
  MessageCircle,
  UserCircle,
  Unlock,
  ShieldAlert,
  ArrowLeft,
  Info,
  List,
  Pencil,
  Save,
  Sparkles,
  Bot,
  Loader2,
  Activity,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1, styleSheet } from './KelolaPenanggalan.styles';
import { Toast } from '../../components/common/Toast';

// --- KOMPONEN TOAST NOTIFICATION ---

// --- KOMPONEN SKELETON LOADER ---
const SkeletonLoader = () => (
    <div style={{ padding: '32px', maxWidth: 1280, margin: '0 auto', width: '100%' }}>
        <InlineCss css={INLINE_CSS_1} />
        <div className="skel" style={{ height: 60, width: '40%', marginBottom: 32, borderRadius: 12 }}></div>
        <div style={{ display: 'flex', gap: 20, marginBottom: 24 }}>
            <div className="skel" style={{ height: 100, flex: 1, borderRadius: 16 }}></div>
            <div className="skel" style={{ height: 100, flex: 1, borderRadius: 16 }}></div>
            <div className="skel" style={{ height: 100, flex: 1, borderRadius: 16 }}></div>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
            <div className="skel" style={{ width: 340, height: '60vh', borderRadius: 16 }}></div>
            <div className="skel" style={{ flex: 1, height: '60vh', borderRadius: 16 }}></div>
        </div>
    </div>
);

const KelolaPenanggalan = () => {
    const { activeRole, profil } = useAdmin();
    const navigate = useNavigate();

    const [programs, setPrograms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [filterOrg, setFilterOrg] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState(''); // Untuk Live Search
    const [viewMode, setViewMode] = useState('CALENDAR');
    const [masterOrgs, setMasterOrgs] = useState({});
    const [isEditingSchedule, setIsEditingSchedule] = useState(false);
    const [editForm, setEditForm] = useState(null);
    const [aiAnalysis, setAiAnalysis] = useState("");
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // UI State
    const [toast, setToast] = useState(null);
    const showToast = (msg, type = 'success') => setToast({ msg, type });
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [showGlobalConflictDetails, setShowGlobalConflictDetails] = useState(false); // Untuk Dropdown Metrik

    const [dialog, setDialog] = useState({
        isOpen: false, type: 'confirm', title: '', message: '', placeholder: '', value: '',
        confirmText: 'Ya', confirmColor: '#2563eb', icon: null, onConfirm: () => {}, onCancel: () => {}
    });

    const closeDialog = () => setDialog({ ...dialog, isOpen: false, value: '' });
    
    useEffect(() => { setAiAnalysis(""); }, [selectedEvent]);

    const isDagri = profil?.role_global === 'master' || 
                    activeRole?.division?.toLowerCase().includes('dalam negeri') || 
                    activeRole?.entity_name?.toLowerCase().includes('dalam negeri') || 
                    activeRole?.role === 'admin_pusat';

    useEffect(() => {
        const fetchMasterOrgs = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'organization_structure');
                const snap = await getDoc(docRef);
                if (snap.exists() && snap.data().entities) setMasterOrgs(snap.data().entities);
            } catch (error) { console.error("Gagal mengambil Master:", error); }
        };
        fetchMasterOrgs();
    }, []);

    useEffect(() => {
        if (!isDagri) { setLoading(false); return; }
        const q = query(collection(db, 'programs'));
        const unsub = onSnapshot(q, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            setPrograms(list);
            // Memberi jeda buatan 0.5 detik agar animasi skeleton terlihat smooth
            setTimeout(() => setLoading(false), 500); 
        }, (error) => { reportSnapshotError(error, 'pages/admin/KelolaPenanggalan'); setLoading(false); });
        return () => unsub();
    }, [isDagri, profil]);

    // --- HELPER FUNCTIONS PENTING ---
    const formatRp = (num) => "Rp " + new Intl.NumberFormat('id-ID').format(num || 0);

    const getDatesOfEvent = (ev) => {
        let dates = [];
        if (!ev) return dates;
        if (ev.dateMode === 'TENTATIVE' && ev.bulanTentatif) dates.push(`${ev.bulanTentatif}-01`);
        else if (ev.dateMode === 'SINGLE' || (!ev.dateMode && ev.tglMulai)) dates.push(ev.tglMulai);
        else if (ev.dateMode === 'RANGE' && ev.tglMulai && ev.tglSelesai) {
            let curr = new Date(ev.tglMulai + "T00:00:00"); 
            let end = new Date(ev.tglSelesai + "T00:00:00");
            while (curr <= end) {
                const yyyy = curr.getFullYear();
                const mm = String(curr.getMonth() + 1).padStart(2, '0');
                const dd = String(curr.getDate()).padStart(2, '0');
                dates.push(`${yyyy}-${mm}-${dd}`);
                curr.setDate(curr.getDate() + 1);
            }
        } else if (ev.dateMode === 'SERIES' && ev.jadwalSeries) {
            ev.jadwalSeries.forEach(s => { if(s.tgl) dates.push(s.tgl); });
        }
        return dates.filter(Boolean);
    };

    const isTimeOverlap = (startA, endA, startB, endB) => {
        if (!startA || !endA || !startB || !endB) return true; 
        return startA < endB && endA > startB;
    };

    const isLocationOverlap = (locA, locB) => {
        if (!locA || !locB) return false;
        const normalize = (str) => str.toLowerCase().replace(/[^a-z0-9]/gi, '');
        return normalize(locA) === normalize(locB);
    };

    // [BARU] Fungsi Pengecek H-X
    const getCountdown = (ev) => {
        if (!ev || ev.dateMode === 'TENTATIVE') return null;
        let startDate = ev.tglMulai;
        if (ev.dateMode === 'SERIES' && ev.jadwalSeries?.length > 0) {
            startDate = [...ev.jadwalSeries].sort((a,b) => a.tgl.localeCompare(b.tgl))[0].tgl;
        }
        if (!startDate) return null;

        const today = new Date();
        today.setHours(0,0,0,0);
        const target = new Date(startDate);
        target.setHours(0,0,0,0);

        const diffTime = target - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 0) return { text: `H-${diffDays}`, color: '#2563EB', bg: '#EFF6FF' };
        if (diffDays === 0) return { text: `Hari Ini!`, color: '#DC2626', bg: '#FEF2F2' };
        return { text: `Selesai`, color: '#64748B', bg: '#F1F5F9' };
    };

    // --- GLOBAL METRICS (UNTUK HEADER) ---
    const globalMetrics = useMemo(() => {
        let totalBulanIni = 0;
        let menungguVerif = 0;
        let konflikGlobal = [];

        const currentMonthPrefix = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
        const validPrograms = programs.filter(p => p.statusPenanggalan !== 'REJECTED_DAGRI');

        validPrograms.forEach((p, i) => {
            if (p.statusPenanggalan?.includes('WAITING')) menungguVerif++;

            const dates = getDatesOfEvent(p);
            if (dates.some(d => d.startsWith(currentMonthPrefix))) totalBulanIni++;

            // DETEKSI BENTROK GLOBAL: Cek setiap acara terhadap acara APPROVED lainnya
            if (p.dateMode !== 'TENTATIVE' && (p.statusPenanggalan?.includes('WAITING') || p.statusPenanggalan === 'APPROVED_DAGRI')) {
                
                for (let j = i + 1; j < validPrograms.length; j++) {
                    const p2 = validPrograms[j];
                    
                    // Acara pembanding (p2) HARUS yang sudah Disahkan (APPROVED_DAGRI)
                    if (p2.dateMode === 'TENTATIVE' || p2.statusPenanggalan !== 'APPROVED_DAGRI') continue;

                    const p2Dates = getDatesOfEvent(p2);
                    const commonDates = dates.filter(d => p2Dates.includes(d));

                    // Cek jika Harinya Sama dan Jamnya Bertabrakan
                    if (commonDates.length > 0 && isTimeOverlap(p.jamMulai, p.jamSelesai, p2.jamMulai, p2.jamSelesai)) {
                        const isLocClash = isLocationOverlap(p.lokasi, p2.lokasi);
                        
                        konflikGlobal.push({ 
                            p1: p, 
                            p2: p2, 
                            dates: commonDates, 
                            level: isLocClash ? 'HARD' : 'SOFT',
                            msg: isLocClash ? 'Ruangan & Waktu Bentrok' : 'Waktu Bersamaan (Beda Ruang)'
                        });
                    }
                }
            }
        });

        return { totalBulanIni, menungguVerif, konflikGlobal };
    }, [programs, currentDate]);

    // --- RADAR KHUSUS UNTUK SELECTED EVENT ---
    const overlappingEvents = useMemo(() => {
        if (!selectedEvent || selectedEvent.dateMode === 'TENTATIVE') return [];
        const selectedDates = getDatesOfEvent(selectedEvent);
        if (selectedDates.length === 0) return [];

        let conflicts = [];
        programs.forEach(p => {
            if (p.id === selectedEvent.id || p.statusPenanggalan !== 'APPROVED_DAGRI' || p.dateMode === 'TENTATIVE') return;
            const pDates = getDatesOfEvent(p);
            const commonDates = selectedDates.filter(d => pDates.includes(d));

            if (commonDates.length > 0 && isTimeOverlap(selectedEvent.jamMulai, selectedEvent.jamSelesai, p.jamMulai, p.jamSelesai)) {
                if (isLocationOverlap(selectedEvent.lokasi, p.lokasi)) conflicts.push({ ...p, conflictLevel: 'HARD', conflictMsg: 'Bentrok Ruangan & Waktu!' });
                else conflicts.push({ ...p, conflictLevel: 'SOFT', conflictMsg: 'Waktu bersamaan (Beda Ruangan)' });
            }
        });
        return conflicts;
    }, [selectedEvent, programs]);

    const isEventOnDate = (ev, dateStr) => getDatesOfEvent(ev).includes(dateStr);

    const getNamaOrganisasi = useCallback((req) => req.orgId && masterOrgs[req.orgId] ? masterOrgs[req.orgId].name : 'Organisasi Internal', [masterOrgs]);

    const [relatedProposal, setRelatedProposal] = useState(null);
    useEffect(() => {
        if (!selectedEvent) { setRelatedProposal(null); return; }
        const fetchRelatedProposal = async () => {
            const q = query(collection(db, 'activity_proposals'), where('programId', '==', selectedEvent.id));
            const snap = await getDocs(q); 
            if (!snap.empty) setRelatedProposal(snap.docs[0].data());
            else setRelatedProposal(null);
        };
        fetchRelatedProposal();
    }, [selectedEvent]);

    // Daftar Organisasi Dinamis berdasarkan data
    const listOrg = useMemo(() => {
        const orgs = new Set(programs.map(p => getNamaOrganisasi(p)).filter(Boolean));
        return Array.from(orgs).sort();
    }, [programs, getNamaOrganisasi]);

    // Render kalender berdasarkan organisasi
    const eventsToRender = useMemo(() => {
        return programs.filter(p => {
            const matchStatus = filterStatus === 'ALL' || p.statusPenanggalan === filterStatus;
            const matchOrg = filterOrg === 'ALL' || getNamaOrganisasi(p) === filterOrg;
            
            // Logika Live Search (Mencari berdasarkan Nama Acara atau Nama Divisi)
            const keyword = searchQuery.toLowerCase();
            const matchSearch = !keyword || 
                p.namaKegiatan?.toLowerCase().includes(keyword) || 
                p.penanggungJawab?.toLowerCase().includes(keyword);

            return matchStatus && matchOrg && matchSearch; 
        });
    }, [programs, filterStatus, filterOrg, getNamaOrganisasi, searchQuery]);

    const pendingRequests = useMemo(() => programs.filter(p => p.statusPenanggalan === 'WAITING_DAGRI' || p.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI'), [programs]);

    const [holidays, setHolidays] = useState({});
    const tahunKalender = currentDate.getFullYear();

    useEffect(() => {
        const fetchHolidays = async () => {
            const currentYear = tahunKalender;
            try {
                // Mengambil data dari API Publik Libur Indonesia
                const res = await fetch(`https://dayoffapi.vercel.app/api?year=${currentYear}`);
                const data = await res.json();
                const holidayMap = {};
                data.forEach(item => {
                    // Simpan yang merupakan libur nasional atau cuti bersama
                    if (item.is_national_holiday || item.is_cuti) {
                        holidayMap[item.tanggal] = item.keterangan;
                    }
                });
                setHolidays(holidayMap);
            } catch (err) {
                console.log("API Libur gagal, menggunakan data lokal cadangan.");
                // Fallback (Cadangan) Data 2025/2026 jika API down saat presentasi
                setHolidays({
                    "2025-08-17": "Hari Kemerdekaan RI", "2025-12-25": "Hari Raya Natal",
                    "2026-01-01": "Tahun Baru Masehi", "2026-02-18": "Isra Mikraj",
                    "2026-03-20": "Idul Fitri", "2026-03-21": "Cuti Idul Fitri",
                    "2026-05-01": "Hari Buruh", "2026-08-17": "Kemerdekaan RI", "2026-12-25": "Natal"
                });
            }
        };
        fetchHolidays();
    }, [tahunKalender]); // Refresh jika tahun berubah

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

    const prevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    const todayMonth = () => setCurrentDate(new Date());

    // --- ACTION HANDLERS ---
    const handleApprove = (id, isReschedule) => {
        const hasConflict = overlappingEvents.length > 0;
        setDialog({
            isOpen: true, type: 'confirm',
            title: hasConflict ? 'Peringatan: Jadwal Bentrok!' : 'Sahkan Jadwal',
            icon: hasConflict ? <AlertTriangle size={24} color="#ef4444"/> : <CheckCircle2 size={24} color="#10b981"/>,
            message: hasConflict ? 'Radar mendeteksi adanya irisan waktu/ruangan dengan acara lain. Yakin paksa sahkan?' : 'Sahkan dan kunci tanggal kegiatan ini?',
            confirmText: hasConflict ? 'Paksa Sahkan' : 'Sahkan Sekarang', confirmColor: hasConflict ? '#ef4444' : '#10b981',
            onConfirm: async () => {
                setIsActionLoading(true);
                try {
                    await updateDoc(doc(db, 'programs', id), { statusPenanggalan: 'APPROVED_DAGRI', isScheduleLocked: true, catatanDagri: isReschedule ? 'Perubahan jadwal disetujui.' : 'Penanggalan disetujui.', catatanReschedule: '' });
                    showToast("Jadwal disahkan."); setSelectedEvent(null);
                } catch (error) { showToast("Gagal sistem.", "error"); } finally { setIsActionLoading(false); closeDialog(); }
            }
        });
    };

    const handleUnlockEdit = (id) => {
        setDialog({
            isOpen: true, type: 'prompt', title: 'Minta Divisi Ubah Tanggal', icon: <Unlock size={24} color="#f59e0b"/>,
            message: 'Berikan arahan kenapa divisi harus merevisi tanggal kegiatannya.', placeholder: 'Misal: Ruangan bentrok...', value: '',
            confirmText: 'Buka Gembok & Kirim', confirmColor: '#f59e0b',
            onConfirm: async (alasan) => {
                if(!alasan.trim()) return showToast("Alasan tidak boleh kosong!", "error");
                setIsActionLoading(true);
                try {
                    await updateDoc(doc(db, 'programs', id), { statusPenanggalan: 'WAITING_DAGRI', isScheduleLocked: false, catatanDagri: alasan });
                    showToast("Instruksi terkirim."); setSelectedEvent(null);
                } catch (error) { showToast("Gagal.", "error"); } finally { setIsActionLoading(false); closeDialog(); }
            }
        });
    };

    const handleReject = (id) => {
        setDialog({
            isOpen: true, type: 'prompt', title: 'Tolak Mutlak Pengajuan', icon: <XCircle size={24} color="#ef4444"/>,
            message: 'Masukkan alasan penolakan (Kegiatan dibatalkan):', placeholder: 'Misal: Melanggar kebijakan...', value: '',
            confirmText: 'Tolak Mutlak', confirmColor: '#ef4444',
            onConfirm: async (alasan) => {
                if(!alasan.trim()) return showToast("Alasan wajib diisi!", "error");
                setIsActionLoading(true);
                try {
                    await updateDoc(doc(db, 'programs', id), { statusPenanggalan: 'REJECTED_DAGRI', isScheduleLocked: false, catatanDagri: alasan });
                    showToast("Ditolak mutlak."); setSelectedEvent(null);
                } catch (error) { showToast("Gagal.", "error"); } finally { setIsActionLoading(false); closeDialog(); }
            }
        });
    };

    const handleStartEdit = () => {
        setEditForm({ dateMode: selectedEvent.dateMode || 'SINGLE', tglMulai: selectedEvent.tglMulai || '', tglSelesai: selectedEvent.tglSelesai || '', jamMulai: selectedEvent.jamMulai || '', jamSelesai: selectedEvent.jamSelesai || '', bulanTentatif: selectedEvent.bulanTentatif || '', jadwalSeries: selectedEvent.jadwalSeries || [], lokasi: selectedEvent.lokasi || '' });
        setIsEditingSchedule(true);
    };

    const handleSaveScheduleEdit = async () => {
        // PERBAIKAN (audit menyeluruh 2026-07-30): validasi tanggal selesai tidak boleh lebih awal
        // dari tanggal mulai untuk mode RANGE. Tanpa ini, getDatesOfEvent() (loop while curr <= end)
        // tidak pernah berjalan sehingga acara hilang dari kalender admin & publik meski "berhasil disimpan".
        if (editForm.dateMode === 'RANGE' && editForm.tglMulai && editForm.tglSelesai && editForm.tglSelesai < editForm.tglMulai) {
            return showToast("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.", "error");
        }
        setDialog({
            isOpen: true, type: 'confirm', title: 'Simpan & Sahkan Perubahan', icon: <Save size={24} color="#10b981"/>,
            message: 'Ubah paksa (Sakti) dan langsung sahkan jadwal ini?', confirmText: 'Simpan & Sahkan', confirmColor: '#10b981',
            onConfirm: async () => {
                setIsActionLoading(true);
                let dateDisplay = "-", timestampSort = "";
                if (editForm.dateMode === 'SINGLE' && editForm.tglMulai) {
                    dateDisplay = new Date(editForm.tglMulai).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'});
                    if(editForm.jamMulai) dateDisplay += ` • ${editForm.jamMulai}`; timestampSort = editForm.tglMulai;
                } else if (editForm.dateMode === 'RANGE' && editForm.tglMulai && editForm.tglSelesai) {
                    dateDisplay = `${new Date(editForm.tglMulai).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})} s.d. ${new Date(editForm.tglSelesai).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'})}`;
                    timestampSort = editForm.tglMulai;
                } else if (editForm.dateMode === 'SERIES' && editForm.jadwalSeries?.length > 0) {
                    const sortedSeries = [...editForm.jadwalSeries].sort((a,b) => a.tgl.localeCompare(b.tgl));
                    dateDisplay = `${sortedSeries.length} Pertemuan (Mulai: ${new Date(sortedSeries[0].tgl).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})})`;
                    timestampSort = sortedSeries[0].tgl;
                } else if (editForm.dateMode === 'TENTATIVE' && editForm.bulanTentatif) {
                    dateDisplay = new Date(editForm.bulanTentatif.split('-')[0], editForm.bulanTentatif.split('-')[1]-1).toLocaleString('id-ID', {month:'long', year:'numeric'});
                    timestampSort = `${editForm.bulanTentatif}-01`;
                }

                const cleanDateData = {
                    dateMode: editForm.dateMode, tglMulai: ['SINGLE', 'RANGE'].includes(editForm.dateMode) ? editForm.tglMulai : "", tglSelesai: editForm.dateMode === 'RANGE' ? editForm.tglSelesai : "", jamMulai: ['SINGLE', 'RANGE'].includes(editForm.dateMode) ? editForm.jamMulai : "", jamSelesai: ['SINGLE', 'RANGE'].includes(editForm.dateMode) ? editForm.jamSelesai : "", bulanTentatif: editForm.dateMode === 'TENTATIVE' ? editForm.bulanTentatif : "", jadwalSeries: editForm.dateMode === 'SERIES' ? editForm.jadwalSeries : [], lokasi: editForm.dateMode === 'SERIES' ? "" : (editForm.lokasi || "")
                };

                try {
                    await updateDoc(doc(db, 'programs', selectedEvent.id), { ...cleanDateData, dateDisplay, timestampSort, statusPenanggalan: 'APPROVED_DAGRI', isScheduleLocked: true, catatanDagri: 'Diubah admin.', catatanReschedule: '' });
                    showToast("Tersimpan."); setIsEditingSchedule(false); setSelectedEvent(null);
                } catch (error) { showToast("Gagal.", "error"); } finally { setIsActionLoading(false); closeDialog(); }
            }
        });
    };

    const analyzeScheduleWithAI = async () => {
        setIsAnalyzing(true);
        try {
            const bentrokContext = overlappingEvents.length > 0 ? `⚠️ BENTROK: Ada ${overlappingEvents.length} acara bersinggungan: ${overlappingEvents.map(e => e.namaKegiatan).join(', ')}.` : '✅ AMAN: Tidak ada bentrok.';
            const prompt = `Analisa pengajuan kegiatan kampus berikut:\n- Acara: ${selectedEvent.namaKegiatan}\n- Divisi: ${selectedEvent.penanggungJawab}\n- Waktu: ${selectedEvent.dateDisplay}\n- Lokasi: ${selectedEvent.lokasi || '-'}\n- Target: ${selectedEvent.targetPeserta || '-'}\n- Anggaran: ${selectedEvent.estimasiBiaya ? formatRp(selectedEvent.estimasiBiaya) : '-'}\n- Deskripsi: "${selectedEvent.deskripsi || selectedEvent.description || '-'}"\n\nKondisi Radar:\n${bentrokContext}\n\nBerikan laporan singkat: **STATUS:** (SANGAT AMAN / PERLU PERHATIAN / TIDAK DISARANKAN), 1. Kelayakan, 2. Analisa Bentrok, 3. Rekomendasi (Format bullet).`;

            const text = await askGemini({ prompt, systemInstruction: "Anda Asisten AI Dagri BEM Poltek Nuklir. Jawab tegas, ringkas, profesional.", temperature: 0.4 });
            setAiAnalysis(text);
        } catch (error) { setAiAnalysis(`Gagal: ${error.message}`); } finally { setIsAnalyzing(false); }
    };

    const handleHubungiWA = () => {
        const nomorWA = relatedProposal?.committee?.waPjKegiatan || selectedEvent.waPjKegiatan;
        if (!nomorWA) return showToast("Nomor WA tidak tersedia.", "error");
        let num = nomorWA.replace(/\D/g, ''); if (num.startsWith('0')) num = '62' + num.substring(1);
        window.open(`https://wa.me/${num}?text=${encodeURIComponent(`Halo *${relatedProposal?.committee?.projectOfficer || selectedEvent.projectOfficer || 'PJ'}*, saya dari Dagri BEM...`)}`, '_blank');
    };

    const handleExportData = () => {
        const headers = ["Nama Kegiatan", "Organisasi", "Divisi/Penanggung Jawab", "Mode Waktu", "Jadwal", "Lokasi", "Status", "Pagu Anggaran"];
        const rows = programs.map(p => `"${p.namaKegiatan}","${getNamaOrganisasi(p)}","${p.penanggungJawab}","${p.dateMode || 'SINGLE'}","${p.dateDisplay || p.tglMulai || '-'}","${p.lokasi || '-'}","${p.statusPenanggalan || 'WAITING'}","${p.estimasiBiaya || 0}"`);
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI("data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.join("\n")));
        link.setAttribute("download", `Master_Kalender_${new Date().getTime()}.csv`);
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
    };

    if (loading) return <SkeletonLoader />;

    if (!isDagri) return (
        <div className="access-denied-wrapper">
            <InlineCss css={styleSheet} />
            <div className="denied-card">
                <ShieldAlert size={80} color="#ef4444" />
                <h2>Akses Ditolak</h2>
                <p>Hanya Kementerian Dalam Negeri (Dagri) yang dapat mengakses halaman ini.</p>
                <button className="btn-back-home" onClick={() => navigate('/admin')}><ArrowLeft size={18}/> Kembali</button>
            </div>
        </div>
    );

    const renderCalendarGrid = () => {
        const days = [];
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        
        // Render Nama Hari
        dayNames.forEach((day, index) => {
            const isWeekend = index === 0 || index === 6;
            days.push(<div key={`h-${day}`} className={`cal-header-day ${isWeekend ? 'weekend-text' : ''}`}>{day}</div>);
        });

        // Render Kotak Kosong (Awal Bulan)
        for (let i = 0; i < firstDay; i++) days.push(<div key={`blank-${i}`} className="cal-cell blank"></div>);

        // Render Tanggal
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dateObj = new Date(year, month, d);
            const isToday = new Date().toDateString() === dateObj.toDateString();
            
            // Logika Hari Libur / Akhir Pekan
            const isSunday = dateObj.getDay() === 0;
            const isWeekend = isSunday || dateObj.getDay() === 6; 
            const holidayName = holidays[dateStr]; // Cek apakah tanggal ini ada di daftar libur
            
            const dayEvents = eventsToRender.filter(ev => isEventOnDate(ev, dateStr));

            days.push(
                // Tambahkan kelas weekend-cell jika itu akhir pekan ATAU tanggal merah
                <div key={d} className={`cal-cell ${isToday ? 'today' : ''} ${(isWeekend || holidayName) && !isToday ? 'weekend-cell' : ''}`}>
                    
                    {/* Header Kotak Tanggal (Angka & Nama Libur) */}
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8}}>
                        <div className={`cal-date-number ${holidayName || isSunday ? 'holiday-number' : ''}`}>
                            {d}
                        </div>
                        {/* Jika ada hari libur, munculkan Label Merah! */}
                        {holidayName && (
                            <div className="holiday-badge" title={holidayName}>
                                {holidayName}
                            </div>
                        )}
                    </div>

                    <div className="cal-events-wrapper">
                        {dayEvents.map(ev => {
                            const isApproved = ev.statusPenanggalan === 'APPROVED_DAGRI';
                            const isPending = ev.statusPenanggalan?.includes('WAITING');
                            return (
                                <div 
                                    key={`${ev.id}-${d}`} onClick={() => setSelectedEvent(ev)}
                                    className={`cal-event-pill ${isApproved ? 'approved' : (isPending ? 'pending' : 'rejected')} ${ev.dateMode === 'TENTATIVE' ? 'tentative-event' : ''}`}
                                    title={`${ev.namaKegiatan}\n${ev.penanggungJawab}\n${ev.lokasi || 'Belum ada lokasi'}`}
                                >
                                    <div style={{display:'flex', alignItems:'center', gap:4}}>
                                        {isApproved ? <Check size={10} strokeWidth={3}/> : <Clock size={10}/>}
                                        <span className="ev-time">{ev.dateMode === 'TENTATIVE' ? 'TENTATIF' : (ev.dateMode === 'RANGE' ? 'Range' : (ev.jamMulai || 'All Day'))}</span>
                                    </div>
                                    <span className="ev-title">{ev.namaKegiatan}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            );
        }
        return days;
    };

    const renderListView = () => {
        // Urutkan acara berdasarkan tanggal (yang terdekat di atas)
        const sortedEvents = [...eventsToRender].sort((a, b) => {
            const dateA = a.timestampSort || a.tglMulai || '9999-12-31';
            const dateB = b.timestampSort || b.tglMulai || '9999-12-31';
            return dateA.localeCompare(dateB);
        });

        if (sortedEvents.length === 0) {
            return (
                <div style={{textAlign:'center', padding: '60px 20px', color:'#94a3b8'}}>
                    <Search size={48} style={{opacity:0.3, marginBottom: 12}}/>
                    <h3>Tidak ada jadwal yang ditemukan</h3>
                    <p>Coba gunakan kata kunci atau filter lain.</p>
                </div>
            );
        }

        return (
            <div className="list-view-container">
                {sortedEvents.map((ev, idx) => {
                    const isApproved = ev.statusPenanggalan === 'APPROVED_DAGRI';
                    const isPending = ev.statusPenanggalan?.includes('WAITING');
                    const countdown = getCountdown(ev);

                    return (
                        <div key={ev.id || idx} className="agenda-card" onClick={() => setSelectedEvent(ev)}>
                            {/* Garis Warna Status */}
                            <div className={`agenda-indicator ${isApproved ? 'bg-green' : isPending ? 'bg-yellow' : 'bg-red'}`}></div>
                            
                            <div className="agenda-content">
                                <div className="agenda-date-box">
                                    <div className="ag-month">{ev.dateDisplay ? ev.dateDisplay.split(' ')[1] : '-'}</div>
                                    <div className="ag-date">{ev.dateDisplay ? ev.dateDisplay.split(' ')[0] : '-'}</div>
                                </div>
                                
                                <div className="agenda-details">
                                    {/* Menampilkan H-X saja (Countdown), status ACC/Waiting dihilangkan */}
                                    {countdown && countdown.text !== 'Selesai' && (
                                        <div style={{marginBottom: 4}}>
                                            <span style={{fontSize:'0.65rem', fontWeight:800, background: countdown.bg, color: countdown.color, padding:'2px 6px', borderRadius:4}}>
                                                {countdown.text}
                                            </span>
                                        </div>
                                    )}
                                    
                                    <h4 className="ag-title">{ev.namaKegiatan}</h4>
                                    
                                    <div className="ag-meta">
                                        {/* Mengganti Divisi menjadi Nama Organisasi */}
                                        <span><Users size={14}/> {getNamaOrganisasi(ev)}</span>
                                        <span><MapPin size={14}/> {ev.lokasi || 'Belum diatur'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="dagri-wrapper">
            <InlineCss css={styleSheet} />
            
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            
            {dialog.isOpen && (
                <div className="custom-dialog-overlay">
                    <div className="custom-dialog-box">
                        <div className="dialog-header">
                            <div className="dialog-icon" style={{background: `${dialog.confirmColor}15`}}>{dialog.icon || <AlertTriangle size={24} color={dialog.confirmColor}/>}</div>
                            <h3 className="dialog-title">{dialog.title}</h3>
                        </div>
                        <p className="dialog-message">{dialog.message}</p>
                        {dialog.type === 'prompt' && <textarea autoFocus rows={3} placeholder={dialog.placeholder} value={dialog.value} onChange={(e) => setDialog({...dialog, value: e.target.value})} className="dialog-textarea" />}
                        <div className="dialog-actions">
                            <button className="btn-dialog btn-dialog-cancel" onClick={closeDialog} disabled={isActionLoading}>Batal</button>
                            <button className="btn-dialog" style={{background: dialog.confirmColor, color: 'white'}} onClick={() => dialog.onConfirm(dialog.value)} disabled={isActionLoading}>{isActionLoading ? <Loader2 className="spin" size={18}/> : dialog.confirmText}</button>
                        </div>
                    </div>
                </div>
            )}

            <header className="dagri-header">
                <div>
                    <h1><CalendarIcon size={28} color="#2563eb"/> Pusat Pengendali Penanggalan (Dagri)</h1>
                    <p>Sinkronisasi kalender dan mitigasi bentrok acara KM Poltek Nuklir.</p>
                </div>
                <div className="header-actions">
                    <div className="admin-badge"><ShieldAlert size={16}/> Hak Akses Dagri</div>
                    <button className="btn-export" onClick={handleExportData}><Download size={18}/> Ekspor CSV</button>
                </div>
            </header>

            {/* --- KARTU METRIK DASHBOARD (BIRD'S EYE VIEW) --- */}
            <div className="metrics-container">
                <div className="metric-card">
                    <div className="metric-icon blue"><Activity size={24}/></div>
                    <div>
                        <div className="metric-label">Total Acara ({monthNames[month]})</div>
                        <div className="metric-value">{globalMetrics.totalBulanIni} <span style={{fontSize:'0.9rem', fontWeight:600, color:'#64748B'}}>Kegiatan</span></div>
                    </div>
                </div>
                <div className="metric-card">
                    <div className="metric-icon yellow"><Clock size={24}/></div>
                    <div>
                        <div className="metric-label">Menunggu Verifikasi</div>
                        <div className="metric-value">{globalMetrics.menungguVerif} <span style={{fontSize:'0.9rem', fontWeight:600, color:'#64748B'}}>Antrean</span></div>
                    </div>
                </div>
                <div className="metric-card conflict" onClick={() => globalMetrics.konflikGlobal.length > 0 && setShowGlobalConflictDetails(!showGlobalConflictDetails)}>
                    <div className={`metric-icon red ${globalMetrics.konflikGlobal.length > 0 ? 'pulse' : ''}`}><AlertTriangle size={24}/></div>
                    <div>
                        <div className="metric-label" style={{color: globalMetrics.konflikGlobal.length > 0 ? '#dc2626' : '#64748b'}}>Terdeteksi Bentrok (Global)</div>
                        <div className="metric-value" style={{color: globalMetrics.konflikGlobal.length > 0 ? '#991b1b' : '#0f172a'}}>
                            {globalMetrics.konflikGlobal.length} <span style={{fontSize:'0.9rem', fontWeight:600}}>Titik</span>
                            {globalMetrics.konflikGlobal.length > 0 && <span style={{fontSize:'0.75rem', marginLeft:8, textDecoration:'underline', cursor:'pointer'}}>Lihat Detail</span>}
                        </div>
                    </div>
                </div>
            </div>

            {/* Dropdown Detail Bentrok Global */}
            {showGlobalConflictDetails && globalMetrics.konflikGlobal.length > 0 && (
                <div className="global-conflict-dropdown">
                    <h4 style={{margin:'0 0 12px', color:'#991b1b', display:'flex', alignItems:'center', gap:8}}>
                        <AlertTriangle size={18}/> Detail Peringatan Bentrok
                    </h4>
                    <div style={{display:'flex', flexDirection:'column', gap:10}}>
                        {globalMetrics.konflikGlobal.map((c, i) => (
                            <div key={i} style={{
                                background:'white', padding:12, borderRadius:8, 
                                border: `1px solid ${c.level === 'HARD' ? '#fecaca' : '#fde047'}`, 
                                display:'flex', gap:12
                            }}>
                                <div style={{width: 4, background: c.level === 'HARD' ? '#ef4444' : '#eab308', borderRadius:3}}></div>
                                <div style={{flex: 1}}>
                                    <div style={{fontWeight:800, color: c.level === 'HARD' ? '#7f1d1d' : '#854d0e', marginBottom:4, display:'flex', justifyContent:'space-between'}}>
                                        <span>📅 {c.dates.join(', ')}</span>
                                        <span style={{fontSize:'0.7rem', padding:'2px 6px', background: c.level === 'HARD' ? '#fee2e2' : '#fef9c3', borderRadius:4}}>
                                            {c.level === 'HARD' ? '🔴 FATAL' : '🟡 WARNING'}
                                        </span>
                                    </div>
                                    <div style={{fontSize:'0.9rem', color:'#0f172a', marginBottom: 4}}>
                                        <strong>{c.p1.namaKegiatan}</strong> <span style={{fontSize:'0.75rem', color:'#64748b'}}>({c.p1.statusPenanggalan === 'APPROVED_DAGRI' ? 'Disahkan' : 'Antrean'})</span>
                                        <br/><span style={{color:'#94a3b8', fontSize:'0.8rem'}}>vs</span><br/>
                                        <strong>{c.p2.namaKegiatan}</strong> <span style={{fontSize:'0.75rem', color:'#16a34a'}}>(Disahkan)</span>
                                    </div>
                                    <div style={{fontSize:'0.8rem', color: c.level === 'HARD' ? '#b91c1c' : '#b45309'}}>
                                        <em>Info: {c.msg} ({c.p1.lokasi || '-'} vs {c.p2.lokasi || '-'})</em>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="dagri-layout">
                {/* SIDEBAR QUEUE */}
                <div className="sidebar-queue">
                    <div className="queue-header">
                        <h3><Clock size={18}/> Antrean Verifikasi</h3>
                        <span className="badge-count">{pendingRequests.length}</span>
                    </div>

                    <div className="queue-list">
                        {pendingRequests.length === 0 ? (
                            <div className="empty-queue"><CheckCircle2 size={32} color="#10b981" style={{marginBottom:10}}/><p>Semua jadwal sudah diverifikasi.</p></div>
                        ) : (
                            pendingRequests.map(req => {
                                const countdown = getCountdown(req); // PANGGIL H-X
                                return (
                                    <div key={req.id} className={`queue-card ${selectedEvent?.id === req.id ? 'active' : ''}`} onClick={() => setSelectedEvent(req)}>
                                        <div className="queue-card-header">
                                            <span className="org-badge">{getNamaOrganisasi(req)}</span>
                                            <span className="divisi-badge">{req.penanggungJawab}</span>
                                            {/* BADGE H-X */}
                                            {countdown && <span style={{fontSize:'0.65rem', fontWeight:800, background: countdown.bg, color: countdown.color, padding:'2px 8px', borderRadius:6}}>{countdown.text}</span>}
                                        </div>
                                        <h4>{req.namaKegiatan}</h4>
                                        <div className="queue-date"><CalendarIcon size={14}/> {req.dateDisplay || 'Belum diatur'}</div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>

                {/* MAIN CALENDAR */}
                <div className="main-content">
                    <div className="main-content">
                        <div className="calendar-toolbar">
                            
                            {/* Kiri: Navigasi Bulan (Sembunyi jika List View) */}
                            <div className="month-nav" style={{ opacity: viewMode === 'CALENDAR' ? 1 : 0.3, pointerEvents: viewMode === 'CALENDAR' ? 'auto' : 'none' }}>
                                <button aria-label="Sebelumnya" onClick={prevMonth}><ChevronLeft size={20}/></button>
                                <h2>{monthNames[month]} {year}</h2>
                                <button aria-label="Berikutnya" onClick={nextMonth}><ChevronRight size={20}/></button>
                                <button className="btn-today" onClick={todayMonth}>Bulan Ini</button>
                            </div>
                            
                            {/* Kanan: Search, Filter, & Toggle View */}
                            <div className="toolbar-right-actions">
                                {/* Live Search Bar */}
                                <div className="search-box">
                                    <Search size={16} color="#94a3b8" className="search-icon"/>
                                    <input maxLength={300} 
                                        type="text" 
                                        placeholder="Cari acara / divisi..." 
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="search-input"
                                    />
                                </div>

                                <div className="calendar-filters">
                                    <Filter size={16} color="#64748b"/>
                                    <div className="filter-pills">
                                        <button className={`pill ${filterStatus === 'ALL' ? 'active' : ''}`} onClick={() => setFilterStatus('ALL')}>Semua</button>
                                        <button className={`pill ${filterStatus === 'APPROVED_DAGRI' ? 'active' : ''}`} onClick={() => setFilterStatus('APPROVED_DAGRI')}>Disetujui</button>
                                        <button className={`pill ${filterStatus === 'WAITING_DAGRI' ? 'active' : ''}`} onClick={() => setFilterStatus('WAITING_DAGRI')}>Antrean</button>
                                    </div>
                                    <select value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} className="org-select">
                                        <option value="ALL">Semua Organisasi</option>
                                        {listOrg.map(org => <option key={org} value={org}>{org}</option>)}
                                    </select>
                                </div>

                                {/* View Toggle (Calendar vs List) */}
                                <div className="view-toggle">
                                    <button aria-label="Mode Kalender" className={viewMode === 'CALENDAR' ? 'active' : ''} onClick={() => setViewMode('CALENDAR')} title="Mode Kalender">
                                        <CalendarIcon size={16}/>
                                    </button>
                                    <button aria-label="Mode Daftar Agenda" className={viewMode === 'LIST' ? 'active' : ''} onClick={() => setViewMode('LIST')} title="Mode Daftar Agenda">
                                        <List size={16}/>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Area Render Utama */}
                        {viewMode === 'CALENDAR' ? (
                            <div className="calendar-grid">
                                {renderCalendarGrid()}
                            </div>
                        ) : (
                            renderListView()
                        )}
                    </div>
                </div>
            </div>

            {/* SUPER DETAIL MODAL */}
            {selectedEvent && (
                <div className="event-detail-panel">
                    <div className="detail-header">
                        <div style={{display:'flex', alignItems:'center', gap: 12}}>
                            <h3>Detail & Konteks Pengajuan</h3>
                            <span className={`status-pill ${selectedEvent.statusPenanggalan}`}>{selectedEvent.statusPenanggalan.replace('_DAGRI', '').replace(/_/g, ' ')}</span>
                            {/* TAMBAHKAN H-X DI HEADER DETAIL */}
                            {getCountdown(selectedEvent) && (
                                <span style={{background: getCountdown(selectedEvent).bg, color: getCountdown(selectedEvent).color, padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 800}}>
                                    {getCountdown(selectedEvent).text}
                                </span>
                            )}
                        </div>
                        <button aria-label="Tutup" className="btn-close" onClick={() => { setSelectedEvent(null); setIsEditingSchedule(false); }}><XCircle size={24}/></button>
                    </div>
                    
                    <div className="detail-body-scrollable">
                        <div className="detail-complex-grid">
                            
                            {/* KOLOM 1: INFO */}
                            <div className="detail-col">
                                <h2>{selectedEvent.namaKegiatan}</h2>
                                <div className="meta-tags">
                                    <span className="meta-tag purple">{getNamaOrganisasi(selectedEvent)}</span>
                                    <span className="meta-tag blue">{selectedEvent.penanggungJawab}</span>
                                    <span className="meta-tag gray">{selectedEvent.kategori}</span>
                                    {selectedEvent.isScheduleLocked ? <span className="meta-tag green"><Check size={14}/> Jadwal Terkunci</span> : <span className="meta-tag orange"><Unlock size={14}/> Gembok Terbuka</span>}
                                </div>

                                {selectedEvent.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI' && selectedEvent.catatanReschedule && (
                                    <div style={{background: '#FFFBEB', border: '1px solid #FDE68A', padding: '12px 16px', borderRadius: '10px', marginTop: '12px'}}>
                                        <div style={{fontSize: '0.8rem', fontWeight: 800, color: '#B45309', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px'}}><AlertTriangle size={16}/> Alasan Permintaan Ubah Jadwal:</div>
                                        <div style={{fontSize: '0.9rem', color: '#92400E', fontStyle: 'italic', lineHeight: 1.5}}>"{selectedEvent.catatanReschedule}"</div>
                                    </div>
                                )}

                                <div className="info-box-gray">
                                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom: isEditingSchedule ? '1px dashed #cbd5e1' : 'none', paddingBottom: isEditingSchedule ? 10 : 0, marginBottom: isEditingSchedule ? 10 : 0}}>
                                        <h4 style={{margin:0, fontSize:'0.95rem', color:'#1e293b'}}><CalendarIcon size={16} style={{marginRight:6, verticalAlign:'middle'}}/> Waktu & Lokasi Pelaksanaan</h4>
                                        {!isEditingSchedule ? (
                                            <button onClick={handleStartEdit} style={{background:'none', border:'none', color:'#2563eb', cursor:'pointer', fontWeight:700, display:'flex', alignItems:'center', gap:4, padding:0}}><Pencil size={14}/> Edit Sakti</button>
                                        ) : (
                                            <div style={{display:'flex', gap:8}}>
                                                <button onClick={()=>setIsEditingSchedule(false)} style={{background:'#fee2e2', border:'none', color:'#dc2626', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontWeight:700}}>Batal</button>
                                                <button onClick={handleSaveScheduleEdit} style={{background:'#10b981', border:'none', color:'white', padding:'4px 10px', borderRadius:6, cursor:'pointer', fontWeight:700, display:'flex', alignItems:'center', gap:4}}><Save size={14}/> Simpan</button>
                                            </div>
                                        )}
                                    </div>
                                    {!isEditingSchedule ? (
                                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 16}}>
                                            <div className="modern-info-card">
                                                <div className="icon-wrap blue"><CalendarIcon size={18}/></div>
                                                <div>
                                                    <span className="card-lbl">Tanggal & Mode</span>
                                                    <strong className="card-val">{selectedEvent.dateDisplay || '-'}</strong>
                                                    <div style={{fontSize:'0.7rem', color:'#64748B', marginTop:2}}>{selectedEvent.dateMode || 'SINGLE'}</div>
                                                </div>
                                            </div>
                                            <div className="modern-info-card">
                                                <div className="icon-wrap purple"><MapPin size={18}/></div>
                                                <div>
                                                    <span className="card-lbl">Lokasi Utama</span>
                                                    <strong className="card-val" style={{lineHeight: 1.2}}>
                                                        {selectedEvent.dateMode === 'SERIES' ? 'Bervariasi (Cek Jadwal)' : selectedEvent.dateMode === 'TENTATIVE' ? 'Akan Ditentukan' : (selectedEvent.lokasi || 'Belum diatur')}
                                                    </strong>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{display:'flex', flexDirection:'column', gap:12, marginTop:10}}>
                                            <select value={editForm.dateMode} onChange={e => setEditForm({...editForm, dateMode: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1'}}>
                                                <option value="TENTATIVE">Tentatif (Hanya Bulan)</option><option value="SINGLE">Satu Hari (Fix)</option><option value="RANGE">Rentang Hari (Multi-days)</option><option value="SERIES">Runtutan / Berulang</option>
                                            </select>
                                            {editForm.dateMode === 'TENTATIVE' && <input type="month" value={editForm.bulanTentatif} onChange={e => setEditForm({...editForm, bulanTentatif: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1'}}/>}
                                            {editForm.dateMode === 'SINGLE' && (
                                                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8}}>
                                                    <input type="date" value={editForm.tglMulai} onChange={e => setEditForm({...editForm, tglMulai: e.target.value, tglSelesai: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1'}}/>
                                                    <div style={{display:'flex', gap:4, alignItems:'center'}}><input type="time" value={editForm.jamMulai} onChange={e => setEditForm({...editForm, jamMulai: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1', width:'100%'}}/><span>-</span><input type="time" value={editForm.jamSelesai} onChange={e => setEditForm({...editForm, jamSelesai: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1', width:'100%'}}/></div>
                                                </div>
                                            )}
                                            {editForm.dateMode === 'RANGE' && (
                                                <div style={{display:'flex', flexDirection:'column', gap:8}}>
                                                    <div style={{display:'flex', gap:8, alignItems:'center'}}><span style={{width:50, fontSize:'0.8rem'}}>Mulai:</span><input type="date" value={editForm.tglMulai} onChange={e => setEditForm({...editForm, tglMulai: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1', flex:1}}/></div>
                                                    <div style={{display:'flex', gap:8, alignItems:'center'}}><span style={{width:50, fontSize:'0.8rem'}}>Selesai:</span><input type="date" value={editForm.tglSelesai} onChange={e => setEditForm({...editForm, tglSelesai: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1', flex:1}}/></div>
                                                </div>
                                            )}
                                            {editForm.dateMode !== 'SERIES' && <input maxLength={300} type="text" placeholder="Tempat / Lokasi" value={editForm.lokasi} onChange={e => setEditForm({...editForm, lokasi: e.target.value})} style={{padding:8, borderRadius:6, border:'1px solid #cbd5e1'}}/>}
                                        </div>
                                    )}
                                </div>
                                {/* PERBAIKAN (audit menyeluruh 2026-07-30): sebagian alur pengajuan menulis field
                                    "description", bukan "deskripsi" — fallback ke keduanya agar Dagri tidak salah
                                    kesan "tidak ada deskripsi" padahal organisasi sudah mengisinya. */}
                                <div className="desc-section"><h4><FileText size={16}/> Latar Belakang / Deskripsi</h4><p>{selectedEvent.deskripsi || selectedEvent.description || <em style={{opacity:0.6}}>Tidak ada deskripsi.</em>}</p></div>
                            </div>

                            {/* KOLOM 2: PANITIA & BUDGET */}
                            <div className="detail-col border-left">
                                <div className="contact-card">
                                    <h4><UserCircle size={16}/> Penanggung Jawab</h4>
                                    <div className="contact-info">
                                        <div><strong>Ketua Pelaksana:</strong> <br/>{relatedProposal?.committee?.projectOfficer || selectedEvent.projectOfficer || 'Belum diisi'}</div>
                                        <div style={{marginTop: 6}}><strong>WA / Kontak:</strong> <br/>{relatedProposal?.committee?.waPjKegiatan || selectedEvent.waPjKegiatan || 'Belum diisi'}</div>
                                    </div>
                                    <button className="btn-wa" onClick={handleHubungiWA}><MessageCircle size={16}/> Chat via WhatsApp</button>
                                </div>
                                <div className="budget-target-grid">
                                    <div className="mini-card"><Users size={20} color="#2563eb"/><span>Target Peserta</span><strong>{selectedEvent.targetPeserta || 'Internal'}</strong></div>
                                    <div className="mini-card"><Banknote size={20} color="#10b981"/><span>Pagu Anggaran</span><strong>{formatRp(selectedEvent.estimasiBiaya)}</strong></div>
                                </div>
                                {selectedEvent.catatanDagri && <div className="alert-dagri-note"><strong>Catatan Terakhir:</strong><br/>"{selectedEvent.catatanDagri}"</div>}
                            </div>

                            {/* KOLOM 3: RADAR & EKSEKUSI */}
                            <div className="detail-col border-left bg-gray">
                                <div className="conflict-radar">
                                    <h4>Radar Bentrok Lanjutan</h4>
                                    {overlappingEvents.length > 0 ? (
                                        <div className="conflict-alert">
                                            <div className="conflict-alert-header"><AlertTriangle size={18}/> <span>TERDETEKSI BENTROK!</span></div>
                                            <p>Acara ini bersinggungan dengan <strong>{overlappingEvents.length} acara disahkan</strong>:</p>
                                            <ul className="conflict-list" style={{listStyle: 'none', padding: 0, margin: 0}}>
                                                {overlappingEvents.map(overlap => (
                                                    <li key={overlap.id} style={{ background: overlap.conflictLevel === 'HARD' ? '#fecaca' : '#fef9c3', padding: '8px 12px', borderRadius: '6px', marginBottom: '8px', border: `1px solid ${overlap.conflictLevel === 'HARD' ? '#f87171' : '#fde047'}` }}>
                                                        <div style={{fontWeight: 700, color: overlap.conflictLevel === 'HARD' ? '#991b1b' : '#a16207', display: 'flex', justifyContent: 'space-between'}}>
                                                            <span>{overlap.namaKegiatan} ({overlap.penanggungJawab})</span>
                                                            <span style={{fontSize: '0.7rem', padding: '2px 6px', background: 'white', borderRadius: '4px'}}>{overlap.conflictLevel === 'HARD' ? '🔴 FATAL' : '🟡 WARNING'}</span>
                                                        </div>
                                                        <div style={{fontSize: '0.8rem', color: overlap.conflictLevel === 'HARD' ? '#7f1d1d' : '#854d0e', marginTop: '4px'}}>{overlap.dateDisplay} • {overlap.conflictMsg}</div>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ) : selectedEvent.dateMode === 'TENTATIVE' ? (
                                        <div className="conflict-tentative"><Info size={18}/> Acara masih TENTATIF. Radar tidak dapat memindai.</div>
                                    ) : (
                                        <div className="conflict-safe"><CheckCircle2 size={18}/> <span>Aman! Rentang tanggal ini bersih dari bentrok.</span></div>
                                    )}
                                </div>

                                <div style={{marginTop: 24, background: 'linear-gradient(to right, #f8fafc, #eff6ff)', borderRadius: 12, padding: 16, border: '1px solid #bfdbfe'}}>
                                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 12}}>
                                        <h4 style={{margin:0, color:'#1e40af', display:'flex', alignItems:'center', gap:6}}><Bot size={18}/> Analisa AI (Gemini)</h4>
                                        {!aiAnalysis && !isAnalyzing && <button onClick={analyzeScheduleWithAI} style={{background:'#2563eb', color:'white', border:'none', padding:'6px 12px', borderRadius:'20px', fontSize:'0.75rem', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:4}}><Sparkles size={14}/> Analisa</button>}
                                    </div>
                                    {isAnalyzing && <div style={{display:'flex', alignItems:'center', gap:8, color:'#3b82f6', fontSize:'0.85rem', fontStyle:'italic'}}><Loader2 size={16} className="spin"/> Menyusun laporan AI...</div>}
                                    {aiAnalysis && (
                                        <div style={{fontSize:'0.85rem', color:'#334155', lineHeight: 1.6, background:'white', padding:12, borderRadius:8, border:'1px solid #e2e8f0'}}>
                                            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiAnalysis.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>')) }} />
                                            <button onClick={() => setAiAnalysis("")} style={{background:'none', border:'none', color:'#94a3b8', fontSize:'0.7rem', cursor:'pointer', padding:0, marginTop:10, textDecoration:'underline'}}>Reset Analisa</button>
                                        </div>
                                    )}
                                </div>

                                <div className="execution-panel">
                                    <p className="action-text">Opsi Tindakan Kementerian:</p>
                                    {selectedEvent.statusPenanggalan?.includes('WAITING') ? (
                                        <>
                                            <button className="btn-action approve" onClick={() => handleApprove(selectedEvent.id, selectedEvent.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI')}><CheckCircle2 size={18}/> {selectedEvent.statusPenanggalan === 'WAITING_RESCHEDULE_DAGRI' ? 'Setujui Perubahan Jadwal' : 'Sahkan & Kunci Jadwal'}</button>
                                            <button className="btn-action unlock" onClick={() => handleUnlockEdit(selectedEvent.id)}><Unlock size={18}/> Minta Divisi Ubah Tanggal</button>
                                            <button className="btn-action reject" onClick={() => handleReject(selectedEvent.id)}><XCircle size={18}/> Tolak Mutlak</button>
                                        </>
                                    ) : (
                                        <>
                                            <button className="btn-action unlock" onClick={() => handleUnlockEdit(selectedEvent.id)}><Unlock size={18}/> Buka Gembok (Izinkan Edit)</button>
                                            <button className="btn-action reject" onClick={() => handleReject(selectedEvent.id)}><XCircle size={18}/> Cabut Pengesahan</button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- STYLESHEET TERBARU (DENGAN METRICS & SKELETON CSS) ---

export default KelolaPenanggalan;