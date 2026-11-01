import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { db } from '../../firebase/firebaseConfig';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  MapPin,
  Users,
  FileText,
  UserCircle,
  XCircle,
  List,
  Info,
  ChevronRightSquare,
} from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { useModalBehavior, keyActivate } from '../../hooks/useModalBehavior';
import { useI18n } from '../../i18n/I18nProvider';
import { INLINE_CSS_1, cssStyles } from './KalenderPublik.styles';

const ORG_INTERNAL = 'Organisasi Internal'; // nilai penyaring (bukan teks tampil; teks tampil lewat kamus)

// --- KOMPONEN SKELETON LOADER ---
const SkeletonLoader = () => (
    <div style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <InlineCss css={INLINE_CSS_1} />
        <div className="skel" style={{ height: 80, width: '100%', marginBottom: 24, borderRadius: 16 }}></div>
        <div className="skel" style={{ height: 50, width: '100%', marginBottom: 24, borderRadius: 12 }}></div>
        <div className="skel" style={{ height: '60vh', width: '100%', borderRadius: 16 }}></div>
    </div>
);

const KalenderPublik = () => {
    const { t, lang, formatDate } = useI18n();
    const [programs, setPrograms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState(new Date());
    
    // --- STATE POPUP LAYER ---
    const [selectedDateInfo, setSelectedDateInfo] = useState(null); // Popup Layer 1: List Acara Harian
    const [selectedEvent, setSelectedEvent] = useState(null);       // Popup Layer 2: Detail Acara
    
    // UI State
    const [masterOrgs, setMasterOrgs] = useState({});
    const [holidays, setHolidays] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [filterOrg, setFilterOrg] = useState('ALL');
    const [viewMode, setViewMode] = useState('CALENDAR');

    // --- FETCH DATA ---
    useEffect(() => {
        const fetchMasterOrgs = async () => {
            try {
                const docRef = doc(db, 'master_metadata', 'organization_structure');
                const snap = await getDoc(docRef);
                if (snap.exists() && snap.data().entities) setMasterOrgs(snap.data().entities);
            } catch (error) { console.error("Error fetching orgs:", error); }
        };
        fetchMasterOrgs();

        const qEvents = query(collection(db, 'programs'), where('statusPenanggalan', '==', 'APPROVED_DAGRI'));
        const unsub = onSnapshot(qEvents, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            setPrograms(list);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/public/KalenderPublik'); setLoading(false); });

        return () => unsub();
    }, []);

    const tahunKalender = currentDate.getFullYear();
    useEffect(() => {
        const fetchHolidays = async () => {
            const currentYear = tahunKalender;
            try {
                // API Publik Global (Sangat stabil, tanpa limit Vercel)
                const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${currentYear}/ID`);
                if (!res.ok) throw new Error("API Timeout");
                
                const data = await res.json();
                const holidayMap = {};
                data.forEach(item => {
                    // Mapping format Nager.Date
                    holidayMap[item.date] = item.localName;
                });
                setHolidays(holidayMap);
            } catch (err) {
                console.warn("API Libur offline, menggunakan sistem fallback internal.");
                // Fallback internal statis agar aplikasi TIDAK PERNAH error di console
                setHolidays({ 
                    "2025-08-17": "Kemerdekaan RI", "2025-12-25": "Hari Raya Natal",
                    "2026-01-01": "Tahun Baru Masehi", "2026-02-18": "Isra Mikraj", 
                    "2026-03-20": "Idul Fitri", "2026-05-01": "Hari Buruh", 
                    "2026-08-17": "Kemerdekaan RI", "2026-12-25": "Hari Raya Natal" 
                });
            }
        };
        fetchHolidays();
    }, [tahunKalender]);

    // --- HELPER FUNCTIONS ---
    const getNamaOrganisasi = useCallback((req) => req.orgId && masterOrgs[req.orgId] ? masterOrgs[req.orgId].name : ORG_INTERNAL, [masterOrgs]);
    const labelOrg = (nama) => (nama === ORG_INTERNAL ? t('calendar.internalOrg') : nama);

    const getDatesOfEvent = (ev) => {
        let dates = [];
        if (!ev) return dates;
        if (ev.dateMode === 'TENTATIVE' && ev.bulanTentatif) dates.push(`${ev.bulanTentatif}-01`);
        else if (ev.dateMode === 'SINGLE' || (!ev.dateMode && ev.tglMulai)) dates.push(ev.tglMulai);
        else if (ev.dateMode === 'RANGE' && ev.tglMulai && ev.tglSelesai) {
            let curr = new Date(ev.tglMulai + "T00:00:00"); 
            let end = new Date(ev.tglSelesai + "T00:00:00");
            while (curr <= end) {
                const yyyy = curr.getFullYear();
                const mm = String(curr.getMonth() + 1).padStart(2, '0');
                const dd = String(curr.getDate()).padStart(2, '0');
                dates.push(`${yyyy}-${mm}-${dd}`);
                curr.setDate(curr.getDate() + 1);
            }
        } else if (ev.dateMode === 'SERIES' && ev.jadwalSeries) {
            ev.jadwalSeries.forEach(s => { if(s.tgl) dates.push(s.tgl); });
        }
        return dates.filter(Boolean);
    };

    const isEventOnDate = (ev, dateStr) => getDatesOfEvent(ev).includes(dateStr);


    // Tanggal pertama & terakhir kegiatan (teks YYYY-MM-DD), dipakai untuk hitung mundur dan kotak tanggal pada daftar.
    const getSpan = (ev) => {
        const dates = getDatesOfEvent(ev).sort();
        if (dates.length === 0) return null;
        return { first: dates[0], last: dates[dates.length - 1] };
    };

    const dayDiff = (dateStr) => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const target = new Date(`${dateStr}T00:00:00`); // waktu lokal, bukan UTC, supaya tidak meleset sehari
        return Math.round((target - today) / (1000 * 60 * 60 * 24));
    };

    const getCountdown = (ev) => {
        if (!ev || ev.dateMode === 'TENTATIVE') return null;
        const span = getSpan(ev);
        if (!span) return null;
        const toStart = dayDiff(span.first);
        const toEnd = dayDiff(span.last);
        // `done` dipisahkan dari teks agar tidak bergantung pada bahasa
        if (toEnd < 0) return { text: t('calendar.done'), cls: 'bg-gray', done: true };
        if (toStart > 0) return { text: t('calendar.countdown', { n: toStart }), cls: 'bg-blue' };
        // sudah mulai tetapi belum selesai: kegiatan beberapa hari tetap "Berlangsung", bukan "Selesai"
        return { text: toStart === 0 && toEnd === 0 ? t('calendar.today') : t('calendar.ongoing'), cls: 'bg-red' };
    };

    // Kotak tanggal pada tampilan daftar: dihitung dari tanggal sebenarnya. Dulu memecah teks dateDisplay, yang salah untuk
    // kegiatan berseri ("3 Pertemuan (Mulai: ...)") dan tentatif ("Oktober 2026"): bulan/tanggalnya tertukar atau berisi kata.
    const getDateBox = (ev) => {
        const span = getSpan(ev);
        if (!span) return { month: '-', day: '-' };
        const d = new Date(`${span.first}T00:00:00`);
        if (Number.isNaN(d.getTime())) return { month: '-', day: '-' };
        return { month: formatDate(d, { month: 'short' }), day: ev.dateMode === 'TENTATIVE' ? '…' : String(d.getDate()) };
    };

    // --- FILTER DATA ---
    const listOrg = useMemo(() => Array.from(new Set(programs.map(p => getNamaOrganisasi(p)).filter(Boolean))).sort(), [programs, getNamaOrganisasi]);

    const eventsToRender = useMemo(() => {
        return programs.filter(p => {
            const matchOrg = filterOrg === 'ALL' || getNamaOrganisasi(p) === filterOrg;
            const keyword = searchQuery.toLowerCase();
            const matchSearch = !keyword || 
                p.namaKegiatan?.toLowerCase().includes(keyword) || 
                p.penanggungJawab?.toLowerCase().includes(keyword) ||
                getNamaOrganisasi(p).toLowerCase().includes(keyword);
            return matchOrg && matchSearch; 
        });
    }, [programs, filterOrg, searchQuery, getNamaOrganisasi]);

    // Calendar Vars
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const monthNames = Array.from({ length: 12 }, (_, i) => formatDate(new Date(2000, i, 1), { month: 'long' }));

    // Teks jadwal untuk jendela detail. Bahasa Indonesia memakai teks yang tersimpan (dateDisplay); bahasa lain disusun ulang
    // dari tanggal sebenarnya supaya nama bulan dan kata sambung ikut berganti.
    const formatJadwal = (ev) => {
        if (lang === 'id' || !ev) return (ev && ev.dateDisplay) || '-';
        const span = getSpan(ev);
        if (!span) return ev.dateDisplay || '-';
        const lokal = (s) => new Date(`${s}T00:00:00`);
        if (ev.dateMode === 'TENTATIVE') return formatDate(lokal(span.first), { month: 'long', year: 'numeric' });
        if (ev.dateMode === 'RANGE') return `${formatDate(lokal(span.first), { day: 'numeric', month: 'short' })} - ${formatDate(lokal(span.last), { day: 'numeric', month: 'short', year: 'numeric' })}`;
        if (ev.dateMode === 'SERIES') return t('calendar.series', { n: getDatesOfEvent(ev).length, tanggal: formatDate(lokal(span.first), { day: 'numeric', month: 'short' }) });
        const tgl = formatDate(lokal(span.first), { day: 'numeric', month: 'short', year: 'numeric' });
        return ev.jamMulai ? `${tgl} • ${ev.jamMulai}` : tgl;
    };

    const prevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    const todayMonth = () => setCurrentDate(new Date());

    // --- RENDER KALENDER GRID ---
    const renderCalendarGrid = () => {
        const days = [];
        for (let index = 0; index < 7; index++) {
            const isWeekend = index === 0 || index === 6;
            days.push(<div key={`h-${index}`} className={`cal-header-day ${isWeekend ? 'weekend-text' : ''}`}>{t(`calendar.day.${index}`)}</div>);
        }

        for (let i = 0; i < firstDay; i++) days.push(<div key={`blank-${i}`} className="cal-cell blank"></div>);

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dateObj = new Date(year, month, d);
            const isToday = new Date().toDateString() === dateObj.toDateString();
            const isSunday = dateObj.getDay() === 0;
            const isWeekend = isSunday || dateObj.getDay() === 6; 
            const holidayName = holidays[dateStr];
            
            const dayEvents = eventsToRender.filter(ev => isEventOnDate(ev, dateStr));
            const hasEvents = dayEvents.length > 0;

            days.push(
                <div 
                    key={d} 
                    // Jika ada event, kotak menjadi interaktif (clickable-cell)
                    className={`cal-cell ${isToday ? 'today' : ''} ${(isWeekend || holidayName) && !isToday ? 'weekend-cell' : ''} ${hasEvents ? 'clickable-cell' : ''}`}
                    {...(hasEvents ? {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': t('calendar.cellLabel', { tanggal: `${d} ${monthNames[month]} ${year}`, n: dayEvents.length }) + (holidayName ? t('calendar.cellHoliday', { nama: holidayName }) : ''),
                        onKeyDown: keyActivate(() => setSelectedDateInfo({ dateObj, dateStr, events: dayEvents, holidayName })),
                    } : {})}
                    onClick={() => {
                        // KLIK TANGGAL -> BUKA POPUP AGENDA HARIAN
                        if (hasEvents) {
                            setSelectedDateInfo({ dateObj, dateStr, events: dayEvents, holidayName });
                        }
                    }}
                >
                    <div className="cal-cell-header">
                        <div className={`cal-date-number ${holidayName || isSunday ? 'holiday-number' : ''}`}>{d}</div>
                        {holidayName && <div className="holiday-badge" title={holidayName}>{holidayName}</div>}
                    </div>
                    <div className="cal-events-wrapper">
                        {/* Render max 2 acara saja agar tinggi kalender seragam */}
                        {dayEvents.slice(0, 2).map(ev => (
                            <div key={`${ev.id}-${d}`} className={`cal-event-pill approved ${ev.dateMode === 'TENTATIVE' ? 'tentative-event' : ''}`}>
                                <div className="ev-time-wrap">
                                    <span className="ev-time">{ev.dateMode === 'TENTATIVE' ? t('calendar.tentative') : (ev.jamMulai || t('calendar.allDay'))}</span>
                                </div>
                                <span className="ev-title">{ev.namaKegiatan}</span>
                            </div>
                        ))}

                        {/* Label overflow jika lebih dari 2 acara */}
                        {dayEvents.length > 2 && (
                            <div className="more-events-badge">
                                {t('calendar.moreEvents', { n: dayEvents.length - 2 })}
                            </div>
                        )}
                    </div>
                </div>
            );
        }
        return days;
    };

    // --- RENDER LIST VIEW ---
    const renderListView = () => {
        const sortedEvents = [...eventsToRender].sort((a, b) => {
            const dateA = a.timestampSort || a.tglMulai || '9999-12-31';
            const dateB = b.timestampSort || b.tglMulai || '9999-12-31';
            return dateA.localeCompare(dateB);
        });

        if (sortedEvents.length === 0) {
            return (
                <div className="empty-state">
                    <CalendarIcon size={48} color="#cbd5e1" style={{marginBottom: 16}}/>
                    <h3>{t('calendar.emptyTitle')}</h3>
                    <p>{t('calendar.emptyDesc')}</p>
                </div>
            );
        }

        return (
            <div className="list-view-container">
                {sortedEvents.map((ev, idx) => {
                    const countdown = getCountdown(ev);
                    const box = getDateBox(ev);
                    return (
                        <div key={ev.id || idx} className="agenda-card" role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)} onKeyDown={keyActivate(() => setSelectedEvent(ev))}>
                            <div className="agenda-indicator" style={{background: countdown?.done ? '#cbd5e1' : '#10b981'}}></div>
                            <div className="agenda-content">
                                <div className="agenda-date-box" style={{background: countdown?.done ? '#f8fafc' : '#eff6ff', borderColor: countdown?.done ? '#e2e8f0' : '#bfdbfe'}}>
                                    <div className="ag-month" style={{color: countdown?.done ? '#64748b' : '#dc2626'}}>{box.month}</div>
                                    <div className="ag-date" style={{color: countdown?.done ? '#475569' : '#0f172a'}}>{box.day}</div>
                                </div>
                                <div className="agenda-details">
                                    {countdown && <span className={`ag-badge ${countdown.cls}`}>{countdown.text}</span>}
                                    <h4 className="ag-title" style={{color: countdown?.done ? '#475569' : '#0f172a'}}>{ev.namaKegiatan}</h4>
                                    <div className="ag-meta">
                                        <span><Users size={14}/> {labelOrg(getNamaOrganisasi(ev))}</span>
                                        <span><MapPin size={14}/> {ev.lokasi || t('calendar.notSet')}</span>
                                    </div>
                                </div>
                                <div className="ag-arrow"><ChevronRight size={20}/></div>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    // Esc menutup jendela teratas (detail acara dulu, baru agenda harian); halaman di belakang tidak ikut tergulir
    useModalBehavior(!!(selectedDateInfo || selectedEvent), () => {
        if (selectedEvent) setSelectedEvent(null); else setSelectedDateInfo(null);
    });

    if (loading) return <SkeletonLoader />;

    return (
        <div className="public-calendar-wrapper">
            <InlineCss css={cssStyles} />

            <div className="public-header">
                <div className="header-container">
                    <div className="header-text">
                        <h1>{t('calendar.title')}</h1>
                        <p>{t('calendar.subtitle')}</p>
                    </div>
                </div>
            </div>

            <div className="content-container">
                <div className="toolbar">
                    <div className="toolbar-left" style={{ opacity: viewMode === 'CALENDAR' ? 1 : 0.3, pointerEvents: viewMode === 'CALENDAR' ? 'auto' : 'none' }}>
                        <button aria-label={t('calendar.prevMonth')} className="nav-btn" onClick={prevMonth} disabled={viewMode !== 'CALENDAR'}><ChevronLeft size={20}/></button>
                        <h2>{monthNames[month]} {year}</h2>
                        <button aria-label={t('calendar.nextMonth')} className="nav-btn" onClick={nextMonth} disabled={viewMode !== 'CALENDAR'}><ChevronRight size={20}/></button>
                        <button className="today-btn" onClick={todayMonth} disabled={viewMode !== 'CALENDAR'}>{t('calendar.thisMonth')}</button>
                    </div>

                    <div className="toolbar-right">
                        <div className="search-box">
                            <Search size={16} className="search-icon" color="#64748b"/>
                            <input maxLength={300} type="text" aria-label={t('calendar.searchLabel')} placeholder={t('calendar.searchPlaceholder')} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input"/>
                        </div>
                        <select aria-label={t('calendar.orgFilterLabel')} value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} className="filter-select">
                            <option value="ALL">{t('calendar.allOrgs')}</option>
                            {listOrg.map(org => <option key={org} value={org}>{labelOrg(org)}</option>)}
                        </select>
                        <div className="view-toggle">
                            <button aria-label={t('calendar.viewCalendar')} aria-pressed={viewMode === 'CALENDAR'} className={viewMode === 'CALENDAR' ? 'active' : ''} onClick={() => setViewMode('CALENDAR')}><CalendarIcon size={16}/></button>
                            <button aria-label={t('calendar.viewList')} aria-pressed={viewMode === 'LIST'} className={viewMode === 'LIST' ? 'active' : ''} onClick={() => setViewMode('LIST')}><List size={16}/></button>
                        </div>
                    </div>
                </div>

                <div className="main-render-area">
                    {viewMode === 'CALENDAR' ? (
                        <div className="calendar-scroll-area">
                            <div className="calendar-grid">{renderCalendarGrid()}</div>
                        </div>
                    ) : renderListView()}
                </div>
            </div>

            {/* ========================================================= */}
            {/* MODAL LAYER 1: AGENDA HARIAN (Muncul saat klik Tanggal)   */}
            {/* ========================================================= */}
            {selectedDateInfo && !selectedEvent && (
                <div className="modal-overlay" onClick={(e) => {if(e.target === e.currentTarget) setSelectedDateInfo(null)}}>
                    <div className="modal-box daily-modal" role="dialog" aria-modal="true" aria-label={t('calendar.dailyDialog')}>
                        <div className="modal-header">
                            <div>
                                <h2 className="modal-title" style={{fontSize:'1.3rem'}}>
                                    {t('calendar.dailyTitle', { tanggal: formatDate(selectedDateInfo.dateObj, {weekday:'long', day:'numeric', month:'long', year:'numeric'}) })}
                                </h2>
                                {selectedDateInfo.holidayName && (
                                    <div style={{display:'inline-flex', alignItems:'center', gap:6, background:'#fee2e2', color:'#991b1b', padding:'4px 10px', borderRadius:'6px', fontSize:'0.75rem', fontWeight:700, marginTop:6}}>
                                        <Info size={14}/> {t('calendar.holiday', { nama: selectedDateInfo.holidayName })}
                                    </div>
                                )}
                            </div>
                            <button aria-label={t('calendar.closeDialog')} className="btn-close" onClick={() => setSelectedDateInfo(null)}><XCircle size={28}/></button>
                        </div>
                        
                        <div className="modal-body" style={{padding: '20px', backgroundColor: '#f8fafc'}}>
                            <div className="daily-event-list">
                                {selectedDateInfo.events.map((ev, idx) => (
                                    // KLIK ACARA DI SINI -> BUKA DETAIL (LAYER 2)
                                    <div key={idx} className="daily-event-card" role="button" tabIndex={0} onClick={() => setSelectedEvent(ev)} onKeyDown={keyActivate(() => setSelectedEvent(ev))}>
                                        <div className="de-time-col">
                                            <span className="de-time">{ev.dateMode === 'TENTATIVE' ? t('calendar.tentative') : (ev.jamMulai || t('calendar.allDay'))}</span>
                                            {ev.jamSelesai && <span className="de-time-end">{t('calendar.until', { jam: ev.jamSelesai })}</span>}
                                        </div>
                                        <div className="de-content-col">
                                            <h4 className="de-title">{ev.namaKegiatan}</h4>
                                            <div className="de-meta">
                                                <span><Users size={12}/> {labelOrg(getNamaOrganisasi(ev))}</span>
                                                <span><MapPin size={12}/> {ev.lokasi || t('calendar.notSet')}</span>
                                            </div>
                                        </div>
                                        <ChevronRightSquare size={20} color="#cbd5e1" className="de-arrow"/>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================= */}
            {/* MODAL LAYER 2: DETAIL ACARA (Muncul saat klik Acara)      */}
            {/* ========================================================= */}
            {selectedEvent && (
                <div className="modal-overlay" style={{zIndex: 10000}} onClick={(e) => {if(e.target === e.currentTarget) setSelectedEvent(null)}}>
                    <div className="modal-box" role="dialog" aria-modal="true" aria-label={t('calendar.detailDialog', { nama: selectedEvent.namaKegiatan || '' })}>
                        <div className="modal-header">
                            <div>
                                <h2 className="modal-title">{selectedEvent.namaKegiatan}</h2>
                                <div className="modal-subtitle">
                                    <span className="org-badge">{labelOrg(getNamaOrganisasi(selectedEvent))}</span>
                                    <span className="div-badge">{selectedEvent.penanggungJawab}</span>
                                </div>
                            </div>
                            {/* Jika ditutup, akan kembali ke Layer 1 (Jika Layer 1 ada) */}
                            <button aria-label={t('calendar.closeDialog')} className="btn-close" onClick={() => setSelectedEvent(null)}><XCircle size={28}/></button>
                        </div>
                        
                        <div className="modal-body">
                            <div className="modal-grid-2">
                                <div className="info-card">
                                    <div className="ic-icon blue"><CalendarIcon size={20}/></div>
                                    <div>
                                        <div className="ic-label">{t('calendar.schedule')}</div>
                                        <div className="ic-val">{formatJadwal(selectedEvent)}</div>
                                    </div>
                                </div>
                                <div className="info-card">
                                    <div className="ic-icon purple"><MapPin size={20}/></div>
                                    <div>
                                        <div className="ic-label">{t('calendar.location')}</div>
                                        <div className="ic-val">{selectedEvent.dateMode === 'TENTATIVE' ? t('calendar.toBeDetermined') : (selectedEvent.lokasi || t('calendar.notSet'))}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="desc-box">
                                <h4><FileText size={16}/> {t('calendar.description')}</h4>
                                {/* Ubah dari .deskripsi menjadi .description */}
                                <p>{selectedEvent.description || <em style={{opacity:0.6}}>{t('calendar.noDescription')}</em>}</p>
                            </div>

                            <div className="contact-box">
                                <div className="cb-icon"><UserCircle size={24}/></div>
                                <div>
                                    <div className="cb-label">{t('calendar.contact')}</div>
                                    <div className="cb-val">{selectedEvent.projectOfficer || t('calendar.notSet')}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- CSS STYLES ---

export default KalenderPublik;