'use client';

import React from 'react';
import type { FragrancePyramid } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface FragrancePyramidVisualProps {
  notes?: FragrancePyramid;
  longevity?: string;
  sillage?: string;
}

function getNoteColor(note: string): string {
  const n = note.toLowerCase();
  if (n.includes('citrus') || n.includes('lemon') || n.includes('grapefruit') || n.includes('bergamot') || n.includes('mandarin')) {
    return 'var(--f-citrus)';
  }
  if (n.includes('rose') || n.includes('jasmine') || n.includes('iris') || n.includes('violet') || n.includes('floral')) {
    return 'var(--f-floral)';
  }
  if (n.includes('sandalwood') || n.includes('cedar') || n.includes('oud') || n.includes('patchouli') || n.includes('vetiver') || n.includes('wood')) {
    return 'var(--f-woody)';
  }
  if (n.includes('cardamom') || n.includes('saffron') || n.includes('nutmeg') || n.includes('spice')) {
    return 'var(--f-spice)';
  }
  if (n.includes('vanilla') || n.includes('amber') || n.includes('sweet')) {
    return 'var(--f-sweet)';
  }
  return 'var(--f-green)';
}

export function FragrancePyramidVisual({
  notes,
  longevity,
  sillage,
}: FragrancePyramidVisualProps) {
  const { t } = useLanguage();
  const pyr = t.product.pyramid;
  if (!notes) return null;

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 transition-colors">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
        <h3 className="font-serif text-lg sm:text-xl font-normal text-[var(--ink)]">
          {pyr.title}
        </h3>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent)] font-medium">
          {pyr.eyebrow}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Top Notes */}
        <div className="flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--l-top)' }} />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]">
              {pyr.topTitle}
            </h4>
          </div>
          <span className="font-sans text-[11px] text-[var(--muted)] mb-3">{pyr.topWindow}</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.top.map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] tracking-wider font-medium"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getNoteColor(note) }}
                />
                {note}
              </span>
            ))}
          </div>
        </div>

        {/* Middle / Heart Notes */}
        <div className="flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--l-heart)' }} />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]">
              {pyr.heartTitle}
            </h4>
          </div>
          <span className="font-sans text-[11px] text-[var(--muted)] mb-3">{pyr.heartWindow}</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.middle.map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] tracking-wider font-medium"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getNoteColor(note) }}
                />
                {note}
              </span>
            ))}
          </div>
        </div>

        {/* Base Notes */}
        <div className="flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--l-base)' }} />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink)]">
              {pyr.baseTitle}
            </h4>
          </div>
          <span className="font-sans text-[11px] text-[var(--muted)] mb-3">{pyr.baseWindow}</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.base.map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] tracking-wider font-medium"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getNoteColor(note) }}
                />
                {note}
              </span>
            ))}
          </div>
        </div>
      </div>

      {(longevity || sillage) && (
        <div className="mt-2 flex flex-wrap items-center gap-6 border-t border-[var(--line)] pt-4 text-xs">
          {longevity && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">{pyr.longevity}</span>
              <span className="font-sans text-[var(--ink)] font-medium">{longevity}</span>
            </div>
          )}
          {sillage && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">{pyr.sillage}</span>
              <span className="font-sans text-[var(--ink)] font-medium">{sillage}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
