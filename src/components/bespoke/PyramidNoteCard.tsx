'use client';

import React from 'react';
import type { FragranceNote } from '../../types/index.ts';
import { PRECIOUS_NOTE_NAMES } from '../../lib/bespoke.ts';

interface PyramidNoteCardProps {
  note: FragranceNote;
  isSelected: boolean;
  disabled: boolean;
  onToggle: () => void;
}

export function PyramidNoteCard({
  note,
  isSelected,
  disabled,
  onToggle,
}: PyramidNoteCardProps) {
  const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
    note.name.toLowerCase().includes(pn.toLowerCase())
  );

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className={`group flex items-center justify-between rounded-lg border p-3 text-left transition-all ${
        isSelected
          ? 'border-amber-400/80 bg-amber-400/10 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
          : disabled
          ? 'border-neutral-900 bg-neutral-950/40 opacity-40 cursor-not-allowed'
          : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700 cursor-pointer'
      }`}
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <span className="font-serif text-sm text-white truncate">{note.name}</span>
          {isPrecious && (
            <span className="rounded bg-amber-400/20 px-1 py-0.5 font-mono text-[9px] text-amber-300">
              +50rb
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
}
