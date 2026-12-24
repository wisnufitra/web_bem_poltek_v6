import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { MAX_QUERY_LENGTH, SORT_KEYS } from '../../utils/orgDirectory';

const SORT_LABEL_KEYS = { nama: 'directory.sort.nama', lengkap: 'directory.sort.lengkap', buka: 'directory.sort.buka' };

// Pencarian, saklar "pendaftaran dibuka", urutan, chip tag, hitungan hasil (aria-live), dan tombol atur ulang.
// Komponen ini tidak menyimpan status: semuanya dikendalikan halaman (yang menyinkronkannya ke query URL).
const OrgFilters = ({ qValue, onQ, filters, onChange, tags, showReset, onReset, resultsText }) => {
    const { t } = useI18n();
    return (
        <div className="do-filters" role="search" aria-label={t('directory.filters.label')}>
            <div className="do-search">
                <Search className="do-search-icon" size={18} aria-hidden="true" />
                <label className="org-sr-only" htmlFor="do-search-input">{t('directory.search.label')}</label>
                <input id="do-search-input" className="do-input" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck="false"
                    maxLength={MAX_QUERY_LENGTH} placeholder={t('directory.search.placeholder')} value={qValue} onChange={(e) => onQ(e.target.value)} />
                {qValue && (
                    <button type="button" className="do-clear" aria-label={t('directory.search.clear')} onClick={() => onQ('')}><X size={18} aria-hidden="true" /></button>
                )}
            </div>

            <div className="do-row">
                <label className="do-check">
                    <input type="checkbox" checked={filters.buka} onChange={(e) => onChange({ buka: e.target.checked })} />
                    <span>{t('directory.filter.open')}</span>
                </label>
                <div className="do-sort">
                    <label htmlFor="do-sort-select">{t('directory.sort.label')}</label>
                    <select id="do-sort-select" className="do-select" value={filters.urut} onChange={(e) => onChange({ urut: e.target.value })}>
                        {SORT_KEYS.map((k) => <option key={k} value={k}>{t(SORT_LABEL_KEYS[k])}</option>)}
                    </select>
                </div>
            </div>

            {tags.length > 0 && (
                <div className="do-tagbar" role="group" aria-label={t('directory.filter.tags')}>
                    <span className="do-tagbar-label" aria-hidden="true">{t('directory.filter.tags')}</span>
                    <div className="do-tagchips">
                        {tags.map((tag) => {
                            const on = filters.tag === tag;
                            return (
                                <button key={tag} type="button" className="do-tagchip" aria-pressed={on} onClick={() => onChange({ tag: on ? '' : tag })}>
                                    <span className="do-tagchip-pill">#{tag}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="do-resultsbar">
                <p className="do-results" role="status" aria-live="polite" aria-atomic="true">{resultsText}</p>
                {showReset && (
                    <button type="button" className="org-btn org-btn-soft do-reset" onClick={onReset}><RotateCcw size={16} aria-hidden="true" />{t('directory.filter.reset')}</button>
                )}
            </div>
        </div>
    );
};

export default OrgFilters;
