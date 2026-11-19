import React from 'react';
import type { NoteStory, NoteLayer } from '../../types/index.ts';

interface NoteStoryStageProps {
  story: NoteStory;
  palette: { background: string; foreground: string };
  /** 0 → 1 across the whole section: drives the sun's continuous arc. */
  sunProgress: number;
}

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top notes',
  middle: 'Heart notes',
  base: 'Base notes',
};

export function NoteStoryStage({ story, palette, sunProgress }: NoteStoryStageProps) {
  const progress = Math.min(1, Math.max(0, sunProgress));
  const sunTop = 12 + progress * 74;
  const sunRight = 12 + Math.sin(progress * Math.PI) * 10;

  return (
    <div
      suppressHydrationWarning
      className="relative h-full w-full overflow-hidden"
      style={{ backgroundColor: palette.background, color: palette.foreground }}
    >
      <div
        suppressHydrationWarning
        className="pointer-events-none absolute h-28 w-28 rounded-full bg-[#FFE6C7] shadow-[0_0_60px_rgba(255,230,199,0.55)]"
        style={{ top: `${sunTop}%`, right: `${sunRight}%` }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex h-full flex-col justify-center px-8 py-16 sm:px-12 lg:px-16">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] opacity-65">
          {LAYER_LABEL[story.layer]}
        </span>
        <h3 className="mt-3 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">
          {story.note}
        </h3>
        <p className="mt-4 font-serif text-lg italic opacity-80 sm:text-xl">
          {story.tagline}
        </p>
        <p className="mt-5 max-w-md font-sans text-xs leading-relaxed opacity-80 sm:text-sm">
          {story.paragraph}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32" aria-hidden="true">
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="h-full w-full">
          <path
            d="M0,58 C160,100 360,18 610,54 C860,90 1050,28 1200,60 L1200,120 L0,120 Z"
            fill="#3A2263"
            opacity="0.55"
          />
          <path
            d="M0,82 C200,50 410,112 660,76 C910,40 1060,98 1200,72 L1200,120 L0,120 Z"
            fill="#1B1036"
            opacity="0.92"
          />
        </svg>
      </div>
    </div>
  );
}
