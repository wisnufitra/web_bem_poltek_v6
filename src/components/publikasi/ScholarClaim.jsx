import React, { useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import InlineCss from '../common/InlineCss';
import { useI18n } from '../../i18n/I18nProvider';
import { scholarSlug } from '../../utils/scholarSlug';

// Jenis karya yang tidak diajukan ke Scholar (harus sama dengan NON_SCHOLARLY di scripts/lib/scholar.cjs).
const NON_SCHOLARLY = ['Karya Ilmiah Populer'];
export const canClaimScholar = (d) => !!d && d.status === 'approved' && d.visibilitas !== 'Embargoed' && !NON_SCHOLARLY.includes(d.jenis_karya);
export const scholarSearchUrl = (judul) => `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${String(judul || '').replace(/\s+/g, ' ').trim()}"`)}`;

const CSS = `
.sc-back { position: fixed; inset: 0; background: rgba(15,23,42,.55); z-index: 3000; display: flex; align-items: center; justify-content: center; padding: 16px; }
.sc-box { background: #fff; border-radius: 16px; max-width: 520px; width: 100%; max-height: 90vh; overflow: auto; padding: 22px; position: relative; }
.sc-box h2 { margin: 0 32px 6px 0; font-size: 1.15rem; }
.sc-box .sc-title { color: #475569; font-size: .9rem; margin: 0 0 14px; }
.sc-close { position: absolute; top: 12px; right: 12px; background: transparent; border: 0; cursor: pointer; color: #64748b; padding: 6px; border-radius: 8px; }
.sc-close:hover { background: #f1f5f9; }
.sc-steps { padding-left: 20px; margin: 0 0 14px; } .sc-steps li { margin: 8px 0; line-height: 1.5; }
.sc-note { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; font-size: .85rem; color: #475569; margin-bottom: 14px; }
.sc-go { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 10px; background: #2563eb; color: #fff; text-decoration: none; font-weight: 600; }
`;

export default function ScholarClaimModal({ doc, onClose }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!doc) return null;
  const pageUrl = `${window.location.origin}/karya/${scholarSlug(doc.submission_id)}/`;
  return (
    <div className="sc-back" onClick={onClose} role="presentation">
      <InlineCss css={CSS} />
      <div className="sc-box" role="dialog" aria-modal="true" aria-label={t('karya.my.scholarTitle')} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sc-close" onClick={onClose} aria-label={t('karya.my.close')}><X size={18} /></button>
        <h2>{t('karya.my.scholarTitle')}</h2>
        <p className="sc-title">{doc.judul}</p>
        <div className="sc-note">{t('karya.my.scholarNote')}</div>
        <ol className="sc-steps">
          <li>{t('karya.my.scholarStep1')}</li>
          <li>{t('karya.my.scholarStep2')}</li>
          <li>{t('karya.my.scholarStep3')}</li>
        </ol>
        <p className="sc-note">{t('karya.my.scholarNames')} <strong>{(doc.penulis || []).map((p) => ((p && p.nama) || '').trim()).filter(Boolean).join(', ')}</strong><br />{t('karya.my.scholarPage')} <a href={pageUrl} target="_blank" rel="noopener noreferrer">{pageUrl}</a></p>
        <a className="sc-go" href={scholarSearchUrl(doc.judul)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" /> {t('karya.my.scholarOpen')}</a>
      </div>
    </div>
  );
}
