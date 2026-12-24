import React from 'react';
import { ShieldAlert } from 'lucide-react';

// Pengingat untuk anggota biasa: halaman kegiatan terbuka untuk dilihat, tetapi mengajukan atas nama organisasi dilakukan
// pengurus inti (Ketua, Wakil, Sekretaris, Bendahara) atau Kepala Divisi. Aturannya di utils/jabatan.ts (bolehMengajukan).
const BannerHanyaLihat = () => (
    <div role="note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '0 0 16px', padding: '12px 16px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, color: '#92400e', fontSize: '0.9rem', lineHeight: 1.5 }}>
        <ShieldAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>Jabatan Anda saat ini hanya dapat <strong>melihat</strong> halaman ini. Pengajuan atas nama organisasi dilakukan oleh Ketua, Wakil, Sekretaris, Bendahara, atau Kepala Divisi.</span>
    </div>
);

export default BannerHanyaLihat;
