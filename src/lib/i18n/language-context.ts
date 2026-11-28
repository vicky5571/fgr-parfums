'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_LANGUAGE, type AppLanguage } from '../../types/index.ts';
import { getDictionary, type I18nDictionary } from './index.ts';

export interface LanguageContextValue {
  lang: AppLanguage;
  mounted: boolean;
  setLanguage: (next: AppLanguage) => void;
  toggleLanguage: () => void;
  t: I18nDictionary;
}

export const LanguageContext = createContext<LanguageContextValue>({
  lang: DEFAULT_LANGUAGE,
  mounted: false,
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: getDictionary(DEFAULT_LANGUAGE),
});

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
