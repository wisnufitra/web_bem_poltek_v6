// src/pages/HalamanSukses.js

import React, { useState, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Copy, Check, Calendar, User, MapPin, Clock, Download, ChevronRight, Loader, Ticket, Info } from 'lucide-react';
import html2canvas from 'html2canvas';
import { html2canvasOnClone } from '../utils/cspSafeStyle';
import { QRCodeSVG } from 'qrcode.react'; // Pastikan sudah install qrcode.react
import './HalamanSukses.css';
import { notify } from '../utils/notify';

const HalamanSukses = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { state } = location;

    const [isCopied, setIsCopied] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    // Referensi untuk area yang akan di-screenshot
    const ticketRef = useRef(null);

    // PERBAIKAN (poin audit #5 - "Tiket hilang saat refresh"): sebelumnya halaman ini HANYA
    // membaca location.state dari React Router, jadi begitu di-refresh seluruh state hilang dan
    // kode tiket tidak bisa dilihat lagi sama sekali. Sekarang, alih-alih langsung redirect diam-diam
    // (<Navigate>), tampilkan halaman fallback yang menjelaskan situasinya dan mengarahkan
    // pengguna ke halaman "Kelola Peminjaman" (route publik yang sudah ada, cari booking lewat
    // nomor tiket) -- termasuk mengingatkan nomor tiket terakhir yang disimpan browser ini di
    // localStorage saat booking dibuat (lihat FormPeminjamanSC.js).
    if (!state || !state.ticketId) {
        let lastTicket = null;
        try {
            const savedTickets = JSON.parse(localStorage.getItem('sc_booking_tickets') || '[]');
            lastTicket = savedTickets[0] || null;
        } catch (e) {
            lastTicket = null;
        }

        return (
            <div className="sukses-page-container">
                <div className="sukses-card">
                    <div className="sukses-icon-wrapper">
                        <Info className="sukses-icon" size={40} strokeWidth={2.5} />
                    </div>

                    <h1 className="sukses-title">Detail Tiket Tidak Tersedia</h1>
                    <p className="sukses-subtitle">
                        Sepertinya halaman ini baru saja dimuat ulang, sehingga rincian tiket sementara
                        tidak bisa ditampilkan lagi di sini. Jangan khawatir, reservasi Anda tetap
                        tersimpan aman di sistem.
                    </p>

                    {lastTicket && (
                        <div className="digital-ticket-wrapper" style={{ padding: '20px', textAlign: 'center' }}>
                            <div className="dt-ticket-label"><Ticket size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />NOMOR TIKET TERAKHIR ANDA</div>
                            <div className="dt-ticket-code" style={{ fontSize: '1.5rem', marginTop: 8 }}>{lastTicket.ticketCode}</div>
                        </div>
                    )}

                    <div className="divider-line"></div>

                    <div className="sukses-actions">
                        <h4 className="actions-title">Langkah Selanjutnya</h4>
                        <div className="button-group">
                            <button onClick={() => navigate('/pinjam-sc')} className="btn-nav outline">
                                Lihat Kalender
                            </button>
                            <Link to="/pinjam-sc/kelola" className="btn-nav solid">
                                Cek Status Booking Anda di Sini <ChevronRight size={18} />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const { ticketId, bookingDetails } = state;

    const handleCopyToClipboard = () => {
        navigator.clipboard.writeText(ticketId).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2500);
        });
    };

    // Fungsi canggih untuk mengunduh tiket sebagai gambar
    const handleDownloadTicket = async () => {
        if (!ticketRef.current) return;
        setIsDownloading(true);

        try {
            const canvas = await html2canvas(ticketRef.current, {
                scale: 2, // Kualitas tinggi (Retina display)
                backgroundColor: '#ffffff',
                logging: false,
                useCORS: true, // Membantu merender gambar eksternal jika ada
                onclone: html2canvasOnClone,
            });

            // Konversi canvas ke URL gambar
            const image = canvas.toDataURL("image/png", 1.0);
            
            // Buat elemen <a> bohongan untuk trigger download
            const link = document.createElement("a");
            link.download = `Tiket-Peminjaman-${ticketId}.png`;
            link.href = image;
            link.click();
        } catch (error) {
            console.error("Gagal mengunduh tiket:", error);
            notify("Terjadi kesalahan saat mengunduh tiket.");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="sukses-page-container">
            <div className="sukses-card">
                <div className="sukses-icon-wrapper">
                    <CheckCircle className="sukses-icon" size={40} strokeWidth={2.5} />
                </div>

                <h1 className="sukses-title">Reservasi Sukses!</h1>
                <p className="sukses-subtitle">
                    Jadwal peminjaman fasilitas Anda telah masuk ke dalam sistem. Silakan simpan tiket ini sebagai bukti.
                </p>

                {/* --- ZONA TIKET DIGITAL (Akan di-screenshot saat didownload) --- */}
                <div className="digital-ticket-wrapper" ref={ticketRef}>
                    <div className="dt-header">
                        <span className="dt-brand">SC BOOKING PASS</span>
                        <span className="dt-status">Terkonfirmasi</span>
                    </div>

                    <div className="dt-body">
                        {/* Bagian Kiri: Info */}
                        <div className="dt-info">
                            <div className="dt-row">
                                <div className="dt-group">
                                    <label>Penanggung Jawab</label>
                                    <div className="dt-val"><User size={14}/> {bookingDetails.nama}</div>
                                </div>
                            </div>
                            <div className="dt-row">
                                <div className="dt-group">
                                    <label>Fasilitas / Lokasi</label>
                                    <div className="dt-val"><MapPin size={14}/> {bookingDetails.lokasi}</div>
                                </div>
                            </div>
                            <div className="dt-row split">
                                <div className="dt-group">
                                    <label>Tanggal</label>
                                    <div className="dt-val"><Calendar size={14}/> {bookingDetails.tanggal}</div>
                                </div>
                                <div className="dt-group">
                                    <label>Waktu</label>
                                    <div className="dt-val"><Clock size={14}/> {bookingDetails.waktu}</div>
                                </div>
                            </div>
                        </div>

                        {/* Garis Potong (Tear-off line) */}
                        <div className="dt-divider"></div>

                        {/* Bagian Kanan: QR & Tiket ID */}
                        <div className="dt-qr-section">
                            <div className="dt-qr-code">
                                <QRCodeSVG value={ticketId} size={90} level="M" />
                            </div>
                            <div className="dt-ticket-label">TICKET ID</div>
                            <div className="dt-ticket-code">{ticketId}</div>
                        </div>
                    </div>
                </div>
                {/* --- AKHIR ZONA TIKET --- */}

                {/* Kontrol Aksi Tiket */}
                <div className="ticket-controls">
                    <button onClick={handleCopyToClipboard} className={`control-btn copy ${isCopied ? 'active' : ''}`}>
                        {isCopied ? <Check size={18} /> : <Copy size={18} />}
                        <span>{isCopied ? 'ID Tersalin' : 'Salin ID'}</span>
                    </button>
                    <button onClick={handleDownloadTicket} className="control-btn download" disabled={isDownloading}>
                        {isDownloading ? <Loader size={18} className="spinner" /> : <Download size={18} />}
                        <span>{isDownloading ? 'Menyimpan...' : 'Unduh Tiket'}</span>
                    </button>
                </div>

                <div className="divider-line"></div>

                <div className="sukses-actions">
                    <h4 className="actions-title">Langkah Selanjutnya</h4>
                    <div className="button-group">
                        <button onClick={() => navigate('/pinjam-sc')} className="btn-nav outline">
                            Lihat Kalender
                        </button>
                        <Link to="/pinjam-sc/kelola" className="btn-nav solid">
                            Kelola Peminjaman <ChevronRight size={18} />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HalamanSukses;