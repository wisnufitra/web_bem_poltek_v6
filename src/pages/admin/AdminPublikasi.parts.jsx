// Komponen pendukung untuk AdminPublikasi.jsx (dipindah otomatis agar berkas halaman lebih ringkas; isi tidak berubah).
import { safeHref } from '../../utils/safeUrl';
import { X, Mail, Eye, Download, AlertTriangle, Send } from 'lucide-react';

export const SkeletonList = () => {
  return (
    <div className="skeleton-wrapper">
      {[1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="skeleton-card">
          <div style={{display:'flex', justifyContent:'space-between'}}>
             <div style={{width:'100%'}}>
               <div className="sk-line sk-title"></div>
               <div className="sk-line sk-badge"></div>
             </div>
             <div className="sk-line" style={{width:'30px', height:'20px'}}></div>
          </div>
          <div className="sk-line sk-meta"></div>
          <div className="sk-line sk-text"></div>
          <div className="sk-line sk-text-2"></div>
        </div>
      ))}
    </div>
  );
};

// --- HELPER UNTUK MENGUBAH URL DRIVE MENJADI PREVIEW ---
export const getPreviewLink = (url) => {
    if (!url) return "";
    
    // Jika itu link Google Drive
    if (url.includes('drive.google.com') || url.includes('drive.usercontent.google.com')) {
        let fileId = "";
        
        // Coba ekstrak ID dari format lama (id=...)
        const idMatch1 = url.match(/[?&]id=([^&]+)/);
        if (idMatch1) {
            fileId = idMatch1[1];
        } 
        // Coba ekstrak ID dari format baru (/d/ID/view)
        else {
            const idMatch2 = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
            if (idMatch2) {
                fileId = idMatch2[1];
            }
        }
        
        // Jika ID berhasil ditemukan, buat link embed khusus
        if (fileId) {
            return `https://drive.google.com/file/d/${fileId}/preview`;
        }
    }
    
    // Jika bukan link Drive, kembalikan apa adanya
    return url;
};

// --- KOMPONEN UNIVERSAL PREVIEW MODAL ---
export const UniversalPreviewModal = ({ url, title, onClose }) => {
    if (!url) return null;
    
    // Jika bukan link Drive DAN akhirannya adalah ekstensi gambar, pakai <img>
    const isDirectImage = !url.includes('drive.google.com') && 
                          !url.includes('drive.usercontent.google.com') && 
                          url.match(/\.(jpeg|jpg|gif|png|webp)$/i);

    return (
        // zIndex 3000 agar muncul DI ATAS DetailModal (yang zIndex-nya 2000)
        <div className="modal-backdrop" onClick={onClose} style={{zIndex: 3000}}>
            <div className="modal-panel pdf-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-head">
                    <h3 style={{margin: 0, display:'flex', alignItems:'center', gap:'8px'}}>
                        <Eye size={20} color="#3b82f6"/> {title || "Pratinjau Dokumen"}
                    </h3>
                    <div className="head-actions">
                        <a href={safeHref(url)} target="_blank" rel="noreferrer" className="btn-icon-head" title="Buka Asli / Unduh" aria-label="Buka berkas asli di tab baru">
                            <Download size={20}/>
                        </a>
                        <button aria-label="Tutup" onClick={onClose} className="btn-close-modal"><X size={24}/></button>
                    </div>
                </div>
                <div className="pdf-body" style={{background: '#e2e8f0', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                    {isDirectImage ? (
                        <img loading="lazy" decoding="async" src={url} alt={title} style={{maxWidth: '100%', maxHeight: '100%', objectFit: 'contain'}} />
                    ) : (
                        // Gunakan getPreviewLink untuk SEMUA file Drive (PDF, Docx, apalagi Gambar)
                        <iframe 
                            src={getPreviewLink(url)} 
                            title="Pratinjau dokumen"
                            width="100%" 
                            height="100%" 
                            style={{border: 'none'}}
                            allow="autoplay" // Mencegah beberapa pesan error strict
                        ></iframe>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- KOMPONEN SEND MODAL (DIPINDAHKAN KESINI AGAR BISA DIAKSES GLOBAL) ---
export const SendModal = ({ docData, onClose, onConfirm, isLoading }) => {
    if (!docData) return null;

    return (
       <div className="modal-backdrop" onClick={onClose}>
          <div className="modal-panel send-panel" onClick={e => e.stopPropagation()}>
          
          {/* Header Visual */}
          <div className="send-header-visual">
             <div className="icon-circle">
                <Mail size={32} color="white"/>
             </div>
          </div>

          <div className="send-body">
             <h3>Konfirmasi Pengiriman</h3>
             <p className="desc-text">
                Sistem akan men-generate bukti PDF dengan QR Code dan mengirimkannya ke email penulis.
             </p>

             <div className="preview-card">
                <div className="preview-row">
                   <span className="label">Penerima:</span>
                   <span className="val highlight">{docData.email_kontak || 'Belum ada email kontak'}</span>
                </div>
                <div className="preview-row">
                   <span className="label">Penulis:</span>
                   <span className="val">{(docData.penulis && docData.penulis[0]?.nama) || '-'}</span>
                </div>
                <div className="preview-row">
                   <span className="label">Judul:</span>
                   <span className="val trunc">{docData.judul}</span>
                </div>
             </div>
             
             <div className="info-box">
                <AlertTriangle size={16}/>
                <span>Pastikan data di atas sudah benar sebelum mengirim.</span>
             </div>
          </div>

          <div className="send-footer">
             <button onClick={onClose} className="btn-cancel" disabled={isLoading}>
                Batal
             </button>
             <button onClick={onConfirm} className="btn-confirm-send" disabled={isLoading}>
                {isLoading ? (
                   <>Mengirim...</>
                ) : (
                   <><Send size={16}/> Kirim Sekarang</>
                )}
             </button>
          </div>

          </div>
       </div>
    );
};
