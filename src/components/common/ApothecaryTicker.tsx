'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function ApothecaryTicker() {
  const { t } = useLanguage();
  const tickerText = t.common.tickerText;

  return (
    <div
      className="relative z-20 w-full overflow-hidden bg-[var(--accent)] text-white py-1.5 border-b border-[var(--line)] select-none"
      role="region"
      aria-label={t.common.tickerAria}
    >
      <div className="animate-ticker hover:[animation-play-state:paused] flex whitespace-nowrap cursor-default">
        {[0, 1, 2, 3].map((idx) => (
          <span
            key={idx}
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium px-4"
          >
            {tickerText}
          </span>
        ))}
      </div>
    </div>
  );
}
