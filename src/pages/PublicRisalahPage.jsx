import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { ClipboardList, Search, Calendar, Users, CheckSquare, Paperclip, ChevronDown, Link as LinkIcon } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { createStyleElement } from '../utils/cspSafeStyle';
import { styleSheet } from './PublicRisalahPage.styles';

// --- UI COMPONENTS ---
const EmptyState = ({ text, subtext }) => ( <div className="empty-state"><ClipboardList size={48} /><p className="empty-state-text">{text}</p><p className="empty-state-subtext">{subtext}</p></div> );

// --- MAIN COMPONENT ---
const PublicRisalahPage = () => {
    const [risalahList, setRisalahList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        const styleTag = createStyleElement(); styleTag.innerHTML = styleSheet; styleTag.id = 'public-risalah-style'; document.head.appendChild(styleTag);
        
        // PERBAIKAN KEAMANAN KRITIS (2026-07-30): hanya tampilkan risalah yang eksplisit
        // ditandai isPublished=true — sejalan dengan firestore.rules yang kini membatasi
        // read publik pada dokumen risalah_rapat dengan isPublished == true.
        const qRisalah = query(collection(db, "risalah_rapat"), where("isPublished", "==", true), orderBy("tanggalRapat", "desc"));
        const unsubRisalah = onSnapshot(qRisalah, snapshot => {
            setRisalahList(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/PublicRisalahPage'); setLoading(false); });

        return () => { 
            unsubRisalah();
            const styleElement = document.getElementById('public-risalah-style');
            if(styleElement) styleElement.parentNode.removeChild(styleElement);
        };
    }, []);

    const filteredRisalahList = useMemo(() => {
        return risalahList.filter(item => item.namaRapat.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [risalahList, searchTerm]);

    const toggleExpand = (id) => {
        setExpandedId(prevId => (prevId === id ? null : id));
    };
    
    return (
        <div className="public-page-wrapper">
            <header className="page-header">
                <div className="header-content-wrapper">
                    <ClipboardList size={40} />
                    <div>
                        <h1 className="page-title">Arsip Risalah Rapat</h1>
                        <p className="page-subtitle">Akses catatan dan hasil keputusan rapat-rapat penting BEM KM Poltek Nuklir.</p>
                    </div>
                </div>
            </header>

            <main className="public-page-content">
                <div className="card">
                    <h2 className="section-title">Cari Risalah Rapat</h2>
                    <div className="input-with-icon">
                        <Search size={18} />
                        <input maxLength={300} 
                            type="text"
                            placeholder="Ketik nama atau agenda rapat..."
                            className="input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                
                <div className="risalah-list">
                    {loading ? <p style={{textAlign: 'center', fontSize: '1.2rem', color: '#64748b'}}>Memuat arsip rapat...</p> : (
                        filteredRisalahList.length > 0 ? filteredRisalahList.map(item => {
                            const isExpanded = expandedId === item.id;
                            const daftarHadirList = item.daftarHadir ? item.daftarHadir.split('\n').filter(Boolean) : [];
                            return (
                                <div key={item.id} className={`card risalah-card ${isExpanded ? 'expanded' : ''}`}>
                                    <button className="risalah-card-header" onClick={() => toggleExpand(item.id)}>
                                        <div className="item-main-info">
                                            <h3>{item.namaRapat}</h3>
                                            <small><Calendar size={12}/> {new Date(item.tanggalRapat + 'T00:00:00').toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}</small>
                                        </div>
                                        <div className="item-meta-indicators">
                                            {daftarHadirList.length > 0 && <span><Users size={14} /> {daftarHadirList.length}</span>}
                                            {item.actionItems?.length > 0 && <span><CheckSquare size={14} /> {item.actionItems.length}</span>}
                                            {item.lampiran?.length > 0 && <span><Paperclip size={14} /> {item.lampiran.length}</span>}
                                        </div>
                                        <ChevronDown size={24} className="chevron-icon" />
                                    </button>
                                    
                                    {isExpanded && (
                                        <div className="risalah-card-body">
                                            {item.notulensi && <div className="risalah-section"><h4>Notulensi / Ringkasan</h4><p>{item.notulensi}</p></div>}
                                            {item.hasilKeputusan && <div className="risalah-section"><h4>Hasil Keputusan</h4><p>{item.hasilKeputusan}</p></div>}
                                            {daftarHadirList.length > 0 && <div className="risalah-section"><h4>Daftar Hadir</h4><ol>{daftarHadirList.map((nama, i) => <li key={i}>{nama}</li>)}</ol></div>}
                                            {item.actionItems?.length > 0 && <div className="risalah-section"><h4>Tugas & Tindak Lanjut</h4><div className="action-item-list">{item.actionItems.map(task => <div key={task.id} className={`action-item ${task.status === 'Selesai' ? 'done' : ''}`}><CheckSquare size={16}/><span><strong>{task.penanggungJawab}:</strong> {task.tugas}</span></div>)}</div></div>}
                                            {item.lampiran?.length > 0 && <div className="risalah-section"><h4>Lampiran</h4><div className="attachment-list">{item.lampiran.map(file => <a key={file.id} href={safeHref(file.link)} target="_blank" rel="noopener noreferrer" className="attachment-item"><LinkIcon size={14}/>{file.namaFile}</a>)}</div></div>}
                                        </div>
                                    )}
                                </div>
                            )
                        }) : <EmptyState text="Tidak Ada Risalah Rapat" subtext="Tidak ada data yang cocok dengan pencarian Anda."/>
                    )}
                </div>
            </main>
        </div>
    );
};


export default PublicRisalahPage;