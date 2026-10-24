import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  doc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { Bell, Megaphone, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import InlineCss from './common/InlineCss';
import { INLINE_CSS_1 } from './NotificationBell.styles';

// Konfigurasi tampilan per kategori pengumuman.
const KATEGORI_CONFIG = {
  info: { label: 'Info', color: '#2563eb', Icon: Info },
  penting: { label: 'Penting', color: '#f59e0b', Icon: Megaphone },
  sukses: { label: 'Sukses', color: '#16a34a', Icon: CheckCircle2 },
  peringatan: { label: 'Peringatan', color: '#ef4444', Icon: AlertTriangle },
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
  const [pengumumanList, setPengumumanList] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Subscribe ke pengumuman yang published, filter relevansi target audience di JS.
  useEffect(() => {
    if (!profil) {
      setPengumumanList([]);
      return;
    }

    const q = query(
      collection(db, 'pengumuman'),
      where('isPublished', '==', true),
      orderBy('createdAt', 'desc'),
      limit(30)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const assignmentIds = (profil.assignments || [])
        .map((a) => a && a.entity_id)
        .filter(Boolean);

      const now = Date.now();

      const relevan = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((item) => {
          if (item.expiresAt) {
            const expiresMs = item.expiresAt.seconds
              ? item.expiresAt.seconds * 1000
              : new Date(item.expiresAt).getTime();
            if (!Number.isNaN(expiresMs) && expiresMs < now) return false;
          }
          // 'umum' = publik, 'semua' = alias lama untuk 'mahasiswa' (dipertahankan untuk
          // dokumen lama) -- keduanya relevan untuk semua user yang login.
          if (item.targetType === 'umum' || item.targetType === 'semua' || item.targetType === 'mahasiswa') return true;
          if (item.targetType === 'organisasi') {
            const targetIds = item.targetEntityIds || (item.targetEntityId ? [item.targetEntityId] : []);
            return targetIds.some((id) => assignmentIds.includes(id));
          }
          return false;
        });

      setPengumumanList(relevan);
    }, (error) => { reportSnapshotError(error, 'components/NotificationBell'); });

    return () => unsubscribe();
  }, [profil]);

  // Tutup dropdown saat klik di luar area.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!profil) return null;

  const readIds = profil.read_pengumuman_bem || [];
  const unreadCount = pengumumanList.filter((item) => !readIds.includes(item.id)).length;
  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  const handleToggle = () => setIsOpen((prev) => !prev);
  const closeDropdown = () => setIsOpen(false);

  const handleItemClick = async (item) => {
    closeDropdown();
    if (profil.uid) {
      try {
        await updateDoc(doc(db, 'users', profil.uid), {
          read_pengumuman_bem: arrayUnion(item.id),
        });
      } catch (err) {
        console.warn('Gagal menandai pengumuman sebagai dibaca', err);
      }
    }
    navigate('/pengumuman');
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
        aria-label="Notifikasi Pengumuman"
      >
        <Bell size={21} />
        {unreadCount > 0 && <span className="notif-bell-badge">{badgeLabel}</span>}
      </button>

      {isOpen && (
        <div className="notif-bell-dropdown">
          <div className="notif-bell-header">
            <span>Pengumuman</span>
          </div>

          <div className="notif-bell-list">
            {pengumumanList.length === 0 ? (
              <div className="notif-bell-empty">Belum ada pengumuman.</div>
            ) : (
              pengumumanList.slice(0, 8).map((item) => {
                const { label, color, Icon } = getKategoriConfig(item.kategori);
                const isUnread = !readIds.includes(item.id);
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
                    {isUnread && <span className="notif-bell-item-dot" />}
                  </Link>
                );
              })
            )}
          </div>

          <Link to="/pengumuman" className="notif-bell-footer" onClick={handleLihatSemua}>
            Lihat Semua Pengumuman
          </Link>
        </div>
      )}

      <InlineCss css={INLINE_CSS_1} />
    </div>
  );
};

export default NotificationBell;
