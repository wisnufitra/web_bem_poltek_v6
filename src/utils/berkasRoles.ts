// Siapa yang boleh memverifikasi pengajuan SI-BERKAS (/admin/berkas). Dipakai AdminLayout (menu) dan AdminBerkas (halaman).
// Harus sejalan dengan firestore.rules koleksi `submissions` (update/list = Master, admin BEM Pusat, admin DPM Pusat).
// Empat peran verifikator: Sekjen, Kemendagri, Kemenkeu (semuanya di BEM Pusat) dan Banggar (di DPM Pusat).

export type VerifierRole = 'sekjend' | 'kemendagri' | 'kemenkeu' | 'banggar';

export const VERIFIER_LABELS: Record<VerifierRole, string> = {
  sekjend: 'Sekretaris Jenderal',
  kemendagri: 'Kementerian Dalam Negeri',
  kemenkeu: 'Kementerian Keuangan',
  banggar: 'Badan Anggaran DPM',
};

// Kolom `kementerian` (bentuk lama, sebelum penugasan lewat `assignments`) masih dibaca sebagai cadangan.
const LEGACY_KEMENTERIAN: Record<string, VerifierRole> = {
  'Sekretariat Jenderal': 'sekjend',
  'Kementerian Dalam Negeri': 'kemendagri',
  'Kementerian Keuangan': 'kemenkeu',
  'Banggar DPM': 'banggar',
};

type Profil = {
  role?: string;
  role_global?: string;
  kementerian?: string;
  assignments?: Array<{ entity_id?: string; division?: string; position?: string } | null>;
} | null | undefined;

export const isBerkasMaster = (profil: Profil): boolean => !!profil && (profil.role_global === 'master' || profil.role === 'master');

export function verifierRolesFor(profil: Profil): Set<VerifierRole> {
  const roles = new Set<VerifierRole>();
  if (!profil) return roles;
  if (profil.kementerian && LEGACY_KEMENTERIAN[profil.kementerian]) roles.add(LEGACY_KEMENTERIAN[profil.kementerian]);
  const assignments = Array.isArray(profil.assignments) ? profil.assignments : [];
  assignments.forEach((a) => {
    if (!a) return;
    const div = (a.division || '').toLowerCase();
    const pos = (a.position || '').toLowerCase();
    if (a.entity_id === 'bem_pusat') {
      if (div.includes('sekretaris') || div.includes('jendral') || div.includes('sekjen') || div.includes('sekretariat') || pos.includes('sekretaris') || pos.includes('sekjen')) roles.add('sekjend');
      if (div.includes('dalam negeri') || div.includes('dagri')) roles.add('kemendagri');
      if (div.includes('keuangan') || div.includes('bendahara') || pos.includes('bendahara')) roles.add('kemenkeu');
    }
    if (a.entity_id === 'dpm_pusat' && (div.includes('anggaran') || div.includes('banggar') || div.includes('inti') || div.includes('pimpinan') || pos.includes('inti') || pos.includes('pimpinan'))) {
      roles.add('banggar');
    }
  });
  return roles;
}

/** Boleh membuka halaman verifikasi berkas (melihat daftar dan, bila punya peran, bertindak). */
export const canAccessBerkas = (profil: Profil): boolean => isBerkasMaster(profil) || verifierRolesFor(profil).size > 0;
