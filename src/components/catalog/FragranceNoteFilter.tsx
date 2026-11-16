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
        <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Filter Aroma (Fragrance Note):
        </label>
        {selectedNote !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectNote('ALL')}
            className="text-xs text-amber-400 hover:underline cursor-pointer"
          >
            Reset Aroma
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          type="button"
          onClick={() => onSelectNote('ALL')}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs transition cursor-pointer ${
            selectedNote === 'ALL'
              ? 'bg-neutral-800 text-amber-400 border border-amber-500/40 font-medium'
              : 'bg-neutral-950 text-neutral-500 border border-neutral-800/80 hover:text-neutral-300 hover:border-neutral-700'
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
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs transition cursor-pointer ${
                isActive
                  ? 'bg-neutral-800 text-amber-400 border border-amber-500/40 font-medium'
                  : 'bg-neutral-950 text-neutral-500 border border-neutral-800/80 hover:text-neutral-300 hover:border-neutral-700'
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
