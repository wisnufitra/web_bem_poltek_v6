import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebase/firebaseConfig"; 
import { useAdmin } from '../layouts/AdminLayout'; // Mengambil Data dari Layout
import { collection, onSnapshot, addDoc, deleteDoc, updateDoc, doc, getDocs, getDoc, query, writeBatch } from "firebase/firestore";
import { resizeImageToFile, uploadToGoogleDrive } from "../utils/driveUpload";

import {
  History,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Phone,
  Instagram,
  Save,
  Loader2,
  ArrowLeft,
  Building2,
  UserPlus,
  Search,
  Linkedin,
  Link as LinkIcon,
  Edit2,
  Trash2,
  ShieldCheck,
  UserX,
  Unlink,
  ChevronUp,
  ChevronDown,
  EyeOff,
  BarChart3,
  UploadCloud,
  Users,
  Pencil,
  Hash,
  GraduationCap,
  X,
  ArrowRightLeft,
  ShieldAlert,
} from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { periodeValid, periodeDariTanggal } from '../utils/periode';
import { notify, confirmAsync } from '../utils/notify';
import InlineCss from '../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './AdminStruktur.styles';

const AdminStruktur = () => {
    const navigate = useNavigate();
    
    // 1. AMBIL PROFIL & ROLE DARI CONTEXT (MENGGANTIKAN BENTENG KEAMANAN LAMA)
    const { activeRole, profil } = useAdmin();
    
    // Tentukan apakah user ini berhak mengakses halaman (Hanya Master atau BEM Pusat)
    const isAuthorized = profil?.role_global === 'master' || activeRole?.entity_id === 'bem_pusat';
    
    // --- STATE UTAMA ---
    const [loading, setLoading] = useState(true);
    const [kabinetList, setKabinetList] = useState([]);
    const [selectedKabinet, setSelectedKabinet] = useState(null);
    const [metadataMaster, setMetadataMaster] = useState({});
    const [activeTab, setActiveTab] = useState('pengurus');
    
    // --- STATE PENGURUS & PEMBINA ---
    const [divisiList, setDivisiList] = useState([]);
    const [pembinaList, setPembinaList] = useState([]);
    const [usersMaster, setUsersMaster] = useState([]); 
    
    // --- STATE UI & FORM ---
    const [showAddForm, setShowAddForm] = useState(false);
    const [newPeriode, setNewPeriode] = useState({ namaKabinet: '', tahunPeriode: '', orgId: '' });
    const [showAddDivisi, setShowAddDivisi] = useState(false);
    const [newDivisiName, setNewDivisiName] = useState('');
    const [toast, setToast] = useState('');
    const [searchTermAnggota, setSearchTermAnggota] = useState('');

    // --- STATE MODAL ANGGOTA ---
    const [modalMode, setModalMode] = useState(null); 
    const [activeDivisiId, setActiveDivisiId] = useState(null);
    const [activeAnggotaIndex, setActiveAnggotaIndex] = useState(null);
    const [formData, setFormData] = useState({ 
        uid: '', jabatanOption: '', jabatanCustom: '', fotoResmi: '', namaLegacy: '', prodiLegacy: '', targetDivisiId: '' 
    });
    const [searchUser, setSearchUser] = useState('');
    const [isJabatanManual, setIsJabatanManual] = useState(false);

    // --- STATE UPLOAD FOTO ANGGOTA (Drive, belum diupload sampai Simpan) ---
    const [anggotaFotoFile, setAnggotaFotoFile] = useState(null);
    const [anggotaFotoPreview, setAnggotaFotoPreview] = useState('');
    const [savingAnggota, setSavingAnggota] = useState(false);

    // --- STATE MODAL PEMBINA ---
    const [modalPembina, setModalPembina] = useState(false);
    const [pembinaForm, setPembinaForm] = useState(null);

    // --- STATE UPLOAD FOTO PEMBINA (Drive, belum diupload sampai Simpan) ---
    const [pembinaFotoFile, setPembinaFotoFile] = useState(null);
    const [pembinaFotoPreview, setPembinaFotoPreview] = useState('');
    const [savingPembina, setSavingPembina] = useState(false);

    const [confirmDialog, setConfirmDialog] = useState({ 
        isOpen: false, title: '', message: '', actionText: '', onConfirm: null, type: 'primary' 
    });

    const showConfirm = (title, message, actionText, type, onConfirm) => {
        setConfirmDialog({ isOpen: true, title, message, actionText, onConfirm, type });
    };
    
    const closeConfirm = () => setConfirmDialog(prev => ({ ...prev, isOpen: false }));

    // ==========================================
    // 2. FETCH DATA (HANYA JIKA LOLOS OTORISASI)
    // ==========================================
    useEffect(() => {
        if (!isAuthorized) {
            setLoading(false);
            return; 
        }

        const fetchInitialData = async () => {
            const docRef = doc(db, 'master_metadata', 'organization_structure');
            const snap = await getDoc(docRef);
            if (snap.exists() && snap.data().entities) {
                setMetadataMaster(snap.data().entities);
                if(Object.keys(snap.data().entities).length > 0) {
                    setNewPeriode(prev => ({...prev, orgId: Object.keys(snap.data().entities)[0]}));
                }
            }
            const userSnap = await getDocs(collection(db, "users"));
            setUsersMaster(userSnap.docs.map(d => ({ uid: d.id, ...d.data() })));
        };
        fetchInitialData();

        const qKabinet = query(collection(db, "kabinet"));
        const unsubKabinet = onSnapshot(qKabinet, (snapshot) => {
            const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => String(b.tahunPeriode || '').localeCompare(String(a.tahunPeriode || '')));
            setKabinetList(list);
            if (list.length > 0 && !selectedKabinet) setSelectedKabinet(list.find(k => k.isActive) || list[0]);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/AdminStruktur'); setLoading(false); });

        const qPembina = query(collection(db, "pembina"));
        const unsubPembina = onSnapshot(qPembina, (snapshot) => {
            setPembinaList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'pages/AdminStruktur'); });

        return () => { unsubKabinet(); unsubPembina(); };
    }, [isAuthorized, navigate, selectedKabinet]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!selectedKabinet || !isAuthorized) return;
        const qDivisi = query(collection(db, "kabinet", selectedKabinet.id, "divisi"));
        const unsubDivisi = onSnapshot(qDivisi, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            
            // --- LOGIKA SORTING BARU ---
            list.sort((a, b) => {
                if (a.orderIndex !== undefined && b.orderIndex !== undefined) {
                    return a.orderIndex - b.orderIndex;
                }
                const orgMeta = metadataMaster[selectedKabinet.orgId]?.divisions || [];
                const idxA = orgMeta.indexOf(a.namaDivisi);
                const idxB = orgMeta.indexOf(b.namaDivisi);
                return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
            });
            // ---------------------------
            
            setDivisiList(list);
        }, (error) => { reportSnapshotError(error, 'pages/AdminStruktur'); });
        return () => unsubDivisi();
    }, [selectedKabinet, metadataMaster, isAuthorized]);

    const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    // ==========================================
    // 3. ANALITIK MINI & FILTER PENCARIAN 
    // ==========================================
    const stats = useMemo(() => {
        let total = 0; let linked = 0; const prodiMap = {};
        divisiList.forEach(div => {
            (div.anggota || []).forEach(ang => {
                total++;
                if (ang.uid) linked++;
                const userAkun = ang.uid ? usersMaster.find(u => u.uid === ang.uid) : null;
                const prodiRaw = (userAkun?.prodi || ang.prodiLegacy || '').trim();
                const prodiLabel = prodiRaw === '' ? 'Tidak Disebutkan' : prodiRaw;
                
                prodiMap[prodiLabel] = (prodiMap[prodiLabel] || 0) + 1;
            });
        });
        const persentase = total > 0 ? Math.round((linked / total) * 100) : 0;
        
        return { total, linked, persentase, prodiMap };
    }, [divisiList, usersMaster]);

    const filteredDivisiList = useMemo(() => {
        if (!searchTermAnggota.trim()) return divisiList;
        const lowerSearch = searchTermAnggota.toLowerCase();
        
        return divisiList.map(divisi => {
            const filteredAnggota = (divisi.anggota || []).filter(ang => {
                const isLinked = !!ang.uid;
                const userAkun = isLinked ? usersMaster.find(u => u.uid === ang.uid) : null;
                const namaTampil = isLinked ? (userAkun?.namaTampilan || '') : (ang.namaLegacy || '');
                const jabatan = ang.jabatan || '';
                return namaTampil.toLowerCase().includes(lowerSearch) || jabatan.toLowerCase().includes(lowerSearch);
            });
            return { ...divisi, anggota: filteredAnggota };
        }).filter(divisi => divisi.anggota.length > 0 || divisi.namaDivisi.toLowerCase().includes(lowerSearch));
    }, [divisiList, searchTermAnggota, usersMaster]);


    // ==========================================
    // 4. MANAJEMEN PERIODE & DIVISI
    // ==========================================
    const handleTambahPeriode = async (e) => {
        e.preventDefault();
        const namaKabinet = newPeriode.namaKabinet.trim();
        const tahunPeriode = newPeriode.tahunPeriode.trim();
        if (!periodeValid(tahunPeriode)) return notify(`Tahun periode harus berformat ${periodeDariTanggal()} (tahun kedua = tahun pertama + 1).`, 'error');
        if (kabinetList.some(k => k.orgId === newPeriode.orgId && String(k.tahunPeriode || '').trim() === tahunPeriode)) return notify(`Periode ${tahunPeriode} untuk organisasi ini sudah ada.`, 'error');
        try {
            const kabinetRef = await addDoc(collection(db, "kabinet"), {
                namaKabinet, tahunPeriode,
                isActive: false, orgId: newPeriode.orgId, createdAt: new Date().toISOString()
            });

            const orgMeta = metadataMaster[newPeriode.orgId];
            if (orgMeta && orgMeta.divisions) {
                const batch = writeBatch(db);
                orgMeta.divisions.forEach(divName => {
                    const divisiRef = doc(collection(db, "kabinet", kabinetRef.id, "divisi"));
                    batch.set(divisiRef, { namaDivisi: divName, anggota: [] });
                });
                await batch.commit();
            }
            setShowAddForm(false);
            setNewPeriode({ namaKabinet: '', tahunPeriode: '', orgId: Object.keys(metadataMaster)[0] || '' });
            showToast("Periode baru berhasil dibuat!");
        } catch (error) { console.error(error); notify("Gagal membuat periode.", "error"); }
    };

    const handleTambahDivisiKustom = async (e) => {
        e.preventDefault();
        if (!newDivisiName.trim()) return;
        try {
            await addDoc(collection(db, "kabinet", selectedKabinet.id, "divisi"), {
                namaDivisi: newDivisiName, anggota: []
            });
            setNewDivisiName(''); setShowAddDivisi(false);
            showToast("Divisi khusus berhasil ditambahkan!");
        } catch (error) { console.error(error); notify("Gagal menambah divisi.", "error"); }
    };

    const hapusDivisiKustom = async (divisiId, namaDivisi) => {
        if (!await confirmAsync(`Yakin ingin membubarkan divisi "${namaDivisi}" dan menghapus seluruh anggotanya secara permanen?`)) return;
        try {
            await deleteDoc(doc(db, "kabinet", selectedKabinet.id, "divisi", divisiId));
            showToast("Divisi berhasil dibubarkan.");
        } catch (error) { console.error(error); notify("Gagal menghapus divisi.", "error"); }
    };

    const toggleStatusPublik = async (kabinetId, statusSekarang) => {
        const pesan = statusSekarang ? "Sembunyikan kabinet ini dari publik?" : "Tampilkan kabinet ini ke publik? (Kabinet lain akan disembunyikan)";
        if (!await confirmAsync(pesan)) return;
        try {
            const batch = writeBatch(db);
            kabinetList.forEach(k => {
                const ref = doc(db, "kabinet", k.id);
                batch.update(ref, { isActive: statusSekarang ? false : (k.id === kabinetId) });
            });
            await batch.commit();
            showToast("Status publikasi diperbarui.");
        } catch (error) { console.error(error); notify("Gagal mengubah status.", "error"); }
    };

    // ==========================================
    // 5. MANAJEMEN ANGGOTA 
    // ==========================================
    const openModal = (mode, divisiId, anggotaIndex = null, currentData = null) => {
        setModalMode(mode); setActiveDivisiId(divisiId); setActiveAnggotaIndex(anggotaIndex);
        setSearchUser(''); setIsJabatanManual(false);
        setAnggotaFotoFile(null); setAnggotaFotoPreview('');

        if (currentData) {
            const orgMeta = metadataMaster[selectedKabinet?.orgId] || { positions: [] };
            const isJabatanLainnya = currentData.jabatan && !orgMeta.positions.includes(currentData.jabatan);
            setFormData({
                uid: currentData.uid || '',
                jabatanOption: isJabatanLainnya ? 'Lainnya' : (currentData.jabatan || ''),
                jabatanCustom: isJabatanLainnya ? currentData.jabatan : '',
                fotoResmi: currentData.fotoResmi || '',
                namaLegacy: currentData.namaLegacy || '',
                prodiLegacy: currentData.prodiLegacy || '',
                targetDivisiId: divisiId 
            });
            if (isJabatanLainnya) setIsJabatanManual(true);
        } else {
            setFormData({ uid: '', jabatanOption: '', jabatanCustom: '', fotoResmi: '', namaLegacy: '', prodiLegacy: '', targetDivisiId: divisiId });
        }
    };

    const handleFotoBase64 = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try {
            // Resize/kompres di client, TIDAK langsung upload -- disimpan sebagai File
            // di state lokal + preview via blob URL. Upload ke Drive baru dieksekusi
            // saat tombol Simpan (handleSimpanAnggota / simpanPembina) ditekan.
            const resizedFile = await resizeImageToFile(file, 400, 0.8);
            const previewUrl = URL.createObjectURL(resizedFile);

            if (modalMode) {
                setAnggotaFotoFile(resizedFile);
                setAnggotaFotoPreview(previewUrl);
            } else if (pembinaForm) {
                setPembinaFotoFile(resizedFile);
                setPembinaFotoPreview(previewUrl);
            }
        } catch (error) {
            notify("Gagal memproses gambar.");
        }
    };

    const handleSimpanAnggota = async (e) => {
        e.preventDefault();

        const isMutasi = modalMode === 'EDIT' && formData.targetDivisiId !== activeDivisiId;
        
        let title = modalMode === 'ADD' ? "Tambah Anggota?" : "Simpan Perubahan?";
        let message = modalMode === 'ADD' ? "Tambahkan anggota baru ini ke divisi?" : "Simpan semua perubahan data anggota ini?";
        let actionText = modalMode === 'ADD' ? "Tambahkan" : "Ya, Simpan";
        let type = "primary"; 

        if (isMutasi) {
            const namaDivisiLama = divisiList.find(d => d.id === activeDivisiId)?.namaDivisi;
            const namaDivisiBaru = divisiList.find(d => d.id === formData.targetDivisiId)?.namaDivisi;
            title = "⚠️ Konfirmasi Mutasi";
            message = `Anda yakin ingin memindahkan anggota ini dari divisi ${namaDivisiLama} menuju ${namaDivisiBaru}?`;
            actionText = "Ya, Pindahkan";
            type = "warning"; 
        }

        showConfirm(title, message, actionText, type, async () => {
            setSavingAnggota(true);
            try {
                let jabatanFinal = formData.jabatanOption === 'Lainnya' ? formData.jabatanCustom.trim() : formData.jabatanOption;
                if (!jabatanFinal) jabatanFinal = "Anggota";

                // TAMBAHKAN LOGIKA INI: Ambil data user terkait jika ada
                const linkedUser = formData.uid ? usersMaster.find(u => u.uid === formData.uid) : null;

                // Kalau ada file foto BARU dipilih untuk anggota ini, upload dulu ke Drive
                // sebelum disimpan. Kalau tidak ada file baru (anggota ini tidak ganti foto),
                // fotoResmi lama (base64/URL existing, atau fallback foto akun tertaut) dipakai apa adanya.
                let fotoResmiFinal = formData.fotoResmi || (linkedUser?.foto || '');
                if (anggotaFotoFile) {
                    const namaOrganisasi = metadataMaster[selectedKabinet?.orgId]?.name || selectedKabinet?.namaKabinet || 'Organisasi';
                    const namaDivisiTarget = isMutasi
                        ? (divisiList.find(d => d.id === formData.targetDivisiId)?.namaDivisi || 'Divisi')
                        : (divisiList.find(d => d.id === activeDivisiId)?.namaDivisi || 'Divisi');
                    fotoResmiFinal = await uploadToGoogleDrive(anggotaFotoFile, ["Struktur_Organisasi", namaOrganisasi, namaDivisiTarget], true);
                }

                const finalData = {
                    uid: formData.uid || null,
                    jabatan: jabatanFinal,
                    fotoResmi: fotoResmiFinal,
                    namaLegacy: formData.uid ? (linkedUser?.namaTampilan || '') : formData.namaLegacy,
                    prodiLegacy: formData.uid ? (linkedUser?.prodi || '') : formData.prodiLegacy,
                    // PENTING: Simpan copy datanya di sini agar bisa dibaca publik tanpa login
                    // (dokumen kabinet/*/divisi/* memang public-read, lihat firestore.rules).
                    // PERBAIKAN PRIVASI (2026-07-30): 'nim' SENGAJA TIDAK disalin ke sini lagi --
                    // NIM tidak ada gunanya diketahui publik dan sebelumnya tampil telanjang di
                    // modal profil publik /struktur untuk SEMUA pengurus berakun tertaut. Email/
                    // nohp/sosmed tetap disalin karena memang untuk keperluan kontak publik
                    // (keputusan user, beda kasus dari DPT E-Voting yang seluruhnya privat).
                    // CATATAN ARSITEKTUR: field ini TIDAK bisa dipagari lewat firestore.rules
                    // (Firestore Rules tak bisa validasi field per-elemen di array-of-maps) --
                    // satu-satunya lapisan proteksi adalah disiplin di titik tulis client ini.
                    email: linkedUser?.email || '',
                    nohp: linkedUser?.nohp || '',
                    instagram: linkedUser?.instagram || '',
                    linkedin: linkedUser?.linkedin || '',
                    scholar: linkedUser?.scholar || '',
                    deskripsi: linkedUser?.bio || ''
                };
                if (isMutasi) {
                    const divisiLamaRef = doc(db, "kabinet", selectedKabinet.id, "divisi", activeDivisiId);
                    const divisiLamaData = divisiList.find(d => d.id === activeDivisiId);
                    let arrLama = [...divisiLamaData.anggota];
                    arrLama.splice(activeAnggotaIndex, 1);
                    
                    const divisiBaruRef = doc(db, "kabinet", selectedKabinet.id, "divisi", formData.targetDivisiId);
                    const divisiBaruData = divisiList.find(d => d.id === formData.targetDivisiId);
                    let arrBaru = [...(divisiBaruData.anggota || [])];
                    arrBaru.push(finalData);

                    const batch = writeBatch(db);
                    batch.update(divisiLamaRef, { anggota: arrLama });
                    batch.update(divisiBaruRef, { anggota: arrBaru });
                    await batch.commit();
                    showToast("Mutasi anggota berhasil!");
                } else {
                    const divisiRef = doc(db, "kabinet", selectedKabinet.id, "divisi", activeDivisiId);
                    const targetDivisi = divisiList.find(d => d.id === activeDivisiId);
                    let anggotaArray = [...(targetDivisi.anggota || [])];

                    if (modalMode === 'ADD') anggotaArray.push(finalData);
                    else if (modalMode === 'EDIT' || modalMode === 'LINK') anggotaArray[activeAnggotaIndex] = finalData;

                    await updateDoc(divisiRef, { anggota: anggotaArray });
                    showToast("Data anggota disimpan!");
                }
                setAnggotaFotoFile(null);
                setAnggotaFotoPreview('');
                setModalMode(null);
                closeConfirm();
            } catch (error) { notify("Gagal menyimpan data."); closeConfirm(); }
            finally { setSavingAnggota(false); }
        });
    };

    const hapusAnggota = async (divisiId, anggotaIndex) => {
        showConfirm(
            "Hapus Anggota?", 
            "Anggota ini akan dikeluarkan dari divisi. Tindakan ini tidak dapat dibatalkan.", 
            "Hapus Permanen", 
            "danger", 
            async () => {
                const divisiRef = doc(db, "kabinet", selectedKabinet.id, "divisi", divisiId);
                const targetDivisi = divisiList.find(d => d.id === divisiId);
                let arr = [...targetDivisi.anggota];
                arr.splice(anggotaIndex, 1);
                await updateDoc(divisiRef, { anggota: arr });
                closeConfirm();
            }
        );
    };

    const ubahUrutan = async (divisiId, index, arah) => {
        const targetDivisi = divisiList.find(d => d.id === divisiId);
        let arr = [...targetDivisi.anggota];
        if (arah === 'UP' && index > 0) [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
        else if (arah === 'DOWN' && index < arr.length - 1) [arr[index + 1], arr[index]] = [arr[index], arr[index + 1]];
        else return;
        await updateDoc(doc(db, "kabinet", selectedKabinet.id, "divisi", divisiId), { anggota: arr });
    };

    const ubahUrutanDivisi = async (divisiIndex, arah) => {
        if (!await confirmAsync("Simpan urutan divisi ini? (Catatan: Ini tidak akan mengubah metadata utama)")) return;
        
        let arr = [...divisiList];
        
        if (arah === 'UP' && divisiIndex > 0) {
            [arr[divisiIndex - 1], arr[divisiIndex]] = [arr[divisiIndex], arr[divisiIndex - 1]];
        } else if (arah === 'DOWN' && divisiIndex < arr.length - 1) {
            [arr[divisiIndex + 1], arr[divisiIndex]] = [arr[divisiIndex], arr[divisiIndex + 1]];
        } else {
            return; 
        }

        const batch = writeBatch(db);
        arr.forEach((divisi, index) => {
            const ref = doc(db, "kabinet", selectedKabinet.id, "divisi", divisi.id);
            batch.update(ref, { orderIndex: index }); 
        });

        try {
            await batch.commit();
            setDivisiList(arr); 
            showToast("Urutan divisi berhasil diperbarui!");
        } catch (error) {
            notify("Gagal mengubah urutan divisi.");
        }
    };
    
    // BACKFILL SATU KALI (2026-07-30): sebelum perbaikan ini, handleSimpanAnggota selalu ikut
    // menyalin NIM ke field 'nim' di dokumen kabinet/*/divisi/* (public-read) setiap kali admin
    // menautkan/mengedit anggota -- jadi NIM ratusan pengurus lama sudah kadung tersimpan &
    // tampil publik. Fungsi ini menyapu SEMUA kabinet & divisinya, menghapus field 'nim' dari
    // tiap elemen array anggota yang masih memilikinya. Aman dijalankan berkali-kali (idempotent).
    const [isCleaningNim, setIsCleaningNim] = useState(false);
    const handleBersihkanNimPublik = async () => {
        if (!await confirmAsync('Hapus NIM dari SEMUA data struktur publik (semua kabinet, semua periode)? Data lain (nama/jabatan/foto/kontak) tidak berubah. Aman dijalankan berkali-kali. Lanjutkan?')) return;
        setIsCleaningNim(true);
        try {
            const kabinetSnap = await getDocs(collection(db, "kabinet"));
            let dokumenDiubah = 0, anggotaDibersihkan = 0;
            for (const kabinetDoc of kabinetSnap.docs) {
                const divisiSnap = await getDocs(collection(db, "kabinet", kabinetDoc.id, "divisi"));
                for (const divisiDoc of divisiSnap.docs) {
                    const data = divisiDoc.data();
                    const anggota = data.anggota || [];
                    const jumlahNim = anggota.filter(ang => Object.prototype.hasOwnProperty.call(ang, 'nim')).length;
                    if (jumlahNim > 0) {
                        const anggotaBersih = anggota.map(({ nim, ...rest }) => rest);
                        anggotaDibersihkan += jumlahNim;
                        await updateDoc(doc(db, "kabinet", kabinetDoc.id, "divisi", divisiDoc.id), { anggota: anggotaBersih });
                        dokumenDiubah++;
                    }
                }
            }
            showToast(`Selesai: ${anggotaDibersihkan} data anggota dibersihkan di ${dokumenDiubah} divisi.`);
        } catch (error) {
            notify(`Gagal membersihkan data: ${error.message}`);
        } finally {
            setIsCleaningNim(false);
        }
    };

    const handleUnlink = () => {
        showConfirm(
            "Lepas Tautan Akun?", 
            "Data profil otomatis tidak akan ditarik lagi. Anggota ini akan kembali menjadi data manual.", 
            "Ya, Lepas", 
            "danger", 
            () => {
                setFormData(prev => ({ ...prev, uid: '', namaLegacy: 'User Terlepas' }));
                closeConfirm();
            }
        );
    };

    const simpanPembina = async (e) => {
        e.preventDefault();
        setSavingPembina(true);
        try {
            // Kalau ada file foto BARU dipilih, upload dulu ke Drive. Kalau tidak,
            // foto lama (base64/URL existing) dipakai apa adanya.
            let fotoFinal = pembinaForm.foto || '';
            if (pembinaFotoFile) {
                fotoFinal = await uploadToGoogleDrive(pembinaFotoFile, ["Struktur_Organisasi", "Pembina"], true);
            }
            const dataToSave = { ...pembinaForm, foto: fotoFinal };

            if (dataToSave.id) {
                const { id, ...data } = dataToSave;
                await updateDoc(doc(db, "pembina", id), data);
                showToast("Data pembina diperbarui.");
            } else {
                await addDoc(collection(db, "pembina"), dataToSave);
                showToast("Pembina baru ditambahkan.");
            }
            setPembinaFotoFile(null);
            setPembinaFotoPreview('');
            setModalPembina(false);
        } catch (error) { notify("Gagal menyimpan pembina."); }
        finally { setSavingPembina(false); }
    };
    
    const hapusPembina = async (id) => {
        if(!await confirmAsync("Yakin hapus pembina ini?", { danger: true, confirmLabel: 'Ya, Hapus' })) return;
        try {
            await deleteDoc(doc(db, "pembina", id));
            showToast("Pembina dihapus.");
        } catch (error) { console.error(error); notify("Gagal menghapus pembina.", "error"); }
    };

    const filteredUsersSearch = usersMaster.filter(u => 
        (u.namaTampilan || '').toLowerCase().includes(searchUser.toLowerCase()) || (u.nim || '').includes(searchUser)
    ).slice(0, 5); 

    // ==========================================
    // RENDER: LOADING & BLOKIR AKSES
    // ==========================================
    if (loading) return <div className="page-center"><Loader2 className="animate-spin" size={48} color="#2563eb" /></div>;

    // TAMPILAN BLOKIR (Muncul jika tidak berhak)
    if (!isAuthorized) {
        return (
            <div className="access-denied-wrapper">
                <InlineCss css={INLINE_CSS_1} />
                <div className="denied-card">
                    <ShieldAlert size={80} color="#ef4444" style={{ margin: '0 auto' }} />
                    <h2>Akses Ditolak</h2>
                    <p>Hanya Pengurus BEM yang memiliki wewenang untuk mengakses laman ini.</p>
                    <button className="btn-back-home" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={18}/> Kembali ke Beranda
                    </button>
                </div>
            </div>
        );
    }

    const currentOrgMeta = metadataMaster[selectedKabinet?.orgId] || { positions: [] };

    // ==========================================
    // RENDER: HALAMAN UTAMA
    // ==========================================
    return (
        <div className="struktur-page">
            {toast && <div className="toast">{toast}</div>}

            {/* --- HEADER --- */}
            <header className="page-header">
                <div>
                    <h1 className="page-title">Manajemen Struktur</h1>
                    <p className="page-subtitle">Kelola riwayat kepengurusan, divisi kabinet, dan jajaran pembina secara cerdas.</p>
                </div>
            </header>

            {profil?.role_global === 'master' && (
                <div className="card mb-4" style={{padding: '16px 20px', borderLeft: '4px solid #f59e0b'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap'}}>
                        <div>
                            <h3 style={{margin: '0 0 4px', fontSize: '0.95rem'}}><ShieldAlert size={16} style={{verticalAlign:'-3px', marginRight: 6}}/> Bersihkan NIM dari Data Publik</h3>
                            <p style={{margin: 0, fontSize: '0.85rem', color: '#64748b'}}>
                                NIM sebelumnya ikut tersimpan &amp; tampil di kartu profil publik. Perbaikan (2026-07-30)
                                menghentikan penyimpanan NIM baru -- tombol ini membersihkan data lama di SEMUA kabinet/periode.
                            </p>
                        </div>
                        <button onClick={handleBersihkanNimPublik} className="btn-danger-outline" disabled={isCleaningNim}>
                            {isCleaningNim ? <><Loader2 size={16} className="animate-spin"/> Membersihkan...</> : 'Bersihkan Sekarang'}
                        </button>
                    </div>
                </div>
            )}

            {/* --- TABS --- */}
            <div className="tab-container">
                <button onClick={() => setActiveTab('pengurus')} className={`tab-button ${activeTab === 'pengurus' ? 'active' : ''}`}>Struktur Kabinet</button>
                <button onClick={() => setActiveTab('pembina')} className={`tab-button ${activeTab === 'pembina' ? 'active' : ''}`}>Dewan Pembina</button>
            </div>

            {/* ======================================================== */}
            {/* KONTEN TAB: PENGURUS KABINET                             */}
            {/* ======================================================== */}
            {activeTab === 'pengurus' && (
                <div className="main-layout">
                    {/* SIDEBAR: DAFTAR PERIODE (SEKARANG MENEMPEL/STICKY) */}
                    <div className="sidebar-wrapper">
                        <aside className="sidebar-periode">
                            <div className="card">
                                <div className="card-header-flex">
                                    <h3 className="card-title"><History size={18}/> Riwayat Kabinet</h3>
                                    <button aria-label="Tambah Periode" onClick={() => setShowAddForm(!showAddForm)} className="btn-icon-primary" title="Tambah Periode"><PlusCircle size={20}/></button>
                                </div>
                                
                                {showAddForm && (
                                    <form onSubmit={handleTambahPeriode} className="form-tambah-periode">
                                        <label className="form-label">Pilih Organisasi Induk</label>
                                        <select className="input-sm" value={newPeriode.orgId} onChange={e => setNewPeriode({...newPeriode, orgId: e.target.value})} required>
                                            {Object.keys(metadataMaster).map(key => <option key={key} value={key}>{metadataMaster[key].name || key}</option>)}
                                        </select>
                                        <input maxLength={300} className="input-sm mt-2" placeholder="Nama Kabinet (Contoh: Sinergi)" value={newPeriode.namaKabinet} onChange={e => setNewPeriode({...newPeriode, namaKabinet: e.target.value})} required />
                                        <input maxLength={300} className="input-sm mt-2" placeholder="Tahun (cth: 2026/2027)" value={newPeriode.tahunPeriode} onChange={e => setNewPeriode({...newPeriode, tahunPeriode: e.target.value})} required />
                                        <div className="form-actions mt-2">
                                            <button type="submit" className="btn-sm btn-success">Simpan</button>
                                            <button type="button" onClick={() => setShowAddForm(false)} className="btn-sm btn-secondary-outline">Batal</button>
                                        </div>
                                    </form>
                                )}

                                <div className="periode-list">
                                    {kabinetList.map(kab => (
                                        <div key={kab.id} className={`periode-item ${selectedKabinet?.id === kab.id ? 'selected' : ''}`} onClick={() => setSelectedKabinet(kab)}>
                                            <div className="pi-info">
                                                <h4>{kab.namaKabinet}</h4>
                                                <p>{kab.tahunPeriode} • <span style={{fontSize:'0.7rem', opacity:0.8}}>{metadataMaster[kab.orgId]?.name || 'Org'}</span></p>
                                            </div>
                                            {kab.isActive && <span className="badge-active"><CheckCircle2 size={12}/> Aktif</span>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </aside>
                    </div>

                    {/* MAIN AREA: EDITOR DIVISI */}
                    <main className="editor-area">
                        {selectedKabinet ? (
                            <>
                                {/* PANEL ANALITIK MINI & PENCARIAN (FITUR BARU) */}
                                <div className="dashboard-top-panel mb-4">
                                    <div className="stats-grid">
                                        <div className="stat-card">
                                            <div><p className="stat-title">Total Pengurus</p><p className="stat-value">{stats.total} <span style={{fontSize:'1rem',color:'#64748b',fontWeight:500}}>Orang</span></p></div>
                                            <div className="stat-icon-wrapper"><Users size={24}/></div>
                                        </div>
                                        <div className="stat-card">
                                            <div><p className="stat-title">Digitalisasi (Akun)</p><p className="stat-value">{stats.persentase}%</p></div>
                                            <div className="stat-icon-wrapper"><LinkIcon size={24}/></div>
                                        </div>
                                        
                                        {/* KARTU SEBARAN PRODI (TAMPILAN BARU) */}
                                        <div className="stat-card" style={{ display: 'block' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                                <p className="stat-title">Sebaran Program Studi</p>
                                                <div className="stat-icon-wrapper" style={{ width: 36, height: 36 }}><BarChart3 size={18}/></div>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {Object.keys(stats.prodiMap).length > 0 ? (
                                                    Object.entries(stats.prodiMap)
                                                        .sort((a, b) => b[1] - a[1]) // Urutkan dari jumlah terbanyak
                                                        .slice(0, 4) // Tampilkan maksimal 4 baris agar kartu tidak kepanjangan
                                                        .map(([prodi, count]) => (
                                                            <div key={prodi} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '4px' }}>
                                                                <span style={{ color: '#475569', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80%' }} title={prodi}>
                                                                    {prodi}
                                                                </span>
                                                                <span style={{ fontWeight: 800, color: '#0f172a', background: '#f1f5f9', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem' }}>
                                                                    {count}
                                                                </span>
                                                            </div>
                                                        ))
                                                ) : (
                                                    <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Belum ada data.</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="search-bar-global mt-3">
                                        <Search className="search-icon" size={18}/>
                                        <input maxLength={300} 
                                            type="text" 
                                            placeholder="Cari anggota berdasarkan nama atau jabatan di kabinet ini..." 
                                            value={searchTermAnggota} 
                                            onChange={(e) => setSearchTermAnggota(e.target.value)} 
                                            className="search-input-global"
                                        />
                                        {searchTermAnggota && <button aria-label="Tutup" onClick={() => setSearchTermAnggota('')} className="search-clear"><X size={16}/></button>}
                                    </div>
                                </div>

                                <div className="card">
                                    <div className="editor-header">
                                        <div>
                                            <h2 className="editor-title">{selectedKabinet.namaKabinet}</h2>
                                            <p className="editor-subtitle">
                                                Status: {selectedKabinet.isActive ? <strong style={{color:'#16a34a'}}>Aktif (Ditampilkan di Web)</strong> : <strong style={{color:'#64748b'}}>Disembunyikan / Demisioner</strong>}
                                            </p>
                                        </div>
                                        <button onClick={() => toggleStatusPublik(selectedKabinet.id, selectedKabinet.isActive)} className={selectedKabinet.isActive ? "btn-danger-outline" : "btn-success"}>
                                            {selectedKabinet.isActive ? <><EyeOff size={16}/> Sembunyikan</> : <><CheckCircle2 size={16}/> Publikasikan</>}
                                        </button>
                                    </div>

                                    <div className="editor-body">
                                        {/* TOMBOL TAMBAH DIVISI KUSTOM */}
                                        <div className="mb-4" style={{display:'flex', gap:'12px'}}>
                                            {!showAddDivisi ? (
                                                <button onClick={() => setShowAddDivisi(true)} className="btn-outline-dashed">+ Tambah Divisi Baru (Khusus Periode Ini)</button>
                                            ) : (
                                                <form onSubmit={handleTambahDivisiKustom} style={{display:'flex', gap:'8px', width:'100%'}}>
                                                    <input maxLength={300} autoFocus className="input-field" placeholder="Nama Divisi/Biro Baru..." value={newDivisiName} onChange={e=>setNewDivisiName(e.target.value)} required/>
                                                    <button type="submit" className="btn-primary">Simpan</button>
                                                    <button type="button" onClick={()=>setShowAddDivisi(false)} className="btn-secondary-outline">Batal</button>
                                                </form>
                                            )}
                                        </div>

                                        <div className="divisi-wrapper">
                                            {filteredDivisiList.map((divisi, divIdx) => (
                                                <div key={divisi.id} className="divisi-box">
                                                    <div className="divisi-box-header">
                                                        <h3><Building2 size={18} color="#3b82f6"/> {divisi.namaDivisi}</h3>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                            <div className="order-actions" style={{ flexDirection: 'row', background: '#f8fafc', padding: '2px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                                                <button aria-label="Geser Divisi ke Atas" onClick={() => ubahUrutanDivisi(divIdx, 'UP')} disabled={divIdx === 0 || searchTermAnggota !== ''} title="Geser Divisi ke Atas"><ChevronUp size={16}/></button>
                                                                <button aria-label="Geser Divisi ke Bawah" onClick={() => ubahUrutanDivisi(divIdx, 'DOWN')} disabled={divIdx === filteredDivisiList.length - 1 || searchTermAnggota !== ''} title="Geser Divisi ke Bawah"><ChevronDown size={16}/></button>
                                                            </div>
                                                            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <Building2 size={18} color="#3b82f6"/> {divisi.namaDivisi}
                                                            </h3>
                                                        </div>
                                                        <div style={{display:'flex', gap:'8px'}}>
                                                            {/* Tombol Hapus Divisi (Hanya untuk divisi yg tidak ada di metadata) */}
                                                            {!(metadataMaster[selectedKabinet.orgId]?.divisions || []).includes(divisi.namaDivisi) && (
                                                                <button aria-label="Bubarkan Divisi Ini" onClick={() => hapusDivisiKustom(divisi.id, divisi.namaDivisi)} className="btn-icon-danger" title="Bubarkan Divisi Ini"><Trash2 size={16}/></button>
                                                            )}
                                                            <button onClick={() => openModal('ADD', divisi.id)} className="btn-tambah-anggota"><UserPlus size={16}/> Tambah Anggota</button>
                                                        </div>
                                                    </div>
                                                    
                                                    <div className="anggota-grid">
                                                        {(divisi.anggota || []).map((ang, idx) => {
                                                            const isLinked = !!ang.uid;
                                                            const userAkun = isLinked ? usersMaster.find(u => u.uid === ang.uid) : null;
                                                            
                                                            const rawFoto = ang.fotoResmi || (isLinked ? userAkun?.foto : null);
                                                            const namaTampil = isLinked ? (userAkun?.namaTampilan || 'Terhapus') : ang.namaLegacy;
                                                            const prodiTampil = isLinked ? (userAkun?.prodi || '') : ang.prodiLegacy;
                                                            
                                                            const fotoTampil = rawFoto && rawFoto.trim() !== '' ? rawFoto : `https://ui-avatars.com/api/?name=${encodeURIComponent(namaTampil)}&background=f1f5f9`;

                                                            return (
                                                                <div key={idx} className={`anggota-card ${!isLinked ? 'legacy-card' : ''}`}>
                                                                    <img loading="lazy" decoding="async" src={fotoTampil} alt={namaTampil} className="ac-foto" />
                                                                    <div className="ac-info">
                                                                        <span className="ac-jabatan">{ang.jabatan}</span>
                                                                        <h4 className="ac-nama">{namaTampil}</h4>
                                                                        <p className="ac-prodi">{prodiTampil}</p>
                                                                        <div className="ac-status">
                                                                            {isLinked ? <span className="badge-linked"><ShieldCheck size={12}/> Terhubung</span> : <span className="badge-legacy"><UserX size={12}/> Manual</span>}
                                                                        </div>
                                                                    </div>
                                                                    <div className="ac-actions">
                                                                        <div className="order-actions">
                                                                            <button aria-label="Naik" onClick={() => ubahUrutan(divisi.id, idx, 'UP')} disabled={idx === 0 || searchTermAnggota !== ''}><ChevronUp size={14}/></button>
                                                                            <button aria-label="Buka/tutup" onClick={() => ubahUrutan(divisi.id, idx, 'DOWN')} disabled={idx === divisi.anggota.length - 1 || searchTermAnggota !== ''}><ChevronDown size={14}/></button>
                                                                        </div>
                                                                        <div className="main-actions">
                                                                            {!isLinked && <button aria-label="Tautkan Akun" onClick={() => openModal('LINK', divisi.id, idx, ang)} className="btn-act btn-link" title="Tautkan Akun"><LinkIcon size={14}/></button>}
                                                                            <button aria-label="Edit/Mutasi" onClick={() => openModal('EDIT', divisi.id, idx, ang)} className="btn-act" title="Edit/Mutasi"><Edit2 size={14}/></button>
                                                                            <button aria-label="Hapus" onClick={() => hapusAnggota(divisi.id, idx)} className="btn-act btn-del" title="Hapus"><Trash2 size={14}/></button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                        {(divisi.anggota || []).length === 0 && <p className="text-muted" style={{padding: '0 16px'}}>Belum ada anggota di divisi ini.</p>}
                                                    </div>
                                                </div>
                                            ))}
                                            {filteredDivisiList.length === 0 && <p className="empty-state">Tidak ada anggota yang cocok dengan pencarian Anda.</p>}
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : <div className="empty-state">Pilih periode kabinet di sebelah kiri.</div>}
                    </main>
                </div>
            )}

            {/* ======================================================== */}
            {/* KONTEN TAB: DEWAN PEMBINA                                */}
            {/* ======================================================== */}
            {activeTab === 'pembina' && (
                <div className="pembina-grid">
                    <div className="card">
                        <div className="card-header-flex border-b-none pb-0"><h3 className="card-title">Daftar Pembina Aktif</h3></div>
                        <div className="pembina-container">
                            <button className="btn-outline-dashed mb-4 w-full" onClick={() => {
                                setPembinaForm({
                                    nama: '', jabatan: '', nip: '', golongan: '',
                                    email: '', nohp: '', instagram: '', linkedin: '',
                                    scholar: '', deskripsi: '', foto: ''
                                });
                                setPembinaFotoFile(null);
                                setPembinaFotoPreview('');
                                setModalPembina(true);
                            }}>
                                + Tambah Pembina Baru
                            </button>
                            
                            <div className="anggota-grid">
                                {pembinaList.map((p) => {
                                    const fotoTampil = p.foto && p.foto.trim() !== '' ? p.foto : `https://ui-avatars.com/api/?name=${encodeURIComponent(p.nama)}&background=e0e7ff`;
                                    return (
                                        <div key={p.id} className="anggota-card" style={{flexDirection:'column', textAlign:'center', alignItems:'center'}}>
                                            <img loading="lazy" decoding="async" src={fotoTampil} alt={p.nama} className="ac-foto" style={{width:80, height:80}} />
                                            <h4 className="ac-nama mt-2">{p.nama}</h4>
                                            <p className="ac-jabatan" style={{marginBottom: '8px'}}>{p.jabatan}</p>
                                            
                                            {p.nip && <p style={{fontSize: '0.75rem', color: '#64748b', margin: '0 0 8px 0', fontFamily:'monospace'}}>NIP: {p.nip}</p>}
                                            <div style={{display:'flex', gap: '8px', color: '#94a3b8', marginBottom: '4px'}}>
                                                {p.email && <Mail size={14} title="Email tersedia"/>}
                                                {p.nohp && <Phone size={14} title="No HP tersedia"/>}
                                                {p.linkedin && <Linkedin size={14} title="LinkedIn tersedia"/>}
                                                {p.scholar && <GraduationCap size={14} title="Google Scholar tersedia"/>}
                                            </div>

                                            <div className="pembina-card-actions">
                                                <button onClick={() => {setPembinaForm(p); setPembinaFotoFile(null); setPembinaFotoPreview(''); setModalPembina(true);}} className="btn-card-action btn-edit" title="Edit Data"><Pencil size={14}/> Edit</button>
                                                <button onClick={() => hapusPembina(p.id)} className="btn-card-action btn-delete" title="Hapus"><Trash2 size={14}/> Hapus</button>
                                            </div>
                                        </div>
                                    );
                                })}
                                {pembinaList.length === 0 && <p className="text-muted w-full text-center">Belum ada dewan pembina yang terdaftar.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* MODAL: EDITOR ANGGOTA KABINET (ADD / EDIT / LINK)        */}
            {/* ======================================================== */}
            {modalMode && (
                <div className="modal-overlay" onClick={() => setModalMode(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{modalMode === 'ADD' ? 'Tambah Anggota' : modalMode === 'LINK' ? 'Tautkan Akun' : 'Edit / Mutasi Anggota'}</h3>
                        </div>
                        <form onSubmit={handleSimpanAnggota} className="modal-body">
                            
                            {/* KARTU PROFIL LENGKAP JIKA AKUN SUDAH TERTAUT (Hanya di mode EDIT) */}
                            {modalMode === 'EDIT' && formData.uid && (
                                (() => {
                                    const linkedUser = usersMaster.find(u => u.uid === formData.uid);
                                    if (!linkedUser) return null;
                                    return (
                                        <div className="linked-user-card">
                                            <div className="luc-header">
                                                <div className="luc-h-title"><ShieldCheck size={16}/> Profil Identitas Mahasiswa</div>
                                                <button type="button" onClick={handleUnlink} className="btn-unlink-sm" title="Lepas Tautan"><Unlink size={14}/> Lepas Tautan</button>
                                            </div>
                                            <div className="luc-body" style={{flexDirection: 'column', gap: '8px', padding: '16px'}}>
                                                <div style={{display: 'flex', gap: '16px', alignItems: 'center'}}>
                                                    <img loading="lazy" decoding="async" src={linkedUser.foto || `https://ui-avatars.com/api/?name=${linkedUser.namaTampilan}`} alt="ava" style={{width: '60px', height: '60px', borderRadius: '50%', border: '2px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)'}} />
                                                    <div className="luc-info" style={{flex: 1}}>
                                                        <strong style={{fontSize: '1.1rem'}}>{linkedUser.namaTampilan}</strong>
                                                        <div className="luc-meta"><Hash size={12}/> {linkedUser.nim || '-'} &nbsp; • &nbsp; <GraduationCap size={12}/> {linkedUser.prodi || '-'}</div>
                                                        <div className="luc-meta" style={{color: '#2563eb', fontWeight: 'bold'}}>Role: {linkedUser.role_global?.toUpperCase() || 'MAHASISWA'}</div>
                                                    </div>
                                                </div>
                                                <div className="luc-socials" style={{marginTop: '8px', borderTop: '1px dashed #cbd5e1', paddingTop: '12px'}}>
                                                    {linkedUser.email && <div title="Email"><Mail size={12}/> {linkedUser.email}</div>}
                                                    {linkedUser.nohp && <div title="No HP"><Phone size={12}/> {linkedUser.nohp}</div>}
                                                    {linkedUser.instagram && <div title="Instagram"><Instagram size={12}/> @{linkedUser.instagram.replace('@','')}</div>}
                                                    {linkedUser.linkedin && <div title="LinkedIn"><Linkedin size={12}/> Terhubung</div>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()
                            )}

                            {/* PENCARIAN AKUN */}
                            {(!formData.uid && (modalMode === 'ADD' || modalMode === 'LINK')) && (
                                <div className="form-group link-search-box">
                                    <label>Cari Akun untuk Ditautkan (Opsional)</label>
                                    <div className="search-input-wrap">
                                        <Search size={16} className="search-icon"/>
                                        <input maxLength={300} type="text" placeholder="Ketik nama / NIM..." value={searchUser} onChange={(e) => setSearchUser(e.target.value)} />
                                    </div>
                                    {searchUser && (
                                        <div className="search-results">
                                            {filteredUsersSearch.map(u => (
                                                <div key={u.uid} className={`search-item ${formData.uid === u.uid ? 'selected' : ''}`} onClick={() => setFormData({...formData, uid: u.uid})}>
                                                    <img loading="lazy" decoding="async" src={u.foto || `https://ui-avatars.com/api/?name=${u.namaTampilan}`} alt="u"/>
                                                    <div><strong>{u.namaTampilan}</strong><span>{u.nim}</span></div>
                                                </div>
                                            ))}
                                            {filteredUsersSearch.length === 0 && <div className="p-2 text-center text-sm text-gray-500">Tidak ditemukan.</div>}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MANUAL INPUT FALLBACK */}
                            {!formData.uid && (
                                <div className="form-row-2">
                                    <div className="form-group mt-3">
                                        <label>Nama Lengkap (Manual)</label>
                                        <input maxLength={300} className="input-field" placeholder="Ketik manual..." value={formData.namaLegacy} onChange={e => setFormData({...formData, namaLegacy: e.target.value})} required={!formData.uid}/>
                                    </div>
                                    <div className="form-group mt-3">
                                        <label>Program Studi (Opsional)</label>
                                        <input maxLength={300} className="input-field" placeholder="Ketik prodi..." value={formData.prodiLegacy || ''} onChange={e => setFormData({...formData, prodiLegacy: e.target.value})}/>
                                    </div>
                                </div>
                            )}

                            {/* FITUR MUTASI */}
                            {modalMode === 'EDIT' && (
                                <div className={`mutasi-box ${formData.targetDivisiId !== activeDivisiId ? 'is-mutating' : ''} mt-3`}>
                                    <div className="mutasi-header">
                                        <ArrowRightLeft size={16} />
                                        <label>Pindah Gerbong / Mutasi Divisi</label>
                                    </div>
                                    
                                    <select 
                                        className={`input-field ${formData.targetDivisiId !== activeDivisiId ? 'mutasi-select-active' : ''}`} 
                                        value={formData.targetDivisiId} 
                                        onChange={(e) => setFormData({...formData, targetDivisiId: e.target.value})}
                                    >
                                        {divisiList.map(div => <option key={div.id} value={div.id}>{div.namaDivisi}</option>)}
                                    </select>
                                    
                                    {formData.targetDivisiId !== activeDivisiId ? (
                                        <div className="mutasi-alert">
                                            <AlertTriangle size={18} className="mutasi-alert-icon" />
                                            <div className="mutasi-alert-text">
                                                <strong>Konfirmasi Perpindahan:</strong><br/>
                                                Anggota ini akan resmi dipindahkan dari <span className="badge-divisi">{divisiList.find(d => d.id === activeDivisiId)?.namaDivisi}</span> menuju <span className="badge-divisi">{divisiList.find(d => d.id === formData.targetDivisiId)?.namaDivisi}</span>.
                                            </div>
                                        </div>
                                    ) : (
                                        <small className="mutasi-hint">Ubah opsi di atas jika Anda ingin memindahkan anggota ini ke kementerian/divisi lain.</small>
                                    )}
                                </div>
                            )}

                            {/* PILIHAN JABATAN */}
                            <div className="form-group mt-3">
                                <label>Jabatan di Kabinet <span className="req">*</span></label>
                                <select className="input-field" value={isJabatanManual ? 'Lainnya' : formData.jabatanOption} onChange={(e) => {
                                    if(e.target.value === 'Lainnya'){ setIsJabatanManual(true); setFormData({...formData, jabatanOption: 'Lainnya'}); } 
                                    else { setIsJabatanManual(false); setFormData({...formData, jabatanOption: e.target.value}); }
                                }} required>
                                    <option value="" disabled>-- Pilih Jabatan --</option>
                                    {currentOrgMeta.positions?.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                                    <option value="Lainnya">Lainnya (Ketik Manual)...</option>
                                </select>
                            </div>

                            {/* KETIK JABATAN MANUAL */}
                            {isJabatanManual && (
                                <div className="form-group mt-2">
                                    <input maxLength={300} autoFocus className="input-field" placeholder="Ketik Jabatan Khusus (Cth: Staf Ahli)..." value={formData.jabatanCustom} onChange={(e) => setFormData({...formData, jabatanCustom: e.target.value})} required />
                                </div>
                            )}

                            {/* UPLOAD FOTO RESMI */}
                            <div className="form-group mt-3">
                                <label>Foto Resmi Kabinet (Otomatis Kompres)</label>
                                <div className="upload-box">
                                    {(anggotaFotoPreview || formData.fotoResmi) && <img loading="lazy" decoding="async" src={anggotaFotoPreview || formData.fotoResmi} alt="Preview" className="photo-preview"/>}
                                    <div className="upload-actions">
                                        <label className="btn-upload">
                                            <UploadCloud size={16}/> Pilih Gambar Baru
                                            <input type="file" accept="image/*" onChange={handleFotoBase64} style={{display:'none'}}/>
                                        </label>
                                        <small>Bila kosong, web memakai foto bawaan akun.</small>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button type="button" onClick={() => setModalMode(null)} className="btn-secondary-outline" disabled={savingAnggota}>Batal</button>
                                <button type="submit" className="btn-primary" disabled={savingAnggota}>
                                    {savingAnggota ? <><Loader2 size={16} className="animate-spin"/> Menyimpan...</> : <><Save size={16}/> Simpan</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* MODAL: EDITOR PEMBINA (VERSI LENGKAP)                    */}
            {/* ======================================================== */}
            {modalPembina && pembinaForm && (
                <div className="modal-overlay" onClick={() => setModalPembina(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth: '650px'}}>
                        <div className="modal-header"><h3>{pembinaForm.id ? 'Edit Data Pembina' : 'Tambah Pembina Baru'}</h3></div>
                        
                        <form onSubmit={simpanPembina} className="modal-body">
                            <div className="form-row-2">
                                <div className="form-group">
                                    <label>Nama Lengkap & Gelar <span className="req">*</span></label>
                                    <input maxLength={300} className="input-field" placeholder="Cth: Dr. Ir. Budi, M.T." value={pembinaForm.nama || ''} onChange={(e) => setPembinaForm({...pembinaForm, nama: e.target.value})} required/>
                                </div>
                                <div className="form-group">
                                    <label>Jabatan Organisasi <span className="req">*</span></label>
                                    <input maxLength={300} className="input-field" placeholder="Cth: Pembina BEM" value={pembinaForm.jabatan || ''} onChange={(e) => setPembinaForm({...pembinaForm, jabatan: e.target.value})} required/>
                                </div>
                            </div>

                            <div className="form-row-2">
                                <div className="form-group mt-2">
                                    <label>NIP / NIDN (Opsional)</label>
                                    <input maxLength={300} className="input-field" placeholder="Nomor Induk..." value={pembinaForm.nip || ''} onChange={(e) => setPembinaForm({...pembinaForm, nip: e.target.value})} />
                                </div>
                                <div className="form-group mt-2">
                                    <label>Pangkat / Golongan (Opsional)</label>
                                    <input maxLength={300} className="input-field" placeholder="Cth: Lektor Kepala / IVa" value={pembinaForm.golongan || ''} onChange={(e) => setPembinaForm({...pembinaForm, golongan: e.target.value})} />
                                </div>
                            </div>

                            <div className="form-row-2">
                                <div className="form-group mt-2">
                                    <label>Email (Opsional)</label>
                                    <input maxLength={254} type="email" className="input-field" placeholder="email@polteknuklir.ac.id" value={pembinaForm.email || ''} onChange={(e) => setPembinaForm({...pembinaForm, email: e.target.value})} />
                                </div>
                                <div className="form-group mt-2">
                                    <label>No. WhatsApp / HP (Opsional)</label>
                                    <input maxLength={300} className="input-field" placeholder="0812..." value={pembinaForm.nohp || ''} onChange={(e) => setPembinaForm({...pembinaForm, nohp: e.target.value})} />
                                </div>
                            </div>

                            <div className="form-row-2">
                                <div className="form-group mt-2">
                                    <label>URL LinkedIn (Opsional)</label>
                                    <input maxLength={500} type="url" className="input-field" placeholder="https://linkedin.com/in/..." value={pembinaForm.linkedin || ''} onChange={(e) => setPembinaForm({...pembinaForm, linkedin: e.target.value})} />
                                </div>
                                <div className="form-group mt-2">
                                    <label>Username Instagram (Opsional)</label>
                                    <input maxLength={300} className="input-field" placeholder="Tanpa @ (cth: bem_poltek)" value={pembinaForm.instagram || ''} onChange={(e) => setPembinaForm({...pembinaForm, instagram: e.target.value})} />
                                </div>
                            </div>

                            <div className="form-group mt-2">
                                <label>URL Google Scholar (Opsional)</label>
                                <input maxLength={500} type="url" className="input-field" placeholder="Link ke profil publikasi..." value={pembinaForm.scholar || ''} onChange={(e) => setPembinaForm({...pembinaForm, scholar: e.target.value})} />
                            </div>

                            <div className="form-group mt-2">
                                <label>Deskripsi / Kata Sambutan (Opsional)</label>
                                <textarea className="input-field" rows="3" placeholder="Profil singkat atau pesan dari pembina..." value={pembinaForm.deskripsi || ''} onChange={(e) => setPembinaForm({...pembinaForm, deskripsi: e.target.value})} style={{resize:'vertical'}}></textarea>
                            </div>

                            <div className="form-group mt-3">
                                <label>Foto Profil Pembina</label>
                                <div className="upload-box">
                                    {(pembinaFotoPreview || pembinaForm.foto) && <img loading="lazy" decoding="async" src={pembinaFotoPreview || pembinaForm.foto} alt="Prev" className="photo-preview"/>}
                                    <div className="upload-actions">
                                        <label className="btn-upload">
                                            <UploadCloud size={16}/> Pilih Gambar Baru
                                            <input type="file" accept="image/*" onChange={handleFotoBase64} style={{display:'none'}}/>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer mt-4">
                                <button type="button" onClick={() => setModalPembina(false)} className="btn-secondary-outline" disabled={savingPembina}>Batal</button>
                                <button type="submit" className="btn-primary" disabled={savingPembina}>
                                    {savingPembina ? <><Loader2 size={16} className="animate-spin"/> Menyimpan...</> : <><Save size={16}/> Simpan Data Pembina</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* CUSTOM CONFIRM POPUP (MODAL VERIFIKASI CANTIK)           */}
            {/* ======================================================== */}
            {confirmDialog.isOpen && (
                <div className="modal-overlay" style={{zIndex: 10000}} onClick={closeConfirm}>
                    <div className="modal-content confirm-modal" onClick={e => e.stopPropagation()}>
                        <div className={`confirm-icon-box ${confirmDialog.type}`}>
                            {confirmDialog.type === 'danger' && <Trash2 size={28} />}
                            {confirmDialog.type === 'warning' && <AlertTriangle size={28} />}
                            {confirmDialog.type === 'primary' && <Save size={28} />}
                        </div>
                        <h3 className="confirm-title">{confirmDialog.title}</h3>
                        <p className="confirm-message">{confirmDialog.message}</p>
                        <div className="confirm-actions">
                            <button onClick={closeConfirm} className="btn-secondary-outline" style={{flex: 1}} disabled={savingAnggota}>Batal</button>
                            <button
                                onClick={confirmDialog.onConfirm}
                                className={`btn-${confirmDialog.type}`}
                                style={{flex: 1}}
                                disabled={savingAnggota}
                            >
                                {savingAnggota ? <><Loader2 size={16} className="animate-spin"/> Menyimpan...</> : confirmDialog.actionText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

// --- CSS STYLES ---

export default AdminStruktur;