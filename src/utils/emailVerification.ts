import { sendEmailVerification, signInWithEmailAndPassword, signOut, verifyBeforeUpdateEmail } from 'firebase/auth';
import type { Auth, User, ActionCodeSettings } from 'firebase/auth';
import { dictionaries } from '../i18n/dictionaries';
import { translate } from '../i18n/translate';

// Verifikasi email pendaftaran: semua logika yang bukan tampilan ada di sini supaya Register, Login, dan halaman tautan email
// memakai perilaku yang sama (dan bisa diuji tanpa browser).
//
// Latar belakang (31 Okt 2026): 35 mahasiswa mendaftar dalam ±30 menit dan tidak satu pun menerima/menyelesaikan verifikasi, tanpa
// ada tombol "kirim ulang" dan tanpa pesan yang menjelaskan apa pun. Prinsip modul ini: pengiriman email TIDAK PERNAH membuat
// pendaftaran terlihat gagal, hasilnya selalu jelas bagi pengguna, dan selalu ada jalan untuk mengirim ulang.

export const RESEND_COOLDOWN_SECONDS = 60;

const codeOf = (e: unknown): string | undefined => (e as { code?: string } | null)?.code;

// ---------- Penulisan alamat email ----------

// Huruf kecil, buang spasi dan karakter tak terlihat (sering ikut tertempel dari WhatsApp/Notes).
export const normalizeEmail = (raw: unknown): string =>
  String(raw == null ? '' : raw).normalize('NFKC').replace(/[​-‍⁠﻿]/g, '').trim().toLowerCase();

export const isPlausibleEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

// a***i@gmail.com : cukup untuk dikenali pemiliknya, tidak membocorkan alamat penuh di layar.
export const maskEmail = (email: string): string => {
  const at = email.lastIndexOf('@');
  if (at < 1) return email;
  const name = email.slice(0, at), domain = email.slice(at);
  if (name.length <= 2) return name[0] + '*' + domain;
  return name[0] + '*'.repeat(Math.min(name.length - 2, 6)) + name[name.length - 1] + domain;
};

const POPULAR = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];
// domain asli yang kebetulan mirip domain populer: jangan disarankan "perbaikan"
const LEGIT = new Set([
  'mail.com', 'email.com', 'live.com', 'msn.com', 'me.com', 'aol.com', 'ymail.com', 'gmx.com', 'proton.me', 'protonmail.com',
  'zoho.com', 'yahoo.co.id', 'yahoo.co.uk', 'outlook.co.id', 'hotmail.co.id', 'student.polteknuklir.ac.id', 'polteknuklir.ac.id',
]);
const TYPO_MAP: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmaul.com': 'gmail.com',
  'gnail.com': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.comm': 'gmail.com', 'gmil.com': 'gmail.com', 'gmaill.com': 'gmail.com',
  'gamil.com': 'gmail.com', 'gmeil.com': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail.vom': 'gmail.com', 'gmail.coom': 'gmail.com',
  'gmal.com': 'gmail.com', 'gimail.com': 'gmail.com', 'gmaol.com': 'gmail.com', 'gmsil.com': 'gmail.com', 'gmqil.com': 'gmail.com',
  'yahooo.com': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'icloud.con': 'icloud.com',
  'poltek.nuklir.ac': 'polteknuklir.ac.id', 'polteknuklir.ac': 'polteknuklir.ac.id', 'polteknuklir.ac.i': 'polteknuklir.ac.id',
  'student.polteknuklir.ac': 'student.polteknuklir.ac.id', 'student.polteknuklir.ac.i': 'student.polteknuklir.ac.id',
};

const distance = (a: string, b: string): number => {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
};

// Alamat yang mungkin dimaksud (mis. "x@gmaul.com" -> "x@gmail.com"), atau null bila tampak benar. Hanya saran: pengguna yang memutuskan.
export const suggestEmail = (rawEmail: string): string | null => {
  const email = normalizeEmail(rawEmail);
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  const name = email.slice(0, at), domain = email.slice(at + 1);
  if (!domain || POPULAR.includes(domain) || LEGIT.has(domain)) return null;
  if (TYPO_MAP[domain]) return `${name}@${TYPO_MAP[domain]}`;
  if (domain.length < 6) return null;
  for (const target of POPULAR) {
    if (distance(domain, target) <= (target === 'gmail.com' ? 2 : 1)) return `${name}@${target}`;
  }
  return null;
};

// Surel kampus kerap menahan email otomatis (penyaring spam kampus); kebiasaan di data pendaftaran: akun @polteknuklir.ac.id
// jauh lebih jarang terverifikasi daripada Gmail.
export const isCampusMailDomain = (email: string): boolean => /@([a-z0-9-]+\.)*polteknuklir\.ac\.id$/.test(normalizeEmail(email));
export const isGmail = (email: string): boolean => /@(gmail|googlemail)\.com$/.test(normalizeEmail(email));

// ---------- Pesan error yang bisa ditindaklanjuti ----------

// Teks pesan berada di kamus (src/i18n/locales/<bahasa>/auth.js). `message` = teks Indonesia (untuk pemakai lama & uji);
// `key`/`vars` = kunci kamus supaya tampilan menerjemahkannya sesuai bahasa yang dipilih saat render.
export interface FriendlyError { message: string; code: string; retryable: boolean; key: string; vars?: Record<string, string> }

// Penerjemah tetap berbahasa Indonesia untuk fungsi murni (tanpa React).
const idText = (key: string, vars?: Record<string, string | number>): string => translate(dictionaries, 'id', key, vars);

export type Translator = (key: string, vars?: Record<string, string | number>) => string;

export const describeAuthError = (e: unknown): FriendlyError => {
  const code = codeOf(e) || 'unknown';
  const map: Record<string, [string, boolean]> = {
    'auth/email-already-in-use': ['auth.err.emailInUse', false],
    'auth/invalid-email': ['auth.err.invalidEmail', false],
    'auth/weak-password': ['auth.err.weakPassword', false],
    'auth/too-many-requests': ['auth.err.tooMany', true],
    'auth/network-request-failed': ['auth.err.network', true],
    'auth/operation-not-allowed': ['auth.err.opNotAllowed', false],
    'auth/user-disabled': ['auth.err.userDisabled', false],
    'auth/quota-exceeded': ['auth.err.quota', true],
    'auth/unauthorized-continue-uri': ['auth.err.continueUri', false],
    'auth/invalid-continue-uri': ['auth.err.invalidContinueUri', false],
    'auth/invalid-credential': ['auth.err.badCredentials', false],
    'auth/wrong-password': ['auth.err.badCredentials', false],
    'auth/user-not-found': ['auth.err.badCredentials', false],
    'auth/requires-recent-login': ['auth.err.requiresRecentLogin', false],
    'auth/internal-error': ['auth.err.internal', true],
  };
  const hit = map[code];
  if (hit) return { message: idText(hit[0]), code, retryable: hit[1], key: hit[0] };
  return { message: idText('auth.err.unknown', { code }), code, retryable: true, key: 'auth.err.unknown', vars: { code } };
};

// ---------- Pengiriman ----------

// Tautan di email diarahkan kembali ke halaman login situs ini setelah diverifikasi.
export const buildActionSettings = (origin: string = typeof window !== 'undefined' ? window.location.origin : ''): ActionCodeSettings | undefined =>
  /^https?:\/\//.test(origin) ? { url: `${origin}/login?verified=1`, handleCodeInApp: false } : undefined;

const CONTINUE_URL_ERRORS = ['auth/unauthorized-continue-uri', 'auth/invalid-continue-uri', 'auth/missing-continue-uri'];

export type SendResult = { ok: true; withContinueUrl: boolean } | { ok: false; code: string };

// Tidak pernah melempar. Bila domain situs belum terdaftar di "Authorized domains" Firebase, pengiriman dengan tautan balik ditolak:
// ulangi tanpa tautan balik supaya email tetap terkirim (daripada semua pendaftar kehilangan email).
export const sendVerification = async (user: User, send: typeof sendEmailVerification = sendEmailVerification): Promise<SendResult> => {
  const settings = buildActionSettings();
  try {
    await send(user, settings);
    return { ok: true, withContinueUrl: !!settings };
  } catch (e) {
    const code = codeOf(e) || 'unknown';
    if (settings && CONTINUE_URL_ERRORS.includes(code)) {
      try { await send(user); return { ok: true, withContinueUrl: false }; } catch (e2) { return { ok: false, code: codeOf(e2) || 'unknown' }; }
    }
    return { ok: false, code };
  }
};

// Salah ketik email saat daftar: kirim tautan ke alamat BARU. Alamat akun baru berganti (dan otomatis terverifikasi) setelah tautan diklik.
export const sendChangeEmailVerification = async (
  user: User, newEmail: string, change: typeof verifyBeforeUpdateEmail = verifyBeforeUpdateEmail,
): Promise<SendResult> => {
  const target = normalizeEmail(newEmail);
  const settings = buildActionSettings();
  try {
    await change(user, target, settings);
    return { ok: true, withContinueUrl: !!settings };
  } catch (e) {
    const code = codeOf(e) || 'unknown';
    if (settings && CONTINUE_URL_ERRORS.includes(code)) {
      try { await change(user, target); return { ok: true, withContinueUrl: false }; } catch (e2) { return { ok: false, code: codeOf(e2) || 'unknown' }; }
    }
    return { ok: false, code };
  }
};

export type ResendResult ={ status: 'sent' | 'already-verified' } | { status: 'failed'; code: string };

// Dari halaman Login: pengguna belum punya sesi, jadi masuk sebentar dengan password yang baru saja diketik, kirim, lalu keluar lagi.
export const resendWithCredentials = async (auth: Auth, rawEmail: string, password: string): Promise<ResendResult> => {
  const email = normalizeEmail(rawEmail);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    try {
      if (cred.user.emailVerified) return { status: 'already-verified' };
      const res = await sendVerification(cred.user);
      return res.ok ? { status: 'sent' } : { status: 'failed', code: res.code };
    } finally {
      try { await signOut(auth); } catch (e) { /* abaikan */ }
    }
  } catch (e) {
    return { status: 'failed', code: codeOf(e) || 'unknown' };
  }
};

// ---------- Kebijakan akun yang belum terverifikasi ----------

// Pendaftaran yang tidak pernah diverifikasi dibersihkan berkala oleh admin (scripts/auth-cleanup-unverified.js); setelah itu email
// bisa dipakai mendaftar lagi. Angka ini dipakai teks tampilan DAN nilai bawaan skrip pembersih: ubah keduanya bersama.
export const UNVERIFIED_RETENTION_DAYS = 7;
// Batas kirim email verifikasi per alamat per jam, dan titik pengguna ditawari jalan lain (ganti alamat / hubungi admin).
export const RESEND_LIMIT_PER_HOUR = 5;
export const ESCALATE_AFTER_SENDS = 3;
// Batas pembuatan akun per browser per jam. Ini rem untuk salah-klik dan spam ringan; perlindungan nyata terhadap penyalahgunaan
// ada di server (batas pembuatan akun per IP oleh Firebase, dan App Check bila diaktifkan) karena penyimpanan browser mudah dihapus.
export const REGISTER_LIMIT_PER_HOUR = 5;
const HOUR_MS = 3600e3;

const readStamps = (key: string, now: number): number[] => {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return (Array.isArray(arr) ? arr : []).map(Number).filter((t) => Number.isFinite(t) && now - t < HOUR_MS);
  } catch (e) { return []; }
};
const writeStamps = (key: string, stamps: number[]): void => {
  try { localStorage.setItem(key, JSON.stringify(stamps.slice(-20))); } catch (e) { /* abaikan */ }
};

export interface Quota { used: number; remaining: number; resetInSec: number }
const quotaOf = (stamps: number[], limit: number, now: number): Quota => ({
  used: stamps.length,
  remaining: Math.max(0, limit - stamps.length),
  resetInSec: stamps.length ? Math.max(1, Math.ceil((stamps[0] + HOUR_MS - now) / 1000)) : 0,
});

const RESEND_KEY = 'bem:verifSends:';
export const resendQuota = (email: string, now: number = Date.now()): Quota => quotaOf(readStamps(RESEND_KEY + normalizeEmail(email), now), RESEND_LIMIT_PER_HOUR, now);
export const recordSend = (email: string, now: number = Date.now()): void => {
  const key = RESEND_KEY + normalizeEmail(email);
  writeStamps(key, [...readStamps(key, now), now]);
};
export const clearSends = (email: string): void => { try { localStorage.removeItem(RESEND_KEY + normalizeEmail(email)); } catch (e) { /* abaikan */ } };

const REGISTER_KEY = 'bem:registrations';
export const registrationQuota = (now: number = Date.now()): Quota => quotaOf(readStamps(REGISTER_KEY, now), REGISTER_LIMIT_PER_HOUR, now);
export const recordRegistration = (now: number = Date.now()): void => writeStamps(REGISTER_KEY, [...readStamps(REGISTER_KEY, now), now]);

// Lama tunggu dalam bahasa penerjemah `t` ("45 detik" / "10 menit" atau "45 seconds" / "10 minutes").
export const formatWaitT = (t: Translator, seconds: number): string =>
  (seconds >= 120 ? t('auth.wait.minutes', { n: Math.ceil(seconds / 60) }) : t('auth.wait.seconds', { n: seconds }));
export const formatWait = (seconds: number): string => formatWaitT(idText, seconds);

// ---------- Jeda kirim ulang (bertahan saat halaman dimuat ulang) ----------

const COOLDOWN_PREFIX = 'bem:verifCooldown:';

export const cooldownRemaining = (email: string, now: number = Date.now()): number => {
  try {
    const until = Number(sessionStorage.getItem(COOLDOWN_PREFIX + normalizeEmail(email)) || 0);
    return until > now ? Math.ceil((until - now) / 1000) : 0;
  } catch (e) { return 0; }
};

export const startCooldown = (email: string, seconds: number = RESEND_COOLDOWN_SECONDS, now: number = Date.now()): void => {
  try { sessionStorage.setItem(COOLDOWN_PREFIX + normalizeEmail(email), String(now + seconds * 1000)); } catch (e) { /* abaikan */ }
};
