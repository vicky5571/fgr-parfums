'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export interface CatalogSearchBarProps {
  value: string;
  onChange: (query: string) => void;
  onClear: () => void;
  placeholder?: string;
  className?: string;
}

export function CatalogSearchBar({
  value,
  onChange,
  onClear,
  placeholder,
  className = '',
}: CatalogSearchBarProps) {
  const { t } = useLanguage();
  const s = t.catalog.search;

  return (
    <div className={`relative w-full max-w-xl ${className}`}>
      <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]">
        <svg className="h-4 w-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? s.placeholder}
        aria-label={s.ariaLabel}
        className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 py-3 pl-11 pr-10 text-xs sm:text-sm text-[var(--ink)] placeholder-[var(--muted)] backdrop-blur-md transition-all focus:border-amber-500/60 focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-amber-500/10"
      />

      {value.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          aria-label={s.clearAria}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <svg className="h-3.5 w-3.5 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}
