'use client';

import React from 'react';

interface FragranceNoteFilterProps {
  notes: string[];
  selectedNote: string;
  onSelectNote: (note: string) => void;
}

export function FragranceNoteFilter({
  notes,
  selectedNote,
  onSelectNote,
}: FragranceNoteFilterProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Filter Aroma (Fragrance Note):
        </label>
        {selectedNote !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectNote('ALL')}
            className="font-mono text-xs uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer"
          >
            Reset Aroma
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          type="button"
          onClick={() => onSelectNote('ALL')}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs transition cursor-pointer font-mono tracking-wider ${
            selectedNote === 'ALL'
              ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)] font-medium'
              : 'bg-[var(--bg)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
          }`}
        >
          Semua Note
        </button>
        {notes.map((note) => {
          const isActive = selectedNote === note;
          return (
            <button
              key={note}
              type="button"
              onClick={() => onSelectNote(note)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs transition cursor-pointer font-mono tracking-wider ${
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)] font-medium'
                  : 'bg-[var(--bg)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
              }`}
            >
              {note}
            </button>
          );
        })}
      </div>
    </div>
  );
}
