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
import { INLINE_CSS_1, cssStyles } from './KalenderPublik.styles';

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
            setTimeout(() => setLoading(false), 500);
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
    const getNamaOrganisasi = useCallback((req) => req.orgId && masterOrgs[req.orgId] ? masterOrgs[req.orgId].name : 'Organisasi Internal', [masterOrgs]);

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

    const getCountdown = (ev) => {
        if (!ev || ev.dateMode === 'TENTATIVE') return null;
        let startDate = ev.tglMulai;
        if (ev.dateMode === 'SERIES' && ev.jadwalSeries?.length > 0) {
            startDate = [...ev.jadwalSeries].sort((a,b) => a.tgl.localeCompare(b.tgl))[0].tgl;
        }
        if (!startDate) return null;

        const today = new Date(); today.setHours(0,0,0,0);
        const target = new Date(startDate); target.setHours(0,0,0,0);
        const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

        if (diffDays > 0) return { text: `H-${diffDays}`, cls: 'bg-blue' };
        if (diffDays === 0) return { text: `Hari Ini!`, cls: 'bg-red' };
        return { text: `Selesai`, cls: 'bg-gray' };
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
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

    const prevMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    const todayMonth = () => setCurrentDate(new Date());

    // --- RENDER KALENDER GRID ---
    const renderCalendarGrid = () => {
        const days = [];
        const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        dayNames.forEach((day, index) => {
            const isWeekend = index === 0 || index === 6;
            days.push(<div key={`h-${day}`} className={`cal-header-day ${isWeekend ? 'weekend-text' : ''}`}>{day}</div>);
        });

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
                                    <span className="ev-time">{ev.dateMode === 'TENTATIVE' ? 'TENTATIF' : (ev.jamMulai || 'All Day')}</span>
                                </div>
                                <span className="ev-title">{ev.namaKegiatan}</span>
                            </div>
                        ))}

                        {/* Label overflow jika lebih dari 2 acara */}
                        {dayEvents.length > 2 && (
                            <div className="more-events-badge">
                                + {dayEvents.length - 2} acara lainnya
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
                    <h3>Tidak Ada Agenda</h3>
                    <p>Tidak ditemukan kegiatan untuk filter/pencarian Anda.</p>
                </div>
            );
        }

        return (
            <div className="list-view-container">
                {sortedEvents.map((ev, idx) => {
                    const countdown = getCountdown(ev);
                    return (
                        <div key={ev.id || idx} className="agenda-card" onClick={() => setSelectedEvent(ev)}>
                            <div className="agenda-indicator" style={{background: countdown?.text === 'Selesai' ? '#cbd5e1' : '#10b981'}}></div>
                            <div className="agenda-content">
                                <div className="agenda-date-box" style={{background: countdown?.text === 'Selesai' ? '#f8fafc' : '#eff6ff', borderColor: countdown?.text === 'Selesai' ? '#e2e8f0' : '#bfdbfe'}}>
                                    <div className="ag-month" style={{color: countdown?.text === 'Selesai' ? '#64748b' : '#dc2626'}}>{ev.dateDisplay ? ev.dateDisplay.split(' ')[1] : '-'}</div>
                                    <div className="ag-date" style={{color: countdown?.text === 'Selesai' ? '#475569' : '#0f172a'}}>{ev.dateDisplay ? ev.dateDisplay.split(' ')[0] : '-'}</div>
                                </div>
                                <div className="agenda-details">
                                    {countdown && <span className={`ag-badge ${countdown.cls}`}>{countdown.text}</span>}
                                    <h4 className="ag-title" style={{color: countdown?.text === 'Selesai' ? '#475569' : '#0f172a'}}>{ev.namaKegiatan}</h4>
                                    <div className="ag-meta">
                                        <span><Users size={14}/> {getNamaOrganisasi(ev)}</span>
                                        <span><MapPin size={14}/> {ev.lokasi || 'Belum diatur'}</span>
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

    if (loading) return <SkeletonLoader />;

    return (
        <div className="public-calendar-wrapper">
            <InlineCss css={cssStyles} />

            <div className="public-header">
                <div className="header-container">
                    <div className="header-text">
                        <h1>Kalender Kegiatan KM Poltek Nuklir</h1>
                        <p>Kalender resmi kegiatan Organisasi Mahasiswa Poltek Nuklir.</p>
                    </div>
                </div>
            </div>

            <div className="content-container">
                <div className="toolbar">
                    <div className="toolbar-left" style={{ opacity: viewMode === 'CALENDAR' ? 1 : 0.3, pointerEvents: viewMode === 'CALENDAR' ? 'auto' : 'none' }}>
                        <button aria-label="Sebelumnya" className="nav-btn" onClick={prevMonth}><ChevronLeft size={20}/></button>
                        <h2>{monthNames[month]} {year}</h2>
                        <button aria-label="Berikutnya" className="nav-btn" onClick={nextMonth}><ChevronRight size={20}/></button>
                        <button className="today-btn" onClick={todayMonth}>Bulan Ini</button>
                    </div>

                    <div className="toolbar-right">
                        <div className="search-box">
                            <Search size={16} className="search-icon" color="#64748b"/>
                            <input maxLength={300} type="text" placeholder="Cari kegiatan..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input"/>
                        </div>
                        <select value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} className="filter-select">
                            <option value="ALL">Semua Organisasi</option>
                            {listOrg.map(org => <option key={org} value={org}>{org}</option>)}
                        </select>
                        <div className="view-toggle">
                            <button aria-label="Tampilan kalender" className={viewMode === 'CALENDAR' ? 'active' : ''} onClick={() => setViewMode('CALENDAR')}><CalendarIcon size={16}/></button>
                            <button aria-label="Daftar" className={viewMode === 'LIST' ? 'active' : ''} onClick={() => setViewMode('LIST')}><List size={16}/></button>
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
                    <div className="modal-box daily-modal">
                        <div className="modal-header">
                            <div>
                                <h2 className="modal-title" style={{fontSize:'1.3rem'}}>
                                    Jadwal {selectedDateInfo.dateObj.toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}
                                </h2>
                                {selectedDateInfo.holidayName && (
                                    <div style={{display:'inline-flex', alignItems:'center', gap:6, background:'#fee2e2', color:'#991b1b', padding:'4px 10px', borderRadius:'6px', fontSize:'0.75rem', fontWeight:700, marginTop:6}}>
                                        <Info size={14}/> Libur: {selectedDateInfo.holidayName}
                                    </div>
                                )}
                            </div>
                            <button aria-label="Tutup" className="btn-close" onClick={() => setSelectedDateInfo(null)}><XCircle size={28}/></button>
                        </div>
                        
                        <div className="modal-body" style={{padding: '20px', backgroundColor: '#f8fafc'}}>
                            <div className="daily-event-list">
                                {selectedDateInfo.events.map((ev, idx) => (
                                    // KLIK ACARA DI SINI -> BUKA DETAIL (LAYER 2)
                                    <div key={idx} className="daily-event-card" onClick={() => setSelectedEvent(ev)}>
                                        <div className="de-time-col">
                                            <span className="de-time">{ev.dateMode === 'TENTATIVE' ? 'TENTATIF' : (ev.jamMulai || 'All Day')}</span>
                                            {ev.jamSelesai && <span className="de-time-end">s.d {ev.jamSelesai}</span>}
                                        </div>
                                        <div className="de-content-col">
                                            <h4 className="de-title">{ev.namaKegiatan}</h4>
                                            <div className="de-meta">
                                                <span><Users size={12}/> {getNamaOrganisasi(ev)}</span>
                                                <span><MapPin size={12}/> {ev.lokasi || 'Belum diatur'}</span>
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
                    <div className="modal-box">
                        <div className="modal-header">
                            <div>
                                <h2 className="modal-title">{selectedEvent.namaKegiatan}</h2>
                                <div className="modal-subtitle">
                                    <span className="org-badge">{getNamaOrganisasi(selectedEvent)}</span>
                                    <span className="div-badge">{selectedEvent.penanggungJawab}</span>
                                </div>
                            </div>
                            {/* Jika ditutup, akan kembali ke Layer 1 (Jika Layer 1 ada) */}
                            <button aria-label="Tutup" className="btn-close" onClick={() => setSelectedEvent(null)}><XCircle size={28}/></button>
                        </div>
                        
                        <div className="modal-body">
                            <div className="modal-grid-2">
                                <div className="info-card">
                                    <div className="ic-icon blue"><CalendarIcon size={20}/></div>
                                    <div>
                                        <div className="ic-label">Jadwal Pelaksanaan</div>
                                        <div className="ic-val">{selectedEvent.dateDisplay || '-'}</div>
                                    </div>
                                </div>
                                <div className="info-card">
                                    <div className="ic-icon purple"><MapPin size={20}/></div>
                                    <div>
                                        <div className="ic-label">Lokasi / Tempat</div>
                                        <div className="ic-val">{selectedEvent.dateMode === 'TENTATIVE' ? 'Akan ditentukan' : (selectedEvent.lokasi || 'Belum diatur')}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="desc-box">
                                <h4><FileText size={16}/> Deskripsi Kegiatan</h4>
                                {/* Ubah dari .deskripsi menjadi .description */}
                                <p>{selectedEvent.description || <em style={{opacity:0.6}}>Panitia tidak menyertakan deskripsi publik.</em>}</p>
                            </div>

                            <div className="contact-box">
                                <div className="cb-icon"><UserCircle size={24}/></div>
                                <div>
                                    <div className="cb-label">Narahubung / Ketua Pelaksana</div>
                                    <div className="cb-val">{selectedEvent.projectOfficer || 'Belum diatur'}</div>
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