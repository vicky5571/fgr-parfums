'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NoteLayer, NoteStory, Product } from '../../types/index.ts';
import { getNoteStory } from '../../lib/note-story.ts';
import { getSkyPalette } from '../../lib/story-sky-colors.ts';
import { NoteStoryStage } from './NoteStoryStage.tsx';

interface NoteStoryScrollytellingProps {
  product: Product;
}

interface StoryStep {
  story: NoteStory;
  layer: NoteLayer;
  note: string;
}

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

export function NoteStoryScrollytelling({ product }: NoteStoryScrollytellingProps) {
  const steps = useMemo<StoryStep[]>(() => {
    if (!product.notes) return [];
    const result: StoryStep[] = [];
    for (const layer of ['top', 'middle', 'base'] as const) {
      for (const note of product.notes[layer]) {
        result.push({
          story: getNoteStory(product, note, layer),
          layer,
          note,
        });
      }
    }
    return result;
  }, [product]);

  const [active, setActive] = useState(0);
  const [sunProgress, setSunProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  // Desktop-first default keeps the prerendered markup identical to the
  // primary layout; mobile switches to static panels after hydration.
  const [isDesktop, setIsDesktop] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setReducedMotion(motion.matches);
      setIsDesktop(desktop.matches);
    };
    update();
    motion.addEventListener('change', update);
    desktop.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      desktop.removeEventListener('change', update);
    };
  }, []);

  const staticMode = reducedMotion || !isDesktop;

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
      <div className="flex flex-col justify-center px-8 py-10 sm:px-12 lg:col-span-4 lg:px-12">
        <h2 className="font-serif text-3xl leading-tight sm:text-4xl">
          Dari awal sampai jejak akhir
        </h2>
        <p className="mt-3 max-w-xs font-sans text-xs leading-relaxed text-[var(--muted)]">
          Urutan notes {product.name}, dari kepala penuh sampai hangat di kulit.
        </p>
        <ul className="mt-8 flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={`${step.layer}-${step.note}`} className="flex items-baseline gap-3">
              <span className="w-10 font-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">
                {LAYER_LABEL[step.layer]}
              </span>
              <span
                className={`font-serif text-sm transition-opacity ${
                  i === activeIndex
                    ? 'font-semibold text-[var(--ink)] underline underline-offset-4'
                    : 'text-[var(--muted)] opacity-60'
                }`}
              >
                {step.note}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function renderStage(activeIndex: number, progress: number) {
    const palette = getSkyPalette(progress);
    return (
      <div className="relative min-h-[420px] lg:col-span-8 lg:min-h-full">
        {steps.map((step, i) => (
          <div
            key={`${step.layer}-${step.note}`}
            className={`absolute inset-0 transition-opacity duration-700 ${
              i === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <NoteStoryStage story={step.story} palette={palette} sunProgress={progress} />
          </div>
        ))}
      </div>
    );
  }

  function renderPanel(activeIndex: number, progress: number) {
    return (
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] lg:h-[85vh] lg:grid-cols-12">
        {renderRail(activeIndex)}
        {renderStage(activeIndex, progress)}
      </div>
    );
  }

  if (staticMode) {
    return (
      <section className="mt-20 flex flex-col gap-6" aria-label={`Perjalanan notes ${product.name}`}>
        {steps.map((_, i) => (
          <div key={i}>
            {renderPanel(i, steps.length > 1 ? i / (steps.length - 1) : 0)}
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="relative mt-20" aria-label={`Perjalanan notes ${product.name}`}>
      <div
        ref={containerRef}
        className="relative lg:h-[calc(var(--story-steps)*100vh)]"
        style={{ '--story-steps': steps.length } as React.CSSProperties}
      >
        <div className="py-10 lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center lg:py-0">
          {renderPanel(active, sunProgress)}
        </div>
        {steps.map((_, i) => (
          <div
            key={i}
            data-story-step={i}
            className="pointer-events-none absolute left-0 hidden h-screen w-px lg:block"
            style={{ top: `${i * 100}vh` }}
          />
        ))}
      </div>
    </section>
  );
}
