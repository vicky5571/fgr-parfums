'use client';

import React, { useState } from 'react';

interface FragranceNoteFilterProps {
  notes: string[];
  selectedNote: string;
  onSelectNote: (note: string) => void;
}

const VISIBLE_LIMIT = 14;

export function FragranceNoteFilter({
  notes,
  selectedNote,
  onSelectNote,
}: FragranceNoteFilterProps) {
  const [expanded, setExpanded] = useState(false);

  const visibleNotes = expanded
    ? notes
    : notes.filter((note, index) => note === selectedNote || index < VISIBLE_LIMIT);
  const hiddenCount = notes.length - visibleNotes.length;

  const tagClass = (isActive: boolean) =>
    `rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
      isActive
        ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
        : 'border-[var(--line)] text-[var(--muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]'
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
          Telusuri Aroma
        </span>
        {selectedNote !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectNote('ALL')}
            className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer"
          >
            Reset aroma
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSelectNote('ALL')}
          className={tagClass(selectedNote === 'ALL')}
          aria-pressed={selectedNote === 'ALL'}
        >
          Semua Note
        </button>
        {visibleNotes.map((note) => (
          <button
            key={note}
            type="button"
            onClick={() => onSelectNote(note)}
            className={tagClass(selectedNote === note)}
            aria-pressed={selectedNote === note}
          >
            {note}
          </button>
        ))}
      </div>

      {(hiddenCount > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-fit font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          {expanded
            ? 'Tampilkan lebih sedikit ↑'
            : `Tampilkan ${hiddenCount} aroma lainnya ↓`}
        </button>
      )}
    </div>
  );
}
