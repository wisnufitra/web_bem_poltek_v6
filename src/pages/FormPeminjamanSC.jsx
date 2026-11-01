// src/pages/FormPeminjamanSC.js

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'; 
import { safeHref } from '../utils/safeUrl';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot, query, where, getDocs, doc, runTransaction } from 'firebase/firestore';
import { getWIBDateString, getWIBTimeString } from '../utils/wibTime';

// Impor untuk Kalender dan penanganan tanggal
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import { id, enGB } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useI18n } from '../i18n/I18nProvider';
import { useModalBehavior } from '../hooks/useModalBehavior';

// Impor Ikon dan komponen lain
import {
  CalendarDays,
  Loader,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Phone,
  X,
  Info,
  CalendarIcon,
  Users,
  Clock,
  Briefcase,
  MapPin,
  FileText,
} from 'lucide-react';
import EventDetailModal from './EventDetailModal';
import { generateTicketCode, generatePublicId } from '../utils/scTicket';
import './FormPeminjamanSC.css';
import { reportSnapshotError } from '../utils/snapshotError';

// Konfigurasi awal untuk 'react-big-calendar'
const locales = { 'id': id, 'en': enGB };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

// Peta relasi ruangan untuk logika anti-tabrakan cerdas
const ruanganTerkait = {
    'Lapangan Badminton Barat (Lantai 2)': ['Lapangan Badminton Barat & Timur (Lantai 2)'],
    'Lapangan Badminton Timur (Lantai 2)': ['Lapangan Badminton Barat & Timur (Lantai 2)'],
    'Lapangan Badminton Barat & Timur (Lantai 2)': ['Lapangan Badminton Barat (Lantai 2)', 'Lapangan Badminton Timur (Lantai 2)'],
};

// Peta warna untuk setiap lokasi di kalender
const lokasiColors = {
    "Ruang Rapat SC (Lantai 3)": '#f59e0b', // Kuning/Amber
    "Lapangan Badminton Timur (Lantai 2)": '#3b82f6', // Biru
    "Lapangan Badminton Barat (Lantai 2)": '#10b981', // Hijau
    "Lapangan Badminton Barat & Timur (Lantai 2)": '#8b5cf6', // Ungu
    
    // --- TAMBAHAN WARNA UNTUK LOKASI BRIN ---
    "Lapangan Basket (BRIN)": '#f97316', // Orange
    "Lapangan Volley (BRIN)": '#ec4899', // Pink
    "Lapangan Mini Soccer (BRIN)": '#14b8a6', // Teal/Tosca
    "Kawasan BRIN (Lainnya)": '#64748b' // Abu-abu
};

const WhatsAppButton = ({ nomor, template }) => {
    const { t } = useI18n();
    // wa.me hanya menerima angka berkode negara (62...). Nomor tulisan admin seperti "0812-3456 789" / "+62 812..." dirapikan dulu.
    let digits = String(nomor || '').replace(/\D/g, '');
    if (digits.startsWith('0')) digits = '62' + digits.slice(1);
    if (digits.length < 8) return null;
    const whatsappLink = `https://wa.me/${digits}?text=${encodeURIComponent(template || '')}`;
    return (
        <a href={safeHref(whatsappLink)} target="_blank" rel="noopener noreferrer" className="whatsapp-fab" title={t('booking.whatsappTitle')} aria-label={t('booking.whatsappAria')}>
            <Phone size={24} aria-hidden="true" />
        </a>
    );
};

const InfoModal = ({ isOpen, onClose, configData }) => {
    const { t } = useI18n();
    // Esc menutup dan halaman di belakang modal tidak ikut tergulir
    useModalBehavior(isOpen, onClose);
    if (!isOpen) return null;

    const renderWithLineBreaks = (text = '') => {
        return text.split('\n').map((line, index) => (
            <React.Fragment key={index}>
                {line}
                <br />
            </React.Fragment>
        ));
    };

    return (
        <div className="info-modal-overlay" onClick={onClose}>
            <div className="info-modal-content" role="dialog" aria-modal="true" aria-label={configData.infoJudul || t('booking.infoDefaultTitle')} onClick={(e) => e.stopPropagation()}>
                <div className="info-modal-header">
                    <div className="info-icon-wrapper">
                        <Info size={24} />
                    </div>
                    <h2>{configData.infoJudul || t('booking.infoDefaultTitle')}</h2>
                    <button type="button" aria-label={t('common.close')} onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>
                <div className="info-modal-body">
                    {renderWithLineBreaks(configData.infoKonten)}
                </div>
            </div>
        </div>
    );
};

const FormPeminjamanSC = () => {
    const { t, lang, formatDate } = useI18n();
    // Pisahkan state BEM dan BRIN agar onSnapshot Firebase tidak menimpa data BRIN
    const [bemEvents, setBemEvents] = useState([]);
    const [brinEvents, setBrinEvents] = useState([]);
    
    // Gabungkan keduanya secara dinamis menggunakan useMemo
    const events = useMemo(() => [...bemEvents, ...brinEvents], [bemEvents, brinEvents]);
    const [formFields, setFormFields] = useState([]);
    const [lokasiOptions, setLokasiOptions] = useState([]);
    const [orgOptions, setOrgOptions] = useState([]);
    const [isOrgDropdownOpen, setIsOrgDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    
    const [formData, setFormData] = useState({});
    const [selectedLokasi, setSelectedLokasi] = useState('Semua');
    const [selectedEvent, setSelectedEvent] = useState(null);

    const [calendarDate, setCalendarDate] = useState(new Date());
    const [view, setView] = useState(Views.MONTH);
    
    const [loading, setLoading] = useState(false);
    const [formLoading, setFormLoading] = useState(true);
    // Kalender dianggap "kosong" hanya setelah data pertama benar-benar diterima; galat dan jadwal BRIN gagal dimuat dilaporkan.
    const [calendarReady, setCalendarReady] = useState(false);
    const [calendarError, setCalendarError] = useState(false);
    const [brinError, setBrinError] = useState(false);

    const [availabilityStatus, setAvailabilityStatus] = useState('idle');
    const navigate = useNavigate();
    // PERBAIKAN BUG TIMEZONE: sebelumnya format(new Date(), ...) memakai timezone lokal
    // perangkat pengguna. Kampus ini selalu beroperasi di WIB, jadi dipaksa WIB eksplisit
    // (lihat src/utils/wibTime.js) supaya tidak salah pada perangkat yang timezone-nya bukan WIB.
    const hariIni = getWIBDateString();
    const [configData, setConfigData] = useState({});
    // Modal info hanya muncul bila admin mengisi konten info, dan sekali per sesi browser (bukan di setiap kunjungan).
    const [showInfoModal, setShowInfoModal] = useState(false);
    useEffect(() => {
        if (!String(configData.infoKonten || '').trim()) return;
        try { if (sessionStorage.getItem('sc_info_seen') === '1') return; } catch (e) { /* penyimpanan diblokir: tetap tampilkan */ }
        setShowInfoModal(true);
    }, [configData.infoKonten]);
    const closeInfoModal = () => {
        setShowInfoModal(false);
        try { sessionStorage.setItem('sc_info_seen', '1'); } catch (e) { /* abaikan */ }
    };
    const [narahubung, setNarahubung] = useState({ nomor: '', template: '' });
    const [notification, setNotification] = useState({ show: false, message: '', type: 'success', closing: false });
    const notificationTimerRef = useRef(null);

    const handleCloseNotification = useCallback(() => {
        if (notificationTimerRef.current) {
            clearTimeout(notificationTimerRef.current);
            notificationTimerRef.current = null;
        }
        setNotification(prev => ({ ...prev, closing: true }));
        setTimeout(() => {
            setNotification({ show: false, message: '', type: 'success', closing: false });
        }, 500); 
    }, []);

    const showNotification = (message, type = 'success') => {
        if (notificationTimerRef.current) {
            clearTimeout(notificationTimerRef.current);
        }
        setNotification({ show: true, message, type, closing: false }); 
        notificationTimerRef.current = setTimeout(handleCloseNotification, 3000);
    };

    useEffect(() => {
        let aktif = true;
        const fetchBrinEvents = async () => {
            // GANTI URL DI BAWAH INI DENGAN URL WEB APP GAS MILIKMU
            const gasUrl = "https://script.google.com/macros/s/AKfycbyIfA6kVLzd_58IE4SnP2-1YB4RqhPtzrzGg6qpRttHG7faJ_cg4IvqwUD2NjNQuuag/exec"; 
            
            try {
                const response = await fetch(gasUrl);
                const result = await response.json();
                if (!aktif) return;

                if (result.status === "success" && Array.isArray(result.data)) {
                    setBrinError(false);
                    const formattedBrinEvents = result.data.map(item => {
                        // --- LOGIKA PEMETAAN LOKASI ---
                        // Mencocokkan nama lokasi dari BRIN dengan nama lokasi di kalendermu
                        let namaLokasi = 'Kawasan BRIN (Lainnya)';
                        const loc = (item.location || '').toLowerCase();
                        
                        if (loc.includes('badminton')) {
                            namaLokasi = 'Lapangan Badminton Barat & Timur (Lantai 2)';
                        } else if (loc.includes('basket')) {
                            namaLokasi = 'Lapangan Basket (BRIN)';
                        } else if (loc.includes('volley')) {
                            namaLokasi = 'Lapangan Volley (BRIN)';
                        } else if (loc.includes('soccer')) {
                            namaLokasi = 'Lapangan Mini Soccer (BRIN)';
                        }

                        return {
                            id: item.id,
                            title: item.title,
                            start: new Date(item.start),
                            end: new Date(item.end),
                            // PERBAIKAN (2026-07-30): field ini sebelumnya bernama 'desc', tapi
                            // EventDetailModal.js membaca 'deskripsi' (nama field yang dipakai
                            // sisi booking BEM) -- akibatnya deskripsi event BRIN tidak pernah
                            // tampil di modal detail. Disamakan jadi 'deskripsi'.
                            deskripsi: item.description,
                            organisasi: 'Kawasan BRIN',
                            resource: namaLokasi, // Gunakan lokasi yang sudah dipetakan
                        };
                    });
                    // buang entri dengan tanggal tidak valid agar kalender tidak error
                    setBrinEvents(formattedBrinEvents.filter(ev => !Number.isNaN(ev.start.getTime()) && !Number.isNaN(ev.end.getTime())));
                } else {
                    console.error("Error dari GAS:", result.message);
                    setBrinError(true);
                }
            } catch (error) {
                console.error("Gagal menarik jadwal BRIN:", error);
                if (aktif) setBrinError(true);
            }
        };

        fetchBrinEvents();
        return () => { aktif = false; };
    }, []);
    
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOrgDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const unsubscribers = [];

        const formConfigRef = doc(db, "pengaturan", "formPeminjamanConfig");
        unsubscribers.push(onSnapshot(formConfigRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                setConfigData(data);

                const fields = data.fields || [];
                fields.sort((a, b) => a.order - b.order);
                setFormFields(fields);
                
                setNarahubung({
                    nomor: data.narahubungNomor || '',
                    template: data.narahubungTemplate || ''
                });
                
                const initialFormData = {};
                fields.forEach(field => { initialFormData[field.id] = ''; });
                initialFormData['persetujuanProsedur'] = false;
                initialFormData['persetujuanTanggungJawab'] = false;
                
                // Gabungkan, bukan timpa: bila admin mengubah konfigurasi saat pengguna sedang mengisi, isiannya tidak hilang.
                setFormData(prev => ({ ...initialFormData, ...prev }));
                setFormLoading(false);
            } else {
                setFormLoading(false);
            }
        }, (error) => { reportSnapshotError(error, 'pages/FormPeminjamanSC'); setFormLoading(false); }));

        const locationRef = doc(db, "pengaturan", "lokasiPeminjaman");
        unsubscribers.push(onSnapshot(locationRef, (doc) => {
            if (doc.exists()) setLokasiOptions(doc.data().options || []);
        }, (error) => { reportSnapshotError(error, 'pages/FormPeminjamanSC'); }));

        const orgRef = doc(db, "master_metadata", "organization_structure");
        unsubscribers.push(onSnapshot(orgRef, (docSnap) => {
            if (docSnap.exists()) {
                const metadata = docSnap.data();
                if (metadata.entities) {
                    // Ambil semua "name" dari object entities
                    const names = Object.values(metadata.entities).map(org => org.name);
                    // Urutkan sesuai abjad agar rapi
                    names.sort((a, b) => a.localeCompare(b));
                    setOrgOptions(names);
                }
            }
        }, (error) => { reportSnapshotError(error, 'pages/FormPeminjamanSC'); }));
        
        // PERBAIKAN KEAMANAN (KEBOCORAN PII): kalender publik dulu membaca collection privat
        // `peminjamanSC` (data lengkap termasuk nama PIC & nomor HP) dan men-spread SELURUH
        // field dokumen (...docData) ke state kalender -- lalu ditampilkan oleh
        // EventDetailModal.js ke publik tanpa login. Sekarang membaca collection baru
        // `peminjamanSC_public` yang HANYA berisi field non-PII, dan HANYA field spesifik itu
        // yang diambil (tidak pernah spread mentah), supaya PII tidak mungkin ikut ke state ini
        // meskipun suatu saat collection publik ini kebobolan berisi field tambahan.

        return () => unsubscribers.forEach(unsub => unsub());
    }, []);
    

    // Kalender publik: dengarkan HANYA booking di sekitar bulan yang sedang dilihat (bulan sebelumnya s/d bulan berikutnya).
    // Dulu: SEMUA booking aktif sepanjang masa di setiap kunjungan -> pembacaan Firestore (kuota Spark 50 rb/hari) tumbuh terus.
    // Rentang tanggal memakai satu field (index otomatis); status 'aktif' disaring di klien.
    const visibleMonth = `${calendarDate.getFullYear()}-${String(calendarDate.getMonth() + 1).padStart(2, '0')}`;
    useEffect(() => {
        const [y, m] = visibleMonth.split('-').map(Number);
        const pad = (n) => String(n).padStart(2, '0');
        const from = new Date(y, m - 2, 1);
        const to = new Date(y, m + 1, 0);
        const bookingsQuery = query(
            collection(db, "peminjamanSC_public"),
            where("tanggal", ">=", `${from.getFullYear()}-${pad(from.getMonth() + 1)}-01`),
            where("tanggal", "<=", `${to.getFullYear()}-${pad(to.getMonth() + 1)}-${pad(to.getDate())}`)
        );
        return onSnapshot(bookingsQuery, (snapshot) => {
            const jadwalDariDB = snapshot.docs.filter(d => d.data().status === 'aktif').map(doc => {
                const docData = doc.data();
                return {
                    id: doc.id,
                    tanggal: docData.tanggal,
                    waktuMulai: docData.waktuMulai,
                    waktuSelesai: docData.waktuSelesai,
                    lokasi: docData.lokasi,
                    status: docData.status,
                    organisasi: docData.organisasi,
                    // 'deskripsi' (Deskripsi Penggunaan) -- satu-satunya field non-PII tambahan
                    // yang disinkronkan ke peminjamanSC_public, dipakai EventDetailModal.js.
                    deskripsi: docData.deskripsi || '',
                    title: `${docData.organisasi}`,
                    start: new Date(`${docData.tanggal}T${docData.waktuMulai}`),
                    end: new Date(`${docData.tanggal}T${docData.waktuSelesai}`),
                    resource: docData.lokasi,
                };
            });
            setBemEvents(jadwalDariDB);
            setCalendarError(false);
            setCalendarReady(true);
        }, (error) => { reportSnapshotError(error, 'pages/FormPeminjamanSC#kalender'); setCalendarError(true); setCalendarReady(true); });
    }, [visibleMonth]);

    const { lokasi: cekLokasi, tanggal: cekTanggal, waktuMulai: cekMulai, waktuSelesai: cekSelesai } = formData;
    useEffect(() => {
        const lokasi = cekLokasi, tanggal = cekTanggal, waktuMulai = cekMulai, waktuSelesai = cekSelesai;

        if (lokasi && tanggal && waktuMulai && waktuSelesai && waktuSelesai > waktuMulai) {
            setAvailabilityStatus('checking');
            let dibatalkan = false;
            const handler = setTimeout(() => {
                const check = async () => {
                    const available = await isSlotAvailable(lokasi, tanggal, waktuMulai, waktuSelesai);
                    if (dibatalkan) return; // isian sudah berubah; hasil lama jangan ditampilkan
                    setAvailabilityStatus(available === null ? 'error' : available ? 'available' : 'unavailable');
                };
                check();
            }, 500);

            return () => { dibatalkan = true; clearTimeout(handler); };
        } else {
            setAvailabilityStatus('idle');
        }
    }, [cekLokasi, cekTanggal, cekMulai, cekSelesai]);

    const filteredEvents = useMemo(() => 
        events.filter(event => selectedLokasi === 'Semua' || event.resource === selectedLokasi),
        [events, selectedLokasi]
    );

    const handleInputChange = useCallback((e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    }, []);

    // Pemetaan Ikon Form Dinamis berdasarkan ID field
    const getFieldIcon = (fieldId) => {
        const id = fieldId.toLowerCase();
        if (id.includes('nama') || id.includes('pic')) return <Users size={18} />;
        if (id.includes('organisasi') || id.includes('kegiatan')) return <Briefcase size={18} />;
        if (id.includes('lokasi') || id.includes('ruang')) return <MapPin size={18} />;
        if (id.includes('tanggal') || id.includes('date')) return <CalendarIcon size={18} />;
        if (id.includes('waktu') || id.includes('jam')) return <Clock size={18} />;
        return <FileText size={18} />;
    };

    const renderFormField = useCallback((field) => {
        const commonProps = {
            id: field.id, name: field.id,
            value: formData[field.id] || '',
            onChange: handleInputChange,
            required: field.required, placeholder: field.placeholder || '',
            // KEMBALIKAN CLASS JADI NORMAL (Hapus 'has-icon')
            className: "modern-input" 
        };

        // 1. Khusus Organisasi (Dropdown Custom)
        if (field.id === 'organisasi') {
            return (
                <div className="custom-org-wrapper" style={{ position: 'relative' }} ref={dropdownRef}>
                    <div 
                        id="organisasi" role="combobox" tabIndex={0} aria-haspopup="listbox" aria-controls="organisasi-listbox" aria-expanded={isOrgDropdownOpen} aria-label={t('booking.orgSelectAria')}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIsOrgDropdownOpen(open => !open); }
                            else if (e.key === 'Escape') setIsOrgDropdownOpen(false);
                        }}
                        className={`modern-input custom-select-trigger ${isOrgDropdownOpen ? 'active' : ''}`}
                        onClick={() => setIsOrgDropdownOpen(!isOrgDropdownOpen)}
                    >
                        <span style={{ color: formData.organisasi ? 'inherit' : '#94a3b8' }}>
                            {formData.organisasi === 'Lainnya' ? t('booking.orgOther') : (formData.organisasi || t('booking.orgPlaceholder'))}
                        </span>
                        <span className="dropdown-arrow" style={{ transform: isOrgDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.3s' }}>▼</span>
                    </div>
                    
                    {isOrgDropdownOpen && (
                        <div className="custom-dropdown-list" role="listbox" id="organisasi-listbox">
                            {orgOptions.map(opt => (
                                <div 
                                    key={opt} 
                                    role="option" tabIndex={0} aria-selected={formData.organisasi === opt}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleInputChange({ target: { name: 'organisasi', value: opt, type: 'text' } }); setIsOrgDropdownOpen(false); } }}
                                    className={`custom-dropdown-item ${formData.organisasi === opt ? 'selected' : ''}`}
                                    onClick={() => {
                                        handleInputChange({ target: { name: 'organisasi', value: opt, type: 'text' } });
                                        setIsOrgDropdownOpen(false);
                                    }}
                                >
                                    {opt}
                                </div>
                            ))}
                            <div 
                                role="option" tabIndex={0} aria-selected={formData.organisasi === 'Lainnya'}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleInputChange({ target: { name: 'organisasi', value: 'Lainnya', type: 'text' } }); setIsOrgDropdownOpen(false); } }}
                                className="custom-dropdown-item custom-dropdown-item-other"
                                onClick={() => {
                                    handleInputChange({ target: { name: 'organisasi', value: 'Lainnya', type: 'text' } });
                                    setIsOrgDropdownOpen(false);
                                }}
                            >
                                <span style={{ marginRight: '8px', fontSize: '1.2rem' }}>+</span> {t('booking.orgOther')}
                            </div>
                        </div>
                    )}
                    
                    {formData.organisasi === 'Lainnya' && (
                        <div style={{ marginTop: '12px', animation: 'modalFadeIn 0.3s' }}>
                            <input maxLength={300} 
                                type="text" 
                                className="modern-input"
                                placeholder={t('booking.orgCustomPlaceholder')}
                                aria-label={t('booking.orgCustomLabel')}
                                name="organisasiCustom"
                                value={formData.organisasiCustom || ''}
                                onChange={handleInputChange}
                                required
                            />
                        </div>
                    )}
                </div>
            );
        }

        // 2. Khusus Textarea
        if (field.type === 'textarea') {
            return <textarea rows="3" {...commonProps} className="modern-input"></textarea>;
        }

        // 3. Khusus Select/Dropdown Biasa
        if (field.type === 'select') {
            return (
                <div className="select-wrapper">
                    <select {...commonProps}>
                        <option value="" disabled>{t('booking.selectOption')}</option>
                        {lokasiOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                </div>
            );
        }

        // 4. Input Biasa (Text, Date, Time)
        const isDate = field.type === 'date';
        
        return (
            <input 
                type={field.type} 
                {...(isDate ? { min: hariIni } : {})} 
                {...commonProps} 
            />
        );
    }, [formData, lokasiOptions, orgOptions, handleInputChange, hariIni, isOrgDropdownOpen, t]);

    const isSlotAvailable = async (lokasi, tanggal, waktuMulai, waktuSelesai) => {
        const locationsToCheck = [lokasi, ...(ruanganTerkait[lokasi] || [])];
        // Baca dari collection publik non-PII (bukan `peminjamanSC` privat lagi).
        const q = query(
            collection(db, "peminjamanSC_public"),
            where("lokasi", "in", locationsToCheck),
            where("tanggal", "==", tanggal),
            where("status", "==", "aktif")
        );
        try {
            const snapshot = await getDocs(q);
            for (const doc of snapshot.docs) {
                const booking = doc.data();
                if (waktuMulai < booking.waktuSelesai && waktuSelesai > booking.waktuMulai) {
                    return false;
                }
            }
            return true;
        } catch (error) {
            console.error("Kesalahan saat mengecek ketersediaan:", error);
            return null; // null = tidak bisa memeriksa (bukan "terisi")
        }
    };
    
    const handleSelectSlot = (slotInfo) => {
        if (format(slotInfo.start, 'yyyy-MM-dd') < hariIni) {
            showNotification(t('booking.pastDateNotAllowed'), 'error');
            return;
        }
        setFormData(prev => ({ 
            ...prev, 
            tanggal: format(slotInfo.start, 'yyyy-MM-dd') 
        }));
        showNotification(t('booking.dateSelected', { date: formatDate(slotInfo.start, { day: '2-digit', month: 'short', year: 'numeric' }) }));
    };
    const handleSelectEvent = (event) => setSelectedEvent(event);
    const eventStyleGetter = (event) => ({ style: { backgroundColor: lokasiColors[event.resource] || '#64748b', borderRadius: '6px', opacity: 0.95, color: 'white', border: '0px', padding: '4px 8px', fontWeight: '500', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' } });
    const handleNavigate = (newDate) => setCalendarDate(newDate);
    const handleView = (newView) => setView(newView);


    const handleSubmit = async (e) => {
        e.preventDefault();
        const requiredFields = formFields.filter(f => f.required).map(f => f.id);
        const isFormValid = requiredFields.every(fieldId => String(formData[fieldId] ?? '').trim() !== '');

        if (!isFormValid) {
            showNotification(t('booking.errRequired'), 'error');
            return;
        }

        // --- [TAMBAHAN BARU] Validasi "Mesin Waktu" ---
        
        // 1. Validasi Lapisan Kedua untuk Tanggal (Berjaga-jaga jika pengguna mengotak-atik HTML)
        if (formData.tanggal < hariIni) {
            showNotification(t('booking.errPastDate'), 'error');
            return;
        }

        // 2. Validasi Logika Jam
        if (formData.waktuMulai && formData.waktuSelesai) {
            if (formData.waktuMulai >= formData.waktuSelesai) {
                showNotification(t('booking.errEndBeforeStart'), 'error');
                return;
            }
            
            // --- FITUR BARU: Validasi Jam Lampau di Hari Ini ---
            // PERBAIKAN BUG TIMEZONE: pakai jam WIB eksplisit, bukan getHours()/getMinutes()
            // lokal perangkat (lihat src/utils/wibTime.js).
            const currentHourMin = getWIBTimeString();

            if (formData.tanggal === hariIni && formData.waktuMulai < currentHourMin) {
                showNotification(t('booking.errPastTime'), 'error');
                return;
            }
        }
        // ----------------------------------------------

        if (!formData.persetujuanProsedur) {
            showNotification(t('booking.errAgreeProcedure'), 'error');
            return;
        }
        if (!formData.persetujuanTanggungJawab) {
            showNotification(t('booking.errAgreeResponsibility'), 'error');
            return;
        }

        if (formData.organisasi === 'Lainnya' && !String(formData.organisasiCustom || '').trim()) {
            showNotification(t('booking.errOrgName'), 'error');
            return;
        }
        
        setLoading(true);
        // Cek cepat dulu untuk feedback UX instan (masih bisa "kalah" oleh submit lain yang
        // hampir bersamaan -- celah race-condition ini baru benar-benar ditutup oleh
        // runTransaction di bawah, yang membaca ulang status bentrok secara atomic sebelum
        // benar-benar menulis booking baru).
        const available = await isSlotAvailable(formData.lokasi, formData.tanggal, formData.waktuMulai, formData.waktuSelesai);
        if (available === null) {
            showNotification(t('booking.errCheckFailed'), 'error');
            setAvailabilityStatus('error');
            setLoading(false);
            return;
        }
        if (!available) {
            showNotification(t('booking.errOverlap', { lokasi: formData.lokasi }), 'error');
            setLoading(false);
            setAvailabilityStatus('unavailable');
            return;
        }

        // 1. Siapkan data final
        // rapikan spasi di awal/akhir semua isian teks sebelum disimpan
        let finalDataToSave = Object.fromEntries(Object.entries(formData).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
        if (finalDataToSave.organisasi === 'Lainnya') {
            finalDataToSave.organisasi = finalDataToSave.organisasiCustom; // Timpa dengan teks ketikan (sudah dirapikan)
        }
        delete finalDataToSave.organisasiCustom; // Hapus data sementara

        const locationsToCheck = [finalDataToSave.lokasi, ...(ruanganTerkait[finalDataToSave.lokasi] || [])];

        try {
            // 2. Ambil kandidat booking yang berpotensi bentrok dari collection publik (non-PII)
            // SEBELUM masuk transaksi -- Firestore Web SDK transaction.get() hanya bisa membaca
            // dokumen lewat referensi langsung (bukan query "where"), jadi query dilakukan di
            // luar transaksi lalu tiap kandidatnya dibaca ULANG di DALAM transaksi supaya
            // pengecekan bentroknya atomic relatif terhadap kandidat-kandidat tsb.
            const conflictQuery = query(
                collection(db, "peminjamanSC_public"),
                where("lokasi", "in", locationsToCheck),
                where("tanggal", "==", finalDataToSave.tanggal),
                where("status", "==", "aktif")
            );
            const conflictSnap = await getDocs(conflictQuery);
            const candidateRefs = conflictSnap.docs.map(d => doc(db, "peminjamanSC_public", d.id));

            let ticketCode = generateTicketCode();
            // ID dokumen publik dipisah dari kode tiket (lihat src/utils/scTicket.js) supaya daftar
            // ID di kalender publik tidak membocorkan kunci ke dokumen privat.
            const publicId = generatePublicId();
            let attempts = 0;
            let committed = false;

            // PERBAIKAN RACE CONDITION (TOCTOU): sebelumnya cek bentrok (query) dan penulisan
            // (addDoc) adalah dua operasi terpisah, sehingga dua submit yang hampir bersamaan
            // bisa lolos cek yang sama lalu berdua berhasil booking slot yang sama. Sekarang
            // memakai runTransaction: kandidat bentrok dibaca ULANG di dalam transaksi tepat
            // sebelum menulis, dan Firestore otomatis membatalkan+mengulang transaksi jika ada
            // dokumen yang dibaca berubah sebelum commit -- membuat cek+tulis ini atomic.
            while (attempts < 5 && !committed) {
                attempts++;
                try {
                    // eslint-disable-next-line no-loop-func
                    await runTransaction(db, async (transaction) => {
                        const privateRef = doc(db, "peminjamanSC", ticketCode);
                        const existingTicket = await transaction.get(privateRef);
                        if (existingTicket.exists()) {
                            // Tabrakan kode tiket (sangat jarang) -- minta percobaan berikutnya
                            // memakai kode baru.
                            throw new Error('TICKET_COLLISION');
                        }

                        for (const ref of candidateRefs) {
                            const snap = await transaction.get(ref);
                            if (snap.exists()) {
                                const booking = snap.data();
                                if (
                                    booking.status === 'aktif' &&
                                    finalDataToSave.waktuMulai < booking.waktuSelesai &&
                                    finalDataToSave.waktuSelesai > booking.waktuMulai
                                ) {
                                    throw new Error('SLOT_TAKEN');
                                }
                            }
                        }

                        const publicRef = doc(db, "peminjamanSC_public", publicId);
                        const createdAt = new Date();

                        // Dokumen privat (lengkap, termasuk PII) -- ID = ticketCode.
                        transaction.set(privateRef, {
                            ...finalDataToSave,
                            ticketCode,
                            publicId,
                            status: 'aktif',
                            createdAt,
                        });
                        // Dokumen publik (non-PII saja) yang dibaca kalender & cek bentrok.
                        // 'deskripsi' (Deskripsi Penggunaan) ikut disalin -- non-PII, jawaban
                        // "kegiatan ini untuk apa", supaya muncul di detail kalender publik.
                        // Nama PJ/NIM/kontak peminjam TETAP tidak pernah disalin ke sini.
                        transaction.set(publicRef, {
                            tanggal: finalDataToSave.tanggal,
                            waktuMulai: finalDataToSave.waktuMulai,
                            waktuSelesai: finalDataToSave.waktuSelesai,
                            lokasi: finalDataToSave.lokasi,
                            status: 'aktif',
                            organisasi: finalDataToSave.organisasi,
                            deskripsi: finalDataToSave.deskripsi || '',
                        });
                    });
                    committed = true;
                } catch (txError) {
                    if (txError.message === 'TICKET_COLLISION' && attempts < 5) {
                        ticketCode = generateTicketCode();
                        continue;
                    }
                    throw txError;
                }
            }

            if (!committed) {
                throw new Error('Gagal membuat nomor tiket unik setelah beberapa percobaan.');
            }

            // 3. Simpan tiket ke localStorage (poin 5: tiket tidak hilang saat refresh halaman
            // sukses -- lihat HalamanSukses.js & KelolaPeminjamanSC.js untuk lookup ulang).
            try {
                const savedTickets = JSON.parse(localStorage.getItem('sc_booking_tickets') || '[]');
                savedTickets.unshift({
                    ticketCode,
                    lokasi: finalDataToSave.lokasi,
                    organisasi: finalDataToSave.organisasi,
                    tanggal: finalDataToSave.tanggal,
                    waktuMulai: finalDataToSave.waktuMulai,
                    waktuSelesai: finalDataToSave.waktuSelesai,
                    savedAt: new Date().toISOString(),
                });
                localStorage.setItem('sc_booking_tickets', JSON.stringify(savedTickets.slice(0, 20)));
            } catch (storageError) {
                console.error('Gagal menyimpan riwayat tiket ke localStorage:', storageError);
            }

            // 4. Gunakan finalDataToSave untuk diarahkan ke halaman sukses
            navigate('/pinjam-sc/sukses', {
                state: {
                    ticketId: ticketCode,
                    bookingDetails: {
                        ...finalDataToSave,
                        tanggal: formatDate(finalDataToSave.tanggal + 'T00:00:00', { day: 'numeric', month: 'long', year: 'numeric' }),
                        waktu: `${finalDataToSave.waktuMulai} - ${finalDataToSave.waktuSelesai}`
                    }
                }
            });
        } catch (error) {
            console.error(error);
            if (error.message === 'SLOT_TAKEN') {
                showNotification(t('booking.errTaken', { lokasi: formData.lokasi }), 'error');
                setAvailabilityStatus('unavailable');
            } else {
                showNotification(t('booking.errSave'), 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    const AvailabilityIndicator = () => {
        switch (availabilityStatus) {
            case 'checking':
                return <div className="availability-indicator checking" role="status"><Loader size={18} className="spinner"/> <span>{t('booking.checking')}</span></div>;
            case 'available':
                return <div className="availability-indicator available"><CheckCircle size={18}/> <span>{t('booking.available')}</span></div>;
            case 'unavailable':
                return <div className="availability-indicator unavailable"><XCircle size={18}/> <span>{t('booking.unavailable')}</span></div>;
            case 'error':
                return <div className="availability-indicator unavailable"><AlertTriangle size={18}/> <span>{t('booking.checkError')}</span></div>;
            default:
                return <div className="availability-indicator idle"><AlertTriangle size={18}/> <span>{t('booking.checkIdle')}</span></div>;
        }
    };

    const NotificationIcon = ({ type }) => {
        const style = { marginRight: '12px', flexShrink: 0 };
        if (type === 'error') {
            return <AlertTriangle size={24} style={style} />;
        }
        return <CheckCircle size={24} style={style} />;
    };
    
    const isAreaBrin = formData.lokasi && (formData.lokasi.includes('Badminton') || formData.lokasi.includes('Lantai 2'));

    return (
        <div className="root-wrapper">
            {notification.show && (
                <div className={`notification-popup ${notification.type} ${notification.closing ? 'closing' : ''}`} role={notification.type === 'error' ? 'alert' : 'status'}>
                    <NotificationIcon type={notification.type} />
                    <span>{notification.message}</span>
                    <button type="button" aria-label={t('booking.closeNotice')} onClick={handleCloseNotification} className="notification-close-btn">
                        <X size={20}/>
                    </button>
                </div>
            )}
            <InfoModal 
                isOpen={showInfoModal} 
                onClose={closeInfoModal}
                configData={configData}
            />
            <header className="page-header-premium">
                <div className="header-content-wrapper"> 
                    <div className="header-icon-box"><CalendarDays size={40} strokeWidth={2}/></div>
                    <h1 className="page-title">{t('booking.title')}</h1>
                    <p className="page-subtitle">
                        {t('booking.subtitle')}
                    </p>
                </div>
            </header>
            
            <main className="peminjaman-main-content">
                <div className="peminjaman-grid">
                    <div className="calendar-container card">
                        {brinError && (
                            <div className="calendar-load-error" role="status">
                                <AlertTriangle size={18} aria-hidden="true" /> {t('booking.brinError')}
                            </div>
                        )}
                        <div className="calendar-filter">
                            <label htmlFor="lokasiFilter">{t('booking.showSchedule')}</label>
                            <div className="select-wrapper filter-wrapper">
                                <select id="lokasiFilter" value={selectedLokasi} onChange={(e) => setSelectedLokasi(e.target.value)} className="modern-input">
                                    <option value="Semua">{t('booking.allLocations')}</option>
                                    {lokasiOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                        </div>
                        {calendarError && (
                            <div className="calendar-load-error" role="alert">
                                <AlertTriangle size={18} aria-hidden="true" /> {t('booking.calendarError')}
                            </div>
                        )}
                        <div className="rbc-calendar-wrapper">
                            {/* --- FITUR BARU: Empty State --- */}
                            {calendarReady && !calendarError && filteredEvents.length === 0 && (
                                <div className="calendar-empty-state">
                                    <div className="empty-icon-ring">
                                        <CalendarDays size={48} color="#3b82f6" />
                                    </div>
                                    <h3>{t('booking.emptyTitle')}</h3>
                                    <p>{t('booking.emptyDesc')}</p>
                                </div>
                            )}

                            <Calendar
                                localizer={localizer} 
                                events={filteredEvents} 
                                selectable
                                popup={true} // <-- TAMBAHAN: Aktifkan Popup bawaan
                                doShowMoreDrillDown={false} // <-- TAMBAHAN: Paksa tampilkan popup, jangan ubah view ke 'Day'
                                onSelectSlot={handleSelectSlot} 
                                onSelectEvent={handleSelectEvent}
                                eventPropGetter={eventStyleGetter} 
                                startAccessor="start" 
                                endAccessor="end"
                                culture={lang}
                                date={calendarDate} 
                                onNavigate={handleNavigate}
                                view={view} 
                                onView={handleView}
                                messages={{
                                    next: t('booking.calNext'), previous: t('booking.calPrevious'), today: t('booking.calToday'), month: t('booking.calMonth'),
                                    week: t('booking.calWeek'), day: t('booking.calDay'), agenda: t('booking.calAgenda'), noEventsInRange: t('booking.calNoEvents'),
                                    date: t('booking.calDate'), time: t('booking.calTime'), event: t('booking.calEvent'), allDay: t('booking.calAllDay'), work_week: t('booking.calWorkWeek'),
                                    showMore: total => t('booking.calShowMore', { n: total }) // Kustomisasi teks tombol "More"
                                }}
                            />
                        </div>
                    </div>
                    
                    <div className="form-container card">
                        <h2 className="form-title">{t('booking.formTitle')}</h2>
                        {formLoading ? (
                            <div className="form-loading">
                                <Loader className="spinner" size={40} color="#3b82f6" />
                                <p role="status">{t('booking.formLoading')}</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="modern-form">
                                {formFields.map(field => {
                                    if (isAreaBrin && !field.id.toLowerCase().includes('lokasi')) {
                                        return null;
                                    }

                                    return (
                                        <div key={field.id} className="form-group">
                                            <label htmlFor={field.id}>
                                                {getFieldIcon(field.id)} 
                                                <span>
                                                    {field.label}
                                                    {field.required && <span className="required-asterisk">*</span>}
                                                </span>
                                            </label>
                                            {renderFormField(field)}
                                        </div>
                                    );
                                })}

                                {isAreaBrin ? (
                                    <div className="brin-redirect-section">
                                        <div className="brin-alert-box">
                                            <Info size={28} className="brin-icon" />
                                            <div className="brin-text">
                                                <h4>{t('booking.brinAreaTitle')}</h4>
                                                <p>
                                                    {/* Teks bawaan sudah diubah agar mencakup info sinkronisasi */}
                                                    {configData.pesanEksternalBadminton || t('booking.brinAreaDefault')}
                                                </p>
                                            </div>
                                        </div>
                                        
                                        {/* --- BUNGKUSAN TOMBOL BARU --- */}
                                        <div className="brin-actions-wrapper">
                                            <a 
                                                href={safeHref(configData.linkEksternalBadminton || "#")} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="btn-submit-premium brin-btn"
                                                onClick={(e) => {
                                                    if (!configData.linkEksternalBadminton) {
                                                        e.preventDefault();
                                                        showNotification(t('booking.brinLinkMissing'), 'error');
                                                    }
                                                }}
                                            >
                                                {t('booking.brinExternalForm')}
                                            </a>
                                            
                                            {/* Tombol Kalender (Hanya muncul kalau linknya diisi oleh admin) */}
                                            {configData.linkKalenderKawasan && (
                                                <a 
                                                    href={safeHref(configData.linkKalenderKawasan)} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="btn-submit-premium brin-btn-secondary"
                                                >
                                                    <CalendarIcon size={20} aria-hidden="true" /> {t('booking.brinOriginalCalendar')}
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="divider"></div>
                                        <div className="sk-section">
                                            <h3 className="sk-title">{configData.prosedurJudul || t('booking.procedureTitle')}</h3>
                                            <div className="sk-content-box">
                                                <p className="sk-content">
                                                    {configData.prosedurKonten || t('booking.procedureEmpty')}
                                                </p>
                                            </div>
                                            
                                            <div className="checkbox-group">
                                                <input 
                                                    type="checkbox" 
                                                    id="persetujuanProsedur" 
                                                    name="persetujuanProsedur" 
                                                    checked={formData.persetujuanProsedur || false} 
                                                    onChange={handleInputChange} 
                                                />
                                                <label htmlFor="persetujuanProsedur" className="checkbox-label">{configData.pertanyaanSetuju || t('booking.agreeProcedure')}</label>
                                            </div>
                                            <div className="checkbox-group">
                                                <input 
                                                    type="checkbox" 
                                                    id="persetujuanTanggungJawab" 
                                                    name="persetujuanTanggungJawab" 
                                                    checked={formData.persetujuanTanggungJawab || false} 
                                                    onChange={handleInputChange} 
                                                />
                                                <label htmlFor="persetujuanTanggungJawab" className="checkbox-label">{configData.pertanyaanTanggungJawab || t('booking.agreeResponsibility')}</label>
                                            </div>
                                        </div>

                                        <div className="submit-section">
                                            <AvailabilityIndicator />
                                            <button 
                                                type="submit" 
                                                className="btn-submit-premium" 
                                                disabled={loading || availabilityStatus !== 'available'}
                                            >
                                                {loading ? (
                                                    <><Loader size={20} className="spinner" /> {t('booking.processing')}</>
                                                ) : (
                                                    t('booking.submit')
                                                )}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </form>
                        )}
                    </div>
                </div>
            </main>
            <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
            <WhatsAppButton nomor={narahubung.nomor} template={narahubung.template || t('booking.whatsappDefaultText')} />
        </div>
    );
};

export default FormPeminjamanSC;