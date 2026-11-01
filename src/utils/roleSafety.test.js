import { PROTECTED_ROLES, isProtectedRole, isKpuAssignment, roleAfterRemoval } from './roleSafety';

describe('roleSafety: peran sistem tidak boleh ditimpa jabatan organisasi', () => {
  test('Master dan KPU (panitia) dilindungi; peran lain tidak', () => {
    expect(PROTECTED_ROLES).toEqual(['master', 'panitia']);
    expect(isProtectedRole('master')).toBe(true);
    expect(isProtectedRole('panitia')).toBe(true);
    ['admin', 'mahasiswa', 'peserta_poster', '', undefined, null].forEach((r) => expect(isProtectedRole(r)).toBe(false));
  });

  test('pencabutan jabatan: Master/KPU tetap, mahasiswa/admin dihitung dari sisa jabatan', () => {
    expect(roleAfterRemoval('master', 0)).toBe('master');
    expect(roleAfterRemoval('master', 2)).toBe('master');
    expect(roleAfterRemoval('panitia', 0)).toBe('panitia');
    expect(roleAfterRemoval('panitia', 1)).toBe('panitia');
    expect(roleAfterRemoval('admin', 0)).toBe('mahasiswa');
    expect(roleAfterRemoval('admin', 1)).toBe('admin');
    expect(roleAfterRemoval('mahasiswa', 1)).toBe('admin');
    expect(roleAfterRemoval(undefined, 0)).toBe('mahasiswa');
  });

  test('jabatan KPU dikenali dari entity_id panitia_voting', () => {
    expect(isKpuAssignment({ entity_id: 'panitia_voting' })).toBe(true);
    expect(isKpuAssignment({ entity_id: 'bem_pusat' })).toBe(false);
    expect(isKpuAssignment(undefined)).toBe(false);
    expect(isKpuAssignment(null)).toBe(false);
  });

  test('pemberian jabatan massal: yang dilewati hanya Master/KPU (urutan dan jumlah terjaga)', () => {
    const users = [
      { id: 'a', role_global: 'mahasiswa' },
      { id: 'm', role_global: 'master' },
      { id: 'b', role_global: 'admin' },
      { id: 'k', role_global: 'panitia' },
      { id: 'c' },
    ];
    expect(users.filter((u) => !isProtectedRole(u.role_global)).map((u) => u.id)).toEqual(['a', 'b', 'c']);
    expect(users.filter((u) => isProtectedRole(u.role_global)).map((u) => u.id)).toEqual(['m', 'k']);
  });
});
