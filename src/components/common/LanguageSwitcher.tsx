'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function LanguageSwitcher() {
  const { lang, mounted, toggleLanguage, t } = useLanguage();

  if (!mounted) {
    return (
      <div
        className="h-8 w-[32px] sm:w-[42px] rounded-full border border-[var(--line)] opacity-0"
        aria-hidden="true"
      />
    );
  }

  const label = lang === 'en' ? t.common.switchToId : t.common.switchToEn;

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={label}
      title={label}
      className="touch-target flex h-8 min-w-[32px] sm:min-w-[42px] items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-1.5 sm:px-3 font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
    >
      {lang.toUpperCase()}
    </button>
  );
}
