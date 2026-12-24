import React, { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { ORG_CATEGORY_ORDER } from '../../utils/orgProfile';
import { CATEGORY_CHIP_KEYS } from './categoryMeta';

const KEYS = ['ALL', ...ORG_CATEGORY_ORDER];

// Chip kategori sebagai tab (WAI-ARIA): panah kiri/kanan, Home, End memindahkan fokus; Enter/Spasi memilih (aktivasi manual,
// supaya penjelajahan dengan keyboard tidak menumpuk riwayat peramban). Kategori kosong tetap tampil, hanya diredupkan.
const CategoryTabs = ({ value, counts, onChange, panelId }) => {
    const { t } = useI18n();
    const listRef = useRef(null);
    const tabRefs = useRef({});

    // Di HP deretan chip bergulir; tab terpilih dibawa ke tengah (hanya menggulir deretan itu, bukan halaman).
    useEffect(() => {
        const list = listRef.current;
        const el = tabRefs.current[value];
        if (!list || !el || typeof list.scrollTo !== 'function') return;
        list.scrollTo({ left: Math.max(0, el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2) });
    }, [value]);

    const onKeyDown = (e) => {
        const i = KEYS.indexOf(document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.cat : value);
        let next = null;
        if (e.key === 'ArrowRight') next = KEYS[(i + 1) % KEYS.length];
        else if (e.key === 'ArrowLeft') next = KEYS[(i - 1 + KEYS.length) % KEYS.length];
        else if (e.key === 'Home') next = KEYS[0];
        else if (e.key === 'End') next = KEYS[KEYS.length - 1];
        if (!next) return;
        e.preventDefault();
        if (tabRefs.current[next]) tabRefs.current[next].focus();
    };

    return (
        <div className="do-tabs" role="tablist" aria-label={t('directory.categoriesLabel')} ref={listRef} onKeyDown={onKeyDown}>
            {KEYS.map((k) => {
                const n = counts[k] || 0;
                const selected = value === k;
                return (
                    <button key={k} type="button" role="tab" id={`do-tab-${k}`} data-cat={k} aria-selected={selected} aria-controls={panelId}
                        tabIndex={selected ? 0 : -1} ref={(el) => { tabRefs.current[k] = el; }}
                        className={`do-tab${n === 0 && k !== 'ALL' ? ' is-empty' : ''}`} onClick={() => onChange(k)}>
                        <span>{k === 'ALL' ? t('directory.chipAll') : t(CATEGORY_CHIP_KEYS[k])}</span>
                        <span className="do-tab-count">{n}</span>
                    </button>
                );
            })}
        </div>
    );
};

export default CategoryTabs;
