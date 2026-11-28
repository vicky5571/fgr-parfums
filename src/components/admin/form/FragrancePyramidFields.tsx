'use client';

import React, { useId, useState } from 'react';
import type { NoteLayer, NoteStory } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { filterNotesByTier } from '../../../lib/note-defaults.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import {
  hasNoteInLayer,
  normalizeNoteKey,
  resolveCanonicalNoteName,
  resolveEnterMasterMatch,
} from '../../../lib/note-pyramid-helpers.ts';
import { NoteStoryFields } from './NoteStoryFields.tsx';
import { MasterNotePalette } from './MasterNotePalette.tsx';

interface FragrancePyramidFieldsProps {
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  noteStories: NoteStory[];
  availableNotes?: FragranceNoteWithStats[];
  onChange: (notes: { top: string[]; middle: string[]; base: string[] }) => void;
  onStoriesChange: (stories: NoteStory[]) => void;
  onRequestCreateNote?: (initialName: string, layer: NoteLayer) => void;
}

const LAYER_TABS: Array<{ key: NoteLayer; shortLabel: string; label: string; activeClass: string }> = [
  { key: 'top', shortLabel: 'Top', label: 'Top Notes', activeClass: 'bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]' },
  { key: 'middle', shortLabel: 'Heart', label: 'Heart Notes', activeClass: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border border-[var(--danger-border)]' },
  { key: 'base', shortLabel: 'Base', label: 'Base Notes', activeClass: 'bg-[var(--gold-soft)] text-[var(--gold-strong)] border border-[var(--gold-border)]' },
];

const LAYER_LABELS: Record<NoteLayer, string> = { top: 'Top', middle: 'Heart', base: 'Base' };

/**
 * Interactive Fragrance Pyramid editor combining Master Note selection with inline net-new note creation.
 */
export function FragrancePyramidFields({
  topNotes,
  middleNotes,
  baseNotes,
  noteStories,
  availableNotes = [],
  onChange,
  onStoriesChange,
  onRequestCreateNote,
}: FragrancePyramidFieldsProps) {
  const inputId = useId();
  const [activeTab, setActiveTab] = useState<NoteLayer>('top');
  const [inputVal, setInputVal] = useState('');
  const [selectedFamily, setSelectedFamily] = useState('ALL');

  const activeNotes =
    activeTab === 'top' ? topNotes : activeTab === 'middle' ? middleNotes : baseNotes;

  function addNote(type: NoteLayer, rawNoteName: string, keepQuery = false) {
    const canonical = resolveCanonicalNoteName(rawNoteName, availableNotes);
    if (!canonical) return;

    const currentList = type === 'top' ? topNotes : type === 'middle' ? middleNotes : baseNotes;
    if (hasNoteInLayer(currentList, canonical)) {
      if (!keepQuery) setInputVal('');
      return;
    }

    onChange({
      top: type === 'top' ? [...topNotes, canonical] : topNotes,
      middle: type === 'middle' ? [...middleNotes, canonical] : middleNotes,
      base: type === 'base' ? [...baseNotes, canonical] : baseNotes,
    });

    const canonicalKey = normalizeNoteKey(canonical);
    const hasStory = noteStories.some(
      (s) => s.layer === type && normalizeNoteKey(s.note) === canonicalKey
    );
    if (!hasStory) {
      onStoriesChange([
        ...noteStories,
        { note: canonical, layer: type, tagline: '', paragraph: '' },
      ]);
    }
    if (!keepQuery) setInputVal('');
  }

  function removeNote(type: NoteLayer, noteName: string) {
    const targetKey = normalizeNoteKey(noteName);
    onChange({
      top: type === 'top' ? topNotes.filter((n) => normalizeNoteKey(n) !== targetKey) : topNotes,
      middle:
        type === 'middle' ? middleNotes.filter((n) => normalizeNoteKey(n) !== targetKey) : middleNotes,
      base: type === 'base' ? baseNotes.filter((n) => normalizeNoteKey(n) !== targetKey) : baseNotes,
    });
    onStoriesChange(
      noteStories.filter((s) => !(s.layer === type && normalizeNoteKey(s.note) === targetKey))
    );
  }

  function toggleMasterNote(canonicalName: string) {
    if (hasNoteInLayer(activeNotes, canonicalName)) {
      removeNote(activeTab, canonicalName);
    } else {
      addNote(activeTab, canonicalName, true);
    }
  }

  function updateStory(story: NoteStory) {
    onStoriesChange(
      noteStories.map((s) =>
        s.layer === story.layer && s.note === story.note ? story : s
      )
    );
  }

  const tierNotes = filterNotesByTier(availableNotes, activeTab);
  const enterTarget = resolveEnterMasterMatch(tierNotes, inputVal, selectedFamily, activeNotes);
  const confirmMatchedInput = () => {
    if (enterTarget) addNote(activeTab, enterTarget.name);
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
        <h3 className="font-serif text-base font-bold text-[var(--ink)]">
          2. Piramida Aroma (Fragrance Notes)
        </h3>
        <span className="text-xs text-[var(--muted)]">Top, Heart, dan Base</span>
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--line)] pb-2" role="tablist">
        {LAYER_TABS.map((tab) => {
          const count =
            tab.key === 'top' ? topNotes.length : tab.key === 'middle' ? middleNotes.length : baseNotes.length;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === tab.key ? tab.activeClass : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Cari master aroma atau ketik catatan baru untuk {LAYER_LABELS[activeTab]} note
        </label>
        <input
          id={inputId}
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
              confirmMatchedInput();
            }
          }}
          placeholder={`Cari master aroma atau ketik catatan baru untuk ${LAYER_LABELS[activeTab]} note...`}
          className="flex-1 rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
        <button
          type="button"
          disabled={!enterTarget}
          onClick={confirmMatchedInput}
          className="rounded-xl border border-[var(--control-line)] bg-[var(--surface-hover)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          + Pilih
        </button>
      </div>

      <MasterNotePalette
        availableNotes={tierNotes}
        allMasterNotes={availableNotes}
        activeTab={activeTab}
        topNotes={topNotes}
        middleNotes={middleNotes}
        baseNotes={baseNotes}
        searchQuery={inputVal}
        selectedFamily={selectedFamily}
        enterTargetId={enterTarget?.id}
        onSelectFamily={setSelectedFamily}
        onToggleNote={toggleMasterNote}
        onCreateNote={(raw) => onRequestCreateNote?.(raw, activeTab)}
      />

      {/* Active selected notes for current pyramid layer */}
      <div className="mt-1 flex flex-col gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
        <span className="text-[11px] text-[var(--muted)]">Sudah dipilih di layer ini:</span>
        {activeNotes.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {activeNotes.map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--ink)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: getIngredientColor(note, availableNotes) }}
                />
                <span>{note}</span>
                <button
                  type="button"
                  aria-label={`Hapus ${note} dari ${LAYER_LABELS[activeTab]} notes`}
                  onClick={() => removeNote(activeTab, note)}
                  className="inline-flex min-h-6 min-w-6 items-center justify-center rounded text-[var(--muted)] hover:text-[var(--danger-text)] cursor-pointer text-sm leading-none focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[11px] text-[var(--muted)]">Belum ada catatan di layer ini.</span>
        )}
      </div>

      {/* Editorial story per note (ADR-0010) */}
      <div className="flex flex-col gap-3">
        {noteStories
          .filter((story) => story.layer === activeTab)
          .map((story) => (
            <NoteStoryFields
              key={`${story.layer}-${story.note}`}
              note={story.note}
              layer={story.layer}
              value={story}
              onChange={updateStory}
            />
          ))}
      </div>
    </div>
  );
}
