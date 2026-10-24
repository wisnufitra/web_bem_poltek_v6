import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';
import { reportSnapshotError } from '../utils/snapshotError';

// Memantau satu dokumen pemilihan_events/{eventId} dan melaporkan statusnya dengan JUJUR:
//   'loading' (menunggu data pertama) | 'ready' | 'missing' (dokumen tidak ada) | 'denied' (izin ditolak) | 'error' (lainnya)
// Sebelumnya halaman panitia hanya memanggil setEvent bila dokumen ada, tanpa handler error, sehingga event yang
// tidak ditemukan / wewenang yang dicabut membuat halaman macet selamanya di tulisan "Memuat...".
const useEventDoc = (eventId, enabled = true, label = 'useEventDoc') => {
  const [state, setState] = useState({ event: null, status: 'loading' });

  useEffect(() => {
    if (!eventId || !enabled) return undefined;
    setState({ event: null, status: 'loading' });
    return onSnapshot(
      doc(db, 'pemilihan_events', eventId),
      (snap) => {
        if (snap.exists()) setState({ event: { id: snap.id, ...snap.data() }, status: 'ready' });
        else setState({ event: null, status: 'missing' });
      },
      (error) => {
        reportSnapshotError(error, label);
        setState({ event: null, status: error && error.code === 'permission-denied' ? 'denied' : 'error' });
      }
    );
  }, [eventId, enabled, label]);

  return state;
};

export default useEventDoc;
