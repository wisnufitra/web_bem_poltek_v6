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
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiHome.styles';
import { PRODI_RESMI, dedupeProdiList, sameProdi, canonicalProdiName } from '../../utils/prodi';

// Pilihan bawaan bila dokumen repository_settings/metadata_options belum ada atau tidak terbaca.
const DEFAULT_PRODI = [...PRODI_RESMI];
const DEFAULT_BIDANG = ["Instrumentasi Medik", "Keselamatan Nuklir", "Proteksi Radiasi", "Radiokimia", "Mekatronika", "Lainnya"];
const DEFAULT_JENIS = ["Paper", "Tugas Akhir", "PKL"];

const PublikasiHome = () => {
  const { t, formatNumber } = useI18n();
  // --- STATE DATA ---
  const [allDocs, setAllDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  // Galat pemuatan ditampilkan sebagai galat, bukan sebagai "tidak ada dokumen".
  const [loadError, setLoadError] = useState(false);

  // --- STATE OPTIONS ---
  const [prodiOptions, setProdiOptions] = useState(DEFAULT_PRODI);
  const [bidangOptions, setBidangOptions] = useState(DEFAULT_BIDANG);
  const [jenisOptions, setJenisOptions] = useState(DEFAULT_JENIS);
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

  // --- 1a. METADATA FILTER + OPSI TAHUN (sekali baca) ---
  useEffect(() => {
    let aktif = true;
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear; y >= 2020; y--) years.push(y.toString());
    setTahunOptions(years);

    getDoc(doc(db, "repository_settings", "metadata_options")).then((metaSnap) => {
      if (!aktif || !metaSnap.exists()) return;
      const d = metaSnap.data();
      if (d.prodi_list) setProdiOptions(dedupeProdiList(d.prodi_list));
      if (d.bidang_list) setBidangOptions(d.bidang_list);
      if (d.jenis_karya_list) setJenisOptions(d.jenis_karya_list);
    }).catch((err) => { console.error("Error baca metadata filter:", err); });
    return () => { aktif = false; };
  }, []);

  // --- 1b. DAFTAR KARYA (listener realtime; WAJIB dilepas saat halaman ditinggalkan) ---
  useEffect(() => {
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

    // Dulu onSnapshot dipasang di dalam fungsi async sehingga fungsi pelepasnya tidak pernah dikembalikan ke React:
    // listener tetap hidup setelah pengguna pindah halaman (bocor + membuang kuota baca).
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

        setLoadError(false);
        setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiHome'); setLoadError(true); setLoading(false); });

    return () => unsubscribe();
  }, []);

  // --- 2. LOGIC FILTERING ---
  const filteredData = useMemo(() => {
    return allDocs.filter(doc => {
        const searchTerms = filters.keyword.trim().toLowerCase();
        const matchKeyword = !searchTerms ||
            doc.judul?.toLowerCase().includes(searchTerms) ||
            doc.penulis?.[0]?.nama?.toLowerCase().includes(searchTerms) ||
            doc.abstrak?.toLowerCase().includes(searchTerms);

        const matchProdi = !filters.prodi || sameProdi(doc.prodi, filters.prodi);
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

  // Angka statistik: tanda "-" selama data belum tiba, supaya tidak tampak seolah-olah repositori kosong.
  const stat = (n) => (loading || loadError ? '-' : formatNumber(n));

  return (
    <div className="pub-wrapper">

      {/* HEADER HERO */}
      <header className="pub-header">
         <div className="header-content">
            <div className="header-top-row">
                <span className="badge-repo">{t('publikasi.badge')}</span>
            </div>

            <h1>{t('publikasi.heroTitle1')}<br/>{t('publikasi.heroTitle2')}</h1>
            <p>{t('publikasi.heroSubtitle')}</p>

            <Link to="/admin/publikasi/submit" className="btn-ajukan-karya">
                <UploadCloud size={18} aria-hidden="true"/> {t('publikasi.submitMine')}
            </Link>

            <div className="search-bar-lg">
               <Search className="search-icon" size={20} aria-hidden="true"/>
               <input maxLength={300}
                 type="text"
                 aria-label={t('publikasi.searchLabel')}
                 placeholder={t('publikasi.searchPlaceholder')}
                 value={filters.keyword}
                 onChange={(e) => handleFilterChange('keyword', e.target.value)}
               />
            </div>

            <div className="hero-stats">
               <div className="stat-pill"><FileText size={14} aria-hidden="true"/> <strong>{stat(stats.totalDocs)}</strong> {t('publikasi.statDocuments')}</div>
               <div className="stat-pill"><Users size={14} aria-hidden="true"/> <strong>{stat(stats.totalAuthors)}</strong> {t('publikasi.statContributors')}</div>
               <div className="stat-pill"><Eye size={14} aria-hidden="true"/> <strong>{stat(stats.totalViews)}</strong> {t('publikasi.statReaders')}</div>
               <div className="stat-pill"><Download size={14} aria-hidden="true"/> <strong>{stat(stats.totalDownloads)}</strong> {t('publikasi.statDownloads')}</div>
            </div>
         </div>
      </header>

      <div className="pub-container">

        {/* SIDEBAR FILTER */}
        <aside className="filters">

           <div className="card sidebar-card info-card-side">
               <div className="card-head"><Info size={16} aria-hidden="true"/> {t('publikasi.helpInfo')}</div>
               <Link to="/admin/publikasi/submit" className="btn-ajukan-karya-side">
                   <Plus size={16} aria-hidden="true"/> {t('publikasi.submitNew')}
               </Link>
               <ul>
                  <li><Link to="/publikasi/bantuan"><HelpCircle size={16} aria-hidden="true"/> {t('publikasi.linkHelp')}</Link></li>
                  <li><Link to="/publikasi/panduan"><FileText size={16} aria-hidden="true"/> {t('publikasi.linkGuide')}</Link></li>
                  <li><Link to="/publikasi/kebijakan"><Shield size={16} aria-hidden="true"/> {t('publikasi.linkPolicy')}</Link></li>
                  <li><Link to="/publikasi/kontak"><Phone size={16} aria-hidden="true"/> {t('publikasi.linkContact')}</Link></li>
               </ul>
           </div>

           <div className="card sidebar-card filter-card-side">
              <div className="filter-group">
                 <div className="filter-head"><Filter size={16} aria-hidden="true"/> {t('publikasi.filterTitle')}</div>
              </div>

              <div className="filter-group">
                 <label htmlFor="pub-filter-tahun">{t('publikasi.filterYear')}</label>
                 <select id="pub-filter-tahun" value={filters.tahun} onChange={(e) => handleFilterChange('tahun', e.target.value)}>
                    <option value="">{t('publikasi.allYears')}</option>
                    {tahunOptions.map(y => <option key={y} value={y}>{y}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label htmlFor="pub-filter-prodi">{t('publikasi.filterProdi')}</label>
                 <select id="pub-filter-prodi" value={filters.prodi} onChange={(e) => handleFilterChange('prodi', e.target.value)}>
                    <option value="">{t('publikasi.allProdi')}</option>
                    {prodiOptions.map((p, idx) => <option key={idx} value={p}>{p}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label htmlFor="pub-filter-bidang">{t('publikasi.filterField')}</label>
                 <select id="pub-filter-bidang" value={filters.bidang} onChange={(e) => handleFilterChange('bidang', e.target.value)}>
                    <option value="">{t('publikasi.allFields')}</option>
                    {bidangOptions.map((b, idx) => <option key={idx} value={b}>{b}</option>)}
                 </select>
              </div>

              <div className="filter-group">
                 <label htmlFor="pub-filter-jenis">{t('publikasi.filterType')}</label>
                 <select id="pub-filter-jenis" value={filters.jenis_karya} onChange={(e) => handleFilterChange('jenis_karya', e.target.value)}>
                    <option value="">{t('publikasi.allTypes')}</option>
                    {jenisOptions.map((j, idx) => <option key={idx} value={j}>{j}</option>)}
                 </select>
              </div>

              <button type="button" onClick={resetFilter} className="btn-reset-sidebar">{t('publikasi.resetFilter')}</button>
           </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="results">

           <div className="results-header">
              <h2>{t('publikasi.latestTitle')}</h2>
              <span className="count-badge">
                 {t('publikasi.countDocuments', { n: formatNumber(filteredData.length) })} {filters.keyword && t('publikasi.forQuery', { q: filters.keyword })}
              </span>
           </div>

           {loading ? (
              <div className="scholar-loading" role="status"><div className="spinner"></div> {t('publikasi.loading')}</div>
           ) : loadError ? (
              <div className="scholar-empty" role="alert">
                 <BookOpen size={48} aria-hidden="true" />
                 <h3>{t('publikasi.errorTitle')}</h3>
                 <p>{t('publikasi.errorDesc')}</p>
              </div>
           ) : paginatedData.length === 0 ? (
              <div className="scholar-empty">
                 <BookOpen size={48} aria-hidden="true" />
                 {allDocs.length === 0 ? (
                    <>
                       <h3>{t('publikasi.noneYetTitle')}</h3>
                       <p>{t('publikasi.noneYetDesc')}</p>
                    </>
                 ) : (
                    <>
                       <h3>{t('publikasi.emptyTitle')}</h3>
                       <p>{t('publikasi.emptyDesc')}</p>
                       <button type="button" onClick={resetFilter} style={{marginTop: '10px', padding: '10px 16px', background:'#e2e8f0', border:'none', borderRadius:'6px', cursor:'pointer', minHeight: '44px'}}>{t('publikasi.resetAll')}</button>
                    </>
                 )}
              </div>
           ) : (
              <div className="scholar-list">
                 {paginatedData.map(doc => (
                    <div key={doc.id} className="scholar-item">
                       <Link to={`/publikasi/${encodeURIComponent(doc.submission_id)}`} className="item-title">
                          {doc.judul}
                       </Link>

                       <div className="item-meta">
                          <span className="author">{doc.penulis?.[0]?.nama || t('publikasi.unknownAuthor')}</span>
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
                          <div className="pub-footer-links">
                             <Link to={`/publikasi/${encodeURIComponent(doc.submission_id)}`} className="action-link">{t('publikasi.viewDetail')}</Link>
                             {doc.file_view_url && (
                                 <a href={safeHref(doc.file_view_url)} target="_blank" rel="noopener noreferrer" className="action-link">{t('publikasi.previewPdf')}</a>
                             )}
                             <span className="stats-tiny"><Eye size={12} aria-hidden="true"/> {doc.views || 0}</span>
                          </div>
                          <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
                              {doc.prodi && <span className="badge-prodi">{canonicalProdiName(doc.prodi)}</span>}
                              {doc.bidang && <span className="badge-bidang" style={{background: '#e0f2fe', color: '#0369a1'}}>{doc.bidang}</span>}
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           )}

           {/* PAGINATION BUTTONS */}
           {!loading && !loadError && filteredData.length > ITEMS_PER_PAGE && (
               <div className="scholar-pagination">
                  <button type="button" onClick={() => handlePageChange(page - 1)} disabled={page === 1} className="btn-page">
                     <ChevronLeft size={16} aria-hidden="true"/> {t('publikasi.previous')}
                  </button>
                  <span className="page-info">{t('publikasi.pageOf', { page, total: totalPages })}</span>
                  <button type="button" onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} className="btn-page">
                     {t('publikasi.next')} <ChevronRight size={16} aria-hidden="true"/>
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
