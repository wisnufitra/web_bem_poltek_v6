import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { collection, onSnapshot } from 'firebase/firestore';
import { AlertCircle, RefreshCw, SearchX, Building2 } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import {
  parseDirectoryQuery, serializeDirectoryQuery, isDefaultFilters, buildDirectoryEntries, filterEntries, sortEntries, categoryCounts, popularTags,
} from '../utils/orgDirectory';
import InlineCss from '../components/common/InlineCss';
import OrgCard from '../components/organisasi/OrgCard';
import CategoryTabs from '../components/organisasi/CategoryTabs';
import OrgFilters from '../components/organisasi/OrgFilters';
import { ORG_SHARED_CSS } from '../components/organisasi/organisasi.styles';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES } from './DaftarOrganisasi.styles';

const PANEL_ID = 'do-panel';
const SEARCH_DEBOUNCE_MS = 300;
const MAX_TAG_CHIPS = 8;
const SKELETON_COUNT = 6;

const SkeletonGrid = () => (
  <ul className="do-grid" aria-hidden="true">
    {Array.from({ length: SKELETON_COUNT }, (_, i) => (
      <li key={i}>
        <div className="do-skel-card">
          <div className="org-skel do-skel-banner" />
          <div className="org-skel do-skel-logo" />
          <div className="org-skel do-skel-line w60" />
          <div className="org-skel do-skel-line w90" />
          <div className="org-skel do-skel-line w90" />
          <div className="org-skel do-skel-line w40" />
        </div>
      </li>
    ))}
  </ul>
);

const DaftarOrganisasi = () => {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [organisasi, setOrganisasi] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [retryKey, setRetryKey] = useState(0);

  // Status filter hidup di query URL (tautan bisa dibagikan, tombol Kembali berfungsi). Teks pencarian punya salinan lokal
  // supaya mengetik tidak tersendat; URL-nya diperbarui setelah jeda singkat (dan tanpa menambah riwayat).
  const urlFilters = useMemo(() => parseDirectoryQuery(searchParams), [searchParams]);
  const [qInput, setQInput] = useState(urlFilters.q);
  const [lastUrlQ, setLastUrlQ] = useState(urlFilters.q);
  if (lastUrlQ !== urlFilters.q) { // URL berubah dari luar (Kembali/Maju, atur ulang, tautan): ikuti
    setLastUrlQ(urlFilters.q);
    setQInput(urlFilters.q);
  }
  const filters = useMemo(() => ({ ...urlFilters, q: qInput }), [urlFilters, qInput]);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  // Bila URL berubah (Kembali/Maju, chip, atur ulang), jeda pencarian yang tertunda dibatalkan agar tidak menimpa URL baru.
  useEffect(() => { clearTimeout(timerRef.current); }, [searchParams]);

  useEffect(() => { document.title = `${t('directory.title')} | BEM Poltek Nuklir`; }, [t]);

  // Langganan Firestore: sengaja tidak bergantung pada `t`/bahasa. Urutan dilakukan di klien (orderBy("nama") di server
  // diam-diam membuang dokumen yang belum punya kolom nama).
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'organisasi'), (snapshot) => {
      setOrganisasi(snapshot.docs.map((d) => ({ ...d.data(), id: d.id })));
      setStatus('ready');
    }, (error) => { reportSnapshotError(error, 'pages/DaftarOrganisasi'); setStatus('error'); });
    return () => unsubscribe();
  }, [retryKey]);

  const retry = () => { setStatus('loading'); setRetryKey((k) => k + 1); };

  const writeUrl = (next, replace) => {
    const qs = serializeDirectoryQuery(next);
    if (qs === searchParams.toString()) return; // tidak berubah: jangan menumpuk riwayat peramban
    setSearchParams(new URLSearchParams(qs), { replace });
  };
  const onChange = (patch) => {
    clearTimeout(timerRef.current);
    writeUrl({ ...urlFilters, q: qInput, ...patch }, false);
  };
  const onQ = (value) => {
    setQInput(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSearchParams((prev) => new URLSearchParams(serializeDirectoryQuery({ ...parseDirectoryQuery(prev), q: value })), { replace: true });
    }, SEARCH_DEBOUNCE_MS);
  };
  const onReset = () => {
    clearTimeout(timerRef.current);
    setQInput('');
    setSearchParams(new URLSearchParams(), { replace: false });
  };

  const entries = useMemo(() => buildDirectoryEntries(organisasi), [organisasi]);
  const counts = useMemo(() => categoryCounts(entries, filters), [entries, filters]);
  const visible = useMemo(() => sortEntries(filterEntries(entries, filters), filters.urut), [entries, filters]);
  const tagChips = useMemo(() => {
    const top = popularTags(entries, MAX_TAG_CHIPS).map((x) => x.tag);
    return filters.tag && !top.includes(filters.tag) ? [filters.tag, ...top] : top;
  }, [entries, filters.tag]);

  const ready = status === 'ready';
  const total = entries.length;
  const categoryTotal = filters.kategori === 'ALL' ? total : entries.filter((e) => e.view.kategori === filters.kategori).length;
  const resultsText = ready ? t('directory.results', { shown: visible.length, total }) : '';

  return (
    <div className="do-page">
      <InlineCss css={ORG_SHARED_CSS} />
      <InlineCss css={CSS_STYLES} />

      <header className="do-hero">
        <div className="do-wrap">
          <h1 className="do-title">{t('directory.title')}</h1>
          <p className="do-subtitle">{t('directory.subtitle')}</p>
          {ready && total > 0 && <span className="do-count">{t(total === 1 ? 'directory.countOne' : 'directory.count', { n: total })}</span>}
        </div>
      </header>

      <div className="do-tabs-bar">
        <CategoryTabs value={filters.kategori} counts={counts} onChange={(k) => onChange({ kategori: k })} panelId={PANEL_ID} />
      </div>

      <div className="do-main">
        <div className="do-wrap">
          <OrgFilters qValue={qInput} onQ={onQ} filters={filters} onChange={onChange} tags={tagChips}
            showReset={!isDefaultFilters(filters)} onReset={onReset} resultsText={resultsText} />

          <div className="do-panel" id={PANEL_ID} role="tabpanel" aria-labelledby={`do-tab-${filters.kategori}`} aria-busy={status === 'loading'}>
            <h2 className="do-h2">{t('directory.resultsHeading')}</h2>

            {status === 'loading' && (
              <>
                <p className="org-sr-only" role="status">{t('directory.loading')}</p>
                <SkeletonGrid />
              </>
            )}

            {status === 'error' && (
              <div className="do-state do-state--error" role="alert">
                <AlertCircle className="do-state-icon" size={40} aria-hidden="true" />
                <p className="do-state-title">{t('directory.errorTitle')}</p>
                <p className="do-state-desc">{t('directory.errorDesc')}</p>
                <button type="button" className="org-btn org-btn-primary" onClick={retry}><RefreshCw size={16} aria-hidden="true" />{t('directory.retry')}</button>
              </div>
            )}

            {ready && visible.length === 0 && (
              <div className="do-state">
                {total === 0 || categoryTotal === 0
                  ? <Building2 className="do-state-icon" size={40} aria-hidden="true" />
                  : <SearchX className="do-state-icon" size={40} aria-hidden="true" />}
                <p className="do-state-title">
                  {total === 0 ? t('directory.emptyAll') : categoryTotal === 0 ? t('directory.emptyNone') : t('directory.emptySearch')}
                </p>
                {total > 0 && categoryTotal > 0 && <p className="do-state-desc">{t('directory.emptyFilterHint')}</p>}
              </div>
            )}

            {ready && visible.length > 0 && (
              <ul className="do-grid">
                {visible.map((entry) => <li key={entry.id}><OrgCard entry={entry} /></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DaftarOrganisasi;
