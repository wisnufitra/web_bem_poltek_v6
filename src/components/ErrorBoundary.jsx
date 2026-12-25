// src/components/ErrorBoundary.jsx
// Tahap 3 (2026-10-21): sebelumnya TIDAK ADA error boundary -- satu error render di halaman mana pun mengosongkan
// seluruh aplikasi (layar putih tanpa penjelasan). Khusus kasus paling sering di situs ini: setelah deploy baru,
// pengunjung yang tabnya masih terbuka memuat chunk JS lama yang sudah tidak ada (ChunkLoadError) -> layar putih.
// Boundary ini menampilkan layar pemulihan, dan untuk ChunkLoadError memuat ulang halaman otomatis SEKALI.
import React from 'react';

const CHUNK_RELOAD_FLAG = 'chunk_reload_done';

export const isChunkLoadError = (error) =>
    /Loading chunk|ChunkLoadError|Loading CSS chunk|Unable to preload CSS|dynamically imported module|Importing a module script failed/i
        .test(`${error?.name || ''} ${error?.message || ''}`);

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error('ErrorBoundary menangkap error:', error, info && info.componentStack);
        if (isChunkLoadError(error)) {
            try {
                // Satu kali saja (flag sessionStorage) supaya tidak terjadi loop reload kalau masalahnya bukan versi lama.
                if (!sessionStorage.getItem(CHUNK_RELOAD_FLAG)) {
                    sessionStorage.setItem(CHUNK_RELOAD_FLAG, '1');
                    window.location.reload();
                }
            } catch (e) { /* sessionStorage tidak tersedia -> biarkan layar pemulihan tampil */ }
        }
    }

    componentDidUpdate(prevProps) {
        // Pindah halaman (resetKey berubah) -> coba render ulang, supaya satu halaman rusak tidak mengunci semuanya.
        if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
            this.setState({ error: null });
        }
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;

        const chunk = isChunkLoadError(error);
        return (
            <div role="alert" data-testid="error-boundary" style={{
                minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '24px', boxSizing: 'border-box', fontFamily: 'Inter, system-ui, sans-serif',
            }}>
                <div style={{
                    maxWidth: 460, width: '100%', textAlign: 'center', background: '#fff', border: '1px solid #e2e8f0',
                    borderRadius: 16, padding: '36px 28px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)',
                }}>
                    <div style={{ fontSize: 40, marginBottom: 8 }} aria-hidden="true">{chunk ? '🔄' : '⚠️'}</div>
                    <h1 style={{ fontSize: '1.25rem', margin: '0 0 8px', color: '#0f172a' }}>
                        {chunk ? 'Versi terbaru situs tersedia' : 'Terjadi kesalahan pada halaman ini'}
                    </h1>
                    <p style={{ margin: '0 0 24px', color: '#475569', lineHeight: 1.6, fontSize: '0.95rem' }}>
                        {chunk
                            ? 'Situs baru saja diperbarui. Muat ulang halaman untuk melanjutkan.'
                            : 'Data Anda aman. Coba muat ulang halaman; jika masalah berlanjut, kembali ke beranda dan hubungi pengelola situs.'}
                    </p>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => window.location.reload()} style={{
                            padding: '11px 20px', borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff',
                            fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem',
                        }}>Muat Ulang Halaman</button>
                        <a href="/" style={{
                            padding: '11px 20px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#f8fafc',
                            color: '#334155', fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem',
                        }}>Ke Beranda</a>
                    </div>
                    {process.env.NODE_ENV !== 'production' && (
                        <pre style={{ marginTop: 20, textAlign: 'left', fontSize: 12, color: '#b91c1c', whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 160 }}>
                            {String(error && (error.stack || error.message || error))}
                        </pre>
                    )}
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
