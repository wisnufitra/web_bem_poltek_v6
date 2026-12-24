// src/pages/Struktur.js
import React, { useEffect, useState, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, where, limit, getDoc, doc } from "firebase/firestore";

import { Users, Network, BookOpen, Mail, Instagram, Linkedin, GraduationCap, X, Phone, ShieldCheck } from 'lucide-react';
import './StrukturPublic.css'; // <-- INI CARA IMPORT CSS YANG BENAR DAN AMAN
import { reportSnapshotError } from '../utils/snapshotError';
import { useModalBehavior, keyActivate } from '../hooks/useModalBehavior';
import { useI18n } from '../i18n/I18nProvider';
import { tidyName } from '../utils/personName';
import { canonicalProdiName } from '../utils/prodi';

// Salinan terakhir data publik struktur: kunjungan berikutnya langsung tampil dan langganan divisi tidak menunggu kueri kabinet.
const STRUKTUR_CACHE_KEY = 'struktur_publik_v1';
const bacaCache = () => { try { const c = JSON.parse(localStorage.getItem(STRUKTUR_CACHE_KEY) || 'null'); return c && typeof c === 'object' ? c : null; } catch (e) { return null; } };
const tulisCache = (data) => { try { localStorage.setItem(STRUKTUR_CACHE_KEY, JSON.stringify(data)); } catch (e) { /* penyimpanan penuh/dimatikan: abaikan */ } };

// Avatar cadangan (inisial nama) dipakai bila foto kosong atau gagal dimuat
const avatarCadangan = (nama) => `https://ui-avatars.com/api/?name=${encodeURIComponent(nama || 'BEM')}&background=eff6ff&color=1d4ed8&bold=true`;
const gantiBilaRusak = (nama) => (e) => {
    const fallback = avatarCadangan(nama);
    if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
};
// Nomor WhatsApp: buang spasi/tanda hubung, awalan 0 -> 62 (dulu hanya awalan 0 yang diganti, "0812-3456" menghasilkan tautan rusak)
const nomorWa = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.startsWith('0') ? `62${d.slice(1)}` : d; };
const tautanInstagram = (v) => {
    const t = String(v || '').trim();
    if (/^https?:\/\//i.test(t)) return safeHref(t);
    return `https://instagram.com/${t.replace(/^@/, '').replace(/^instagram\.com\//i, '')}`;
};

const StrukturCard = ({ anggota, onCardClick }) => {
    const { t } = useI18n();
    const nama = tidyName(anggota.nama) || t('structure.defaultMemberName');
    const jabatan = anggota.jabatan || t('structure.defaultMember');
    return (
        <div className="struktur-card" role="button" tabIndex={0} aria-label={t('structure.viewProfile', { nama, jabatan })} onClick={onCardClick} onKeyDown={keyActivate(onCardClick)}>
            <div className="card-cover-banner"></div>
            <div className="card-avatar-wrapper">
                <img loading="lazy" decoding="async"
                    src={anggota.foto || avatarCadangan(nama)}
                    onError={gantiBilaRusak(nama)}
                    alt={nama}
                    className="struktur-card-img"
                />
                {anggota.isLinked && (
                    <div className="verified-badge-floating" title={t('structure.verifiedAccount')}>
                        <ShieldCheck size={14} strokeWidth={3}/>
                    </div>
                )}
            </div>
            <div className="struktur-card-body">
                <h4 className="struktur-card-name">{nama}</h4>
                <p className="struktur-card-jabatan">{jabatan}</p>
            </div>
        </div>
    );
};

const Struktur = () => {
    const { t } = useI18n();
    const [cache] = useState(bacaCache);
    const [activeKabinet, setActiveKabinet] = useState(cache ? cache.kabinet || null : null);
    const [divisiList, setDivisiList] = useState(cache && Array.isArray(cache.divisi) ? cache.divisi : []);
    const [pembina, setPembina] = useState(cache && Array.isArray(cache.pembina) ? cache.pembina : []);
    const [metadata, setMetadata] = useState(cache && cache.metadata ? cache.metadata : {});
    
    const [loading, setLoading] = useState(!(cache && cache.kabinet));
    const [selectedMember, setSelectedMember] = useState(null);

    // 1. FETCH DATA UTAMA
    useEffect(() => {
        // Hanya dokumen yang dibutuhkan (urutan divisi cadangan) yang dibaca. Dulu getDocs(seluruh koleksi master_metadata):
        // lebih banyak bacaan, dan untuk pengunjung anonim ditolak rule karena koleksi itu memuat whatsapp_config (khusus admin).
        let batal = false;
        const fetchGlobals = async () => {
            try {
                const metaSnap = await getDoc(doc(db, "master_metadata", "organization_structure"));
                if (!batal) setMetadata(metaSnap.exists() ? (metaSnap.data().entities || {}) : {});
                // JANGAN getDocs(collection(db, "users")) secara masal di sini: publik tidak boleh membaca daftar user.
                // Nama/foto diambil dari data yang tersimpan di dokumen divisi (namaLegacy/fotoResmi).
            } catch (err) {
                console.error("Metadata fetch error:", err);
            }
        };
        fetchGlobals();

        const qPembina = query(collection(db, "pembina"));
        const unsubPembina = onSnapshot(qPembina, (snapshot) => {
            setPembina(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }, (error) => { reportSnapshotError(error, 'pages/Struktur'); });

        const qKabinet = query(collection(db, "kabinet"), where("isActive", "==", true), limit(1));
        const unsubKabinet = onSnapshot(qKabinet, (snapshot) => {
            if (!snapshot.empty) {
                setActiveKabinet({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
            } else {
                setActiveKabinet(null); setDivisiList([]); setLoading(false);
            }
        }, (error) => { reportSnapshotError(error, 'pages/Struktur'); setLoading(false); });

        return () => { batal = true; unsubPembina(); unsubKabinet(); };
    }, []);

    // 2. FETCH DIVISI (bergantung pada id kabinet saja; metadata yang tiba belakangan tidak boleh memicu langganan ulang
    // dan pembacaan ulang seluruh dokumen divisi -- pengurutan dilakukan di bawah)
    const activeKabinetId = activeKabinet ? activeKabinet.id : null;
    useEffect(() => {
        if (!activeKabinetId) return undefined;
        const qDivisi = query(collection(db, "kabinet", activeKabinetId, "divisi"));
        const unsubDivisi = onSnapshot(qDivisi, (snapshot) => {
            setDivisiList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))); setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/Struktur'); setLoading(false); });
        return () => unsubDivisi();
    }, [activeKabinetId]);

    // Simpan salinan setelah data segar masuk (bukan saat memuat dari salinan lama)
    useEffect(() => {
        if (loading || !activeKabinet) return;
        tulisCache({ kabinet: activeKabinet, divisi: divisiList, pembina, metadata });
    }, [loading, activeKabinet, divisiList, pembina, metadata]);

    // 3. LOGIKA MERGE DATA (+ urutan divisi)
    const mergedDivisi = useMemo(() => {
        const predefinedOrder = (activeKabinet && metadata[activeKabinet.orgId] && metadata[activeKabinet.orgId].divisions) || [];
        const urut = [...divisiList].sort((a, b) => {
            // Prioritaskan orderIndex jika ada
            if (a.orderIndex !== undefined && b.orderIndex !== undefined) {
                return a.orderIndex - b.orderIndex;
            }
            const idxA = predefinedOrder.indexOf(a.namaDivisi);
            const idxB = predefinedOrder.indexOf(b.namaDivisi);
            return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
        });
        return urut.map(div => {
            const mappedAnggota = (div.anggota || []).map(ang => {
                const isLinked = !!ang.uid;
                
                // Gunakan data yang tersimpan di dalam dokumen struktur itu sendiri
                // (Data ini sudah kita simpan saat handleSimpanAnggota di Admin)
                return {
                    isLinked,
                    jabatan: ang.jabatan || '', // teks cadangan ("Anggota") ditentukan saat tampil, mengikuti bahasa
                    nama: tidyName(ang.namaLegacy),
                    prodi: ang.prodiLegacy || '',
                    foto: ang.fotoResmi || avatarCadangan(ang.namaLegacy),
                    // PERBAIKAN PRIVASI (2026-07-30): NIM sengaja TIDAK lagi dibaca/ditampilkan di
                    // sini -- lihat komentar di AdminStruktur.jsx (titik tulisnya) untuk alasannya.
                    email: ang.email || '',
                    nohp: ang.nohp || '',
                    instagram: ang.instagram || '',
                    linkedin: ang.linkedin || '',
                    scholar: ang.scholar || '',
                    deskripsi: ang.deskripsi || ''
                };
            });
            return { ...div, anggota: mappedAnggota };
        });
    }, [divisiList, metadata, activeKabinet]);

    // 4. STATISTIK DINAMIS
    const stats = useMemo(() => {
        let totalAnggota = 0; const prodiCount = {};
        mergedDivisi.forEach(divisi => {
            totalAnggota += divisi.anggota.length;
            divisi.anggota.forEach(anggota => {
                const p = canonicalProdiName((anggota.prodi || 'Tidak Disebutkan').trim()) || 'Tidak Disebutkan';
                if(p !== 'Tidak Disebutkan') prodiCount[p] = (prodiCount[p] || 0) + 1;
            });
        });
        const topProdis = Object.entries(prodiCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
        return { totalDivisi: mergedDivisi.length, totalAnggota, topProdis };
    }, [mergedDivisi]);

    // Esc menutup kartu profil; halaman di belakangnya tidak ikut tergulir
    useModalBehavior(!!selectedMember, () => setSelectedMember(null));

    const isPimpinan = (jabatan) => {
        const j = (jabatan || '').toLowerCase();
        return j.includes('presiden') || j.includes('wakil') || j.includes('menteri') || 
               j.includes('sekretaris') || j.includes('bendahara') || j.includes('ketua') || j.includes('dirjen');
    };

    // --- MODAL DIGITAL ID CARD ---
    const DetailModal = ({ member, onClose }) => {
        if (!member) return null;
        const nama = tidyName(member.nama) || t('structure.defaultMemberName');
        const jabatan = member.jabatan || t('structure.defaultMember');
        return (
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal-content profile-modal" role="dialog" aria-modal="true" aria-label={t('structure.profileOf', { nama })} onClick={(e) => e.stopPropagation()}>
                    <button aria-label={t('structure.closeProfile')} onClick={onClose} className="close-btn-float"><X size={20} /></button>
                    
                    <div className="pm-cover"></div>
                    
                    <div className="pm-body">
                        <div className="pm-avatar-container">
                            <img loading="lazy" decoding="async" src={member.foto || avatarCadangan(nama)} onError={gantiBilaRusak(nama)} alt={nama} className="pm-avatar" />
                            {member.isLinked && <div className="pm-verified-badge" title={t('structure.verified')}><ShieldCheck size={20}/></div>}
                        </div>
                        
                        <div className="pm-header-info">
                            <h2 className="pm-name">{nama}</h2>
                            <p className="pm-role">{jabatan}</p>
                        </div>

                        <div className="pm-details-grid">
                            {/* PERBAIKAN PRIVASI (2026-07-30): NIM pengurus kabinet TIDAK lagi
                                ditampilkan ke publik -- NIP/NIDN pembina (data institusional,
                                bukan NIM mahasiswa) tetap ditampilkan seperti semula. */}
                            {member.nip && (
                                <div className="pm-detail-item">
                                    <span>{t('structure.nip')}</span>
                                    <strong>{member.nip}</strong>
                                </div>
                            )}
                            {(member.prodi || member.golongan) && (
                                <div className="pm-detail-item">
                                    <span>{member.golongan ? t('structure.rank') : t('structure.studyProgram')}</span>
                                    <strong>{member.golongan || member.prodi}</strong>
                                </div>
                            )}
                        </div>

                        {member.deskripsi && (
                            <div className="pm-bio">"{member.deskripsi}"</div>
                        )}

                        <div className="pm-contacts">
                            {member.email && <a href={`mailto:${member.email}`} className="contact-pill mail"><Mail size={14}/> {t('structure.email')}</a>}
                            {member.nohp && <a href={`https://wa.me/${nomorWa(member.nohp)}`} target="_blank" rel="noopener noreferrer" className="contact-pill phone"><Phone size={14}/> {t('structure.whatsapp')}</a>}
                            {member.instagram && <a href={tautanInstagram(member.instagram)} target="_blank" rel="noopener noreferrer" className="contact-pill ig"><Instagram size={14}/> {t('structure.instagram')}</a>}
                            {member.linkedin && <a href={safeHref(member.linkedin)} target="_blank" rel="noopener noreferrer" className="contact-pill linkedin"><Linkedin size={14}/> {t('structure.linkedin')}</a>}
                            {member.scholar && <a href={safeHref(member.scholar)} target="_blank" rel="noopener noreferrer" className="contact-pill scholar"><GraduationCap size={14}/> {t('structure.scholar')}</a>}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="struktur-public-root">
            <header className="page-header-premium">
                <div className="header-content-wrapper"> 
                    <div className="header-icon-box"><Network size={36} strokeWidth={2}/></div>
                    <h1 className="page-title">{t('structure.title')}</h1>
                    <p className="page-subtitle">
                        {activeKabinet
                            ? t('structure.subtitleCabinet', { kabinet: activeKabinet.namaKabinet, periode: activeKabinet.tahunPeriode })
                            : (loading ? ' ' : t('structure.subtitleDefault'))}
                    </p>
                </div>
            </header>
            
            <div className="struktur-public-page">
                {loading ? (
                    <div className="struktur-skeleton" role="status" aria-live="polite" aria-label={t('structure.loading')}>
                        {[0, 1, 2].map((g) => (
                            <div key={g} className="skel-group">
                                <div className="skel-title"></div>
                                <div className="skel-grid">{Array.from({ length: g === 0 ? 1 : 4 }, (_, i) => <div key={i} className="skel-card"></div>)}</div>
                            </div>
                        ))}
                    </div>
                ) : !activeKabinet && pembina.length === 0 ? (
                    <div className="empty-state-public">
                        <Users size={48} />
                        <h3>{t('structure.emptyTitle')}</h3>
                        <p>{t('structure.emptyDesc')}</p>
                    </div>
                ) : (
                    <>
                        {/* PEMBINA: SEKARANG TEKSNYA HANYA "Pembina BEM" */}
                        {pembina.length > 0 && (
                            <div className="division-section">
                                <div className="division-title-container">
                                    <h2 className="division-title">{t('structure.advisors')}</h2>
                                </div>
                                <div className="card-grid">
                                    {pembina.map((item) => <StrukturCard key={item.id} anggota={{...item, isLinked: false}} onCardClick={() => setSelectedMember(item)} />)}
                                </div>
                            </div>
                        )}
                        
                        {mergedDivisi.map((divisiData) => {
                            if (!divisiData.anggota || divisiData.anggota.length === 0) return null;
                            const pimpinan = divisiData.anggota.filter(p => isPimpinan(p.jabatan));
                            const staf = divisiData.anggota.filter(p => !isPimpinan(p.jabatan));

                            return (
                                <div key={divisiData.id} className="division-section">
                                    <div className="division-title-container">
                                        <h2 className="division-title">{divisiData.namaDivisi}</h2>
                                    </div>
                                    
                                    {pimpinan.length > 0 && (
                                        <div className="card-grid pimpinan">
                                            {pimpinan.map((item, idx) => <StrukturCard key={`p-${idx}`} anggota={item} onCardClick={() => setSelectedMember(item)} />)}
                                        </div>
                                    )}
                                    {staf.length > 0 && (
                                        <div className="card-grid staf">
                                            {staf.map((item, idx) => <StrukturCard key={`s-${idx}`} anggota={item} onCardClick={() => setSelectedMember(item)} />)}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {activeKabinet && (
                            <div className="division-section pt-4">
                                <div className="division-title-container">
                                    <h2 className="division-title">{t('structure.stats')}</h2>
                                </div>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <div className="sc-icon"><Network size={24}/></div>
                                        <div className="sc-info"><h4>{t('structure.totalDivisions')}</h4><p>{stats.totalDivisi}</p></div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="sc-icon"><Users size={24}/></div>
                                        <div className="sc-info"><h4>{t('structure.totalMembers')}</h4><p>{stats.totalAnggota}</p></div>
                                    </div>
                                    {stats.topProdis.map(([prodiName, count], idx) => (
                                        <div key={idx} className="stat-card">
                                            <div className="sc-icon highlight"><BookOpen size={24}/></div>
                                            <div className="sc-info">
                                                <h4 title={prodiName}>{prodiName}</h4>
                                                <p>{count} <span>{t('structure.students')}</span></p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
            <DetailModal member={selectedMember} onClose={() => setSelectedMember(null)} />
        </div>
    );
};

export default Struktur;