'use client';

import React from 'react';
import Link from 'next/link';
import type { FragrancePyramid, NoteStory } from '../../types/index.ts';
import { getDisplayedNoteName } from '../../lib/note-story.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface ProductNotesTableProps {
  notes?: FragrancePyramid;
  noteStories?: NoteStory[];
  longevity?: string;
  sillage?: string;
}

export function ProductNotesTable({ notes, noteStories, longevity, sillage }: ProductNotesTableProps) {
  const { t } = useLanguage();
  if (!notes) return null;

  const rows = [
    { label: 'Top', layer: 'top' as const, values: notes.top },
    { label: 'Heart', layer: 'middle' as const, values: notes.middle },
    { label: 'Base', layer: 'base' as const, values: notes.base },
  ].filter((row) => Array.isArray(row.values) && row.values.length > 0);

  if (rows.length === 0 && !longevity && !sillage) return null;

  return (
    <div className="flex flex-col">
      {rows.length > 0 && (
        <>
          <div className="border-t border-[var(--line)] pt-4">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-[var(--accent)]/25 py-4"
              >
                <span className="w-14 shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                  {row.label}
                </span>
                <span className="text-left sm:text-right font-serif text-lg font-normal text-[var(--ink)] sm:text-xl">
                  {row.values.map((note) => getDisplayedNoteName({ noteStories }, note, row.layer)).join(', ')}
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/journal/arsitektur-piramida-wewangian"
            className="mt-5 w-fit border-b border-[var(--muted)]/50 pb-0.5 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {t.product.notesTable.whatIsPyramid}
          </Link>
        </>
      )}

      {(longevity || sillage) && (
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-[var(--line)] pt-4">
          {longevity && (
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                {t.product.notesTable.longevity}
              </span>
              <span className="font-sans text-xs text-[var(--ink)]">{longevity}</span>
            </div>
          )}
          {sillage && (
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                {t.product.notesTable.sillage}
              </span>
              <span className="font-sans text-xs text-[var(--ink)]">{sillage}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
