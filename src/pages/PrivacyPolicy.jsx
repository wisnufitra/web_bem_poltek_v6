// src/pages/PrivacyPolicy.jsx — Kebijakan Privasi (publik, dwibahasa lewat kamus `privacy.*`)
import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import InlineCss from '../components/common/InlineCss';

const CONTACT_EMAIL = 'bempolteknuklir@gmail.com';

const CSS = `
.pv-page { background:#f8fafc; min-height:100vh; display:flex; justify-content:center; padding:clamp(16px,5vw,40px) clamp(12px,4vw,20px); box-sizing:border-box; }
.pv-card { max-width:800px; width:100%; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:clamp(20px,5vw,40px); box-shadow:0 4px 6px -1px rgba(0,0,0,.05); box-sizing:border-box; align-self:flex-start; }
.pv-card h1 { text-align:center; color:#1e293b; margin:0 0 8px; font-size:1.8rem; font-weight:700; }
.pv-updated { text-align:center; color:#64748b; margin:0 0 28px; padding-bottom:24px; border-bottom:1px solid #e2e8f0; }
.pv-body { color:#334155; line-height:1.7; overflow-wrap:anywhere; }
.pv-body h2 { color:#1e293b; font-size:1.2rem; font-weight:600; margin:24px 0 10px; }
.pv-body p { margin:0 0 14px; }
.pv-body ul { padding-left:20px; margin:0 0 14px; }
.pv-body li { margin-bottom:6px; }
.pv-body a { color:#1d4ed8; font-weight:600; }
.pv-actions { margin-top:28px; padding-top:22px; border-top:1px solid #e2e8f0; display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
.pv-btn { display:inline-block; padding:11px 22px; border-radius:8px; font-weight:600; text-decoration:none; text-align:center; }
.pv-btn.primary { background:#1d4ed8; color:#fff; } .pv-btn.primary:hover { background:#1e40af; }
.pv-btn.ghost { border:1px solid #cbd5e1; color:#334155; } .pv-btn.ghost:hover { background:#f1f5f9; }
`;

const LISTS = { s1: 8, s3: 4 };

export default function PrivacyPolicy() {
  const { t } = useI18n();
  const sections = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
  return (
    <main className="pv-page">
      <InlineCss css={CSS} />
      <article className="pv-card">
        <h1>{t('privacy.title')}</h1>
        <p className="pv-updated">{t('privacy.updated')}</p>
        <div className="pv-body">
          <p>{t('privacy.intro')}</p>
          {sections.map((s) => (
            <section key={s}>
              <h2>{t(`privacy.${s}.title`)}</h2>
              {LISTS[s] ? (
                <>
                  <p>{t(`privacy.${s}.intro`)}</p>
                  <ul>
                    {Array.from({ length: LISTS[s] }, (_, i) => <li key={i}>{t(`privacy.${s}.i${i + 1}`)}</li>)}
                  </ul>
                </>
              ) : (
                <p>
                  {t(`privacy.${s}.body`)}
                  {s === 's7' && <> <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</>}
                </p>
              )}
            </section>
          ))}
        </div>
        <div className="pv-actions">
          <Link to="/" className="pv-btn primary">{t('privacy.back')}</Link>
          <Link to="/terms" className="pv-btn ghost">{t('privacy.terms')}</Link>
        </div>
      </article>
    </main>
  );
}
