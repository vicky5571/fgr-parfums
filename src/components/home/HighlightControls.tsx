'use client';

import React from 'react';
import Image from 'next/image';
import type { ProductHighlightStory } from '../../types/index.ts';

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
  return (
    <div className="mt-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
      {/* 4 Thumbnail Tabs with Progress Track */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
        {stories.map((story, index) => {
          const isActive = index === currentIndex;
          const currentProgress = isActive ? progress : index < currentIndex ? 100 : 0;

          return (
            <button
              key={story.id}
              type="button"
              onClick={() => onSelect(index)}
              className={`group flex flex-col gap-2 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                isActive
                  ? 'border-[var(--ink)] bg-[var(--surface)] shadow-md'
                  : 'border-[var(--line)] bg-[var(--surface)]/50 hover:border-[var(--ink)]/40 hover:bg-[var(--surface)]'
              }`}
              aria-label={`Pilih babak ${story.chapterNumber}: ${story.name}`}
            >
              <div className="flex items-center gap-3">
                <div className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--bg)]">
                  <Image
                    src={story.thumbnailImage}
                    alt={story.name}
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--muted)] truncate">
                    0{index + 1} · BABAK
                  </span>
                  <span className="font-serif text-xs font-medium text-[var(--ink)] truncate">
                    {story.name}
                  </span>
                </div>
              </div>

              {/* Linear Progress Bar */}
              <div className="h-0.5 w-full bg-[var(--line)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-100 ease-linear"
                  style={{ width: `${currentProgress}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Play/Pause & Prev/Next Action Buttons */}
      <div className="flex items-center justify-center md:justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          className="h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          aria-label={isPaused ? 'Lanjutkan rotasi otomatis' : 'Jeda rotasi otomatis'}
          title={isPaused ? 'Play' : 'Pause'}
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
          className="h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          aria-label="Babak sebelumnya"
          title="Sebelumnya"
        >
          <svg className="w-4 h-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="h-11 w-11 rounded-full border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          aria-label="Babak selanjutnya"
          title="Selanjutnya"
        >
          <svg className="w-4 h-4 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
