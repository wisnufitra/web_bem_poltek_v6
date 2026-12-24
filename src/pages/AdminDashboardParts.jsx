// Komponen tampilan dasbor /admin. Sengaja berada DI LUAR Admin.jsx: dulu komponen-komponen ini didefinisikan di dalam
// komponen Admin sehingga setiap angka yang berubah (ada 5 pemantau real-time untuk Master) membuat semuanya dibangun
// ulang dari nol: foto profil berkedip, fokus papan ketik hilang, dan animasi mengulang.
import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Users, UserCheck, ChevronRight, Calendar as CalendarIcon, MapPin, UserCircle, XCircle,
  CheckCircle2, Megaphone, History, FileText, Newspaper, Home, Info, FolderKanban, Network, Briefcase, BookOpen,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { formatTanggalPengumuman } from '../utils/pengumumanFeed';
import { canonicalProdiName } from '../utils/prodi';

export const MenuCard = ({ icon: Icon, title, desc, to, color }) => (
  <Link to={to} className="menu-card">
    <div className="menu-icon" style={{ background: `${color}15`, color }}><Icon size={24} aria-hidden="true" /></div>
    <div className="menu-text"><h4>{title}</h4><p>{desc}</p></div>
    <ChevronRight size={20} className="menu-arrow" aria-hidden="true" />
  </Link>
);

export const StatWidget = ({ title, value, icon: Icon, color, subtext, link, loading }) => {
  const { t } = useI18n();
  return (
    <div className="stat-widget" style={{ borderBottom: `4px solid ${color}` }}>
      <div className="stat-header"><div className="stat-icon-bg" style={{ backgroundColor: `${color}15`, color }}><Icon size={24} aria-hidden="true" /></div></div>
      <div className="stat-body">
        {loading ? <div className="dash-skel stat-skel" aria-hidden="true" /> : <h3 className="stat-value">{value}</h3>}
        <p className="stat-title">{title}</p>
        {subtext && <p className="stat-sub">{subtext}</p>}
        {link && <Link to={link} className="stat-link" style={{ color }}>{t('panel.ov.stat.viewDetail')} <ArrowRight size={14} aria-hidden="true" /></Link>}
      </div>
    </div>
  );
};

export const StudentProfileCard = ({ user }) => {
  const { t } = useI18n();
  const prodiName = canonicalProdiName(user?.prodi || user?.programStudi) || t('panel.ov.notSetCap');
  const isAccountActive = user?.isActive !== false && user?.status !== 'SUSPENDED';
  const isStudent = user?.role_global === 'mahasiswa';
  const ROLE_LABEL = { master: 'Super Admin', admin: 'Admin', panitia: t('panel.ov.roleCommittee') };
  const nama = user?.namaTampilan || '';
  const avatar = user?.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(nama || 'User')}&background=3b82f6&color=fff&size=128`;

  return (
    <div className="student-card">
      <div className="student-header-bg"></div>
      <div className="student-body">
        <div className="student-avatar">
          <img loading="lazy" decoding="async" src={avatar} alt={t('panel.ov.profileAlt')} />
        </div>
        <div className="student-info">
          <h2>{nama || t('panel.ov.userName')}</h2>
          <p className="student-nim">{user?.nim || (isStudent ? t('panel.ov.nimMissing') : (user?.email || '-'))}</p>
          <div className={`verified-badge ${!isStudent || user?.isVerifiedStudent ? '' : 'unverified'}`}>
            <UserCheck size={14} aria-hidden="true" /> {isStudent ? (user?.isVerifiedStudent ? t('panel.ov.verifiedStudent') : t('panel.ov.awaitingApproval')) : (ROLE_LABEL[user?.role_global] || t('panel.ov.activeAccount'))}
          </div>
        </div>
        <div className="student-meta">
          <div className="meta-item">
            <span className="label">{t('panel.ov.prodi')}</span>
            <span className="val dynamic-text">{prodiName}</span>
          </div>
          <div className="meta-item">
            <span className="label">{t('panel.ov.accountStatus')}</span>
            <span className={`val ${isAccountActive ? 'active' : 'inactive'}`}>{isAccountActive ? t('panel.ov.active') : t('panel.ov.inactive')}</span>
          </div>
        </div>
        <Link to="/admin/profil" className="btn-edit-profile">{t('panel.ov.editProfile')}</Link>
      </div>
    </div>
  );
};

// Hari + bulan dari "12 Agu 2026"; aman bila formatnya tidak terduga.
const pecahTanggal = (display) => {
  const parts = String(display || '').trim().split(/\s+/);
  return { day: parts[0] || '-', month: parts[1] || '-' };
};

export const AgendaWidget = ({ events, onSelect, namaOrganisasi, countdown }) => {
  const { t } = useI18n();
  return (
    <section className="agenda-widget" aria-labelledby="agenda-title">
      <div className="agenda-header">
        <h3 id="agenda-title"><CalendarIcon size={20} color="#2563eb" aria-hidden="true" /> {t('panel.ov.agendaTitle')}</h3>
        <p>{t('panel.ov.agendaDesc')}</p>
      </div>
      <div className="agenda-list">
        {events.length === 0 ? (
          <div className="empty-agenda">
            <CheckCircle2 size={32} color="#94a3b8" style={{ marginBottom: 10 }} aria-hidden="true" />
            <p>{t('panel.ov.agendaEmpty')}</p>
          </div>
        ) : (
          events.slice(0, 5).map((ev) => {
            const cd = countdown(ev);
            const { day, month } = pecahTanggal(ev.dateDisplay);
            return (
              <div key={ev.id} className="agenda-item" role="button" tabIndex={0}
                aria-label={t('panel.ov.agendaOpen', { name: ev.namaKegiatan || '' })}
                onClick={() => onSelect(ev)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(ev); } }}>
                <div className="ag-date-box">
                  <div className="ag-month">{month}</div>
                  <div className="ag-day">{day}</div>
                </div>
                <div className="ag-content">
                  <div className="ag-title-row">
                    <h4 className="ag-title">{ev.namaKegiatan}</h4>
                    {cd && <span className={`ag-badge ${cd.cls}`}>{cd.text}</span>}
                  </div>
                  <div className="ag-meta">
                    <span><Users size={12} aria-hidden="true" /> {namaOrganisasi(ev)}</span>
                    <span><MapPin size={12} aria-hidden="true" /> {ev.lokasi || t('panel.ov.notSet')}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      {events.length > 5 && (
        <div className="agenda-footer"><Link to="/kalender" className="btn-view-all">{t('panel.ov.viewAllCalendar')}</Link></div>
      )}
    </section>
  );
};

// Jendela detail agenda: role=dialog, Esc menutup, fokus dipindah ke tombol tutup lalu dikembalikan ke pemicu.
export const EventModal = ({ event, onClose, orgName }) => {
  const { t } = useI18n();
  const closeRef = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    const pemicu = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const f = boxRef.current.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (pemicu && pemicu.focus) pemicu.focus(); };
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box" ref={boxRef} role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="event-modal-title" className="modal-title">{event.namaKegiatan}</h2>
            <span className="modal-org-pill">{orgName}{event.penanggungJawab ? ` • ${event.penanggungJawab}` : ''}</span>
          </div>
          <button type="button" ref={closeRef} aria-label={t('common.close')} className="btn-close" onClick={onClose}><XCircle size={24} aria-hidden="true" /></button>
        </div>
        <div className="modal-body">
          <div className="modal-info-grid">
            <div className="modal-info-box">
              <div className="modal-info-label">{t('panel.ov.eventSchedule')}</div>
              <div className="modal-info-val"><CalendarIcon size={16} aria-hidden="true" /> {event.dateDisplay || '-'}</div>
            </div>
            <div className="modal-info-box">
              <div className="modal-info-label">{t('panel.ov.eventLocation')}</div>
              <div className="modal-info-val"><MapPin size={16} aria-hidden="true" /> {event.dateMode === 'TENTATIVE' ? t('panel.ov.toBeDecided') : (event.lokasi || t('panel.ov.notSet'))}</div>
            </div>
          </div>
          <div className="modal-desc">
            <h4>{t('panel.ov.eventDescription')}</h4>
            <p>{event.deskripsi || <em style={{ opacity: 0.5 }}>{t('panel.ov.eventNoDescription')}</em>}</p>
          </div>
          <div className="modal-contact">
            <div className="modal-contact-icon"><UserCircle size={24} color="#2563eb" aria-hidden="true" /></div>
            <div>
              <div className="modal-contact-label">{t('panel.ov.eventContact')}</div>
              <div className="modal-contact-val">{event.projectOfficer || t('panel.ov.notSet')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------- Panel baru ----------------

const SITUS = [
  { key: 'berita', to: '/admin/kelola-berita', icon: Newspaper, label: 'panel.ov.content.berita', count: 'beritaCount', countKey: 'panel.ov.content.beritaCount' },
  { key: 'beranda', to: '/admin/kelola-beranda', icon: Home, label: 'panel.ov.content.beranda' },
  { key: 'tentang', to: '/admin/kelola-tentang', icon: Info, label: 'panel.ov.content.tentang' },
  { key: 'dokumen', to: '/admin/dokumen', icon: FolderKanban, label: 'panel.ov.content.dokumen', count: 'dokumenCount', countKey: 'panel.ov.content.dokumenCount' },
  { key: 'pengumuman', to: '/admin/pengumuman', icon: Megaphone, label: 'panel.ov.content.pengumuman' },
  { key: 'struktur', to: '/admin/struktur', icon: Network, label: 'panel.ov.content.struktur' },
  { key: 'layanan', to: '/admin/layanan', icon: Briefcase, label: 'panel.ov.content.layanan' },
];

export const ContentPanel = ({ counts }) => {
  const { t } = useI18n();
  return (
    <section className="master-panel" aria-labelledby="content-panel-title">
      <h3 id="content-panel-title">{t('panel.ov.content.title')}</h3>
      <p className="panel-desc">{t('panel.ov.content.desc')}</p>
      <div className="shortcuts-grid">
        {SITUS.map((s) => {
          const Icon = s.icon;
          const n = s.count ? counts?.[s.count] : null;
          return (
            <Link key={s.key} to={s.to} className="shortcut-card">
              <div className="icon-box"><Icon aria-hidden="true" /></div>
              <span>{t(s.label)}</span>
              {typeof n === 'number' && <small className="shortcut-sub">{t(s.countKey, { n })}</small>}
            </Link>
          );
        })}
      </div>
    </section>
  );
};

const waktuRelatif = (ts, formatDate) => {
  const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : null;
  if (!d) return '';
  return formatDate(d, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export const ActivityPanel = ({ items, error }) => {
  const { t, formatDate } = useI18n();
  return (
    <section className="content-card" aria-labelledby="activity-title">
      <div className="card-header"><h3 id="activity-title"><History size={20} color="#64748b" aria-hidden="true" /> {t('panel.ov.activity.title')}</h3></div>
      {error ? <p className="panel-empty">{t('panel.ov.activity.error')}</p>
        : items.length === 0 ? <p className="panel-empty">{t('panel.ov.activity.empty')}</p>
          : (
            <ul className="activity-list">
              {items.map((it) => (
                <li key={it.id}>
                  <span className="act-dot" aria-hidden="true"></span>
                  <div>
                    <div className="act-text">{it.action}</div>
                    <div className="act-meta">{it.oleh || '-'} · {waktuRelatif(it.timestamp, formatDate)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
      <Link to="/admin/histori" className="panel-link">{t('panel.ov.activity.all')} <ArrowRight size={14} aria-hidden="true" /></Link>
    </section>
  );
};

const KARYA_STATUS = [
  { key: 'approved', label: 'panel.ov.my.published', color: '#16a34a' },
  { key: 'pending', label: 'panel.ov.my.verifying', color: '#d97706' },
  { key: 'rejected', label: 'panel.ov.my.rejected', color: '#dc2626' },
  { key: 'draft', label: 'panel.ov.my.draft', color: '#64748b' },
];

export const MyWorksPanel = ({ counts, total, loading }) => {
  const { t } = useI18n();
  return (
    <section className="content-card" aria-labelledby="myworks-title">
      <div className="card-header"><h3 id="myworks-title"><BookOpen size={20} color="#0ea5e9" aria-hidden="true" /> {t('panel.ov.my.title')}</h3></div>
      {loading ? <div className="dash-skel" style={{ height: 64 }} aria-hidden="true" />
        : total === 0 ? (
          <div className="panel-empty-block">
            <p className="panel-empty">{t('panel.ov.my.empty')}</p>
            <Link to="/admin/publikasi/submit" className="btn-action primary">{t('panel.ov.my.start')}</Link>
          </div>
        ) : (
          <>
            <div className="works-grid">
              {KARYA_STATUS.map((s) => (
                <Link key={s.key} to="/admin/publikasi/riwayat" className="work-chip" style={{ borderColor: `${s.color}40` }}>
                  <strong style={{ color: s.color }}>{counts[s.key] || 0}</strong>
                  <span>{t(s.label)}</span>
                </Link>
              ))}
            </div>
            <Link to="/admin/publikasi/riwayat" className="panel-link">{t('panel.ov.my.all')} · {t('panel.ov.my.total', { n: total })} <ArrowRight size={14} aria-hidden="true" /></Link>
          </>
        )}
    </section>
  );
};

export const AnnouncementsPanel = ({ items }) => {
  const { t } = useI18n();
  return (
    <section className="content-card" aria-labelledby="ann-title">
      <div className="card-header"><h3 id="ann-title"><Megaphone size={20} color="#f59e0b" aria-hidden="true" /> {t('panel.ov.ann.title')}</h3></div>
      {items.length === 0 ? <p className="panel-empty">{t('panel.ov.ann.empty')}</p> : (
        <ul className="ann-list">
          {items.map((it) => (
            <li key={it.id}>
              <FileText size={16} color="#94a3b8" aria-hidden="true" />
              <div>
                <div className="ann-title">{it.judul}</div>
                <div className="ann-date">{formatTanggalPengumuman(it.createdAt, '')}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link to="/pengumuman" className="panel-link">{t('panel.ov.ann.all')} <ArrowRight size={14} aria-hidden="true" /></Link>
    </section>
  );
};
