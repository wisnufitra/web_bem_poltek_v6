import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft, HelpCircle, ChevronDown, ChevronUp,
    Search, MessageCircle, Bot, Send, X, Sparkles, Loader2
} from 'lucide-react';
import { db } from '../../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';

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
    { pertanyaan: "Apakah saya bisa mengedit data (typo judul/nama) setelah naskah disubmit?", jawaban: "Bisa! Untuk naskah berstatus Pending atau Approved, gunakan tombol 'Edit Minor' di menu Karya Saya. Anda bebas mengedit teks (Judul, Abstrak, Nama), namun TIDAK bisa mengganti file PDF utamanya." },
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
  const [openIndex, setOpenIndex] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [faqs, setFaqs] = useState(DEFAULT_FAQS.map(f => ({ q: f.pertanyaan, a: f.jawaban })));

  // --- STATE UNTUK AI CHATBOT ---
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([
      { sender: 'ai', text: 'Halo! Saya AI Assistant Repositori BEM Poltek Nuklir 🤖. Ada yang bisa saya bantu terkait unggah naskah, verifikasi, LoA, atau masalah teknis?' }
  ]);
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
        setFaqs(snap.data().faq.map(f => ({ q: f.pertanyaan, a: f.jawaban })));
      }
    });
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
          return `Menurut panduan sistem: ${bestMatch}`;
      } else {
          return "Maaf, sepertinya pertanyaan Anda terlalu spesifik atau saya belum punya jawabannya. Silakan gunakan kotak pencarian di halaman utama, atau langsung hubungi tim Admin Teknis BEM ya! 🙏";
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
      setTimeout(() => {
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
            <Link to="/publikasi" className="back-link"><ArrowLeft size={18}/> Kembali ke Repository</Link>
            <div className="nav-title">Pusat Bantuan</div>
         </div>
      </nav>

      {/* --- Main Content --- */}
      <div className="content-container">
         
         <div className="header-hero">
            <div className="hero-icon-wrap">
                <HelpCircle size={40} />
            </div>
            <h1>Halo, ada yang bisa kami bantu?</h1>
            <p>Temukan jawaban atas pertanyaan umum seputar sistem Repository BEM Poltek Nuklir.</p>
            
            <div className="search-box">
                <Search className="search-icon" size={20} />
                <input 
                    type="text" 
                    placeholder="Cari topik (misal: gagal upload, LoA, revisi)..." 
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
         </div>

         <div className="faq-list">
            {filteredFaqs.length > 0 ? (
                filteredFaqs.map((item, index) => (
                   <div key={index} className={`faq-item ${openIndex === index ? 'active' : ''}`} onClick={() => toggleFaq(index)}>
                      <div className="faq-head">
                         <h3>{item.q}</h3>
                         <span className="faq-chevron">{openIndex === index ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}</span>
                      </div>
                      <div className={`faq-body ${openIndex === index ? 'show' : ''}`}>
                         <div className="faq-content">{item.a}</div>
                      </div>
                   </div>
                ))
            ) : (
                <div className="empty-state">
                    <p>Tidak ditemukan hasil pencarian untuk <strong>"{searchTerm}"</strong>.</p>
                    <button onClick={() => setSearchTerm('')} style={{marginTop:'10px', padding:'8px 16px', background:'#e2e8f0', border:'none', borderRadius:'6px', cursor:'pointer'}}>Tampilkan Semua FAQ</button>
                </div>
            )}
         </div>

         <div className="support-cta">
            <p>Masih belum menemukan jawaban atau butuh bantuan teknis?</p>
            <Link to="/publikasi/kontak" className="cta-link">
                <MessageCircle size={18}/> Hubungi Admin Redaksi
            </Link>
         </div>

      </div>

      {/* ============================================================== */}
      {/* ==================== FLOATING AI CHATBOT ===================== */}
      {/* ============================================================== */}
      
      {/* Tombol Floating */}
      <button className={`ai-fab ${chatOpen ? 'hide' : ''}`} onClick={() => setChatOpen(true)}>
          <Sparkles className="ai-fab-icon-bg" size={24}/>
          <Bot size={28} style={{position: 'relative', zIndex: 2}}/>
      </button>

      {/* Window Chatbot */}
      <div className={`ai-chat-window ${chatOpen ? 'open' : ''}`}>
          <div className="chat-header">
              <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                  <div className="chat-avatar"><Bot size={20}/></div>
                  <div>
                      <h4 style={{margin:0, fontSize:'0.95rem', color:'white'}}>RepoBot AI</h4>
                      <span style={{fontSize:'0.7rem', color:'#bae6fd'}}>Online - Siap membantu 24/7</span>
                  </div>
              </div>
              <button className="btn-close-chat" onClick={() => setChatOpen(false)}><X size={20}/></button>
          </div>
          
          <div className="chat-body">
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
                          <Loader2 size={16} className="spin" /> Berpikir...
                      </div>
                  </div>
              )}
              <div ref={chatEndRef} />
          </div>

          <form className="chat-footer" onSubmit={handleSendMessage}>
              <input 
                  type="text" 
                  placeholder="Ketik pertanyaan Anda di sini..." 
                  value={inputChat}
                  onChange={(e) => setInputChat(e.target.value)}
                  disabled={isTyping}
              />
              <button type="submit" disabled={!inputChat.trim() || isTyping}>
                  <Send size={18}/>
              </button>
          </form>
      </div>

      <style>{`
        .page-wrapper { background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; color: #0f172a; padding-bottom: 40px; }
        .simple-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 0 20px; height: 60px; display: flex; align-items: center; position: sticky; top: 85px; z-index: 50; }
        .nav-container { max-width: 900px; width: 100%; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; }
        .back-link { text-decoration: none; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; transition: 0.2s; }
        .back-link:hover { color: #0f172a; transform: translateX(-3px); }
        .nav-title { font-weight: 700; color: #0f172a; }

        .content-container { max-width: 800px; margin: 40px auto 0; padding: 0 20px; }
        
        .header-hero { text-align: center; margin-bottom: 50px; max-width: 600px; margin-left: auto; margin-right: auto; }
        .hero-icon-wrap { width: 80px; height: 80px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
        .header-hero h1 { margin: 0 0 12px; color: #0f172a; font-size: 2rem; letter-spacing: -0.5px; }
        .header-hero p { color: #64748b; font-size: 1.1rem; line-height: 1.6; margin-bottom: 32px; }

        .search-box { position: relative; max-width: 480px; margin: 0 auto; }
        .search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
        .search-input { width: 100%; padding: 14px 14px 14px 48px; border-radius: 12px; border: 1px solid #e2e8f0; font-size: 1rem; outline: none; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.02); }
        .search-input:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }

        .faq-list { display: flex; flex-direction: column; gap: 16px; }
        .faq-item { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; transition: all 0.2s ease; }
        .faq-item:hover { border-color: #cbd5e1; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .faq-item.active { border-color: #3b82f6; box-shadow: 0 0 0 1px #3b82f6; }
        .faq-head { padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; }
        .faq-head h3 { margin: 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; padding-right: 20px; line-height: 1.4; }
        .faq-chevron { color: #64748b; transition: 0.2s; flex-shrink: 0; }
        .faq-item.active .faq-chevron { color: #2563eb; } 
        .faq-body { height: 0; overflow: hidden; transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1); opacity: 0; }
        .faq-body.show { height: auto; opacity: 1; border-top: 1px dashed #e2e8f0; }
        .faq-content { padding: 24px; color: #475569; line-height: 1.6; font-size: 0.95rem; background: #fafafa; }

        .empty-state { text-align: center; padding: 40px; color: #94a3b8; border: 1px dashed #cbd5e1; border-radius: 12px; }

        .support-cta { margin-top: 60px; text-align: center; padding-top: 40px; border-top: 1px solid #e2e8f0; }
        .support-cta p { color: #64748b; margin-bottom: 16px; }
        .cta-link { display: inline-flex; align-items: center; gap: 8px; color: #2563eb; font-weight: 600; text-decoration: none; padding: 12px 24px; background: #eff6ff; border-radius: 50px; transition: 0.2s; box-shadow: 0 2px 4px rgba(37,99,235,0.1); }
        .cta-link:hover { background: #dbeafe; color: #1d4ed8; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(37,99,235,0.15); }

        /* ======================================= */
        /* ======== AI CHATBOT STYLES ============ */
        /* ======================================= */
        
        .ai-fab { position: fixed; bottom: 30px; right: 30px; width: 65px; height: 65px; border-radius: 50%; background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%); color: white; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px rgba(37, 99, 235, 0.4); z-index: 1000; transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        .ai-fab:hover { transform: scale(1.1) translateY(-5px); box-shadow: 0 15px 35px rgba(37, 99, 235, 0.5); }
        .ai-fab.hide { transform: scale(0) rotate(90deg); pointer-events: none; opacity: 0; }
        .ai-fab-icon-bg { position: absolute; top: 12px; right: 12px; opacity: 0.5; animation: pulse 2s infinite; }
        
        .ai-chat-window { position: fixed; bottom: 30px; right: 30px; width: 360px; height: 550px; max-height: calc(100vh - 100px); max-width: calc(100vw - 40px); background: white; border-radius: 20px; box-shadow: 0 15px 40px rgba(0,0,0,0.2); display: flex; flex-direction: column; z-index: 1001; transform-origin: bottom right; transform: scale(0.5); opacity: 0; pointer-events: none; transition: 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); overflow: hidden; border: 1px solid #e2e8f0; }
        .ai-chat-window.open { transform: scale(1); opacity: 1; pointer-events: auto; }
        
        .chat-header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; }
        .chat-avatar { width: 36px; height: 36px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #bae6fd; }
        .btn-close-chat { background: none; border: none; color: #94a3b8; cursor: pointer; display: flex; transition: 0.2s; }
        .btn-close-chat:hover { color: white; transform: rotate(90deg); }
        
        .chat-body { flex: 1; overflow-y: auto; padding: 20px; background: #f8fafc; display: flex; flex-direction: column; gap: 16px; scroll-behavior: smooth; }
        .chat-bubble-wrapper { display: flex; gap: 8px; max-width: 85%; align-items: flex-end; }
        .chat-bubble-wrapper.user { margin-left: auto; justify-content: flex-end; }
        
        .chat-mini-avatar { width: 24px; height: 24px; background: #e0f2fe; color: #0284c7; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-bottom: 4px; }
        
        .chat-bubble { padding: 12px 16px; border-radius: 16px; font-size: 0.9rem; line-height: 1.5; position: relative; }
        .chat-bubble.ai { background: white; color: #334155; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.02); }
        .chat-bubble.user { background: #2563eb; color: white; border-bottom-right-radius: 4px; box-shadow: 0 2px 5px rgba(37,99,235,0.2); }
        .chat-bubble.typing { display: flex; align-items: center; gap: 8px; color: #94a3b8; font-style: italic; }
        
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.2); opacity: 0.8; } 100% { transform: scale(1); opacity: 0.5; } }
        
        .chat-footer { padding: 16px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 10px; align-items: center; }
        .chat-footer input { flex: 1; padding: 12px 16px; border-radius: 20px; border: 1px solid #cbd5e1; outline: none; font-size: 0.9rem; transition: 0.2s; background: #f8fafc; }
        .chat-footer input:focus { border-color: #3b82f6; background: white; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
        .chat-footer button { width: 42px; height: 42px; border-radius: 50%; background: #2563eb; border: none; color: white; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; flex-shrink: 0; }
        .chat-footer button:hover:not(:disabled) { background: #1d4ed8; transform: scale(1.05); }
        .chat-footer button:disabled { background: #94a3b8; cursor: not-allowed; }

        @media (max-width: 640px) {
           .header-hero h1 { font-size: 1.75rem; }
           .ai-chat-window { bottom: 0; right: 0; width: 100%; height: 100%; max-height: 100vh; max-width: 100vw; border-radius: 0; }
        }
      `}</style>
    </div>
  );
};

export default PublikasiHelpCenter;