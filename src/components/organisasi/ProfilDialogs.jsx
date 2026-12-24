import React, { useMemo } from 'react';
import { Mail, Phone, Instagram, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { resolveContacts } from '../../utils/orgDirectory';
import { buildSocialLinks } from '../../utils/orgProfile';
import ModalFrame from './ModalFrame';
import { MemberPhoto } from './OrgMedia';

// Detail anggota. PRIVASI: NIM sengaja tidak pernah diteruskan ke sini; hanya kontak publik (e-mail/WhatsApp/Instagram).
export const AnggotaModal = ({ anggota, onClose }) => {
    const { t } = useI18n();
    const links = useMemo(() => {
        if (!anggota) return { email: '', wa: '', ig: '' };
        const c = resolveContacts({ email: anggota.email, whatsapp: anggota.nohp });
        const ig = buildSocialLinks({ sosial: { instagram: anggota.instagram } }).find((s) => s.id === 'instagram');
        return { email: c.emailHref, wa: c.waHref, ig: ig ? ig.url : '' };
    }, [anggota]);
    if (!anggota) return null;
    const nama = anggota.nama || t('directory.defaultMember');
    return (
        <ModalFrame open onClose={onClose} label={nama}>
            <MemberPhoto nama={nama} foto={anggota.foto} className="po-modal-photo" />
            <h2 className="po-modal-name">{nama}</h2>
            <p className="po-modal-role">{anggota.jabatan || t('directory.defaultMember')}</p>
            {anggota.prodi && <p className="po-modal-prodi">{anggota.prodi}</p>}
            {anggota.deskripsi && <p className="po-modal-quote">&ldquo;{anggota.deskripsi}&rdquo;</p>}
            <div className="po-modal-links">
                {links.email && <a href={links.email} className="po-pill"><Mail size={14} aria-hidden="true" /> {t('directory.email')}</a>}
                {links.wa && <a href={links.wa} target="_blank" rel="noopener noreferrer" className="po-pill"><Phone size={14} aria-hidden="true" /> {t('directory.whatsapp')}</a>}
                {links.ig && <a href={links.ig} target="_blank" rel="noopener noreferrer" className="po-pill"><Instagram size={14} aria-hidden="true" /> {t('directory.instagram')}</a>}
            </div>
        </ModalFrame>
    );
};

// Lightbox galeri dengan panah sebelumnya/berikutnya (juga tombol panah papan ketik).
export const GaleriLightbox = ({ urls, index, onClose, onNav }) => {
    const { t } = useI18n();
    const url = index != null && index >= 0 ? urls[index] : null;
    if (!url) return null;
    const many = urls.length > 1;
    return (
        <ModalFrame open onClose={onClose} label={t('directory.galleryAlt')} className="po-dialog--lightbox" onNav={many ? onNav : undefined}>
            <img className="po-lightbox-img" decoding="async" src={url} alt={t('directory.activityAlt', { n: index + 1 })} />
            {many && (
                <div className="po-lightbox-bar">
                    <button type="button" className="po-lightbox-btn" aria-label={t('directory.prev')} onClick={() => onNav(-1)}><ChevronLeft size={22} aria-hidden="true" /></button>
                    <span>{t('directory.photoOf', { n: index + 1, total: urls.length })}</span>
                    <button type="button" className="po-lightbox-btn" aria-label={t('directory.next')} onClick={() => onNav(1)}><ChevronRight size={22} aria-hidden="true" /></button>
                </div>
            )}
        </ModalFrame>
    );
};
