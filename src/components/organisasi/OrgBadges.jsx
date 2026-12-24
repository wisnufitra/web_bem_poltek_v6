import React from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { categoryBadgeClass, categoryLabel } from './categoryMeta';

export const CategoryBadge = ({ kategori }) => {
    const { t } = useI18n();
    if (!kategori) return null;
    return <span className={`org-badge ${categoryBadgeClass(kategori)}`}>{categoryLabel(t, kategori)}</span>;
};

// Lencana "Pendaftaran dibuka" (hanya dirender oleh pemanggil bila isRecruitmentOpen benar).
export const RekrutmenBadge = () => {
    const { t } = useI18n();
    return <span className="org-badge org-open-badge"><span className="org-open-dot" aria-hidden="true" />{t('directory.recruitOpen')}</span>;
};
