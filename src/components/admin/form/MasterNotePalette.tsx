'use client';

import React, { useMemo } from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { formatNoteCategoryLabel } from '../../../lib/note-defaults.ts';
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
  allMasterNotes?: FragranceNoteWithStats[];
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
  allMasterNotes = availableNotes,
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

  const unselectedVisible = useMemo(
    () => visibleNotes.filter((n) => !hasNoteInLayer(activeLayerNotes, n.name)),
    [visibleNotes, activeLayerNotes]
  );
  const selectedVisible = useMemo(
    () => visibleNotes.filter((n) => hasNoteInLayer(activeLayerNotes, n.name)),
    [visibleNotes, activeLayerNotes]
  );

  const fuzzyNotes = useMemo(() => {
    const excludeIds = new Set(visibleNotes.map((n) => n.id));
    return findFuzzyMasterMatches(availableNotes, searchQuery, selectedFamily, excludeIds).filter(
      (n) => !hasNoteInLayer(activeLayerNotes, n.name)
    );
  }, [availableNotes, searchQuery, selectedFamily, visibleNotes, activeLayerNotes]);

  const exactAnyTier = hasSearch ? findExactMasterMatch(trimmedQuery, allMasterNotes) : undefined;
  const blockedByTier =
    Boolean(exactAnyTier) && !findExactMasterMatch(trimmedQuery, availableNotes);

  const canCreateInline =
    hasSearch &&
    !exactAnyTier &&
    !hasNoteInLayer(activeLayerNotes, trimmedQuery);

  function renderChip(item: FragranceNoteWithStats, isSelected: boolean) {
    return (
      <MasterNoteChip
        key={item.id}
        item={item}
        isSelected={isSelected}
        isEnterTarget={!isSelected && hasSearch && enterTargetId === item.id}
        otherLayers={getCrossLayerUsage(item.name, activeTab, pyramid)}
        color={getIngredientColor(item.name, availableNotes)}
        onSelect={() => onToggleNote(item.name)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
      {availableNotes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Famili Olfaktori">
          <span className="text-[11px] text-[var(--muted)] mr-1">Famili Olfaktori:</span>
          <button
            type="button"
            aria-pressed={selectedFamily === 'ALL'}
            onClick={() => onSelectFamily('ALL')}
            className={`min-h-6 rounded-md border px-2.5 py-0.5 text-[11px] transition cursor-pointer ${MASTER_CHIP_FOCUS_RING} ${
              selectedFamily === 'ALL'
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                : 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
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
                    ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                    : 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {family}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-[var(--muted)]">
          Master catatan aroma kosong — gunakan pencarian/tombol tambah catatan baru di bawah.
        </p>
      )}

      {unselectedVisible.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          {unselectedVisible.map((item) => renderChip(item, false))}
        </div>
      )}

      {fuzzyNotes.length > 0 && (
        <div className="flex flex-col gap-1.5 pt-0.5">
          <span className="text-[11px] text-[var(--gold-strong)]">Mungkin Anda maksud:</span>
          <div className="flex flex-wrap gap-1.5">
            {fuzzyNotes.map((item) => renderChip(item, false))}
          </div>
        </div>
      )}

      {availableNotes.length > 0 &&
        unselectedVisible.length === 0 &&
        fuzzyNotes.length === 0 &&
        selectedVisible.length === 0 && (
          <span className="text-[11px] text-[var(--muted)] py-0.5">
            Tidak ada catatan master yang cocok dengan pencarian/filter.
          </span>
        )}

      {selectedVisible.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-[var(--line)] pt-2">
          <span className="text-[11px] text-[var(--muted)]">Sudah dipilih di layer ini:</span>
          <div className="flex flex-wrap gap-1.5">
            {selectedVisible.map((item) => renderChip(item, true))}
          </div>
        </div>
      )}

      {blockedByTier && exactAnyTier && (
        <p className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-2 text-[11px] text-[var(--gold-strong)]">
          Catatan &quot;{exactAnyTier.name}&quot; hanya tersedia pada kategori {formatNoteCategoryLabel(exactAnyTier.noteCategory)} — ubah di Master Catatan Aroma bila ingin dipakai di layer ini.
        </p>
      )}

      {canCreateInline && (
        <button
          type="button"
          onClick={() => onCreateNote(trimmedQuery)}
          className={`flex items-center justify-between min-h-8 rounded-lg border border-dashed border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1.5 text-left text-xs font-medium text-[var(--gold-strong)] hover:opacity-90 cursor-pointer ${MASTER_CHIP_FOCUS_RING}`}
        >
          <span>+ Tambah &quot;{trimmedQuery}&quot; sebagai catatan baru</span>
          <span className="text-[10px] text-[var(--gold-strong)]/80">Buka form catatan master</span>
        </button>
      )}
    </div>
  );
}
