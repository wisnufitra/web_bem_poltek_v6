// src/pages/EventDetailModal.js (Kode Baru)

import React from 'react';
import { X, MapPin, Calendar, Clock, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { useI18n } from '../i18n/I18nProvider';
import { useModalBehavior } from '../hooks/useModalBehavior';
import './EventDetailModal.css'; // Kita akan tambahkan file CSS ini

const EventDetailModal = ({ event, onClose }) => {
    const { t, formatDate } = useI18n();
    useModalBehavior(!!event, onClose); // Esc menutup; halaman di belakang tidak ikut tergulir
    if (!event) return null;

    // Helper untuk format (jam tidak bergantung bahasa; tanggal mengikuti bahasa halaman)
    const valid = (d) => d instanceof Date && !Number.isNaN(d.getTime());
    const formatWaktu = (date) => (valid(date) ? format(date, 'HH:mm') : '-');
    const formatTanggal = (date) => (valid(date) ? formatDate(date, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : '-');

    // PERBAIKAN KEAMANAN (KEBOCORAN PII): modal ini dibuka dari kalender PUBLIK (tanpa login),
    // jadi TIDAK BOLEH menampilkan data pribadi peminjam (nama PIC/'nama', NIM, nomor HP/
    // 'kontakpeminjam'). Field-field itu bahkan sudah tidak ada lagi di `event` (kalender publik
    // membaca collection `peminjamanSC_public` yang memang tidak pernah menyimpan PII -- lihat
    // FormPeminjamanSC.js). 'deskripsi' (Deskripsi Penggunaan) DIKECUALIKAN dari larangan ini --
    // itu bukan data pribadi peminjam, melainkan jawaban "kegiatan ini untuk apa" (2026-07-30,
    // ditambahkan supaya publik yang cek kalender tahu detail kegiatannya, bukan cuma nama org).
    const details = [
        { icon: <MapPin size={18} />, label: t('calendar.sc.location'), value: event.lokasi }, // Menggunakan event.lokasi
        { icon: <Calendar size={18} />, label: t('calendar.sc.date'), value: formatTanggal(event.start) },
        { icon: <Clock size={18} />, label: t('calendar.sc.time'), value: `${formatWaktu(event.start)} - ${formatWaktu(event.end)} WIB` },
        { icon: <FileText size={18} />, label: t('calendar.sc.details'), value: event.deskripsi },
    ];

    return (
        <div className="modal-overlay" onClick={onClose}>
            {/* Hentikan propagasi klik agar modal tidak tertutup saat diklik di dalam */}
            <div className="modal-content event-detail-modal" role="dialog" aria-modal="true" aria-label={event.organisasi || event.title} onClick={e => e.stopPropagation()}>

                <div className="modal-header">
                    {/* Judul modal sekarang adalah Nama Organisasi */}
                    <h2>{event.organisasi}</h2>
                    <button aria-label={t('common.close')} onClick={onClose} className="close-btn"><X size={24}/></button>
                </div>

                <div className="modal-body">
                    {/* event.title (cth: "Ruang Rapat - Hima Einsten")
                      dijadikan subjudul
                    */}
                    <h3 className="event-modal-subtitle">{event.title}</h3>

                    <div className="event-detail-list">
                        {details.map((item, index) => (
                            // Hanya tampilkan jika 'value' ada
                            item.value && (
                                <div key={index} className="event-detail-item">
                                    <div className="detail-icon">{item.icon}</div>
                                    <div className="detail-info">
                                        <span className="detail-label">{item.label}</span>
                                        <span className="detail-value">{item.value}</span>
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetailModal;
