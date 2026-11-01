import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft, HelpCircle, ChevronDown, ChevronUp,
    Search, MessageCircle, Bot, Send, X, Sparkles, Loader2
} from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { reportSnapshotError } from '../../utils/snapshotError';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../../components/common/InlineCss';
import { INLINE_CSS_1 } from './PublikasiHelpCenter.styles';

// =========================================================================
// MEGA DATABASE FAQ (DIPERLUAS UNTUK TRAINING AI CHATBOT)
// Fallback default jika data Firestore (halaman/publikasi_info) belum tersedia.
// =========================================================================
const DEFAULT_FAQS = [
    // --- KATEGORI 1: UMUM & AKSES ---
    { pertanyaan: "Apa itu Repository BEM Poltek Nuklir?", jawaban: "Repository ini adalah pangkalan data arsip digital terbuka untuk menyimpan, mengelola, dan mendiseminasikan karya ilmiah mahasiswa (Jurnal, Laporan PKL, Tugas Akhir, PKM) agar dapat diakses oleh civitas akademika maupun publik." },
    { pertanyaan: "Siapa saja yang boleh mengunggah karya ke sini?", jawaban: "Seluruh mahasiswa aktif dan alumni Politeknik Teknologi Nuklir Indonesia (Poltek Nuklir - BRIN) berhak dan diwajibkan (untuk keperluan tertentu) mengunggah karya ilmiahnya ke sistem ini." },
    { pertanyaan: "Apakah layanan unggah dan cetak LoA ini berbayar?", jawaban: "Tidak. Seluruh layanan dari pengunggahan (submit), manajemen portofolio, AI Assistant, hingga penerbitan Surat Keterangan / Letter of Acceptance (LoA) adalah 100% GRATIS." },

    // --- KATEGORI 2: AKUN & LOGIN (PRASYARAT) ---
    { pertanyaan: "Apa syarat utama sebelum bisa mengunggah (submit) karya?", jawaban: "Anda diwajibkan untuk memiliki akun terdaftar dan melakukan Login terlebih dahulu. Jika belum memiliki akun, silakan registrasi menggunakan email aktif (disarankan menggunakan email kampus)." },
    { pertanyaan: "Bagaimana cara membuat akun di sistem ini?", jawaban: "Klik tombol 'Login/Daftar' di pojok kanan atas halaman utama. Isi form pendaftaran dengan nama lengkap, email, dan password. Setelah berhasil login, Anda akan diarahkan ke Dashboard Portofolio Anda." },
    { pertanyaan: "Saya lupa password atau gagal login, apa solusinya?", jawaban: "Silakan gunakan fitur 'Lupa Password' pada halaman Login. Sistem akan mengirimkan tautan (link) reset sandi ke email Anda. Pastikan juga mengecek folder Spam/Junk jika email tidak masuk ke Inbox." },

    // --- KATEGORI 3: MEKANISME UPLOAD (SUBMIT) ---
    { pertanyaan: "Bagaimana langkah-langkah mengunggah karya ilmiah setelah Login?", jawaban: "Di Dashboard 'Karya Saya', klik tombol biru 'Upload Karya Baru'. Proses upload dibagi 4 tahap: (1) Identitas & Visual, (2) Substansi Abstrak, (3) Tim Penulis & Dosen, dan (4) Upload PDF & Hak Akses." },
    { pertanyaan: "Apakah saya bisa menyimpan isian (Draft) jika form belum selesai?", jawaban: "Sangat bisa! Sistem memiliki fitur Auto-Save, dan Anda juga bisa klik 'Simpan Draft' di Langkah 4. Naskah Anda akan tersimpan aman dan bisa dilanjutkan kapan saja melalui menu 'Karya Saya'." },
    { pertanyaan: "Bagaimana cara melanjutkan isian naskah yang masih berstatus Draft?", jawaban: "Buka menu 'Karya Saya' (Portofolio), cari naskah Anda yang berstatus abu-abu (Draft), lalu klik tombol biru 'Lanjut Edit Form'. Anda akan langsung diarahkan kembali ke formulir terakhir Anda." },
    { pertanyaan: "Format file apa saja yang harus disiapkan saat upload?", jawaban: "File wajib: Naskah Utama PDF (Maks 10MB). File sangat disarankan (Opsional): Gambar Cover (JPG/PNG), dan Bukti Cek Plagiasi / Turnitin (PDF)." },

    // --- KATEGORI 4: MENU KARYA SAYA & STATUS DOKUMEN ---
    { pertanyaan: "Apa arti status dokumen di menu Karya Saya?", jawaban: "Ada 4 status: DRAFT (belum diajukan), PENDING (sedang antre diverifikasi Admin), APPROVED (sudah terbit publik), dan REJECTED (ditolak dan butuh direvisi penulis)." },
    { pertanyaan: "Apakah saya bisa membatalkan/menarik naskah yang sedang diverifikasi?", jawaban: "Bisa. Di menu 'Karya Saya', cari naskah berstatus kuning (Pending), klik tombol 'Tarik Draf'. Statusnya akan kembali menjadi Draft dan keluar dari antrean meja Admin." },
    { pertanyaan: "Apakah saya bisa mengedit data (typo judul/nama) setelah naskah disubmit?", jawaban: "Bisa! Untuk naskah berstatus Pending, gunakan tombol 'Edit Minor' di menu Karya Saya. Anda bebas mengedit teks (Judul, Abstrak, Nama), namun TIDAK bisa mengganti file PDF utamanya. Naskah yang sudah Approved (terbit) tidak dapat diedit sendiri: hubungi Admin Redaksi lewat halaman Kontak." },
    { pertanyaan: "Jika karya ditolak (Rejected), apa yang harus saya lakukan?", jawaban: "Buka menu 'Karya Saya'. Admin pasti meninggalkan 'Catatan Revisi' berwarna merah. Klik 'Lanjut Edit Form', perbaiki kesalahan sesuai instruksi Admin, lalu klik 'Ajukan Verifikasi' ulang." },
    { pertanyaan: "Bagaimana cara mendapatkan LoA dan Tanda Terima Submit?", jawaban: "Di menu 'Karya Saya', jika status masih Pending, Anda bisa mengunduh 'Resi Tanda Terima'. Jika sudah Approved, akan muncul tombol 'Unduh LoA (Diterima)' yang dilengkapi stempel QR Code resmi." },

    // --- KATEGORI 5: METADATA & AI ASSISTANT ---
    { pertanyaan: "Apa itu fitur AI Assistant saat mengisi formulir?", jawaban: "Sistem kami terintegrasi AI untuk membantu kemudahan Anda. AI dapat menerjemahkan Abstrak & Judul ke Bahasa Inggris, membuat Kata Kunci otomatis, serta merapihkan format Daftar Pustaka secara otomatis." },
    { pertanyaan: "Apa arti persentase 'Kekuatan Publikasi' (Submission Strength)?", jawaban: "Ini adalah skor kelengkapan data (0-100%). Skor 100% berarti dokumen memiliki data super lengkap (ada cover, plagiasi, abstrak EN, LinkedIn). Skor tinggi membuat karya Anda mudah ditemukan di Google." },

    // --- KATEGORI 6: VISIBILITAS & LAINNYA ---
    { pertanyaan: "Apa perbedaan Open Access, Internal Campus, dan Embargo?", jawaban: "Open Access: PDF bisa didownload publik bebas. Internal Campus: PDF dikunci hanya untuk mahasiswa yang login. Embargo: PDF dikunci sepenuhnya sementara waktu (misal: menunggu proses Hak Paten/HAKI selesai)." },
    { pertanyaan: "Kenapa muncul peringatan 'Karya Anda Ditemukan' di Dashboard?", jawaban: "Itu adalah fitur canggih Auto-Claim. Sistem mendeteksi ada naskah lama di database yang terdaftar dengan Email Anda. Klik 'Klaim Sekarang' agar naskah itu masuk sepenuhnya ke portofolio Anda." },
    { pertanyaan: "Bisakah saya menghapus karya yang sudah terbit?", jawaban: "Penghapusan karya yang sudah 'Approved' (Retraction) hanya bisa dilakukan jika ada pelanggaran kode etik akademik berat. Silakan hubungi Admin. Namun, jika statusnya masih Draft/Rejected, Anda bisa menghapusnya sendiri." }
];

const PublikasiHelpCenter = () => {
  const { t } = useI18n();
  const [openIndex, setOpenIndex] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [faqs, setFaqs] = useState(DEFAULT_FAQS.map(f => ({ q: f.pertanyaan, a: f.jawaban })));

  // --- STATE UNTUK AI CHATBOT ---
  const [chatOpen, setChatOpen] = useState(false);
  // Sapaan pembuka dirender dari kamus (bukan disimpan di state) agar ikut bahasa halaman.
  const [messages, setMessages] = useState([]);
  const typingTimerRef = useRef(null);
  useEffect(() => () => { if (typingTimerRef.current) clearTimeout(typingTimerRef.current); }, []);
  const [inputChat, setInputChat] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  // Subscribe ke Firestore: halaman/publikasi_info, field `faq`.
  // Field Firestore (pertanyaan/jawaban) di-map balik ke skema internal (q/a)
  // yang sudah dipakai luas di komponen ini (search filter, chatbot, render).
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'halaman', 'publikasi_info'), (snap) => {
      if (snap.exists() && Array.isArray(snap.data().faq) && snap.data().faq.length > 0) {
        setFaqs(snap.data().faq.map(f => ({ q: String(f.pertanyaan || ''), a: String(f.jawaban || '') })));
      }
    }, (error) => { reportSnapshotError(error, 'pages/publikasi/PublikasiHelpCenter'); });
    return () => unsub();
  }, []);

  const filteredFaqs = faqs.filter(f =>
    f.q.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.a.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- LOGIKA AI CHATBOT (SIMULASI SMART MATCHING) ---
  const scrollToBottom = () => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
      scrollToBottom();
  }, [messages, isTyping, chatOpen]);

  const generateAIResponse = (question) => {
      const lowerQ = question.toLowerCase();
      let bestMatch = null;
      let highestScore = 0;

      // KAMUS SINONIM AI (DIPERLUAS AGAR SANGAT PINTAR)
      const synonyms = {
          "lama": "waktu berapa hari tunggu proses admin",
          "tolak": "rejected revisi perbaiki salah gagal",
          "terima": "approved loa surat lulus yudisium bukti resi",
          "ai": "assistant fitur terjemah bahasa inggris otomatis rapihkan pustaka",
          "bayar": "gratis biaya uang tarif",
          "file": "pdf ukuran mb format word docx gambar cover pengesahan ttd",
          "hak cipta": "plagiat plagiasi aman bocor copyright lisensi embargo",
          "error": "gagal bug rusak blank putih 403 loading macet",
          "login": "akun daftar masuk email sandi password klaim auto-claim register lupa registrasi",
          "judul": "nama salah typo edit ubah minor",
          "hapus": "takedown tarik retraction batal",
          "draf": "draft simpan belum selesai lanjutin lanjutkan",
          "status": "pending menunggu kuning arti warna hijau merah",
          "langkah": "tahap cara submit unggah mekanisme syarat sebelum mulai"
      };

      faqs.forEach(faq => {
          let score = 0;
          const faqText = (faq.q + " " + faq.a).toLowerCase();
          const queryWords = lowerQ.replace(/[?!.,]/g, '').split(' ');
          
          queryWords.forEach(qw => {
              // Exact match weighting
              if (qw.length > 3 && faqText.includes(qw)) score += 2;
              
              // Synonym match weighting
              for (const [key, value] of Object.entries(synonyms)) {
                  if (qw.includes(key)) {
                      for (const sw of value.split(' ')) {
                          if (faqText.includes(sw)) score += 1.5;
                      }
                  }
              }
          });

          if (score > highestScore) {
              highestScore = score;
              bestMatch = faq.a;
          }
      });

      // Threshold response
      if (highestScore >= 3) {
          return t('publikasi.chatAnswerPrefix', { answer: bestMatch });
      } else {
          return t('publikasi.chatFallback');
      }
  };

  const handleSendMessage = (e) => {
      e.preventDefault();
      if (!inputChat.trim()) return;

      const userMsg = { sender: 'user', text: inputChat };
      setMessages(prev => [...prev, userMsg]);
      setInputChat('');
      setIsTyping(true);

      // Simulasi AI berpikir (delay 1 - 2 detik)
      typingTimerRef.current = setTimeout(() => {
          const aiResponseText = generateAIResponse(userMsg.text);
          setMessages(prev => [...prev, { sender: 'ai', text: aiResponseText }]);
          setIsTyping(false);
      }, 1000 + Math.random() * 1000);
  };

  return (
    <div className="page-wrapper">
      {/* --- Navigation Bar --- */}
      <nav className="simple-nav">
         <div className="nav-container">
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18} aria-hidden="true"/> {t('publikasi.backToRepo')}</Link>
            <div className="nav-title">{t('publikasi.helpNavTitle')}</div>
         </div>
      </nav>

      {/* --- Main Content --- */}
      <div className="content-container">
         
         <div className="header-hero">
            <div className="hero-icon-wrap">
                <HelpCircle size={40} aria-hidden="true" />
            </div>
            <h1>{t('publikasi.helpTitle')}</h1>
            <p>{t('publikasi.helpSubtitle')}</p>

            <div className="search-box">
                <Search className="search-icon" size={20} aria-hidden="true" />
                <input maxLength={300}
                    type="text"
                    aria-label={t('publikasi.helpSearchLabel')}
                    placeholder={t('publikasi.helpSearchPlaceholder')}
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setOpenIndex(null); }}
                />
            </div>
         </div>

         <div className="faq-list">
            {filteredFaqs.length > 0 ? (
                filteredFaqs.map((item, index) => (
                   <div key={index} className={`faq-item ${openIndex === index ? 'active' : ''}`} onClick={() => toggleFaq(index)}>
                      <div className="faq-head" role="button" tabIndex={0} aria-expanded={openIndex === index}
                           onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFaq(index); } }}>
                         <h3>{item.q}</h3>
                         <span className="faq-chevron">{openIndex === index ? <ChevronUp size={20} aria-hidden="true"/> : <ChevronDown size={20} aria-hidden="true"/>}</span>
                      </div>
                      <div className={`faq-body ${openIndex === index ? 'show' : ''}`}>
                         <div className="faq-content">{item.a}</div>
                      </div>
                   </div>
                ))
            ) : (
                <div className="empty-state">
                    <p>{t('publikasi.helpNoResult')} <strong>"{searchTerm}"</strong>.</p>
                    <button type="button" onClick={() => { setSearchTerm(''); setOpenIndex(null); }} style={{marginTop:'10px', padding:'10px 16px', background:'#e2e8f0', border:'none', borderRadius:'6px', cursor:'pointer', minHeight: '44px'}}>{t('publikasi.helpShowAll')}</button>
                </div>
            )}
         </div>

         <div className="support-cta">
            <p>{t('publikasi.helpStillNeed')}</p>
            <Link to="/publikasi/kontak" className="cta-link">
                <MessageCircle size={18} aria-hidden="true"/> {t('publikasi.helpContactAdmin')}
            </Link>
         </div>

      </div>

      {/* ============================================================== */}
      {/* ==================== FLOATING AI CHATBOT ===================== */}
      {/* ============================================================== */}
      
      {/* Tombol Floating */}
      <button type="button" aria-label={t('publikasi.chatFabAria')} className={`ai-fab ${chatOpen ? 'hide' : ''}`} onClick={() => setChatOpen(true)}>
          <Sparkles className="ai-fab-icon-bg" size={24} aria-hidden="true"/>
          <Bot size={28} style={{position: 'relative', zIndex: 2}} aria-hidden="true"/>
      </button>

      {/* Window Chatbot */}
      <div className={`ai-chat-window ${chatOpen ? 'open' : ''}`}>
          <div className="chat-header">
              <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                  <div className="chat-avatar"><Bot size={20}/></div>
                  <div>
                      <h4 style={{margin:0, fontSize:'0.95rem', color:'white'}}>RepoBot AI</h4>
                      <span style={{fontSize:'0.7rem', color:'#bae6fd'}}>{t('publikasi.chatStatus')}</span>
                  </div>
              </div>
              <button type="button" aria-label={t('common.close')} className="btn-close-chat" onClick={() => setChatOpen(false)}><X size={20} aria-hidden="true"/></button>
          </div>

          <div className="chat-body">
              <div className="chat-bubble-wrapper ai">
                  <div className="chat-mini-avatar"><Bot size={14}/></div>
                  <div className="chat-bubble ai">{t('publikasi.chatGreeting')}</div>
              </div>
              {messages.map((msg, i) => (
                  <div key={i} className={`chat-bubble-wrapper ${msg.sender}`}>
                      {msg.sender === 'ai' && <div className="chat-mini-avatar"><Bot size={14}/></div>}
                      <div className={`chat-bubble ${msg.sender}`}>
                          {msg.text}
                      </div>
                  </div>
              ))}
              {isTyping && (
                  <div className="chat-bubble-wrapper ai">
                      <div className="chat-mini-avatar"><Bot size={14}/></div>
                      <div className="chat-bubble ai typing">
                          <Loader2 size={16} className="spin" aria-hidden="true" /> {t('publikasi.chatThinking')}
                      </div>
                  </div>
              )}
              <div ref={chatEndRef} />
          </div>

          <form className="chat-footer" onSubmit={handleSendMessage}>
              <input maxLength={300} 
                  type="text" 
                  aria-label={t('publikasi.chatInputLabel')}
                  placeholder={t('publikasi.chatPlaceholder')}
                  value={inputChat}
                  onChange={(e) => setInputChat(e.target.value)}
                  disabled={isTyping}
              />
              <button aria-label={t('publikasi.chatSend')} type="submit" disabled={!inputChat.trim() || isTyping}>
                  <Send size={18} aria-hidden="true"/>
              </button>
          </form>
      </div>

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default PublikasiHelpCenter;