'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HIGHLIGHT_STORIES } from '../../lib/highlight-data.ts';
import type { ProductHighlightStory } from '../../types/index.ts';
import { HighlightSlideStage } from './HighlightSlideStage.tsx';
import { HighlightControls } from './HighlightControls.tsx';

const SLIDE_DURATION = 6000;
const TICK_INTERVAL = 60;

interface ProductHighlightShowcaseProps {
  stories?: ProductHighlightStory[];
}

export function ProductHighlightShowcase({
  stories: propStories,
}: ProductHighlightShowcaseProps = {}) {
  const stories = propStories && propStories.length > 0 ? propStories : HIGHLIGHT_STORIES;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeStory = stories[currentIndex] || stories[0];
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % stories.length);
    setProgress(0);
  }, [stories.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + stories.length) % stories.length);
    setProgress(0);
  }, [stories.length]);

  const handleSelect = useCallback((index: number) => {
    setCurrentIndex(index);
    setProgress(0);
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  useEffect(() => {
    if (isPaused || isHovered) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        const nextProgress = prev + (TICK_INTERVAL / SLIDE_DURATION) * 100;
        if (nextProgress >= 100) {
          handleNext();
          return 0;
        }
        return nextProgress;
      });
    }, TICK_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, isHovered, handleNext]);

  return (
    <section
      id="highlight-showcase"
      className="border-b border-[var(--line)] py-16 sm:py-24"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Highlight Produk — Babak Ingatan"
    >
      <div className="page-container">
        {/* Editorial Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-12 gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-semibold block mb-2">
              Highlight Produk
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[var(--ink)] font-normal tracking-tight">
              Temukan ingatanmu.
            </h2>
          </div>
          <p className="font-sans text-xs sm:text-sm text-[var(--muted)] font-light max-w-xs sm:text-right leading-relaxed">
            Empat wewangian signature. Empat narasi babak yang beresonansi dekat di kulit.
          </p>
        </div>

        {/* Cinematic Slide Stage */}
        <HighlightSlideStage story={activeStory} />

        {/* Thumbnail Tabs & Controls Track */}
        <HighlightControls
          stories={stories}
          currentIndex={currentIndex}
          isPaused={isPaused}
          progress={progress}
          onSelect={handleSelect}
          onTogglePause={handleTogglePause}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      </div>
    </section>
  );
}
