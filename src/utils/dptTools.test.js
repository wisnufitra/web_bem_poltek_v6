import {
  normalizeText, normalizeNim, matchesQuery, canonicalProdi, prodiKey, angkatanFromNim, analyzeVoters, countIssues,
  summarizeDpt, checkSync, planSyncRepair, estimateValueBytes, estimateVoterBytes, projectDocSize, DOC_LIMIT_BYTES,
  csvCell, buildDptCsv, dptFileName, formatBytes,
} from './dptTools';

const v = (uid, nama, nim, prodi = 'Teknokimia Nuklir', email = `${uid}@x.id`) => ({ uid, nama, nim, prodi, email });

describe('dptTools: pencarian', () => {
  test('normalizeText: huruf besar, spasi ganda, aksen', () => {
    expect(normalizeText('  BUDI   Santoso ')).toBe('budi santoso');
    expect(normalizeText('Éka')).toBe('eka');
    expect(normalizeText(null)).toBe('');
    expect(normalizeNim(' 22.0001-a ')).toBe('220001A');
  });

  test('matchesQuery: nama, NIM, email, prodi; semua kata kunci harus cocok; email kosong tidak runtuh', () => {
    const r = v('a', 'Budi Santoso', '2210045', 'Elektro Mekanika', 'budi@poltek.id');
    expect(matchesQuery(r, '')).toBe(true);
    expect(matchesQuery(r, '  BUDI   santoso ')).toBe(true);
    expect(matchesQuery(r, '2210045')).toBe(true);
    expect(matchesQuery(r, '22.10045')).toBe(true);
    expect(matchesQuery(r, 'poltek.id')).toBe(true);
    expect(matchesQuery(r, 'budi mekanika')).toBe(true);
    expect(matchesQuery(r, 'budi kimia')).toBe(false);
    expect(matchesQuery({ uid: 'z', nama: 'Tanpa Email' }, 'tanpa')).toBe(true);
    expect(matchesQuery({ uid: 'z' }, 'x')).toBe(false);
    expect(matchesQuery(undefined, 'x')).toBe(false);
  });
});

describe('dptTools: prodi & angkatan', () => {
  test('prodi dirapikan dan dikelompokkan tanpa peduli huruf', () => {
    expect(canonicalProdi('teknokimia   NUKLIR')).toBe('Teknokimia Nuklir');
    expect(canonicalProdi('Prodi Baru ')).toBe('Prodi Baru');
    expect(canonicalProdi('-')).toBe('Tanpa prodi');
    expect(canonicalProdi(undefined, 'Lainnya')).toBe('Lainnya');
    expect(prodiKey('Elektro  Mekanika')).toBe(prodiKey('elektro mekanika'));
    expect(prodiKey('-')).toBe('');
  });

  test('angkatan hanya untuk NIM yang masuk akal', () => {
    const now = new Date('2026-11-01');
    expect(angkatanFromNim('2123001', now)).toBe('2023');
    expect(angkatanFromNim('21.23001', now)).toBe('2023');
    expect(angkatanFromNim('', now)).toBeNull();
    expect(angkatanFromNim('123', now)).toBeNull();
    expect(angkatanFromNim('ABCD99999', now)).toBeNull();
    expect(angkatanFromNim('2299001', now)).toBeNull();   // tahun 2099: ngawur
    expect(angkatanFromNim(undefined, now)).toBeNull();
  });
});

describe('dptTools: deteksi data bermasalah', () => {
  const list = [
    v('1', 'Ani', '2201001'),
    v('2', 'Ani Kembar', '22.01001'),            // NIM sama dengan 1 (beda format)
    v('3', 'Tanpa NIM', ''),
    v('4', 'Tanpa Prodi', '2201004', '-'),
    v('5', 'Tanpa Email', '2201005', 'Elektro Mekanika', ''),
    v('6', 'Aman', '2201006'),
    v('7', 'Tanpa Nama', '2201007'),
  ];
  list[6].nama = 'Tanpa Nama';

  test('NIM ganda lintas format, tanpa NIM/prodi/email/nama', () => {
    const a = analyzeVoters(list);
    expect(a.issues['1']).toEqual(['nim-ganda']);
    expect(a.issues['2']).toEqual(['nim-ganda']);
    expect(a.issues['3']).toEqual(['nim-kosong']);
    expect(a.issues['4']).toEqual(['prodi-kosong']);
    expect(a.issues['5']).toEqual(['email-kosong']);
    expect(a.issues['6']).toBeUndefined();
    expect(a.issues['7']).toEqual(['nama-kosong']);
    expect(a.duplicateGroups).toHaveLength(1);
    expect(a.duplicateOf['1'].map((x) => x.uid)).toEqual(['2']);
    expect(countIssues(['1', '2', '3', '6'], a.issues)).toEqual({ 'nim-ganda': 2, 'nim-kosong': 1 });
  });

  test('NIM kosong tidak dianggap saling ganda', () => {
    const a = analyzeVoters([v('a', 'A', ''), v('b', 'B', '  ')]);
    expect(a.duplicateGroups).toHaveLength(0);
  });

  test('anggota DPT yang tak lagi terverifikasi ditandai bila daftar verifikasi diketahui', () => {
    const rec = [v('a', 'A', '2201001'), v('b', 'B', '2201002')];
    expect(analyzeVoters(rec, new Set(['a'])).issues).toEqual({ b: ['tidak-terverifikasi'] });
    expect(analyzeVoters(rec, null).issues).toEqual({});
  });
});

describe('dptTools: ringkasan', () => {
  test('total, sudah/belum, dan per prodi (prodi kosong digabung)', () => {
    const pemilih = [v('1', 'A', '1', 'Teknokimia Nuklir'), v('2', 'B', '2', 'teknokimia nuklir'), v('3', 'C', '3', '-'), v('4', 'D', '4', 'Elektro Mekanika')];
    const s = summarizeDpt(pemilih, { 1: { telahMemilih: true }, 3: { telahMemilih: true }, 4: { telahMemilih: false } });
    expect(s).toMatchObject({ total: 4, sudah: 2, belum: 2 });
    expect(s.perProdi[0]).toEqual({ label: 'Teknokimia Nuklir', total: 2, sudah: 1 });
    expect(s.perProdi.find((p) => p.label === 'Tanpa prodi')).toEqual({ label: 'Tanpa prodi', total: 1, sudah: 1 });
    expect(summarizeDpt(undefined, undefined)).toEqual({ total: 0, sudah: 0, belum: 0, perProdi: [] });
  });
});

describe('dptTools: sinkronisasi pemilih dan pemilihUids', () => {
  test('sinkron', () => {
    const r = checkSync({ pemilih: [v('1', 'A', '1')], pemilihUids: ['1'], pemilihInfo: { 1: { telahMemilih: false } } });
    expect(r.inSync).toBe(true);
  });

  test('tidak sinkron: hanya di pemilih, hanya di uids, duplikat', () => {
    const r = checkSync({ pemilih: [v('1', 'A', '1'), v('2', 'B', '2'), v('2', 'B', '2')], pemilihUids: ['1', '9'], pemilihInfo: {} });
    expect(r.inSync).toBe(false);
    expect(r.onlyInPemilih).toEqual(['2']);
    expect(r.onlyInUids).toEqual(['9']);
    expect(r.duplicateUids).toEqual(['2']);
    expect(r.infoMissing).toEqual(['1', '2']);
  });

  test('event kosong / tanpa pemilihUids', () => {
    expect(checkSync(null).inSync).toBe(true);
    expect(checkSync({ pemilih: [v('1', 'A', '1')] }).onlyInPemilih).toEqual(['1']);
  });

  test('rencana perbaikan konservatif: tidak pernah mencabut hak pilih', () => {
    const event = { pemilih: [v('1', 'A', '1'), v('2', 'B', '2'), v('2', 'B', '2')], pemilihUids: ['1', '8', '9'] };
    const known = new Map([['8', v('8', 'H', '8')]]);
    const plan = planSyncRepair(event, known);
    expect(plan.pemilih.map((p) => p.uid)).toEqual(['1', '2', '8']);
    expect(plan.addUids).toEqual(['2']);
    expect(plan.restored.map((p) => p.uid)).toEqual(['8']);
    expect(plan.unresolved).toEqual(['9']);
  });
});

describe('dptTools: ukuran dokumen', () => {
  test('perkiraan nilai mengikuti aturan Firestore', () => {
    expect(estimateValueBytes('abc')).toBe(4);
    expect(estimateValueBytes(5)).toBe(8);
    expect(estimateValueBytes(false)).toBe(1);
    expect(estimateValueBytes({ ab: 'c' })).toBe(3 + 2);
    expect(estimateValueBytes(['a', 'bb'])).toBe(2 + 3);
    expect(estimateValueBytes('é')).toBe(3);
    expect(estimateValueBytes({ toDate() {} })).toBe(16);
  });

  test('200 pemilih jauh di bawah batas; ribuan pemilih mendekati/melewati batas', () => {
    const mk = (n) => Array.from({ length: n }, (_, i) => v(`uid${String(i).padStart(24, '0')}`, `Mahasiswa Nomor ${i}`, `22${String(i).padStart(5, '0')}`, 'Elektronika Instrumentasi', `mhs${i}@mail.poltek.ac.id`));
    const ev = (n) => ({ id: 'e', namaEvent: 'Pemira', pemilih: mk(n), pemilihUids: mk(n).map((p) => p.uid), pemilihInfo: {} });
    const small = projectDocSize(ev(200));
    expect(small.level).toBe('ok');
    expect(small.ratio).toBeLessThan(0.2);
    const extra = mk(4000);
    expect(projectDocSize(ev(200), extra).level).not.toBe('ok');
    const huge = projectDocSize(ev(200), mk(9000));
    expect(huge.level).toBe('over');
    expect(huge.projectedBytes).toBeGreaterThan(DOC_LIMIT_BYTES);
    expect(small.roomForMore).toBeGreaterThan(1000);
    expect(estimateVoterBytes(v('a', 'b', 'c'))).toBeGreaterThan(50);
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1572864)).toBe('1.50 MB');
  });
});

describe('dptTools: ekspor CSV', () => {
  test('sel selalu dikutip dan rumus spreadsheet dinetralkan', () => {
    expect(csvCell('Budi')).toBe('"Budi"');
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell('+1+1')).toBe('"\'+1+1"');
    expect(csvCell('-2')).toBe('"\'-2"');
    expect(csvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(csvCell('  =1+1')).toBe('"\'  =1+1"');
    expect(csvCell('\t=1')).toBe('"\'\t=1"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell('baris\nbaru')).toBe('"baris baru"');
  });

  test('CSV DPT: kepala, urutan nama, status, prodi kosong', () => {
    const csv = buildDptCsv(
      [v('2', 'Zaki', '22002', '-', 'z@x.id'), v('1', '=cmd|calc', '22001', 'Elektro Mekanika', 'a@x.id')],
      { 1: { telahMemilih: true } },
    );
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('"Nama","NIM","Program Studi","Email","Status"');
    expect(lines[1]).toBe('"\'=cmd|calc","22001","Elektro Mekanika","a@x.id","Sudah memilih"');
    expect(lines[2]).toBe('"Zaki","22002","","z@x.id","Belum memilih"');
    expect(lines).toHaveLength(3);
  });

  test('nama berkas aman', () => {
    expect(dptFileName('Pemira HIMA/Elins 2026!', new Date(2026, 10, 3))).toBe('DPT_Pemira_HIMA_Elins_2026_2026-11-03.csv');
    expect(dptFileName('', new Date(2026, 0, 5))).toBe('DPT_event_2026-01-05.csv');
  });
});
