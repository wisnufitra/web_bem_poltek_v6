// Pengaman peran sistem di Manajemen Pengguna.
//
// Memberi/mencabut JABATAN organisasi (assignments) menulis role_global ('admin'/'mahasiswa'). Untuk akun yang perannya adalah
// peran SISTEM, itu berbahaya: Master yang diberi jabatan turun jadi 'admin' (kehilangan kendali penuh), dan KPU ('panitia')
// kehilangan hak mengelola event pemilihan (firestore.rules: isPanitia/isPanitiaForEvent bergantung pada role_global 'panitia').
// Delegasi KPU sendiri (assignments 'panitia_voting' + panitiaVotingEventIds) diatur lewat menu Master E-Voting.

export const PROTECTED_ROLES: readonly string[] = ['master', 'panitia'];

export const isProtectedRole = (role?: string | null): boolean => !!role && PROTECTED_ROLES.includes(role);

/** Jabatan KPU (entity_id 'panitia_voting') tidak boleh dicabut dari Manajemen Pengguna. */
export const isKpuAssignment = (assignment?: { entity_id?: string } | null): boolean =>
  !!assignment && assignment.entity_id === 'panitia_voting';

/**
 * role_global sesudah satu jabatan dicabut. Master/KPU dipertahankan; yang lain: tanpa jabatan tersisa -> 'mahasiswa',
 * masih ada jabatan -> 'admin'.
 */
export const roleAfterRemoval = (currentRole: string | undefined | null, remainingAssignments: number): string => {
  if (isProtectedRole(currentRole)) return currentRole as string;
  return remainingAssignments === 0 ? 'mahasiswa' : 'admin';
};
