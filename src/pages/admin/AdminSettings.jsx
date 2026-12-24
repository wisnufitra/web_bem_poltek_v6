import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from "../../firebase/firebaseConfig";
import { doc, onSnapshot, setDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import {
  Plus, X, Tag, BookOpen, Globe, Save, Database, AlertTriangle
} from 'lucide-react';
import { useAdmin } from '../../layouts/AdminLayout';
import { reportSnapshotError } from '../../utils/snapshotError';
import { notify, confirmAsync } from '../../utils/notify';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './AdminSettings.styles';

const AdminSettings = () => {
  const navigate = useNavigate();
  const { profil } = useAdmin();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [newInputs, setNewInputs] = useState({
    prodi_list: "",
    jenis_karya_list: "",
    bahasa_list: ""
  });

  // 1. Fetch Data
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "repository_settings", "metadata_options"), (docSnap) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data());
      } else {
        setSettings(null);
      }
      setLoading(false);
    }, (error) => { reportSnapshotError(error, 'pages/admin/AdminSettings'); setLoading(false); });
    return () => unsub();
  }, []);

  // 2. Initialize
  const initializeSettings = async () => {
    const defaultData = {
      prodi_list: ["Teknokimia Nuklir", "Elektronika Instrumentasi", "Elektromekanika"],
      jenis_karya_list: ["Paper / Jurnal Ilmiah", "Tugas Akhir / Skripsi", "Laporan Magang (PKL)", "Poster Ilmiah"],
      bahasa_list: ["Bahasa Indonesia", "English", "Lainnya"]
    };
    try {
      await setDoc(doc(db, "repository_settings", "metadata_options"), defaultData);
    } catch (error) { console.error(error); notify("Gagal membuat database master: " + error.message, "error"); }
  };

  // 3. Handlers
  const handleAdd = async (field) => {
    const value = newInputs[field].trim();
    if (!value) return;
    try {
      await updateDoc(doc(db, "repository_settings", "metadata_options"), {
        [field]: arrayUnion(value)
      });
      setNewInputs({ ...newInputs, [field]: "" });
    } catch (error) { console.error(error); notify("Gagal menambah data: " + error.message, "error"); }
  };

  const handleRemove = async (field, value) => {
    if (!await confirmAsync(`Hapus "${value}" dari daftar? Data karya yang sudah memakai nilai ini tidak berubah.`, { danger: true, confirmLabel: 'Ya, Hapus' })) return;
    try {
      await updateDoc(doc(db, "repository_settings", "metadata_options"), {
        [field]: arrayRemove(value)
      });
    } catch (error) { console.error(error); notify("Gagal menghapus data: " + error.message, "error"); }
  };

  const isAuthorized = profil?.role_global === 'admin' || profil?.role_global === 'master';
  if (!isAuthorized) return (
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,textAlign:'center',padding:24}}>
          <h2 style={{color:'#ef4444'}}>Akses Ditolak</h2>
          <p style={{color:'#64748b'}}>Hanya Admin/Master yang dapat mengakses halaman ini.</p>
          <button onClick={() => navigate('/admin')} style={{padding:'10px 20px',borderRadius:8,border:'none',background:'#0f172a',color:'#fff',cursor:'pointer'}}>Kembali</button>
      </div>
  );

  if (loading) return <div className="loading-center"><div className="spinner"></div></div>;

  // Tampilan Belum Ada Data
  if (!settings) {
    return (
      <div className="init-wrapper">
        <div className="init-card">
           <Database size={64} className="icon-db"/>
           <h2>Konfigurasi Database Belum Siap</h2>
           <p>Sistem perlu membuat koleksi awal untuk menyimpan data Program Studi dan Kategori Karya.</p>
           <button type="button" onClick={initializeSettings} className="btn-init">
             <Save size={18}/> Buat Database Master
           </button>
        </div>
      </div>
    );
  }

  // --- REUSABLE COMPONENT ---
  // Fungsi penyaji (bukan komponen): bila didefinisikan sebagai komponen di dalam komponen ini, setiap ketikan memasang ulang
  // kartu dan kolom isian kehilangan fokus.
  const renderConfigCard = ({ title, icon: Icon, field, data, color }) => (
    <div className="config-card">
       <div className={`card-head ${color}`}>
          <div className="head-icon"><Icon size={20}/></div>
          <h3>{title}</h3>
       </div>
       <div className="card-content">
          <div className="tags-container">
             {data?.length === 0 && <span className="empty-tag">Belum ada data</span>}
             {data?.map((item, idx) => (
                <div key={idx} className="data-tag">
                   <span>{item}</span>
                   <button type="button" aria-label={`Hapus ${item}`} onClick={() => handleRemove(field, item)} className="btn-del"><X size={12}/></button>
                </div>
             ))}
          </div>
          <div className="input-row">
             <input maxLength={300} 
               type="text" 
               aria-label={`Tambah ${title}`}
               placeholder="Tambah baru..." 
               value={newInputs[field]}
               onChange={(e) => setNewInputs({...newInputs, [field]: e.target.value})}
               onKeyDown={(e) => e.key === 'Enter' && handleAdd(field)}
             />
             <button type="button" aria-label={`Tambah ${title}`} onClick={() => handleAdd(field)} className="btn-add"><Plus size={20}/></button>
          </div>
       </div>
    </div>
  );

  return (
    <div className="settings-page">
      <div className="page-header">
         <div>
            <h1>Opsi Formulir Karya</h1>
            <p>Kelola opsi dinamis untuk formulir upload dan filter pencarian.</p>
         </div>
      </div>

      <div className="alert-info">
         <AlertTriangle size={18}/>
         <span>Perubahan di sini akan langsung berdampak pada Formulir Upload Mahasiswa.</span>
      </div>

      <div className="grid-container">
         {renderConfigCard({ title: 'Program Studi', icon: BookOpen, field: 'prodi_list', data: settings.prodi_list, color: 'blue' })}
         {renderConfigCard({ title: 'Jenis Karya', icon: Tag, field: 'jenis_karya_list', data: settings.jenis_karya_list, color: 'green' })}
         {renderConfigCard({ title: 'Opsi Bahasa', icon: Globe, field: 'bahasa_list', data: settings.bahasa_list, color: 'purple' })}
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default AdminSettings;