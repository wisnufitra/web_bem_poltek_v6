import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../utils/safeUrl';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { ClipboardList, Search, Calendar, Users, CheckSquare, Paperclip, ChevronDown, Link as LinkIcon } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { createStyleElement } from '../utils/cspSafeStyle';
import { useI18n } from '../i18n/I18nProvider';
import { styleSheet } from './PublicRisalahPage.styles';

// --- UI COMPONENTS ---
const EmptyState = ({ text, subtext }) => ( <div className="empty-state"><ClipboardList size={48} aria-hidden="true" /><p className="empty-state-text">{text}</p><p className="empty-state-subtext">{subtext}</p></div> );

// --- MAIN COMPONENT ---
const PublicRisalahPage = () => {
    const { t, formatDate } = useI18n();
    const [risalahList, setRisalahList] = useState([]);
    const [loading, setLoading] = useState(true);
    // Galat pemuatan (mis. izin ditolak) harus tampil sebagai galat, bukan "tidak ada risalah".
    const [loadError, setLoadError] = useState(null);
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
            setLoadError(null);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/PublicRisalahPage'); setLoadError(error && error.code ? error.code : 'unknown'); setLoading(false); });

        return () => {
            unsubRisalah();
            const styleElement = document.getElementById('public-risalah-style');
            if(styleElement) styleElement.parentNode.removeChild(styleElement);
        };
    }, []);

    const filteredRisalahList = useMemo(() => {
        const kata = searchTerm.trim().toLowerCase();
        return risalahList.filter(item => String(item.namaRapat || '').toLowerCase().includes(kata));
    }, [risalahList, searchTerm]);

    const formatTanggal = (tgl) => {
        if (!tgl) return t('disclosure.minutesNoDate');
        return formatDate(tgl + 'T00:00:00', { day: 'numeric', month: 'long', year: 'numeric' }) || t('disclosure.minutesNoDate');
    };

    const pesanGalat = loadError === 'permission-denied'
        ? t('disclosure.minutesErrDenied')
        : loadError === 'resource-exhausted'
            ? t('disclosure.minutesErrQuota')
            : t('disclosure.minutesErrGeneric');

    const toggleExpand = (id) => {
        setExpandedId(prevId => (prevId === id ? null : id));
    };

    return (
        <div className="public-page-wrapper">
            <header className="page-header">
                <div className="header-content-wrapper">
                    <ClipboardList size={40} aria-hidden="true" />
                    <div>
                        <h1 className="page-title">{t('disclosure.minutesTitle')}</h1>
                        <p className="page-subtitle">{t('disclosure.minutesSubtitle')}</p>
                    </div>
                </div>
            </header>

            <main className="public-page-content">
                <div className="card">
                    <h2 className="section-title">{t('disclosure.minutesSearchTitle')}</h2>
                    <div className="input-with-icon">
                        <Search size={18} aria-hidden="true" />
                        <input maxLength={300}
                            type="text"
                            aria-label={t('disclosure.minutesSearchLabel')}
                            placeholder={t('disclosure.minutesSearchPlaceholder')}
                            className="input"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="risalah-list">
                    {loading ? <p role="status" style={{textAlign: 'center', fontSize: '1.2rem', color: '#64748b'}}>{t('disclosure.minutesLoading')}</p> : loadError ? (
                        <div role="alert"><EmptyState text={t('disclosure.minutesErrorTitle')} subtext={pesanGalat}/></div>
                    ) : (
                        filteredRisalahList.length > 0 ? filteredRisalahList.map(item => {
                            const isExpanded = expandedId === item.id;
                            const daftarHadirList = item.daftarHadir ? item.daftarHadir.split('\n').filter(Boolean) : [];
                            return (
                                <div key={item.id} className={`card risalah-card ${isExpanded ? 'expanded' : ''}`}>
                                    <button type="button" className="risalah-card-header" aria-expanded={isExpanded} onClick={() => toggleExpand(item.id)}>
                                        <div className="item-main-info">
                                            <h3>{item.namaRapat}</h3>
                                            <small><Calendar size={12} aria-hidden="true"/> {formatTanggal(item.tanggalRapat)}</small>
                                        </div>
                                        <div className="item-meta-indicators">
                                            {daftarHadirList.length > 0 && <span><Users size={14} aria-hidden="true" /> {daftarHadirList.length}</span>}
                                            {item.actionItems?.length > 0 && <span><CheckSquare size={14} aria-hidden="true" /> {item.actionItems.length}</span>}
                                            {item.lampiran?.length > 0 && <span><Paperclip size={14} aria-hidden="true" /> {item.lampiran.length}</span>}
                                        </div>
                                        <ChevronDown size={24} className="chevron-icon" aria-hidden="true" />
                                    </button>

                                    {isExpanded && (
                                        <div className="risalah-card-body">
                                            {item.notulensi && <div className="risalah-section"><h4>{t('disclosure.minutesNotes')}</h4><p>{item.notulensi}</p></div>}
                                            {item.hasilKeputusan && <div className="risalah-section"><h4>{t('disclosure.minutesDecisions')}</h4><p>{item.hasilKeputusan}</p></div>}
                                            {daftarHadirList.length > 0 && <div className="risalah-section"><h4>{t('disclosure.minutesAttendees')}</h4><ol>{daftarHadirList.map((nama, i) => <li key={i}>{nama}</li>)}</ol></div>}
                                            {item.actionItems?.length > 0 && <div className="risalah-section"><h4>{t('disclosure.minutesActions')}</h4><div className="action-item-list">{item.actionItems.map((task, ti) => <div key={task.id || ti} className={`action-item ${task.status === 'Selesai' ? 'done' : ''}`}><CheckSquare size={16} aria-hidden="true"/><span><strong>{task.penanggungJawab}:</strong> {task.tugas}</span></div>)}</div></div>}
                                            {item.lampiran?.length > 0 && <div className="risalah-section"><h4>{t('disclosure.minutesAttachments')}</h4><div className="attachment-list">{item.lampiran.map((file, fi) => <a key={file.id || fi} href={safeHref(file.link)} target="_blank" rel="noopener noreferrer" className="attachment-item"><LinkIcon size={14} aria-hidden="true"/>{file.namaFile}</a>)}</div></div>}
                                        </div>
                                    )}
                                </div>
                            )
                        }) : <EmptyState text={t('disclosure.minutesEmptyTitle')} subtext={searchTerm.trim() ? t('disclosure.minutesEmptySearch') : t('disclosure.minutesEmptyNone')}/>
                    )}
                </div>
            </main>
        </div>
    );
};


export default PublicRisalahPage;
