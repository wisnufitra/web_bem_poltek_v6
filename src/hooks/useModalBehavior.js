import { useEffect, useRef } from 'react';

// Perilaku dasar jendela modal halaman publik: tombol Esc menutup, dan halaman di belakangnya tidak ikut tergulir.
// `aktif` = apakah modal sedang terbuka; `onClose` = fungsi penutup. Aman dipanggil berulang (penguncian bersarang dihitung).
let lockCount = 0;
let prevOverflow = '';

export const useModalBehavior = (aktif, onClose) => {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!aktif) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current && closeRef.current(); };
    document.addEventListener('keydown', onKey);
    if (lockCount === 0) { prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    lockCount += 1;
    return () => {
      document.removeEventListener('keydown', onKey);
      lockCount -= 1;
      if (lockCount === 0) document.body.style.overflow = prevOverflow;
    };
  }, [aktif]);
};

// Untuk elemen non-tautan yang bisa diklik (kartu, sel): Enter/Spasi memicu aksi yang sama dengan klik.
export const keyActivate = (handler) => (e) => {
  if (e.target !== e.currentTarget) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(e); }
};
