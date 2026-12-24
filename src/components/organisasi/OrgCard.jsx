import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { OrgBanner, OrgLogo } from './OrgMedia';
import { CategoryBadge, RekrutmenBadge } from './OrgBadges';
import SosialLinks from './SosialLinks';

const MAX_TAGS = 3;
const MAX_SOCIAL = 3;

// Kartu satu organisasi di direktori. `entry` = DirectoryEntry dari utils/orgDirectory (view sudah bersih).
const OrgCard = ({ entry }) => {
    const { t } = useI18n();
    const v = entry.view;
    const nama = v.nama || t('directory.unnamed');
    const titleId = `org-card-${entry.id}`;
    return (
        <article className="org-card" aria-labelledby={titleId}>
            <OrgBanner banner={v.banner} kategori={v.kategori} className="org-card-banner" />
            <div className="org-card-body">
                <div className="org-card-head">
                    <OrgLogo nama={v.nama} logo={v.logo} kategori={v.kategori} size="md" />
                    {v.tahunBerdiri && <span className="org-year"><CalendarDays size={14} aria-hidden="true" />{t('directory.since', { tahun: v.tahunBerdiri })}</span>}
                </div>
                <h3 className="org-card-name" id={titleId}>{nama}</h3>
                <div className="org-card-badges">
                    <CategoryBadge kategori={v.kategori} />
                    {entry.open && <RekrutmenBadge />}
                </div>
                {v.blurb && <p className="org-card-blurb">{v.blurb}</p>}
                {v.tags.length > 0 && (
                    <ul className="org-tags" aria-label={t('directory.filter.tags')}>
                        {v.tags.slice(0, MAX_TAGS).map((tag) => <li key={tag} className="org-tag">#{tag}</li>)}
                    </ul>
                )}
            </div>
            <div className="org-card-foot">
                <Link className="org-btn org-btn-primary" to={`/organisasi/${encodeURIComponent(entry.id)}`} aria-label={t('directory.viewProfileOf', { nama })}>{t('directory.viewProfile')}</Link>
                <SosialLinks links={v.social} nama={nama} max={MAX_SOCIAL} />
            </div>
        </article>
    );
};

export default OrgCard;
