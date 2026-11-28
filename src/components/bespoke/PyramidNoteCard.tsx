'use client';

import React from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { getIngredientColor } from '../../lib/bespoke-colors.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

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
  const { t } = useLanguage();
  const surcharge = note.bespokeSurcharge ?? 0;
  const liquidTint = getIngredientColor(note.name, [note]);
  const feeLabel =
    surcharge >= 1000 && surcharge % 1000 === 0
      ? t.bespoke.noteCard.feeK(surcharge / 1000)
      : `+${formatRupiah(surcharge)}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex items-center justify-between rounded-lg border p-3 text-left transition-colors cursor-pointer ${
        isSelected
          ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
      }`}
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full border border-[var(--ink)]/20"
            style={{ backgroundColor: liquidTint }}
            aria-hidden="true"
          />
          <span className="font-serif text-sm text-[var(--ink)] truncate">{note.name}</span>
          {surcharge > 0 && (
            <span className="rounded bg-[var(--gold-soft)] px-1 py-0.5 font-mono text-[9px] font-semibold text-[var(--gold-strong)]">
              {feeLabel}
            </span>
          )}
        </div>
        {note.olfactoryFamily && (
          <span className="block font-mono text-[10px] text-[var(--muted)] uppercase tracking-wider">
            {note.olfactoryFamily}
          </span>
        )}
      </div>

      <div
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[8px] transition-colors ${
          isSelected
            ? 'border-[var(--gold)] bg-[var(--gold)] text-[var(--gold-ink)]'
            : 'border-[var(--line)] bg-[var(--bg)] text-transparent'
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
