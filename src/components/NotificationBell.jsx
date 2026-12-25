import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { Bell, Megaphone, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { subscribePengumuman, isPengumumanTampil, subscribePengumumanDibaca, umumkanPengumumanDibaca } from '../utils/pengumumanFeed';
import InlineCss from './common/InlineCss';
import { useI18n } from '../i18n/I18nProvider';
import { INLINE_CSS_1 } from './NotificationBell.styles';

// Konfigurasi tampilan per kategori pengumuman.
const KATEGORI_CONFIG = {
  info: { color: '#2563eb', Icon: Info },
  penting: { color: '#f59e0b', Icon: Megaphone },
  sukses: { color: '#16a34a', Icon: CheckCircle2 },
  peringatan: { color: '#ef4444', Icon: AlertTriangle },
};

const getKategoriConfig = (kategori) => KATEGORI_CONFIG[kategori] || KATEGORI_CONFIG.info;

/**
 * NotificationBell
 * Komponen lonceng notifikasi untuk sistem Pengumuman.
 * Reusable: dipakai di Navbar.jsx (publik) maupun AdminLayout.jsx (admin).
 *
 * PENTING: komponen ini TIDAK memakai context/hook admin sendiri.
 * Semua data user diterima lewat prop `profil`.
 *
 * @param {object} profil - object user dari Firestore (minimal: uid, role_global, assignments[], read_pengumuman_bem[])
 */
const NotificationBell = ({ profil }) => {
  const { t } = useI18n();
  const [rawDocs, setRawDocs] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [dibacaLokal, setDibacaLokal] = useState(() => new Set());
  const dropdownRef = useRef(null);

  // Langganan pengumuman DIBAGI satu untuk semua lonceng (utils/pengumumanFeed). Penyaringan relevansi dilakukan di sini,
  // terpisah dari langganan, supaya prop `profil` yang selalu berganti objek tiap render tidak memicu pembacaan ulang Firestore.
  const hasProfil = !!profil;
  useEffect(() => {
    if (!hasProfil) { setRawDocs([]); return undefined; }
    return subscribePengumuman(setRawDocs);
  }, [hasProfil]);

  // Aturan tampil (kedaluwarsa, target, Master, pembuat) ada di utils/pengumumanFeed.isPengumumanTampil, dipakai bersama halaman
  // /pengumuman supaya lonceng dan halaman tidak pernah berbeda. Kunci primitif agar memo tidak berubah tiap render induk.
  const assignmentKey = (profil?.assignments || []).map((a) => a && a.entity_id).filter(Boolean).join('|');
  const pembacaUid = profil?.uid;
  const pembacaRole = profil?.role;
  const pembacaRoleGlobal = profil?.role_global;
  const pengumumanList = useMemo(() => {
    const pembaca = {
      uid: pembacaUid,
      role: pembacaRole,
      role_global: pembacaRoleGlobal,
      assignments: assignmentKey ? assignmentKey.split('|').map((entity_id) => ({ entity_id })) : [],
    };
    const now = Date.now();
    return rawDocs.filter((item) => isPengumumanTampil(item, pembaca, now));
  }, [rawDocs, assignmentKey, pembacaUid, pembacaRole, pembacaRoleGlobal]);

  // Navbar membaca profil sekali saja, jadi pengumuman yang baru dibaca (di halaman /pengumuman atau lewat lonceng ini)
  // dicatat juga di sini agar angka lencana langsung turun.
  useEffect(() => subscribePengumumanDibaca((id) => {
    setDibacaLokal((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }), []);

  // Catatan lokal milik satu akun: jangan terbawa ke akun lain yang login di tab yang sama.
  useEffect(() => { setDibacaLokal(new Set()); }, [profil?.uid]);

  // Tutup dropdown saat klik di luar area atau menekan Esc.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event) => { if (event.key === 'Escape') setIsOpen(false); };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  if (!profil) return null;

  const readIds = profil.read_pengumuman_bem || [];
  const sudahDibaca = (id) => readIds.includes(id) || dibacaLokal.has(id);
  const unreadCount = pengumumanList.filter((item) => !sudahDibaca(item.id)).length;
  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  const handleToggle = () => setIsOpen((prev) => !prev);
  const closeDropdown = () => setIsOpen(false);

  // <Link> sudah berpindah ke /pengumuman; di sini hanya menandai dibaca (gagal menandai tidak boleh menghalangi navigasi).
  const handleItemClick = async (item) => {
    closeDropdown();
    if (!profil.uid || sudahDibaca(item.id)) return;
    try {
      await updateDoc(doc(db, 'users', profil.uid), {
        read_pengumuman_bem: arrayUnion(item.id),
      });
      umumkanPengumumanDibaca(item.id); // lonceng lain dan halaman /pengumuman ikut diperbarui
    } catch (err) {
      console.warn('Gagal menandai pengumuman sebagai dibaca', err);
    }
  };

  const handleLihatSemua = () => {
    closeDropdown();
  };

  return (
    <div className="notif-bell-container" ref={dropdownRef}>
      <button
        type="button"
        className="notif-bell-button"
        onClick={handleToggle}
        aria-label={unreadCount > 0 ? t('pengumuman.bell.labelUnread', { n: unreadCount }) : t('pengumuman.bell.label')}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Bell size={21} />
        {unreadCount > 0 && <span className="notif-bell-badge" aria-hidden="true">{badgeLabel}</span>}
      </button>

      {isOpen && (
        <div className="notif-bell-dropdown">
          <div className="notif-bell-header">
            <span>{t('pengumuman.bell.header')}</span>
          </div>

          <div className="notif-bell-list">
            {pengumumanList.length === 0 ? (
              <div className="notif-bell-empty">{t('pengumuman.bell.empty')}</div>
            ) : (
              pengumumanList.slice(0, 8).map((item) => {
                const { color, Icon } = getKategoriConfig(item.kategori);
                const label = t(`pengumuman.cat.${KATEGORI_CONFIG[item.kategori] ? item.kategori : 'info'}`);
                const isUnread = !sudahDibaca(item.id);
                const cuplikan = (item.isi || '').slice(0, 60);
                const cuplikanSuffix = (item.isi || '').length > 60 ? '...' : '';

                return (
                  <Link
                    key={item.id}
                    to="/pengumuman"
                    className={`notif-bell-item ${isUnread ? 'unread' : ''}`}
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="notif-bell-item-icon" style={{ color }}>
                      <Icon size={18} />
                    </div>
                    <div className="notif-bell-item-body">
                      <div className="notif-bell-item-top">
                        <span className="notif-bell-item-title">{item.judul}</span>
                        <span
                          className="notif-bell-item-badge"
                          style={{ backgroundColor: `${color}1a`, color }}
                        >
                          {label}
                        </span>
                      </div>
                      <p className="notif-bell-item-desc">
                        {cuplikan}
                        {cuplikanSuffix}
                      </p>
                    </div>
                    {isUnread && <span className="notif-bell-item-dot" role="img" aria-label={t('pengumuman.unread')} />}
                  </Link>
                );
              })
            )}
          </div>

          <Link to="/pengumuman" className="notif-bell-footer" onClick={handleLihatSemua}>
            {t('pengumuman.bell.seeAll')}
          </Link>
        </div>
      )}

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default NotificationBell;
