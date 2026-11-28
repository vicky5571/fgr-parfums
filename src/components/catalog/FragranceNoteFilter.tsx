'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface FragranceNoteFilterProps {
  notes: string[];
  selectedNote: string;
  onSelectNote: (note: string) => void;
}

const VISIBLE_LIMIT = 14;

/**
 * Editorial olfactory note filter featuring an ink bleed / perfume droplet
 * absorption animation when a note pill is selected or hovered.
 */
export function FragranceNoteFilter({
  notes,
  selectedNote,
  onSelectNote,
}: FragranceNoteFilterProps) {
  const { t } = useLanguage();
  const nf = t.catalog.noteFilter;
  const [expanded, setExpanded] = useState(false);

  if (notes.length === 0) return null;

  const visibleNotes = expanded
    ? notes
    : notes.filter((note, index) => note === selectedNote || index < VISIBLE_LIMIT);
  const hiddenCount = notes.length - visibleNotes.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
          {nf.heading}
        </span>
        {selectedNote !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectNote('ALL')}
            className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {nf.resetNote}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <NotePill
          label={nf.allNotes}
          isActive={selectedNote === 'ALL'}
          onClick={() => onSelectNote('ALL')}
        />
        {visibleNotes.map((note) => (
          <NotePill
            key={note}
            label={note}
            isActive={selectedNote === note}
            onClick={() => onSelectNote(note)}
          />
        ))}
      </div>

      {(hiddenCount > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-fit font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {expanded ? nf.showLess : nf.showMore(hiddenCount)}
        </button>
      )}
    </div>
  );
}

interface NotePillProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

function NotePill({ label, isActive, onClick }: NotePillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative isolate overflow-hidden rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] motion-reduce:transition-none ${
        isActive
          ? 'border-[var(--accent)]/50 text-[var(--accent)] font-medium shadow-[0_0_12px_color-mix(in_srgb,var(--accent)_20%,transparent)]'
          : 'border-[var(--line)] text-[var(--muted)] hover:border-[var(--ink)]/40 hover:text-[var(--ink)]'
      }`}
      aria-pressed={isActive}
    >
      {/* Ink bleed / perfume droplet absorption layer */}
      <span
        className={`pointer-events-none absolute inset-0 -z-10 rounded-full bg-[var(--accent-soft)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isActive
            ? 'scale-100 opacity-100'
            : 'scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-40'
        }`}
        aria-hidden="true"
      />
      <span className="relative z-10">{label}</span>
    </button>
  );
}
