import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, onSnapshot, collection, query, where, limit } from 'firebase/firestore';
import { ArrowLeft, Users, Mail, Phone, Instagram, Loader2, Network, ImageIcon, X, Building2 } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { useModalBehavior, keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import { styles } from './ProfilOrganisasi.styles';

// Nomor WhatsApp: hanya angka, awalan 0 -> 62 (dulu nomor ber-spasi/tanda hubung menghasilkan tautan wa.me rusak)
const nomorWa = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') ? `62${d.slice(1)}` : d; };
const tautanInstagram = (v) => {
    const x = String(v || '').trim();
    if (/^https?:\/\//i.test(x)) return safeHref(x);
    return `https://instagram.com/${x.replace(/^@/, '').replace(/^instagram\.com\//i, '')}`;
};

// Kartu anggota kabinet -- versi ringkas, dipakai khusus di halaman profil organisasi ini.
// PERBAIKAN PRIVASI (2026-07-30): sengaja TIDAK menampilkan NIM (lihat perbaikan yang sama di
// Struktur.jsx/AdminStruktur.jsx) -- email/instagram/linkedin/scholar tetap tampil karena memang
// untuk kontak publik.
const avatarCadangan = (nama) => `https://ui-avatars.com/api/?name=${encodeURIComponent(nama || 'BEM')}&background=eff6ff&color=1d4ed8&bold=true`;
const gantiBilaRusak = (nama) => (e) => { const f = avatarCadangan(nama); if (e.currentTarget.src !== f) e.currentTarget.src = f; };

const AnggotaCard = ({ anggota, onClick }) => {
    const { t } = useI18n();
    const nama = anggota.nama || t('directory.defaultMember');
    return (
        <div onClick={onClick} role="button" tabIndex={0} aria-label={nama} onKeyDown={keyActivate(onClick)} style={styles.anggotaCard}>
            <img loading="lazy" decoding="async"
                src={anggota.foto || avatarCadangan(nama)}
                onError={gantiBilaRusak(nama)}
                alt={nama}
                style={styles.anggotaFoto}
            />
            <div style={styles.anggotaNama}>{nama}</div>
            <div style={styles.anggotaJabatan}>{anggota.jabatan || t('directory.defaultMember')}</div>
        </div>
    );
};

const AnggotaModal = ({ anggota, onClose }) => {
    const { t } = useI18n();
    useModalBehavior(!!anggota, onClose);
    if (!anggota) return null;
    const nama = anggota.nama || t('directory.defaultMember');
    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.modalContent} role="dialog" aria-modal="true" aria-label={nama} onClick={(e) => e.stopPropagation()}>
                <button aria-label={t('directory.close')} onClick={onClose} style={styles.modalCloseBtn}><X size={20} /></button>
                <img loading="lazy" decoding="async"
                    src={anggota.foto || avatarCadangan(nama)}
                    onError={gantiBilaRusak(nama)}
                    alt={nama}
                    style={styles.modalFoto}
                />
                <h2 style={styles.modalNama}>{nama}</h2>
                <p style={styles.modalJabatan}>{anggota.jabatan || t('directory.defaultMember')}</p>
                {anggota.prodi && <p style={styles.modalProdi}>{anggota.prodi}</p>}
                {anggota.deskripsi && <p style={styles.modalDeskripsi}>&ldquo;{anggota.deskripsi}&rdquo;</p>}
                <div style={styles.modalKontakRow}>
                    {anggota.email && <a href={`mailto:${anggota.email}`} style={styles.kontakPill}><Mail size={14} /> {t('directory.email')}</a>}
                    {anggota.nohp && <a href={`https://wa.me/${nomorWa(anggota.nohp)}`} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Phone size={14} /> {t('directory.whatsapp')}</a>}
                    {anggota.instagram && <a href={tautanInstagram(anggota.instagram)} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Instagram size={14} /> {t('directory.instagram')}</a>}
                </div>
            </div>
        </div>
    );
};

const GaleriLightbox = ({ url, onClose }) => {
    const { t } = useI18n();
    useModalBehavior(!!url, onClose);
    if (!url) return null;
    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.lightboxContent} role="dialog" aria-modal="true" aria-label={t('directory.galleryAlt')} onClick={(e) => e.stopPropagation()}>
                <button aria-label={t('directory.close')} onClick={onClose} style={styles.modalCloseBtn}><X size={20} /></button>
                <img decoding="async" src={url} alt={t('directory.galleryAlt')} style={styles.lightboxImg} />
            </div>
        </div>
    );
};

const ProfilOrganisasi = () => {
    const { t } = useI18n();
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
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); setLoading(false); });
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
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); setLoadingStruktur(false); });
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
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); setLoadingStruktur(false); });
        return () => unsub();
    }, [activeKabinet]);

    // Sama seperti Struktur.jsx: field yang ditampilkan SENGAJA tidak menyertakan NIM.
    const mergedDivisi = useMemo(() => {
        return divisiList.map(div => ({
            ...div,
            anggota: (div.anggota || []).map(ang => ({
                jabatan: ang.jabatan || '', // teks cadangan ("Anggota") ditentukan saat tampil, mengikuti bahasa
                nama: ang.namaLegacy || '',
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
            <h2 style={{ color: '#0f172a', marginTop: 16 }}>{t('directory.notFoundTitle')}</h2>
            <p style={{ color: '#64748b', marginBottom: 20 }}>{t('directory.notFoundDesc')}</p>
            <Link to="/direktori" style={styles.backLink}><ArrowLeft size={16} /> {t('directory.backToDirectory')}</Link>
        </div>
    );

    return (
        <div style={styles.page}>
            <div style={styles.container}>
                <Link to="/direktori" style={styles.backLink}><ArrowLeft size={16} /> {t('directory.backToDirectory')}</Link>

                <div style={styles.headerCard}>
                    <img loading="lazy" decoding="async"
                        src={organisasi.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(organisasi.nama || 'BEM')}&size=150&background=00092f&color=fff`}
                        alt={organisasi.nama}
                        style={styles.headerLogo}
                    />
                    {organisasi.kategori && <span style={styles.kategoriBadge}>{(() => { const key = `directory.category.${organisasi.kategori}`; const v = t(key); return v === key ? organisasi.kategori : v; })()}</span>}
                    <h1 style={styles.headerNama}>{organisasi.nama}</h1>
                    {organisasi.deskripsi && <p style={styles.headerDeskripsi}>{organisasi.deskripsi}</p>}

                    {(organisasi.kontak || organisasi.sosmed) && (
                        <div style={styles.kontakRow}>
                            {organisasi.kontak && (
                                organisasi.kontak.includes('@')
                                    ? <a href={`mailto:${organisasi.kontak}`} style={styles.kontakPill}><Mail size={14} /> {organisasi.kontak}</a>
                                    : <a href={`https://wa.me/${nomorWa(organisasi.kontak)}`} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Phone size={14} /> {organisasi.kontak}</a>
                            )}
                            {organisasi.sosmed && <a href={safeHref(organisasi.sosmed)} target="_blank" rel="noopener noreferrer" style={styles.kontakPill}><Instagram size={14} /> {t('directory.instagram')}</a>}
                        </div>
                    )}
                </div>

                {/* --- STRUKTUR KEPENGURUSAN --- */}
                <div style={styles.sectionCard}>
                    <h2 style={styles.sectionTitle}><Network size={20} /> {t('directory.structure')}</h2>
                    {loadingStruktur ? (
                        <div style={styles.sectionLoading}><Loader2 className="animate-spin" size={28} color="#2563eb" /></div>
                    ) : mergedDivisi.length === 0 ? (
                        <div style={styles.emptyState}>
                            <Users size={36} color="#cbd5e1" />
                            <p>{t('directory.structureEmpty')}</p>
                        </div>
                    ) : (
                        <>
                            {activeKabinet && <p style={styles.periodeText}>{t('directory.period', { kabinet: activeKabinet.namaKabinet, periode: activeKabinet.tahunPeriode })}</p>}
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
                    <h2 style={styles.sectionTitle}><ImageIcon size={20} /> {t('directory.gallery')}</h2>
                    {galeriFoto.length === 0 ? (
                        <div style={styles.emptyState}>
                            <ImageIcon size={36} color="#cbd5e1" />
                            <p>{t('directory.galleryEmpty')}</p>
                        </div>
                    ) : (
                        <div style={styles.galeriGrid}>
                            {galeriFoto.map((url, idx) => (
                                <img loading="lazy" decoding="async" key={idx} src={url} alt={t('directory.activityAlt', { n: idx + 1 })} role="button" tabIndex={0} onKeyDown={keyActivate(() => setLightboxUrl(url))} style={styles.galeriThumb} onClick={() => setLightboxUrl(url)} />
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


export default ProfilOrganisasi;
