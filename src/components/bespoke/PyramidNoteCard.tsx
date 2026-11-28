'use client';

import React from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { getIngredientColor } from '../../lib/bespoke-colors.ts';
import { formatRupiah } from '../../lib/formatters.ts';

interface PyramidNoteCardProps {
  note: FragranceNote;
  isSelected: boolean;
  onToggle: () => void;
}

export const PyramidNoteCard = React.memo(function PyramidNoteCard({
  note,
  isSelected,
  onToggle,
}: PyramidNoteCardProps) {
  const surcharge = note.bespokeSurcharge ?? 0;
  const liquidTint = getIngredientColor(note.name, [note]);
  const feeLabel =
    surcharge >= 1000 && surcharge % 1000 === 0
      ? `+${surcharge / 1000}rb`
      : `+${formatRupiah(surcharge)}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex items-center justify-between rounded-lg border p-3 text-left transition-colors cursor-pointer ${
        isSelected
          ? 'border-amber-400/80 bg-amber-400/10 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
          : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
      }`}
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full border border-white/20"
            style={{ backgroundColor: liquidTint }}
            aria-hidden="true"
          />
          <span className="font-serif text-sm text-white truncate">{note.name}</span>
          {surcharge > 0 && (
            <span className="rounded bg-amber-400/20 px-1 py-0.5 font-mono text-[9px] text-amber-300">
              {feeLabel}
            </span>
          )}
        </div>
        {note.olfactoryFamily && (
          <span className="block font-mono text-[10px] text-neutral-500 uppercase tracking-wider">
            {note.olfactoryFamily}
          </span>
        )}
      </div>

      <div
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[8px] transition-colors ${
          isSelected
            ? 'border-amber-400 bg-amber-400 text-black'
            : 'border-neutral-700 bg-neutral-900 text-transparent'
        }`}
      >
        {isSelected && (
          <svg
            className="w-2.5 h-2.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </div>
    </button>
  );
});
