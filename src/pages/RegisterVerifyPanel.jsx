import React, { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/firebaseConfig';
import { MailCheck, MailWarning, RefreshCw, Pencil, CheckCircle2, Info, ExternalLink, Loader2, Trash2, LifeBuoy } from 'lucide-react';
import {
    RESEND_COOLDOWN_SECONDS, ESCALATE_AFTER_SENDS, RESEND_LIMIT_PER_HOUR, UNVERIFIED_RETENTION_DAYS,
    maskEmail, normalizeEmail, isPlausibleEmail, suggestEmail, isCampusMailDomain, isGmail, formatWaitT,
    describeAuthError, sendVerification, sendChangeEmailVerification, cooldownRemaining, startCooldown, resendQuota, recordSend, clearSends,
} from '../utils/emailVerification';
import { cancelOwnRegistration } from '../utils/accountLifecycle';
import { confirmAsync } from '../utils/notify';
import { useI18n } from '../i18n/I18nProvider';
import { msg, fromAuthError, waitSeconds, renderMsg } from '../utils/authMessages';
import { rich } from '../utils/richText';

const POLL_MS = 5000;
const POLL_MAX_MS = 25 * 60 * 1000;
const REDIRECT_SECONDS = 4;

// Pembungkus tautan surel untuk teks kamus ([[mail]]...[[/mail]])
const MailLink = ({ children }) => <a href="mailto:bempolteknuklir@gmail.com">{children}</a>;

// Layar setelah pendaftaran. Pengguna TETAP masuk (sesi per-tab) selama layar ini terbuka supaya: (1) tombol "kirim ulang" tidak
// meminta password lagi, (2) halaman otomatis berubah begitu tautan diklik (di ponsel/tab lain), (3) alamat yang salah ketik bisa diganti.
// Sesi diakhiri begitu layar ini ditutup atau berpindah halaman, jadi akun yang belum terverifikasi tidak bisa menjelajah situs.
const RegisterVerifyPanel = ({ user, email, initialSend, recovered, onNavigate, onRestart }) => {
    const { t } = useI18n();
    const [accountEmail, setAccountEmail] = useState(email);       // alamat tempat tautan terakhir dikirim
    const [quota, setQuota] = useState(() => resendQuota(email));  // batas kirim per jam
    const [cancelling, setCancelling] = useState(false);
    const [sendFailedCode, setSendFailedCode] = useState(initialSend && !initialSend.ok ? initialSend.code : null);
    // info/error/changeError menyimpan rujukan kamus ({ key, vars }) yang diterjemahkan saat render (lihat utils/authMessages)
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
        const timer = setInterval(() => { setCooldown(cooldownRemaining(accountEmail)); setQuota(resendQuota(accountEmail)); }, 1000);
        return () => clearInterval(timer);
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
        const timer = setInterval(tick, POLL_MS);
        document.addEventListener('visibilitychange', tick);
        window.addEventListener('focus', tick);
        return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); window.removeEventListener('focus', tick); };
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
        onNavigate('/login', { state: { successMessage: msg('auth.msg.verified'), prefillEmail: user.email || accountEmail } });
    };
    useEffect(() => {
        if (!verified) return undefined;
        const timer = setInterval(() => setRedirectIn((n) => n - 1), 1000);
        return () => clearInterval(timer);
    }, [verified]);
    useEffect(() => {
        if (verified && redirectIn <= 0) goLogin();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [verified, redirectIn]);

    const handleResend = async () => {
        if (busy || cooldown > 0) return;
        const q = resendQuota(accountEmail);
        if (q.remaining === 0) { setQuota(q); setError(msg('auth.verify.resendLimit', { limit: RESEND_LIMIT_PER_HOUR, wait: waitSeconds(q.resetInSec) })); return; }
        setBusy(true); setError(''); setInfo('');
        const res = pendingChange.current
            ? await sendChangeEmailVerification(user, pendingChange.current)
            : await sendVerification(user);
        if (res.ok) {
            recordSend(accountEmail); setQuota(resendQuota(accountEmail));
            startCooldown(accountEmail); setCooldown(RESEND_COOLDOWN_SECONDS);
            setSendFailedCode(null);
            setInfo(msg('auth.verify.resentInfo', { email: maskEmail(accountEmail) }));
        } else {
            const d = describeAuthError({ code: res.code });
            setError(fromAuthError(d));
            setSendFailedCode(res.code);
            if (d.retryable) { startCooldown(accountEmail, 120); setCooldown(120); }
        }
        setBusy(false);
    };

    const handleManualCheck = async () => {
        setChecking(true); setError(''); setInfo('');
        const ok = await checkNow();
        if (!ok) setInfo(msg('auth.verify.notDetected'));
        setChecking(false);
    };

    const suggestion = suggestEmail(newEmail);
    const handleChangeEmail = async (e) => {
        e.preventDefault();
        const target = normalizeEmail(newEmail);
        setChangeError('');
        if (!isPlausibleEmail(target)) return setChangeError(msg('auth.val.emailFormat'));
        if (target === normalizeEmail(user.email || '')) return setChangeError(msg('auth.verify.sameAddress'));
        setBusy(true);
        const res = await sendChangeEmailVerification(user, target);
        setBusy(false);
        if (!res.ok) return setChangeError(fromAuthError(describeAuthError({ code: res.code })));
        pendingChange.current = target;
        recordSend(target); setQuota(resendQuota(target));
        setAccountEmail(target); startCooldown(target); setCooldown(RESEND_COOLDOWN_SECONDS);
        setSendFailedCode(null); setChangeOpen(false); setNewEmail('');
        setError('');
        setInfo(msg('auth.verify.changeSent', { email: maskEmail(target) }));
    };

    // Pendaftaran dibatalkan pemiliknya: hapus profil + akun login supaya email bebas, lalu kembali ke formulir dengan isian terjaga.
    const handleCancel = async () => {
        if (busy || cancelling) return;
        // `danger: true` dinyatakan eksplisit (dulu dideteksi dari kata "Batalkan" pada teks Indonesia) karena teks bisa berbahasa Inggris.
        const yes = await confirmAsync(t('auth.verify.confirmCancel', { email: maskEmail(email) }), {
            danger: true, title: t('auth.confirm.title'), confirmLabel: t('auth.confirm.yes'), cancelLabel: t('auth.confirm.no'),
        });
        if (!yes) return;
        setCancelling(true); setError(''); setInfo('');
        const res = await cancelOwnRegistration(db, user);
        setCancelling(false);
        if (!res.ok) {
            setError(res.code === 'permission-denied'
                ? msg('auth.verify.cancelForbidden')
                : res.code === 'auth/requires-recent-login'
                    ? msg('auth.verify.cancelRecentLogin')
                    : msg('auth.verify.cancelFailed', { code: res.code }));
            return;
        }
        clearSends(email); clearSends(accountEmail);
        onRestart(msg('auth.msg.regCancelled'));
    };

    if (verified) {
        return (
            <div className="verify-panel" data-testid="verify-success">
                <div className="verify-icon ok"><CheckCircle2 size={34} /></div>
                <h1 ref={headingRef} tabIndex={-1}>{t('auth.verify.doneTitle')}</h1>
                <p className="verify-lead">{t('auth.verify.doneLead', { n: Math.max(redirectIn, 0) })}</p>
                <button type="button" className="submit-btn" onClick={goLogin}>{t('auth.verify.doneButton')}</button>
            </div>
        );
    }

    const failed = !!sendFailedCode;
    const failedMsg = failed ? renderMsg(t, fromAuthError(describeAuthError({ code: sendFailedCode }))) : '';
    const canOpenGmail = isGmail(accountEmail);

    return (
        <div className="verify-panel" data-testid="verify-panel">
            <div className={`verify-icon ${failed ? 'warn' : ''}`}>{failed ? <MailWarning size={34} /> : <MailCheck size={34} />}</div>
            <h1 ref={headingRef} tabIndex={-1}>{failed ? t('auth.verify.failedTitle') : t('auth.verify.title')}</h1>

            {failed ? (
                <div className="alert-box warn" role="alert" data-testid="verify-send-failed">
                    <MailWarning size={18} />
                    <span>{rich(t('auth.verify.failedBody', { email: maskEmail(accountEmail), reason: failedMsg }), { b: <strong /> })}</span>
                </div>
            ) : (
                <p className="verify-lead">
                    {rich(t(recovered ? 'auth.verify.leadRecovered' : 'auth.verify.leadNew', { email: maskEmail(accountEmail) }), { email: <strong data-testid="verify-email" /> })}
                </p>
            )}

            {!failed && (
                <ol className="verify-steps">
                    <li><strong>{t('auth.verify.step1')}</strong> {canOpenGmail && <a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer" className="inline-link">{t('auth.verify.openGmail')} <ExternalLink size={12} /></a>}</li>
                    <li>{rich(t('auth.verify.step2'), { b: <strong />, em: <em /> })}</li>
                    <li>{rich(t('auth.verify.step3'), { b: <strong /> })}</li>
                </ol>
            )}

            {isCampusMailDomain(accountEmail) && (
                <div className="alert-box info"><Info size={18} /><span>{rich(t('auth.verify.campusInfo'), { b: <strong /> })}</span></div>
            )}

            <div aria-live="polite">
                {info && <div className="alert-box success" data-testid="verify-info"><CheckCircle2 size={18} /><span>{renderMsg(t, info)}</span></div>}
                {error && <div className="alert-box error" role="alert" data-testid="verify-error"><Info size={18} /><span>{renderMsg(t, error)}</span></div>}
            </div>

            <div className="verify-actions">
                <button type="button" className="submit-btn" onClick={handleResend} disabled={busy || cooldown > 0 || quota.remaining === 0} data-testid="verify-resend">
                    {busy ? <span className="btn-content"><Loader2 size={16} className="spin" /> {t('auth.sending')}</span>
                        : quota.remaining === 0 ? t('auth.verify.limitButton', { wait: formatWaitT(t, quota.resetInSec) })
                        : cooldown > 0 ? t('auth.verify.resendWait', { n: cooldown })
                        : <span className="btn-content"><RefreshCw size={16} /> {t('auth.verify.resend')}</span>}
                </button>
                <button type="button" className="btn-secondary" onClick={handleManualCheck} disabled={checking} data-testid="verify-check">
                    {checking ? t('auth.verify.checking') : t('auth.verify.check')}
                </button>
                <button type="button" className="btn-link" onClick={() => { setChangeOpen((v) => !v); setChangeError(''); }} aria-expanded={changeOpen} data-testid="verify-change-toggle">
                    <Pencil size={14} /> {t('auth.verify.changeToggle')}
                </button>
            </div>

            {(quota.used >= ESCALATE_AFTER_SENDS || quota.remaining === 0) && (
                <div className="verify-help" data-testid="verify-escalate">
                    <h2><LifeBuoy size={16} /> {t('auth.verify.helpTitle')}</h2>
                    <ul>
                        <li>{rich(t('auth.verify.help1'), { em: <em /> })}</li>
                        <li>{rich(t('auth.verify.help2'), { b: <strong /> })}</li>
                        <li>{t('auth.verify.help3')}</li>
                        <li>{rich(t('auth.verify.help4'), { b: <strong /> })}</li>
                        <li>{t('auth.verify.help5')}</li>
                    </ul>
                </div>
            )}

            {changeOpen && (
                <form className="verify-change" onSubmit={handleChangeEmail} noValidate>
                    <label htmlFor="verify-new-email" className="field-label">{t('auth.verify.changeLabel')}</label>
                    <input id="verify-new-email" className="plain-input" type="email" name="new-email" autoComplete="email" maxLength={254}
                        value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="namaanda@gmail.com" />
                    {suggestion && (
                        <div className="field-suggest">{rich(t('auth.suggest', { email: suggestion }), { s: <button type="button" onClick={() => setNewEmail(suggestion)} /> })}</div>
                    )}
                    {changeError && <div className="field-error" role="alert">{renderMsg(t, changeError)}</div>}
                    <button type="submit" className="submit-btn" disabled={busy}>{t('auth.verify.changeSubmit')}</button>
                </form>
            )}

            <div className="verify-cancel">
                <button type="button" className="btn-link danger" onClick={handleCancel} disabled={busy || cancelling} data-testid="verify-cancel">
                    {cancelling ? <><Loader2 size={14} className="spin" /> {t('auth.verify.cancelling')}</> : <><Trash2 size={14} /> {t('auth.verify.cancel')}</>}
                </button>
            </div>

            <p className="verify-foot">
                {rich(t('auth.verify.foot', { days: UNVERIFIED_RETENTION_DAYS }), { mail: <MailLink /> })}
            </p>
        </div>
    );
};

export default RegisterVerifyPanel;
