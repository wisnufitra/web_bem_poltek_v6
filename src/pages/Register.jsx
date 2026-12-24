import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, setPersistence, browserSessionPersistence, updateProfile,
    sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';

import {
    Eye, EyeOff, User, Hash, Mail, Lock, FileText, AlertCircle, CheckCircle2, Circle, ChevronRight, GraduationCap, Loader2, TriangleAlert, Info,
} from 'lucide-react';

import LogoBEM from '../assets/logo-bempoltek.png';
import { createStyleElement } from '../utils/cspSafeStyle';
import PasswordStrengthBar from '../components/PasswordStrengthBar';
import RegisterVerifyPanel from './RegisterVerifyPanel';
import { CSS_STYLES } from './Register.styles';
import { writeDirectoryEntry } from '../utils/userDirectory';
import { broadcastAuthChange } from '../utils/authSync';
import {
    normalizeEmail, suggestEmail, isCampusMailDomain, describeAuthError, sendVerification, startCooldown, maskEmail,
    resendQuota, recordSend, registrationQuota, recordRegistration, cooldownRemaining,
    REGISTER_LIMIT_PER_HOUR, UNVERIFIED_RETENTION_DAYS,
} from '../utils/emailVerification';
import {
    FIELD_ORDER, cleanName, cleanNim, validateFieldKey, validateRegistrationKeys, firstInvalidField, passwordChecks,
} from '../utils/registerValidation';
import { useI18n } from '../i18n/I18nProvider';
import { msg, fromAuthError, waitSeconds, renderMsg } from '../utils/authMessages';
import { rich } from '../utils/richText';
import { PRODI_RESMI, canonicalProdiName } from '../utils/prodi';
import LoginScene from '../components/auth/LoginScene';

const DRAFT_KEY = 'bem:registerDraft';
const PRODI_SUGGESTIONS = PRODI_RESMI;
// Penanda "akun tanpa email" untuk layar "Anda sudah masuk" (teksnya diterjemahkan saat render)
const NO_EMAIL = '(no-email)';

// Draf isian (TANPA password) bertahan saat halaman dimuat ulang/ponsel berpindah aplikasi untuk membuka email.
const loadDraft = () => {
    try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') || {}; } catch (e) { return {}; }
};
const saveDraft = (d) => { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch (e) { /* abaikan */ } };
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) { /* abaikan */ } };

// Jeda sebelum "Kirim ulang" boleh ditekan: 60 dtk bila email baru saja terkirim, 120 dtk bila kena batas laju; bila gagal karena
// sebab lain, pengguna boleh langsung mencoba lagi.
const startSendCooldown = (email, sent) => {
    if (sent && sent.ok) startCooldown(email);
    else if (sent && sent.code === 'auth/too-many-requests') startCooldown(email, 120);
};

const buildProfile = (user, c, sent) => ({
    uid: user.uid,
    namaTampilan: c.nama,
    email: user.email,
    nim: c.nim,
    prodi: c.prodi,
    programStudi: c.prodi, // kompatibilitas
    instagram: '',
    linkedin: '',
    role_global: 'mahasiswa',
    registration_note: c.catatan,
    assignments: [],
    foto: '',
    isVerifiedStudent: false, // persetujuan admin/KPU (terpisah dari verifikasi email)
    // Hasil pengiriman email verifikasi dari browser pendaftar: membantu admin membedakan "email gagal dikirim" dari "terkirim tapi tidak terbaca".
    verifikasiEmail: { terkirim: !!(sent && sent.ok), kode: sent && !sent.ok ? sent.code : null, at: serverTimestamp() },
    createdAt: serverTimestamp(),
});

// `error` = KUNCI kamus pesan galat kolom (dari registerValidation); diterjemahkan di sini saat render.
const Field = ({ id, label, error, hint, children }) => {
    const { t } = useI18n();
    return (
        <div className={`field ${error ? 'has-error' : ''}`}>
            <label htmlFor={id} className="field-label">{label}</label>
            {children}
            {error ? <div className="field-error" id={`${id}-err`} role="alert"><AlertCircle size={13} /> {t(error)}</div>
                : hint ? <div className="field-hint" id={`${id}-hint`}>{hint}</div> : null}
        </div>
    );
};

const Register = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useI18n();
    const draft = useRef(loadDraft()).current;

    const [nama, setNama] = useState(draft.nama || '');
    const [nim, setNim] = useState(draft.nim || '');
    const [prodi, setProdi] = useState(draft.prodi || '');
    const [email, setEmail] = useState(draft.email || '');
    const [catatan, setCatatan] = useState(draft.catatan || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [termsAccepted, setTermsAccepted] = useState(false);

    const [touched, setTouched] = useState({});
    const [fieldErrors, setFieldErrors] = useState({}); // kunci kamus per kolom
    // error/notice/resetState.error menyimpan rujukan kamus ({ key, vars }) atau teks mentah; diterjemahkan saat render (utils/authMessages)
    const [error, setError] = useState('');
    const [existing, setExisting] = useState(null); // 'verified' | 'other' : email sudah terdaftar
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const [reg, setReg] = useState(null); // { user, email, sent, recovered } -> layar "cek email"
    const [notice, setNotice] = useState((location.state && location.state.notice) || '');
    const [resetState, setResetState] = useState({ busy: false, done: false, error: '' });
    const [signedInAs, setSignedInAs] = useState(null);
    const submitting = useRef(false);
    const alertRef = useRef(null);
    const [alertTick, setAlertTick] = useState(0);

    // Pesan hasil dari server muncul di ATAS formulir sementara tombol kirim ada di bawah: tanpa ini pengguna tidak melihat apa pun.
    // Gulir pelan ke pesan dan pindahkan fokus ke sana (pembaca layar juga membacakannya). Pesan validasi kolom TIDAK lewat sini:
    // untuk itu fokus justru dipindah ke kolom yang salah.
    const showAlert = (message, kind = null) => {
        setError(message);
        setExisting(kind);
        if (kind) {
            setTouched((prev) => ({ ...prev, email: true }));
            setFieldErrors((fe) => ({ ...fe, email: 'auth.reg.emailTakenField' }));
        }
        setAlertTick((n) => n + 1);
    };
    useEffect(() => {
        if (!alertTick || !alertRef.current) return;
        const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // 'start' + scroll-margin-top (CSS): awal pesan berhenti tepat di bawah Navbar yang menempel, tidak terpotong pada layar pendek
        alertRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        alertRef.current.focus({ preventScroll: true });
    }, [alertTick]);

    const input = { nama, nim, prodi, email, password, confirmPassword, terms: termsAccepted };
    const passwordStrength = Math.min(100, (password.length > 5 ? 20 : 0) + (password.length > 8 ? 20 : 0) + (/\d/.test(password) ? 20 : 0)
        + (/[A-Z]/.test(password) ? 20 : 0) + (/[^A-Za-z0-9]/.test(password) ? 20 : 0));
    const emailSuggestion = touched.email ? suggestEmail(email) : null;

    useEffect(() => {
        const styleElement = createStyleElement();
        styleElement.innerHTML = CSS_STYLES;
        document.head.appendChild(styleElement);
        return () => { document.head.removeChild(styleElement); };
    }, []);

    useEffect(() => { saveDraft({ nama, nim, prodi, email, catatan }); }, [nama, nim, prodi, email, catatan]);

    // Orang yang sudah masuk tidak perlu (dan tidak boleh tanpa sengaja) membuat akun lain di tab yang sama.
    useEffect(() => {
        let cancelled = false;
        (auth.authStateReady ? auth.authStateReady() : Promise.resolve()).then(() => {
            if (!cancelled && auth.currentUser) setSignedInAs(auth.currentUser.email || NO_EMAIL);
        }).catch(() => {});
        return () => { cancelled = true; };
    }, []);

    const blur = (field) => {
        setTouched((prev) => ({ ...prev, [field]: true }));
        const m = validateFieldKey(field, input);
        setFieldErrors((e) => { const n = { ...e }; if (m) n[field] = m; else delete n[field]; return n; });
    };
    // Setelah sekali ditandai salah, koreksi diperiksa langsung saat mengetik
    const liveClear = (field, nextInput) => {
        if (!fieldErrors[field] && !(field === 'password' && touched.confirmPassword)) return;
        const m = validateFieldKey(field, nextInput);
        setFieldErrors((e) => { const n = { ...e }; if (m) n[field] = m; else delete n[field]; return n; });
        if (field === 'password' && touched.confirmPassword) {
            const cm = validateFieldKey('confirmPassword', nextInput);
            setFieldErrors((e) => { const n = { ...e }; if (cm) n.confirmPassword = cm; else delete n.confirmPassword; return n; });
        }
    };
    const setters = {
        nama: (v) => { setNama(v); liveClear('nama', { ...input, nama: v }); },
        nim: (v) => { setNim(v); liveClear('nim', { ...input, nim: v }); },
        prodi: (v) => { setProdi(v); liveClear('prodi', { ...input, prodi: v }); },
        email: (v) => { setEmail(v); setExisting(null); setResetState({ busy: false, done: false, error: '' }); liveClear('email', { ...input, email: v }); },
        password: (v) => { setPassword(v); liveClear('password', { ...input, password: v }); },
        confirmPassword: (v) => { setConfirmPassword(v); liveClear('confirmPassword', { ...input, confirmPassword: v }); },
    };
    const checkCaps = (ev) => setCapsLock(!!(ev.getModifierState && ev.getModifierState('CapsLock')));

    // Membuat dokumen profil. Bila gagal, akun Auth yang baru dibuat dihapus agar email tidak "terkunci" tanpa profil.
    // `rollback=false` untuk akun LAMA yang profilnya hilang (dipulihkan): kegagalan tidak boleh menghapus akun yang sudah ada.
    const createProfileOrRollback = async (user, clean, sent, rollback = true) => {
        try {
            await setDoc(doc(db, 'users', user.uid), buildProfile(user, clean, sent));
            await writeDirectoryEntry(user.uid, clean.nama);
        } catch (profileError) {
            console.error('Gagal membuat profil Firestore' + (rollback ? ', menghapus akun Auth yang orphan:' : ':'), profileError);
            if (rollback) { try { await user.delete(); } catch (deleteError) { console.error('Gagal menghapus akun Auth orphan:', deleteError); } }
            throw profileError;
        }
    };

    // Email sudah dipakai: bila password yang diketik cocok dan akunnya belum terverifikasi, ini orang yang sama yang belum menerima
    // email. Pulihkan (kirim ulang) alih-alih menolaknya dengan jalan buntu.
    const recoverExistingAccount = async (clean) => {
        try {
            const cred = await signInWithEmailAndPassword(auth, clean.email, password);
            const u = cred.user;
            // Akun login ada tetapi profilnya hilang (dihapus admin / pendaftaran terputus): buat lagi dari isian ini, tanpa menghapus akun.
            const profileSnap = await getDoc(doc(db, 'users', u.uid));
            const healed = !profileSnap.exists();
            if (healed) await createProfileOrRollback(u, clean, null, false);
            if (u.emailVerified) {
                await signOut(auth);
                if (healed) {
                    clearDraft();
                    navigate('/login', { state: { successMessage: msg('auth.msg.profileRestored'), prefillEmail: clean.email } });
                    return;
                }
                showAlert(msg('auth.reg.alreadyVerified'), 'verified');
                return;
            }
            // batas kirim per jam berlaku juga di jalur ini (kalau habis, jangan memicu pengiriman lagi)
            const sent = resendQuota(clean.email).remaining > 0 ? await sendVerification(u) : { ok: false, code: 'auth/too-many-requests' };
            if (sent.ok) recordSend(clean.email);
            startSendCooldown(clean.email, sent);
            clearDraft();
            setReg({ user: u, email: clean.email, sent, recovered: true });
        } catch (e) {
            try { await signOut(auth); } catch (e2) { /* abaikan */ }
            if (e && (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password')) {
                showAlert(msg('auth.reg.otherPassword'), 'other');
            } else {
                showAlert(fromAuthError(describeAuthError(e)));
            }
        }
    };

    // Email terdaftar atas nama orang lain/dengan password yang tak diingat: pemilik KOTAK MASUK email itulah yang berhak, jadi bukti
    // kepemilikan dilakukan lewat tautan atur ulang password (bukan lewat penghapusan oleh pihak lain). Ini juga yang mencegah seseorang
    // "mengunci" email orang lain dengan mendaftar lebih dulu.
    const handleSendReset = async () => {
        const target = normalizeEmail(email);
        const wait = cooldownRemaining('reset:' + target);
        if (wait > 0) return setResetState({ busy: false, done: false, error: msg('auth.reg.resetWait', { n: wait }) });
        setResetState({ busy: true, done: false, error: '' });
        try {
            await sendPasswordResetEmail(auth, target);
            startCooldown('reset:' + target);
            setResetState({ busy: false, done: true, error: '' });
        } catch (e) {
            setResetState({ busy: false, done: false, error: fromAuthError(describeAuthError(e)) });
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (submitting.current) return;

        const errors = validateRegistrationKeys(input);
        setTouched(Object.fromEntries(FIELD_ORDER.map((f) => [f, true])));
        setFieldErrors(errors);
        const first = firstInvalidField(errors);
        if (first) {
            setError(msg('auth.reg.fixFields'));
            const el = document.getElementById(`reg-${first}`);
            if (el && el.focus) el.focus();
            return;
        }

        const clean = {
            nama: cleanName(nama), nim: cleanNim(nim), prodi: canonicalProdiName(cleanName(prodi)), email: normalizeEmail(email), catatan: catatan.trim().slice(0, 500),
        };
        // Rem ringan per browser (salah-klik, spam ringan). Perlindungan sebenarnya ada di sisi server (batas Firebase per IP).
        const regQuota = registrationQuota();
        if (regQuota.remaining === 0) {
            showAlert(msg('auth.reg.quota', { limit: REGISTER_LIMIT_PER_HOUR, wait: waitSeconds(regQuota.resetInSec) }));
            return;
        }
        submitting.current = true;
        setLoading(true); setError(''); setExisting(null); setNotice('');
        let keepSession = false;
        try {
            // Sesi pendaftaran hanya hidup di tab ini (hilang saat tab ditutup)
            await setPersistence(auth, browserSessionPersistence);
            let user;
            try {
                user = (await createUserWithEmailAndPassword(auth, clean.email, password)).user;
            } catch (createError) {
                if (createError && createError.code === 'auth/email-already-in-use') { await recoverExistingAccount(clean); keepSession = true; return; }
                throw createError;
            }

            // Kirim email DULU lalu catat hasilnya di profil. Kegagalan kirim TIDAK menggagalkan pendaftaran: akun sudah sah dan
            // layar berikutnya menawarkan "Kirim ulang email".
            // Nama dipakai template email Firebase ("Hello %DISPLAY_NAME%"); tanpa ini sapaan di email kosong. Tidak memblokir pendaftaran.
            try { await updateProfile(user, { displayName: clean.nama }); } catch (nameError) { console.warn('displayName tidak diset:', nameError && nameError.code); }
            const sent = await sendVerification(user);
            await createProfileOrRollback(user, clean, sent);
            recordRegistration();
            if (sent.ok) recordSend(clean.email);
            startSendCooldown(clean.email, sent);
            clearDraft();
            keepSession = true;
            setReg({ user, email: clean.email, sent, recovered: false });
        } catch (err) {
            console.error('Register Error:', err);
            const fromAuth = err && typeof err.code === 'string' && err.code.startsWith('auth/');
            showAlert(fromAuth ? fromAuthError(describeAuthError(err)) : msg('auth.reg.saveFailed'));
        } finally {
            if (!keepSession) { try { await signOut(auth); } catch (e2) { /* abaikan */ } }
            submitting.current = false;
            setLoading(false);
        }
    };

    if (reg) {
        return (
            <div className="register-page has-scene">
                <LoginScene />
                <div className="register-card">
                    <div className="card-header"><img src={LogoBEM} alt={t('auth.logoAlt')} className="logo" /></div>
                    <RegisterVerifyPanel user={reg.user} email={reg.email} initialSend={reg.sent} recovered={reg.recovered} onNavigate={navigate}
                        onRestart={(msgRef) => { setReg(null); setNotice(msgRef); setError(''); setExisting(null); setResetState({ busy: false, done: false, error: '' }); setAlertTick((n) => n + 1); }} />
                </div>
            </div>
        );
    }

    if (signedInAs) {
        return (
            <div className="register-page has-scene">
                <LoginScene />
                <div className="register-card" data-testid="register-signed-in">
                    <div className="card-header">
                        <img src={LogoBEM} alt={t('auth.logoAlt')} className="logo" />
                        <h1>{t('auth.reg.alreadySignedIn')}</h1>
                        <p>{rich(t('auth.reg.signedInAs', { email: signedInAs === NO_EMAIL ? t('auth.reg.thisAccount') : signedInAs }), { b: <strong /> })}</p>
                    </div>
                    <div className="verify-actions">
                        <button type="button" className="submit-btn" onClick={() => navigate('/admin')}>{t('auth.reg.toDashboard')}</button>
                        <button type="button" className="btn-secondary" onClick={() => signOut(auth).then(() => { broadcastAuthChange('logout'); setSignedInAs(null); })}>{t('auth.reg.signOutRegister')}</button>
                    </div>
                </div>
            </div>
        );
    }

    const err = (f) => (touched[f] ? fieldErrors[f] : undefined);
    const pwChecks = passwordChecks(password);
    const passwordsMatch = confirmPassword.length > 0 && confirmPassword === password;

    return (
        <div className="register-page has-scene">
                <LoginScene />
            <div className="register-card">
                <div className="card-header">
                    <img src={LogoBEM} alt={t('auth.logoAlt')} className="logo" />
                    <h1>{t('auth.reg.title')}</h1>
                    <p>{t('auth.reg.subtitle')}</p>
                </div>

                <div ref={alertRef} tabIndex={-1} className="alert-zone" data-testid="register-alert-zone">
                {notice && (
                    <div className="alert-box success" role="status" data-testid="register-notice"><CheckCircle2 size={18} /><span>{renderMsg(t, notice)}</span></div>
                )}

                {error && (
                    <div className="alert-box error" role="alert" data-testid="register-error">
                        <AlertCircle size={18} />
                        <div>
                            <span>{renderMsg(t, error)}</span>
                            {existing === 'verified' && (
                                <div className="alert-links"><Link to="/login">{t('auth.reg.linkLogin')}</Link> · <Link to="/forgot-password">{t('auth.reg.linkForgot')}</Link></div>
                            )}
                            {existing === 'other' && (
                                <div className="alert-links">
                                    {rich(t('auth.reg.otherIntro'), { login: <Link to="/login" />, em: <em /> })}
                                    <div className="reset-box" data-testid="register-reset-box">
                                        {resetState.done
                                            ? <span role="status" data-testid="register-reset-done">{t('auth.reg.resetDone', { email: maskEmail(normalizeEmail(email)) })}</span>
                                            : <>{rich(t('auth.reg.resetIntro'), { b: <strong /> })}
                                                <div><button type="button" onClick={handleSendReset} disabled={resetState.busy}>{resetState.busy ? t('auth.sending') : t('auth.reg.resetButton')}</button></div>
                                            </>}
                                        {resetState.error && <div role="alert" style={{ marginTop: 6 }}>{renderMsg(t, resetState.error)}</div>}
                                        <div style={{ marginTop: 6, fontSize: '0.78rem', opacity: 0.85 }}>{t('auth.reg.cleanupNote', { days: UNVERIFIED_RETENTION_DAYS })}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                </div>

                <form onSubmit={handleRegister} className="register-form" noValidate>
                    <div className="form-section">
                        <span className="section-label">{t('auth.reg.sectionAcademic')}</span>

                        <Field id="reg-nama" label={t('auth.reg.nameLabel')} error={err('nama')}>
                            <div className="input-wrapper">
                                <User size={18} className="input-icon" />
                                <input id="reg-nama" name="name" maxLength={100} type="text" autoComplete="name" placeholder={t('auth.reg.namePlaceholder')}
                                    value={nama} onChange={(e) => setters.nama(e.target.value)} onBlur={() => blur('nama')}
                                    aria-invalid={!!err('nama')} aria-describedby={err('nama') ? 'reg-nama-err' : undefined} required />
                            </div>
                        </Field>

                        <div className="input-grid">
                            <Field id="reg-nim" label={t('auth.reg.nimLabel')} error={err('nim')}>
                                <div className="input-wrapper">
                                    <Hash size={18} className="input-icon" />
                                    <input id="reg-nim" name="nim" maxLength={24} type="text" inputMode="text" autoComplete="off" placeholder={t('auth.reg.nimPlaceholder')}
                                        value={nim} onChange={(e) => setters.nim(e.target.value)} onBlur={() => blur('nim')}
                                        aria-invalid={!!err('nim')} aria-describedby={err('nim') ? 'reg-nim-err' : undefined} required />
                                </div>
                            </Field>
                            <Field id="reg-prodi" label={t('auth.reg.prodiLabel')} error={err('prodi')}>
                                <div className="input-wrapper">
                                    <GraduationCap size={18} className="input-icon" />
                                    <input id="reg-prodi" name="prodi" maxLength={100} type="text" list="reg-prodi-list" autoComplete="off" placeholder={t('auth.reg.prodiPlaceholder')}
                                        value={prodi} onChange={(e) => setters.prodi(e.target.value)} onBlur={() => blur('prodi')}
                                        aria-invalid={!!err('prodi')} aria-describedby={err('prodi') ? 'reg-prodi-err' : undefined} required />
                                    <datalist id="reg-prodi-list">{PRODI_SUGGESTIONS.map((p) => <option key={p} value={p} />)}</datalist>
                                </div>
                            </Field>
                        </div>
                    </div>

                    <div className="form-section">
                        <span className="section-label">{t('auth.reg.sectionAccount')}</span>

                        <Field id="reg-email" label={t('auth.reg.emailLabel')} error={err('email')}
                            hint={t('auth.reg.emailHint')}>
                            <div className="input-wrapper">
                                <Mail size={18} className="input-icon" />
                                <input id="reg-email" name="email" maxLength={254} type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
                                    placeholder="namaanda@gmail.com" value={email} onChange={(e) => setters.email(e.target.value)} onBlur={() => blur('email')}
                                    aria-invalid={!!err('email')} aria-describedby={err('email') ? 'reg-email-err' : 'reg-email-hint'} required />
                            </div>
                            {emailSuggestion && (
                                <div className="field-suggest" data-testid="email-suggestion">{rich(t('auth.suggest', { email: emailSuggestion }), { s: <button type="button" onClick={() => { setEmail(emailSuggestion); setExisting(null); }} /> })}</div>
                            )}
                            {isCampusMailDomain(email) && !err('email') && (
                                <div className="field-warn"><TriangleAlert size={13} /> {t('auth.reg.campusWarn')}</div>
                            )}
                        </Field>

                        <div className="input-grid">
                            <Field id="reg-password" label={t('auth.passwordLabel')} error={err('password')}>
                                <div className="input-wrapper">
                                    <Lock size={18} className="input-icon" />
                                    <input id="reg-password" name="new-password" className="has-toggle" type={showPassword ? 'text' : 'password'} autoComplete="new-password" maxLength={128}
                                        value={password} onChange={(e) => setters.password(e.target.value)} onBlur={() => blur('password')}
                                        onKeyUp={checkCaps} onKeyDown={checkCaps}
                                        aria-invalid={!!err('password')} aria-describedby={err('password') ? 'reg-password-err' : 'reg-password-rules'} required />
                                    <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)} aria-pressed={showPassword} aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}>
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </Field>
                            <Field id="reg-confirmPassword" label={t('auth.reg.confirmLabel')} error={err('confirmPassword')}>
                                <div className="input-wrapper">
                                    <Lock size={18} className="input-icon" />
                                    <input id="reg-confirmPassword" name="confirm-password" className="has-toggle" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" maxLength={128}
                                        value={confirmPassword} onChange={(e) => setters.confirmPassword(e.target.value)} onBlur={() => blur('confirmPassword')}
                                        onKeyUp={checkCaps} onKeyDown={checkCaps}
                                        aria-invalid={!!err('confirmPassword')} aria-describedby={err('confirmPassword') ? 'reg-confirmPassword-err' : undefined} required />
                                    <button type="button" className="toggle-password" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-pressed={showConfirmPassword} aria-label={showConfirmPassword ? t('auth.reg.hideConfirm') : t('auth.reg.showConfirm')}>
                                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                {passwordsMatch && !err('confirmPassword') && <div className="field-ok"><CheckCircle2 size={13} /> {t('auth.reg.passwordsMatch')}</div>}
                            </Field>
                        </div>
                        {capsLock && <div className="field-warn"><TriangleAlert size={13} /> {t('auth.reg.capsOn')}</div>}
                        {password.length > 0 && (
                            <>
                                <ul className="pw-rules" id="reg-password-rules" aria-label={t('auth.reg.rulesLabel')}>
                                    {pwChecks.map((c) => (
                                        <li key={c.key} className={c.ok ? 'ok' : ''}>{c.ok ? <CheckCircle2 size={13} /> : <Circle size={13} />} {t(c.key)}</li>
                                    ))}
                                </ul>
                                <PasswordStrengthBar score={passwordStrength}
                                    texts={{ great: t('auth.strength.great'), strong: t('auth.strength.strong'), fair: t('auth.strength.fair'), weak: t('auth.strength.weak') }} />
                            </>
                        )}
                    </div>

                    <div className="form-section">
                        <div className="label-with-badge">
                            <label htmlFor="reg-catatan" className="section-label">{t('auth.reg.notesLabel')}</label>
                            <span className="badge-optional">{t('auth.reg.optional')}</span>
                        </div>
                        <div className="textarea-wrapper">
                            <FileText size={18} className="textarea-icon" />
                            <textarea id="reg-catatan" name="catatan" maxLength={500}
                                placeholder={t('auth.reg.notesPlaceholder')}
                                value={catatan} onChange={(e) => setCatatan(e.target.value)} rows="4" />
                        </div>
                    </div>

                    <div className={`terms-wrapper ${err('terms') ? 'has-error' : ''}`}>
                        <label className="checkbox-container">
                            <input id="reg-terms" type="checkbox" checked={termsAccepted}
                                onChange={(e) => { setTermsAccepted(e.target.checked); setTouched((prev) => ({ ...prev, terms: true })); setFieldErrors((fe) => { const n = { ...fe }; if (e.target.checked) delete n.terms; return n; }); }}
                                aria-invalid={!!err('terms')} />
                            <span className="checkmark">{termsAccepted && <CheckCircle2 size={14} color="white" strokeWidth={3} />}</span>
                            <span className="terms-text">{rich(t('auth.reg.terms'), { terms: <Link to="/terms" />, privacy: <Link to="/kebijakan-privasi" /> })}</span>
                        </label>
                        {err('terms') && <div className="field-error" role="alert"><AlertCircle size={13} /> {t(err('terms'))}</div>}
                    </div>

                    <button type="submit" className={`submit-btn ${loading ? 'disabled' : ''}`} disabled={loading} data-testid="register-submit">
                        {loading ? <span className="btn-content"><Loader2 size={18} className="spin" /> {t('auth.reg.creating')}</span>
                            : <div className="btn-content">{t('auth.reg.submit')} <ChevronRight size={18} /></div>}
                    </button>
                    <p className="submit-note"><Info size={13} /> {t('auth.reg.submitNote', { days: UNVERIFIED_RETENTION_DAYS })}</p>
                </form>

                <div className="card-footer">
                    <p>{rich(t('auth.reg.haveAccount'), { login: <Link to="/login" /> })}</p>
                    <div className="copyright">{t('auth.copyright', { year: 2026 })}</div>
                </div>
            </div>
        </div>
    );
};

export default Register;
