'use client';

import React, { useState, useEffect, useRef } from 'react';
import { HeroStoryActs } from './HeroStoryActs.tsx';
import { HeroVideoCanvas } from './HeroVideoCanvas.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { resolveHeroActCopy } from '../../lib/hero-utils.ts';
import type { HeroActConfig } from '../../types/index.ts';

const applyActStyle = (el: HTMLDivElement | null, opacity: number, translateY: number) => {
  if (!el) return;
  el.style.opacity = `${opacity}`;
  el.style.transform = `translate3d(0, ${translateY}px, 0)`;
  el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
  el.style.visibility = opacity <= 0 ? 'hidden' : 'visible';
  el.setAttribute('aria-hidden', opacity <= 0.5 ? 'true' : 'false');
};

export function VideoStoryHero({ acts }: { acts?: HeroActConfig[] }) {
  const { t, lang } = useLanguage();
  const heroChrome = t.home.hero;
  const act1 = resolveHeroActCopy(acts, 1, lang);
  const act2 = resolveHeroActCopy(acts, 2, lang);
  const act3 = resolveHeroActCopy(acts, 3, lang);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const act1Ref = useRef<HTMLDivElement | null>(null);
  const act2Ref = useRef<HTMLDivElement | null>(null);
  const act3Ref = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHeroInView, setIsHeroInView] = useState(true);

  // Measure normalized scroll progress inside 300vh container without React re-renders
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let rafId: number | null = null;
    let inView = true;
    let totalScrollable = Math.max(1, container.offsetHeight - window.innerHeight);

    const updateActs = () => {
      rafId = null;
      const rect = container.getBoundingClientRect();
      const p = Math.min(Math.max(-rect.top / totalScrollable, 0), 1);

      const act1Opacity = p < 0.22 ? 1 : Math.max(0, 1 - (p - 0.22) / 0.16);
      const act1Y = p < 0.22 ? 0 : -((p - 0.22) / 0.16) * 16;

      const act2Opacity =
        p < 0.28
          ? 0
          : p < 0.44
          ? (p - 0.28) / 0.16
          : p < 0.62
          ? 1
          : Math.max(0, 1 - (p - 0.62) / 0.14);
      const act2Y =
        p < 0.28
          ? 16
          : p < 0.44
          ? (1 - (p - 0.28) / 0.16) * 16
          : p < 0.62
          ? 0
          : -((p - 0.62) / 0.14) * 16;

      const act3Opacity = p < 0.7 ? 0 : Math.min(1, (p - 0.7) / 0.14);
      const act3Y = p < 0.7 ? 16 : Math.max(0, (1 - (p - 0.7) / 0.14) * 16);

      applyActStyle(act1Ref.current, act1Opacity, act1Y);
      applyActStyle(act2Ref.current, act2Opacity, act2Y);
      applyActStyle(act3Ref.current, act3Opacity, act3Y);
    };

    const handleScroll = () => {
      if (!inView || rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActs);
    };

    const handleResize = () => {
      totalScrollable = Math.max(1, container.offsetHeight - window.innerHeight);
      if (inView && rafId === null) {
        rafId = window.requestAnimationFrame(updateActs);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        setIsHeroInView(inView);
        if (inView && rafId === null) {
          rafId = window.requestAnimationFrame(updateActs);
        }
      },
      { threshold: 0 }
    );
    observer.observe(container);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    updateActs();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Handle prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setIsPlaying(false);
    }
  }, []);

  const togglePlayback = () => {
    setIsPlaying((prev) => !prev);
  };

  const scrollToNext = () => {
    const container = containerRef.current;
    if (!container) return;
    const targetY = container.offsetTop + container.offsetHeight;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section ref={containerRef} className="relative w-full h-[300vh]">
      {/* Pinned Sticky Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-black text-white">
        {/* Background Dual-Video Crossfade with Poster Fallback */}
        <HeroVideoCanvas isPlaying={isPlaying && isHeroInView} onPlaybackChange={setIsPlaying} />

        {/* Ambient Dark Scrim */}
        <div className="absolute inset-0 bg-black/45 z-10 pointer-events-none" />

        {/* Storytelling Content Layer */}
        <div className="page-container hero-stage-shell relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12">

          {/* Grid Stack: All acts occupy identical physical cell, centered vertically */}
          <HeroStoryActs
            act1={act1}
            act2={act2}
            act3={act3}
            act1Ref={act1Ref}
            act2Ref={act2Ref}
            act3Ref={act3Ref}
            editLabel={heroChrome.editHeroActAria}
          />

          {/* Bottom Indicators & Controls */}
          <div className="hero-footer-bar flex items-center justify-between gap-3 pt-6 border-t border-white/15">
            <button
              type="button"
              onClick={scrollToNext}
              className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-white/60 hover:text-white transition cursor-pointer"
            >
              <span>{heroChrome.scrollToContinue}</span>
              <span>&darr;</span>
            </button>
            <button
              type="button"
              onClick={togglePlayback}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white/80 hover:border-white/60 hover:text-white transition cursor-pointer"
              aria-label={isPlaying ? heroChrome.pauseVideo : heroChrome.playVideo}
            >
              <span>{isPlaying ? heroChrome.pauseVideo : heroChrome.playVideo}</span>
              <span className="text-xs">{isPlaying ? '||' : '▶'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
