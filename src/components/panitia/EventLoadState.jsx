import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, SearchX, ShieldAlert, Loader2 } from 'lucide-react';

// Tampilan untuk status pemuatan event di halaman panitia (menggantikan teks "Memuat..." yang bisa macet selamanya).
const COPY = {
  missing: { Icon: SearchX, color: '#64748b', title: 'Event tidak ditemukan', text: 'Event ini mungkin sudah dihapus atau tautan yang Anda buka keliru.' },
  denied: { Icon: ShieldAlert, color: '#ef4444', title: 'Akses ke event ditolak', text: 'Wewenang panitia Anda untuk event ini tidak ditemukan atau sudah dicabut oleh Master. Hubungi Master/admin bila ini keliru.' },
  error: { Icon: AlertCircle, color: '#d97706', title: 'Event gagal dimuat', text: 'Terjadi gangguan saat mengambil data event. Periksa koneksi internet Anda lalu coba lagi.' },
};

const EventLoadState = ({ status, loadingText = 'Memuat data event...' }) => {
  if (status === 'loading' || !COPY[status]) {
    return (
      <div role="status" style={{ padding: 40, textAlign: 'center', color: '#64748b', display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center' }}>
        <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" /> {loadingText}
      </div>
    );
  }
  const { Icon, color, title, text } = COPY[status];
  return (
    <div role="alert" style={{ maxWidth: 480, margin: '60px auto', padding: '0 20px', textAlign: 'center' }}>
      <Icon size={56} color={color} style={{ marginBottom: 12 }} aria-hidden="true" />
      <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>{title}</h2>
      <p style={{ margin: '0 0 20px', color: '#475569', lineHeight: 1.6 }}>{text}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        {status === 'error' && (
          <button type="button" onClick={() => window.location.reload()} style={{ border: 'none', background: '#2563eb', color: '#fff', borderRadius: 10, padding: '10px 18px', fontWeight: 700, cursor: 'pointer', minHeight: 40 }}>
            Muat ulang
          </button>
        )}
        <Link to="/admin" style={{ background: '#f1f5f9', color: '#0f172a', borderRadius: 10, padding: '10px 18px', fontWeight: 700, textDecoration: 'none', minHeight: 40, display: 'inline-flex', alignItems: 'center' }}>
          Kembali ke Dasbor
        </Link>
      </div>
    </div>
  );
};

export default EventLoadState;
