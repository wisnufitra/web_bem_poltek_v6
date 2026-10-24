import React, { useLayoutEffect, useRef } from 'react';
import { setMarkerCss, releaseMarker } from '../../utils/cspSafeStyle';

// Pengganti `<style>{css}</style>` yang aman CSP (lihat utils/cspSafeStyle.js). Merender penanda <template> kosong di posisi
// yang sama dengan <style> lama (urutan cascade & jumlah elemen anak tetap), lalu menerapkan CSS lewat lembar gaya bentukan.
const InlineCss = ({ css }) => {
  const ref = useRef(null);
  useLayoutEffect(() => { setMarkerCss(ref.current, css); }, [css]);
  useLayoutEffect(() => {
    const node = ref.current;
    return () => releaseMarker(node);
  }, []);
  return <template ref={ref} data-inline-css="" />;
};

export default InlineCss;
