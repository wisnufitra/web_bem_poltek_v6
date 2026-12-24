/**
 * Membuat Google Form "Evaluasi Website BEM Poltek Nuklir" secara otomatis.
 *
 * CARA PAKAI
 * 1. Buka https://script.google.com -> "Proyek baru".
 * 2. Hapus isi Code.gs, tempel seluruh isi berkas ini.
 * 3. Pilih fungsi `buatFormEvaluasi` di menu atas -> klik Jalankan (Run).
 * 4. Setujui izin akses (Forms, Drive, Spreadsheet) dengan akun Google yang akan menjadi pemilik formulir.
 *    Bila muncul "Google belum memverifikasi aplikasi ini": Lanjutan -> Buka proyek (tidak aman). Ini skrip Anda sendiri.
 * 5. Buka Lihat -> Log eksekusi: di sana tertera tautan SUNTING, tautan BAGIKAN, dan tautan lembar jawaban.
 *
 * Formulir tidak meminta login/email (anonim) supaya responden jujur. Hanya pertanyaan kontak yang opsional.
 * Setelah dibuat, semua pertanyaan tetap bisa diubah di editor Google Form.
 */

var SITUS = 'https://bem-poltek.web.app';

function buatFormEvaluasi() {
  var form = FormApp.create('Evaluasi & Masukan Website BEM Poltek Nuklir');
  form.setDescription(
    'Website BEM Poltek Nuklir (' + SITUS + ') kini berusia 2 tahun. Kami ingin meningkatkan kinerja dan layanannya agar ' +
    'sesuai dengan kebutuhan, harapan, dan keandalan yang Anda perlukan sebagai mahasiswa dan sivitas Politeknik Teknologi Nuklir Indonesia.\n\n' +
    'Penilaian, saran, masukan, dan kritik Anda sangat berarti. Mengisi formulir ini sekitar 5-8 menit.\n\n' +
    'Privasi: formulir ini tidak meminta alamat email atau akun. Nama dan kontak bersifat opsional dan hanya dipakai bila Anda ' +
    'bersedia dihubungi untuk tindak lanjut. Hasilnya dipakai untuk perbaikan layanan dan dilaporkan secara agregat.'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false); // tidak memaksa login Google
  form.setProgressBar(true);
  form.setShowLinkToRespondAgain(false);
  form.setConfirmationMessage('Terima kasih! Masukan Anda sudah kami terima dan akan menjadi bahan perbaikan website BEM.');

  var SKALA = ['1 - Sangat kurang', '2 - Kurang', '3 - Cukup', '4 - Baik', '5 - Sangat baik'];

  // ===== Bagian 1: profil =====
  form.addSectionHeaderItem().setTitle('Bagian 1 - Tentang Anda')
    .setHelpText('Dipakai hanya untuk melihat kebutuhan tiap kelompok pengguna.');

  form.addMultipleChoiceItem().setTitle('Anda adalah...').setRequired(true)
    .setChoiceValues(['Mahasiswa aktif', 'Alumni', 'Dosen / pengajar', 'Tenaga kependidikan / staf', 'Pengurus BEM / ormawa / UKM', 'Calon mahasiswa / pengunjung umum'])
    .showOtherOption(true);

  form.addTextItem().setTitle('Program studi / unit kerja (opsional)');

  form.addMultipleChoiceItem().setTitle('Angkatan (khusus mahasiswa / alumni)')
    .setChoiceValues(['2025 atau lebih baru', '2024', '2023', '2022', '2021', '2020 atau lebih lama', 'Bukan mahasiswa / alumni']);

  form.addMultipleChoiceItem().setTitle('Seberapa sering Anda membuka website BEM?').setRequired(true)
    .setChoiceValues(['Hampir setiap hari', 'Beberapa kali seminggu', 'Beberapa kali sebulan', 'Jarang (beberapa kali setahun)', 'Baru pertama kali']);

  form.addCheckboxItem().setTitle('Perangkat yang biasa Anda pakai untuk membuka website').setRequired(true)
    .setChoiceValues(['Ponsel (HP)', 'Laptop / komputer', 'Tablet'])
    .showOtherOption(true);

  form.addCheckboxItem().setTitle('Fitur / halaman yang pernah Anda gunakan').setRequired(true)
    .setChoiceValues([
      'Berita & pengumuman', 'Dokumen & unduhan', 'Layanan berkas / pengajuan surat', 'Peminjaman ruang / aset Sekretariat',
      'Publikasi & repositori karya ilmiah', 'Direktori & profil organisasi', 'E-voting / bilik suara / Cara Memilih',
      'Profil & struktur BEM', 'Akun (daftar, login, verifikasi email)', 'Versi bahasa Inggris'
    ])
    .showOtherOption(true);

  // ===== Bagian 2: penilaian umum =====
  form.addPageBreakItem().setTitle('Bagian 2 - Penilaian umum')
    .setHelpText('Beri nilai 1 (sangat kurang) sampai 5 (sangat baik).');

  form.addGridItem().setTitle('Bagaimana penilaian Anda terhadap website BEM saat ini?').setRequired(true)
    .setRows([
      'Tampilan & desain', 'Kemudahan menemukan informasi / navigasi', 'Kecepatan membuka halaman',
      'Tampilan di ponsel', 'Kelengkapan informasi', 'Keakuratan & kebaruan informasi',
      'Kejelasan bahasa & petunjuk', 'Rasa aman dan terjaganya data pribadi', 'Keandalan (jarang error / gangguan)'
    ])
    .setColumns(SKALA);

  form.addScaleItem().setTitle('Seberapa besar kemungkinan Anda merekomendasikan website BEM kepada teman atau kolega?').setRequired(true)
    .setBounds(0, 10).setLabels('Tidak mungkin', 'Sangat mungkin');

  // ===== Bagian 3: per fitur =====
  form.addPageBreakItem().setTitle('Bagian 3 - Penilaian per fitur')
    .setHelpText('Isi hanya fitur yang pernah Anda pakai. Pilih "Belum pernah" untuk yang belum.');

  form.addGridItem().setTitle('Seberapa membantu fitur berikut bagi Anda?')
    .setRows([
      'Berita & pengumuman', 'Dokumen & unduhan', 'Layanan berkas / pengajuan surat', 'Peminjaman ruang / aset',
      'Publikasi & repositori karya', 'Direktori & profil organisasi', 'E-voting / bilik suara',
      'Pendaftaran & login akun', 'Versi bahasa Inggris'
    ])
    .setColumns(SKALA.concat(['Belum pernah']));

  form.addParagraphTextItem().setTitle('Kendala yang pernah Anda alami (error, halaman tidak terbuka, bingung langkahnya, dll.)')
    .setHelpText('Sebutkan halamannya dan apa yang terjadi, jika ingat. Contoh: "Saat mengunggah berkas di Layanan, tombol kirim tidak merespons."');

  // ===== Bagian 4: kebutuhan & saran =====
  form.addPageBreakItem().setTitle('Bagian 4 - Kebutuhan, saran, dan kritik');

  form.addParagraphTextItem().setTitle('Apa hal yang paling Anda sukai dari website BEM?');
  form.addParagraphTextItem().setTitle('Apa yang paling perlu diperbaiki?').setRequired(true);
  form.addCheckboxItem().setTitle('Fitur / layanan yang Anda inginkan ada di website BEM')
    .setChoiceValues([
      'Notifikasi (email / aplikasi) untuk pengumuman & status pengajuan', 'Pelacakan status pengajuan yang lebih rinci',
      'Kalender kegiatan kampus & ormawa', 'Aspirasi / pengaduan mahasiswa online', 'Forum tanya-jawab / FAQ',
      'Pendaftaran kegiatan, beasiswa, atau lomba', 'Informasi beasiswa & karier / magang', 'Tampil sebagai aplikasi di ponsel (PWA)',
      'Mode gelap', 'Peningkatan keamanan akun (mis. verifikasi dua langkah)', 'Dokumentasi / galeri kegiatan',
      'Integrasi dengan sistem akademik kampus'
    ])
    .showOtherOption(true);
  form.addParagraphTextItem().setTitle('Ide atau harapan lain untuk website BEM ke depan');
  form.addParagraphTextItem().setTitle('Kritik yang ingin Anda sampaikan')
    .setHelpText('Boleh apa adanya. Kritik yang jujur sangat membantu kami.');

  // ===== Bagian 5: kontak opsional =====
  form.addPageBreakItem().setTitle('Bagian 5 - Tindak lanjut (opsional)');
  form.addMultipleChoiceItem().setTitle('Bersediakah Anda dihubungi untuk wawancara singkat / uji coba fitur baru?')
    .setChoiceValues(['Bersedia', 'Tidak bersedia']);
  form.addTextItem().setTitle('Nama dan kontak (email / WhatsApp), jika bersedia dihubungi')
    .setHelpText('Boleh dikosongkan agar tetap anonim.');

  // ===== Lembar jawaban =====
  var ss = SpreadsheetApp.create('Jawaban - Evaluasi Website BEM Poltek Nuklir');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('TAUTAN SUNTING  : ' + form.getEditUrl());
  Logger.log('TAUTAN BAGIKAN  : ' + form.getPublishedUrl());
  Logger.log('LEMBAR JAWABAN  : ' + ss.getUrl());
}
