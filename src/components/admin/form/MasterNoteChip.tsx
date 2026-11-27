'use client';

import React from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';

const LAYER_SHORT_LABELS: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

export const MASTER_CHIP_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2';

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
  isRecommended: boolean;
  isEnterTarget: boolean;
  otherLayers: NoteLayer[];
  color: string;
  onSelect: () => void;
}

/**
 * Interactive master fragrance note toggle pill with chosen, recommended, and Enter-target states.
 */
export function MasterNoteChip({
  item,
  isSelected,
  isRecommended,
  isEnterTarget,
  otherLayers,
  color,
  onSelect,
}: MasterNoteChipProps) {
  const toneClass = isSelected
    ? 'border-amber-400/80 bg-amber-500/25 text-amber-100 font-semibold shadow-sm shadow-amber-500/15'
    : isEnterTarget
      ? 'border-amber-400/50 bg-amber-500/12 text-amber-50 hover:border-amber-400/70 hover:bg-amber-500/20'
      : isRecommended
        ? 'border-amber-500/35 bg-amber-500/[0.08] text-amber-100/95 hover:border-amber-500/50 hover:bg-amber-500/15'
        : 'border-neutral-800/90 bg-neutral-900/90 text-neutral-300 hover:border-neutral-700 hover:text-neutral-100';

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
        <span className="text-[10px] text-neutral-400">· {item.totalUsage}</span>
      )}
      {otherLayers.length > 0 && (
        <span className="rounded bg-neutral-800 px-1 text-[9px] text-neutral-400">
          {otherLayers.map((l) => LAYER_SHORT_LABELS[l]).join('/')}
        </span>
      )}
      {isEnterTarget && (
        <>
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center rounded border border-amber-400/45 bg-amber-500/15 px-1 py-0.5 text-amber-200"
          >
            <EnterKeyIcon />
          </span>
          <span className="sr-only">(tekan Enter untuk memilih)</span>
        </>
      )}
    </button>
  );
}
