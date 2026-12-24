import { verifierRolesFor, canAccessBerkas, isBerkasMaster } from './berkasRoles';

const admin = (...assignments) => ({ role_global: 'admin', assignments });

describe('berkasRoles', () => {
  test('Master selalu boleh mengakses', () => {
    expect(isBerkasMaster({ role_global: 'master' })).toBe(true);
    expect(canAccessBerkas({ role_global: 'master' })).toBe(true);
  });
  test('Sekjen / Dagri / Keuangan BEM Pusat', () => {
    expect([...verifierRolesFor(admin({ entity_id: 'bem_pusat', division: 'Sekretariat Jenderal', position: 'Staf' }))]).toEqual(['sekjend']);
    expect([...verifierRolesFor(admin({ entity_id: 'bem_pusat', division: 'Kementerian Dalam Negeri', position: 'Menteri' }))]).toEqual(['kemendagri']);
    expect([...verifierRolesFor(admin({ entity_id: 'bem_pusat', division: 'Inti', position: 'Bendahara Umum' }))]).toEqual(['kemenkeu']);
  });
  test('Banggar hanya di DPM Pusat', () => {
    expect([...verifierRolesFor(admin({ entity_id: 'dpm_pusat', division: 'Badan Anggaran', position: 'Anggota' }))]).toEqual(['banggar']);
    expect(canAccessBerkas(admin({ entity_id: 'hima_elins', division: 'Badan Anggaran', position: 'Anggota' }))).toBe(false);
  });
  test('divisi bernama sama di HIMA/UKM TIDAK memberi akses', () => {
    expect(canAccessBerkas(admin({ entity_id: 'hima_elins', division: 'Dalam Negeri', position: 'Ketua' }))).toBe(false);
    expect(canAccessBerkas(admin({ entity_id: 'ukm_seni', division: 'Keuangan', position: 'Bendahara' }))).toBe(false);
  });
  test('multi jabatan mengumpulkan semua peran', () => {
    const r = verifierRolesFor(admin({ entity_id: 'bem_pusat', division: 'Keuangan', position: 'Staf' }, { entity_id: 'dpm_pusat', division: 'Pimpinan', position: 'Wakil' }));
    expect([...r].sort()).toEqual(['banggar', 'kemenkeu']);
  });
  test('cadangan kolom lama kementerian', () => {
    expect([...verifierRolesFor({ role: 'admin', kementerian: 'Kementerian Keuangan' })]).toEqual(['kemenkeu']);
  });
  test('profil kosong / mahasiswa biasa / assignment null tidak error dan tidak diberi akses', () => {
    expect(canAccessBerkas(null)).toBe(false);
    expect(canAccessBerkas(undefined)).toBe(false);
    expect(canAccessBerkas({ role_global: 'mahasiswa' })).toBe(false);
    expect(canAccessBerkas({ role_global: 'admin', assignments: [null, undefined] })).toBe(false);
  });
});
