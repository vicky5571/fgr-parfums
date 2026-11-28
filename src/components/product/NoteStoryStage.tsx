import React from 'react';
import type { NoteStory, NoteLayer } from '../../types/index.ts';

interface NoteStoryStageProps {
  story: NoteStory;
}

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top notes',
  middle: 'Heart notes',
  base: 'Base notes',
};

export function NoteStoryStage({ story }: NoteStoryStageProps) {
  return (
    <div className="flex flex-col">
      <span className="font-mono text-[10px] uppercase tracking-[0.22em] opacity-65">
        {LAYER_LABEL[story.layer]}
      </span>
      <h3 className="mt-3 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">
        {story.displayName?.trim() || story.note}
      </h3>
      <p className="mt-4 font-serif text-lg italic opacity-80 sm:text-xl">
        {story.tagline}
      </p>
      <p className="mt-5 max-w-md font-sans text-xs leading-relaxed opacity-80 sm:text-sm">
        {story.paragraph}
      </p>
    </div>
  );
}
