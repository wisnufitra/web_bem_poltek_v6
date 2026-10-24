// src/pages/panitia/PanitiaKelolaKandidat.js
import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { resizeImageToFile, uploadToGoogleDrive } from '../../utils/driveUpload';
import { hasilRef, buildTally, nextFreeSlot, slotAktifOf, assignSlots, MAX_KANDIDAT } from '../../utils/evotingV2';

import { Plus, Trash2, Edit, X, ShieldAlert, ImagePlus, User, AlignLeft } from 'lucide-react';

import useEventDoc from '../../hooks/useEventDoc';
import EventLoadState from '../../components/panitia/EventLoadState';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './PanitiaKelolaKandidat.styles';
import { Toast } from '../../components/common/Toast';


const ConfirmationModal = ({ modalState, setModalState }) => {
    if (!modalState.isOpen) return null;
    return (
        <div className="modal-overlay">
            <div className="modal-content modal-md">
                <div className="modal-header-with-close">
                    <h3 className="modal-title">{modalState.title}</h3>
                    <button aria-label="Tutup" onClick={() => setModalState({ isOpen: false })} className="button-icon-close"><X size={20} /></button>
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

    // --- 🔒 SMART GUARD ---
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;
    const { event, status: eventStatus } = useEventDoc(eventId, isAuthorized, 'pages/panitia/PanitiaKelolaKandidat');


    // --- 🛠️ INJEKSI CSS ---
    useEffect(() => {
        const styleId = "panitia-kandidat-styles-v3";
        if (!document.getElementById(styleId)) {
            const styleElement = createStyleElement();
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

    if (!event) return <EventLoadState status={eventStatus} loadingText="Mengambil data kandidat..." />;

    return (
        <div className="panitia-wrapper">
            {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
            <ConfirmationModal modalState={modalState} setModalState={setModalState} />

            {/* --- MODAL FORM KANDIDAT --- */}
            {editData && (
                <div className="modal-overlay">
                    <div className="modal-content modal-lg">
                        <div className="modal-header-with-close">
                            <h3 className="modal-title">{kandidatList.some(k => k.id === editData.id) ? 'Edit Profil' : 'Registrasi'} Paslon</h3>
                            <button aria-label="Tutup" onClick={() => setEditData(null)} className="button-icon-close"><X size={20} /></button>
                        </div>
                        
                        <div className="modal-body-scroll">
                            <div className="modal-form-grid">
                                <div className="form-group flex-3">
                                    <label className="input-label"><User size={14}/> Nama Kandidat/Paslon</label>
                                    <input maxLength={300} className="form-input" placeholder="Cth: Satria & Bima" value={editData.nama} onChange={(e) => setEditData(prev => ({ ...prev, nama: e.target.value }))} />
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
                            <button aria-label="Tutup" onClick={() => setDetailKandidat(null)} className="button-icon-close"><X size={20} /></button>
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


export default PanitiaKelolaKandidat;