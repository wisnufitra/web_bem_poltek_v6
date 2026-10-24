import React, { useEffect, useRef, useState } from 'react';
import { Toast } from './Toast';
import ConfirmDialog from './ConfirmDialog';
import { subscribeNotify } from '../../utils/notify';

// Dipasang SEKALI di App: menampilkan toast dan dialog konfirmasi dari notify()/confirmAsync().
// Konfirmasi yang datang bersamaan diantrikan (satu dialog pada satu waktu). Pembungkus [data-notify-confirm]
// dipakai uji E2E untuk menyetujui dialog ini seperti dulu menyetujui confirm() bawaan.
const NotifyHost = () => {
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const queue = useRef([]);

  useEffect(() => subscribeNotify((event) => {
    if (event.kind === 'toast') { setToast(event); return; }
    setDialog((current) => {
      if (current) { queue.current.push(event); return current; }
      return event;
    });
  }), []);

  const closeDialog = (result) => {
    if (!dialog) return;
    dialog.resolve(result);
    setDialog(queue.current.shift() || null);
  };

  return (
    <>
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.type === 'error' ? 7000 : 4500}
          onClose={() => setToast(null)}
        />
      )}
      {dialog && (
        <div data-notify-confirm="">
          <ConfirmDialog
            open
            title={dialog.title}
            message={dialog.message}
            danger={dialog.danger}
            confirmLabel={dialog.confirmLabel}
            cancelLabel={dialog.cancelLabel}
            onConfirm={() => closeDialog(true)}
            onCancel={() => closeDialog(false)}
          />
        </div>
      )}
    </>
  );
};

export default NotifyHost;
