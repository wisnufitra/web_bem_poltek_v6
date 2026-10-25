// src/pages/Struktur.js
import React, { useEffect, useState, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, where, limit, getDocs } from "firebase/firestore";

import { Users, Network, BookOpen, Mail, Instagram, Linkedin, GraduationCap, X, Phone, ShieldCheck, Loader2 } from 'lucide-react';
import './StrukturPublic.css'; // <-- INI CARA IMPORT CSS YANG BENAR DAN AMAN
import { reportSnapshotError } from '../utils/snapshotError';

const StrukturCard = ({ anggota, onCardClick }) => {
    return (
        <div className="struktur-card" onClick={onCardClick}>
            <div className="card-cover-banner"></div>
            <div className="card-avatar-wrapper">
                <img loading="lazy" decoding="async" 
                    src={anggota.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(anggota.nama)}&background=eff6ff&color=1d4ed8&bold=true`} 
                    alt={anggota.nama} 
                    className="struktur-card-img"
                />
                {anggota.isLinked && (
                    <div className="verified-badge-floating" title="Akun Mahasiswa Terverifikasi">
                        <ShieldCheck size={14} strokeWidth={3}/>
                    </div>
                )}
            </div>
            <div className="struktur-card-body">
                <h4 className="struktur-card-name">{anggota.nama}</h4>
                <p className="struktur-card-jabatan">{anggota.jabatan}</p>
            </div>
        </div>
    );
};

const Struktur = () => {
    const [activeKabinet, setActiveKabinet] = useState(null);
    const [divisiList, setDivisiList] = useState([]);
    const [pembina, setPembina] = useState([]);
    const [metadata, setMetadata] = useState({});
    
    const [loading, setLoading] = useState(true);
    const [selectedMember, setSelectedMember] = useState(null);

    // 1. FETCH DATA UTAMA
    useEffect(() => {
        const fetchGlobals = async () => {
            try {
                // Ambil Metadata (Boleh dibaca publik)
                const metaSnap = await getDocs(collection(db, "master_metadata"));
                const metaData = {};
                metaSnap.forEach(doc => {
                    if(doc.id === 'organization_structure') metaData[doc.id] = doc.data().entities || {};
                });
                setMetadata(metaData['organization_structure'] || {});

                // JANGAN getDocs(collection(db, "users")) secara masal di sini.
                // Publik tidak punya izin Firebase untuk list semua user.
                // Kita biarkan usersMaster kosong dulu, data nama/foto akan diambil dari 
                // data cadangan (namaLegacy/fotoResmi) atau kita fetch per-ID nanti.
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

        return () => { unsubPembina(); unsubKabinet(); };
    }, []);

    // 2. FETCH DIVISI
    useEffect(() => {
        if (!activeKabinet) return;
        const qDivisi = query(collection(db, "kabinet", activeKabinet.id, "divisi"));
        const unsubDivisi = onSnapshot(qDivisi, (snapshot) => {
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const orgMeta = metadata[activeKabinet.orgId] || {};
            const predefinedOrder = orgMeta.divisions || [];
            
            list.sort((a, b) => {
                // Prioritaskan orderIndex jika ada
                if (a.orderIndex !== undefined && b.orderIndex !== undefined) {
                    return a.orderIndex - b.orderIndex;
                }
                const idxA = predefinedOrder.indexOf(a.namaDivisi);
                const idxB = predefinedOrder.indexOf(b.namaDivisi);
                return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
            });
            setDivisiList(list); setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/Struktur'); setLoading(false); });
        return () => unsubDivisi();
    }, [activeKabinet, metadata]);

    // 3. LOGIKA MERGE DATA
    const mergedDivisi = useMemo(() => {
        return divisiList.map(div => {
            const mappedAnggota = (div.anggota || []).map(ang => {
                const isLinked = !!ang.uid;
                
                // Gunakan data yang tersimpan di dalam dokumen struktur itu sendiri
                // (Data ini sudah kita simpan saat handleSimpanAnggota di Admin)
                return {
                    isLinked,
                    jabatan: ang.jabatan || 'Anggota',
                    nama: ang.namaLegacy || 'Anggota BEM',
                    prodi: ang.prodiLegacy || '',
                    foto: ang.fotoResmi || `https://ui-avatars.com/api/?name=${encodeURIComponent(ang.namaLegacy || 'BEM')}&background=eff6ff&color=1d4ed8`,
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
    }, [divisiList]);

    // 4. STATISTIK DINAMIS
    const stats = useMemo(() => {
        let totalAnggota = 0; const prodiCount = {};
        mergedDivisi.forEach(divisi => {
            totalAnggota += divisi.anggota.length;
            divisi.anggota.forEach(anggota => {
                const p = (anggota.prodi || 'Tidak Disebutkan').trim();
                if(p !== 'Tidak Disebutkan') prodiCount[p] = (prodiCount[p] || 0) + 1;
            });
        });
        const topProdis = Object.entries(prodiCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
        return { totalDivisi: mergedDivisi.length, totalAnggota, topProdis };
    }, [mergedDivisi]);

    const isPimpinan = (jabatan) => {
        const j = jabatan.toLowerCase();
        return j.includes('presiden') || j.includes('wakil') || j.includes('menteri') || 
               j.includes('sekretaris') || j.includes('bendahara') || j.includes('ketua') || j.includes('dirjen');
    };

    // --- MODAL DIGITAL ID CARD ---
    const DetailModal = ({ member, onClose }) => {
        if (!member) return null;
        return (
            <div className="modal-overlay" onClick={onClose}>
                <div className="modal-content profile-modal" onClick={(e) => e.stopPropagation()}>
                    <button aria-label="Tutup" onClick={onClose} className="close-btn-float"><X size={20} /></button>
                    
                    <div className="pm-cover"></div>
                    
                    <div className="pm-body">
                        <div className="pm-avatar-container">
                            <img loading="lazy" decoding="async" src={member.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.nama)}`} alt={member.nama} className="pm-avatar" />
                            {member.isLinked && <div className="pm-verified-badge" title="Terverifikasi"><ShieldCheck size={20}/></div>}
                        </div>
                        
                        <div className="pm-header-info">
                            <h2 className="pm-name">{member.nama}</h2>
                            <p className="pm-role">{member.jabatan}</p>
                        </div>

                        <div className="pm-details-grid">
                            {/* PERBAIKAN PRIVASI (2026-07-30): NIM pengurus kabinet TIDAK lagi
                                ditampilkan ke publik -- NIP/NIDN pembina (data institusional,
                                bukan NIM mahasiswa) tetap ditampilkan seperti semula. */}
                            {member.nip && (
                                <div className="pm-detail-item">
                                    <span>NIP/NIDN</span>
                                    <strong>{member.nip}</strong>
                                </div>
                            )}
                            {(member.prodi || member.golongan) && (
                                <div className="pm-detail-item">
                                    <span>{member.golongan ? 'Pangkat/Gol.' : 'Program Studi'}</span>
                                    <strong>{member.golongan || member.prodi}</strong>
                                </div>
                            )}
                        </div>

                        {member.deskripsi && (
                            <div className="pm-bio">"{member.deskripsi}"</div>
                        )}

                        <div className="pm-contacts">
                            {member.email && <a href={`mailto:${member.email}`} className="contact-pill mail"><Mail size={14}/> Email</a>}
                            {member.nohp && <a href={`https://wa.me/${member.nohp.replace(/^0/,'62')}`} target="_blank" rel="noopener noreferrer" className="contact-pill phone"><Phone size={14}/> WhatsApp</a>}
                            {member.instagram && <a href={`https://instagram.com/${member.instagram.replace('@','')}`} target="_blank" rel="noopener noreferrer" className="contact-pill ig"><Instagram size={14}/> Instagram</a>}
                            {member.linkedin && <a href={safeHref(member.linkedin)} target="_blank" rel="noopener noreferrer" className="contact-pill linkedin"><Linkedin size={14}/> LinkedIn</a>}
                            {member.scholar && <a href={safeHref(member.scholar)} target="_blank" rel="noopener noreferrer" className="contact-pill scholar"><GraduationCap size={14}/> Scholar</a>}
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
                    <h1 className="page-title">Struktur Organisasi</h1>
                    <p className="page-subtitle">
                        {activeKabinet
                            ? `Kenali lebih dekat jajaran pengurus ${activeKabinet.namaKabinet} periode ${activeKabinet.tahunPeriode}.`
                            : (loading ? ' ' : 'Pusat informasi jajaran pengurus dan pembina BEM Politeknik Teknologi Nuklir Indonesia.')}
                    </p>
                </div>
            </header>
            
            <div className="struktur-public-page">
                {loading ? (
                    <div className="loading-container"><Loader2 className="animate-spin" size={40}/> <p>Menyelaraskan data kabinet...</p></div>
                ) : !activeKabinet && pembina.length === 0 ? (
                    <div className="empty-state-public">
                        <Users size={48} />
                        <h3>Belum Ada Kabinet Aktif</h3>
                        <p>Saat ini belum ada struktur kepengurusan yang dipublikasikan oleh admin.</p>
                    </div>
                ) : (
                    <>
                        {/* PEMBINA: SEKARANG TEKSNYA HANYA "Pembina BEM" */}
                        {pembina.length > 0 && (
                            <div className="division-section">
                                <div className="division-title-container">
                                    <h2 className="division-title">Pembina BEM</h2>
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
                                    <h2 className="division-title">Statistik Kabinet</h2>
                                </div>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <div className="sc-icon"><Network size={24}/></div>
                                        <div className="sc-info"><h4>Total Divisi</h4><p>{stats.totalDivisi}</p></div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="sc-icon"><Users size={24}/></div>
                                        <div className="sc-info"><h4>Total Pengurus</h4><p>{stats.totalAnggota}</p></div>
                                    </div>
                                    {stats.topProdis.map(([prodiName, count], idx) => (
                                        <div key={idx} className="stat-card">
                                            <div className="sc-icon highlight"><BookOpen size={24}/></div>
                                            <div className="sc-info">
                                                <h4 title={prodiName} style={{whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:'120px'}}>{prodiName}</h4>
                                                <p>{count} <span>Mahasiswa</span></p>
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