import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_META, setPageMeta } from '../../utils/pageMeta';

// Memasang judul/deskripsi/canonical untuk halaman publik yang tidak mengatur judulnya sendiri.
export default function RouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const key = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const m = ROUTE_META[key];
    if (m) setPageMeta({ ...m, path: key });
  }, [pathname]);
  return null;
}
