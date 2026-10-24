const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const AUTH = 'http://127.0.0.1:9099';
const PROJECT = 'bem-poltek';
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }).then(r => r.json());

async function mkUser(email, password) {
  const j = await post(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { email, password, returnSecureToken: true });
  if (!j.localId) throw new Error('signUp gagal ' + JSON.stringify(j));
  await post(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, { localId: j.localId, emailVerified: true }, { Authorization: 'Bearer owner' });
  return j.localId;
}

(async () => {
  await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  const testEnv = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8090 } });
  await testEnv.clearFirestore();
  const PW = 'Passw0rd123';
  const people = [
    ['master', 'master@e2e.test', { role_global: 'master', namaTampilan: 'Master Admin', assignments: [] }],
    ['pengaju', 'pengaju@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Budi Pengaju', ormawa: 'HIMA Elins', nim: '2200001', prodi: 'Elektronika Instrumentasi' }],
    ['kpu', 'kpu@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Kiki Panitia', nim: '2200002', prodi: 'Teknokimia Nuklir' }],
    ['v1', 'v1@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Vira Satu', nim: '2200011', prodi: 'Elektronika Instrumentasi' }],
    ['v2', 'v2@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Vino Dua', nim: '2200012', prodi: 'Elektronika Instrumentasi' }],
    ['v3', 'v3@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Vina Tiga', nim: '2200013', prodi: 'Teknokimia Nuklir' }],
    ['v4', 'v4@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Vero Empat', nim: '2200014', prodi: 'Teknokimia Nuklir' }],
    ['outsider', 'outsider@e2e.test', { role_global: 'mahasiswa', namaTampilan: 'Oki Luar', nim: '2200099', prodi: 'Teknokimia Nuklir' }],
  ];
  const uids = {};
  for (const [key, email, extra] of people) {
    const uid = await mkUser(email, PW);
    uids[key] = uid;
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc(`users/${uid}`).set({ email, isVerifiedStudent: true, assignments: [], ...extra });
    });
  }
  require('fs').writeFileSync(__dirname + '/uids.json', JSON.stringify({ uids, password: PW }, null, 2));
  console.log('seed ok', Object.keys(uids).join(','));
  await testEnv.cleanup();
})().catch(e => { console.error(e); process.exit(1); });
