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
  { key: 'top', shortLabel: 'Top', label: 'Top Notes', activeClass: 'bg-sky-500/10 text-sky-400 border border-sky-500/30' },
  { key: 'middle', shortLabel: 'Heart', label: 'Heart Notes', activeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/30' },
  { key: 'base', shortLabel: 'Base', label: 'Base Notes', activeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/30' },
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
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
        <h3 className="font-serif text-base font-bold text-neutral-100">
          2. Piramida Aroma (Fragrance Notes)
        </h3>
        <span className="text-xs text-neutral-400">Top, Heart, dan Base</span>
      </div>

      <div className="flex items-center gap-2 border-b border-neutral-800/80 pb-2" role="tablist">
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
                activeTab === tab.key ? tab.activeClass : 'text-neutral-500 hover:text-neutral-300'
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
          className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="button"
          disabled={!enterTarget}
          onClick={confirmMatchedInput}
          className="rounded-xl bg-neutral-800 px-4 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
      <div className="mt-1 flex flex-wrap gap-2 min-h-10 p-3 rounded-xl border border-neutral-800/60 bg-neutral-950/60">
        {activeNotes.map((note) => (
          <span
            key={note}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-200"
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
              className="inline-flex min-h-6 min-w-6 items-center justify-center rounded text-neutral-500 hover:text-rose-400 cursor-pointer text-sm leading-none focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              &times;
            </button>
          </span>
        ))}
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
