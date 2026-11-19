'use client';

import React from 'react';
import type { NoteLayer, NoteStory } from '../../../types/index.ts';

interface NoteStoryFieldsProps {
  note: string;
  layer: NoteLayer;
  value?: NoteStory;
  onChange: (story: NoteStory) => void;
}

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

export function NoteStoryFields({ note, layer, value, onChange }: NoteStoryFieldsProps) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-950/50 p-4">
      <p className="mb-3 font-serif text-sm text-neutral-200">
        Cerita aroma · <span className="text-amber-300">{note}</span>
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
          {LAYER_LABEL[layer]}
        </span>
      </p>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
            Tagline
          </span>
          <input
            type="text"
            value={value?.tagline ?? ''}
            onChange={(e) => onChange({ note, layer, tagline: e.target.value, paragraph: value?.paragraph ?? '' })}
            placeholder="Contoh: Kepala penuh di tengah macet"
            className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
            Paragraf
          </span>
          <textarea
            value={value?.paragraph ?? ''}
            onChange={(e) => onChange({ note, layer, tagline: value?.tagline ?? '', paragraph: e.target.value })}
            rows={3}
            placeholder="Narasi 2-3 kalimat tentang karakter aroma ini..."
            className="resize-y rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs leading-relaxed text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
