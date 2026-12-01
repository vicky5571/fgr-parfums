'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NoteLayer, NoteStory, Product } from '../../types/index.ts';
import { getDisplayedNoteName, getNoteStory } from '../../lib/note-story.ts';
import { getSkyPalette } from '../../lib/story-sky-colors.ts';
import { NoteStoryStage } from './NoteStoryStage.tsx';
import { NoteStorySky } from './NoteStorySky.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface NoteStoryScrollytellingProps {
  product: Product;
}

interface StoryStep {
  story: NoteStory;
  layer: NoteLayer;
  note: string;
  displayLabel: string;
}

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

export function NoteStoryScrollytelling({ product }: NoteStoryScrollytellingProps) {
  const { lang, t } = useLanguage();
  const sc = t.product.scrollytelling;

  const steps = useMemo<StoryStep[]>(() => {
    if (!product.notes) return [];
    const result: StoryStep[] = [];
    for (const layer of ['top', 'middle', 'base'] as const) {
      for (const note of product.notes[layer]) {
        result.push({
          story: getNoteStory(product, note, layer, lang),
          layer,
          note,
          displayLabel: getDisplayedNoteName(product, note, layer),
        });
      }
    }
    return result;
  }, [product, lang]);

  const [active, setActive] = useState(0);
  const [sunProgress, setSunProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReducedMotion(motion.matches);
    };
    update();
    motion.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
    };
  }, []);

  const staticMode = reducedMotion;

  useEffect(() => {
    if (staticMode || steps.length === 0) return;
    const sensors = Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>('[data-story-step]') ?? []
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(Number(entry.target.getAttribute('data-story-step')));
          }
        }
      },
      { threshold: 0.55 }
    );
    sensors.forEach((sensor) => observer.observe(sensor));
    return () => observer.disconnect();
  }, [staticMode, steps.length]);

  // The sun follows scroll continuously instead of jumping between steps.
  useEffect(() => {
    if (staticMode) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = containerRef.current;
      if (!el) return;
      const scrollable = el.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? -el.getBoundingClientRect().top / scrollable : 0;
      setSunProgress(Math.min(1, Math.max(0, progress)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [staticMode]);

  if (steps.length === 0) return null;

  function renderRail(activeIndex: number) {
    return (
      <div className="story-panel-rail flex flex-col justify-center px-5 pt-5 pb-2 sm:px-8 sm:pt-7 lg:col-span-4 lg:px-12 lg:py-10">
        <h2 className="font-serif text-2xl leading-tight sm:text-3xl lg:text-4xl">
          {sc.title}
        </h2>
        <p className="mt-1.5 sm:mt-3 max-w-xs font-sans text-xs leading-relaxed opacity-70">
          {sc.subtitle(product.name)}
        </p>
        <ul className="mt-3 sm:mt-4 max-h-20 overflow-y-auto lg:max-h-none lg:overflow-visible flex flex-wrap gap-x-4 gap-y-1.5 lg:mt-8 lg:flex-col lg:gap-3">
          {steps.map((step, i) => (
            <li key={`${step.layer}-${step.note}`} className="flex items-baseline gap-2 lg:gap-3">
              <span className="w-auto lg:w-10 shrink-0 font-mono text-[9px] uppercase tracking-wider opacity-50">
                {LAYER_LABEL[step.layer]}
              </span>
              <span
                className={`font-serif text-sm transition-opacity ${
                  i === activeIndex
                    ? 'font-semibold underline underline-offset-4'
                    : 'opacity-55'
                }`}
              >
                {step.displayLabel}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function renderPanel(activeIndex: number, progress: number) {
    const palette = getSkyPalette(progress);
    const step = steps[activeIndex] ?? steps[0];
    return (
      <div
        suppressHydrationWarning
        className="story-stage-compact relative h-[min(74dvh,600px)] overflow-hidden rounded-2xl sm:h-[min(78dvh,620px)] md:h-[82dvh] lg:h-[85vh]"
        style={{ backgroundColor: palette.background, color: palette.foreground }}
      >
        <NoteStorySky sunProgress={progress} />
        <div className="story-panel-grid relative grid h-full min-h-0 grid-cols-1 grid-rows-[auto_1fr] lg:min-h-[520px] lg:grid-cols-12 lg:grid-rows-none">
          {renderRail(activeIndex)}
          <div className="story-panel-stage flex min-h-0 items-center overflow-y-auto px-5 pb-10 sm:px-8 sm:pb-14 lg:col-span-8 lg:overflow-visible lg:px-16 lg:pb-0">
            <NoteStoryStage story={step.story} />
          </div>
        </div>
      </div>
    );
  }

  if (staticMode) {
    return (
      <section className="mt-20 flex flex-col gap-6" aria-label={sc.sectionAria(product.name)}>
        {steps.map((_, i) => (
          <div key={i}>
            {renderPanel(i, steps.length > 1 ? i / (steps.length - 1) : 0)}
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="relative mt-20" aria-label={sc.sectionAria(product.name)}>
      <div
        ref={containerRef}
        className="relative h-[calc(var(--story-steps)*100dvh)]"
        style={{ '--story-steps': steps.length } as React.CSSProperties}
      >
        <div className="sticky top-0 flex h-[100dvh] items-center pt-16 pb-24 sm:pt-20 md:pb-4 lg:py-0">
          {renderPanel(active, sunProgress)}
        </div>
        {steps.map((_, i) => (
          <div
            key={i}
            data-story-step={i}
            className="pointer-events-none absolute left-0 block h-[100dvh] w-px"
            style={{ top: `${i * 100}dvh` }}
          />
        ))}
      </div>
    </section>
  );
}
