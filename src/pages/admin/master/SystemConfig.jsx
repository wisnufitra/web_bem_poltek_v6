import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/firebaseConfig';
import { doc, getDoc, setDoc, collection, query, where, getCountFromServer, getDocs, writeBatch } from 'firebase/firestore';
import {
  Save,
  Calendar,
  Lock,
  AlertTriangle,
  Settings,
  Loader2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../../layouts/AdminLayout';
import { notify, confirmAsync } from '../../../utils/notify';
import InlineCss from '../../../components/common/InlineCss';
import { periodeDariTanggal, periodeValid, periodeBerikutnya } from '../../../utils/periode';
import { logActivity } from '../../../utils/logActivity';
import { rencanaPergantianPeriode } from '../../../utils/jabatan';

// Saklar. Di luar SystemConfig supaya tidak dipasang ulang (dan kehilangan fokus keyboard) tiap kali status berubah.
const ToggleSwitch = ({ label, value, onChange, danger = false }) => (
    <div style={styles.toggleRow}>
        <div>
            <div style={styles.toggleLabel}>{label}</div>
            <div style={styles.toggleDesc}>
                {value ? 'Status: AKTIF (Diizinkan)' : 'Status: NON-AKTIF (Dikunci)'}
            </div>
        </div>
        <button
            type="button"
            role="switch"
            aria-checked={!!value}
            aria-label={label}
            onClick={() => onChange(!value)}
            style={{
                ...styles.toggleBtn,
                background: value ? (danger ? '#ef4444' : '#10b981') : '#cbd5e1',
                justifyContent: value ? 'flex-end' : 'flex-start'
            }}
        >
            <div style={styles.toggleKnob}></div>
        </button>
    </div>
);

// '' atau kosong dianggap tidak valid (bukan 0), supaya isian yang dikosongkan tidak tersimpan diam-diam sebagai 0 atau NaN
const toDays = (v) => (v === '' || v == null ? NaN : Number(v));

const SystemConfig = () => {
    const navigate = useNavigate();
    const { profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // State Config
    const [config, setConfig] = useState({
        activePeriod: periodeDariTanggal(),
        rktDeadline: '',
        proposalLeadTime: 14, // hari minimal upload sebelum hari-H
        reportingGracePeriod: 7, // hari batas upload LPJ setelah selesai
        allowRktSubmission: true,
        allowProgramInput: false,
        isSystemMaintenance: false
    });

    // Periode yang tersimpan di server (pembanding untuk mendeteksi pergantian periode saat menyimpan)
    const [periodeTersimpan, setPeriodeTersimpan] = useState('');

    // 1. Load Config saat ini
    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'system_config');
                const docSnap = await getDoc(docRef);
                
                if (docSnap.exists()) {
                    setConfig(prev => ({ ...prev, ...docSnap.data() }));
                    setPeriodeTersimpan(String(docSnap.data().activePeriod || '').trim());
                } else {
                    // Jika belum ada, buat default (First run initialization)
                    const defaultConfig = {
                        activePeriod: periodeDariTanggal(),
                        rktDeadline: '',
                        allowRktSubmission: true,
                        allowProgramInput: false,
                        isSystemMaintenance: false
                    };
                    await setDoc(docRef, defaultConfig);
                    setConfig(defaultConfig);
                    setPeriodeTersimpan(defaultConfig.activePeriod);
                }
            } catch (error) {
                console.error("Gagal load config:", error);
                notify("Gagal memuat pengaturan sistem.", "error");
            } finally {
                setLoading(false);
            }
        };
        fetchConfig();
    }, []);

    // Rencana arsip jabatan: pengurus (role_global 'admin') yang jabatannya BUKAN periode `periode` dipindah ke riwayat dan, bila
    // tidak punya jabatan lain, kembali menjadi mahasiswa. Tanpa Cloud Functions, jadi dijalankan di sini oleh Master.
    const hitungRencanaArsip = async (periode) => {
        const snap = await getDocs(query(collection(db, 'users'), where('role_global', '==', 'admin')));
        const pengguna = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const rencana = rencanaPergantianPeriode(pengguna, periode, new Date().toISOString());
        const punyaPeriodeBaru = pengguna.filter(u => (u.assignments || []).some(a => a && String(a.period || '').trim() === periode)).length;
        return { rencana, punyaPeriodeBaru, jabatan: rencana.reduce((n, r) => n + r.diarsipkan, 0), jadiMahasiswa: rencana.filter(r => r.jadiMahasiswa).length };
    };
    const terapkanArsip = async (rencana) => {
        for (let i = 0; i < rencana.length; i += 400) {
            const batch = writeBatch(db);
            rencana.slice(i, i + 400).forEach(r => batch.update(doc(db, 'users', r.uid), r.update));
            await batch.commit();
        }
    };
    const handleArsipSekarang = async () => {
        if (!isMaster) return;
        const period = String(periodeTersimpan || config.activePeriod || '').trim();
        if (!periodeValid(period)) return notify('Periode aktif belum valid.', 'error');
        setSaving(true);
        try {
            const r = await hitungRencanaArsip(period);
            if (r.rencana.length === 0) return notify(`Tidak ada jabatan di luar periode ${period} yang perlu diarsipkan.`, 'success');
            if (!await confirmAsync(`Arsipkan ${r.jabatan} jabatan lama milik ${r.rencana.length} pengguna? ${r.jadiMahasiswa} di antaranya tidak punya jabatan periode ${period} dan akan kembali menjadi mahasiswa. Jabatan tetap tercatat di riwayat profil mereka.`, { danger: true, confirmLabel: 'Ya, Arsipkan' })) return;
            await terapkanArsip(r.rencana);
            logActivity(`Mengarsipkan ${r.jabatan} jabatan di luar periode ${period} (${r.rencana.length} pengguna)`);
            notify(`${r.jabatan} jabatan diarsipkan ke riwayat.`, 'success');
        } catch (e) { console.error(e); notify('Gagal mengarsipkan jabatan: ' + e.message, 'error'); } finally { setSaving(false); }
    };

    // 2. Handle Save
    const handleSave = async () => {
        if (!isMaster) {
            notify("Hanya Master yang dapat mengubah konfigurasi sistem — pengaturan ini mengunci seluruh situs.");
            return;
        }

        // Validasi dulu: periode berformat 2025/2026 (tahun kedua = tahun pertama + 1), hari berupa bilangan bulat 0-365
        const period = String(config.activePeriod || '').trim();
        if (!periodeValid(period)) return notify(`Periode akademik harus berformat ${periodeDariTanggal()} (tahun kedua = tahun pertama + 1).`, "error");
        const lead = toDays(config.proposalLeadTime);
        const grace = toDays(config.reportingGracePeriod);
        if (!Number.isInteger(lead) || lead < 0 || lead > 365) return notify("Minimal upload proposal harus bilangan bulat 0 sampai 365 hari.", "error");
        if (!Number.isInteger(grace) || grace < 0 || grace > 365) return notify("Batas hari upload LPJ harus bilangan bulat 0 sampai 365 hari.", "error");
        const payload = { ...config, activePeriod: period, proposalLeadTime: lead, reportingGracePeriod: grace };

        // Pergantian periode memengaruhi seluruh modul sekaligus: minta konfirmasi dengan ringkasan antrean periode lama.
        const gantiPeriode = !!periodeTersimpan && period !== periodeTersimpan;
        let arsip = { rencana: [] };
        if (gantiPeriode) {
            let ringkas = '';
            try {
                const hitung = async (koleksi, ...syarat) => (await getCountFromServer(query(collection(db, koleksi), ...syarat))).data().count;
                const [rkt, proposal] = await Promise.all([
                    hitung('rkt_submissions', where('periode', '==', periodeTersimpan), where('status', '==', 'PENDING_REVIEW')),
                    hitung('activity_proposals', where('periode', '==', periodeTersimpan), where('status', '==', 'WAITING_KM')),
                ]);
                ringkas = `\n\nMasih menunggu keputusan di periode ${periodeTersimpan}: ${rkt} RKT dan ${proposal} proposal kegiatan. Setelah periode diganti, item itu tidak muncul lagi di antrean kerja (RKT lama masih bisa dibuka lewat pilihan periode).`;
            } catch (e) { console.warn('Ringkasan antrean periode lama tidak dapat dimuat:', e); }
            try {
                arsip = await hitungRencanaArsip(period);
            } catch (e) {
                console.error(e);
                return notify('Tidak dapat membaca daftar pengurus untuk menyusun arsip jabatan. Periode belum diganti; coba lagi.', 'error');
            }
            const ringkasJabatan = `\n\nJabatan: ${arsip.jabatan} jabatan lama milik ${arsip.rencana.length} pengguna akan DIARSIPKAN otomatis ke riwayat profil mereka; ${arsip.jadiMahasiswa} pengguna yang tidak punya jabatan periode ${period} kembali menjadi mahasiswa. ${arsip.punyaPeriodeBaru} pengguna sudah punya jabatan periode ${period}.`;
            const lanjut = await confirmAsync(
                `Ganti periode aktif dari ${periodeTersimpan} ke ${period}?${ringkas}${ringkasJabatan}\n\nSemua halaman kerja (RKT, program kerja, proposal, surat, voting) langsung memakai periode baru. Struktur kabinet publik dan pemilihan TIDAK ikut berganti otomatis — lihat panduan "Alur Pergantian Periode" di docs. Lanjutkan?`,
                { danger: true, confirmLabel: 'Ya, Ganti Periode' }
            );
            if (!lanjut) return;
            if (arsip.punyaPeriodeBaru === 0 && arsip.rencana.length > 0) {
                const yakin = await confirmAsync(
                    `PERINGATAN: belum ada satu pun pengguna yang memegang jabatan periode ${period}. Jika dilanjutkan, semua pengurus lama kehilangan akses dan hanya Master yang bisa masuk panel admin sampai jabatan baru diberikan di Manajemen Pengguna. Sebaiknya beri jabatan periode ${period} lebih dulu. Tetap ganti sekarang?`,
                    { danger: true, confirmLabel: 'Tetap Ganti' }
                );
                if (!yakin) return;
            }
        }

        if (payload.isSystemMaintenance) {
            const confirmed = await confirmAsync(
                "Anda akan mengaktifkan MODE MAINTENANCE. Seluruh pengguna non-Master akan logout otomatis dan tidak bisa mengakses situs sampai mode ini dimatikan lagi. Lanjutkan?",
                { danger: true, confirmLabel: 'Ya, Aktifkan' }
            );
            if (!confirmed) return;
        }

        setSaving(true);
        try {
            const docRef = doc(db, 'master_metadata', 'system_config');
            await setDoc(docRef, payload, { merge: true }); // Overwrite/Merge
            setConfig(payload);
            if (gantiPeriode) {
                logActivity(`Mengganti periode aktif dari ${periodeTersimpan} ke ${period}`);
                setPeriodeTersimpan(period);
                if (arsip.rencana.length > 0) {
                    try {
                        await terapkanArsip(arsip.rencana);
                        logActivity(`Mengarsipkan ${arsip.jabatan} jabatan periode lama (${arsip.rencana.length} pengguna) saat pergantian ke ${period}`);
                    } catch (e) {
                        console.error(e);
                        notify('Periode berhasil diganti, tetapi pengarsipan jabatan lama gagal. Jabatan lama sudah tidak dipakai di panel; tekan "Arsipkan jabatan lama" untuk mengulang.', 'error');
                        return;
                    }
                }
            }
            notify("Pengaturan sistem berhasil disimpan!", "success");
        } catch (error) {
            console.error(error);
            notify("Gagal menyimpan: " + error.message, "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div style={{padding:40, textAlign:'center'}}><Loader2 className="spin"/> Memuat Pengaturan...</div>;

    if (!isMaster) return (
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
            <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
            <p style={{color:'#64748b'}}>Hanya Master yang dapat mengubah konfigurasi sistem — pengaturan ini mengunci seluruh situs.</p>
            <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
        </div>
    );

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h1 style={styles.title}><Settings size={28}/> Konfigurasi Sistem Utama</h1>
                <p style={styles.subtitle}>Pusat kendali operasional portal BEM Poltek Nuklir</p>
            </div>

            <div style={styles.grid}>
                {/* KOLOM KIRI: PERIODE & WAKTU */}
                <div style={styles.card}>
                    <div style={styles.cardHeader}>
                        <Calendar size={20} color="#3b82f6"/>
                        <h3>Periode & Waktu</h3>
                    </div>
                    <div style={styles.cardBody}>
                        <div style={styles.formGroup}>
                            <label htmlFor="sc-period" style={styles.label}>Periode Akademik Aktif</label>
                            <input maxLength={300} 
                                type="text" 
                                id="sc-period"
                                value={config.activePeriod}
                                onChange={(e) => setConfig({...config, activePeriod: e.target.value})}
                                style={styles.input}
                                placeholder={`Contoh: ${periodeDariTanggal()}`}
                            />
                            <small style={styles.helper}>
                                Ubah saat pergantian kepengurusan. Data setiap periode tetap tersimpan dengan labelnya sendiri; halaman kerja hanya menampilkan periode aktif.
                                {periodeValid(config.activePeriod) && config.activePeriod.trim() === periodeTersimpan && <> Periode berikutnya: <button type="button" onClick={() => setConfig({...config, activePeriod: periodeBerikutnya(periodeTersimpan)})} style={{background:'none',border:'none',color:'#2563eb',cursor:'pointer',padding:0,font:'inherit',textDecoration:'underline'}}>{periodeBerikutnya(periodeTersimpan)}</button>.</>}
                            </small>
                            <button type="button" onClick={handleArsipSekarang} disabled={saving} style={{marginTop:8, padding:'6px 12px', borderRadius:8, border:'1px solid #cbd5e1', background:'#fff', cursor:'pointer', fontSize:'0.82rem'}}>Arsipkan jabatan lama sekarang</button>
                        </div>

                        <div style={styles.formGroup}>
                            <label htmlFor="sc-lead" style={styles.label}>Minimal Upload Proposal (Hari Sebelum Kegiatan)</label>
                            <div style={{display:'flex', alignItems:'center', gap: 10}}>
                                <input 
                                    type="number" 
                                    style={{...styles.input, width: 80}} 
                                    id="sc-lead" min={0} max={365}
                                    value={config.proposalLeadTime ?? ''}
                                    onChange={(e) => setConfig({...config, proposalLeadTime: e.target.value === '' ? '' : parseInt(e.target.value, 10)})}
                                />
                                <span>Hari</span>
                            </div>
                        </div>

                        <div style={styles.formGroup}>
                            <label htmlFor="sc-grace" style={styles.label}>Batas Hari Upload LPJ (Setelah Hari-H)</label>
                            <div style={{display:'flex', alignItems:'center', gap: 10}}>
                                <input 
                                    type="number" 
                                    style={{...styles.input, width: 80}} 
                                    id="sc-grace" min={0} max={365}
                                    value={config.reportingGracePeriod ?? ''}
                                    onChange={(e) => setConfig({...config, reportingGracePeriod: e.target.value === '' ? '' : parseInt(e.target.value, 10)})}
                                />
                                <span>Hari</span>
                            </div>
                            <small style={styles.helper}>Ormawa diharapkan lapor sebelum X hari setelah kegiatan berakhir.</small>
                        </div>

                        <div style={styles.formGroup}>
                            <label htmlFor="sc-rkt" style={styles.label}>Batas Akhir Upload RKT</label>
                            <input 
                                type="date" 
                                id="sc-rkt"
                                value={config.rktDeadline || ''}
                                onChange={(e) => setConfig({...config, rktDeadline: e.target.value})}
                                style={styles.input}
                            />
                            <small style={styles.helper}>Setelah tanggal ini, tombol upload RKT di sisi ormawa akan hilang.</small>
                        </div>
                    </div>
                </div>

                {/* KOLOM KANAN: AKSES & KUNCI */}
                <div style={styles.card}>
                    <div style={styles.cardHeader}>
                        <Lock size={20} color="#f59e0b"/>
                        <h3>Kontrol Akses Global</h3>
                    </div>
                    <div style={styles.cardBody}>
                        <ToggleSwitch 
                            label="Izinkan Pengajuan RKT Baru" 
                            value={config.allowRktSubmission}
                            onChange={(val) => setConfig({...config, allowRktSubmission: val})}
                        />
                        
                        <ToggleSwitch 
                            label="Izinkan Input Program Kerja (Proker)" 
                            value={config.allowProgramInput}
                            onChange={(val) => setConfig({...config, allowProgramInput: val})}
                        />

                        <div style={styles.divider}></div>

                        <div style={{background: '#fef2f2', padding: 16, borderRadius: 8, border: '1px solid #fecaca'}}>
                            <div style={{display:'flex', gap: 10, alignItems:'center', marginBottom: 10, color: '#b91c1c'}}>
                                <AlertTriangle size={20}/>
                                <strong>Mode Maintenance (Darurat)</strong>
                            </div>
                            <ToggleSwitch 
                                label="Kunci Seluruh Sistem" 
                                value={config.isSystemMaintenance}
                                onChange={(val) => setConfig({...config, isSystemMaintenance: val})}
                                danger={true}
                            />
                            <small style={{color:'#b91c1c', display:'block', marginTop: 8}}>
                                Jika diaktifkan, hanya Master Admin yang bisa login. User lain akan ditolak masuk.
                            </small>
                        </div>
                    </div>
                </div>
            </div>

            <div style={styles.footer}>
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    style={{ ...styles.saveBtn, opacity: saving ? 0.7 : 1, cursor: saving ? 'not-allowed' : 'pointer' }}
                >
                    {saving ? <Loader2 className="spin" size={20}/> : <Save size={20}/>}
                    {saving ? 'Menyimpan Perubahan...' : 'Simpan Konfigurasi'}
                </button>
            </div>

            <InlineCss css={`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `} />
        </div>
    );
};

const styles = {
    container: { fontFamily: 'Inter, sans-serif', padding: 'clamp(12px, 4vw, 32px)', maxWidth: 1000, margin: '0 auto', color: '#1e293b' },
    header: { marginBottom: 32, textAlign: 'center' },
    title: { fontSize: 'clamp(1.4rem, 5vw, 2rem)', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' },
    subtitle: { color: '#64748b', fontSize: '1.1rem', marginTop: 8 },
    
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(400px, 100%), 1fr))', gap: 24 },
    
    card: { background: 'white', borderRadius: 16, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', overflow: 'hidden' },
    cardHeader: { padding: '20px 24px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', gap: 12, alignItems: 'center' },
    cardBody: { padding: 'clamp(14px, 4vw, 24px)' },
    
    formGroup: { marginBottom: 20 },
    label: { display: 'block', fontWeight: 600, marginBottom: 8, color: '#334155' },
    input: { width: '100%', padding: '12px', borderRadius: 8, border: '1px solid #cbd5e0', fontSize: '1rem', boxSizing: 'border-box' },
    helper: { display: 'block', marginTop: 6, fontSize: '0.85rem', color: '#64748b', lineHeight: 1.4 },
    
    toggleRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12 },
    toggleLabel: { fontWeight: 600, fontSize: '0.95rem' },
    toggleDesc: { fontSize: '0.8rem', color: '#64748b' },
    toggleBtn: { flexShrink: 0, width: 56, height: 30, borderRadius: 15, border: 'none', padding: 4, cursor: 'pointer', display: 'flex', transition: 'background 0.3s' },
    toggleKnob: { width: 22, height: 22, background: 'white', borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' },
    
    divider: { height: 1, background: '#e2e8f0', margin: '24px 0' },
    
    footer: { marginTop: 32, display: 'flex', justifyContent: 'center' },
    saveBtn: { background: '#2563eb', color: 'white', border: 'none', padding: '14px 40px', borderRadius: 12, fontSize: '1rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 10px 20px -5px rgba(37, 99, 235, 0.3)', transition: 'transform 0.1s' }
};

export default SystemConfig;