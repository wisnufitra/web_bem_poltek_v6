import React, { useState, useEffect, useMemo } from 'react';
import { safeHref } from '../../utils/safeUrl';
import { Link } from 'react-router-dom';
import { db } from "../../firebase/firebaseConfig";
import { collection, query, where, orderBy, onSnapshot, doc, getDoc } from "firebase/firestore";
import {
  Search, Filter, ChevronLeft, ChevronRight, BookOpen,
  Info, HelpCircle, FileText, Shield, Phone,
  Users, Eye, Download, Plus, UploadCloud
} from 'lucide-react';
import { reportSnapshotError } from '../../utils/snapshotError';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiHome.styles';

const PublikasiHome = () => {
  // --- STATE DATA ---
  const [allDocs, setAllDocs] = useState([]); 
  const [loading, setLoading] = useState(true);
  
  // --- STATE OPTIONS ---
  const [prodiOptions, setProdiOptions] = useState([]); // <-- DIKEMBALIKAN
  const [bidangOptions, setBidangOptions] = useState([]);
  const [jenisOptions, setJenisOptions] = useState([]);
  const [tahunOptions, setTahunOptions] = useState([]);

  // --- STATE FILTER & PAGINATION ---
  const [filters, setFilters] = useState({
    keyword: "",
    prodi: "",
    bidang: "",
    jenis_karya: "",
    tahun: ""
  });
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 5; 

  // State Statistik
  const [stats, setStats] = useState({ totalDocs: 0, totalViews: 0, totalAuthors: 0, totalDownloads: 0 });

  // --- 1. INITIAL FETCH ---
  useEffect(() => {
    const initData = async () => {
      setLoading(true);
      try {
        // A. Metadata
        const metaRef = doc(db, "repository_settings", "metadata_options");
        const metaSnap = await getDoc(metaRef);
        if (metaSnap.exists()) {
          const d = metaSnap.data();
          setProdiOptions(d.prodi_list || ["Teknokimia Nuklir", "Elektronika Instrumentasi", "Elektromekanika"]); // <-- DIKEMBALIKAN
          setBidangOptions(d.bidang_list || ["Instrumentasi Medik", "Keselamatan Nuklir", "Proteksi Radiasi", "Radiokimia", "Mekatronika", "Lainnya"]);
          setJenisOptions(d.jenis_karya_list || ["Paper", "Tugas Akhir", "PKL"]);
        }

        // B. Tahun
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let y = currentYear; y >= 2020; y--) years.push(y.toString());
        setTahunOptions(years);

        // C. Data Repository
        // PERBAIKAN KEAMANAN KRITIS (audit menyeluruh 2026-07-30): halaman publik sekarang
        // membaca dari mirror non-PII repository_public (bukan repository) — repository/{docId}
        // tidak lagi bisa dibaca publik. Setiap doc di repository_public sudah pasti approved
        // (mirror dihapus otomatis saat status berubah), tapi filter status tetap disertakan agar eksplisit.
        // Catatan: repository_public TIDAK punya field created_at (di luar whitelist rules),
        // hanya updated_at — orderBy harus pakai field yang benar-benar ada di setiap dokumennya
        // (kalau tidak, Firestore akan mengecualikan semua dokumen dari hasil query).
        const q = query(
            collection(db, "repository_public"),
            where("status", "==", "approved"),
            orderBy("updated_at", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const documents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAllDocs(documents);
            
            let views = 0, downloads = 0;
            const authors = new Set();
            documents.forEach(d => {
                views += (d.views || 0);
                downloads += (d.downloads || 0);
                if(d.penulis?.[0]?.nama) authors.add(d.penulis[0].nama);
            });
            setStats({
                totalDocs: documents.length,
                totalViews: views,
                totalDownloads: downloads,
                totalAuthors: authors.size
            });
            
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiHome'); setLoading(false); });

        return () => unsubscribe(); 

      } catch (err) {
        console.error("Error init data:", err);
        setLoading(false);
      }
    };

    initData();
  }, []);

  // --- 2. LOGIC FILTERING ---
  const filteredData = useMemo(() => {
    return allDocs.filter(doc => {
        const searchTerms = filters.keyword.toLowerCase();
        const matchKeyword = !searchTerms || 
            doc.judul?.toLowerCase().includes(searchTerms) ||
            doc.penulis?.[0]?.nama?.toLowerCase().includes(searchTerms) ||
            doc.abstrak?.toLowerCase().includes(searchTerms);

        const matchProdi = !filters.prodi || doc.prodi === filters.prodi;
        const matchBidang = !filters.bidang || doc.bidang === filters.bidang;
        const matchJenis = !filters.jenis_karya || doc.jenis_karya === filters.jenis_karya;
        
        // Pengecekan aman untuk tahun (karena ada format Date atau Timestamp)
        let docYear = "";
        if (doc.tanggal_publikasi) {
            docYear = doc.tanggal_publikasi.split('-')[0];
        } else if (doc.updated_at && typeof doc.updated_at.toDate === 'function') {
            // repository_public tidak punya created_at, pakai updated_at sebagai fallback
            docYear = doc.updated_at.toDate().getFullYear().toString();
        }

        const matchTahun = !filters.tahun || docYear === filters.tahun;

        return matchKeyword && matchProdi && matchBidang && matchJenis && matchTahun;
    });
  }, [allDocs, filters]);

  // --- 3. PAGINATION ---
  const paginatedData = useMemo(() => {
      const startIndex = (page - 1) * ITEMS_PER_PAGE;
      return filteredData.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredData, page]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
        setPage(newPage);
        window.scrollTo({ top: 400, behavior: 'smooth' }); 
    }
  };

  const handleFilterChange = (key, value) => {
      setFilters(prev => ({ ...prev, [key]: value }));
      setPage(1); 
  };

  const resetFilter = () => {
      setFilters({ keyword: "", prodi: "", bidang: "", jenis_karya: "", tahun: "" });
      setPage(1);
  };

  return (
    <div className="pub-wrapper">
      
      {/* HEADER HERO */}
      <header className="pub-header">
         <div className="header-content">
            <div className="header-top-row">
                <span className="badge-repo">REPOSITORY DIGITAL</span>
            </div>

            <h1>Pusat Karya Ilmiah & Riset<br/>Mahasiswa Poltek Nuklir</h1>
            <p>Akses terbuka ke berbagai publikasi akademik untuk memajukan ilmu pengetahuan nuklir.</p>

            <Link to="/admin/publikasi/submit" className="btn-ajukan-karya">
                <UploadCloud size={18}/> Ajukan Karya Ilmiah Saya
            </Link>

            <div className="search-bar-lg">
               <Search className="search-icon" size={20}/>
               <input maxLength={300} 
                 type="text" 
                 placeholder="Cari judul, penulis, atau topik..." 
                 value={filters.keyword}
                 onChange={(e) => handleFilterChange('keyword', e.target.value)}
               />
            </div>

            <div className="hero-stats">
               <div className="stat-pill"><FileText size={14}/> <strong>{stats.totalDocs}</strong> Dokumen</div>
               <div className="stat-pill"><Users size={14}/> <strong>{stats.totalAuthors}</strong> Kontributor</div>
               <div className="stat-pill"><Eye size={14}/> <strong>{stats.totalViews}</strong> Pembaca</div>
               <div className="stat-pill"><Download size={14}/> <strong>{stats.totalDownloads}</strong> Unduhan</div>
            </div>
         </div>
      </header>

      <div className="pub-container">
        
        {/* SIDEBAR FILTER */}
        <aside className="filters">

           <div className="card sidebar-card info-card-side">
               <div className="card-head"><Info size={16}/> Bantuan & Informasi</div>
               <Link to="/admin/publikasi/submit" className="btn-ajukan-karya-side">
                   <Plus size={16}/> Ajukan Karya Baru
               </Link>
               <ul>
                  <li><Link to="/publikasi/bantuan"><HelpCircle size={16}/> Pusat Bantuan</Link></li>
                  <li><Link to="/publikasi/panduan"><FileText size={16}/> Panduan Sistem</Link></li>
                  <li><Link to="/publikasi/kebijakan"><Shield size={16}/> Kebijakan Privasi & Lisensi</Link></li>
                  <li><Link to="/publikasi/kontak"><Phone size={16}/> Kontak Redaksi</Link></li>
               </ul>
           </div>

           <div className="card sidebar-card">
              <div className="filter-group">
                 <div className="filter-head"><Filter size={16}/> Filter Hasil</div>
              </div>
              
              <div className="filter-group">
                 <label>Tahun Terbit</label>
                 <select value={filters.tahun} onChange={(e) => handleFilterChange('tahun', e.target.value)}>
                    <option value="">Semua Tahun</option>
                    {tahunOptions.map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label>Program Studi</label>
                 <select value={filters.prodi} onChange={(e) => handleFilterChange('prodi', e.target.value)}>
                    <option value="">Semua Prodi</option>
                    {prodiOptions.map((p, idx) => <option key={idx} value={p}>{p}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label>Bidang Keilmuan</label>
                 <select value={filters.bidang} onChange={(e) => handleFilterChange('bidang', e.target.value)}>
                    <option value="">Semua Bidang</option>
                    {bidangOptions.map((b, idx) => <option key={idx} value={b}>{b}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label>Jenis Koleksi</label>
                 <select value={filters.jenis_karya} onChange={(e) => handleFilterChange('jenis_karya', e.target.value)}>
                    <option value="">Semua Jenis</option>
                    {jenisOptions.map((j, idx) => <option key={idx} value={j}>{j}</option>)}
                 </select>
              </div>

              <button onClick={resetFilter} className="btn-reset-sidebar">Reset Filter</button>
           </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="results">
           
           <div className="results-header">
              <h2>Daftar Publikasi Terbaru</h2>
              <span className="count-badge">
                 {filteredData.length} Dokumen {filters.keyword && `untuk "${filters.keyword}"`}
              </span>
           </div>

           {loading ? (
              <div className="scholar-loading"><div className="spinner"></div> Sedang memuat data...</div>
           ) : paginatedData.length === 0 ? (
              <div className="scholar-empty">
                 <BookOpen size={48} />
                 <h3>Tidak ada dokumen ditemukan</h3>
                 <p>Coba gunakan kata kunci lain atau reset filter.</p>
                 <button onClick={resetFilter} style={{marginTop: '10px', padding: '8px 16px', background:'#e2e8f0', border:'none', borderRadius:'6px', cursor:'pointer'}}>Reset Semua Filter</button>
              </div>
           ) : (
              <div className="scholar-list">
                 {paginatedData.map(doc => (
                    <div key={doc.id} className="scholar-item">
                       <Link to={`/publikasi/${encodeURIComponent(doc.submission_id)}`} className="item-title">
                          {doc.judul}
                       </Link>
                       
                       <div className="item-meta">
                          <span className="author">{doc.penulis?.[0]?.nama || 'Penulis Tidak Diketahui'}</span>
                          <span className="separator">-</span>
                          <span className="source">{doc.jenis_karya}</span>
                          <span className="separator">,</span>
                          <span className="year">{doc.tanggal_publikasi?.split('-')[0] || (doc.updated_at?.toDate ? doc.updated_at.toDate().getFullYear() : '')}</span>
                          <span className="separator">-</span>
                          <span className="publisher">Poltek Nuklir</span>
                       </div>

                       <div className="item-abstract">
                          {doc.abstrak?.length > 220 ? doc.abstrak.substring(0, 220) + "..." : doc.abstrak}
                       </div>

                       <div className="item-footer">
                          <div className="footer-links">
                             <Link to={`/publikasi/${encodeURIComponent(doc.submission_id)}`} className="action-link">Lihat Detail</Link>
                             {doc.file_view_url && (
                                 <a href={safeHref(doc.file_view_url)} target="_blank" rel="noreferrer" className="action-link">Pratinjau PDF</a>
                             )}
                             <span className="stats-tiny"><Eye size={12}/> {doc.views || 0}</span>
                          </div>
                          <div style={{display: 'flex', gap: '8px'}}>
                              {doc.prodi && <span className="badge-prodi">{doc.prodi}</span>}
                              {doc.bidang && <span className="badge-bidang" style={{background: '#e0f2fe', color: '#0369a1'}}>{doc.bidang}</span>}
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           )}

           {/* PAGINATION BUTTONS */}
           {filteredData.length > ITEMS_PER_PAGE && (
               <div className="scholar-pagination">
                  <button onClick={() => handlePageChange(page - 1)} disabled={page === 1} className="btn-page">
                     <ChevronLeft size={16}/> Sebelumnya
                  </button>
                  <span className="page-info">Halaman {page} dari {totalPages}</span>
                  <button onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} className="btn-page">
                     Selanjutnya <ChevronRight size={16}/>
                  </button>
               </div>
           )}

        </main>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiHome;