// Penanda bagian halaman Profil Organisasi: id anchor, urutan, dan kunci kamus label navigasi / tingkat prestasi.
export const SECTION_IDS = {
    tentang: 'po-tentang', visi: 'po-visi', program: 'po-program', prestasi: 'po-prestasi',
    daftar: 'po-daftar', struktur: 'po-struktur', galeri: 'po-galeri', kontak: 'po-kontak',
};

// Urutan tampil (juga urutan di bilah anchor).
export const SECTION_ORDER = ['tentang', 'visi', 'program', 'prestasi', 'daftar', 'struktur', 'galeri', 'kontak'];

export const NAV_LABEL_KEYS = {
    tentang: 'directory.nav.about', visi: 'directory.nav.vision', program: 'directory.nav.programs', prestasi: 'directory.nav.achievements',
    daftar: 'directory.nav.join', struktur: 'directory.nav.structure', galeri: 'directory.nav.gallery', kontak: 'directory.nav.contact',
};

// Tingkat prestasi (nilai di data berbahasa Indonesia, lihat PRESTASI_TINGKAT di utils/orgProfile.ts).
export const LEVEL_KEYS = {
    Kampus: 'directory.level.Kampus', Daerah: 'directory.level.Daerah', Nasional: 'directory.level.Nasional', Internasional: 'directory.level.Internasional',
};
