import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase/firebaseConfig";
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { useAdmin } from "../../layouts/AdminLayout";
import {
  HelpCircle, UploadCloud, Shield, Phone, Plus, Trash2,
  Save, Loader2, ShieldAlert, ArrowLeft, ChevronUp, ChevronDown
} from "lucide-react";
import { Toast } from "../../components/common/Toast";

// =========================================================================
// KONTEN DEFAULT (dipakai sebagai isian awal form jika dokumen
// halaman/publikasi_info belum ada di Firestore). Disalin verbatim dari
// halaman publik hardcoded: PublikasiHelpCenter.jsx, PublikasiPanduan.jsx,
// dan PublikasiKebijakan.jsx.
// =========================================================================

const DEFAULT_FAQ = [
  { pertanyaan: "Apa itu Repository BEM Poltek Nuklir?", jawaban: "Repository ini adalah pangkalan data arsip digital terbuka untuk menyimpan, mengelola, dan mendiseminasikan karya ilmiah mahasiswa (Jurnal, Laporan PKL, Tugas Akhir, PKM) agar dapat diakses oleh civitas akademika maupun publik." },
  { pertanyaan: "Siapa saja yang boleh mengunggah karya ke sini?", jawaban: "Seluruh mahasiswa aktif dan alumni Politeknik Teknologi Nuklir Indonesia (Poltek Nuklir - BRIN) berhak dan diwajibkan (untuk keperluan tertentu) mengunggah karya ilmiahnya ke sistem ini." },
  { pertanyaan: "Apakah layanan unggah dan cetak LoA ini berbayar?", jawaban: "Tidak. Seluruh layanan dari pengunggahan (submit), manajemen portofolio, AI Assistant, hingga penerbitan Surat Keterangan / Letter of Acceptance (LoA) adalah 100% GRATIS." },
  { pertanyaan: "Apa syarat utama sebelum bisa mengunggah (submit) karya?", jawaban: "Anda diwajibkan untuk memiliki akun terdaftar dan melakukan Login terlebih dahulu. Jika belum memiliki akun, silakan registrasi menggunakan email aktif (disarankan menggunakan email kampus)." },
  { pertanyaan: "Bagaimana cara membuat akun di sistem ini?", jawaban: "Klik tombol 'Login/Daftar' di pojok kanan atas halaman utama. Isi form pendaftaran dengan nama lengkap, email, dan password. Setelah berhasil login, Anda akan diarahkan ke Dashboard Portofolio Anda." },
  { pertanyaan: "Saya lupa password atau gagal login, apa solusinya?", jawaban: "Silakan gunakan fitur 'Lupa Password' pada halaman Login. Sistem akan mengirimkan tautan (link) reset sandi ke email Anda. Pastikan juga mengecek folder Spam/Junk jika email tidak masuk ke Inbox." },
  { pertanyaan: "Bagaimana langkah-langkah mengunggah karya ilmiah setelah Login?", jawaban: "Di Dashboard 'Karya Saya', klik tombol biru 'Upload Karya Baru'. Proses upload dibagi 4 tahap: (1) Identitas & Visual, (2) Substansi Abstrak, (3) Tim Penulis & Dosen, dan (4) Upload PDF & Hak Akses." },
  { pertanyaan: "Apakah saya bisa menyimpan isian (Draft) jika form belum selesai?", jawaban: "Sangat bisa! Sistem memiliki fitur Auto-Save, dan Anda juga bisa klik 'Simpan Draft' di Langkah 4. Naskah Anda akan tersimpan aman dan bisa dilanjutkan kapan saja melalui menu 'Karya Saya'." },
  { pertanyaan: "Bagaimana cara melanjutkan isian naskah yang masih berstatus Draft?", jawaban: "Buka menu 'Karya Saya' (Portofolio), cari naskah Anda yang berstatus abu-abu (Draft), lalu klik tombol biru 'Lanjut Edit Form'. Anda akan langsung diarahkan kembali ke formulir terakhir Anda." },
  { pertanyaan: "Format file apa saja yang harus disiapkan saat upload?", jawaban: "File wajib: Naskah Utama PDF (Maks 10MB). File sangat disarankan (Opsional): Gambar Cover (JPG/PNG), dan Bukti Cek Plagiasi / Turnitin (PDF)." },
  { pertanyaan: "Apa arti status dokumen di menu Karya Saya?", jawaban: "Ada 4 status: DRAFT (belum diajukan), PENDING (sedang antre diverifikasi Admin), APPROVED (sudah terbit publik), dan REJECTED (ditolak dan butuh direvisi penulis)." },
  { pertanyaan: "Apakah saya bisa membatalkan/menarik naskah yang sedang diverifikasi?", jawaban: "Bisa. Di menu 'Karya Saya', cari naskah berstatus kuning (Pending), klik tombol 'Tarik Draf'. Statusnya akan kembali menjadi Draft dan keluar dari antrean meja Admin." },
  { pertanyaan: "Apakah saya bisa mengedit data (typo judul/nama) setelah naskah disubmit?", jawaban: "Bisa! Untuk naskah berstatus Pending atau Approved, gunakan tombol 'Edit Minor' di menu Karya Saya. Anda bebas mengedit teks (Judul, Abstrak, Nama), namun TIDAK bisa mengganti file PDF utamanya." },
  { pertanyaan: "Jika karya ditolak (Rejected), apa yang harus saya lakukan?", jawaban: "Buka menu 'Karya Saya'. Admin pasti meninggalkan 'Catatan Revisi' berwarna merah. Klik 'Lanjut Edit Form', perbaiki kesalahan sesuai instruksi Admin, lalu klik 'Ajukan Verifikasi' ulang." },
  { pertanyaan: "Bagaimana cara mendapatkan LoA dan Tanda Terima Submit?", jawaban: "Di menu 'Karya Saya', jika status masih Pending, Anda bisa mengunduh 'Resi Tanda Terima'. Jika sudah Approved, akan muncul tombol 'Unduh LoA (Diterima)' yang dilengkapi stempel QR Code resmi." },
  { pertanyaan: "Apa itu fitur AI Assistant saat mengisi formulir?", jawaban: "Sistem kami terintegrasi AI untuk membantu kemudahan Anda. AI dapat menerjemahkan Abstrak & Judul ke Bahasa Inggris, membuat Kata Kunci otomatis, serta merapihkan format Daftar Pustaka secara otomatis." },
  { pertanyaan: "Apa arti persentase 'Kekuatan Publikasi' (Submission Strength)?", jawaban: "Ini adalah skor kelengkapan data (0-100%). Skor 100% berarti dokumen memiliki data super lengkap (ada cover, plagiasi, abstrak EN, LinkedIn). Skor tinggi membuat karya Anda mudah ditemukan di Google." },
  { pertanyaan: "Apa perbedaan Open Access, Internal Campus, dan Embargo?", jawaban: "Open Access: PDF bisa didownload publik bebas. Internal Campus: PDF dikunci hanya untuk mahasiswa yang login. Embargo: PDF dikunci sepenuhnya sementara waktu (misal: menunggu proses Hak Paten/HAKI selesai)." },
  { pertanyaan: "Kenapa muncul peringatan 'Karya Anda Ditemukan' di Dashboard?", jawaban: "Itu adalah fitur canggih Auto-Claim. Sistem mendeteksi ada naskah lama di database yang terdaftar dengan Email Anda. Klik 'Klaim Sekarang' agar naskah itu masuk sepenuhnya ke portofolio Anda." },
  { pertanyaan: "Bisakah saya menghapus karya yang sudah terbit?", jawaban: "Penghapusan karya yang sudah 'Approved' (Retraction) hanya bisa dilakukan jika ada pelanggaran kode etik akademik berat. Silakan hubungi Admin. Namun, jika statusnya masih Draft/Rejected, Anda bisa menghapusnya sendiri." }
];

const DEFAULT_PANDUAN_STEPS = [
  { judul: "Login / Buat Akun", deskripsi: "Syarat mutlak sebelum mengunggah adalah Anda harus memiliki akun di sistem BEM Poltek Nuklir. Silakan Daftar/Login menggunakan email aktif Anda melalui pojok kanan atas halaman. Setelah login, masuk ke menu \"Karya Tulis Saya\"." },
  { judul: "Persiapan Berkas Utama", deskripsi: "Siapkan naskah karya ilmiah Anda dalam bentuk format PDF (Maksimal 10 MB). Pastikan file tidak dikunci (password protected). Untuk PKL/Skripsi, lembar pengesahan ber-ttd dosen harap disatukan di halaman awal PDF." },
  { judul: "Isi Formulir (Dibantu AI)", deskripsi: "Klik tombol Upload Karya Baru di Dashboard Anda. Isi formulir 4 langkah yang disediakan (Mulai dari Judul, Abstrak, hingga Tim Penulis). Manfaatkan tombol AI Assistant berwarna ungu untuk mempercepat menerjemahkan bahasa Inggris dan merapikan daftar pustaka Anda." },
  { judul: "Simpan Draf / Ajukan Verifikasi", deskripsi: "Di langkah terakhir, Anda harus menyetujui pernyataan integritas dan memilih Hak Akses (Open Access/Embargo). Jika berkas belum lengkap, klik Simpan Draf. Jika sudah yakin, klik tombol biru Ajukan Verifikasi untuk mengirimnya ke meja Admin." },
  { judul: "Cetak Tanda Terima (Pending)", deskripsi: "Selamat! Karya Anda sekarang masuk antrean verifikasi Admin (berstatus Pending). Anda bisa langsung mencetak Resi Bukti Submit dari menu Karya Saya sebagai bukti awal bahwa berkas telah diserahkan ke sistem." },
  { judul: "Dapatkan LoA Resmi", deskripsi: "Jika naskah Anda disetujui, Anda akan mendapat notifikasi Email dan statusnya berubah menjadi Approved. Tombol hijau baru akan muncul di Dashboard Anda untuk mengunduh dokumen Letter of Acceptance (LoA) resmi dengan cap digital QR Code untuk keperluan Yudisium." }
];

const DEFAULT_KEBIJAKAN = {
  terakhirDiperbarui: "Februari 2026",
  sections: [
    {
      judul: "Pendahuluan",
      isi: "Sistem Repository Digital BEM KM Politeknik Teknologi Nuklir Indonesia (Poltek Nuklir - BRIN) berkomitmen tinggi untuk melindungi privasi pengguna dan menghormati Hak Kekayaan Intelektual (HKI) penulis. Kebijakan ini mengikat seluruh pengguna, baik pengunjung publik maupun kontributor karya."
    },
    {
      judul: "Pengelolaan Hak Akses & Visibilitas",
      isi: "Penulis memiliki kendali atas visibilitas karyanya melalui sistem kami. Terdapat tiga skema akses yang diterapkan:\n\n- Open Access: Metadata (Judul, Abstrak) dan dokumen PDF dapat diakses, dibaca, dan diunduh secara bebas oleh publik demi kemajuan ilmu pengetahuan.\n- Internal Campus: Dokumen PDF hanya dapat diakses oleh pihak yang memiliki kredensial (login) aktif sebagai mahasiswa/civitas akademika Poltek Nuklir.\n- Embargo: Dokumen PDF dikunci dan tidak dipublikasikan untuk jangka waktu tertentu (biasanya terkait proses pendaftaran Hak Paten atau publikasi di jurnal berbayar). Metadata tetap terlihat oleh publik."
    },
    {
      judul: "Hak Cipta (Copyright) dan Lisensi",
      isi: "Hak cipta intelektual atas isi karya ilmiah sepenuhnya tetap berada pada Penulis dan/atau Dosen Pembimbing yang bersangkutan. BEM KM Poltek Nuklir tidak mengklaim kepemilikan atas isi karya.\n\nDengan mengunggah karya ke sistem ini, Penulis memberikan lisensi non-eksklusif kepada BEM KM Poltek Nuklir untuk:\n\n- Menyimpan, merawat, dan mem-back up file secara digital.\n- Melakukan alih media/format jika diperlukan demi kelestarian arsip digital.\n- Menampilkannya di internet sesuai dengan batas Visibilitas yang dipilih Penulis."
    },
    {
      judul: "Keamanan dan Data Pribadi Pengguna (Uploader)",
      isi: "Sistem mengumpulkan data pribadi berupa Email dan Nomor WhatsApp dari pengunggah (uploader) untuk keperluan:\n\n- Pengiriman notifikasi otomatis hasil verifikasi (Disetujui/Ditolak).\n- Pengiriman dokumen resmi Letter of Acceptance (LoA).\n- Komunikasi langsung jika terjadi pelanggaran etik atau revisi berat.\n\nKami menjamin bahwa Email dan Nomor WhatsApp tersebut tidak akan dipublikasikan secara terbuka di halaman publik maupun disebarluaskan ke pihak ketiga tanpa izin, kecuali jika diwajibkan oleh hukum."
    },
    {
      judul: "Penggunaan Teknologi Artificial Intelligence (AI)",
      isi: "Sistem ini menggunakan bantuan AI pihak ketiga (melalui integrasi API) murni untuk membantu penulisan (seperti menerjemahkan teks, membuat kata kunci, dan merapikan format pustaka). BEM Poltek Nuklir tidak menggunakan atau melatih (train) isi naskah utuh Anda ke dalam model AI publik."
    },
    {
      judul: "Tanggung Jawab dan Pelanggaran Kode Etik",
      isi: "Penulis bertanggung jawab penuh atas orisinalitas karya yang diunggah. Segala bentuk pelanggaran hukum seperti:\n\n- Plagiarisme atau pencurian karya orang lain.\n- Pemalsuan data penelitian.\n- Pelanggaran hak cipta visual (gambar/tabel) milik pihak ketiga tanpa izin.\n\n...adalah sepenuhnya tanggung jawab pribadi Penulis secara hukum. Jika ditemukan adanya laporan pelanggaran berdasar, BEM KM Poltek Nuklir berhak untuk menghapus (Takedown/Retract) karya tersebut dari sistem secara sepihak dan melaporkannya kepada institusi kampus."
    }
  ]
};

const DEFAULT_KONTAK = {
  email: "bem@polteknuklir.ac.id",
  whatsapp: "6285161924113",
  alamat: "Gedung Student Center, Politeknik Teknologi Nuklir Indonesia.\nJl. Babarsari, Caturtunggal, Depok, Sleman, DIY 55281.",
  jamOperasional: "Senin - Jumat, 08.00 - 16.00"
};

const DOC_REF_PATH = ["halaman", "publikasi_info"];

const TABS = [
  { key: "faq", label: "FAQ Bantuan", icon: HelpCircle },
  { key: "panduan", label: "Panduan Unggah", icon: UploadCloud },
  { key: "kebijakan", label: "Kebijakan Privasi", icon: Shield },
  { key: "kontak", label: "Kontak", icon: Phone }
];

const KelolaPublikasiInfo = () => {
  const navigate = useNavigate();
  const { profil } = useAdmin();
  const isMaster = profil?.role_global === "master";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("faq");
  const [toast, setToast] = useState(null);

  const [faq, setFaq] = useState(DEFAULT_FAQ);
  const [panduanSteps, setPanduanSteps] = useState(DEFAULT_PANDUAN_STEPS);
  const [kebijakan, setKebijakan] = useState(DEFAULT_KEBIJAKAN);
  const [kontak, setKontak] = useState(DEFAULT_KONTAK);

  useEffect(() => {
    const ref = doc(db, ...DOC_REF_PATH);
    const unsub = onSnapshot(
      ref,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFaq(Array.isArray(data.faq) && data.faq.length > 0 ? data.faq : DEFAULT_FAQ);
          setPanduanSteps(Array.isArray(data.panduanSteps) && data.panduanSteps.length > 0 ? data.panduanSteps : DEFAULT_PANDUAN_STEPS);
          setKebijakan(data.kebijakan && Array.isArray(data.kebijakan.sections) ? data.kebijakan : DEFAULT_KEBIJAKAN);
          setKontak(data.kontak ? data.kontak : DEFAULT_KONTAK);
        } else {
          setFaq(DEFAULT_FAQ);
          setPanduanSteps(DEFAULT_PANDUAN_STEPS);
          setKebijakan(DEFAULT_KEBIJAKAN);
          setKontak(DEFAULT_KONTAK);
        }
        setLoading(false);
      },
      (err) => {
        console.error("Gagal memuat halaman/publikasi_info:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const handleSaveAll = useCallback(async () => {
    setSaving(true);
    try {
      const ref = doc(db, ...DOC_REF_PATH);
      await setDoc(
        ref,
        {
          faq,
          panduanSteps,
          kebijakan,
          kontak,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setToast({ message: "Semua perubahan berhasil disimpan!", type: "success" });
    } catch (err) {
      console.error("Gagal menyimpan halaman/publikasi_info:", err);
      setToast({ message: "Gagal menyimpan perubahan. Silakan coba lagi.", type: "error" });
    } finally {
      setSaving(false);
    }
  }, [faq, panduanSteps, kebijakan, kontak]);

  // ---------- FAQ handlers ----------
  const updateFaqItem = (index, field, value) => {
    setFaq((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };
  const addFaqItem = () => {
    setFaq((prev) => [...prev, { pertanyaan: "", jawaban: "" }]);
  };
  const removeFaqItem = (index) => {
    setFaq((prev) => prev.filter((_, i) => i !== index));
  };
  const moveFaqItem = (index, direction) => {
    setFaq((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // ---------- Panduan handlers ----------
  const updatePanduanItem = (index, field, value) => {
    setPanduanSteps((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };
  const addPanduanItem = () => {
    setPanduanSteps((prev) => [...prev, { judul: "", deskripsi: "" }]);
  };
  const removePanduanItem = (index) => {
    setPanduanSteps((prev) => prev.filter((_, i) => i !== index));
  };
  const movePanduanItem = (index, direction) => {
    setPanduanSteps((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // ---------- Kebijakan handlers ----------
  const updateKebijakanField = (field, value) => {
    setKebijakan((prev) => ({ ...prev, [field]: value }));
  };
  const updateKebijakanSection = (index, field, value) => {
    setKebijakan((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    }));
  };
  const addKebijakanSection = () => {
    setKebijakan((prev) => ({ ...prev, sections: [...prev.sections, { judul: "", isi: "" }] }));
  };
  const removeKebijakanSection = (index) => {
    setKebijakan((prev) => ({ ...prev, sections: prev.sections.filter((_, i) => i !== index) }));
  };
  const moveKebijakanSection = (index, direction) => {
    setKebijakan((prev) => {
      const next = [...prev.sections];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, sections: next };
    });
  };

  // ---------- Kontak handlers ----------
  const updateKontakField = (field, value) => {
    setKontak((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <Loader2 className="kpi-spin" size={48} color="#2563eb" />
      </div>
    );
  }

  if (!isMaster) {
    return (
      <div className="kpi-denied-wrapper">
        <style>{`
          .kpi-denied-wrapper { height: calc(100vh - 120px); display: flex; align-items: center; justify-content: center; background: transparent; padding: 20px; }
          .kpi-denied-card { background: white; padding: 40px; border-radius: 20px; text-align: center; max-width: 500px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #fecaca; }
          .kpi-denied-card h2 { color: #0f172a; margin: 16px 0 8px; font-size: 1.5rem; }
          .kpi-denied-card p { color: #64748b; line-height: 1.6; margin-bottom: 24px; font-size: 0.95rem; }
          .kpi-btn-back { background: #0f172a; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; }
          .kpi-btn-back:hover { opacity: 0.8; }
        `}</style>
        <div className="kpi-denied-card">
          <ShieldAlert size={80} color="#ef4444" style={{ margin: "0 auto" }} />
          <h2>Akses Ditolak</h2>
          <p>Hanya Master yang dapat mengelola halaman ini.</p>
          <button className="kpi-btn-back" onClick={() => navigate("/admin")}>
            <ArrowLeft size={18} /> Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="kpi-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <header className="kpi-header">
        <div>
          <h1 className="kpi-title">Kelola Publikasi Info</h1>
          <p className="kpi-subtitle">
            Kelola konten halaman FAQ Bantuan, Panduan Unggah, Kebijakan Privasi, dan Kontak yang tayang di halaman publik.
          </p>
        </div>
        <button className="kpi-btn kpi-btn-primary" onClick={handleSaveAll} disabled={saving}>
          {saving ? <Loader2 size={16} className="kpi-spin" /> : <Save size={16} />}
          {saving ? "Menyimpan..." : "Simpan Semua Perubahan"}
        </button>
      </header>

      <div className="kpi-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              className={`kpi-tab-btn ${activeTab === tab.key ? "active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
              type="button"
            >
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* ============================= TAB FAQ ============================= */}
      {activeTab === "faq" && (
        <div className="kpi-card">
          <div className="kpi-card-head">
            <h3 className="kpi-card-title">FAQ Bantuan ({faq.length} item)</h3>
            <button className="kpi-btn kpi-btn-secondary" onClick={addFaqItem} type="button">
              <Plus size={16} /> Tambah FAQ
            </button>
          </div>

          {faq.length === 0 ? (
            <div className="kpi-empty"><HelpCircle size={40} /><p>Belum ada item FAQ.</p></div>
          ) : (
            <div className="kpi-item-list">
              {faq.map((item, index) => (
                <div className="kpi-item-card" key={index}>
                  <div className="kpi-item-toolbar">
                    <span className="kpi-item-index">#{index + 1}</span>
                    <div className="kpi-item-actions">
                      <button type="button" className="kpi-icon-btn" onClick={() => moveFaqItem(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn" onClick={() => moveFaqItem(index, 1)} disabled={index === faq.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn danger" onClick={() => removeFaqItem(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Pertanyaan</label>
                    <input
                      type="text"
                      className="kpi-input"
                      value={item.pertanyaan}
                      onChange={(e) => updateFaqItem(index, "pertanyaan", e.target.value)}
                      placeholder="Tulis pertanyaan..."
                    />
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Jawaban</label>
                    <textarea
                      className="kpi-input"
                      rows={4}
                      value={item.jawaban}
                      onChange={(e) => updateFaqItem(index, "jawaban", e.target.value)}
                      placeholder="Tulis jawaban..."
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================== TAB PANDUAN ============================ */}
      {activeTab === "panduan" && (
        <div className="kpi-card">
          <div className="kpi-card-head">
            <h3 className="kpi-card-title">Langkah Panduan Unggah ({panduanSteps.length} langkah)</h3>
            <button className="kpi-btn kpi-btn-secondary" onClick={addPanduanItem} type="button">
              <Plus size={16} /> Tambah Langkah
            </button>
          </div>

          {panduanSteps.length === 0 ? (
            <div className="kpi-empty"><UploadCloud size={40} /><p>Belum ada langkah panduan.</p></div>
          ) : (
            <div className="kpi-item-list">
              {panduanSteps.map((item, index) => (
                <div className="kpi-item-card" key={index}>
                  <div className="kpi-item-toolbar">
                    <span className="kpi-item-index">Langkah {index + 1}</span>
                    <div className="kpi-item-actions">
                      <button type="button" className="kpi-icon-btn" onClick={() => movePanduanItem(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn" onClick={() => movePanduanItem(index, 1)} disabled={index === panduanSteps.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn danger" onClick={() => removePanduanItem(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Judul Langkah</label>
                    <input
                      type="text"
                      className="kpi-input"
                      value={item.judul}
                      onChange={(e) => updatePanduanItem(index, "judul", e.target.value)}
                      placeholder="Judul langkah..."
                    />
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Deskripsi</label>
                    <textarea
                      className="kpi-input"
                      rows={4}
                      value={item.deskripsi}
                      onChange={(e) => updatePanduanItem(index, "deskripsi", e.target.value)}
                      placeholder="Deskripsi langkah..."
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================= TAB KEBIJAKAN =========================== */}
      {activeTab === "kebijakan" && (
        <div className="kpi-card">
          <div className="kpi-card-head">
            <h3 className="kpi-card-title">Kebijakan Privasi</h3>
          </div>

          <div className="kpi-form-group" style={{ maxWidth: 320 }}>
            <label className="kpi-label">Terakhir Diperbarui</label>
            <input
              type="text"
              className="kpi-input"
              value={kebijakan.terakhirDiperbarui || ""}
              onChange={(e) => updateKebijakanField("terakhirDiperbarui", e.target.value)}
              placeholder="contoh: Februari 2026"
            />
          </div>

          <div className="kpi-card-head" style={{ marginTop: 24 }}>
            <h4 className="kpi-card-subtitle">Bagian / Section ({kebijakan.sections.length})</h4>
            <button className="kpi-btn kpi-btn-secondary" onClick={addKebijakanSection} type="button">
              <Plus size={16} /> Tambah Section
            </button>
          </div>

          {kebijakan.sections.length === 0 ? (
            <div className="kpi-empty"><Shield size={40} /><p>Belum ada section kebijakan.</p></div>
          ) : (
            <div className="kpi-item-list">
              {kebijakan.sections.map((section, index) => (
                <div className="kpi-item-card" key={index}>
                  <div className="kpi-item-toolbar">
                    <span className="kpi-item-index">{index + 1}.</span>
                    <div className="kpi-item-actions">
                      <button type="button" className="kpi-icon-btn" onClick={() => moveKebijakanSection(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn" onClick={() => moveKebijakanSection(index, 1)} disabled={index === kebijakan.sections.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button type="button" className="kpi-icon-btn danger" onClick={() => removeKebijakanSection(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Judul Section</label>
                    <input
                      type="text"
                      className="kpi-input"
                      value={section.judul}
                      onChange={(e) => updateKebijakanSection(index, "judul", e.target.value)}
                      placeholder="Judul section..."
                    />
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">
                      Isi (paragraf dipisah baris kosong; baris diawali "- " jadi bullet list)
                    </label>
                    <textarea
                      className="kpi-input kpi-textarea-lg"
                      rows={8}
                      value={section.isi}
                      onChange={(e) => updateKebijakanSection(index, "isi", e.target.value)}
                      placeholder={"Paragraf pertama...\n\nParagraf kedua...\n- poin bullet pertama\n- poin bullet kedua"}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================== TAB KONTAK ============================ */}
      {activeTab === "kontak" && (
        <div className="kpi-card">
          <div className="kpi-card-head">
            <h3 className="kpi-card-title">Informasi Kontak</h3>
          </div>

          <div className="kpi-form-group">
            <label className="kpi-label">Email</label>
            <input
              type="email"
              className="kpi-input"
              value={kontak.email || ""}
              onChange={(e) => updateKontakField("email", e.target.value)}
              placeholder="bem@polteknuklir.ac.id"
            />
          </div>

          <div className="kpi-form-group">
            <label className="kpi-label">Nomor WhatsApp (angka saja, contoh: 6285161924113)</label>
            <input
              type="text"
              className="kpi-input"
              value={kontak.whatsapp || ""}
              onChange={(e) => updateKontakField("whatsapp", e.target.value)}
              placeholder="6285161924113"
            />
          </div>

          <div className="kpi-form-group">
            <label className="kpi-label">Alamat</label>
            <textarea
              className="kpi-input"
              rows={3}
              value={kontak.alamat || ""}
              onChange={(e) => updateKontakField("alamat", e.target.value)}
              placeholder="Alamat lengkap..."
            />
          </div>

          <div className="kpi-form-group" style={{ maxWidth: 400 }}>
            <label className="kpi-label">Jam Operasional</label>
            <input
              type="text"
              className="kpi-input"
              value={kontak.jamOperasional || ""}
              onChange={(e) => updateKontakField("jamOperasional", e.target.value)}
              placeholder="Senin - Jumat, 08.00 - 16.00"
            />
          </div>
        </div>
      )}

      <div className="kpi-bottom-save">
        <button className="kpi-btn kpi-btn-primary kpi-btn-full" onClick={handleSaveAll} disabled={saving}>
          {saving ? <Loader2 size={16} className="kpi-spin" /> : <Save size={16} />}
          {saving ? "Menyimpan..." : "Simpan Semua Perubahan"}
        </button>
      </div>

      <style>{CSS_STYLES}</style>
    </div>
  );
};

const CSS_STYLES = `
    .kpi-page { font-family: 'Inter', sans-serif; background-color: #f8fafc; min-height: 100vh; padding: 32px; color: #0f172a; }
    .kpi-page * { box-sizing: border-box; }

    .kpi-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .kpi-title { color: #1e293b; font-size: 1.8rem; font-weight: 800; margin: 0; }
    .kpi-subtitle { color: #64748b; font-size: 1rem; margin: 4px 0 0 0; max-width: 640px; }

    .kpi-tabs { display: flex; gap: 8px; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px; -webkit-overflow-scrolling: touch; }
    .kpi-tab-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 10px; border: 1px solid #e2e8f0; background: white; color: #475569; font-weight: 600; font-size: 0.9rem; cursor: pointer; white-space: nowrap; transition: 0.2s; flex-shrink: 0; }
    .kpi-tab-btn:hover { border-color: #cbd5e1; background: #f8fafc; }
    .kpi-tab-btn.active { background: #2563eb; border-color: #2563eb; color: white; }

    .kpi-card { background-color: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); margin-bottom: 24px; }
    .kpi-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    .kpi-card-title { margin: 0; color: #1e293b; font-size: 1.25rem; font-weight: 700; }
    .kpi-card-subtitle { margin: 0; color: #1e293b; font-size: 1.05rem; font-weight: 700; }

    .kpi-input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.95rem; transition: 0.2s; font-family: inherit; background: white; color: #0f172a; }
    .kpi-input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
    .kpi-textarea-lg { font-family: 'Inter', monospace, sans-serif; line-height: 1.6; }

    .kpi-label { display: block; margin-bottom: 8px; font-size: 0.85rem; color: #475569; font-weight: 700; }
    .kpi-form-group { width: 100%; margin-bottom: 16px; }

    .kpi-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; text-decoration: none; border: 1px solid transparent; transition: all 0.2s; }
    .kpi-btn-primary { background-color: #2563eb; color: white; } .kpi-btn-primary:hover:not(:disabled) { background-color: #1d4ed8; }
    .kpi-btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
    .kpi-btn-secondary { background-color: white; color: #475569; border-color: #cbd5e1; } .kpi-btn-secondary:hover { background-color: #f1f5f9; color: #0f172a; }
    .kpi-btn-full { width: 100%; }

    .kpi-item-list { display: flex; flex-direction: column; gap: 16px; }
    .kpi-item-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .kpi-item-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .kpi-item-index { font-weight: 700; color: #2563eb; font-size: 0.9rem; }
    .kpi-item-actions { display: flex; gap: 6px; }

    .kpi-icon-btn { padding: 6px; border-radius: 8px; border: 1px solid #e2e8f0; background-color: white; color: #475569; cursor: pointer; transition: 0.2s; display: flex; align-items: center; justify-content: center; }
    .kpi-icon-btn:hover:not(:disabled) { background-color: #e2e8f0; color: #0f172a; }
    .kpi-icon-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .kpi-icon-btn.danger { background: #fef2f2; color: #ef4444; border-color: #fecaca; }
    .kpi-icon-btn.danger:hover { background-color: #fee2e2; color: #dc2626; }

    .kpi-empty { text-align: center; padding: 48px 20px; background-color: #f8fafc; border-radius: 12px; border: 2px dashed #cbd5e1; color: #64748b; }
    .kpi-empty svg { color: #94a3b8; margin-bottom: 12px; }

    .kpi-bottom-save { margin-top: 8px; margin-bottom: 32px; }

    .kpi-toast { position: fixed; top: 20px; right: 20px; background-color: #1e293b; color: white; padding: 12px 24px; border-radius: 8px; z-index: 9999; animation: kpi-slide-down 0.3s ease; font-weight: 600; }
    .kpi-toast.error { background-color: #dc2626; }
    .kpi-toast.success { background-color: #16a34a; }

    .kpi-spin { animation: kpi-spin-anim 1s linear infinite; }
    @keyframes kpi-spin-anim { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes kpi-slide-down { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

    @media (max-width: 768px) {
        .kpi-page { padding: 16px; }
        .kpi-header { flex-direction: column; align-items: stretch; }
        .kpi-header .kpi-btn { width: 100%; }
        .kpi-card { padding: 16px; }
        .kpi-item-actions { gap: 4px; }
    }
`;

export default KelolaPublikasiInfo;
