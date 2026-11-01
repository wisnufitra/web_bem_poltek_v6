// Gaya untuk NotificationBell.jsx (dipindah otomatis agar berkas komponen lebih ringkas; isi tidak berubah).
export const INLINE_CSS_1 = `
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
          overflow-wrap: anywhere;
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
      `;
