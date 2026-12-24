import { tingkatPosisi, isPimpinan, bolehMengajukan, slotInternal, peranEksternal, penugasanAktif, pisahPenugasan, rencanaPergantianPeriode, gabungRiwayat } from './jabatan';

const a = (entity_id, division, position, period) => ({ entity_id, division, position, period });

describe('tingkatPosisi (data nyata Master)', () => {
  test.each([
    ['Ketua', 'ketua'], ['Presiden Mahasiswa', 'ketua'], ['Ketua DPM', 'ketua'],
    ['Wakil Ketua', 'wakil'], ['Wakil Presiden Mahasiswa', 'wakil'], ['Wakil Ketua DPM', 'wakil'],
    ['Ketua Divisi', 'kepala'], ['Kepala Divisi', 'kepala'], ['Menteri', 'kepala'], ['Wakil Menteri', 'kepala'], ['Koordinator', 'kepala'],
    ['Sekretaris I', 'sekretaris'], ['Sekretaris Umum', 'sekretaris'], ['Sekretaris Jendral', 'sekretaris'], ['Sekretaris ', 'sekretaris'],
    ['Bendahara', 'bendahara'], ['Bendahara II', 'bendahara'], ['Bendahara Umum', 'bendahara'], ['Bedahara', 'bendahara'],
    ['Anggota', 'anggota'], ['Anggota Divisi', 'anggota'], ['Anggota Kementrian', 'anggota'], ['Tenaga Ahli', 'anggota'], ['', 'anggota'], [undefined, 'anggota'],
  ])('%s -> %s', (pos, hasil) => expect(tingkatPosisi(pos)).toBe(hasil));
});

describe('pimpinan dan hak mengajukan', () => {
  test('Ketua/Wakil pimpinan; Ketua Divisi bukan', () => {
    expect(isPimpinan(a('hima_tkn', 'Pengurus Harian', 'Ketua'))).toBe(true);
    expect(isPimpinan(a('bem_pusat', 'Pengurus Harian (PH)', 'Wakil Presiden Mahasiswa'))).toBe(true);
    expect(isPimpinan(a('hima_tkn', 'Divisi Internal', 'Ketua Divisi'))).toBe(false);
  });
  test('anggota tidak boleh mengajukan, selain itu boleh', () => {
    expect(bolehMengajukan(a('hima_tkn', 'Divisi Internal', 'Anggota Divisi'))).toBe(false);
    expect(bolehMengajukan(a('hima_tkn', 'Divisi Internal', 'Ketua Divisi'))).toBe(true);
    expect(bolehMengajukan(a('ukm_pmk', 'Pengurus Harian', 'Bedahara'))).toBe(true);
    expect(bolehMengajukan({ entity_id: 'panitia_voting', position: 'Ketua' })).toBe(false);
    expect(bolehMengajukan(null)).toBe(false);
  });
});

describe('slotInternal', () => {
  test('seluruh anggota divisi Keuangan = slot bendahara; divisi Sekretariat = slot sekretaris', () => {
    expect([...slotInternal(a('bem_pusat', 'Kementerian Keuangan', 'Anggota Kementrian'))]).toEqual(['bendahara']);
    expect([...slotInternal(a('hima_tkn', 'Divisi Keuangan', 'Anggota Divisi'))]).toEqual(['bendahara']);
    expect([...slotInternal(a('bem_pusat', 'Kementerian Keuangan', 'Menteri'))]).toEqual(['bendahara']);
    expect([...slotInternal(a('bem_pusat', 'Sekretaris Jendral', 'Anggota Kementrian'))]).toEqual(['sekretaris']);
    expect([...slotInternal(a('mm_pusat', 'Biro Keuangan', 'Anggota'))]).toEqual(['bendahara']);
  });
  test('divisi lain tidak mendapat slot', () => {
    expect([...slotInternal(a('hima_tkn', 'Divisi Internal', 'Anggota Divisi'))]).toEqual([]);
    expect([...slotInternal(a('bem_pusat', 'Kementerian Dalam Negeri', 'Menteri'))]).toEqual([]);
  });
  test('Sekretaris I/II dan Bendahara I/II memegang slot masing-masing', () => {
    expect([...slotInternal(a('hima_elins', 'Pengurus Harian', 'Sekretaris II'))]).toEqual(['sekretaris']);
    expect([...slotInternal(a('hima_elins', 'Pengurus Harian', 'Bendahara I'))]).toEqual(['bendahara']);
    expect([...slotInternal(a('ukm_pmk', 'Pengurus Harian', 'Bedahara'))]).toEqual(['bendahara']);
  });
  test('Ketua/Wakil boleh mengisi semua slot (menyetujui cepat atas nama bawahan)', () => {
    expect([...slotInternal(a('hima_tkn', 'Pengurus Harian', 'Wakil Ketua'))].sort()).toEqual(['bendahara', 'ketua', 'sekretaris']);
  });
  test('"Ketua Divisi" tidak mengisi slot ketua', () => {
    expect(slotInternal(a('hima_tkn', 'Divisi Internal', 'Ketua Divisi')).has('ketua')).toBe(false);
  });
});

describe('peranEksternal', () => {
  test('hanya di BEM/DPM Pusat; divisi bernama sama di HIMA/UKM tidak berlaku', () => {
    expect([...peranEksternal(a('hima_tkn', 'Divisi Keuangan', 'Ketua Divisi'))]).toEqual([]);
    expect([...peranEksternal(a('dpm_hima', 'Badan Anggaran', 'Anggota'))]).toEqual([]);
    expect([...peranEksternal(a('bem_pusat', 'Kementerian Dalam Negeri', 'Anggota Kementrian'))]).toEqual(['bem_dagri']);
    expect([...peranEksternal(a('dpm_pusat', 'Badan Anggaran', 'Anggota'))]).toEqual(['dpm_banggar']);
  });
  test('pimpinan BEM mengisi tahap BEM; pimpinan DPM mengisi Banggar', () => {
    expect([...peranEksternal(a('bem_pusat', 'Pengurus Harian (PH)', 'Presiden Mahasiswa'))].sort()).toEqual(['bem_dagri', 'bem_keu', 'bem_sekjen']);
    expect([...peranEksternal(a('dpm_pusat', 'Pengurus Harian (PH)', 'Ketua DPM'))]).toEqual(['dpm_banggar']);
  });
});

describe('periode jabatan', () => {
  test('aktif hanya bila periode sama; tanpa periode / sistem tetap aktif', () => {
    expect(penugasanAktif(a('x', '', 'Ketua', '2025/2026'), '2025/2026')).toBe(true);
    expect(penugasanAktif(a('x', '', 'Ketua', '2025/2026'), '2026/2027')).toBe(false);
    expect(penugasanAktif(a('x', '', 'Ketua'), '2026/2027')).toBe(true);
    expect(penugasanAktif({ entity_id: 'panitia_voting', period: '2020/2021' }, '2026/2027')).toBe(true);
    expect(penugasanAktif(a('x', '', 'Ketua', '2025/2026'), null)).toBe(true);
  });
  test('pisahPenugasan', () => {
    const r = pisahPenugasan([a('x', '', 'Ketua', '2025/2026'), a('y', '', 'Anggota', '2026/2027'), null], '2026/2027');
    expect(r.aktif).toHaveLength(1); expect(r.arsip).toHaveLength(1);
  });
  test('rencana pergantian: arsipkan lama, pertahankan baru, turunkan yang kosong', () => {
    const users = [
      { id: 'u1', role_global: 'admin', namaTampilan: 'A', assignments: [a('hima_tkn', 'PH', 'Ketua', '2025/2026')] },
      { id: 'u2', role_global: 'admin', namaTampilan: 'B', assignments: [a('hima_tkn', 'PH', 'Ketua', '2025/2026'), a('hima_tkn', 'PH', 'Wakil Ketua', '2026/2027')], riwayat_jabatan: [{ position: 'Anggota', period: '2024/2025' }] },
      { id: 'u3', role_global: 'master', assignments: [a('x', '', 'Ketua', '2020/2021')] },
      { id: 'u4', role_global: 'admin', assignments: [a('hima_tkn', 'PH', 'Ketua', '2026/2027')] },
    ];
    const r = rencanaPergantianPeriode(users, '2026/2027', '2026-12-23T00:00:00.000Z');
    expect(r.map((x) => x.uid)).toEqual(['u1', 'u2']);
    expect(r[0].update.role_global).toBe('mahasiswa');
    expect(r[0].update.assignments).toEqual([]);
    expect(r[0].update.riwayat_jabatan[0]).toMatchObject({ position: 'Ketua', period: '2025/2026', endedReason: 'periode_berakhir' });
    expect(r[1].update.role_global).toBe('admin');
    expect(r[1].update.assignedEntityIds).toEqual(['hima_tkn']);
    expect(r[1].update.riwayat_jabatan).toHaveLength(2);
  });
  test('periode tidak valid tidak mengubah apa pun', () => {
    expect(rencanaPergantianPeriode([{ id: 'u', role_global: 'admin', assignments: [a('x', '', 'Ketua', '2025/2026')] }], 'abc', 'now')).toEqual([]);
  });
  test('gabungRiwayat memuat aktif, arsip, dan riwayat', () => {
    const r = gabungRiwayat({ assignments: [a('x', '', 'Ketua', '2026/2027')], assignmentsArsip: [a('x', '', 'Anggota', '2025/2026')], riwayat_jabatan: [{ position: 'Anggota', period: '2024/2025', endedReason: 'dicabut', endedAt: 'e' }] });
    expect(r.map((x) => x.status)).toEqual(['aktif', 'berakhir', 'dicabut']);
  });
});
