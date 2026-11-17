import React from 'react';

const TICKER_TEXT =
  'FRG PARFUME · INDONESIAN HAUTE PERFUMERY · CRAFTED WITH BOTANICAL PRECISION · DIRECT ORDER VIA WHATSAPP · ';

export function ApothecaryTicker() {
  return (
    <div
      className="relative z-20 w-full overflow-hidden bg-[var(--accent)] text-white py-1.5 border-b border-[var(--line)] select-none"
      role="region"
      aria-label="Pengumuman butik parfum"
    >
      <div className="animate-ticker hover:[animation-play-state:paused] flex whitespace-nowrap cursor-default">
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium px-4">
          {TICKER_TEXT}
        </span>
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium px-4">
          {TICKER_TEXT}
        </span>
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium px-4">
          {TICKER_TEXT}
        </span>
        <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium px-4">
          {TICKER_TEXT}
        </span>
      </div>
    </div>
  );
}
