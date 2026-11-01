import React, { useState, useEffect, useMemo } from "react";
import { safeHref } from '../utils/safeUrl';
import { Link } from "react-router-dom";
import { db } from "../firebase/firebaseConfig";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from '../components/common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';

const DaftarOrganisasi = () => {
  const { t } = useI18n();
  const [organisasi, setOrganisasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('HIMA');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, "organisasi"), orderBy("nama", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrganisasi(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/DaftarOrganisasi'); setLoading(false); });
    return () => unsubscribe();
  }, []);

  const filteredList = useMemo(() => {
      return organisasi
        .filter(item => item.kategori === activeTab)
        .filter(item => (item.nama || '').toLowerCase().includes(searchTerm.toLowerCase()));
  }, [organisasi, activeTab, searchTerm]);

  const pageStyle = { padding: "40px 20px", maxWidth: "1200px", margin: "0 auto" };
  const titleStyle = { fontSize: "32px", fontWeight: "bold", marginBottom: "30px", textAlign: "center", color: "#00092f" };
  const cardStyle = { backgroundColor: "white", padding: "20px", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0, overflowWrap: 'anywhere' };
  const tabContainerStyle = { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', borderBottom: '1px solid #ddd', marginBottom: '30px' };

  // --- PERBAIKAN DI SINI ---
  const tabButtonStyle = {
      padding: '10px 20px',
      border: 'none',
      borderBottom: '3px solid transparent', // Gunakan border transparan
      background: 'none',
      cursor: 'pointer',
      fontSize: '18px',
      fontWeight: 'bold',
      color: '#666'
  };
  const activeTabButtonStyle = {
      ...tabButtonStyle,
      color: '#00092f',
      borderBottom: '3px solid #00092f'
  };

  const inputStyle = { width: '100%', padding: '12px', fontSize: '16px', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '30px', boxSizing: 'border-box' };

  // Logo kosong/rusak diganti inisial nama (sama seperti halaman profil organisasi)
  const logoCadangan = (nama) => `https://ui-avatars.com/api/?name=${encodeURIComponent(nama || 'BEM')}&size=150&background=00092f&color=fff`;

  return (
    <div style={pageStyle} className="do-page">
      <h1 style={titleStyle} className="do-title">{t('directory.title')}</h1>
      <div style={tabContainerStyle}>
          <button aria-pressed={activeTab === 'HIMA'} onClick={() => setActiveTab('HIMA')} style={activeTab === 'HIMA' ? activeTabButtonStyle : tabButtonStyle} className="do-tab-btn">{t('directory.tabHima')}</button>
          <button aria-pressed={activeTab === 'UKM'} onClick={() => setActiveTab('UKM')} style={activeTab === 'UKM' ? activeTabButtonStyle : tabButtonStyle} className="do-tab-btn">{t('directory.tabUkm')}</button>
      </div>
      <InlineCss css={`
        @media (max-width: 480px) {
          .do-page { padding: 24px 16px !important; }
          .do-title { font-size: 24px !important; }
          .do-tab-btn { font-size: 14px !important; padding: 8px 12px !important; }
        }
      `} />

      <input maxLength={300}
        type="text"
        aria-label={activeTab === 'HIMA' ? t('directory.searchHima') : t('directory.searchUkm')}
        placeholder={activeTab === 'HIMA' ? t('directory.searchHima') : t('directory.searchUkm')}
        style={inputStyle}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {loading ? <p>{t('directory.loading')}</p> : filteredList.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666', padding: '24px 0' }}>{searchTerm ? t('directory.emptySearch') : t('directory.emptyNone')}</p>
      ) : (
          // min(300px,100%): di layar 320px lebar kolom 300px dulu melebihi lebar kartu sehingga halaman meluap
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '24px'}}>
              {filteredList.map(item => (
                  <div key={item.id} style={cardStyle}>
                      <img loading="lazy" decoding="async" src={item.logo || logoCadangan(item.nama)} onError={(e) => { const f = logoCadangan(item.nama); if (e.currentTarget.src !== f) e.currentTarget.src = f; }} alt={item.nama} style={{width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', marginBottom: '15px'}} />
                      <h3 style={{color: '#00092f'}}>{item.nama}</h3>
                      <p style={{color: '#666', flexGrow: 1}}>{item.deskripsi}</p>
                      <div style={{display: 'flex', gap: '10px', marginTop: '15px', flexWrap: 'wrap', justifyContent: 'center'}}>
                          <Link to={`/organisasi/${item.id}`} style={{padding: '8px 16px', backgroundColor: '#00092f', color: 'white', textDecoration: 'none', borderRadius: '6px'}}>{t('directory.viewProfile')}</Link>
                          {item.sosmed && <a href={safeHref(item.sosmed)} target="_blank" rel="noopener noreferrer" style={{padding: '8px 16px', backgroundColor: '#E1306C', color: 'white', textDecoration: 'none', borderRadius: '6px'}}>{t('directory.instagram')}</a>}
                      </div>
                  </div>
              ))}
          </div>
      )}
    </div>
  );
};

export default DaftarOrganisasi;
