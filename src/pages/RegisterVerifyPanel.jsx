import React, { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/firebaseConfig';
import { MailCheck, MailWarning, RefreshCw, Pencil, CheckCircle2, Info, ExternalLink, Loader2, Trash2, LifeBuoy } from 'lucide-react';
import {
    RESEND_COOLDOWN_SECONDS, ESCALATE_AFTER_SENDS, RESEND_LIMIT_PER_HOUR, UNVERIFIED_RETENTION_DAYS,
    maskEmail, normalizeEmail, isPlausibleEmail, suggestEmail, isCampusMailDomain, isGmail, formatWait,
    describeAuthError, sendVerification, sendChangeEmailVerification, cooldownRemaining, startCooldown, resendQuota, recordSend, clearSends,
} from '../utils/emailVerification';
import { cancelOwnRegistration } from '../utils/accountLifecycle';
import { confirmAsync } from '../utils/notify';

const POLL_MS = 5000;
const POLL_MAX_MS = 25 * 60 * 1000;
const REDIRECT_SECONDS = 4;

// Layar setelah pendaftaran. Pengguna TETAP masuk (sesi per-tab) selama layar ini terbuka supaya: (1) tombol "kirim ulang" tidak
// meminta password lagi, (2) halaman otomatis berubah begitu tautan diklik (di ponsel/tab lain), (3) alamat yang salah ketik bisa diganti.
// Sesi diakhiri begitu layar ini ditutup atau berpindah halaman, jadi akun yang belum terverifikasi tidak bisa menjelajah situs.
const RegisterVerifyPanel = ({ user, email, initialSend, recovered, onNavigate, onRestart }) => {
    const [accountEmail, setAccountEmail] = useState(email);       // alamat tempat tautan terakhir dikirim
    const [quota, setQuota] = useState(() => resendQuota(email));  // batas kirim per jam
    const [cancelling, setCancelling] = useState(false);
    const [sendFailedCode, setSendFailedCode] = useState(initialSend && !initialSend.ok ? initialSend.code : null);
    const [info, setInfo] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [checking, setChecking] = useState(false);
    const [cooldown, setCooldown] = useState(() => cooldownRemaining(email));
    const [verified, setVerified] = useState(false);
    const [redirectIn, setRedirectIn] = useState(REDIRECT_SECONDS);
    const [changeOpen, setChangeOpen] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [changeError, setChangeError] = useState('');
    const alive = useRef(true);
    const headingRef = useRef(null);
    const pendingChange = useRef(null);   // alamat baru bila pengguna mengganti email (resend harus ke alamat itu)

    // 1) Hitung mundur jeda kirim ulang
    useEffect(() => {
        const t = setInterval(() => { setCooldown(cooldownRemaining(accountEmail)); setQuota(resendQuota(accountEmail)); }, 1000);
        return () => clearInterval(t);
    }, [accountEmail]);

    // 2) Periksa otomatis apakah tautan sudah diklik (hanya saat tab terlihat, maks. 25 menit)
    const checkNow = async () => {
        try {
            await user.reload();
            if (user.emailVerified && alive.current) { setVerified(true); return true; }
        } catch (e) { /* jaringan sesaat putus: coba lagi di putaran berikutnya */ }
        return false;
    };
    useEffect(() => {
        if (verified) return undefined;
        const started = Date.now();
        const tick = () => { if (document.visibilityState === 'visible' && Date.now() - started < POLL_MAX_MS) checkNow(); };
        const t = setInterval(tick, POLL_MS);
        document.addEventListener('visibilitychange', tick);
        window.addEventListener('focus', tick);
        return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [verified]);

    // 3) Sesi sementara diakhiri saat layar ditutup (ditunda sebentar agar aman dari pemasangan ganda StrictMode di mode dev)
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            setTimeout(() => { if (!alive.current) signOut(auth).catch(() => {}); }, 50);
        };
    }, []);

    useEffect(() => { if (headingRef.current) headingRef.current.focus(); }, [verified]);

    // 4) Setelah terverifikasi: keluar dari sesi sementara lalu arahkan ke halaman masuk
    const goLogin = async () => {
        try { await signOut(auth); } catch (e) { /* abaikan */ }
        onNavigate('/login', { state: { successMessage: 'Email berhasil diverifikasi. Silakan masuk dengan email dan password Anda.', prefillEmail: user.email || accountEmail } });
    };
    useEffect(() => {
        if (!verified) return undefined;
        const t = setInterval(() => setRedirectIn((n) => n - 1), 1000);
        return () => clearInterval(t);
    }, [verified]);
    useEffect(() => {
        if (verified && redirectIn <= 0) goLogin();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [verified, redirectIn]);

    const handleResend = async () => {
        if (busy || cooldown > 0) return;
        const q = resendQuota(accountEmail);
        if (q.remaining === 0) { setQuota(q); setError(`Batas kirim ulang tercapai (${RESEND_LIMIT_PER_HOUR} per jam). Coba lagi dalam ${formatWait(q.resetInSec)}, atau pakai bantuan di bawah.`); return; }
        setBusy(true); setError(''); setInfo('');
        const res = pendingChange.current
            ? await sendChangeEmailVerification(user, pendingChange.current)
            : await sendVerification(user);
        if (res.ok) {
            recordSend(accountEmail); setQuota(resendQuota(accountEmail));
            startCooldown(accountEmail); setCooldown(RESEND_COOLDOWN_SECONDS);
            setSendFailedCode(null);
            setInfo(`Email verifikasi dikirim ulang ke ${maskEmail(accountEmail)}. Pesan bisa tiba dalam 1-5 menit; periksa juga folder Spam.`);
        } else {
            const d = describeAuthError({ code: res.code });
            setError(d.message);
            setSendFailedCode(res.code);
            if (d.retryable) { startCooldown(accountEmail, 120); setCooldown(120); }
        }
        setBusy(false);
    };

    const handleManualCheck = async () => {
        setChecking(true); setError(''); setInfo('');
        const ok = await checkNow();
        if (!ok) setInfo('Belum terdeteksi. Pastikan Anda sudah mengklik tautan di email, lalu coba lagi beberapa detik kemudian.');
        setChecking(false);
    };

    const suggestion = suggestEmail(newEmail);
    const handleChangeEmail = async (e) => {
        e.preventDefault();
        const target = normalizeEmail(newEmail);
        setChangeError('');
        if (!isPlausibleEmail(target)) return setChangeError('Format email belum benar. Contoh: namaanda@gmail.com');
        if (target === normalizeEmail(user.email || '')) return setChangeError('Itu alamat yang sama dengan yang sudah terdaftar.');
        setBusy(true);
        const res = await sendChangeEmailVerification(user, target);
        setBusy(false);
        if (!res.ok) return setChangeError(describeAuthError({ code: res.code }).message);
        pendingChange.current = target;
        recordSend(target); setQuota(resendQuota(target));
        setAccountEmail(target); startCooldown(target); setCooldown(RESEND_COOLDOWN_SECONDS);
        setSendFailedCode(null); setChangeOpen(false); setNewEmail('');
        setError('');
        setInfo(`Tautan dikirim ke ${maskEmail(target)}. Setelah tautan itu diklik, alamat akun Anda berganti dan otomatis terverifikasi.`);
    };

    // Pendaftaran dibatalkan pemiliknya: hapus profil + akun login supaya email bebas, lalu kembali ke formulir dengan isian terjaga.
    const handleCancel = async () => {
        if (busy || cancelling) return;
        const yes = await confirmAsync(`Batalkan pendaftaran dengan ${maskEmail(email)}? Akun yang belum terverifikasi ini akan dihapus dan Anda bisa mendaftar ulang dari awal dengan data/email yang benar.`);
        if (!yes) return;
        setCancelling(true); setError(''); setInfo('');
        const res = await cancelOwnRegistration(db, user);
        setCancelling(false);
        if (!res.ok) {
            setError(res.code === 'permission-denied'
                ? 'Pendaftaran ini sudah tidak bisa dibatalkan sendiri (akun sudah diproses admin). Hubungi admin BEM.'
                : res.code === 'auth/requires-recent-login'
                    ? 'Demi keamanan, silakan masuk ulang lewat halaman Login lalu coba lagi.'
                    : `Pembatalan belum berhasil (${res.code}). Coba lagi beberapa saat lagi.`);
            return;
        }
        clearSends(email); clearSends(accountEmail);
        onRestart('Pendaftaran sebelumnya sudah dibatalkan dan email Anda bebas dipakai lagi. Periksa isian di bawah, lalu daftar kembali.');
    };

    if (verified) {
        return (
            <div className="verify-panel" data-testid="verify-success">
                <div className="verify-icon ok"><CheckCircle2 size={34} /></div>
                <h1 ref={headingRef} tabIndex={-1}>Email terverifikasi!</h1>
                <p className="verify-lead">Akun Anda sudah aktif. Anda akan dialihkan ke halaman masuk dalam {Math.max(redirectIn, 0)} detik.</p>
                <button type="button" className="submit-btn" onClick={goLogin}>Masuk sekarang</button>
            </div>
        );
    }

    const failed = !!sendFailedCode;
    const failedMsg = failed ? describeAuthError({ code: sendFailedCode }).message : '';
    const canOpenGmail = isGmail(accountEmail);

    return (
        <div className="verify-panel" data-testid="verify-panel">
            <div className={`verify-icon ${failed ? 'warn' : ''}`}>{failed ? <MailWarning size={34} /> : <MailCheck size={34} />}</div>
            <h1 ref={headingRef} tabIndex={-1}>{failed ? 'Akun dibuat, email belum terkirim' : 'Satu langkah lagi: cek email Anda'}</h1>

            {failed ? (
                <div className="alert-box warn" role="alert" data-testid="verify-send-failed">
                    <MailWarning size={18} />
                    <span>Akun Anda <strong>sudah dibuat</strong>, tetapi email verifikasi ke <strong>{maskEmail(accountEmail)}</strong> belum berhasil dikirim. {failedMsg} Tekan <strong>Kirim ulang email</strong> di bawah.</span>
                </div>
            ) : (
                <p className="verify-lead">
                    {recovered ? 'Email ini sudah pernah didaftarkan tetapi belum diverifikasi, jadi kami mengirim ulang tautannya ke ' : 'Kami mengirim tautan verifikasi ke '}
                    <strong data-testid="verify-email">{maskEmail(accountEmail)}</strong>. Klik tautan itu untuk mengaktifkan akun Anda.
                </p>
            )}

            {!failed && (
                <ol className="verify-steps">
                    <li><strong>Buka email Anda</strong> {canOpenGmail && <a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer" className="inline-link">Buka Gmail <ExternalLink size={12} /></a>}</li>
                    <li><strong>Cari email dari <em>BEM Poltek Nuklir</em></strong> (subjek <em>Konfirmasi Pendaftaran Akun Website BEM Poltek Nuklir</em>). Bila tidak ada di Kotak Masuk, periksa <strong>Spam, Promosi, atau Pembaruan</strong>; bila ada di Spam, tekan <em>Bukan spam</em>. Pesan bisa tiba dalam 1-5 menit.</li>
                    <li><strong>Klik tautan di dalam email.</strong> Halaman ini otomatis berubah begitu verifikasi berhasil.</li>
                </ol>
            )}

            {isCampusMailDomain(accountEmail) && (
                <div className="alert-box info"><Info size={18} /><span>Email kampus sering menahan pesan otomatis. Jika dalam 5 menit belum masuk, gunakan tombol <strong>Salah alamat email?</strong> di bawah untuk memakai Gmail pribadi.</span></div>
            )}

            <div aria-live="polite">
                {info && <div className="alert-box success" data-testid="verify-info"><CheckCircle2 size={18} /><span>{info}</span></div>}
                {error && <div className="alert-box error" role="alert" data-testid="verify-error"><Info size={18} /><span>{error}</span></div>}
            </div>

            <div className="verify-actions">
                <button type="button" className="submit-btn" onClick={handleResend} disabled={busy || cooldown > 0 || quota.remaining === 0} data-testid="verify-resend">
                    {busy ? <span className="btn-content"><Loader2 size={16} className="spin" /> Mengirim…</span>
                        : quota.remaining === 0 ? `Batas kirim ulang tercapai (coba lagi ${formatWait(quota.resetInSec)} lagi)`
                        : cooldown > 0 ? `Kirim ulang email (tunggu ${cooldown} dtk)`
                        : <span className="btn-content"><RefreshCw size={16} /> Kirim ulang email</span>}
                </button>
                <button type="button" className="btn-secondary" onClick={handleManualCheck} disabled={checking} data-testid="verify-check">
                    {checking ? 'Memeriksa…' : 'Saya sudah klik tautannya'}
                </button>
                <button type="button" className="btn-link" onClick={() => { setChangeOpen((v) => !v); setChangeError(''); }} aria-expanded={changeOpen} data-testid="verify-change-toggle">
                    <Pencil size={14} /> Salah alamat email?
                </button>
            </div>

            {(quota.used >= ESCALATE_AFTER_SENDS || quota.remaining === 0) && (
                <div className="verify-help" data-testid="verify-escalate">
                    <h2><LifeBuoy size={16} /> Masih belum menerima email?</h2>
                    <ul>
                        <li>Cari di semua folder (Spam, Promosi, Pembaruan) dengan kata kunci <em>BEM Poltek Nuklir</em> atau <em>verifikasi</em>.</li>
                        <li>Periksa alamat di atas. Bila salah ketik, pilih <strong>Salah alamat email?</strong>.</li>
                        <li>Email kampus sering menahan pesan otomatis: pakai Gmail pribadi.</li>
                        <li>Atau <strong>batalkan pendaftaran ini</strong> dan daftar ulang dari awal (email Anda langsung bebas dipakai lagi).</li>
                        <li>Tetap gagal? Hubungi admin BEM dengan menyebut NIM Anda; admin dapat membantu memverifikasi akun Anda.</li>
                    </ul>
                </div>
            )}

            {changeOpen && (
                <form className="verify-change" onSubmit={handleChangeEmail} noValidate>
                    <label htmlFor="verify-new-email" className="field-label">Alamat email yang benar</label>
                    <input id="verify-new-email" className="plain-input" type="email" name="new-email" autoComplete="email" maxLength={254}
                        value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="namaanda@gmail.com" />
                    {suggestion && (
                        <div className="field-suggest">Maksud Anda <button type="button" onClick={() => setNewEmail(suggestion)}>{suggestion}</button>?</div>
                    )}
                    {changeError && <div className="field-error" role="alert">{changeError}</div>}
                    <button type="submit" className="submit-btn" disabled={busy}>Kirim tautan ke alamat ini</button>
                </form>
            )}

            <div className="verify-cancel">
                <button type="button" className="btn-link danger" onClick={handleCancel} disabled={busy || cancelling} data-testid="verify-cancel">
                    {cancelling ? <><Loader2 size={14} className="spin" /> Membatalkan…</> : <><Trash2 size={14} /> Batalkan pendaftaran &amp; daftar ulang</>}
                </button>
            </div>

            <p className="verify-foot">
                Belum juga masuk setelah 10 menit? Hubungi admin BEM di <a href="mailto:bempolteknuklir@gmail.com">bempolteknuklir@gmail.com</a> dengan menyebutkan NIM Anda.
                Pendaftaran yang tidak diverifikasi dibersihkan berkala (±{UNVERIFIED_RETENTION_DAYS} hari); setelah itu email bisa dipakai mendaftar lagi.
                Untuk mengikuti pemilihan, status mahasiswa Anda juga akan divalidasi oleh admin/KPU.
            </p>
        </div>
    );
};

export default RegisterVerifyPanel;
