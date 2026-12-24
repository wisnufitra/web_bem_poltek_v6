import React from 'react';
import { Instagram, Youtube, Linkedin, Facebook, Globe } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';

// Ikon merek yang tidak ada di lucide-react: digambar sendiri (24x24, warna mengikuti teks).
const TikTokIcon = ({ size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
);
const XIcon = ({ size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

const ICONS = { instagram: Instagram, tiktok: TikTokIcon, youtube: Youtube, linkedin: Linkedin, facebook: Facebook, x: XIcon, website: Globe };
export const SOCIAL_LABEL_KEYS = {
    instagram: 'directory.social.instagram', tiktok: 'directory.social.tiktok', youtube: 'directory.social.youtube', linkedin: 'directory.social.linkedin',
    facebook: 'directory.social.facebook', x: 'directory.social.x', website: 'directory.social.website',
};

// `links` = hasil buildSocialLinks (URL sudah dibersihkan). variant 'icons' (kartu: ikon saja, nama platform di aria-label) atau 'list' (profil: ikon + nama).
const SosialLinks = ({ links, nama, max, variant = 'icons' }) => {
    const { t } = useI18n();
    const list = Array.isArray(links) ? links : [];
    const shown = list.slice(0, max || list.length);
    if (shown.length === 0) return null;
    return (
        <ul className={`org-social${variant === 'list' ? ' org-social--list' : ''}`}>
            {shown.map((l) => {
                const Icon = ICONS[l.id] || Globe;
                const platform = t(SOCIAL_LABEL_KEYS[l.id] || SOCIAL_LABEL_KEYS.website);
                return (
                    <li key={l.id}>
                        {variant === 'list' ? (
                            <a className="org-social-item" href={l.url} target="_blank" rel="noopener noreferrer">
                                <Icon size={20} aria-hidden="true" />
                                <span>{platform}</span>
                                {l.label && <span className="org-social-item-label">{l.label}</span>}
                            </a>
                        ) : (
                            <a className="org-social-link" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={t('directory.socialLink', { platform, nama })} title={platform}>
                                <Icon size={20} aria-hidden="true" />
                            </a>
                        )}
                    </li>
                );
            })}
        </ul>
    );
};

export default SosialLinks;
