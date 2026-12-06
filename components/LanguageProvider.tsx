'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getDictionary, normalizeLang, type Dictionary } from '@/lib/i18n';
import type { Lang } from '@/lib/validation';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  t: getDictionary('en'),
});

export function LanguageProvider({
  initialLang = 'en',
  children,
}: {
  initialLang?: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('lang');
      if (saved === 'en' || saved === 'hi' || saved === 'mr') {
        setLangState(saved);
        document.cookie = `lang=${saved}; path=/; max-age=31536000; SameSite=Lax`;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    const clean = normalizeLang(next);
    setLangState(clean);
    try {
      window.localStorage.setItem('lang', clean);
      document.cookie = `lang=${clean}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = clean;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: getDictionary(lang),
    }),
    [lang, setLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useT() {
  return useContext(LanguageContext);
}
