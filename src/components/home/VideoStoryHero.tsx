'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';
import { HeroVideoCanvas } from './HeroVideoCanvas.tsx';

const PYRAMID_NOTES = [
  { level: 'Top', notes: 'Frosted Citrus, Bergamot' },
  { level: 'Heart', notes: 'White Floral, Rose Petal' },
  { level: 'Base', notes: 'Sandalwood, Tonka Bean, Musk' },
];

const applyActStyle = (el: HTMLDivElement | null, opacity: number, translateY: number) => {
  if (!el) return;
  el.style.opacity = `${opacity}`;
  el.style.transform = `translate3d(0, ${translateY}px, 0)`;
  el.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
  el.style.visibility = opacity <= 0 ? 'hidden' : 'visible';
  el.setAttribute('aria-hidden', opacity <= 0.5 ? 'true' : 'false');
};

export function VideoStoryHero() {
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
        <div className="page-container relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12">

          {/* Grid Stack: All acts occupy identical physical cell, centered vertically */}
          <div className="grid grid-cols-1 w-full max-w-2xl my-auto">
            {/* Act 1 */}
            <div
              ref={act1Ref}
              className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
            >
              <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight">
                Wangi yang menyimpan ingatan.
              </h1>
              <p className="mt-6 font-sans text-base sm:text-lg text-white/80 max-w-lg leading-relaxed font-light">
                FRG Parfume meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <InteractiveHoverButton href="/catalog" variant="amber">
                  Jelajahi Seluruh Koleksi
                </InteractiveHoverButton>
              </div>
            </div>

            {/* Act 2 */}
            <div
              ref={act2Ref}
              className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
              style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
              aria-hidden="true"
            >
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60 mb-2">
                Memory Line 01
              </span>
              <h2 className="font-serif text-6xl sm:text-8xl lg:text-9xl font-normal leading-[1.02] tracking-tight">
                After Sunrise
              </h2>
              <span className="mt-2 font-mono text-xs uppercase tracking-widest text-white/70">
                Eau de Parfum, 50 ml
              </span>
              <p className="mt-6 font-sans text-base sm:text-lg text-white/80 max-w-md leading-relaxed font-light">
                Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <InteractiveHoverButton href="/catalog" variant="amber">
                  Jelajahi Seluruh Koleksi
                </InteractiveHoverButton>
              </div>
            </div>

            {/* Act 3 */}
            <div
              ref={act3Ref}
              className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
              style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
              aria-hidden="true"
            >
              <h2 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.08] tracking-tight max-w-[14ch]">
                Dari citrus dingin sampai musk.
              </h2>
              <div className="mt-8 w-full max-w-sm flex flex-col font-mono text-xs tracking-wider">
                {PYRAMID_NOTES.map((row) => (
                  <div key={row.level} className="flex justify-between py-2 border-b border-white/15">
                    <span className="text-white/50 uppercase">{row.level}</span>
                    <span className="text-white/90">{row.notes}</span>
                  </div>
                ))}
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <InteractiveHoverButton href="/catalog" variant="amber">
                  Jelajahi Seluruh Koleksi
                </InteractiveHoverButton>
                <Link
                  href="/journal"
                  className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white hover:bg-white/10 transition"
                >
                  Lihat Perjalanan Wanginya
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Indicators & Controls */}
          <div className="flex items-center justify-between pt-6 border-t border-white/15">
            <button
              type="button"
              onClick={scrollToNext}
              className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-white/60 hover:text-white transition cursor-pointer"
            >
              <span>Gulir untuk melanjutkan</span>
              <span>↓</span>
            </button>
            <button
              type="button"
              onClick={togglePlayback}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white/80 hover:border-white/60 hover:text-white transition cursor-pointer"
              aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
            >
              <span>{isPlaying ? 'Jeda video' : 'Putar video'}</span>
              <span className="text-xs">{isPlaying ? '||' : '▶'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
