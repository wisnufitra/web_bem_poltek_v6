import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

// Penampil PDF di dalam situs (PDF.js), tanpa iframe pihak ketiga: tidak ada tautan keluar sama sekali.
// Halaman digambar malas (hanya yang terlihat) agar hemat memori & kuota. `src` harus satu asal (/pdf/<slug>.pdf).
export default function PdfViewer({ src, title, labels }) {
  const boxRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [width, setWidth] = useState(0);

  // Muat PDF.js hanya saat penampil dipakai (tidak membebani bundle utama).
  useEffect(() => {
    let dead = false; let task = null;
    setPdf(null); setError(false);
    (async () => {
      try {
        const lib = await import('pdfjs-dist/legacy/build/pdf.js');
        const worker = (await import('pdfjs-dist/legacy/build/pdf.worker.min.js?url')).default;
        lib.GlobalWorkerOptions.workerSrc = worker;
        task = lib.getDocument({ url: src, isEvalSupported: false, enableXfa: false });
        const doc = await task.promise;
        if (!dead) setPdf(doc);
      } catch (e) { if (!dead) setError(true); }
    })();
    return () => { dead = true; if (task) task.destroy().catch(() => {}); };
  }, [src]);

  useEffect(() => {
    const el = boxRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setWidth(Math.floor(el.clientWidth)));
    ro.observe(el); setWidth(Math.floor(el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const clamp = (z) => Math.min(3, Math.max(0.6, Math.round(z * 10) / 10));
  const pages = pdf ? Array.from({ length: pdf.numPages }, (_, i) => i + 1) : [];

  return (
    <div className="pdfv">
      <div className="pdfv-bar">
        <span className="pdfv-count" aria-live="polite">{pdf ? `${page} / ${pdf.numPages}` : '…'}</span>
        <span className="pdfv-zoom">
          <button type="button" onClick={() => setZoom((z) => clamp(z - 0.2))} aria-label={labels.zoomOut} title={labels.zoomOut}><ZoomOut size={16} aria-hidden="true" /></button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => clamp(z + 0.2))} aria-label={labels.zoomIn} title={labels.zoomIn}><ZoomIn size={16} aria-hidden="true" /></button>
        </span>
      </div>
      <div className="pdfv-scroll" ref={boxRef} role="document" aria-label={title}>
        {error && <div className="pdfv-msg">{labels.failed}</div>}
        {!error && !pdf && <div className="pdfv-msg">{labels.loading}</div>}
        {pdf && width > 0 && pages.map((n) => (
          <PdfPage key={`${n}-${zoom}-${width}`} pdf={pdf} n={n} cssWidth={Math.max(200, (width - 24) * zoom)} onVisible={setPage} />
        ))}
      </div>
    </div>
  );
}

function PdfPage({ pdf, n, cssWidth, onVisible }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [ratio, setRatio] = useState(1.414);
  const drawn = useRef(false);

  const draw = useCallback(async () => {
    if (drawn.current) return; drawn.current = true;
    try {
      const pg = await pdf.getPage(n);
      const base = pg.getViewport({ scale: 1 });
      const scale = cssWidth / base.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = pg.getViewport({ scale: scale * dpr });
      const c = canvasRef.current; if (!c) return;
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      c.style.width = `${cssWidth}px`; c.style.height = `${Math.floor(vp.height / dpr)}px`;
      setRatio(base.height / base.width);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    } catch (e) { drawn.current = false; }
  }, [pdf, n, cssWidth]);

  useEffect(() => {
    const el = wrapRef.current; if (!el) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { draw(); if (en.intersectionRatio > 0.3) onVisible(n); } });
    }, { rootMargin: '600px 0px', threshold: [0, 0.3] });
    io.observe(el);
    return () => io.disconnect();
  }, [draw, n, onVisible]);

  return (
    <div ref={wrapRef} className="pdfv-page" style={{ width: cssWidth, minHeight: Math.floor(cssWidth * ratio) }}>
      <canvas ref={canvasRef} />
    </div>
  );
}
