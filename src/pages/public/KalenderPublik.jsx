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

// --- KOMPONEN SKELETON LOADER ---
const SkeletonLoader = () => (
    <div style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <style>{`
            @keyframes shimmer { 0% { background-position: -1000px 0; } 100% { background-position: 1000px 0; } }
            .skel { background: #f1f5f9; background-image: linear-gradient(90deg, #f1f5f9 0px, #e2e8f0 40px, #f1f5f9 80px); background-size: 1000px 100%; animation: shimmer 2s infinite linear; border-radius: 8px; }
        `}</style>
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
        });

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
            <style>{cssStyles}</style>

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
                        <button className="nav-btn" onClick={prevMonth}><ChevronLeft size={20}/></button>
                        <h2>{monthNames[month]} {year}</h2>
                        <button className="nav-btn" onClick={nextMonth}><ChevronRight size={20}/></button>
                        <button className="today-btn" onClick={todayMonth}>Bulan Ini</button>
                    </div>

                    <div className="toolbar-right">
                        <div className="search-box">
                            <Search size={16} className="search-icon" color="#64748b"/>
                            <input type="text" placeholder="Cari kegiatan..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input"/>
                        </div>
                        <select value={filterOrg} onChange={(e) => setFilterOrg(e.target.value)} className="filter-select">
                            <option value="ALL">Semua Organisasi</option>
                            {listOrg.map(org => <option key={org} value={org}>{org}</option>)}
                        </select>
                        <div className="view-toggle">
                            <button className={viewMode === 'CALENDAR' ? 'active' : ''} onClick={() => setViewMode('CALENDAR')}><CalendarIcon size={16}/></button>
                            <button className={viewMode === 'LIST' ? 'active' : ''} onClick={() => setViewMode('LIST')}><List size={16}/></button>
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
                            <button className="btn-close" onClick={() => setSelectedDateInfo(null)}><XCircle size={28}/></button>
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
                            <button className="btn-close" onClick={() => setSelectedEvent(null)}><XCircle size={28}/></button>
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
const cssStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    .public-calendar-wrapper { font-family: 'Inter', sans-serif; background: #f8fafc; min-height: 100vh; color: #0f172a; }

    /* ========================================= */
    /* 1. DESKTOP STYLES                         */
    /* ========================================= */
    .public-header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: white; padding: 40px 20px; text-align: center; }
    .header-container { max-width: 800px; margin: 0 auto; }
    .header-text h1 { margin: 0 0 10px; font-size: 2.2rem; font-weight: 800; letter-spacing: -0.5px; }
    .header-text p { margin: 0; font-size: 1.05rem; color: #94a3b8; line-height: 1.5; }

    .content-container { max-width: 1200px; margin: -30px auto 40px; padding: 0 20px; position: relative; z-index: 10; }
    .toolbar { background: white; padding: 16px 24px; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; border: 1px solid #e2e8f0; margin-bottom: 24px; }
    
    .toolbar-left { display: flex; align-items: center; gap: 16px; transition: 0.3s; }
    .toolbar-left h2 { margin: 0; font-size: 1.3rem; min-width: 170px; text-align: center; color: #1e293b; }
    .nav-btn { background: #f1f5f9; border: none; width: 38px; height: 38px; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #475569; transition: 0.2s; }
    .nav-btn:hover { background: #e2e8f0; color: #0f172a; transform: scale(1.05); }
    .today-btn { background: #eff6ff; color: #2563eb; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; transition: 0.2s; }
    .today-btn:hover { background: #dbeafe; }

    .toolbar-right { display: flex; align-items: center; gap: 16px; }
    .search-box { position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 14px; }
    .search-input { padding: 10px 16px 10px 42px; border-radius: 12px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; font-size: 0.95rem; width: 240px; transition: 0.2s; background: #f8fafc; }
    .search-input:focus { border-color: #2563eb; background: white; box-shadow: 0 0 0 4px rgba(37,99,235,0.1); width: 280px; }
    
    .filter-select { padding: 10px 16px; border-radius: 12px; border: 1px solid #cbd5e1; outline: none; background: #f8fafc; font-weight: 600; color: #475569; cursor: pointer; font-family: inherit; font-size: 0.95rem; transition: 0.2s; }
    .filter-select:hover { border-color: #94a3b8; }
    
    .view-toggle { display: flex; background: #f1f5f9; padding: 4px; border-radius: 12px; border: 1px solid #e2e8f0; }
    .view-toggle button { background: transparent; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; color: #64748b; transition: 0.2s; }
    .view-toggle button.active { background: white; color: #2563eb; box-shadow: 0 2px 4px rgba(0,0,0,0.05); font-weight: 700; }

    /* CALENDAR GRID (DESKTOP) */
    .calendar-scroll-area { width: 100%; }
    .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; background: transparent; }
    .cal-header-day { text-align: center; padding: 12px 10px; font-weight: 800; color: #64748b; border-bottom: 2px solid #e2e8f0; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.5px; }
    .cal-header-day.weekend-text { color: #dc2626; }
    
    .cal-cell { background: white; min-height: 140px; padding: 14px; border-radius: 16px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .cal-cell.blank { background: transparent; border: none; box-shadow: none; }
    .cal-cell.weekend-cell { background: #fef2f2; border-color: #fee2e2; }
    .cal-cell.today { border: 2px solid #2563eb; background: #eff6ff; }
    
    /* Hover Interaktif pada Sel (Bukan pada Pill lagi) */
    .cal-cell.clickable-cell { cursor: pointer; }
    .cal-cell.clickable-cell:hover { border-color: #94a3b8; box-shadow: 0 10px 20px -5px rgba(0,0,0,0.08); transform: translateY(-3px); z-index: 5; }

    .cal-cell-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
    .cal-date-number { font-size: 1.1rem; font-weight: 700; color: #475569; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 10px; }
    .cal-cell.today .cal-date-number { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: white; box-shadow: 0 4px 6px rgba(37,99,235,0.3); }
    .cal-cell:not(.today) .holiday-number { color: #dc2626; font-weight: 800; background: #fee2e2; }
    .holiday-badge { font-size: 0.6rem; color: #991b1b; background: #fee2e2; padding: 3px 8px; border-radius: 6px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 60%; border: 1px solid #fca5a5; text-transform: uppercase; }

    .cal-events-wrapper { display: flex; flex-direction: column; gap: 6px; flex: 1; margin-top: 4px; pointer-events: none; /* Pointer event dimatikan agar klik jatuh ke parent (cal-cell) */ }
    .cal-event-pill { font-size: 0.8rem; padding: 6px 8px; border-radius: 8px; border-left: 4px solid #10b981; background: white; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.03); }
    .cal-event-pill.tentative-event { opacity: 0.7; border-style: dashed; }
    .ev-time-wrap { display: flex; align-items: center; gap: 4px; }
    .ev-time { font-weight: 800; color: #10b981; font-size: 0.65rem; letter-spacing: 0.5px; }
    .ev-title { display: block; font-weight: 700; color: #0f172a; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .more-events-badge { font-size: 0.7rem; font-weight: 700; color: #64748b; background: #f1f5f9; text-align: center; padding: 4px; border-radius: 6px; margin-top: 2px; }

    /* LIST VIEW */
    .list-view-container { display: flex; flex-direction: column; gap: 16px; max-width: 900px; margin: 0 auto; }
    .agenda-card { display: flex; background: white; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); cursor: pointer; transition: 0.2s; }
    .agenda-card:hover { transform: translateY(-4px); box-shadow: 0 15px 25px -5px rgba(0,0,0,0.08); border-color: #cbd5e1; }
    .agenda-indicator { width: 8px; flex-shrink: 0; }
    .agenda-content { display: flex; padding: 24px; gap: 24px; align-items: center; width: 100%; }
    .agenda-date-box { border-radius: 14px; min-width: 90px; height: 90px; display: flex; flex-direction: column; justify-content: center; align-items: center; border: 1px solid; border-width: 2px;}
    .ag-month { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; margin-bottom: 4px; }
    .ag-date { font-size: 2rem; font-weight: 800; line-height: 1; }
    .agenda-details { flex: 1; }
    .ag-badge { display: inline-block; font-size: 0.75rem; font-weight: 800; padding: 4px 12px; border-radius: 6px; margin-bottom: 10px; }
    .bg-blue { background: #dbeafe; color: #1e40af; } .bg-red { background: #fee2e2; color: #991b1b; } .bg-gray { background: #f1f5f9; color: #475569; }
    .ag-title { margin: 0 0 10px; font-size: 1.3rem; font-weight: 800; color: #0f172a; }
    .ag-meta { display: flex; gap: 24px; font-size: 0.95rem; color: #64748b; }
    .ag-meta span { display: flex; align-items: center; gap: 8px; }
    .ag-arrow { color: #cbd5e1; transition: 0.2s; }
    .agenda-card:hover .ag-arrow { color: #2563eb; transform: translateX(6px); }
    .empty-state { text-align: center; padding: 100px 20px; color: #64748b; background: white; border-radius: 20px; border: 2px dashed #cbd5e1; }
    .empty-state h3 { margin: 0 0 8px; color: #1e293b; font-size: 1.4rem; }

    /* MODAL UMUM */
    .modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px); z-index: 9998; display: flex; justify-content: center; align-items: center; padding: 20px; animation: fadeIn 0.2s ease-out; }
    .modal-box { background: white; width: 100%; max-width: 650px; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; max-height: 90vh; }
    .modal-header { padding: 24px 32px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-start; background: #fff; }
    .modal-title { margin: 0 0 10px; font-size: 1.5rem; font-weight: 800; color: #0f172a; line-height: 1.3; }
    .modal-subtitle { display: flex; gap: 8px; flex-wrap: wrap; }
    .org-badge { background: #e0e7ff; color: #4338ca; padding: 4px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; border: 1px solid #c7d2fe; }
    .div-badge { background: #f1f5f9; color: #475569; padding: 4px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; }
    .btn-close { background: #f1f5f9; border: none; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; color: #64748b; cursor: pointer; transition: 0.2s; flex-shrink: 0;}
    .btn-close:hover { color: #dc2626; background: #fee2e2; }
    
    .modal-body { padding: 32px; overflow-y: auto; }
    
    /* POPUP LAYER 1: DAILY AGENDA LIST */
    .daily-modal { max-width: 500px; background: #f8fafc; }
    .daily-event-list { display: flex; flex-direction: column; gap: 12px; }
    .daily-event-card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; display: flex; gap: 16px; align-items: center; cursor: pointer; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .daily-event-card:hover { border-color: #2563eb; transform: translateY(-2px); box-shadow: 0 8px 15px -3px rgba(37,99,235,0.1); }
    .de-time-col { min-width: 60px; text-align: right; display: flex; flex-direction: column; border-right: 2px solid #e2e8f0; padding-right: 16px; }
    .de-time { font-size: 1rem; font-weight: 800; color: #10b981; }
    .de-time-end { font-size: 0.7rem; color: #94a3b8; font-weight: 600; margin-top: 2px; }
    .de-content-col { flex: 1; }
    .de-title { margin: 0 0 6px; font-size: 1.05rem; font-weight: 700; color: #0f172a; line-height: 1.3; }
    .de-meta { display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem; color: #64748b; }
    .de-meta span { display: flex; align-items: center; gap: 6px; }
    .de-arrow { transition: 0.2s; }
    .daily-event-card:hover .de-arrow { color: #2563eb; transform: translateX(4px); }

    /* POPUP LAYER 2: DETAIL ACARA */
    .modal-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .info-card { display: flex; gap: 16px; align-items: center; background: white; border: 1px solid #e2e8f0; padding: 16px; border-radius: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
    .ic-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .ic-icon.blue { background: #eff6ff; color: #2563eb; } .ic-icon.purple { background: #f5f3ff; color: #9333ea; }
    .ic-label { font-size: 0.8rem; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px; letter-spacing: 0.5px; }
    .ic-val { font-size: 1.05rem; font-weight: 800; color: #0f172a; line-height: 1.2; }
    
    .desc-box { margin-bottom: 24px; background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; }
    .desc-box h4 { margin: 0 0 16px; color: #1e293b; font-size: 1.1rem; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 12px; }
    .desc-box p { margin: 0; font-size: 1rem; color: #475569; line-height: 1.6; }
    
    .contact-box { display: flex; align-items: center; gap: 20px; background: #f0fdf4; padding: 20px 24px; border-radius: 16px; border: 1px solid #bbf7d0; }
    .cb-icon { background: white; padding: 12px; border-radius: 50%; color: #16a34a; box-shadow: 0 2px 4px rgba(22,163,74,0.1); }
    .cb-label { font-size: 0.8rem; font-weight: 700; color: #15803d; text-transform: uppercase; margin-bottom: 4px; }
    .cb-val { font-size: 1.2rem; font-weight: 800; color: #14532d; }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(30px) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }

    /* ========================================= */
    /* 2. MOBILE RESPONSIVE (COMPACT CALENDAR)   */
    /* ========================================= */
    @media (max-width: 1024px) { .content-container { margin-top: -10px; } }

    @media (max-width: 768px) {
        .public-header { padding: 30px 16px; }
        .header-text h1 { font-size: 1.6rem; }
        .header-text p { font-size: 0.9rem; }
        .content-container { margin-top: 16px; padding: 0 12px; }

        .toolbar { flex-direction: column; align-items: stretch; padding: 16px; gap: 16px; border-radius: 16px; }
        .toolbar-left { justify-content: space-between; width: 100%; border-bottom: 1px dashed #e2e8f0; padding-bottom: 16px; }
        .toolbar-left h2 { font-size: 1.1rem; }
        .toolbar-right { flex-direction: column; align-items: stretch; gap: 12px; }
        .search-input { width: 100%; box-sizing: border-box; font-size: 1rem; padding: 12px 16px 12px 42px; }
        .search-input:focus { width: 100%; }
        .filter-select { width: 100%; box-sizing: border-box; font-size: 1rem; padding: 12px 16px; }
        .view-toggle { width: 100%; padding: 6px; }
        .view-toggle button { flex: 1; padding: 10px; }

        /* CALENDAR COMPACT MOBILE */
        .calendar-scroll-area { overflow-x: hidden; padding-bottom: 0; }
        .calendar-grid { min-width: 100%; gap: 4px; }
        .cal-header-day { padding: 6px 2px; font-size: 0.65rem; letter-spacing: 0; }
        
        .cal-cell { min-height: 80px; padding: 6px; border-radius: 8px; }
        .cal-cell.clickable-cell:hover { transform: none; box-shadow: none; }
        .cal-cell-header { margin-bottom: 4px; flex-direction: column; gap: 2px;}
        .cal-date-number { width: 22px; height: 22px; font-size: 0.85rem; border-radius: 6px; }
        .holiday-badge { font-size: 0.5rem; padding: 2px 4px; border-radius: 4px; max-width: 100%; letter-spacing: 0; }
        
        .cal-events-wrapper { gap: 2px; margin-top: 2px; }
        .cal-event-pill { padding: 3px 4px; border-radius: 4px; border-left-width: 2px; }
        .cal-event-pill .ev-time-wrap { display: none; } /* Hilangkan jam di kotak agar muat */
        .ev-title { font-size: 0.55rem; margin-top: 0; font-weight: 700; line-height: 1.2; }
        .more-events-badge { font-size: 0.55rem; padding: 2px; border-radius: 4px; margin-top: 1px; }

        /* LIST VIEW MOBILE */
        .agenda-content { padding: 16px; gap: 16px; align-items: flex-start; }
        .agenda-date-box { min-width: 70px; height: 70px; padding: 8px; border-width: 1px; }
        .ag-date { font-size: 1.5rem; }
        .ag-title { font-size: 1.1rem; margin-bottom: 6px; }
        .ag-meta { flex-direction: column; gap: 8px; }
        .ag-arrow { display: none; }
        
        /* MODAL MOBILE */
        .modal-box { border-radius: 16px; max-height: 85vh; width: 95%;}
        .modal-header { padding: 16px 20px; }
        .modal-title { font-size: 1.2rem; }
        .modal-body { padding: 20px; }
        .modal-grid-2 { grid-template-columns: 1fr; gap: 12px; }
        .desc-box { padding: 16px; }
        .contact-box { padding: 16px; gap: 12px; flex-direction: column; align-items: flex-start; }
        .cb-icon { padding: 8px; }
        .cb-val { font-size: 1rem; }

        .de-time-col { min-width: 50px; padding-right: 12px; }
        .de-title { font-size: 0.95rem; }
    }
`;

export default KalenderPublik;