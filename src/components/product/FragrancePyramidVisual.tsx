import React from 'react';
import type { FragrancePyramid } from '../../types/index.ts';

interface FragrancePyramidVisualProps {
  notes?: FragrancePyramid;
  longevity?: string;
  sillage?: string;
}

export function FragrancePyramidVisual({
  notes,
  longevity,
  sillage,
}: FragrancePyramidVisualProps) {
  if (!notes) return null;

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-neutral-800 bg-neutral-900/40 p-6 sm:p-8 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
        <h3 className="font-serif text-lg sm:text-xl font-normal text-neutral-100">
          Piramida Aroma (Fragrance Pyramid)
        </h3>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400 font-medium">
          Olfactive Structure
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Top Notes */}
        <div className="flex flex-col rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
              Top Notes
            </h4>
          </div>
          <span className="font-sans text-[11px] text-neutral-500 mb-3">5 - 15 Menit Pertama</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.top.map((note) => (
              <span
                key={note}
                className="rounded-lg bg-neutral-900 border border-neutral-800 px-2.5 py-1 font-mono text-xs text-neutral-300 tracking-wider font-medium"
              >
                {note}
              </span>
            ))}
          </div>
        </div>

        {/* Middle / Heart Notes */}
        <div className="flex flex-col rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
              Heart Notes
            </h4>
          </div>
          <span className="font-sans text-[11px] text-neutral-500 mb-3">2 - 4 Jam Karakter Utama</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.middle.map((note) => (
              <span
                key={note}
                className="rounded-lg bg-neutral-900 border border-neutral-800 px-2.5 py-1 font-mono text-xs text-neutral-300 tracking-wider font-medium"
              >
                {note}
              </span>
            ))}
          </div>
        </div>

        {/* Base Notes */}
        <div className="flex flex-col rounded-2xl border border-neutral-800/80 bg-neutral-950/70 p-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
              Base Notes
            </h4>
          </div>
          <span className="font-sans text-[11px] text-neutral-500 mb-3">4 - 8+ Jam Jejak Aroma</span>
          <div className="flex flex-wrap gap-1.5 mt-auto">
            {notes.base.map((note) => (
              <span
                key={note}
                className="rounded-lg bg-neutral-900 border border-amber-500/20 px-2.5 py-1 font-mono text-xs text-amber-300 tracking-wider font-medium"
              >
                {note}
              </span>
            ))}
          </div>
        </div>
      </div>

      {(longevity || sillage) && (
        <div className="mt-2 flex flex-wrap items-center gap-6 border-t border-neutral-800 pt-4 text-xs">
          {longevity && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-400">Longevity:</span>
              <span className="font-sans text-amber-400 font-medium">{longevity}</span>
            </div>
          )}
          {sillage && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-400">Sillage:</span>
              <span className="font-sans text-amber-400 font-medium">{sillage}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
