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
import InlineCss from '../../components/common/InlineCss';
import { CSS_STYLES, INLINE_CSS_1 } from './KelolaPublikasiInfo.styles';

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
        <InlineCss css={INLINE_CSS_1} />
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
                      <button aria-label="Naikkan urutan" type="button" className="kpi-icon-btn" onClick={() => moveFaqItem(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button aria-label="Turunkan urutan" type="button" className="kpi-icon-btn" onClick={() => moveFaqItem(index, 1)} disabled={index === faq.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button aria-label="Hapus" type="button" className="kpi-icon-btn danger" onClick={() => removeFaqItem(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Pertanyaan</label>
                    <input maxLength={300}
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
                      <button aria-label="Naikkan urutan" type="button" className="kpi-icon-btn" onClick={() => movePanduanItem(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button aria-label="Turunkan urutan" type="button" className="kpi-icon-btn" onClick={() => movePanduanItem(index, 1)} disabled={index === panduanSteps.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button aria-label="Hapus" type="button" className="kpi-icon-btn danger" onClick={() => removePanduanItem(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Judul Langkah</label>
                    <input maxLength={300}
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
            <input maxLength={300}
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
                      <button aria-label="Naikkan urutan" type="button" className="kpi-icon-btn" onClick={() => moveKebijakanSection(index, -1)} disabled={index === 0} title="Naikkan urutan">
                        <ChevronUp size={16} />
                      </button>
                      <button aria-label="Turunkan urutan" type="button" className="kpi-icon-btn" onClick={() => moveKebijakanSection(index, 1)} disabled={index === kebijakan.sections.length - 1} title="Turunkan urutan">
                        <ChevronDown size={16} />
                      </button>
                      <button aria-label="Hapus" type="button" className="kpi-icon-btn danger" onClick={() => removeKebijakanSection(index)} title="Hapus">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="kpi-form-group">
                    <label className="kpi-label">Judul Section</label>
                    <input maxLength={300}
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
            <input maxLength={254}
              type="email"
              className="kpi-input"
              value={kontak.email || ""}
              onChange={(e) => updateKontakField("email", e.target.value)}
              placeholder="bem@polteknuklir.ac.id"
            />
          </div>

          <div className="kpi-form-group">
            <label className="kpi-label">Nomor WhatsApp (angka saja, contoh: 6285161924113)</label>
            <input maxLength={300}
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
            <input maxLength={300}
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

      <InlineCss css={CSS_STYLES} />
    </div>
  );
};


export default KelolaPublikasiInfo;
