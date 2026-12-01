'use client';

import React from 'react';
import type { NoteStory } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface NoteStoryStageProps {
  story: NoteStory;
}

export function NoteStoryStage({ story }: NoteStoryStageProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col">
      <span className="story-stage-index font-mono text-[10px] uppercase tracking-[0.22em] opacity-65">
        {t.product.scrollytelling.stageLayerLabel[story.layer]}
      </span>
      <h3 className="mt-3 font-serif type-page-display leading-none">
        {story.displayName?.trim() || story.note}
      </h3>
      <p className="story-stage-tagline mt-4 font-serif text-lg italic opacity-80 sm:text-xl">
        {story.tagline}
      </p>
      <p className="story-stage-body mt-5 max-w-md font-sans text-xs leading-relaxed opacity-80 sm:text-sm">
        {story.paragraph}
      </p>
    </div>
  );
}
