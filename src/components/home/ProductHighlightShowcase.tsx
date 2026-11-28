'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HIGHLIGHT_STORIES } from '../../lib/highlight-data.ts';
import type { ProductHighlightStory } from '../../types/index.ts';
import { HighlightSlideStage } from './HighlightSlideStage.tsx';
import { HighlightControls } from './HighlightControls.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';

const SLIDE_DURATION = 6000;
const TICK_INTERVAL = 60;

interface ProductHighlightShowcaseProps {
  stories?: ProductHighlightStory[];
}

export function ProductHighlightShowcase({
  stories: propStories,
}: ProductHighlightShowcaseProps = {}) {
  const { t } = useLanguage();
  const stories = propStories && propStories.length > 0 ? propStories : HIGHLIGHT_STORIES;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeStory = stories[currentIndex] || stories[0];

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

  // Progress ticker: pure state advancement without side effects inside setter
  useEffect(() => {
    if (isPaused || isHovered) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + (TICK_INTERVAL / SLIDE_DURATION) * 100;
      });
    }, TICK_INTERVAL);

    return () => clearInterval(interval);
  }, [isPaused, isHovered]);

  // Slide transition: decoupled effect that triggers when progress reaches 100
  useEffect(() => {
    if (progress >= 100) {
      handleNext();
    }
  }, [progress, handleNext]);

  return (
    <section
      id="highlight-showcase"
      className="border-b border-[var(--line)] py-10 sm:py-16"
      aria-label={t.home.highlights.sectionAria}
    >
      <div className="page-container">
        {/* Stage and Controls Track */}
        <div>
          {/* Cinematic Slide Stage — the section hero */}
          <HighlightSlideStage story={activeStory} onButtonHover={setIsHovered} />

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
      </div>
    </section>
  );
}
