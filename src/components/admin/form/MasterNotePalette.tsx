'use client';

import React, { useMemo } from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import {
  extractOlfactoryFamilies,
  filterAndSortMasterNotes,
  findExactMasterMatch,
  findFuzzyMasterMatches,
  getCrossLayerUsage,
  hasNoteInLayer,
} from '../../../lib/note-pyramid-helpers.ts';
import { MasterNoteChip, MASTER_CHIP_FOCUS_RING } from './MasterNoteChip.tsx';

interface MasterNotePaletteProps {
  availableNotes: FragranceNoteWithStats[];
  activeTab: NoteLayer;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  searchQuery: string;
  selectedFamily: string;
  enterTargetId?: string;
  onSelectFamily: (family: string) => void;
  onToggleNote: (canonicalName: string) => void;
  onCreateNote: (rawName: string) => void;
}

/**
 * Searchable, family-filterable, and typo-tolerant Master Fragrance Notes palette.
 */
export function MasterNotePalette({
  availableNotes,
  activeTab,
  topNotes,
  middleNotes,
  baseNotes,
  searchQuery,
  selectedFamily,
  enterTargetId,
  onSelectFamily,
  onToggleNote,
  onCreateNote,
}: MasterNotePaletteProps) {
  const pyramid = { top: topNotes, middle: middleNotes, base: baseNotes };
  const activeLayerNotes = pyramid[activeTab];
  const trimmedQuery = searchQuery.trim();
  const hasSearch = trimmedQuery.length > 0;

  const families = useMemo(() => extractOlfactoryFamilies(availableNotes), [availableNotes]);
  const visibleNotes = useMemo(
    () => filterAndSortMasterNotes(availableNotes, searchQuery, selectedFamily),
    [availableNotes, searchQuery, selectedFamily]
  );
  const fuzzyNotes = useMemo(() => {
    const excludeIds = new Set(visibleNotes.map((n) => n.id));
    return findFuzzyMasterMatches(availableNotes, searchQuery, selectedFamily, excludeIds);
  }, [availableNotes, searchQuery, selectedFamily, visibleNotes]);

  const canCreateInline =
    hasSearch &&
    !findExactMasterMatch(trimmedQuery, availableNotes) &&
    !hasNoteInLayer(activeLayerNotes, trimmedQuery);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-800/80 bg-neutral-950/60 p-3">
      {availableNotes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Famili Olfaktori">
          <span className="text-[11px] text-neutral-500 mr-1">Famili Olfaktori:</span>
          <button
            type="button"
            aria-pressed={selectedFamily === 'ALL'}
            onClick={() => onSelectFamily('ALL')}
            className={`min-h-6 rounded-md border px-2.5 py-0.5 text-[11px] transition cursor-pointer ${MASTER_CHIP_FOCUS_RING} ${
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
                className={`min-h-6 rounded-md border px-2.5 py-0.5 text-[11px] transition cursor-pointer ${MASTER_CHIP_FOCUS_RING} ${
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
          Master catatan aroma kosong — gunakan pencarian/tombol tambah catatan baru di bawah.
        </p>
      )}

      {visibleNotes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          {visibleNotes.map((item) => {
            const isSelected = hasNoteInLayer(activeLayerNotes, item.name);
            return (
              <MasterNoteChip
                key={item.id}
                item={item}
                isSelected={isSelected}
                isRecommended={hasSearch}
                isEnterTarget={hasSearch && !isSelected && enterTargetId === item.id}
                otherLayers={getCrossLayerUsage(item.name, activeTab, pyramid)}
                color={getIngredientColor(item.name, availableNotes)}
                onSelect={() => onToggleNote(item.name)}
              />
            );
          })}
        </div>
      )}

      {fuzzyNotes.length > 0 && (
        <div className="flex flex-col gap-1.5 pt-0.5">
          <span className="text-[11px] text-amber-300/80">Mungkin Anda maksud:</span>
          <div className="flex flex-wrap gap-1.5">
            {fuzzyNotes.map((item) => {
              const isSelected = hasNoteInLayer(activeLayerNotes, item.name);
              return (
                <MasterNoteChip
                  key={item.id}
                  item={item}
                  isSelected={isSelected}
                  isRecommended
                  isEnterTarget={hasSearch && !isSelected && enterTargetId === item.id}
                  otherLayers={getCrossLayerUsage(item.name, activeTab, pyramid)}
                  color={getIngredientColor(item.name, availableNotes)}
                  onSelect={() => onToggleNote(item.name)}
                />
              );
            })}
          </div>
        </div>
      )}

      {availableNotes.length > 0 && visibleNotes.length === 0 && fuzzyNotes.length === 0 && (
        <span className="text-[11px] text-neutral-500 py-0.5">
          Tidak ada catatan master yang cocok dengan pencarian/filter.
        </span>
      )}

      {canCreateInline && (
        <button
          type="button"
          onClick={() => onCreateNote(trimmedQuery)}
          className={`flex items-center justify-between min-h-8 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-left text-xs text-amber-200 hover:bg-amber-500/15 cursor-pointer ${MASTER_CHIP_FOCUS_RING}`}
        >
          <span>+ Tambah &quot;{trimmedQuery}&quot; sebagai catatan baru</span>
          <span className="text-[10px] text-amber-400/80">Tersimpan saat produk disimpan</span>
        </button>
      )}
    </div>
  );
}
