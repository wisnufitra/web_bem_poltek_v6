// src/pages/panitia/PanitiaRingkasan.js
import React, { useMemo, useState, useEffect } from 'react';
import { doc, onSnapshot, collection, query, where, deleteDoc } from 'firebase/firestore'; 
import { useParams, Link } from 'react-router-dom';
import { db } from '../../firebase/firebaseConfig';
import { useAdmin } from '../../layouts/AdminLayout';
import { hasilRef, buildTally, isV2 } from '../../utils/evotingV2';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LabelList, LineChart, Line, Legend } from 'recharts';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import poltekLogo from '../../assets/logo-poltek.png';

import { Users, Activity, Eye, EyeOff, Download, PieChart as PieChartIcon, BarChart2, Users as UsersIcon, ShieldAlert, MonitorPlay, AlertCircle, Trophy, TrendingUp, Terminal, XSquare, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import useEventDoc from '../../hooks/useEventDoc';
import EventLoadState from '../../components/panitia/EventLoadState';
import PanitiaLokasiPemilih from '../../components/panitia/PanitiaLokasiPemilih';
import { notify, confirmAsync } from '../../utils/notify';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './PanitiaRingkasan.styles';
import { canonicalProdiName } from '../../utils/prodi';

// Prodi kosong / '-' (akun tanpa data prodi) dikelompokkan sebagai 'Lainnya' supaya kartu & grafik tidak menampilkan "-"
const prodiLabel = (p) => (p.prodi && p.prodi !== '-') ? (canonicalProdiName(p.prodi) || 'Lainnya') : 'Lainnya';

const StatCard = ({ icon, title, value, suffix, color, gradient }) => (
    <div className="stat-card" style={{ background: gradient || '#ffffff' }}>
        <div className="stat-icon-wrapper" style={{ backgroundColor: gradient ? 'rgba(255,255,255,0.15)' : `${color}15`, color: gradient ? 'white' : color }}>
            {icon}
        </div>
        <div style={{zIndex: 1}}>
            <p className="stat-title" style={{color: gradient ? 'rgba(255,255,255,0.8)' : 'var(--color-text-medium)'}}>{title}</p>
            <p className="stat-value" style={{color: gradient ? 'white' : 'var(--color-text-dark)'}}>
                {value} <span className="stat-suffix" style={{color: gradient ? 'rgba(255,255,255,0.6)' : 'var(--color-text-light)'}}>{suffix}</span>
            </p>
        </div>
        {gradient && <div className="card-decoration-circle"></div>}
    </div>
);

const EmptyState = ({ icon, message }) => (
    <div className="empty-state">{icon}<p>{message}</p></div>
);

const PanitiaRingkasan = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin(); 
    
    const [hasilData, setHasilData] = useState(null); // hasil/suara (E-Voting v2)
    const [showResults, setShowResults] = useState(false);
    const [activeKiosks, setActiveKiosks] = useState([]); 
    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

    // --- 🔒 SMART GUARD ---
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;
    const { event, status: eventStatus } = useEventDoc(eventId, isAuthorized, 'pages/panitia/PanitiaRingkasan');

    // --- 🛠️ INJEKSI CSS ---
    useEffect(() => {
        const styleId = "panitia-ringkasan-styles-v3";
        if (!document.getElementById(styleId)) {
            const styleElement = createStyleElement();
            styleElement.id = styleId;
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
        return () => {
            const style = document.getElementById(styleId);
            if (style) style.remove();
        };
    }, []); 

    // --- FETCH DATA EVENT & KIOSK & LOGS ---
    useEffect(() => {
        if (!eventId || !isAuthorized) return;
        

        const unsubscribeHasil = onSnapshot(hasilRef(eventId), (snap) => setHasilData(snap.exists() ? snap.data() : null), () => setHasilData(null));

        const qKiosk = query(collection(db, 'kiosk_tokens'), where('eventId', '==', eventId));
        const unsubscribeKiosk = onSnapshot(qKiosk, (snap) => {
            setActiveKiosks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }, (error) => { reportSnapshotError(error, 'pages/panitia/PanitiaRingkasan'); });

        return () => { unsubscribeHasil(); unsubscribeKiosk(); };
    }, [eventId, isAuthorized]);

    const handleRevokeToken = async (tokenId, voterName) => {
        if(await confirmAsync(`PERINGATAN: Batalkan secara paksa sesi bilik untuk ${voterName}?`)) {
            try { await deleteDoc(doc(db, 'kiosk_tokens', tokenId)); } 
            catch(e) { notify("Gagal membatalkan sesi. Hubungi teknisi."); }
        }
    };

    // --- KALKULASI STATISTIK ---
    const stats = useMemo(() => {
        if (!event) return { totalPemilih: 0, sudahMemilih: 0, partisipasi: 0, abstainSuara: 0, prodiChartData: [], kandidatChartData: [], totalKandidat: 0, angkatanChartData: [], leadingCandidate: null, rawanGolput: null, timelineData: [] };
        
        const totalPemilih = event.pemilih?.length || 0;
        const sudahMemilih = Object.values(event.pemilihInfo || {}).filter(p => p.telahMemilih).length;
        const partisipasi = totalPemilih > 0 ? ((sudahMemilih / totalPemilih) * 100).toFixed(1) : 0;
        const totalKandidat = Array.isArray(event.kandidat) ? event.kandidat.length : 0;
        // E-Voting v2: angka suara dari hasil/suara; event lama tetap dari kandidat[].suara (lihat buildTally)
        const tally = buildTally(event, hasilData);
        const abstainSuara = event.allowAbstain ? tally.abstain : 0;
        const totalSuaraMasuk = sudahMemilih > 0 ? sudahMemilih : 1;

        const kandidatChartData = tally.kandidat.map(k => ({ ...k, persentase: ((k.suara || 0) / totalSuaraMasuk) * 100 }));
        if (event.allowAbstain) kandidatChartData.push({ nama: 'Abstain', suara: abstainSuara, persentase: (abstainSuara / totalSuaraMasuk) * 100 });

        let leadingCandidate = kandidatChartData.length > 0 ? [...kandidatChartData].sort((a, b) => b.suara - a.suara)[0] : null;

        const partisipasiProdi = {}; const targetProdi = {}; 
        const partisipasiAngkatan = {};

        if (event.pemilih) {
            event.pemilih.forEach(p => {
                const prodi = prodiLabel(p);
                targetProdi[prodi] = (targetProdi[prodi] || 0) + 1;
            });
        }

        if (event.pemilihInfo && event.pemilih) {
            Object.keys(event.pemilihInfo).forEach(uid => {
                if (event.pemilihInfo[uid]?.telahMemilih) {
                    const p = event.pemilih.find(x => x.uid === uid);
                    if (p) {
                        const prodi = prodiLabel(p);
                        partisipasiProdi[prodi] = (partisipasiProdi[prodi] || 0) + 1;
                        
                        if (p.nim && p.nim.length >= 4) {
                            partisipasiAngkatan[`20${p.nim.substring(2, 4)}`] = (partisipasiAngkatan[`20${p.nim.substring(2, 4)}`] || 0) + 1;
                        }
                    }
                }
            });
        }
        
        const prodiChartData = Object.keys(partisipasiProdi).map(prodi => ({ name: prodi, value: partisipasiProdi[prodi] }));
        const angkatanChartData = Object.keys(partisipasiAngkatan).map(angkatan => ({ name: angkatan, jumlah: partisipasiAngkatan[angkatan] })).sort((a, b) => a.name.localeCompare(b.name));

        let rawanGolput = null;
        if (Object.keys(targetProdi).length > 0) {
            const golputList = Object.keys(targetProdi).map(prodi => {
                const target = targetProdi[prodi];
                const achieved = partisipasiProdi[prodi] || 0;
                const percent = (achieved / target) * 100;
                return { prodi, percent, belumMilih: target - achieved };
            });
            golputList.sort((a, b) => a.percent - b.percent);
            if (golputList[0].belumMilih > 0) rawanGolput = golputList[0];
        }

        const timelineObj = {};
        const voteStamps = isV2(event) ? (hasilData?.voteTimestamps || []) : event.voteTimestamps;
        if (voteStamps && Array.isArray(voteStamps)) {
            voteStamps.forEach(isoString => {
                const date = new Date(isoString);
                const hour = date.getHours().toString().padStart(2, '0');
                const minutes = Math.floor(date.getMinutes() / 10) * 10;
                const timeKey = `${hour}:${minutes === 0 ? '00' : minutes}`;
                timelineObj[timeKey] = (timelineObj[timeKey] || 0) + 1;
            });
        }
        
        const timelineData = Object.keys(timelineObj).sort().map(timeKey => ({ time: timeKey, suaraMasuk: timelineObj[timeKey] }));

        return { totalPemilih, sudahMemilih, partisipasi, abstainSuara, prodiChartData, kandidatChartData, totalKandidat, angkatanChartData, leadingCandidate, rawanGolput, timelineData };
    }, [event, hasilData]);

    // Feed aktivitas real-time DITURUNKAN dari data pemilihan itu sendiri (stempel waktu suara + token bilik yang
    // diterbitkan). Dulu panel ini membaca koleksi activity_logs yang tidak pernah diisi E-Voting (selalu kosong) dan
    // tanpa filter event. Identitas pemilih sengaja TIDAK ditampilkan: kerahasiaan pilihan tetap terjaga.
    const auditLines = useMemo(() => {
        if (!event) return [];
        const lines = [];
        const stamps = isV2(event) ? (hasilData?.voteTimestamps || []) : (event.voteTimestamps || []);
        stamps.forEach((iso) => { const d = new Date(iso); if (!isNaN(d)) lines.push({ t: d, who: 'sistem', text: 'Suara sah tercatat' }); });
        activeKiosks.forEach((k) => {
            const d = k.createdAt?.toDate ? k.createdAt.toDate() : null;
            if (d) lines.push({ t: d, who: k.createdBy || 'registrasi', text: `Token Bilik ${k.booth} diterbitkan` });
        });
        return lines.sort((a, b) => b.t - a.t).slice(0, 30);
    }, [event, hasilData, activeKiosks]);

    if (!isAuthorized) {
        return (
            <div className="ringkasan-page-wrapper">
                <div className="guard-container">
                    <ShieldAlert size={64} color="#ef4444" style={{marginBottom: 16}}/>
                    <h2>Akses Terbatas</h2>
                    <p>Wewenang operasional Anda tidak mencakup event ini.</p>
                    <Link to="/admin" className="btn btn-primary" style={{marginTop: 20}}>Kembali ke Dasbor Utama</Link>
                </div>
            </div>
        );
    }

    if (!isMaster && hasPanitiaRights && !isRoleActive) {
        return (
            <div className="ringkasan-page-wrapper">
                <div className="guard-container warning">
                    <AlertCircle size={64} color="#d97706" />
                    <h2>Otorisasi Tidak Aktif</h2>
                    <p>Ubah peran (Role) Anda menjadi <strong>"Panitia E-Voting"</strong> melalui menu navigasi untuk mengakses Pusat Kendali ini.</p>
                </div>
            </div>
        );
    }

    if (!event) return <EventLoadState status={eventStatus} loadingText="Menginisialisasi Pusat Kendali..." />;

    // Palet warna resmi/akademis
    const PRODI_COLORS = {'Teknokimia Nuklir': '#10b981', 'Elektronika Instrumentasi':'#1e3a8a', 'Elektromekanika': '#d97706', 'Lainnya': '#64748b' };
    const ANGKATAN_COLORS = ['#1e3a8a', '#3b82f6', '#0ea5e9', '#10b981', '#f59e0b'];

    const handleExportPDF = async () => {
        setIsGeneratingPDF(true);
        try {
            const doc = new jsPDF();
            
            // --- 1. PROSES LOAD LOGO ---
            const imgBase64 = await new Promise((resolve) => {
                const img = new Image();
                img.src = poltekLogo;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                };
                img.onerror = () => resolve(null);
            });

            // --- 2. KOP SURAT (HEADER) ---
            if (imgBase64) {
                doc.addImage(imgBase64, 'PNG', 14, 10, 24, 24); // Batas bawah logo di titik Y=34
            }
            
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text("PANITIA PEMILIHAN / KPU MAHASISWA", 105, 18, { align: "center" });
            doc.setFontSize(14);
            doc.text("BEM KM POLTEK NUKLIR", 105, 25, { align: "center" });
            
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.text("Kotak POB 6101/YKKB, Ngentak, Caturtunggal, Depok, Sleman, DI Yogyakarta (55281)", 105, 31, { align: "center" });
            
            // Garis Ganda Kop Surat (Diturunkan ke Y=39 agar ada jarak 5mm dari logo)
            doc.setLineWidth(0.8); doc.line(14, 39, 196, 39);
            doc.setLineWidth(0.3); doc.line(14, 40, 196, 40);

            // --- 3. JUDUL DOKUMEN ---
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text("BERITA ACARA REKAPITULASI HASIL PEMILIHAN", 105, 51, { align: "center" });
            doc.text(event.namaEvent.toUpperCase(), 105, 57, { align: "center" });

            // --- 4. PARAGRAF PEMBUKA (FORMAL) ---
            const todayObj = new Date();
            const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(todayObj);
            const tanggalFull = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(todayObj);
            const waktuCetak = new Intl.DateTimeFormat('id-ID', { timeStyle: 'short' }).format(todayObj);
            
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            
            const paragrafPembuka = `Pada hari ini, ${hari}, tanggal ${tanggalFull}, pada pukul ${waktuCetak} WIB, bertempat di Sistem E-Voting KM Poltek Nuklir, telah diselenggarakan rekapitulasi perhitungan suara akhir untuk agenda ${event.namaEvent}. Proses pemungutan suara telah ditutup dan sistem telah mengkalkulasi hasil akhir secara transparan dengan rincian sebagai berikut:`;
            
            const splitPembuka = doc.splitTextToSize(paragrafPembuka, 180);
            doc.text(splitPembuka, 14, 68); // Teks diturunkan menyesuaikan kop surat

            let currentY = 68 + (splitPembuka.length * 5) + 6;

            // --- 5. DATA PEMILIH (BAGIAN A) ---
            doc.setFont("helvetica", "bold");
            doc.text("A. DATA PEMILIH DAN TINGKAT PARTISIPASI", 14, currentY);
            currentY += 8;
            doc.setFont("helvetica", "normal");
            doc.text(`1. Total Daftar Pemilih Tetap (DPT) : ${stats.totalPemilih} Mahasiswa`, 14, currentY);
            currentY += 6;
            doc.text(`2. Total Suara Sah Masuk            : ${stats.sudahMemilih} Suara`, 14, currentY);
            currentY += 6;
            doc.text(`3. Tingkat Partisipasi (Turnout)    : ${stats.partisipasi}%`, 14, currentY);
            currentY += 12;

            // --- 6. TABEL HASIL (BAGIAN B) ---
            doc.setFont("helvetica", "bold");
            doc.text("B. RINCIAN PEROLEHAN SUARA KANDIDAT", 14, currentY);
            
            const tableData = stats.kandidatChartData.map((k, index) => [
                k.nama === 'Abstain' ? '-' : index + 1,
                k.nama,
                `${k.suara} Suara`,
                `${k.persentase.toFixed(1)} %`
            ]);

            autoTable(doc, {
                startY: currentY + 4,
                head: [['No.', 'Nama Kandidat / Pilihan', 'Perolehan Suara', 'Persentase']],
                body: tableData,
                theme: 'grid',
                headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold', halign: 'center' }, // Deep Blue Institusi
                styles: { font: 'helvetica', fontSize: 10 },
                columnStyles: {
                    0: { halign: 'center', cellWidth: 15 },
                    2: { halign: 'center', cellWidth: 40 },
                    3: { halign: 'center', cellWidth: 30 }
                }
            });

            currentY = doc.lastAutoTable.finalY + 12;

            // Pengecekan sisa halaman untuk Pengesahan
            if (currentY > 160) { doc.addPage(); currentY = 20; }

            // --- 7. PARAGRAF PENUTUP & PENGESAHAN ---
            doc.setFont("helvetica", "bold");
            doc.text("C. PENGESAHAN HASIL PEMILIHAN", 14, currentY);
            currentY += 6;
            
            doc.setFont("helvetica", "normal");
            const paragrafPenutup = `Seluruh proses pemungutan hingga penghitungan suara berjalan dengan lancar, aman, dan transparan melalui protokol enkripsi E-Voting. Dengan ditandatanganinya Berita Acara ini secara sadar tanpa paksaan, seluruh saksi dan panitia menyatakan Menerima serta Mengesahkan hasil pemilihan ini tanpa adanya keberatan atau kecurangan.`;
            const splitPenutup = doc.splitTextToSize(paragrafPenutup, 180);
            doc.text(splitPenutup, 14, currentY);
            
            currentY += (splitPenutup.length * 5) + 16;

            // --- 8. TANDA TANGAN GRID (DINAMIS) ---
            doc.setFont("helvetica", "bold");
            doc.text("Panitia Pelaksana (KPU),", 45, currentY, { align: "center" });
            doc.text("Pengawas Pemilu (MPM),", 165, currentY, { align: "center" });
            
            currentY += 25;
            doc.setFont("helvetica", "normal");
            doc.text("(.........................................)", 45, currentY, { align: "center" });
            doc.text("(.........................................)", 165, currentY, { align: "center" });

            currentY += 15;
            doc.setFont("helvetica", "bold");
            doc.text("Saksi-Saksi Pasangan Calon:", 105, currentY, { align: "center" });
            doc.setFont("helvetica", "normal");
            currentY += 15;

            // Grid Saksi (2 Saksi per Baris)
            const kandidatAsli = stats.kandidatChartData.filter(k => k.nama !== 'Abstain');
            
            for (let i = 0; i < kandidatAsli.length; i += 2) {
                // Jika halaman tidak cukup, buat halaman baru khusus saksi
                if (currentY > 260) { doc.addPage(); currentY = 30; }

                // Saksi Kiri (Paslon Ganjil)
                doc.text(`Saksi Paslon No. ${i + 1}`, 45, currentY, { align: "center" });
                doc.text("(.........................................)", 45, currentY + 22, { align: "center" });
                doc.setFontSize(8);
                doc.text(kandidatAsli[i].nama, 45, currentY + 28, { align: "center", maxWidth: 65 });
                doc.setFontSize(10);

                // Saksi Kanan (Paslon Genap, jika ada)
                if (i + 1 < kandidatAsli.length) {
                    doc.text(`Saksi Paslon No. ${i + 2}`, 165, currentY, { align: "center" });
                    doc.text("(.........................................)", 165, currentY + 22, { align: "center" });
                    doc.setFontSize(8);
                    doc.text(kandidatAsli[i+1].nama, 165, currentY + 28, { align: "center", maxWidth: 65 });
                    doc.setFontSize(10);
                }
                currentY += 45;
            }

            // --- 9. HALAMAN LAMPIRAN (DEMOGRAFI) ---
            doc.addPage();
            
            if (imgBase64) { doc.addImage(imgBase64, 'PNG', 14, 10, 16, 16); }
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text("LAMPIRAN BERITA ACARA", 105, 18, { align: "center" });
            doc.setFontSize(10);
            doc.text("Rincian Demografi Pemilih Aktif", 105, 23, { align: "center" });
            doc.setLineWidth(0.5); doc.line(14, 28, 196, 28);

            // Tabel Demografi 1: Prodi
            doc.text("1. Partisipasi Berdasarkan Program Studi", 14, 38);
            const prodiTableData = stats.prodiChartData.map((p, index) => [ index + 1, p.name, `${p.value} Mahasiswa` ]);
            autoTable(doc, {
                startY: 42,
                head: [['No.', 'Program Studi', 'Jumlah Pemilih Aktif']],
                body: prodiTableData,
                theme: 'striped',
                headStyles: { fillColor: [71, 85, 105] }, // Slate Gray
                styles: { font: 'helvetica', fontSize: 9 }
            });

            // Tabel Demografi 2: Angkatan
            let finalYLampiran = doc.lastAutoTable.finalY + 12;
            doc.text("2. Partisipasi Berdasarkan Angkatan", 14, finalYLampiran);
            const angkatanTableData = stats.angkatanChartData.map((a, index) => [ index + 1, `Angkatan ${a.name}`, `${a.jumlah} Mahasiswa` ]);
            autoTable(doc, {
                startY: finalYLampiran + 4,
                head: [['No.', 'Tahun Angkatan', 'Jumlah Pemilih Aktif']],
                body: angkatanTableData,
                theme: 'striped',
                headStyles: { fillColor: [71, 85, 105] },
                styles: { font: 'helvetica', fontSize: 9 }
            });

            // --- 10. EKSEKUSI DOWNLOAD ---
            const fileName = `Berita_Acara_Resmi_${event.namaEvent.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
            doc.save(fileName);
            
        } catch (error) {
            console.error("Gagal cetak PDF:", error);
            notify("Sistem gagal menghasilkan dokumen PDF. Pastikan koneksi stabil.");
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    return (
        <div className="ringkasan-page-wrapper">
            <header className="page-header">
                <div>
                    <h1 className="page-title">Pusat Kendali Pemilihan</h1>
                    <p className="page-subtitle">Monitoring integritas suara dan operasional bilik secara langsung.</p>
                </div>
                <div className="header-actions">
                    <Link to={`/admin/hasil-pemilihan/${eventId}`} className="btn btn-secondary"><Eye size={16} /> Pratinjau Publik</Link>
                    <button className="btn btn-primary" onClick={handleExportPDF} disabled={isGeneratingPDF}>
                        {isGeneratingPDF ? <span className="loader-spin"></span> : <Download size={16} />} Unduh Berita Acara
                    </button>
                </div>
            </header>

            {/* --- HERO INSIGHTS (PROGRESS BAR + TARGET) --- */}
            <div className="hero-insights">
                <div className="turnout-box">
                    <div className="turnout-content">
                        <h3>Indikator Partisipasi (Turnout)</h3>
                        <div className="turnout-bar-container">
                            <div className="turnout-bar-bg"><div className="turnout-bar-fill" style={{width: `${stats.partisipasi}%`}}></div></div>
                            <div className="turnout-text">
                                <span className="percent">{stats.partisipasi}%</span>
                                <span className="detail"><strong>{stats.sudahMemilih}</strong> dari <strong>{stats.totalPemilih}</strong> DPT Tervalidasi</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="quick-stats-row">
                    {stats.leadingCandidate && (
                        <div className="insight-pill">
                            <div className="pill-icon win"><Trophy size={20}/></div>
                            <div><span>Dominasi Sementara</span><strong>{showResults ? stats.leadingCandidate.nama : '•••••• (hasil dikunci)'}</strong></div>
                        </div>
                    )}
                    {stats.rawanGolput && (
                        <div className="insight-pill warning-pill">
                            <div className="pill-icon alert"><AlertTriangle size={20}/></div>
                            <div>
                                <span>Fokus Mobilisasi</span>
                                <strong>{stats.rawanGolput.prodi}</strong>
                                <small>{stats.rawanGolput.belumMilih} pemilih belum memilih ({(100 - stats.rawanGolput.percent).toFixed(0)}%)</small>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            <div className="two-column-grid">
                {/* KOLOM KIRI: MONITOR KIOSK & STATISTIK */}
                <div className="column-left">
                    {event.isOfflineMode && (
                        <div className="monitor-kiosk-section">
                            <div className="section-header-dark">
                                <h3 className="section-title"><MonitorPlay size={18}/> Status Bilik Kiosk TPS</h3>
                                <span className="live-indicator"><span className="pulse-dot"></span> PEMANTAUAN AKTIF</span>
                            </div>
                            <div className="kiosk-grid">
                                {[...Array(event.jumlahBilik || 1)].map((_, i) => {
                                    const boothNumber = i + 1;
                                    const activeUser = activeKiosks.find(k => k.booth === boothNumber);
                                    
                                    return (
                                        <div key={boothNumber} className={`kiosk-card ${activeUser ? 'occupied' : 'empty'}`}>
                                            <div className="kiosk-header">
                                                <span className="kiosk-id">Bilik {boothNumber}</span>
                                                {activeUser && (
                                                    <button onClick={() => handleRevokeToken(activeUser.id, activeUser.voterName)} className="btn-kiosk-cancel" title="Terminasi Sesi">
                                                        <XSquare size={16}/>
                                                    </button>
                                                )}
                                            </div>
                                            {activeUser ? (
                                                <div className="kiosk-body">
                                                    <p className="kiosk-voter">{activeUser.voterName}</p>
                                                    <p className="kiosk-token">Token: <strong>{activeUser.token}</strong></p>
                                                    <div className="status-in-progress"><CheckCircle2 size={12}/> Proses Pemilihan</div>
                                                </div>
                                            ) : (
                                                <div className="kiosk-body empty-body"><p>Bilik Kosong</p></div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="stats-grid">
                        <StatCard icon={<Users size={24} />} title="Jumlah Paslon" value={stats.totalKandidat} color="#1e3a8a" />
                        <StatCard icon={<Activity size={24} />} title="Validasi Suara Masuk" value={stats.sudahMemilih} color="#10b981" />
                    </div>
                </div>

                {/* KOLOM KANAN: TERMINAL LOG KEAMANAN */}
                <div className="column-right">
                    <div className="terminal-card">
                        <div className="terminal-header">
                            <Terminal size={16} color="#10b981"/> 
                            <span>Aktivitas Pemilihan (Real-time)</span>
                        </div>
                        <div className="terminal-body">
                            {auditLines.length > 0 ? auditLines.map((l, i) => (
                                <div key={i} className="terminal-line">
                                    <span className="t-time">[{l.t.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit'})}]</span>
                                    <span className="t-user">{l.who}</span>:
                                    <span className="t-action">{l.text}</span>
                                </div>
                            )) : (
                                <div className="terminal-line text-muted">Menunggu aktivitas sistem...</div>
                            )}
                            <div className="terminal-line cursor-blink">_</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- GRAFIK TREN WAKTU (LINE CHART) --- */}
            <div className="card" style={{marginBottom: '24px'}}>
                <div className="card-header-flex">
                    <h3 className="card-title"><TrendingUp size={18} /> Trafik Perolehan Suara Berdasarkan Waktu</h3>
                </div>
                {stats.timelineData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={stats.timelineData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)"/>
                            <XAxis dataKey="time" tick={{fill: 'var(--color-text-light)', fontSize: 12}} axisLine={false} tickLine={false} />
                            <YAxis allowDecimals={false} tick={{fill: 'var(--color-text-light)', fontSize: 12}} axisLine={false} tickLine={false} />
                            <RechartsTooltip cursor={{stroke: 'var(--color-border)', strokeWidth: 2}} contentStyle={{borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)'}} />
                            <Line type="monotone" dataKey="suaraMasuk" stroke="var(--color-primary)" strokeWidth={3} dot={{r: 4, fill: 'var(--color-primary)', strokeWidth: 2, stroke: 'white'}} activeDot={{r: 6}} name="Suara / 10 Menit" />
                        </LineChart>
                    </ResponsiveContainer>
                ) : <EmptyState icon={<TrendingUp size={48} />} message="Grafik tren akan dikalkulasi setelah ada suara yang divalidasi." />}
            </div>

            {/* --- GRAFIK KANDIDAT & DEMOGRAFI --- */}
            <div className="charts-grid">
                <div className="card card-span-full">
                    <div className="card-header-flex">
                        <h3 className="card-title"><BarChart2 size={18} /> Rekapitulasi Suara Berjalan</h3>
                        <button onClick={() => setShowResults(!showResults)} className="btn btn-secondary btn-small" title={showResults ? "Sembunyikan" : "Tampilkan"}>{showResults ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    </div>

                    {showResults ? (
                        stats.kandidatChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={320}>
                                <BarChart data={stats.kandidatChartData} margin={{ top: 25, right: 20, left: -10, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)"/>
                                    <XAxis dataKey="nama" tick={{fill: 'var(--color-text-medium)', fontSize: 12, fontWeight: 600}} axisLine={false} tickLine={false} />
                                    <YAxis allowDecimals={false} tick={{fill: 'var(--color-text-light)', fontSize: 12}} axisLine={false} tickLine={false} />
                                    <RechartsTooltip cursor={{fill: 'var(--color-bg-body)'}} formatter={(value, name, props) => [`${value} Suara (${props.payload.persentase.toFixed(1)}%)`, name]} contentStyle={{borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)'}} />
                                    <Bar dataKey="suara" fill="var(--color-primary)" radius={[6, 6, 0, 0]} barSize={60} name="Akumulasi Suara">
                                        <LabelList dataKey="persentase" position="top" formatter={(value) => `${value.toFixed(1)}%`} style={{ fill: 'var(--color-text-dark)', fontSize: '0.9rem', fontWeight: '800' }} />
                                        {stats.kandidatChartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.nama === 'Abstain' ? '#94a3b8' : (index === 0 ? 'var(--color-primary-dark)' : 'var(--color-primary)')} />))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : <EmptyState icon={<BarChart2 size={48} />} message="Data rekapitulasi belum tersedia" />
                    ) : (
                        <div className="hidden-results-placeholder">
                            <div className="icon-wrap"><EyeOff size={36} color="var(--color-text-light)" /></div>
                            <h4>Visibilitas Hasil Dikunci</h4>
                            <p>Buka gembok untuk memantau pergerakan suara secara aktual.</p>
                            <button onClick={() => setShowResults(true)} className="btn btn-primary"><Eye size={16} /> Buka Kunci</button>
                        </div>
                    )}
                </div>

                <div className="card">
                    <h3 className="card-title"><PieChartIcon size={18} /> Demografi Program Studi</h3>
                    {stats.prodiChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie data={stats.prodiChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} label paddingAngle={2}>
                                    {stats.prodiChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={PRODI_COLORS[entry.name] || '#64748b'} />)}
                                </Pie>
                                <RechartsTooltip contentStyle={{borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)'}}/>
                                <Legend verticalAlign="bottom" iconType="circle" />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : <EmptyState icon={<PieChartIcon size={48} />} message="Grafik distribusi prodi kosong" />}
                </div>

                <div className="card">
                    <h3 className="card-title"><UsersIcon size={18} /> Distribusi Angkatan</h3>
                    {stats.angkatanChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={stats.angkatanChartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)"/>
                                <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{fill: 'var(--color-text-light)'}}/>
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: 'var(--color-text-dark)', fontWeight: 700}}/>
                                <RechartsTooltip cursor={{fill: 'var(--color-bg-body)'}} contentStyle={{borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)'}}/>
                                <Bar dataKey="jumlah" radius={[0, 4, 4, 0]} barSize={28} name="DPT Menggunakan Hak Suara">
                                    <LabelList dataKey="jumlah" position="right" style={{fill: 'var(--color-text-medium)', fontWeight: 700}}/>
                                    {stats.angkatanChartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={ANGKATAN_COLORS[index % ANGKATAN_COLORS.length]} />))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : <EmptyState icon={<UsersIcon size={48} />} message="Grafik distribusi angkatan kosong" />}
                </div>
            </div>
            <PanitiaLokasiPemilih event={event} />
            <div style={{height: '60px', width: '100%'}}></div>
        </div>
    );
};


export default PanitiaRingkasan;