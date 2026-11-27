'use client';

import React, { useMemo } from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import {
  extractOlfactoryFamilies,
  filterAndSortMasterNotes,
  findExactMasterMatch,
  getCrossLayerUsage,
  hasNoteInLayer,
} from '../../../lib/note-pyramid-helpers.ts';

interface MasterNotePaletteProps {
  availableNotes: FragranceNoteWithStats[];
  activeTab: NoteLayer;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  searchQuery: string;
  selectedFamily: string;
  onSelectFamily: (family: string) => void;
  onToggleNote: (canonicalName: string) => void;
  onCreateNote: (rawName: string) => void;
}

const LAYER_SHORT_LABELS: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2';

/**
 * Searchable and family-filterable Master Fragrance Notes palette for retail product pyramids.
 */
export function MasterNotePalette({
  availableNotes,
  activeTab,
  topNotes,
  middleNotes,
  baseNotes,
  searchQuery,
  selectedFamily,
  onSelectFamily,
  onToggleNote,
  onCreateNote,
}: MasterNotePaletteProps) {
  const pyramid = { top: topNotes, middle: middleNotes, base: baseNotes };
  const activeLayerNotes = pyramid[activeTab];
  const families = useMemo(() => extractOlfactoryFamilies(availableNotes), [availableNotes]);
  const visibleNotes = useMemo(
    () => filterAndSortMasterNotes(availableNotes, searchQuery, selectedFamily),
    [availableNotes, searchQuery, selectedFamily]
  );

  const trimmedQuery = searchQuery.trim();
  const canCreateInline =
    trimmedQuery.length > 0 &&
    !findExactMasterMatch(trimmedQuery, availableNotes) &&
    !hasNoteInLayer(activeLayerNotes, trimmedQuery);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-800/80 bg-neutral-950/60 p-3">
      {availableNotes.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter Famili Olfaktori"
        >
          <span className="text-[11px] text-neutral-500 mr-1">Famili Olfaktori:</span>
          <button
            type="button"
            aria-pressed={selectedFamily === 'ALL'}
            onClick={() => onSelectFamily('ALL')}
            className={`min-h-6 rounded-md border px-2.5 py-0.5 text-[11px] transition cursor-pointer ${FOCUS_RING} ${
              selectedFamily === 'ALL'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Semua
          </button>
          {families.map((family) => {
            const active = selectedFamily === family;
            return (
              <button
                key={family}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectFamily(active ? 'ALL' : family)}
                className={`min-h-6 rounded-md border px-2.5 py-0.5 text-[11px] transition cursor-pointer ${FOCUS_RING} ${
                  active
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {family}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-neutral-500">
          Master catatan aroma kosong — ketik nama aroma di atas lalu tekan Enter untuk menambahkan.
        </p>
      )}

      {canCreateInline && (
        <button
          type="button"
          onClick={() => onCreateNote(trimmedQuery)}
          className={`flex items-center justify-between min-h-8 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-left text-xs text-amber-200 hover:bg-amber-500/15 cursor-pointer ${FOCUS_RING}`}
        >
          <span>+ Tambah &quot;{trimmedQuery}&quot; sebagai catatan baru</span>
          <span className="text-[10px] text-amber-400/80">Tersimpan saat produk disimpan</span>
        </button>
      )}

      {availableNotes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          {visibleNotes.length === 0 ? (
            <span className="text-[11px] text-neutral-500 py-1">
              Tidak ada catatan master yang cocok dengan pencarian/filter.
            </span>
          ) : (
            visibleNotes.map((item) => {
              const isSelected = hasNoteInLayer(activeLayerNotes, item.name);
              const otherLayers = getCrossLayerUsage(item.name, activeTab, pyramid);
              const color = getIngredientColor(item.name, availableNotes);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleNote(item.name)}
                  title={item.olfactoryFamily || 'Aromatic'}
                  className={`inline-flex min-h-7 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition cursor-pointer ${FOCUS_RING} ${
                    isSelected
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                      : 'border-neutral-800/90 bg-neutral-900/90 text-neutral-300 hover:border-neutral-700 hover:text-neutral-100'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span>{item.name}</span>
                  {(item.totalUsage ?? 0) > 0 && (
                    <span className="text-[10px] text-neutral-500">· {item.totalUsage}</span>
                  )}
                  {otherLayers.length > 0 && (
                    <span className="rounded bg-neutral-800 px-1 text-[9px] text-neutral-400">
                      {otherLayers.map((l) => LAYER_SHORT_LABELS[l]).join('/')}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
