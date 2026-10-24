import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, onSnapshot, collection, query, where, limit } from 'firebase/firestore';
import { ArrowLeft, Users, Mail, Phone, Instagram, Loader2, Network, ImageIcon, X, Building2 } from 'lucide-react';

const KATEGORI_LABEL = { HIMA: 'Himpunan Mahasiswa', UKM: 'Unit Kegiatan Mahasiswa', BEM: 'Eksekutif Mahasiswa', DPM: 'Dewan Perwakilan Mahasiswa', MM: 'Mahkamah Mahasiswa' };

// Kartu anggota kabinet -- versi ringkas, dipakai khusus di halaman profil organisasi ini.
// PERBAIKAN PRIVASI (2026-07-30): sengaja TIDAK menampilkan NIM (lihat perbaikan yang sama di
// Struktur.jsx/AdminStruktur.jsx) -- email/instagram/linkedin/scholar tetap tampil karena memang
// untuk kontak publik.
const AnggotaCard = ({ anggota, onClick }) => (
    <div onClick={onClick} style={styles.anggotaCard}>
        <img
            src={anggota.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(anggota.nama)}&background=eff6ff&color=1d4ed8&bold=true`}
            alt={anggota.nama}
            style={styles.anggotaFoto}
        />
        <div style={styles.anggotaNama}>{anggota.nama}</div>
        <div style={styles.anggotaJabatan}>{anggota.jabatan}</div>
    </div>
);

const AnggotaModal = ({ anggota, onClose }) => {
    if (!anggota) return null;
    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} style={styles.modalCloseBtn}><X size={20} /></button>
                <img
                    src={anggota.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(anggota.nama)}`}
                    alt={anggota.nama}
                    style={styles.modalFoto}
                />
                <h2 style={styles.modalNama}>{anggota.nama}</h2>
                <p style={styles.modalJabatan}>{anggota.jabatan}</p>
                {anggota.prodi && <p style={styles.modalProdi}>{anggota.prodi}</p>}
                {anggota.deskripsi && <p style={styles.modalDeskripsi}>&ldquo;{anggota.deskripsi}&rdquo;</p>}
                <div style={styles.modalKontakRow}>
                    {anggota.email && <a href={`mailto:${anggota.email}`} style={styles.kontakPill}><Mail size={14} /> Email</a>}
                    {anggota.nohp && <a href={`https://wa.me/${anggota.nohp.replace(/^0/, '62')}`} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Phone size={14} /> WhatsApp</a>}
                    {anggota.instagram && <a href={`https://instagram.com/${anggota.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Instagram size={14} /> Instagram</a>}
                </div>
            </div>
        </div>
    );
};

const GaleriLightbox = ({ url, onClose }) => {
    if (!url) return null;
    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} style={styles.modalCloseBtn}><X size={20} /></button>
                <img src={url} alt="Galeri organisasi" style={styles.lightboxImg} />
            </div>
        </div>
    );
};

const ProfilOrganisasi = () => {
    const { orgId } = useParams();
    const [organisasi, setOrganisasi] = useState(null);
    const [loading, setLoading] = useState(true);

    const [activeKabinet, setActiveKabinet] = useState(null);
    const [divisiList, setDivisiList] = useState([]);
    const [loadingStruktur, setLoadingStruktur] = useState(true);

    const [selectedAnggota, setSelectedAnggota] = useState(null);
    const [lightboxUrl, setLightboxUrl] = useState(null);

    // 1. Data profil organisasi
    useEffect(() => {
        const docRef = doc(db, 'organisasi', orgId);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) setOrganisasi({ id: docSnap.id, ...docSnap.data() });
            else setOrganisasi(null);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [orgId]);

    // 2. Kabinet aktif MILIK organisasi ini secara spesifik (bukan global seperti /struktur --
    // di sana cuma ada 1 organisasi/BEM yang dituju, di sini banyak organisasi jadi wajib
    // difilter where('orgId','==',orgId) supaya tidak salah menampilkan struktur org lain).
    useEffect(() => {
        setLoadingStruktur(true);
        const qKabinet = query(collection(db, 'kabinet'), where('orgId', '==', orgId), where('isActive', '==', true), limit(1));
        const unsub = onSnapshot(qKabinet, (snapshot) => {
            if (!snapshot.empty) {
                setActiveKabinet({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
            } else {
                setActiveKabinet(null);
                setDivisiList([]);
                setLoadingStruktur(false);
            }
        });
        return () => unsub();
    }, [orgId]);

    // 3. Divisi dari kabinet aktif organisasi ini
    useEffect(() => {
        if (!activeKabinet) return;
        const qDivisi = query(collection(db, 'kabinet', activeKabinet.id, 'divisi'));
        const unsub = onSnapshot(qDivisi, (snapshot) => {
            const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => (a.orderIndex ?? 999) - (b.orderIndex ?? 999));
            setDivisiList(list);
            setLoadingStruktur(false);
        });
        return () => unsub();
    }, [activeKabinet]);

    // Sama seperti Struktur.jsx: field yang ditampilkan SENGAJA tidak menyertakan NIM.
    const mergedDivisi = useMemo(() => {
        return divisiList.map(div => ({
            ...div,
            anggota: (div.anggota || []).map(ang => ({
                jabatan: ang.jabatan || 'Anggota',
                nama: ang.namaLegacy || 'Anggota',
                prodi: ang.prodiLegacy || '',
                foto: ang.fotoResmi || '',
                email: ang.email || '',
                nohp: ang.nohp || '',
                instagram: ang.instagram || '',
                deskripsi: ang.deskripsi || '',
            })),
        })).filter(div => div.anggota.length > 0);
    }, [divisiList]);

    const galeriFoto = organisasi?.galeriFoto || [];

    if (loading) return (
        <div style={styles.centerPage}><Loader2 className="animate-spin" size={40} color="#2563eb" /></div>
    );

    if (!organisasi) return (
        <div style={styles.centerPage}>
            <Building2 size={48} color="#94a3b8" />
            <h2 style={{ color: '#0f172a', marginTop: 16 }}>Organisasi Tidak Ditemukan</h2>
            <p style={{ color: '#64748b', marginBottom: 20 }}>Profil organisasi ini tidak tersedia atau sudah dihapus.</p>
            <Link to="/direktori" style={styles.backLink}><ArrowLeft size={16} /> Kembali ke Direktori</Link>
        </div>
    );

    return (
        <div style={styles.page}>
            <div style={styles.container}>
                <Link to="/direktori" style={styles.backLink}><ArrowLeft size={16} /> Kembali ke Direktori</Link>

                <div style={styles.headerCard}>
                    <img
                        src={organisasi.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(organisasi.nama)}&size=150&background=00092f&color=fff`}
                        alt={organisasi.nama}
                        style={styles.headerLogo}
                    />
                    {organisasi.kategori && <span style={styles.kategoriBadge}>{KATEGORI_LABEL[organisasi.kategori] || organisasi.kategori}</span>}
                    <h1 style={styles.headerNama}>{organisasi.nama}</h1>
                    {organisasi.deskripsi && <p style={styles.headerDeskripsi}>{organisasi.deskripsi}</p>}

                    {(organisasi.kontak || organisasi.sosmed) && (
                        <div style={styles.kontakRow}>
                            {organisasi.kontak && (
                                organisasi.kontak.includes('@')
                                    ? <a href={`mailto:${organisasi.kontak}`} style={styles.kontakPill}><Mail size={14} /> {organisasi.kontak}</a>
                                    : <a href={`https://wa.me/${organisasi.kontak.replace(/^0/, '62')}`} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Phone size={14} /> {organisasi.kontak}</a>
                            )}
                            {organisasi.sosmed && <a href={safeHref(organisasi.sosmed)} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Instagram size={14} /> Instagram</a>}
                        </div>
                    )}
                </div>

                {/* --- STRUKTUR KEPENGURUSAN --- */}
                <div style={styles.sectionCard}>
                    <h2 style={styles.sectionTitle}><Network size={20} /> Struktur Kepengurusan</h2>
                    {loadingStruktur ? (
                        <div style={styles.sectionLoading}><Loader2 className="animate-spin" size={28} color="#2563eb" /></div>
                    ) : mergedDivisi.length === 0 ? (
                        <div style={styles.emptyState}>
                            <Users size={36} color="#cbd5e1" />
                            <p>Data struktur kepengurusan organisasi ini belum tersedia.</p>
                        </div>
                    ) : (
                        <>
                            {activeKabinet && <p style={styles.periodeText}>{activeKabinet.namaKabinet} &middot; Periode {activeKabinet.tahunPeriode}</p>}
                            {mergedDivisi.map(divisi => (
                                <div key={divisi.id} style={{ marginBottom: 24 }}>
                                    <h3 style={styles.divisiTitle}>{divisi.namaDivisi}</h3>
                                    <div style={styles.anggotaGrid}>
                                        {divisi.anggota.map((ang, idx) => (
                                            <AnggotaCard key={idx} anggota={ang} onClick={() => setSelectedAnggota(ang)} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>

                {/* --- GALERI KEGIATAN --- */}
                <div style={styles.sectionCard}>
                    <h2 style={styles.sectionTitle}><ImageIcon size={20} /> Galeri Kegiatan</h2>
                    {galeriFoto.length === 0 ? (
                        <div style={styles.emptyState}>
                            <ImageIcon size={36} color="#cbd5e1" />
                            <p>Belum ada foto kegiatan yang diunggah untuk organisasi ini.</p>
                        </div>
                    ) : (
                        <div style={styles.galeriGrid}>
                            {galeriFoto.map((url, idx) => (
                                <img key={idx} src={url} alt={`Kegiatan ${idx + 1}`} style={styles.galeriThumb} onClick={() => setLightboxUrl(url)} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <AnggotaModal anggota={selectedAnggota} onClose={() => setSelectedAnggota(null)} />
            <GaleriLightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
        </div>
    );
};

const styles = {
    page: { backgroundColor: '#f8fafc', minHeight: '100vh', paddingBottom: 60, fontFamily: "'Inter', sans-serif" },
    container: { maxWidth: '1000px', margin: '0 auto', padding: '32px 20px' },
    centerPage: { minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 },
    backLink: { display: 'inline-flex', alignItems: 'center', gap: 6, color: '#475569', textDecoration: 'none', fontWeight: 600, fontSize: '0.9rem', marginBottom: 20 },
    headerCard: { backgroundColor: '#fff', borderRadius: 16, padding: '32px 24px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: 24 },
    headerLogo: { width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', marginBottom: 16, border: '3px solid #f1f5f9' },
    kategoriBadge: { display: 'inline-block', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.75rem', fontWeight: 700, padding: '4px 12px', borderRadius: 20, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' },
    headerNama: { color: '#00092f', margin: '0 0 12px', fontSize: '1.8rem' },
    headerDeskripsi: { color: '#475569', maxWidth: 600, margin: '0 auto', lineHeight: 1.6 },
    kontakRow: { display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 20 },
    kontakPill: { display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f1f5f9', color: '#334155', textDecoration: 'none', padding: '8px 14px', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 },
    sectionCard: { backgroundColor: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: 24 },
    sectionTitle: { display: 'flex', alignItems: 'center', gap: 8, color: '#0f172a', fontSize: '1.2rem', margin: '0 0 16px' },
    sectionLoading: { display: 'flex', justifyContent: 'center', padding: 30 },
    emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '30px 10px', color: '#94a3b8', textAlign: 'center' },
    periodeText: { color: '#64748b', fontSize: '0.85rem', marginTop: -8, marginBottom: 20 },
    divisiTitle: { fontSize: '1rem', color: '#1e293b', borderLeft: '3px solid #3b82f6', paddingLeft: 10, marginBottom: 14 },
    anggotaGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 16 },
    anggotaCard: { textAlign: 'center', cursor: 'pointer', transition: 'transform 0.15s' },
    anggotaFoto: { width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', marginBottom: 8, border: '2px solid #e2e8f0' },
    anggotaNama: { fontWeight: 700, fontSize: '0.85rem', color: '#0f172a', lineHeight: 1.3 },
    anggotaJabatan: { fontSize: '0.75rem', color: '#64748b', marginTop: 2 },
    galeriGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 },
    galeriThumb: { width: '100%', height: 150, objectFit: 'cover', borderRadius: 10, cursor: 'pointer' },
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 20 },
    modalContent: { background: '#fff', borderRadius: 16, padding: '32px 24px', maxWidth: 380, width: '100%', textAlign: 'center', position: 'relative' },
    modalCloseBtn: { position: 'absolute', top: 12, right: 12, background: '#f1f5f9', border: 'none', borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#475569' },
    modalFoto: { width: 100, height: 100, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 16px' },
    modalNama: { margin: '0 0 4px', fontSize: '1.2rem', color: '#0f172a' },
    modalJabatan: { color: '#2563eb', fontWeight: 600, margin: '0 0 4px' },
    modalProdi: { color: '#64748b', fontSize: '0.85rem', margin: '0 0 12px' },
    modalDeskripsi: { color: '#475569', fontStyle: 'italic', fontSize: '0.9rem', margin: '0 0 16px' },
    modalKontakRow: { display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
    lightboxContent: { position: 'relative', maxWidth: '90vw', maxHeight: '90vh' },
    lightboxImg: { maxWidth: '90vw', maxHeight: '85vh', borderRadius: 8, display: 'block' },
};

export default ProfilOrganisasi;
