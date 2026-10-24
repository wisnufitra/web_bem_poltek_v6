// src/pages/panitia/PanitiaKelolaKandidat.js
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { resizeImageToFile, uploadToGoogleDrive } from '../../utils/driveUpload';
import { hasilRef, buildTally, nextFreeSlot, slotAktifOf, assignSlots, MAX_KANDIDAT } from '../../utils/evotingV2';

import { Plus, Trash2, Edit, X, ShieldAlert, ImagePlus, User, AlignLeft, Check } from 'lucide-react';

const Toast = ({ message, clear }) => { 
    useEffect(() => { const timer = setTimeout(clear, 3000); return () => clearTimeout(timer); }, [clear]); 
    return <div className="toast-notification"><Check size={18}/> {message}</div>; 
};

const ConfirmationModal = ({ modalState, setModalState }) => {
    if (!modalState.isOpen) return null;
    return (
        <div className="modal-overlay">
            <div className="modal-content modal-md">
                <div className="modal-header-with-close">
                    <h3 className="modal-title">{modalState.title}</h3>
                    <button onClick={() => setModalState({ isOpen: false })} className="button-icon-close"><X size={20} /></button>
                </div>
                <p className="modal-message">{modalState.message}</p>
                <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={() => setModalState({ isOpen: false })}>Batalkan</button>
                    <button className="btn btn-danger" onClick={() => { modalState.onConfirm(); setModalState({ isOpen: false }); }}>{modalState.confirmText || 'Ya, Lanjutkan'}</button>
                </div>
            </div>
        </div>
    );
};

const PanitiaKelolaKandidat = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin(); 
    const [event, setEvent] = useState(null);

    // --- 🔒 SMART GUARD ---
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;

    useEffect(() => {
        if (!eventId || !isAuthorized) return;
        const eventDocRef = doc(db, 'pemilihan_events', eventId);
        const unsubscribe = onSnapshot(eventDocRef, (docSnap) => {
            if (docSnap.exists()) setEvent({ id: docSnap.id, ...docSnap.data() });
        });
        return () => unsubscribe();
    }, [eventId, isAuthorized]);

    // --- 🛠️ INJEKSI CSS ---
    useEffect(() => {
        const styleId = "panitia-kandidat-styles-v3";
        if (!document.getElementById(styleId)) {
            const styleElement = document.createElement("style");
            styleElement.id = styleId; 
            styleElement.innerHTML = cssStyles;
            document.head.appendChild(styleElement);
        }
        return () => {
            const style = document.getElementById(styleId);
            if(style) style.remove();
        }
    }, []); 

    // E-Voting v2: hitungan suara ada di hasil/suara (bukan lagi di kandidat[].suara). Panitia/Master boleh membacanya.
    const [hasilData, setHasilData] = useState(null);
    useEffect(() => {
        if (!eventId || !isAuthorized) return;
        const unsub = onSnapshot(hasilRef(eventId), (snap) => setHasilData(snap.exists() ? snap.data() : null), () => setHasilData(null));
        return () => unsub();
    }, [eventId, isAuthorized]);
    const tally = useMemo(() => buildTally(event, hasilData), [event, hasilData]);

    const [kandidatList, setKandidatList] = useState([]);
    const [editData, setEditData] = useState(null);
    const [detailKandidat, setDetailKandidat] = useState(null);
    const [loading, setLoading] = useState({});
    const [toastMessage, setToastMessage] = useState('');
    const [modalState, setModalState] = useState({ isOpen: false });

    // File foto BARU yang dipilih untuk kandidat yang sedang diedit (belum diupload ke Drive
    // sampai tombol Simpan ditekan) + preview lokalnya.
    const [kandidatFotoFile, setKandidatFotoFile] = useState(null);
    const [kandidatFotoPreview, setKandidatFotoPreview] = useState('');

    useEffect(() => {
        if (event?.kandidat) {
            setKandidatList([...event.kandidat].sort((a, b) => (a.nomorUrut || 0) - (b.nomorUrut || 0)));
        }
    }, [event]);

    // SVG Placeholder Minimalis
    const placeholderFoto = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%23f1f5f9"/><path d="M200 120c-22.1 0-40 17.9-40 40s17.9 40 40 40 40-17.9 40-40-17.9-40-40-40zm0 100c-44.2 0-120 22.1-120 60v40h240v-40c0-37.9-75.8-60-120-60z" fill="%23cbd5e1"/></svg>';
    
    const showToast = (message) => setToastMessage(message);

    const openKandidatModal = (kandidat = null) => {
        setKandidatFotoFile(null);
        setKandidatFotoPreview('');
        if (kandidat) setEditData(kandidat);
        else {
            const slot = nextFreeSlot(kandidatList);
            if (!slot) return showToast(`Maksimal ${MAX_KANDIDAT} kandidat per pemilihan.`);
            setEditData({ id: Date.now(), nama: '', visiMisi: '', fotoUrl: '', slot, nomorUrut: kandidatList.length + 1 });
        }
    };

    const handleSaveKandidat = async () => {
        if (!editData.nama || !editData.visiMisi) return showToast("Informasi Nama dan Visi & Misi tidak boleh dikosongkan.");
        setLoading(prev => ({...prev, save: true}));

        try {
            // Kalau ada file foto BARU dipilih untuk kandidat ini, upload dulu ke Drive
            // sebelum di-assemble ke finalList. Kalau tidak ada file baru, fotoUrl lama
            // (base64/URL existing) dipakai apa adanya.
            let fotoUrlFinal = editData.fotoUrl || placeholderFoto;
            if (kandidatFotoFile) {
                fotoUrlFinal = await uploadToGoogleDrive(kandidatFotoFile, ["E-Voting", eventId, "Kandidat"], true);
            }

            // slot = penghubung kandidat ke hitungan suara di hasil/suara (dikunci firestore.rules); tidak boleh berubah
            const { suara: _suaraLama, ...editBersih } = editData; // eslint-disable-line no-unused-vars
            const dataToSave = { ...editBersih, slot: editData.slot || nextFreeSlot(kandidatList), fotoUrl: fotoUrlFinal };
            if (!dataToSave.slot) throw new Error('slot-penuh');
            const isEditing = kandidatList.some(k => k.id === dataToSave.id);
            let updatedList = [...kandidatList.filter(k => k.id !== dataToSave.id), dataToSave];

            updatedList.sort((a, b) => (a.nomorUrut || 0) - (b.nomorUrut || 0));
            const finalList = assignSlots(updatedList.map((k, index) => ({ ...k, nomorUrut: index + 1 })));

            await updateDoc(doc(db, 'pemilihan_events', eventId), { kandidat: finalList, slotAktif: slotAktifOf(finalList) });
            await logActivity(isEditing ? `Mengedit data kandidat "${dataToSave.nama}"` : `Mendaftarkan kandidat baru "${dataToSave.nama}"`);
            showToast(isEditing ? 'Informasi kandidat berhasil diperbarui.' : 'Kandidat baru berhasil ditambahkan.');
            setKandidatFotoFile(null);
            setKandidatFotoPreview('');
            setEditData(null);
        } catch (error) { showToast(error?.message === 'slot-penuh' ? `Maksimal ${MAX_KANDIDAT} kandidat per pemilihan.` : "Gagal menyimpan data kandidat ke sistem."); }
        finally { setLoading(prev => ({...prev, save: false})); }
    };
    
    // PERBAIKAN (2026-07-29): kalau kandidat sudah punya suara masuk, hapus DIBLOKIR total
    // (bukan cuma diperingatkan seperti sebelumnya). Turnout/abstain di HasilPemilihan.jsx &
    // PanitiaRingkasan.jsx dihitung dari selisih (pemilih yang sudah memilih - total suara
    // kandidat), jadi menghapus kandidat yang sudah bersuara membuat pemilihnya salah tercatat
    // sebagai golput -- permanen, tanpa jejak, karena tidak ada Cloud Functions/transaction
    // lintas koleksi di arsitektur ini untuk memperbaikinya secara aman.
    const confirmHapusKandidat = (kandidatId, kandidatNama) => {
        const kandidat = tally.kandidat.find(k => k.id === kandidatId);
        if (kandidat && (kandidat.suara || 0) > 0) {
            showToast("Kandidat ini sudah menerima suara dan tidak bisa dihapus untuk menjaga integritas data. Gunakan status nonaktif/diskualifikasi jika kandidat mengundurkan diri.");
            return;
        }
        setModalState({ isOpen: true, title: 'Hapus Pasangan Calon', message: `Anda akan menghapus "${kandidatNama}" dari sistem. Kandidat ini belum menerima suara sehingga aman untuk dihapus. Lanjutkan?`, onConfirm: () => handleHapusKandidat(kandidatId, kandidatNama), confirmText: 'Hapus Kandidat' });
    };

    const handleHapusKandidat = async (kandidatId, kandidatNama) => {
        // Cek ulang di sini (bukan cuma di confirmHapusKandidat) sebagai jaga-jaga kalau suara
        // masuk realtime di antara modal konfirmasi dibuka dan tombol "Ya" ditekan.
        const kandidat = tally.kandidat.find(k => k.id === kandidatId);
        if (kandidat && (kandidat.suara || 0) > 0) {
            showToast("Kandidat ini sudah menerima suara dan tidak bisa dihapus untuk menjaga integritas data.");
            return;
        }
        const kandidatBaru = kandidatList.filter(k => k.id !== kandidatId).map((k, index) => ({ ...k, nomorUrut: index + 1 }));
        try {
            await updateDoc(doc(db, 'pemilihan_events', eventId), { kandidat: kandidatBaru, slotAktif: slotAktifOf(kandidatBaru) });
            await logActivity(`Menghapus kandidat "${kandidatNama}"`);
            showToast('Kandidat berhasil dikeluarkan dari sistem.');
        } catch (error) { showToast("Sistem gagal menghapus kandidat."); }
    };

    const handleFotoChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setLoading(prev => ({...prev, photo: true}));
        try {
            // Standardisasi ukuran ke width 400px, simpan sebagai File di state lokal +
            // preview via blob URL. Upload ke Drive baru dieksekusi saat handleSaveKandidat.
            const resizedFile = await resizeImageToFile(file, 400, 0.8);
            setKandidatFotoFile(resizedFile);
            setKandidatFotoPreview(URL.createObjectURL(resizedFile));
        } catch (error) {
            showToast("Gagal memproses gambar.");
        } finally {
            setLoading(prev => ({...prev, photo: false}));
        }
    };

    // --- RENDERS ---
    if (!isAuthorized) {
        return (
            <div className="panitia-wrapper">
                <div className="guard-container">
                    <ShieldAlert size={64} color="#ef4444" style={{marginBottom: 16}}/>
                    <h2>Akses Tertutup</h2>
                    <p>Wewenang operasional Anda tidak mencakup event ini.</p>
                    <Link to="/admin" className="btn btn-primary" style={{marginTop: 20}}>Kembali ke Dasbor Utama</Link>
                </div>
            </div>
        );
    }

    if (!isMaster && hasPanitiaRights && !isRoleActive) {
        return (
            <div className="panitia-wrapper">
                <div className="guard-container warning">
                    <ShieldAlert size={64} color="#d97706" />
                    <h2>Otorisasi Tidak Aktif</h2>
                    <p>Ubah peran (Role) Anda menjadi <strong>"Panitia E-Voting"</strong> melalui menu navigasi untuk mengakses pengaturan ini.</p>
                </div>
            </div>
        );
    }

    if (!event) return <div style={{padding: '40px', textAlign: 'center', color: 'var(--color-text-medium)'}}>Mengambil data kandidat...</div>;

    return (
        <div className="panitia-wrapper">
            {toastMessage && <Toast message={toastMessage} clear={() => setToastMessage('')} />}
            <ConfirmationModal modalState={modalState} setModalState={setModalState} />

            {/* --- MODAL FORM KANDIDAT --- */}
            {editData && (
                <div className="modal-overlay">
                    <div className="modal-content modal-lg">
                        <div className="modal-header-with-close">
                            <h3 className="modal-title">{kandidatList.some(k => k.id === editData.id) ? 'Edit Profil' : 'Registrasi'} Paslon</h3>
                            <button onClick={() => setEditData(null)} className="button-icon-close"><X size={20} /></button>
                        </div>
                        
                        <div className="modal-body-scroll">
                            <div className="modal-form-grid">
                                <div className="form-group flex-3">
                                    <label className="input-label"><User size={14}/> Nama Kandidat/Paslon</label>
                                    <input className="form-input" placeholder="Cth: Satria & Bima" value={editData.nama} onChange={(e) => setEditData(prev => ({ ...prev, nama: e.target.value }))} />
                                </div>
                                <div className="form-group flex-1">
                                    <label className="input-label">Nomor Urut</label>
                                    <input className="form-input input-number" type="number" min="1" value={editData.nomorUrut} onChange={(e) => setEditData(prev => ({ ...prev, nomorUrut: parseInt(e.target.value, 10) || 1 }))} />
                                </div>
                            </div>
                            
                            <div className="form-group mt-16">
                                <label className="input-label"><AlignLeft size={14}/> Dokumen Visi & Misi</label>
                                <textarea className="form-input textarea-tall" placeholder="Tuliskan penjabaran visi dan misi..." value={editData.visiMisi} onChange={(e) => setEditData(prev => ({ ...prev, visiMisi: e.target.value }))} />
                            </div>
                            
                            <div className="form-group mt-16">
                                <label className="input-label"><ImagePlus size={14}/> Potret Resmi</label>
                                <div className="photo-upload-container">
                                    <div className="image-preview-wrapper">
                                        <img src={kandidatFotoPreview || editData.fotoUrl || placeholderFoto} alt="Preview Kandidat" className="image-preview"/>
                                    </div>
                                    <div className="upload-actions">
                                        <p className="upload-info">Gunakan foto dengan rasio potret (3:4) berlatar belakang polos untuk hasil terbaik. Sistem otomatis melakukan kompresi ukuran.</p>
                                        <label htmlFor="photo-upload" className="btn btn-secondary upload-button">
                                            {loading.photo ? 'Memproses Citra...' : 'Pilih Foto dari Perangkat'}
                                        </label>
                                        <input id="photo-upload" type="file" accept="image/*" onChange={handleFotoChange} style={{display: 'none'}}/>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions mt-24 border-top-actions">
                            <button onClick={() => setEditData(null)} className="btn btn-secondary">Batalkan</button>
                            <button onClick={handleSaveKandidat} className="btn btn-primary" disabled={loading.save}>{loading.save ? 'Menyimpan...' : 'Simpan Profil Kandidat'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL VISI MISI VIEW --- */}
            {detailKandidat && (
                <div className="modal-overlay" onClick={() => setDetailKandidat(null)}>
                    <div className="modal-content modal-md" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-with-close">
                            <div>
                                <h3 className="modal-title">Dokumen Visi & Misi</h3>
                                <p className="modal-subtitle">Kandidat: <strong>{detailKandidat.nama}</strong></p>
                            </div>
                            <button onClick={() => setDetailKandidat(null)} className="button-icon-close"><X size={20} /></button>
                        </div>
                        <div className="visi-misi-content">
                            {detailKandidat.visiMisi}
                        </div>
                        <div className="modal-actions mt-24">
                            <button onClick={() => setDetailKandidat(null)} className="btn btn-secondary" style={{width: '100%'}}>Tutup Pratinjau</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- KONTEN UTAMA --- */}
            <div className="panitia-container">
                <header className="page-header">
                    <div>
                        <h1 className="page-title">Direktori Kandidat</h1>
                        <p className="page-subtitle">Kelola paslon, dokumen visi misi, dan atur nomor urut pemilihan.</p>
                    </div>
                    <div className="header-actions">
                        <button onClick={() => openKandidatModal()} className="btn btn-primary"><Plus size={18} /> Daftarkan Kandidat</button>
                    </div>
                </header>
                
                {kandidatList.length === 0 ? (
                    <div className="empty-state">
                        <User size={56} />
                        <h3 className="empty-title">Data Paslon Kosong</h3>
                        <p>Belum ada satupun kandidat yang didaftarkan ke dalam bursa pemilihan sistem ini.</p>
                        <button onClick={() => openKandidatModal()} className="btn btn-primary" style={{marginTop: 16}}><Plus size={18} /> Mulai Daftarkan</button>
                    </div>
                ) : (
                    <div className="kandidat-grid">
                        {kandidatList.map(k => (
                            <div key={k.id} className="kandidat-card">
                                <div className="nomor-badge">No. Urut {k.nomorUrut}</div>
                                <div className="card-image-wrapper">
                                    <img src={k.fotoUrl || placeholderFoto} alt={k.nama} className="card-image" />
                                </div>
                                <div className="card-content">
                                    <h4 className="card-title-lg">{k.nama}</h4>
                                    
                                    <button onClick={() => setDetailKandidat(k)} className="btn-outline-primary btn-fluid mb-16">
                                        <AlignLeft size={16}/> Pratinjau Visi & Misi
                                    </button>
                                    
                                    <div className="card-action-row">
                                        <button onClick={() => openKandidatModal(k)} className="btn-action-text text-primary">
                                            <Edit size={16} /> Sunting
                                        </button>
                                        <button onClick={() => confirmHapusKandidat(k.id, k.nama)} className="btn-action-text text-danger">
                                            <Trash2 size={16} /> Eliminasi
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{height: '40px'}}></div>
            </div>
        </div>
    );
};

const cssStyles = `
    :root {
        --color-primary: #1e3a8a;
        --color-primary-dark: #172554;
        --color-accent: #d97706;
        --color-text-dark: #0f172a;
        --color-text-medium: #334155;
        --color-text-light: #64748b;
        --color-bg-body: #f1f5f9;
        --color-border: #e2e8f0;
        --radius-md: 8px;
        --radius-lg: 12px;
        --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }

    .panitia-wrapper { font-family: 'Inter', sans-serif; padding: 24px; box-sizing: border-box; background-color: var(--color-bg-body); min-height: 100vh; color: var(--color-text-dark);}
    .panitia-wrapper * { box-sizing: border-box; }
    
    .panitia-container { max-width: 1200px; margin: 0 auto; }

    /* Security Guards */
    .panitia-wrapper .guard-container { background: white; padding: 60px 24px; text-align: center; border-radius: var(--radius-lg); border: 1px solid #fecaca; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-md); }
    .panitia-wrapper .guard-container h2 { color: var(--color-text-dark); margin: 16px 0 8px; font-size: 1.5rem; font-weight: 800;}
    .panitia-wrapper .guard-container p { color: var(--color-text-medium); margin-bottom: 24px; }
    .panitia-wrapper .guard-container.warning { border-color: #fde047; }

    /* Headers */
    .page-header { display: flex; flex-direction: column; gap: 16px; margin-bottom: 32px; border-bottom: 2px solid var(--color-border); padding-bottom: 16px;}
    .page-title { color: var(--color-primary-dark); font-size: 2rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;}
    .page-subtitle { color: var(--color-text-medium); font-size: 1.05rem; margin: 4px 0 0 0; }
    
    /* Buttons */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 20px; border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.95rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; font-family: inherit;}
    .btn-primary { background-color: var(--color-primary); color: white; } .btn-primary:hover:not(:disabled) { background-color: var(--color-primary-dark); transform: translateY(-2px); box-shadow: var(--shadow-md);}
    .btn-secondary { background-color: white; color: var(--color-text-dark); border-color: var(--color-border); } .btn-secondary:hover { background-color: var(--color-bg-body); transform: translateY(-2px);}
    .btn-danger { background-color: #dc2626; color: white; } .btn-danger:hover { background-color: #991b1b; }
    .btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; box-shadow: none;}
    .btn-fluid { width: 100%; }

    .btn-outline-primary { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px; background-color: transparent; color: var(--color-primary); border: 1px solid var(--color-primary); border-radius: var(--radius-md); cursor: pointer; font-weight: 700; font-size: 0.9rem; transition: 0.2s; }
    .btn-outline-primary:hover { background-color: #eff6ff; }

    .btn-action-text { background: none; border: none; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 8px; font-size: 0.85rem; border-radius: 6px; transition: 0.2s;}
    .text-primary { color: var(--color-primary); } .btn-action-text.text-primary:hover { background-color: #eff6ff; }
    .text-danger { color: #dc2626; } .btn-action-text.text-danger:hover { background-color: #fef2f2; }
    .button-icon-close { background: none; border: none; color: var(--color-text-light); cursor: pointer; padding: 4px; border-radius: 4px; transition: 0.2s;} .button-icon-close:hover { background: var(--color-bg-body); color: var(--color-text-dark);}

    /* Forms */
    .input-label { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: 0.85rem; color: var(--color-text-medium); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .form-input { width: 100%; box-sizing: border-box; padding: 12px 16px; border-radius: var(--radius-md); border: 1px solid var(--color-border); font-size: 0.95rem; font-family: inherit; color: var(--color-text-dark); transition: 0.2s; background: #ffffff;}
    .form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(30,58,138,0.1); }
    .textarea-tall { min-height: 180px; resize: vertical; line-height: 1.6;}
    .input-number { text-align: center; }
    .mt-16 { margin-top: 16px; } .mb-16 { margin-bottom: 16px; } .mt-24 { margin-top: 24px; }
    .flex-3 { flex: 3; } .flex-1 { flex: 1; }
    
    /* Photo Upload Area */
    .photo-upload-container { display: flex; flex-direction: column; gap: 16px; background: var(--color-bg-body); border: 1px dashed var(--color-border); padding: 16px; border-radius: var(--radius-md); align-items: center;}
    .image-preview-wrapper { width: 140px; height: 186px; border-radius: 8px; overflow: hidden; border: 2px solid var(--color-border); background: white; box-shadow: var(--shadow-sm); flex-shrink: 0;}
    .image-preview { width: 100%; height: 100%; object-fit: cover; }
    .upload-actions { text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center;}
    .upload-info { margin: 0; font-size: 0.8rem; color: var(--color-text-light); line-height: 1.5; max-width: 300px;}

    /* Kandidat Grid & Cards */
    .kandidat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 24px; padding-bottom: 32px; }
    .kandidat-card { background-color: white; border-radius: var(--radius-lg); border: 1px solid var(--color-border); box-shadow: var(--shadow-sm); overflow: hidden; display: flex; flex-direction: column; position: relative; transition: 0.2s ease;}
    .kandidat-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: #cbd5e1; }
    
    .card-image-wrapper { width: 100%; aspect-ratio: 3/4; background-color: var(--color-bg-body); border-bottom: 1px solid var(--color-border); overflow: hidden; display: flex; align-items: center; justify-content: center;}
    .card-image { width: 100%; height: 100%; object-fit: contain; padding: 16px;}
    
    .card-content { padding: 20px; display: flex; flex-direction: column; flex-grow: 1; }
    .card-title-lg { margin: 0 0 16px; font-size: 1.3rem; font-weight: 800; line-height: 1.3; color: var(--color-text-dark); text-align: center;}
    
    .nomor-badge { position: absolute; top: 16px; left: 16px; background-color: var(--color-primary); color: white; padding: 6px 12px; border-radius: 6px; font-weight: 800; z-index: 10; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: var(--shadow-md);}
    
    .card-action-row { display: flex; justify-content: space-between; border-top: 1px dashed var(--color-border); padding-top: 12px; margin-top: auto;}

    /* Empty State */
    .empty-state { text-align: center; padding: 60px 24px; background-color: white; border-radius: var(--radius-lg); border: 2px dashed var(--color-border); margin-top: 24px; display: flex; flex-direction: column; align-items: center; }
    .empty-state svg { color: var(--color-border); margin-bottom: 16px; }
    .empty-title { font-size: 1.25rem; font-weight: 800; color: var(--color-text-dark); margin: 0 0 8px 0; text-transform: uppercase;}
    .empty-state p { color: var(--color-text-medium); margin: 0;}

    /* Modals */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(15,23,42,0.6); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 20px; animation: fadeIn 0.2s;}
    .modal-content { background-color: white; padding: 32px; border-radius: var(--radius-lg); width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); display: flex; flex-direction: column; max-height: 90vh;}
    .modal-lg { max-width: 650px; } .modal-md { max-width: 500px; }
    
    .modal-header-with-close { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid var(--color-border); padding-bottom: 16px; margin-bottom: 24px; }
    .modal-title { margin: 0; font-size: 1.4rem; font-weight: 800; color: var(--color-text-dark); }
    .modal-subtitle { margin: 4px 0 0; font-size: 0.9rem; color: var(--color-text-medium); }
    .modal-message { margin: 0 0 24px; color: var(--color-text-medium); line-height: 1.6; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .border-top-actions { border-top: 1px solid var(--color-border); padding-top: 24px; margin-top: 24px;}
    
    .modal-body-scroll { overflow-y: auto; padding-right: 8px; flex-shrink: 1;}
    .visi-misi-content { background: var(--color-bg-body); padding: 20px; border-radius: var(--radius-md); border: 1px solid var(--color-border); max-height: 50vh; overflow-y: auto; white-space: pre-wrap; line-height: 1.7; font-size: 0.95rem; color: var(--color-text-medium);}
    
    /* Notifications */
    .toast-notification { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background-color: var(--color-primary); color: white; padding: 14px 24px; border-radius: var(--radius-md); z-index: 3000; box-shadow: var(--shadow-lg); font-weight: 600; display: flex; align-items: center; gap: 10px; animation: slideUp 0.3s ease;}

    @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
    @keyframes slideUp { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }

    /* Scrollbar */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

    @media (min-width: 768px) { 
        .page-header { flex-direction: row; justify-content: space-between; align-items: center; } 
        .modal-form-grid { display: flex; gap: 20px; } 
        .photo-upload-container { flex-direction: row; align-items: stretch; justify-content: flex-start;}
        .upload-actions { text-align: left; align-items: flex-start; justify-content: center;}
    }
`;

export default PanitiaKelolaKandidat;