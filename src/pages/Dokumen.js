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
        });

        const qKategori = query(collection(db, "dokumen_kategori"), orderBy("nama", "asc"));
        const unsubKategori = onSnapshot(qKategori, (snapshot) => {
            setKategoriList(['Semua', ...snapshot.docs.map((doc) => doc.data().nama)]);
        });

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
                <style>{DP_STYLES}</style>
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
                        <input 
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
            <style>{DP_STYLES}</style>
        </div>
    );
};

const DP_STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    .dp-wrapper { font-family: 'Inter', sans-serif; background: #f8fafc; min-height: 100vh; padding-bottom: 80px;}
    
    .fade-in-up { animation: fadeInUp 0.5s ease-out forwards; opacity: 0; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

    /* HEADER PREMIUM */
    .dp-header { padding: 60px 20px 100px; background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: white; text-align: center; }
    .dp-header-content { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .dp-icon-box { background: rgba(255,255,255,0.15); padding: 18px; border-radius: 20px; backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.2); }
    .dp-title { font-size: 2.8rem; font-weight: 800; margin: 0; letter-spacing: -0.5px; line-height: 1.2;}
    .dp-subtitle { font-size: 1.15rem; opacity: 0.9; margin: 0; line-height: 1.6; max-width: 600px;}

    .dp-main { max-width: 1200px; margin: -50px auto 0; padding: 0 24px; position: relative; z-index: 10; }

    /* TOOLBAR */
    .dp-toolbar { background: white; padding: 20px; border-radius: 24px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); margin-bottom: 48px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 16px;}
    .dp-search-wrap { position: relative; }
    .dp-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .dp-search-input { width: 100%; padding: 14px 20px 14px 50px; border-radius: 16px; border: 1px solid #cbd5e1; font-size: 1.05rem; outline: none; background: #f8fafc; transition: 0.2s; font-family: inherit;}
    .dp-search-input:focus { border-color: #3b82f6; background: white; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1); }

    .dp-filter-scroll { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; padding-bottom: 4px; }
    .dp-filter-scroll::-webkit-scrollbar { display: none; }
    .dp-filter-btn { padding: 10px 24px; border-radius: 100px; border: 1px solid #e2e8f0; background: white; color: #64748b; font-weight: 700; font-size: 0.95rem; cursor: pointer; white-space: nowrap; transition: 0.2s; }
    .dp-filter-btn:hover { border-color: #cbd5e1; color: #0f172a; background: #f8fafc;}
    .dp-filter-btn.active { background: #1e293b; color: white; border-color: #1e293b; box-shadow: 0 4px 10px rgba(0,0,0,0.15);}

    /* SECTION & GRID */
    .dp-section { margin-bottom: 56px; }
    .dp-section-title { font-size: 1.35rem; font-weight: 800; color: #1e293b; margin-bottom: 24px; display: flex; align-items: center; gap: 12px; text-transform: uppercase; letter-spacing: 0.5px;}
    .dp-section-title::after { content: ''; flex: 1; height: 2px; background: #e2e8f0; }
    
    .highlight-section { background: linear-gradient(135deg, #fffbeb 0%, white 100%); padding: 32px 40px; border-radius: 28px; border: 1px solid #fde68a; margin-bottom: 56px; box-shadow: 0 10px 30px -10px rgba(217, 119, 6, 0.1);}
    .highlight-title { color: #d97706; }
    .highlight-title::after { background: #fde68a; }

    .dp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; }
    
    /* DOCUMENT CARD MODERN */
    .dp-card { background: white; border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; transition: 0.3s; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);}
    .dp-card:hover { transform: translateY(-8px); border-color: #bfdbfe; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.08); }
    
    .dp-card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .dp-card-icon { width: 64px; height: 64px; border-radius: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: 0.3s;}
    .dp-card:hover .dp-card-icon { transform: scale(1.1) rotate(-5deg); }
    .dp-card-icon.default { background: #eff6ff; color: #2563eb; }
    .dp-card-icon.excel { background: #ecfdf5; color: #059669; }
    .dp-card-icon.zip { background: #fff7ed; color: #ea580c; }
    .dp-card-icon.image { background: #fdf2f8; color: #db2777; }

    .dp-card-badges { display: flex; flex-direction: column; gap: 8px; align-items: flex-end;}
    .badge-pin { background: linear-gradient(135deg, #f59e0b, #d97706); color: white; font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 8px; display: flex; align-items: center; gap: 4px; box-shadow: 0 2px 6px rgba(217,119,6,0.3);}
    .badge-new { background: #fee2e2; color: #dc2626; font-size: 0.7rem; font-weight: 800; padding: 4px 10px; border-radius: 8px; animation: pulseRed 2s infinite; border: 1px solid #fca5a5;}
    @keyframes pulseRed { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }

    .dp-card-info { flex: 1; margin-bottom: 24px; }
    .dp-card-title { font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 10px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .dp-card-meta { font-size: 0.8rem; color: #64748b; font-weight: 600; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;}
    .cat-pill { background: #f1f5f9; padding: 2px 8px; border-radius: 6px; color: #475569;}

    .dp-card-actions { display: flex; gap: 12px; }
    .dp-btn-outline { flex: 1; background: white; border: 1px solid #cbd5e1; color: #475569; padding: 12px 10px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: 0.2s; font-size: 0.9rem;}
    .dp-btn-outline:hover { background: #f8fafc; border-color: #94a3b8; color: #0f172a; }
    .dp-btn-outline.copied { background: #dcfce7; border-color: #10b981; color: #166534; }
    .dp-btn-solid { flex: 1; background: #2563eb; color: white; border: none; padding: 12px 10px; border-radius: 12px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: 0.2s; font-size: 0.9rem;}
    .dp-btn-solid:hover { background: #1d4ed8; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(37,99,235,0.3);}

    .dp-empty { text-align: center; padding: 80px 20px; background: white; border: 2px dashed #cbd5e1; border-radius: 24px; margin-top: 40px;}
    .dp-empty h3 { color: #1e293b; margin: 0 0 8px; font-size: 1.4rem; font-weight: 800;}
    .dp-empty p { color: #64748b; font-size: 1.05rem; margin: 0;}

    /* SKELETON CSS */
    .dp-skeleton-toolbar { height: 140px; background: #e2e8f0; border-radius: 24px; margin-bottom: 48px; animation: pulseSkel 1.5s infinite;}
    .dp-skeleton-card { background: white; border: 1px solid #e2e8f0; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 16px;}
    .skel-top { display: flex; justify-content: space-between; align-items: flex-start;}
    .skel-icon { width: 64px; height: 64px; border-radius: 16px; background: #e2e8f0; animation: pulseSkel 1.5s infinite;}
    .skel-badge { width: 80px; height: 24px; border-radius: 8px; background: #e2e8f0; animation: pulseSkel 1.5s infinite;}
    .skel-title { height: 24px; width: 80%; background: #e2e8f0; border-radius: 4px; animation: pulseSkel 1.5s infinite;}
    .skel-meta { height: 16px; width: 50%; background: #e2e8f0; border-radius: 4px; animation: pulseSkel 1.5s infinite;}
    .skel-btns { display: flex; gap: 12px; margin-top: 8px;}
    .skel-btn { flex: 1; height: 44px; background: #e2e8f0; border-radius: 12px; animation: pulseSkel 1.5s infinite;}
    @keyframes pulseSkel { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    @media (max-width: 768px) {
        .dp-header { padding: 40px 16px 80px; }
        .dp-title { font-size: 2rem; }
        .dp-card { padding: 20px; }
        .dp-card-actions { flex-direction: column; }
        .highlight-section { padding: 24px 16px; margin: 0 -16px 40px; border-radius: 0; border-left: none; border-right: none;}
    }
`;

export default Dokumen;