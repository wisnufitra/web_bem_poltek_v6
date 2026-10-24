// src/pages/Dokumen.js
import React, { useState, useEffect, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy, where, doc, updateDoc, increment } from "firebase/firestore";
import { 
    FolderKanban, Search, ExternalLink, FileText, File, Book, FileArchive, 
    FileSpreadsheet, FileImage, Download, Upload, ClipboardList, FolderIcon,
    Info, Copy, CheckCircle2, Pin, Globe, Lock
} from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { DP_STYLES } from './Dokumen.styles';

const iconComponents = {
    FolderKanban, Search, ExternalLink, FileText, File, Book, FileArchive, 
    FileSpreadsheet, FileImage, Download, Upload, ClipboardList, FolderIcon, Globe, Lock
};

const IconComponent = ({ name, ...props }) => {
    const LucideIcon = iconComponents[name] || FileText;
    return <LucideIcon {...props} />;
};

const Dokumen = () => {
    const [dokumen, setDokumen] = useState([]);
    const [kategoriList, setKategoriList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('Semua');
    const [searchTerm, setSearchTerm] = useState("");
    const [copiedId, setCopiedId] = useState(null);

    useEffect(() => {
        // ✅ SANGAT PENTING: Halaman ini murni publik, jadi query WAJIB dibatasi
        // "where akses == publik" di level Firestore (bukan cuma filter client),
        // karena rule Firestore hanya mengizinkan read jika query itu sendiri
        // "provably safe" (semua hasil pasti akses == 'publik') untuk pengunjung non-admin.
        const qDokumen = query(collection(db, "dokumen"), where("akses", "==", "publik"), orderBy("urutan", "asc"));
        const unsubDokumen = onSnapshot(qDokumen, (snapshot) => {
            // Filter tambahan di client (extra safety, sekaligus menangani isPublished)
            const activePublicDocs = snapshot.docs
                .map((doc) => ({ id: doc.id, ...doc.data() }))
                .filter(d => d.isPublished !== false);
            
            setDokumen(activePublicDocs);
            
            // Jeda buatan untuk skeleton animasi
            setTimeout(() => setLoading(false), 600);
        }, (error) => { reportSnapshotError(error, 'pages/Dokumen'); setLoading(false); });

        const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
        const unsubKategori = onSnapshot(qKategori, (snapshot) => {
            setKategoriList(['Semua', ...snapshot.docs.map((doc) => doc.data().nama)]);
        }, (error) => { reportSnapshotError(error, 'pages/Dokumen'); });

        return () => { unsubDokumen(); unsubKategori(); };
    }, []);

    // FUNGSI COPY LINK
    const handleCopyLink = (id, link) => {
        navigator.clipboard.writeText(link);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
        updateDoc(doc(db, "dokumen", id), { views: increment(1) }).catch(e=>console.log(e));
    };

    // FUNGSI BUKA LINK
    const handleOpenLink = (id, link) => {
        updateDoc(doc(db, "dokumen", id), { views: increment(1) }).catch(e=>console.log(e));
        window.open(safeHref(link), "_blank", "noopener,noreferrer");
    };

    // FUNGSI CEK DOKUMEN BARU (7 Hari Terakhir)
    const isNewDocument = (timestamp) => {
        if (!timestamp) return false;
        const docDate = timestamp.toDate();
        const now = new Date();
        const diffTime = Math.abs(now - docDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        return diffDays <= 7;
    };

    // HELPER: Warna Ikon Berdasarkan Tipe
    const getIconColorClass = (iconName) => {
        if (!iconName) return 'default';
        if (iconName.includes('Spreadsheet') || iconName.includes('Clipboard')) return 'excel';
        if (iconName.includes('Archive') || iconName.includes('Upload') || iconName.includes('Download')) return 'zip';
        if (iconName.includes('Image')) return 'image';
        return 'default'; 
    };

    // PEMISAHAN DATA
    const { pinnedDocs, groupedDokumen } = useMemo(() => {
        const filtered = dokumen.filter(doc => 
            doc.judul.toLowerCase().includes(searchTerm.toLowerCase()) &&
            (activeCategory === 'Semua' || doc.kategori === activeCategory)
        );

        const pinned = filtered.filter(d => d.isPinned);
        const regular = filtered.filter(d => !d.isPinned);

        const grouped = regular.reduce((acc, item) => {
            const category = item.kategori || 'Lainnya';
            if (!acc[category]) acc[category] = [];
            acc[category].push(item);
            return acc;
        }, {});

        return { pinnedDocs: pinned, groupedDokumen: grouped };
    }, [dokumen, searchTerm, activeCategory]);

    // KOMPONEN KARTU
    const RenderCard = ({ item }) => (
        <div className="dp-card">
            <div className="dp-card-top">
                <div className={`dp-card-icon ${getIconColorClass(item.iconName)}`}>
                    <IconComponent name={item.iconName} size={32} />
                </div>
                <div className="dp-card-badges">
                    {item.isPinned && <span className="badge-pin"><Pin size={12}/> Sorotan Utama</span>}
                    {isNewDocument(item.diperbaruiPada || item.dibuatPada) && <span className="badge-new">BARU 🔥</span>}
                </div>
            </div>
            
            <div className="dp-card-info">
                <h3 className="dp-card-title" title={item.judul}>{item.judul}</h3>
                <span className="dp-card-meta">
                    <span className="cat-pill">{item.kategori}</span>
                    <span style={{opacity:0.6}}>•</span>
                    {item.diperbaruiPada ? item.diperbaruiPada.toDate().toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'}) : 'Arsip Lama'}
                </span>
            </div>

            <div className="dp-card-actions">
                <button onClick={() => handleCopyLink(item.id, item.link)} className={`dp-btn-outline ${copiedId === item.id ? 'copied' : ''}`}>
                    {copiedId === item.id ? <><CheckCircle2 size={16}/> Tersalin!</> : <><Copy size={16}/> Salin Link</>}
                </button>
                <button onClick={() => handleOpenLink(item.id, item.link)} className="dp-btn-solid">
                    Buka Dokumen <ExternalLink size={16}/>
                </button>
            </div>
        </div>
    );

    // SKELETON LOADER
    if (loading) {
        return (
            <div className="dp-wrapper">
                <header className="dp-header"><div className="header-content-wrapper" style={{height: 120}}></div></header>
                <main className="dp-main">
                    <div className="dp-skeleton-toolbar"></div>
                    <div className="dp-grid">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="dp-skeleton-card">
                                <div className="skel-top">
                                    <div className="skel-icon"></div>
                                    <div className="skel-badge"></div>
                                </div>
                                <div className="skel-title"></div>
                                <div className="skel-meta"></div>
                                <div className="skel-btns">
                                    <div className="skel-btn"></div><div className="skel-btn"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </main>
                <InlineCss css={DP_STYLES} />
            </div>
        );
    }

    return (
        <div className="dp-wrapper">
            <header className="dp-header">
                <div className="dp-header-content">
                    <div className="dp-icon-box"><FolderKanban size={40} /></div>
                    <h1 className="dp-title">Pusat Arsip & Regulasi</h1>
                    <p className="dp-subtitle">Akses dan unduh pedoman resmi, surat keputusan, serta standar operasional prosedur BEM Poltek Nuklir.</p>
                </div>
            </header>

            <main className="dp-main">
                {/* TOOLBAR FILTER & SEARCH */}
                <div className="dp-toolbar fade-in-up">
                    <div className="dp-search-wrap">
                        <Search size={20} className="dp-search-icon" />
                        <input maxLength={300} 
                            type="text" className="dp-search-input" 
                            placeholder="Cari nama berkas atau dokumen..." 
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="dp-filter-scroll">
                        {kategoriList.map(cat => (
                            <button key={cat} onClick={() => setActiveCategory(cat)} className={`dp-filter-btn ${activeCategory === cat ? 'active' : ''}`}>
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* RAK KHUSUS DOKUMEN SOROTAN (PINNED) */}
                {pinnedDocs.length > 0 && (
                    <section className="dp-section highlight-section fade-in-up" style={{animationDelay: '0.1s'}}>
                        <h2 className="dp-section-title highlight-title"><Pin size={22}/> Dokumen Wajib Baca</h2>
                        <div className="dp-grid">
                            {pinnedDocs.map((item) => <RenderCard key={item.id} item={item} />)}
                        </div>
                    </section>
                )}

                {/* RAK DOKUMEN BIASA BERDASARKAN KATEGORI */}
                {Object.keys(groupedDokumen).length > 0 ? (
                    Object.keys(groupedDokumen).map((category, idx) => (
                        <section key={category} className="dp-section fade-in-up" style={{animationDelay: `${(idx * 0.1) + 0.2}s`}}>
                            <h2 className="dp-section-title">{category}</h2>
                            <div className="dp-grid">
                                {groupedDokumen[category].map((item) => <RenderCard key={item.id} item={item} />)}
                            </div>
                        </section>
                    ))
                ) : (
                    pinnedDocs.length === 0 && (
                        <div className="dp-empty fade-in-up">
                            <Info size={56} color="#cbd5e1" style={{marginBottom: 16}}/>
                            <h3>Dokumen Tidak Ditemukan</h3>
                            <p>Pastikan kata kunci yang Anda masukkan benar atau coba pilih kategori "Semua".</p>
                        </div>
                    )
                )}
            </main>
            <InlineCss css={DP_STYLES} />
        </div>
    );
};


export default Dokumen;