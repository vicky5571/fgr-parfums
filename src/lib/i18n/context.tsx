'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, type AppLanguage } from '../../types/index.ts';
import { getDictionary, normalizeLanguage } from './index.ts';
import { LanguageContext } from './language-context.ts';

export { useLanguage } from './language-context.ts';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(DEFAULT_LANGUAGE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = normalizeLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY));
      setLangState(stored);
      document.documentElement.lang = stored;
    } catch {
      document.documentElement.lang = DEFAULT_LANGUAGE;
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== LANGUAGE_STORAGE_KEY) return;
      const next = normalizeLanguage(e.newValue);
      setLangState(next);
      document.documentElement.lang = next;
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    const normalized = normalizeLanguage(next);
    setLangState(normalized);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = normalized;
    }
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'id' : 'en';
      if (typeof document !== 'undefined') {
        document.documentElement.lang = next;
      }
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ lang, mounted, setLanguage, toggleLanguage, t: getDictionary(lang) }),
    [lang, mounted, setLanguage, toggleLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
