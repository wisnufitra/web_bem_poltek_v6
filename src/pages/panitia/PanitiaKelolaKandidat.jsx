// src/pages/panitia/PanitiaKelolaKandidat.js
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { useParams, Link } from 'react-router-dom';
import { useAdmin } from '../../layouts/AdminLayout';
import { logActivity } from '../../utils/logActivity';
import { resizeImageToFile, uploadToGoogleDrive } from '../../utils/driveUpload';
import { hasilRef, buildTally, nextFreeSlot, slotAktifOf, assignSlots, MAX_KANDIDAT, isV2 } from '../../utils/evotingV2';
import { reportSnapshotError } from '../../utils/snapshotError';

import { Plus, Trash2, Edit, X, ShieldAlert, ImagePlus, User, AlignLeft, Lock } from 'lucide-react';

import useEventDoc from '../../hooks/useEventDoc';
import EventLoadState from '../../components/panitia/EventLoadState';
import { createStyleElement } from '../../utils/cspSafeStyle';
import { cssStyles } from './PanitiaKelolaKandidat.styles';
import { Toast } from '../../components/common/Toast';
import ConfirmDialog from '../../components/common/ConfirmDialog';


// Pesan galat yang jujur dan bisa ditindaklanjuti (bukan sekadar "gagal").
const describeError = (error) => {
    switch (error?.code) {
        case 'permission-denied':
            return 'Ditolak server (izin). Kemungkinan: suara pertama sudah masuk sehingga daftar kandidat terkunci untuk panitia (hanya Master yang bisa mengubahnya), event sudah ditutup, atau peran Panitia E-Voting Anda sedang tidak aktif. Muat ulang halaman untuk memastikan keadaan terbaru.';
        case 'unavailable': case 'deadline-exceeded': return 'Koneksi ke server bermasalah. Periksa internet Anda lalu coba lagi.';
        case 'resource-exhausted': return 'Kuota Firestore hari ini habis. Coba lagi nanti atau hubungi Master.';
        case 'invalid-argument': return 'Data ditolak server (kemungkinan dokumen event terlalu besar, mis. ada foto lama yang tertanam sebagai teks).';
        case 'not-found': return 'Event tidak ditemukan (mungkin sudah dihapus).';
        default: return '';
    }
};

const MAX_NAMA = 300;
const MAX_VISI_MISI = 5000;
const MAX_FOTO_MB = 15;

const PanitiaKelolaKandidat = () => {
    const { eventId } = useParams();
    const { profil, activeRole } = useAdmin(); 

    // --- 🔒 SMART GUARD ---
    const isMaster = profil?.role_global === 'master';
    const hasPanitiaRights = profil?.assignments?.some(a => a.entity_id === 'panitia_voting' && a.eventId === eventId);
    const isRoleActive = activeRole?.entity_id === 'panitia_voting' && activeRole?.eventId === eventId;
    const isAuthorized = isMaster || hasPanitiaRights;
    const { event, status: eventStatus } = useEventDoc(eventId, isAuthorized, 'pages/panitia/PanitiaKelolaKandidat');
    // Kunci menurut firestore.rules (panitiaLiveEditOk): event berstatus 'selesai' dikunci untuk panitia, dan begitu SUARA PERTAMA masuk
    // (lastVote ada) kandidat/slotAktif terkunci. Sebelum suara pertama KPU bebas menyiapkan kandidat walau jadwal sudah lewat. Master selalu bebas.
    const closedLock = event?.status === 'selesai' && !isMaster;
    const voteLock = !!event && 'lastVote' in event && !isMaster;
    const readOnly = closedLock || voteLock;
    const lockReason = closedLock
        ? 'Event sudah ditutup (selesai): daftar kandidat hanya dapat diubah Master.'
        : 'Suara pertama sudah masuk: daftar kandidat, nomor urut, dan foto terkunci untuk panitia demi menjaga keabsahan hasil. Hanya Master yang dapat mengubahnya.';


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
        const unsub = onSnapshot(hasilRef(eventId), (snap) => setHasilData(snap.exists() ? snap.data() : null), (error) => { reportSnapshotError(error, 'pages/panitia/PanitiaKelolaKandidat'); setHasilData(null); });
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
    const fotoInputRef = useRef(null);

    // Esc menutup modal form / pratinjau (modal konfirmasi ditangani ConfirmDialog sendiri)
    useEffect(() => {
        if (!editData && !detailKandidat) return undefined;
        const onKey = (e) => { if (e.key === 'Escape' && !loading.save) { setEditData(null); setDetailKandidat(null); } };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [editData, detailKandidat, loading.save]);

    // Lepas blob URL pratinjau foto yang sudah tidak dipakai
    useEffect(() => () => { if (kandidatFotoPreview) URL.revokeObjectURL(kandidatFotoPreview); }, [kandidatFotoPreview]);

    useEffect(() => {
        if (event?.kandidat) {
            setKandidatList([...event.kandidat].sort((a, b) => (a.nomorUrut || 0) - (b.nomorUrut || 0)));
        }
    }, [event]);

    // SVG Placeholder Minimalis
    const placeholderFoto = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%23f1f5f9"/><path d="M200 120c-22.1 0-40 17.9-40 40s17.9 40 40 40 40-17.9 40-40-17.9-40-40-40zm0 100c-44.2 0-120 22.1-120 60v40h240v-40c0-37.9-75.8-60-120-60z" fill="%23cbd5e1"/></svg>';
    
    const showToast = (message) => setToastMessage(message);

    const openKandidatModal = (kandidat = null) => {
        if (readOnly) return showToast(lockReason);
        setKandidatFotoFile(null);
        setKandidatFotoPreview('');
        // Data kandidat lama/impor bisa tidak punya semua kolom: beri isian kosong agar jendela sunting tidak jatuh.
        if (kandidat) setEditData({ ...kandidat, nama: kandidat.nama || '', visiMisi: kandidat.visiMisi || '', fotoUrl: kandidat.fotoUrl || '' });
        else {
            const slot = nextFreeSlot(kandidatList);
            if (!slot) return showToast(`Maksimal ${MAX_KANDIDAT} kandidat per pemilihan.`);
            setEditData({ id: Date.now(), nama: '', visiMisi: '', fotoUrl: '', slot, nomorUrut: kandidatList.length + 1 });
        }
    };

    const handleSaveKandidat = async () => {
        if (loading.save) return;
        if (readOnly) return showToast(lockReason);
        const nama = editData.nama.trim().replace(/\s+/g, ' ');
        const visiMisi = editData.visiMisi.trim();
        if (!nama) return showToast("Nama kandidat/paslon wajib diisi.");
        if (!visiMisi) return showToast("Dokumen Visi & Misi wajib diisi.");
        if (visiMisi.length > MAX_VISI_MISI) return showToast(`Visi & Misi terlalu panjang (maksimal ${MAX_VISI_MISI} karakter).`);
        if (kandidatList.some(k => k.id !== editData.id && (k.nama || '').trim().replace(/\s+/g, ' ').toLowerCase() === nama.toLowerCase())) {
            return showToast(`Sudah ada kandidat bernama "${nama}". Gunakan nama yang berbeda agar tidak tertukar di surat suara.`);
        }
        setLoading(prev => ({...prev, save: true}));

        try {
            // Kalau ada file foto BARU dipilih untuk kandidat ini, upload dulu ke Drive
            // sebelum di-assemble ke finalList. Kalau tidak ada file baru, fotoUrl lama
            // (base64/URL existing) dipakai apa adanya.
            let fotoUrlFinal = editData.fotoUrl || placeholderFoto;
            if (kandidatFotoFile) {
                try {
                    fotoUrlFinal = await uploadToGoogleDrive(kandidatFotoFile, ["E-Voting", eventId, "Kandidat"], true);
                } catch (uploadError) {
                    console.error('[Kandidat] unggah foto gagal:', uploadError);
                    throw new Error('Foto gagal diunggah ke penyimpanan. Periksa koneksi lalu coba lagi (data kandidat belum disimpan).');
                }
            }

            // slot = penghubung kandidat ke hitungan suara di hasil/suara (dikunci firestore.rules); tidak boleh berubah
            const { suara: _suaraLama, ...editBersih } = editData; // eslint-disable-line no-unused-vars
            const nomorUrut = parseInt(editBersih.nomorUrut, 10) || kandidatList.length + 1;
            const dataToSave = { ...editBersih, nomorUrut, nama, visiMisi, slot: editData.slot || nextFreeSlot(kandidatList), fotoUrl: fotoUrlFinal };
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
        } catch (error) {
            console.error('[Kandidat] simpan gagal:', error);
            showToast(error?.message === 'slot-penuh' ? `Maksimal ${MAX_KANDIDAT} kandidat per pemilihan.` : `Gagal menyimpan data kandidat. ${describeError(error) || (error?.message || '')}`.trim());
        }
        finally { setLoading(prev => ({...prev, save: false})); }
    };
    
    // PERBAIKAN (2026-07-29): kalau kandidat sudah punya suara masuk, hapus DIBLOKIR total
    // (bukan cuma diperingatkan seperti sebelumnya). Turnout/abstain di HasilPemilihan.jsx &
    // PanitiaRingkasan.jsx dihitung dari selisih (pemilih yang sudah memilih - total suara
    // kandidat), jadi menghapus kandidat yang sudah bersuara membuat pemilihnya salah tercatat
    // sebagai golput -- permanen, tanpa jejak, karena tidak ada Cloud Functions/transaction
    // lintas koleksi di arsitektur ini untuk memperbaikinya secara aman.
    const confirmHapusKandidat = (kandidatId, kandidatNama) => {
        if (readOnly) { showToast(lockReason); return; }
        // Hitungan suara v2 harus terbaca dulu: kalau gagal dimuat, "suara 0" yang tampil palsu dan kandidat bersuara bisa terhapus.
        if (isV2(event) && !tally.available) { showToast("Hitungan suara belum bisa dibaca, jadi penghapusan ditunda demi keamanan data. Muat ulang halaman atau hubungi Master."); return; }
        const kandidat = tally.kandidat.find(k => k.id === kandidatId);
        if (kandidat && (kandidat.suara || 0) > 0) {
            showToast("Kandidat ini sudah menerima suara dan tidak bisa dihapus untuk menjaga integritas data. Gunakan status nonaktif/diskualifikasi jika kandidat mengundurkan diri.");
            return;
        }
        setModalState({ isOpen: true, title: 'Hapus Pasangan Calon', message: `Anda akan menghapus "${kandidatNama}" dari sistem. Kandidat ini belum menerima suara sehingga aman untuk dihapus. Lanjutkan?`, onConfirm: () => handleHapusKandidat(kandidatId, kandidatNama), confirmText: 'Hapus Kandidat' });
    };

    const handleHapusKandidat = async (kandidatId, kandidatNama) => {
        if (loading.hapus) return;
        if (readOnly) { showToast(lockReason); return; }
        if (isV2(event) && !tally.available) { showToast("Hitungan suara belum bisa dibaca; penghapusan dibatalkan."); return; }
        // Cek ulang di sini (bukan cuma di confirmHapusKandidat) sebagai jaga-jaga kalau suara
        // masuk realtime di antara modal konfirmasi dibuka dan tombol "Ya" ditekan.
        const kandidat = tally.kandidat.find(k => k.id === kandidatId);
        if (kandidat && (kandidat.suara || 0) > 0) {
            showToast("Kandidat ini sudah menerima suara dan tidak bisa dihapus untuk menjaga integritas data.");
            return;
        }
        const kandidatBaru = kandidatList.filter(k => k.id !== kandidatId).map((k, index) => ({ ...k, nomorUrut: index + 1 }));
        setLoading(prev => ({...prev, hapus: true}));
        try {
            await updateDoc(doc(db, 'pemilihan_events', eventId), { kandidat: kandidatBaru, slotAktif: slotAktifOf(kandidatBaru) });
            await logActivity(`Menghapus kandidat "${kandidatNama}"`);
            showToast('Kandidat berhasil dikeluarkan dari sistem.');
        } catch (error) { console.error('[Kandidat] hapus gagal:', error); showToast(`Sistem gagal menghapus kandidat. ${describeError(error)}`.trim()); }
        finally { setLoading(prev => ({...prev, hapus: false})); }
    };

    const handleFotoChange = async (e) => {
        const file = e.target.files[0];
        e.target.value = '';   // memilih berkas yang sama dua kali tetap memicu onChange
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast("Berkas harus berupa gambar (JPG/PNG)."); return; }
        if (file.size > MAX_FOTO_MB * 1024 * 1024) { showToast(`Ukuran foto terlalu besar (maksimal ${MAX_FOTO_MB} MB).`); return; }
        setLoading(prev => ({...prev, photo: true}));
        try {
            // Standardisasi ukuran ke width 400px, simpan sebagai File di state lokal +
            // preview via blob URL. Upload ke Drive baru dieksekusi saat handleSaveKandidat.
            const resizedFile = await resizeImageToFile(file, 400, 0.8);
            setKandidatFotoFile(resizedFile);
            setKandidatFotoPreview(URL.createObjectURL(resizedFile));
        } catch (error) {
            showToast("Gagal memproses gambar. Pastikan berkas berupa foto (JPG/PNG).");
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
            {toastMessage && <Toast message={toastMessage} duration={Math.min(10000, 3000 + toastMessage.length * 45)} onClose={() => setToastMessage('')} />}
            <ConfirmDialog
                open={!!modalState.isOpen}
                title={modalState.title}
                message={modalState.message}
                confirmLabel={modalState.confirmText || 'Ya, Lanjutkan'}
                cancelLabel="Batalkan"
                onConfirm={() => { const fn = modalState.onConfirm; setModalState({ isOpen: false }); if (fn) fn(); }}
                onCancel={() => setModalState({ isOpen: false })}
            />

            {/* --- MODAL FORM KANDIDAT --- */}
            {editData && (
                <div className="modal-overlay">
                    <div className="modal-content modal-lg" role="dialog" aria-modal="true" aria-label="Form kandidat">
                        <div className="modal-header-with-close">
                            <h3 className="modal-title">{kandidatList.some(k => k.id === editData.id) ? 'Edit Profil' : 'Registrasi'} Paslon</h3>
                            <button type="button" aria-label="Tutup" onClick={() => setEditData(null)} disabled={loading.save} className="button-icon-close"><X size={20} /></button>
                        </div>
                        
                        <div className="modal-body-scroll">
                            <div className="modal-form-grid">
                                <div className="form-group flex-3">
                                    <label className="input-label" htmlFor="kandidat-nama"><User size={14}/> Nama Kandidat/Paslon</label>
                                    <input id="kandidat-nama" maxLength={MAX_NAMA} className="form-input" placeholder="Cth: Satria & Bima" value={editData.nama} onChange={(e) => setEditData(prev => ({ ...prev, nama: e.target.value }))} autoFocus />
                                </div>
                                <div className="form-group flex-1">
                                    <label className="input-label" htmlFor="kandidat-nomor">Nomor Urut</label>
                                    <input id="kandidat-nomor" className="form-input input-number" type="number" inputMode="numeric" min="1" max={MAX_KANDIDAT} aria-describedby="kandidat-nomor-hint"
                                        value={editData.nomorUrut} onChange={(e) => setEditData(prev => ({ ...prev, nomorUrut: e.target.value === '' ? '' : (parseInt(e.target.value, 10) || 1) }))} />
                                </div>
                            </div>
                            <p id="kandidat-nomor-hint" className="field-hint">Urutan akhir disusun otomatis dari nomor yang diisi (nomor ganda atau terlalu besar tetap dirapikan menjadi 1, 2, 3, ...).</p>

                            <div className="form-group mt-16">
                                <label className="input-label" htmlFor="kandidat-visimisi"><AlignLeft size={14}/> Dokumen Visi & Misi</label>
                                <textarea id="kandidat-visimisi" className="form-input textarea-tall" maxLength={MAX_VISI_MISI} placeholder="Tuliskan penjabaran visi dan misi..." value={editData.visiMisi} onChange={(e) => setEditData(prev => ({ ...prev, visiMisi: e.target.value }))} />
                                <p className="field-hint counter">{editData.visiMisi.length}/{MAX_VISI_MISI} karakter</p>
                            </div>
                            
                            <div className="form-group mt-16">
                                <span className="input-label"><ImagePlus size={14}/> Potret Resmi</span>
                                <div className="photo-upload-container">
                                    <div className="image-preview-wrapper">
                                        <img src={kandidatFotoPreview || editData.fotoUrl || placeholderFoto} alt={`Pratinjau foto ${editData.nama || 'kandidat'}`} className="image-preview"/>
                                    </div>
                                    <div className="upload-actions">
                                        <p className="upload-info">Gunakan foto dengan rasio potret (3:4) berlatar belakang polos untuk hasil terbaik. Sistem otomatis melakukan kompresi ukuran.</p>
                                        <button type="button" className="btn btn-secondary upload-button" onClick={() => fotoInputRef.current && fotoInputRef.current.click()} disabled={loading.photo || loading.save}>
                                            {loading.photo ? 'Memproses Citra...' : 'Pilih Foto dari Perangkat'}
                                        </button>
                                        <input id="photo-upload" ref={fotoInputRef} type="file" accept="image/*" aria-label="Berkas foto kandidat" onChange={handleFotoChange} className="sr-only-input" tabIndex={-1} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions mt-24 border-top-actions">
                            <button onClick={() => setEditData(null)} className="btn btn-secondary" disabled={loading.save}>Batalkan</button>
                            <button onClick={handleSaveKandidat} className="btn btn-primary" disabled={loading.save || readOnly}>{loading.save ? 'Menyimpan...' : 'Simpan Profil Kandidat'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL VISI MISI VIEW --- */}
            {detailKandidat && (
                <div className="modal-overlay" onClick={() => setDetailKandidat(null)}>
                    <div className="modal-content modal-md" role="dialog" aria-modal="true" aria-label="Dokumen visi dan misi" onClick={(e) => e.stopPropagation()}>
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
                {readOnly && (
                    <div className="locked-banner" role="status"><Lock size={18} aria-hidden="true" /><span>{lockReason} Anda tetap dapat melihat pratinjau visi &amp; misi.</span></div>
                )}
                {!readOnly && isMaster && event && 'lastVote' in event && (
                    <div className="locked-banner info" role="status"><Lock size={18} aria-hidden="true" /><span>Suara pertama sudah masuk. Panitia tidak dapat lagi mengubah kandidat; sebagai Master Anda masih bisa, tetapi perubahan sekarang memengaruhi surat suara yang sedang dipakai.</span></div>
                )}
                <header className="page-header">
                    <div>
                        <h1 className="page-title">Direktori Kandidat</h1>
                        <p className="page-subtitle">Kelola paslon, dokumen visi misi, dan atur nomor urut pemilihan.</p>
                    </div>
                    <div className="header-actions">
                        <button onClick={() => openKandidatModal()} className="btn btn-primary" disabled={readOnly} title={readOnly ? lockReason : undefined}><Plus size={18} aria-hidden="true" /> Daftarkan Kandidat</button>
                    </div>
                </header>
                
                {kandidatList.length === 0 ? (
                    <div className="empty-state">
                        <User size={56} />
                        <h3 className="empty-title">Data Paslon Kosong</h3>
                        <p>Belum ada satupun kandidat yang didaftarkan ke dalam bursa pemilihan sistem ini.</p>
                        <button onClick={() => openKandidatModal()} className="btn btn-primary" style={{marginTop: 16}} disabled={readOnly} title={readOnly ? lockReason : undefined}><Plus size={18} aria-hidden="true" /> Mulai Daftarkan</button>
                    </div>
                ) : (
                    <div className="kandidat-grid">
                        {kandidatList.map(k => (
                            <div key={k.id} className="kandidat-card">
                                <div className="nomor-badge">No. Urut {k.nomorUrut}</div>
                                <div className="card-image-wrapper">
                                    <img src={k.fotoUrl || placeholderFoto} alt={`Foto ${k.nama}`} className="card-image" loading="lazy" onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = placeholderFoto; } }} />
                                </div>
                                <div className="card-content">
                                    <h4 className="card-title-lg">{k.nama}</h4>
                                    
                                    <button onClick={() => setDetailKandidat(k)} className="btn-outline-primary btn-fluid mb-16" aria-label={`Pratinjau Visi & Misi ${k.nama}`}>
                                        <AlignLeft size={16} aria-hidden="true" /> Pratinjau Visi & Misi
                                    </button>

                                    <div className="card-action-row">
                                        <button onClick={() => openKandidatModal(k)} className="btn-action-text text-primary" disabled={readOnly} title={readOnly ? lockReason : undefined} aria-label={`Sunting ${k.nama}`}>
                                            <Edit size={16} aria-hidden="true" /> Sunting
                                        </button>
                                        <button onClick={() => confirmHapusKandidat(k.id, k.nama)} className="btn-action-text text-danger" disabled={readOnly || loading.hapus} title={readOnly ? lockReason : undefined} aria-label={`Eliminasi ${k.nama}`}>
                                            <Trash2 size={16} aria-hidden="true" /> Eliminasi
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