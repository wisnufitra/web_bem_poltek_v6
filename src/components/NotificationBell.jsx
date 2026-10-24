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
    });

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

      <style>{`
        .notif-bell-container {
          position: relative;
          display: inline-flex;
          align-items: center;
        }
        .notif-bell-button {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: none;
          cursor: pointer;
          color: inherit;
          padding: 8px;
          border-radius: 50%;
          transition: background-color 0.15s ease;
        }
        .notif-bell-button:hover {
          background-color: rgba(148, 163, 184, 0.15);
        }
        .notif-bell-badge {
          position: absolute;
          top: 2px;
          right: 2px;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 999px;
          background-color: #ef4444;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          line-height: 16px;
          text-align: center;
          box-shadow: 0 0 0 2px #0f172a;
        }
        .notif-bell-dropdown {
          position: absolute;
          top: calc(100% + 12px);
          right: 0;
          width: 360px;
          max-width: calc(100vw - 32px);
          max-height: 420px;
          background-color: #fff;
          border-radius: 8px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
          z-index: 1001;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          animation: notifBellFadeIn 0.2s ease-out;
        }
        @keyframes notifBellFadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .notif-bell-header {
          padding: 14px 16px;
          border-bottom: 1px solid #f3f4f6;
          font-weight: 700;
          color: #1f2737;
          font-size: 0.95rem;
        }
        .notif-bell-list {
          overflow-y: auto;
          flex: 1;
        }
        .notif-bell-empty {
          padding: 24px 16px;
          text-align: center;
          color: #6b7280;
          font-size: 0.9rem;
        }
        .notif-bell-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 16px;
          text-decoration: none;
          color: #1f2737;
          border-bottom: 1px solid #f9fafb;
          position: relative;
          transition: background-color 0.15s ease;
        }
        .notif-bell-item:hover {
          background-color: #f3f4f6;
        }
        .notif-bell-item.unread {
          background-color: #eff6ff;
        }
        .notif-bell-item.unread:hover {
          background-color: #dbeafe;
        }
        .notif-bell-item-icon {
          flex-shrink: 0;
          margin-top: 2px;
        }
        .notif-bell-item-body {
          flex: 1;
          min-width: 0;
        }
        .notif-bell-item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .notif-bell-item-title {
          font-weight: 600;
          font-size: 0.88rem;
          color: #1f2737;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .notif-bell-item-badge {
          flex-shrink: 0;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 999px;
          text-transform: uppercase;
        }
        .notif-bell-item-desc {
          margin: 4px 0 0;
          font-size: 0.8rem;
          color: #6b7280;
          line-height: 1.4;
        }
        .notif-bell-item-dot {
          position: absolute;
          top: 14px;
          right: 8px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: #2563eb;
        }
        .notif-bell-footer {
          display: block;
          text-align: center;
          padding: 12px 16px;
          font-size: 0.85rem;
          font-weight: 600;
          color: #2563eb;
          text-decoration: none;
          border-top: 1px solid #f3f4f6;
          background-color: #fafafa;
        }
        .notif-bell-footer:hover {
          background-color: #f3f4f6;
        }

        @media (max-width: 480px) {
          .notif-bell-dropdown {
            position: fixed;
            top: 72px;
            left: 16px;
            right: 16px;
            width: auto;
            max-width: calc(100vw - 32px);
            max-height: calc(100vh - 100px);
          }
        }
      `}</style>
    </div>
  );
};

export default NotificationBell;
