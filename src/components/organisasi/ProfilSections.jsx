import React from 'react';
import { Info, Target, Sparkles, Trophy, Megaphone, Network, ImageIcon, MapPin, Clock, UserRound, Mail, MessageCircle, Phone, CalendarDays, ExternalLink, Flag } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import SosialLinks from './SosialLinks';
import { MemberPhoto } from './OrgMedia';
import { SECTION_IDS, LEVEL_KEYS } from './profilMeta';

// Bagian-bagian halaman Profil Organisasi. Setiap komponen hanya dirender oleh halaman bila datanya ada (bagian kosong tidak tampil).

const Shell = ({ sectionId, Icon, title, children }) => (
    <section id={sectionId} className="po-section" aria-labelledby={`${sectionId}-h`}>
        <h2 className="po-h2" id={`${sectionId}-h`}><Icon size={22} aria-hidden="true" />{title}</h2>
        {children}
    </section>
);

export const AboutSection = ({ view }) => {
    const { t } = useI18n();
    return (
        <Shell sectionId={SECTION_IDS.tentang} Icon={Info} title={t('directory.sec.about')}>
            <div className="po-card"><p className="po-prose">{view.tentang || view.deskripsi}</p></div>
        </Shell>
    );
};

export const VisionSection = ({ view }) => {
    const { t } = useI18n();
    const both = !!view.visi && view.misi.length > 0;
    return (
        <Shell sectionId={SECTION_IDS.visi} Icon={Target} title={t('directory.sec.vision')}>
            <div className={`po-vm${both ? ' po-vm--two' : ''}`}>
                {view.visi && (
                    <div className="po-card po-vision">
                        <h3 className="po-h3">{t('directory.vision')}</h3>
                        <p className="po-vision-text">{view.visi}</p>
                    </div>
                )}
                {view.misi.length > 0 && (
                    <div className="po-card">
                        <h3 className="po-h3">{t('directory.mission')}</h3>
                        <ol className="po-mission">{view.misi.map((m, i) => <li key={i}><span>{m}</span></li>)}</ol>
                    </div>
                )}
            </div>
        </Shell>
    );
};

export const ProgramsSection = ({ view }) => {
    const { t } = useI18n();
    return (
        <Shell sectionId={SECTION_IDS.program} Icon={Sparkles} title={t('directory.sec.programs')}>
            <ul className="po-programs">
                {view.programUnggulan.map((p, i) => (
                    <li key={i} className="po-program">
                        <span className="po-program-icon"><Flag size={20} aria-hidden="true" /></span>
                        <h3 className="po-program-title">{p.judul}</h3>
                        {p.deskripsi && <p className="po-program-desc">{p.deskripsi}</p>}
                    </li>
                ))}
            </ul>
        </Shell>
    );
};

export const AchievementsSection = ({ view }) => {
    const { t } = useI18n();
    return (
        <Shell sectionId={SECTION_IDS.prestasi} Icon={Trophy} title={t('directory.sec.achievements')}>
            <ol className="po-timeline">
                {view.prestasi.map((p, i) => (
                    <li key={i} className="po-tl-item">
                        <div className="po-tl-meta">
                            {p.tahun && <span className="po-tl-year">{p.tahun}</span>}
                            {p.tingkat && LEVEL_KEYS[p.tingkat] && <span className={`org-badge po-lv-${p.tingkat.toLowerCase()}`}>{t(LEVEL_KEYS[p.tingkat])}</span>}
                        </div>
                        <h3 className="po-tl-title">{p.judul}</h3>
                        {p.deskripsi && <p className="po-tl-desc">{p.deskripsi}</p>}
                    </li>
                ))}
            </ol>
        </Shell>
    );
};

// Kotak pendaftaran anggota; hanya dirender saat pendaftaran dibuka (isRecruitmentOpen).
export const JoinSection = ({ view }) => {
    const { t, formatDate } = useI18n();
    const r = view.rekrutmen;
    const batas = r.batas ? formatDate(new Date(`${r.batas}T12:00:00`)) : '';
    return (
        <Shell sectionId={SECTION_IDS.daftar} Icon={Megaphone} title={t('directory.sec.join')}>
            <div className="po-join">
                <span className="po-join-icon"><Megaphone size={24} aria-hidden="true" /></span>
                <div className="po-join-body">
                    <h3 className="po-join-title">{r.judul || t('directory.join.defaultTitle')}</h3>
                    {r.deskripsi && <p className="po-join-desc">{r.deskripsi}</p>}
                    {batas && <p className="po-join-deadline"><CalendarDays size={16} aria-hidden="true" />{t('directory.join.deadline', { tanggal: batas })}</p>}
                    {r.tautan && (
                        <div>
                            <a className="org-btn org-btn-accent" href={r.tautan} target="_blank" rel="noopener noreferrer">{t('directory.join.cta')}<ExternalLink size={16} aria-hidden="true" /></a>
                        </div>
                    )}
                </div>
            </div>
        </Shell>
    );
};

export const StructureSection = ({ periodText, divisi, onPick }) => {
    const { t } = useI18n();
    return (
        <Shell sectionId={SECTION_IDS.struktur} Icon={Network} title={t('directory.structure')}>
            <div className="po-card">
                {periodText && <p className="po-period">{periodText}</p>}
                {divisi.map((d) => (
                    <div key={d.id} className="po-div">
                        <h3 className="po-div-title">{d.namaDivisi}</h3>
                        <div className="po-members">
                            {d.anggota.map((ang, idx) => {
                                const nama = ang.nama || t('directory.defaultMember');
                                return (
                                    <button key={idx} type="button" className="po-member" onClick={() => onPick(ang)}>
                                        <MemberPhoto nama={nama} foto={ang.foto} className="po-member-photo" />
                                        <span className="po-member-name">{nama}</span>
                                        <span className="po-member-role">{ang.jabatan || t('directory.defaultMember')}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </Shell>
    );
};

export const GallerySection = ({ urls, onOpen }) => {
    const { t } = useI18n();
    return (
        <Shell sectionId={SECTION_IDS.galeri} Icon={ImageIcon} title={t('directory.gallery')}>
            <ul className="po-gallery">
                {urls.map((url, idx) => (
                    <li key={idx}>
                        <button type="button" className="po-thumb" aria-label={t('directory.openPhoto', { n: idx + 1 })} onClick={() => onOpen(idx)}>
                            <img src={url} alt="" loading="lazy" decoding="async" />
                        </button>
                    </li>
                ))}
            </ul>
        </Shell>
    );
};

const InfoRow = ({ Icon, label, children }) => (
    <li className="po-info-row">
        <span className="po-info-icon"><Icon size={18} aria-hidden="true" /></span>
        <div className="po-info-text">
            <span className="po-info-label">{label}</span>
            <span className="po-info-value">{children}</span>
        </div>
    </li>
);

export const ContactSection = ({ view, nama }) => {
    const { t } = useI18n();
    const c = view.contacts;
    const hasInfo = !!(view.alamat || view.jadwalKegiatan || view.pembinaNama || c.email || c.waHref || c.other);
    const mapHref = view.alamat ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(view.alamat)}` : '';
    return (
        <Shell sectionId={SECTION_IDS.kontak} Icon={MapPin} title={t('directory.sec.contact')}>
            <div className="po-card po-contact">
                {hasInfo && (
                    <ul className="po-info">
                        {view.alamat && (
                            <InfoRow Icon={MapPin} label={t('directory.contact.address')}>
                                {view.alamat}
                                <br /><a className="po-link" href={mapHref} target="_blank" rel="noopener noreferrer">{t('directory.contact.openMap')}</a>
                            </InfoRow>
                        )}
                        {view.jadwalKegiatan && <InfoRow Icon={Clock} label={t('directory.contact.schedule')}>{view.jadwalKegiatan}</InfoRow>}
                        {view.pembinaNama && <InfoRow Icon={UserRound} label={t('directory.contact.advisor')}>{view.pembinaNama}</InfoRow>}
                        {c.email && <InfoRow Icon={Mail} label={t('directory.email')}><a className="po-link" href={c.emailHref}>{c.email}</a></InfoRow>}
                        {c.waHref && <InfoRow Icon={MessageCircle} label={t('directory.whatsapp')}><a className="po-link" href={c.waHref} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a></InfoRow>}
                        {c.other && <InfoRow Icon={Phone} label={t('directory.contact.other')}>{c.other}</InfoRow>}
                    </ul>
                )}
                {view.social.length > 0 && (
                    <div>
                        <h3 className="po-sub">{t('directory.contact.social')}</h3>
                        <SosialLinks links={view.social} nama={nama} variant="list" />
                    </div>
                )}
            </div>
        </Shell>
    );
};
