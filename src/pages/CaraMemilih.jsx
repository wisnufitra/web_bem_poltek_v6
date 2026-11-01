// src/pages/CaraMemilih.jsx -- panduan pemilih (publik, dwibahasa). Halaman statis: tidak membaca Firestore dan tidak menyentuh alur memilih.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Vote, UserPlus, MailCheck, Clock3, ListChecks, BarChart3, Megaphone, Smartphone, MapPin,
    CheckCircle2, ShieldCheck, ChevronDown, Copy, LogIn, ArrowRight, AlertTriangle, ClipboardCheck
} from 'lucide-react';
import InlineCss from '../components/common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';
import { notify } from '../utils/notify';
import { CSS_STYLES } from './CaraMemilih.styles';

// Enam langkah: ikon + penanda waktu (sebelum / hari-H / sesudah). Teks ada di kamus `vote`.
const STEPS = [
    { id: 's1', Icon: UserPlus, when: 'before' },
    { id: 's2', Icon: MailCheck, when: 'before' },
    { id: 's3', Icon: Clock3, when: 'before' },
    { id: 's4', Icon: ListChecks, when: 'before' },
    { id: 's5', Icon: Vote, when: 'day' },
    { id: 's6', Icon: BarChart3, when: 'after' },
];
const ONLINE_KEYS = ['vote.paths.online.p1', 'vote.paths.online.p2', 'vote.paths.online.p3', 'vote.paths.online.p4', 'vote.paths.online.p5', 'vote.paths.online.p6'];
const TPS_KEYS = ['vote.paths.tps.p1', 'vote.paths.tps.p2', 'vote.paths.tps.p3', 'vote.paths.tps.p4', 'vote.paths.tps.p5'];
const PREP_KEYS = ['vote.prep.i1', 'vote.prep.i2', 'vote.prep.i3', 'vote.prep.i4', 'vote.prep.i5', 'vote.prep.i6'];
const TIPS_KEYS = ['vote.tips.i1', 'vote.tips.i2', 'vote.tips.i3', 'vote.tips.i4', 'vote.tips.i5'];
const FAQ_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const TABS = ['online', 'tps'];

const CaraMemilih = () => {
    const { t } = useI18n();
    const [path, setPath] = useState('online');
    const tabRefs = useRef({});
    const host = typeof window !== 'undefined' && window.location ? window.location.host : '';

    useEffect(() => { document.title = `${t('vote.meta.title')} | BEM Poltek Nuklir`; }, [t]);

    // Tab dapat dioperasikan dengan panah kiri/kanan, Home, dan End (pola WAI-ARIA tabs).
    const onTabKeyDown = (e) => {
        const i = TABS.indexOf(path);
        let next = null;
        if (e.key === 'ArrowRight') next = TABS[(i + 1) % TABS.length];
        else if (e.key === 'ArrowLeft') next = TABS[(i - 1 + TABS.length) % TABS.length];
        else if (e.key === 'Home') next = TABS[0];
        else if (e.key === 'End') next = TABS[TABS.length - 1];
        if (!next) return;
        e.preventDefault();
        setPath(next);
        if (tabRefs.current[next]) tabRefs.current[next].focus();
    };

    const copyLink = () => {
        const url = window.location.href;
        if (!navigator.clipboard || !navigator.clipboard.writeText) { notify(t('vote.cta.copyFail')); return; }
        navigator.clipboard.writeText(url).then(() => notify(t('vote.cta.copied'))).catch(() => notify(t('vote.cta.copyFail')));
    };

    const activeKeys = path === 'online' ? ONLINE_KEYS : TPS_KEYS;

    return (
        <div className="cm-page">
            <header className="cm-hero">
                <div className="cm-wrap">
                    <span className="cm-eyebrow"><Vote size={15} aria-hidden="true" />{t('vote.eyebrow')}</span>
                    <h1 className="cm-title">{t('vote.title')}</h1>
                    <p className="cm-subtitle">{t('vote.subtitle')}</p>
                    <div className="cm-cta-row">
                        <Link to="/login" className="cm-btn cm-btn-primary"><LogIn size={18} aria-hidden="true" />{t('vote.cta.login')}</Link>
                        <Link to="/register" className="cm-btn cm-btn-ghost"><UserPlus size={18} aria-hidden="true" />{t('vote.cta.register')}</Link>
                        <Link to="/admin/pemilihan" className="cm-btn cm-btn-ghost"><ListChecks size={18} aria-hidden="true" />{t('vote.cta.list')}</Link>
                        <button type="button" className="cm-btn cm-btn-link" onClick={copyLink}><Copy size={16} aria-hidden="true" />{t('vote.cta.copy')}</button>
                    </div>
                </div>
            </header>

            <div className="cm-chips-bar">
                <nav className="cm-chips" aria-label={t('vote.nav.label')}>
                    <a className="cm-chip" href="#langkah">{t('vote.nav.steps')}</a>
                    <a className="cm-chip" href="#jalur">{t('vote.nav.paths')}</a>
                    <a className="cm-chip" href="#persiapan">{t('vote.nav.prep')}</a>
                    <a className="cm-chip" href="#tanya-jawab">{t('vote.nav.faq')}</a>
                </nav>
            </div>

            <div className="cm-main">
                <div className="cm-wrap">
                    <aside className="cm-notice" role="note">
                        <span className="cm-notice-icon"><Megaphone size={20} aria-hidden="true" /></span>
                        <div>
                            <h2 className="cm-notice-title">{t('vote.notice.title')}</h2>
                            <p className="cm-notice-desc">{t('vote.notice.desc')}</p>
                            <Link to="/pengumuman" className="cm-textlink">{t('vote.notice.link')}<ArrowRight size={16} aria-hidden="true" /></Link>
                        </div>
                    </aside>

                    <section id="langkah" className="cm-section" aria-labelledby="cm-h-langkah">
                        <h2 id="cm-h-langkah" className="cm-h2">{t('vote.steps.title')}</h2>
                        <p className="cm-lead">{t('vote.steps.lead')}</p>
                        <ol className="cm-steps">
                            {STEPS.map(({ id, Icon, when }, i) => (
                                <li key={id} className={`cm-step is-${when}`}>
                                    <span className="cm-step-num" aria-hidden="true">{i + 1}</span>
                                    <div className="cm-step-card">
                                        <div className="cm-step-top">
                                            <span className="cm-step-icon"><Icon size={20} aria-hidden="true" /></span>
                                            <h3 className="cm-step-title">{t(`vote.steps.${id}.title`)}</h3>
                                            <span className="cm-tag">{t(`vote.steps.tag.${when}`)}</span>
                                        </div>
                                        <p className="cm-step-body">{t(`vote.steps.${id}.body`)}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section id="jalur" className="cm-section" aria-labelledby="cm-h-jalur">
                        <h2 id="cm-h-jalur" className="cm-h2">{t('vote.paths.title')}</h2>
                        <p className="cm-lead">{t('vote.paths.lead')}</p>
                        <div className="cm-tabs" role="tablist" aria-label={t('vote.paths.tablist')} onKeyDown={onTabKeyDown}>
                            <button type="button" role="tab" id="cm-tab-online" aria-controls="cm-panel" aria-selected={path === 'online'} tabIndex={path === 'online' ? 0 : -1}
                                ref={(el) => { tabRefs.current.online = el; }} className="cm-tab" onClick={() => setPath('online')}>
                                <Smartphone size={18} aria-hidden="true" />{t('vote.paths.tab.online')}
                            </button>
                            <button type="button" role="tab" id="cm-tab-tps" aria-controls="cm-panel" aria-selected={path === 'tps'} tabIndex={path === 'tps' ? 0 : -1}
                                ref={(el) => { tabRefs.current.tps = el; }} className="cm-tab" onClick={() => setPath('tps')}>
                                <MapPin size={18} aria-hidden="true" />{t('vote.paths.tab.tps')}
                            </button>
                        </div>
                        <div className="cm-panel" id="cm-panel" role="tabpanel" aria-labelledby={`cm-tab-${path}`}>
                            <h3 className="cm-panel-heading">{t(`vote.paths.${path}.heading`)}</h3>
                            <ol className="cm-ol">
                                {activeKeys.map((k) => <li key={k}>{t(k)}</li>)}
                            </ol>
                            {path === 'tps' && (
                                <div className="cm-warn" role="note"><AlertTriangle size={18} aria-hidden="true" /><span>{t('vote.paths.tps.warn')}</span></div>
                            )}
                        </div>
                    </section>

                    <section id="persiapan" className="cm-section" aria-label={t('vote.nav.prep')}>
                        <div className="cm-cards">
                            <div className="cm-card">
                                <h2 className="cm-card-title"><ClipboardCheck size={22} aria-hidden="true" />{t('vote.prep.title')}</h2>
                                <ul className="cm-list">
                                    {PREP_KEYS.map((k) => <li key={k}><CheckCircle2 size={18} aria-hidden="true" /><span>{t(k)}</span></li>)}
                                </ul>
                            </div>
                            <div className="cm-card is-secure">
                                <h2 className="cm-card-title"><ShieldCheck size={22} aria-hidden="true" />{t('vote.tips.title')}</h2>
                                <ul className="cm-list">
                                    {TIPS_KEYS.map((k) => <li key={k}><ShieldCheck size={18} aria-hidden="true" /><span>{t(k, { host })}</span></li>)}
                                </ul>
                            </div>
                        </div>
                    </section>

                    <section id="tanya-jawab" className="cm-section" aria-labelledby="cm-h-faq">
                        <h2 id="cm-h-faq" className="cm-h2">{t('vote.faq.title')}</h2>
                        <div className="cm-faq">
                            {FAQ_IDS.map((n) => (
                                <details key={n} className="cm-faq-item">
                                    <summary className="cm-faq-q">
                                        <span>{t(`vote.faq.q${n}`)}</span>
                                        <ChevronDown size={20} className="cm-faq-chevron" aria-hidden="true" />
                                    </summary>
                                    <p className="cm-faq-a">{t(`vote.faq.a${n}`)}</p>
                                </details>
                            ))}
                        </div>
                    </section>

                    <section className="cm-help" aria-labelledby="cm-h-help">
                        <div className="cm-help-text">
                            <h2 id="cm-h-help" className="cm-help-title">{t('vote.help.title')}</h2>
                            <p className="cm-help-desc">{t('vote.help.desc')}</p>
                        </div>
                        <div className="cm-help-actions">
                            <Link to="/pengumuman" className="cm-btn cm-btn-primary"><Megaphone size={18} aria-hidden="true" />{t('vote.help.link')}</Link>
                            <Link to="/register" className="cm-btn cm-btn-ghost"><UserPlus size={18} aria-hidden="true" />{t('vote.help.register')}</Link>
                        </div>
                    </section>

                    <p className="cm-updated">{t('vote.updated')}</p>
                </div>
            </div>
            <InlineCss css={CSS_STYLES} />
        </div>
    );
};

export default CaraMemilih;
