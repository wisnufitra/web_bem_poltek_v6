import React, { useState, useEffect } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, getDoc, setDoc, deleteField } from 'firebase/firestore';
import {
  Save,
  Key,
  Building2,
  ShieldCheck,
  Loader2,
  MessageCircle,
  AlertCircle,
  Users,
  BookOpen,
  Landmark,
  Briefcase,
  FileText,
  Tag,
  AlertTriangle,
  Mailbox,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import InlineCss from '../../components/common/InlineCss';
import { cssStyles } from './WhatsappConfig.styles';
import { Toast } from '../../components/common/Toast';
const WhatsappConfig = () => {
    const navigate = useNavigate();
    const { profil } = useAdmin();
    const isMaster = profil?.role_global === 'master';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [organizations, setOrganizations] = useState([]);

    // UI State
    const [activeTab, setActiveTab] = useState('ROUTING');

    // Tahap 0 keamanan (2026-10-17): token Fonnte TIDAK lagi disimpan di Firestore -- ia hidup di Script
    // Properties Apps Script (gas/Gateway.gs). Kalau dokumen lama masih menyimpan `fonnte_token`,
    // field itu dibuang dari state dan DIHAPUS dari Firestore saat Simpan.
    const [hasLegacyToken, setHasLegacyToken] = useState(false);

    const [config, setConfig] = useState({
        gas_webhook_url: '',
        wa_dagri: '',
        wa_sekjen: '',
        wa_kemenkeu: '',
        wa_banggar: '',
        dagri_mapping: {},
        sekjen_mapping: {},
        kemenkeu_mapping: {},
        banggar_mapping: {},
        sekretaris_mapping: {},
        template_masuk_eksternal: "🔔 *[INFO BEM]*\nProposal {nama_proker} dari {nama_org} telah masuk tahap Eksternal.\n\nMohon kepada seluruh Verifikator untuk segera meninjau di:\n{link_portal}",
        template_revisi: "⚠️ *[REVISI PROPOSAL]*\nProposal {nama_proker} Anda dikembalikan oleh {reviewer}.\n\n*Catatan:* _{catatan}_\n\nHarap segera perbaiki di:\n{link_portal}",
        template_approved: "✅ *[PROPOSAL SAH]*\nSelamat! Proposal {nama_proker} dari {nama_org} telah *DISETUJUI* oleh seluruh pihak BEM & DPM.\n\nSilakan unduh lembar pengesahan di:\n{link_portal}",
        // TEMPLATE BARU: DISPOSISI
        template_disposisi: "📩 *[DISPOSISI SURAT BARU]*\nAnda mendapatkan disposisi surat baru dari Sekretariat Jenderal BEM untuk {nama_org}.\n\n*Hal Surat:* _{hal_surat}_\n\nHarap segera menindaklanjuti dan cek detail instruksi di:\n{link_portal}"
    });

    const showToast = (msg, type = 'success') => setToast({ msg, type });

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const confRef = doc(db, 'master_metadata', 'whatsapp_config');
                const confSnap = await getDoc(confRef);
                if (confSnap.exists()) {
                    const { fonnte_token, ...rest } = confSnap.data();
                    if (fonnte_token) setHasLegacyToken(true);
                    setConfig(prev => ({ ...prev, ...rest }));
                }

                const orgRef = doc(db, 'master_metadata', 'organization_structure');
                const orgSnap = await getDoc(orgRef);
                if (orgSnap.exists()) {
                    const entities = orgSnap.data().entities || {};
                    const filteredOrgs = Object.values(entities).filter(o => !['master', 'bem_pusat', 'dpm_pusat'].includes(o.id));
                    setOrganizations(filteredOrgs);
                }
            } catch (error) {
                console.error(error);
                showToast("Gagal memuat data", "error");
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);

    const handleChange = (e) => {
        setConfig({ ...config, [e.target.name]: e.target.value });
    };

    const handleMappingChange = (type, orgId, value) => {
        setConfig({ ...config, [type]: { ...config[type], [orgId]: value } });
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (saving) return;
        // Dulu URL gateway hanya diperiksa lewat atribut required, yang tidak berlaku bila tab Template sedang terbuka (isiannya tidak dirender)
        const url = String(config.gas_webhook_url || '').trim();
        if (!/^https:\/\/\S+$/.test(url)) {
            setActiveTab('ROUTING');
            return showToast("URL Gateway wajib diisi dan diawali https://", "error");
        }
        const phoneOk = (v) => !v || /^\+?\d[\d\s-]{7,17}$/.test(String(v).trim());
        const flat = [config.wa_dagri, config.wa_sekjen, config.wa_kemenkeu, config.wa_banggar];
        ['sekretaris_mapping', 'dagri_mapping', 'sekjen_mapping', 'kemenkeu_mapping', 'banggar_mapping'].forEach(k => flat.push(...Object.values(config[k] || {})));
        if (!flat.every(phoneOk)) {
            setActiveTab('ROUTING');
            return showToast("Ada nomor WhatsApp yang formatnya tidak sesuai. Gunakan angka saja, contoh 081234567890.", "error");
        }
        const templates = ['template_masuk_eksternal', 'template_revisi', 'template_approved', 'template_disposisi'];
        if (templates.some(k => !String(config[k] || '').trim())) {
            setActiveTab('TEMPLATE');
            return showToast("Template pesan tidak boleh kosong.", "error");
        }
        setSaving(true);
        try {
            await setDoc(doc(db, 'master_metadata', 'whatsapp_config'), { ...config, gas_webhook_url: url, fonnte_token: deleteField() }, { merge: true });
            setHasLegacyToken(false);
            showToast("Konfigurasi WhatsApp berhasil disimpan!");
        } catch (error) {
            console.error(error);
            showToast("Gagal menyimpan konfigurasi", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div style={{padding: 40, textAlign: 'center'}}><Loader2 className="spin" size={30}/> Memuat Konfigurasi...</div>;

    if (!isMaster) return (
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
            <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
            <p style={{color:'#64748b'}}>Hanya Master yang dapat mengubah konfigurasi WhatsApp Gateway.</p>
            <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
        </div>
    );

    const isApiMissing = !config.gas_webhook_url;

    return (
        <div className="wa-config-container">
            {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
            
            <div className="page-header">
                <div className="header-icon"><MessageCircle size={28} color="#2563eb" /></div>
                <div>
                    <h1 className="page-title">Pengaturan WhatsApp Gateway</h1>
                    <p className="page-subtitle">Kelola API, Rute Notifikasi PIC, dan Template Pesan Otomatis.</p>
                </div>
            </div>

            {/* TAB NAVIGATION */}
            <div className="custom-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={activeTab === 'ROUTING'} className={`tab-btn ${activeTab === 'ROUTING' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('ROUTING'); }}>
                    <ShieldCheck size={18}/> Routing & Kredensial
                    {isApiMissing && <AlertCircle size={14} color="#ef4444" style={{marginLeft: 4}}/>}
                </button>
                <button type="button" role="tab" aria-selected={activeTab === 'TEMPLATE'} className={`tab-btn ${activeTab === 'TEMPLATE' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('TEMPLATE'); }}>
                    <FileText size={18}/> Template Pesan
                </button>
            </div>

            <form onSubmit={handleSave}>
                
                {/* --- TAB 1: ROUTING & API --- */}
                {activeTab === 'ROUTING' && (
                    <div className="config-grid">
                        <div className="left-col">
                            {isApiMissing && (
                                <div className="alert-danger-banner">
                                    <AlertTriangle size={20} style={{flexShrink: 0}}/>
                                    <div>
                                        <strong>Perhatian: Kredensial API Belum Lengkap!</strong>
                                        <p style={{margin: '4px 0 0', fontSize: '0.85rem'}}>Sistem notifikasi otomatis tidak akan berjalan jika URL Gateway masih kosong.</p>
                                    </div>
                                </div>
                            )}

                            <div className="config-card" style={isApiMissing ? {border: '1px solid #fca5a5', boxShadow: '0 0 0 4px #fee2e2'} : {}}>
                                <div className="card-header" style={isApiMissing ? {background: '#fef2f2', color: '#991b1b'} : {}}>
                                    <Key size={18}/> <h3>Gateway Pengiriman WhatsApp</h3>
                                </div>
                                <div className="card-body">
                                    <div className="alert-info">
                                        🔒 Token API Fonnte <strong>tidak lagi disimpan di sini</strong>. Token disimpan aman di
                                        <em> Script Properties</em> Google Apps Script (properti <code>FONNTE_TOKEN</code>, lihat
                                        folder <code>gas/</code>). Halaman ini hanya menyimpan URL gateway, nomor PIC, dan template pesan.
                                    </div>
                                    {hasLegacyToken && (
                                        <div className="alert-danger-banner" style={{marginTop: 12}}>
                                            <AlertTriangle size={20} style={{flexShrink: 0}}/>
                                            <div>
                                                <strong>Token lama masih tersimpan di database.</strong>
                                                <p style={{margin: '4px 0 0', fontSize: '0.85rem'}}>Klik <b>Simpan</b> di bawah untuk menghapusnya, lalu buat ulang (rotasi) token di dashboard Fonnte karena token lama pernah bisa dibaca publik.</p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="input-group">
                                        <label>URL Gateway (Google Apps Script) <span style={{color:'#ef4444'}}>*</span></label>
                                        <input maxLength={500} 
                                            type="url" name="gas_webhook_url" value={config.gas_webhook_url} onChange={handleChange} required
                                            className={!config.gas_webhook_url ? 'input-error' : ''}
                                        />
                                        {!config.gas_webhook_url ? (
                                            <small className="error-text">⚠️ URL Webhook wajib diisi sebagai jembatan pengirim pesan.</small>
                                        ) : (
                                            <small>Paste Web App URL dari skrip Google yang telah di-deploy.</small>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="config-card">
                                <div className="card-header"><ShieldCheck size={18}/> <h3>Koordinator Pusat (Fallback)</h3></div>
                                <div className="card-body">
                                    <div className="alert-info">Akan dihubungi jika PIC spesifik organisasi kosong. Format: <strong>08xxx</strong></div>
                                    <div className="input-group mt-3">
                                        <label>Menteri Dalam Negeri (Dagri)</label>
                                        <input maxLength={20} type="tel" name="wa_dagri" value={config.wa_dagri || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Sekretaris Jenderal BEM</label>
                                        <input maxLength={20} type="tel" name="wa_sekjen" value={config.wa_sekjen || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Menteri Keuangan (Bendahara)</label>
                                        <input maxLength={20} type="tel" name="wa_kemenkeu" value={config.wa_kemenkeu || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Badan Anggaran (Banggar) DPM</label>
                                        <input maxLength={20} type="tel" name="wa_banggar" value={config.wa_banggar || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="right-col">
                            <div className="config-card">
                                <div className="card-header"><Building2 size={18}/> <h3>Mapping PIC Per Organisasi</h3></div>
                                <div className="card-body scrollable-area">
                                    {organizations.map(org => (
                                        <div key={org.id} className="org-mapping-card">
                                            <h4 className="org-title">{org.name}</h4>
                                            <div className="mapping-grid-1">
                                                <div className="input-group-small">
                                                    <label><Users size={12}/> Sekretaris Pengaju</label>
                                                    <input maxLength={20} type="tel" aria-label={`Nomor sekretaris pengaju ${org.name}`} placeholder="08..." value={config.sekretaris_mapping[org.id] || ''} onChange={(e) => handleMappingChange('sekretaris_mapping', org.id, e.target.value)} />
                                                </div>
                                            </div>
                                            <hr className="divider-dashed" />
                                            <div className="mapping-grid-2">
                                                <div className="input-group-small"><label><Briefcase size={12}/> PIC Dagri</label><input maxLength={20} type="tel" aria-label={`Nomor PIC Dagri ${org.name}`} placeholder="08..." value={config.dagri_mapping[org.id] || ''} onChange={(e) => handleMappingChange('dagri_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><BookOpen size={12}/> PIC Sekjen</label><input maxLength={20} type="tel" aria-label={`Nomor PIC Sekjen ${org.name}`} placeholder="08..." value={config.sekjen_mapping[org.id] || ''} onChange={(e) => handleMappingChange('sekjen_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><Landmark size={12}/> PIC Kemenkeu</label><input maxLength={20} type="tel" aria-label={`Nomor PIC Kemenkeu ${org.name}`} placeholder="08..." value={config.kemenkeu_mapping[org.id] || ''} onChange={(e) => handleMappingChange('kemenkeu_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><ShieldCheck size={12}/> PIC Banggar</label><input maxLength={20} type="tel" aria-label={`Nomor PIC Banggar ${org.name}`} placeholder="08..." value={config.banggar_mapping[org.id] || ''} onChange={(e) => handleMappingChange('banggar_mapping', org.id, e.target.value)} /></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- TAB 2: TEMPLATE PESAN --- */}
                {activeTab === 'TEMPLATE' && (
                    <div className="template-container">
                        <div className="info-box-blue">
                            <Tag size={20} className="info-icon"/>
                            <div>
                                <strong>Panduan Variabel Dinamis</strong>
                                <p>Gunakan variabel berikut di dalam pesan. Sistem otomatis menggantinya dengan data asli saat dikirim.</p>
                                <div className="variable-badges">
                                    <span><code>{'{nama_org}'}</code> = Nama HIMA/UKM</span>
                                    <span><code>{'{nama_proker}'}</code> = Judul Kegiatan</span>
                                    <span><code>{'{hal_surat}'}</code> = Perihal Disposisi</span>
                                    <span><code>{'{reviewer}'}</code> = Jabatan Reviewer</span>
                                    <span><code>{'{catatan}'}</code> = Alasan revisi</span>
                                    <span><code>{'{link_portal}'}</code> = Tautan ke web</span>
                                </div>
                            </div>
                        </div>

                        <div className="config-grid-1">
                            <div className="config-card">
                                <div className="card-header"><h3>1. Saat Proposal Masuk Verifikasi Eksternal</h3></div>
                                <div className="card-body">
                                    <textarea name="template_masuk_eksternal" maxLength={1500} aria-label="Template pesan proposal masuk verifikasi eksternal" className="template-textarea" rows="6" value={config.template_masuk_eksternal} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            <div className="config-card" style={{borderColor: '#fed7aa'}}>
                                <div className="card-header" style={{background: '#fff7ed', color: '#c2410c'}}><h3>2. Saat Proposal Direvisi / Dikembalikan</h3></div>
                                <div className="card-body">
                                    <textarea name="template_revisi" maxLength={1500} aria-label="Template pesan proposal direvisi" className="template-textarea" rows="6" value={config.template_revisi} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            <div className="config-card" style={{borderColor: '#bbf7d0'}}>
                                <div className="card-header" style={{background: '#f0fdf4', color: '#166534'}}><h3>3. Saat Proposal Disahkan (Approved Semua)</h3></div>
                                <div className="card-body">
                                    <textarea name="template_approved" maxLength={1500} aria-label="Template pesan proposal disahkan" className="template-textarea" rows="6" value={config.template_approved} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            {/* KARTU BARU: TEMPLATE DISPOSISI */}
                            <div className="config-card" style={{borderColor: '#e9d5ff'}}>
                                <div className="card-header" style={{background: '#faf5ff', color: '#7e22ce'}}>
                                    <Mailbox size={18} style={{marginRight: 8}}/>
                                    <h3>4. Saat Mendapatkan Disposisi Surat (Dari Sekjen)</h3>
                                </div>
                                <div className="card-body">
                                    <textarea name="template_disposisi" maxLength={1500} aria-label="Template pesan disposisi surat" className="template-textarea" rows="6" value={config.template_disposisi} onChange={handleChange}></textarea>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* FLOATING SAVE BUTTON */}
                <div className="save-bar">
                    <button type="submit" className="btn-save" disabled={saving}>
                        {saving ? <Loader2 className="spin" size={18}/> : <Save size={18}/>}
                        {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </button>
                </div>
            </form>
            <InlineCss css={cssStyles} />
        </div>
    );
};


export default WhatsappConfig;