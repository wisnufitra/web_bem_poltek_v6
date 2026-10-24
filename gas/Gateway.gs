/**
 * Gateway rahasia untuk BEM Poltek (Google Apps Script, gratis -- cocok untuk paket Firebase Spark
 * yang tidak punya Cloud Functions).
 *
 * Fungsi:
 *   action 'wa' -> kirim WhatsApp via Fonnte   (token Fonnte disimpan di Script Properties)
 *   action 'ai' -> panggil Gemini              (kunci Gemini disimpan di Script Properties)
 *
 * Keamanan: setiap permintaan WAJIB membawa Firebase ID token milik pengguna yang login. Skrip
 *   1) memverifikasi token itu ke Google (accounts:lookup) dan mewajibkan email terverifikasi,
 *   2) membaca users/{uid} dari Firestore memakai token pengguna itu sendiri (jadi Firestore Rules
 *      tetap berlaku) dan hanya meloloskan role_global 'admin' / 'master',
 *   3) membatasi laju per pengguna, lalu baru memakai rahasia.
 * Rahasia TIDAK PERNAH dikirim ke browser.
 *
 * Cara pasang: lihat gas/README.md
 *
 * Script Properties yang dibutuhkan (Project Settings > Script properties):
 *   FIREBASE_WEB_API_KEY  -> apiKey dari src/firebase/firebaseConfig.js
 *   FONNTE_TOKEN          -> token perangkat Fonnte (BUAT ULANG -- token lama pernah terbaca publik)
 *   GEMINI_API_KEY        -> kunci Gemini BARU dari Google AI Studio (kunci lama sudah bocor)
 *   GEMINI_MODEL          -> (opsional) default 'gemini-2.5-flash'
 */

var FIREBASE_PROJECT_ID = 'bem-poltek';
var ALLOWED_ROLES = ['admin', 'master'];
// Batas per pengguna per jendela waktu (detik)
var LIMITS = {
  wa: { max: 30, windowSec: 600 },
  ai: { max: 40, windowSec: 600 }
};

function doGet() {
  return json_({ status: 'success', message: 'Gateway BEM Poltek aktif.' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Permintaan kosong.');
    var body = JSON.parse(e.postData.contents);
    var action = String(body.action || '');
    if (!LIMITS[action]) throw new Error('Aksi tidak dikenal.');

    var user = authenticate_(String(body.idToken || ''));
    rateLimit_(action, user.uid);

    if (action === 'wa') return json_(handleWa_(body));
    if (action === 'ai') return json_(handleAi_(body));
    throw new Error('Aksi tidak dikenal.');
  } catch (err) {
    return json_({ status: 'error', message: String(err && err.message ? err.message : err) });
  }
}

// ---------------------------------------------------------------------------
// Autentikasi
// ---------------------------------------------------------------------------

function authenticate_(idToken) {
  if (!idToken) throw new Error('Sesi login tidak ditemukan.');

  // 1) Verifikasi ID token ke Google
  var lookup = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + prop_('FIREBASE_WEB_API_KEY'),
    {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ idToken: idToken }),
      muteHttpExceptions: true
    }
  );
  if (lookup.getResponseCode() !== 200) throw new Error('Token login tidak valid atau kedaluwarsa.');
  var users = JSON.parse(lookup.getContentText()).users;
  if (!users || !users.length) throw new Error('Pengguna tidak ditemukan.');
  var u = users[0];
  if (!u.emailVerified) throw new Error('Email belum terverifikasi.');
  var uid = u.localId;

  // 2) Cek peran (di-cache 5 menit supaya tidak membebani kuota UrlFetch)
  var cache = CacheService.getScriptCache();
  var cacheKey = 'role:' + uid;
  var role = cache.get(cacheKey);
  if (!role) {
    var res = UrlFetchApp.fetch(
      'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT_ID +
        '/databases/(default)/documents/users/' + encodeURIComponent(uid),
      { method: 'get', headers: { Authorization: 'Bearer ' + idToken }, muteHttpExceptions: true }
    );
    if (res.getResponseCode() !== 200) throw new Error('Profil pengguna tidak dapat diverifikasi.');
    var fields = JSON.parse(res.getContentText()).fields || {};
    role = (fields.role_global && fields.role_global.stringValue) || 'none';
    cache.put(cacheKey, role, 300);
  }
  if (ALLOWED_ROLES.indexOf(role) === -1) throw new Error('Akses ditolak: peran tidak diizinkan.');
  return { uid: uid, role: role };
}

function rateLimit_(action, uid) {
  var cfg = LIMITS[action];
  var cache = CacheService.getScriptCache();
  var key = 'rl:' + action + ':' + uid;
  var count = Number(cache.get(key) || 0);
  if (count >= cfg.max) throw new Error('Terlalu banyak permintaan. Coba lagi beberapa menit lagi.');
  cache.put(key, String(count + 1), cfg.windowSec);
}

// ---------------------------------------------------------------------------
// WhatsApp (Fonnte)
// ---------------------------------------------------------------------------

function handleWa_(body) {
  var targets = String(body.targetNumbers || '').split(',')
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s; });
  if (!targets.length) throw new Error('Nomor tujuan kosong.');
  if (targets.length > 10) throw new Error('Maksimal 10 nomor tujuan per permintaan.');
  targets.forEach(function (t) {
    if (!/^(\+?62|0)8\d{7,12}$/.test(t)) throw new Error('Format nomor tidak valid: ' + t);
  });

  var message = String(body.message || '');
  if (!message) throw new Error('Pesan kosong.');
  if (message.length > 2000) throw new Error('Pesan terlalu panjang (maks 2000 karakter).');

  var res = UrlFetchApp.fetch('https://api.fonnte.com/send', {
    method: 'post',
    headers: { Authorization: prop_('FONNTE_TOKEN') },
    payload: { target: targets.join(','), message: message, countryCode: '62' },
    muteHttpExceptions: true
  });
  var data;
  try { data = JSON.parse(res.getContentText()); } catch (e) { throw new Error('Respons Fonnte tidak valid.'); }
  if (data.status === false) throw new Error(data.reason || 'Fonnte menolak permintaan.');
  return { status: 'success', message: 'Terkirim.' };
}

// ---------------------------------------------------------------------------
// Gemini
// ---------------------------------------------------------------------------

function handleAi_(body) {
  var prompt = String(body.prompt || '');
  if (!prompt) throw new Error('Prompt kosong.');
  if (prompt.length > 12000) throw new Error('Prompt terlalu panjang.');
  var system = String(body.systemInstruction || '').slice(0, 1000);
  var temperature = Math.min(1, Math.max(0, Number(body.temperature) || 0.5));
  var model = PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL') || 'gemini-2.5-flash';

  var payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: temperature }
  };
  if (system) payload.systemInstruction = { parts: [{ text: system }] };

  var res = UrlFetchApp.fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
    {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': prop_('GEMINI_API_KEY') },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    }
  );
  var data;
  try { data = JSON.parse(res.getContentText()); } catch (e) { throw new Error('Respons AI tidak valid.'); }
  if (res.getResponseCode() !== 200) {
    throw new Error((data.error && data.error.message) || 'AI menolak permintaan.');
  }
  var parts = (data.candidates && data.candidates[0] && data.candidates[0].content &&
    data.candidates[0].content.parts) || [];
  var text = parts.map(function (p) { return p.text || ''; }).join('');
  return { status: 'success', text: text };
}

// ---------------------------------------------------------------------------
// Util
// ---------------------------------------------------------------------------

function prop_(name) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  if (!v) throw new Error('Konfigurasi server belum lengkap (' + name + ').');
  return v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
