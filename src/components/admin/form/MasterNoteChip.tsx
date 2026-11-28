'use client';

import React from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

export const MASTER_CHIP_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-[var(--gold)] focus-visible:outline-offset-2';

function EnterKeyIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-2.5 w-2.5 shrink-0"
    >
      <polyline points="9 10 4 15 9 20" />
      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
    </svg>
  );
}

interface MasterNoteChipProps {
  item: FragranceNoteWithStats;
  isSelected: boolean;
  isEnterTarget: boolean;
  otherLayers: NoteLayer[];
  color: string;
  onSelect: () => void;
}

/**
 * Interactive master fragrance note toggle pill with chosen, subtle Enter-target, and neutral states.
 */
export function MasterNoteChip({
  item,
  isSelected,
  isEnterTarget,
  otherLayers,
  color,
  onSelect,
}: MasterNoteChipProps) {
  const { t } = useLanguage();
  const layerLabels = t.admin.productForm.layerShort;
  const enterSrHint = t.admin.productForm.pyramid.enterSrHint;
  const toneClass = isSelected
    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold shadow-sm'
    : isEnterTarget
      ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--ink)] hover:border-[var(--gold)]'
      : 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]/50 hover:bg-[var(--surface-hover)]';

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      title={item.olfactoryFamily || 'Aromatic'}
      className={`inline-flex min-h-7 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition cursor-pointer ${MASTER_CHIP_FOCUS_RING} ${toneClass}`}
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      <span>{item.name}</span>
      {(item.totalUsage ?? 0) > 0 && (
        <span className="text-[10px] text-[var(--muted)]">· {item.totalUsage}</span>
      )}
      {otherLayers.length > 0 && (
        <span className="rounded bg-[var(--surface-hover)] px-1 text-[9px] text-[var(--muted)]">
          {otherLayers.map((l) => layerLabels[l]).join('/')}
        </span>
      )}
      {isEnterTarget && (
        <>
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center rounded border border-[var(--gold-border)] bg-[var(--gold-soft)] px-1 py-0.5 text-[var(--gold-strong)]"
          >
            <EnterKeyIcon />
          </span>
          <span className="sr-only">{enterSrHint}</span>
        </>
      )}
    </button>
  );
}
