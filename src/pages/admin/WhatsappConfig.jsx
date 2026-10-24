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
  CheckCircle2,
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

const Toast = ({ message, type, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    return (
        <div style={{ position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)', background: type === 'error' ? '#ef4444' : '#10b981', color: 'white', padding: '12px 24px', borderRadius: 50, zIndex: 10000, display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, boxShadow: '0 10px 25px rgba(0,0,0,0.2)', animation: 'slideUp 0.3s ease' }}>
            {type === 'error' ? <AlertCircle size={20}/> : <CheckCircle2 size={20}/>} {message}
        </div>
    );
};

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
        setSaving(true);
        try {
            await setDoc(doc(db, 'master_metadata', 'whatsapp_config'), { ...config, fonnte_token: deleteField() }, { merge: true });
            setHasLegacyToken(false);
            showToast("Konfigurasi WhatsApp berhasil disimpan!");
        } catch (error) {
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
            <div className="custom-tabs">
                <button className={`tab-btn ${activeTab === 'ROUTING' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('ROUTING'); }}>
                    <ShieldCheck size={18}/> Routing & Kredensial
                    {isApiMissing && <AlertCircle size={14} color="#ef4444" style={{marginLeft: 4}}/>}
                </button>
                <button className={`tab-btn ${activeTab === 'TEMPLATE' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); setActiveTab('TEMPLATE'); }}>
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
                                        <input 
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
                                        <input type="tel" name="wa_dagri" value={config.wa_dagri || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Sekretaris Jenderal BEM</label>
                                        <input type="tel" name="wa_sekjen" value={config.wa_sekjen || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Menteri Keuangan (Bendahara)</label>
                                        <input type="tel" name="wa_kemenkeu" value={config.wa_kemenkeu || ''} onChange={handleChange} placeholder="08..."/>
                                    </div>
                                    <div className="input-group">
                                        <label>Badan Anggaran (Banggar) DPM</label>
                                        <input type="tel" name="wa_banggar" value={config.wa_banggar || ''} onChange={handleChange} placeholder="08..."/>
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
                                                    <input type="tel" placeholder="08..." value={config.sekretaris_mapping[org.id] || ''} onChange={(e) => handleMappingChange('sekretaris_mapping', org.id, e.target.value)} />
                                                </div>
                                            </div>
                                            <hr className="divider-dashed" />
                                            <div className="mapping-grid-2">
                                                <div className="input-group-small"><label><Briefcase size={12}/> PIC Dagri</label><input type="tel" placeholder="08..." value={config.dagri_mapping[org.id] || ''} onChange={(e) => handleMappingChange('dagri_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><BookOpen size={12}/> PIC Sekjen</label><input type="tel" placeholder="08..." value={config.sekjen_mapping[org.id] || ''} onChange={(e) => handleMappingChange('sekjen_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><Landmark size={12}/> PIC Kemenkeu</label><input type="tel" placeholder="08..." value={config.kemenkeu_mapping[org.id] || ''} onChange={(e) => handleMappingChange('kemenkeu_mapping', org.id, e.target.value)} /></div>
                                                <div className="input-group-small"><label><ShieldCheck size={12}/> PIC Banggar</label><input type="tel" placeholder="08..." value={config.banggar_mapping[org.id] || ''} onChange={(e) => handleMappingChange('banggar_mapping', org.id, e.target.value)} /></div>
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
                                    <textarea name="template_masuk_eksternal" className="template-textarea" rows="6" value={config.template_masuk_eksternal} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            <div className="config-card" style={{borderColor: '#fed7aa'}}>
                                <div className="card-header" style={{background: '#fff7ed', color: '#c2410c'}}><h3>2. Saat Proposal Direvisi / Dikembalikan</h3></div>
                                <div className="card-body">
                                    <textarea name="template_revisi" className="template-textarea" rows="6" value={config.template_revisi} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            <div className="config-card" style={{borderColor: '#bbf7d0'}}>
                                <div className="card-header" style={{background: '#f0fdf4', color: '#166534'}}><h3>3. Saat Proposal Disahkan (Approved Semua)</h3></div>
                                <div className="card-body">
                                    <textarea name="template_approved" className="template-textarea" rows="6" value={config.template_approved} onChange={handleChange}></textarea>
                                </div>
                            </div>

                            {/* KARTU BARU: TEMPLATE DISPOSISI */}
                            <div className="config-card" style={{borderColor: '#e9d5ff'}}>
                                <div className="card-header" style={{background: '#faf5ff', color: '#7e22ce'}}>
                                    <Mailbox size={18} style={{marginRight: 8}}/>
                                    <h3>4. Saat Mendapatkan Disposisi Surat (Dari Sekjen)</h3>
                                </div>
                                <div className="card-body">
                                    <textarea name="template_disposisi" className="template-textarea" rows="6" value={config.template_disposisi} onChange={handleChange}></textarea>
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
            <style>{cssStyles}</style>
        </div>
    );
};

const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    
    .wa-config-container { font-family: 'Plus Jakarta Sans', sans-serif; padding: 32px; max-width: 1200px; margin: 0 auto; color: #0f172a; padding-bottom: 100px; }
    
    .page-header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
    .header-icon { width: 56px; height: 56px; background: #eff6ff; border-radius: 16px; display: flex; align-items: center; justify-content: center; border: 1px solid #bfdbfe; }
    .page-title { font-size: 1.8rem; font-weight: 800; margin: 0 0 4px 0; letter-spacing: -0.5px; }
    .page-subtitle { color: #64748b; font-size: 0.95rem; margin: 0; }

    /* Tabs */
    .custom-tabs { display: flex; gap: 12px; margin-bottom: 24px; border-bottom: 2px solid #e2e8f0; padding-bottom: 0px; }
    .tab-btn { background: none; border: none; padding: 12px 24px; font-size: 1rem; font-weight: 700; color: #64748b; cursor: pointer; display: flex; align-items: center; gap: 8px; border-bottom: 3px solid transparent; margin-bottom: -2px; transition: all 0.2s; font-family: inherit;}
    .tab-btn:hover { color: #2563eb; }
    .tab-btn.active { color: #2563eb; border-bottom-color: #2563eb; }

    /* Layout */
    .config-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    .config-grid-1 { display: grid; grid-template-columns: 1fr; gap: 24px; }
    @media(min-width: 1024px) { .config-grid { grid-template-columns: 1fr 1.6fr; } }

    .left-col { display: flex; flex-direction: column; gap: 24px; position: sticky; top: 90px; }
    .right-col { display: flex; flex-direction: column; gap: 24px; }
    
    .config-card { background: white; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); overflow: hidden; transition: all 0.3s; }
    .card-header { padding: 16px 20px; border-bottom: 1px solid #f1f5f9; background: #f8fafc; display: flex; align-items: center; gap: 10px; color: #334155; }
    .card-header h3 { margin: 0; font-size: 1rem; font-weight: 700; }
    .card-body { padding: 20px; }
    
    .scrollable-area { max-height: calc(100vh - 250px); overflow-y: auto; }

    /* Alert Banner Baru */
    .alert-danger-banner { background: #fef2f2; color: #991b1b; padding: 16px; border-radius: 12px; border: 1px solid #fca5a5; display: flex; gap: 16px; align-items: flex-start; }
    .alert-info { background: #eff6ff; color: #1e40af; padding: 12px 16px; border-radius: 8px; font-size: 0.85rem; border: 1px solid #bfdbfe; line-height: 1.5; }

    /* Inputs */
    .input-group { margin-bottom: 16px; }
    .mt-3 { margin-top: 16px; }
    .input-group label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 6px; color: #475569; }
    .input-group input { width: 100%; padding: 10px 14px; border: 1px solid #cbd5e0; border-radius: 8px; font-family: inherit; font-size: 0.95rem; transition: all 0.2s; box-sizing: border-box; }
    .input-group input:focus, .template-textarea:focus { border-color: #2563eb; outline: none; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1); }
    
    .input-error { border-color: #ef4444 !important; background-color: #fef2f2 !important; }
    .error-text { display: block; margin-top: 6px; color: #dc2626 !important; font-size: 0.75rem; font-weight: 600; }
    .input-group small:not(.error-text) { display: block; margin-top: 4px; color: #94a3b8; font-size: 0.75rem; }
    
    /* Templates */
    .template-container { display: flex; flex-direction: column; gap: 24px; }
    .info-box-blue { background: #eff6ff; border: 1px solid #bfdbfe; padding: 20px; border-radius: 12px; display: flex; gap: 16px; align-items: flex-start; color: #1e3a8a; }
    .info-box-blue p { margin: 4px 0 12px; font-size: 0.9rem; }
    .variable-badges { display: flex; flex-wrap: wrap; gap: 8px; }
    .variable-badges span { background: white; border: 1px solid #bfdbfe; padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; font-weight: 500; }
    .variable-badges code { color: #2563eb; font-weight: 700; }
    .template-textarea { width: 100%; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e0; font-family: inherit; font-size: 0.95rem; line-height: 1.5; resize: vertical; box-sizing: border-box; background: #f8fafc; }

    /* Cards Org Mapping */
    .org-mapping-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; transition: all 0.2s; }
    .org-title { margin: 0 0 12px 0; color: #0f172a; font-size: 1.05rem; font-weight: 800; display: flex; align-items: center; gap: 8px; }
    .org-title::before { content: ''; display: block; width: 8px; height: 16px; background: #2563eb; border-radius: 4px; }
    .divider-dashed { border: none; border-top: 1px dashed #cbd5e0; margin: 12px 0; }
    .mapping-grid-1 { display: grid; grid-template-columns: 1fr; }
    .mapping-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
    .input-group-small label { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 700; color: #475569; margin-bottom: 6px; }
    .input-group-small input { width: 100%; padding: 8px 12px; border: 1px solid #cbd5e0; border-radius: 6px; font-family: inherit; font-size: 0.85rem; box-sizing: border-box; }

    /* Save Bar */
    .save-bar { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: white; padding: 16px 24px; border-radius: 50px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); border: 1px solid #e2e8f0; z-index: 100; }
    .btn-save { background: #2563eb; color: white; border: none; padding: 10px 24px; border-radius: 30px; font-weight: 700; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: all 0.2s; font-family: inherit; }
    .btn-save:hover:not(:disabled) { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.3); }
    
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
`;

export default WhatsappConfig;