'use client';

import React, { useState } from 'react';
import type { NoteLayer, NoteStory } from '../../../types/index.ts';
import { NoteStoryFields } from './NoteStoryFields.tsx';

interface FragrancePyramidFieldsProps {
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  noteStories: NoteStory[];
  onChange: (notes: { top: string[]; middle: string[]; base: string[] }) => void;
  onStoriesChange: (stories: NoteStory[]) => void;
}

const POPULAR_SUGGESTIONS = [
  'Bergamot', 'Vanilla', 'Rose', 'Oud', 'Sandalwood', 'Cardamom',
  'Cedarwood', 'Iris', 'Amber', 'Musk', 'Patchouli', 'Sea Salt', 'Grapefruit',
];

export function FragrancePyramidFields({
  topNotes,
  middleNotes,
  baseNotes,
  noteStories,
  onChange,
  onStoriesChange,
}: FragrancePyramidFieldsProps) {
  const [activeTab, setActiveTab] = useState<NoteLayer>('top');
  const [inputVal, setInputVal] = useState('');

  function addNote(type: NoteLayer, noteName: string) {
    const trimmed = noteName.trim();
    if (!trimmed) return;
    const currentList = type === 'top' ? topNotes : type === 'middle' ? middleNotes : baseNotes;
    if (currentList.includes(trimmed)) return;

    onChange({
      top: type === 'top' ? [...topNotes, trimmed] : topNotes,
      middle: type === 'middle' ? [...middleNotes, trimmed] : middleNotes,
      base: type === 'base' ? [...baseNotes, trimmed] : baseNotes,
    });
    onStoriesChange([
      ...noteStories,
      { note: trimmed, layer: type, tagline: '', paragraph: '' },
    ]);
    setInputVal('');
  }

  function removeNote(type: NoteLayer, noteName: string) {
    onChange({
      top: type === 'top' ? topNotes.filter((n) => n !== noteName) : topNotes,
      middle: type === 'middle' ? middleNotes.filter((n) => n !== noteName) : middleNotes,
      base: type === 'base' ? baseNotes.filter((n) => n !== noteName) : baseNotes,
    });
    onStoriesChange(
      noteStories.filter((s) => !(s.layer === type && s.note === noteName))
    );
  }

  function updateStory(story: NoteStory) {
    onStoriesChange(
      noteStories.map((s) =>
        s.layer === story.layer && s.note === story.note ? story : s
      )
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
        <h3 className="font-serif text-base font-bold text-neutral-100">
          2. Piramida Aroma (Fragrance Notes)
        </h3>
        <span className="text-xs text-neutral-400">Top, Heart, dan Base</span>
      </div>

      <div className="flex items-center gap-2 border-b border-neutral-800/80 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('top')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'top'
              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
        >
          Top Notes ({topNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('middle')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'middle'
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
        >
          Heart Notes ({middleNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('base')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            activeTab === 'base'
              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
        >
          Base Notes ({baseNotes.length})
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addNote(activeTab, inputVal);
            }
          }}
          placeholder={`Ketik nama aroma untuk ${activeTab} note lalu tekan Enter...`}
          className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => addNote(activeTab, inputVal)}
          className="rounded-xl bg-neutral-800 px-4 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
        >
          + Tambah
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-neutral-500 mr-1">Rekomendasi:</span>
        {POPULAR_SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => addNote(activeTab, item)}
            className="rounded-md border border-neutral-800/80 bg-neutral-950 px-2 py-0.5 text-[10px] text-neutral-400 hover:border-amber-500/30 hover:text-amber-300 cursor-pointer"
          >
            + {item}
          </button>
        ))}
      </div>

      {/* Render Current List for Active Tab */}
      <div className="mt-2 flex flex-wrap gap-2 min-h-10 p-3 rounded-xl border border-neutral-800/60 bg-neutral-950/60">
        {(activeTab === 'top' ? topNotes : activeTab === 'middle' ? middleNotes : baseNotes).map((note) => (
          <span
            key={note}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-200"
          >
            <span>{note}</span>
            <button
              type="button"
              onClick={() => removeNote(activeTab, note)}
              className="text-neutral-500 hover:text-rose-400 cursor-pointer text-sm leading-none"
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
