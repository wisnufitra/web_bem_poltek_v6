import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dictionaries } from './dictionaries';
import { DEFAULT_LANG, LANG_STORAGE_KEY, normalizeLang, translate, formatDate, formatNumber } from './translate';

const readStoredLang = () => {
  try { return normalizeLang(localStorage.getItem(LANG_STORAGE_KEY)); } catch (e) { return DEFAULT_LANG; }
};

// Di luar penyedia (mis. uji komponen terpisah) semuanya tetap jalan dalam bahasa Indonesia.
const fallbackValue = {
  lang: DEFAULT_LANG,
  setLang: () => {},
  t: (key, vars) => translate(dictionaries, DEFAULT_LANG, key, vars),
  formatDate: (v, o) => formatDate(v, DEFAULT_LANG, o),
  formatNumber: (v, o) => formatNumber(v, DEFAULT_LANG, o),
};
const I18nContext = createContext(fallbackValue);

export const I18nProvider = ({ children, initialLang }) => {
  const [lang, setLangState] = useState(() => (initialLang ? normalizeLang(initialLang) : readStoredLang()));

  const setLang = useCallback((next) => {
    const l = normalizeLang(next);
    setLangState(l);
    try { localStorage.setItem(LANG_STORAGE_KEY, l); } catch (e) { /* penyimpanan diblokir: pilihan berlaku untuk sesi ini saja */ }
  }, []);

  // Pembaca layar, penerjemah browser, dan pengindeks mesin pencari membaca atribut ini.
  useEffect(() => { try { document.documentElement.lang = lang; } catch (e) { /* abaikan */ } }, [lang]);

  const value = useMemo(() => ({
    lang,
    setLang,
    t: (key, vars) => translate(dictionaries, lang, key, vars),
    formatDate: (v, o) => formatDate(v, lang, o),
    formatNumber: (v, o) => formatNumber(v, lang, o),
  }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
