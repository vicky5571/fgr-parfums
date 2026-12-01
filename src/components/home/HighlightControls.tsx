'use client';

import React from 'react';
import Image from 'next/image';
import type { ProductHighlightStory } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface HighlightControlsProps {
  stories: ProductHighlightStory[];
  currentIndex: number;
  isPaused: boolean;
  progress: number;
  onSelect: (index: number) => void;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function HighlightControls({
  stories,
  currentIndex,
  isPaused,
  progress,
  onSelect,
  onTogglePause,
  onPrev,
  onNext,
}: HighlightControlsProps) {
  const { t } = useLanguage();
  const hl = t.home.highlights;

  return (
    <div className="mt-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6">
      {/* Flat memory-line tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 flex-1">
        {stories.map((story, index) => {
          const isActive = index === currentIndex;
          const currentProgress = isActive ? progress : index < currentIndex ? 100 : 0;

          return (
            <button
              key={story.id}
              type="button"
              onClick={() => onSelect(index)}
              className={`group flex flex-col gap-3 pb-3 text-left transition-opacity cursor-pointer ${
                isActive ? 'opacity-100' : 'opacity-55 hover:opacity-100'
              }`}
              aria-label={hl.chooseChapterAria(story.chapterNumber, story.name)}
              aria-current={isActive ? 'true' : undefined}
            >
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-sm border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center">
                  {story.thumbnailImage ? (
                    <Image
                      src={story.thumbnailImage}
                      alt={story.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="font-serif text-[10px] tracking-widest text-[var(--muted)]">
                      FGR
                    </span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--muted)]">
                    {hl.chapterPrefix} 0{index + 1}
                  </span>
                  <span className="font-serif text-sm font-medium text-[var(--ink)] truncate">
                    {story.name}
                  </span>
                </div>
              </div>

              {/* Linear progress track */}
              <div className="h-px w-full bg-[var(--line)] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-100 ease-linear"
                  style={{
                    width: `${currentProgress}%`,
                    backgroundColor: story.ambientAccent,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Play/Pause & Prev/Next action buttons */}
      <div className="flex items-center justify-center md:justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          className={`h-11 w-11 rounded-full border flex items-center justify-center transition-all duration-200 cursor-pointer ${
            isPaused
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold)] shadow-sm'
              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)]'
          }`}
          aria-label={isPaused ? hl.playAutoAria : hl.pauseAutoAria}
          title={isPaused ? hl.playTitle : hl.pauseTitle}
        >
          {isPaused ? (
            <svg className="w-3.5 h-3.5 fill-current ml-0.5" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={onPrev}
          className="h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          aria-label={hl.prevAria}
          title={hl.prevTitle}
        >
          <svg className="w-4 h-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          aria-label={hl.nextAria}
          title={hl.nextTitle}
        >
          <svg className="w-4 h-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
