// Gaya untuk RktProgramList.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const globalCss = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    
    *, *::before, *::after { box-sizing: border-box; }
    html, body { font-family: 'Inter', sans-serif; background: #f8fafc; overflow-x: hidden; width: 100%; margin: 0; padding: 0; }
    
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
    
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
    
    .table th { 
        text-align: left !important; 
        padding: 18px 24px !important; 
        background: #f1f5f9 !important; /* Latar sedikit lebih gelap agar beda dengan isi */
        color: #475569 !important; /* Teks lebih tegas */
        font-size: 0.75rem !important; 
        font-weight: 800 !important; 
        text-transform: uppercase !important; /* Huruf kapital untuk penegasan */
        border-bottom: 2px solid #cbd5e1 !important; /* Garis pembatas tebal di bawah judul */
        letter-spacing: 0.05em; 
        white-space: nowrap; 
    }
    .table th:last-child { 
        text-align: center !important; 
    }

    /* --- STYLING ISI TABEL --- */
    .table td { 
        padding: 24px !important; /* Ruang bernapas antar baris yang lebih luas */
        border-bottom: 1px solid #f1f5f9 !important; 
        vertical-align: middle !important; 
    }

    /* --- TRIK ANTI-MEPET KIRI KANAN --- */
    /* Memberi jarak ekstra khusus untuk sisi paling ujung tabel */
    .table th:first-child, .table td:first-child {
        padding-left: 32px !important;
    }
    .table th:last-child, .table td:last-child {
        padding-right: 32px !important;
    }
    .table-row:hover { background-color: #f8fafc; transition: background-color 0.15s; }
    .table-row:last-child td { border-bottom: none; }
    .icon { opacity: 0.5; }

    /* ========================================= */
    /* ATURAN KHUSUS UNTUK HP DAN TABLET         */
    /* ========================================= */
    
    @media (max-width: 1024px) {
        div[style*="padding: 32px 24px"] { padding: 24px 16px !important; }
        .table td { padding: 16px 12px; }
    }

    @media (max-width: 768px) {
        /* Pangkas Padding Utama */
        div[style*="padding: 32px 24px"] { padding: 16px 12px !important; padding-bottom: 80px !important; }
        h1 { font-size: 1.6rem !important; }
        
        /* ---------------------------------------------------- */
        /* 1. PERBAIKAN KARTU ANGGARAN (Lebar Penuh & Anti-Tabrak) */
        /* ---------------------------------------------------- */
        /* Buat pembungkus kartu menjadi penuh selebar layar */
        header > div:last-child { width: 100% !important; }
        header > div:last-child > div { max-width: 100% !important; }
        
        /* Susun teks Pagu & Telah Diplot menjadi atas-bawah */
        header > div:last-child > div > div:first-child { 
            flex-direction: column !important; 
            align-items: flex-start !important; 
            gap: 12px !important; 
        }
        header > div:last-child > div > div:first-child > div:last-child { 
            text-align: left !important; 
        }
        
        /* KUNCI: Pisahkan teks "Terpakai" dan "Sisa" agar ditumpuk vertikal */
        header > div:last-child > div > div:last-child {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 6px !important;
        }

        /* ---------------------------------------------------- */
        /* 2. PERBAIKAN TOMBOL & FILTER (Lebar Penuh 100%)      */
        /* ---------------------------------------------------- */
        .controlsArea > div:nth-child(2) { 
            flex-direction: column !important; 
            align-items: stretch !important; 
            gap: 16px !important;
        }
        .controlsArea > div:nth-child(2) > div { width: 100% !important; }
        .controlsArea select { flex: 1 1 100% !important; }

        /* ---------------------------------------------------- */
        /* 3. SULAP TABEL MENJADI KARTU (Mobile Friendly Table) */
        /* ---------------------------------------------------- */
        div[style*="overflow-x: auto"] { 
            background: transparent !important; 
            border: none !important; 
            box-shadow: none !important; 
            padding: 0 !important; 
        }
        table { min-width: 0 !important; width: 100% !important; display: block; }
        thead { display: none !important; } 
        tbody { display: flex; flex-direction: column; gap: 16px; width: 100%; }
        
        .table-row { 
            display: flex !important; 
            flex-direction: column !important; 
            background: white !important; 
            padding: 16px !important; 
            border-radius: 16px !important; 
            border: 1px solid #e2e8f0 !important; 
            box-shadow: 0 4px 6px rgba(0,0,0,0.02) !important; 
        }
        .table-row td { 
            display: block !important; 
            padding: 12px 0 !important; 
            border-bottom: 1px dashed #e2e8f0 !important; 
            width: 100% !important;
            box-sizing: border-box;
        }
        .table-row td:last-child { 
            border-bottom: none !important; 
            display: flex !important; 
            justify-content: flex-end !important; 
            padding-bottom: 0 !important; 
            margin-top: 4px !important;
        }

        /* ---------------------------------------------------- */
        /* 4. PENYESUAIAN PADDING FORM MODAL                    */
        /* ---------------------------------------------------- */
        div[style*="padding: 32px"] { padding: 20px 16px !important; } 
        div[style*="padding: 24px 32px"] { padding: 16px !important; }
        div[style*="padding: 20px 32px"] { padding: 16px !important; } 
        div[style*="justify-content: flex-end"] { justify-content: flex-start !important; width: 100%; }
    }
`;
