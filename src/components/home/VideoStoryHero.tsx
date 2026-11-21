'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';

const PYRAMID_NOTES = [
  { level: 'Top', notes: 'Frosted Citrus, Bergamot' },
  { level: 'Heart', notes: 'White Floral, Rose Petal' },
  { level: 'Base', notes: 'Sandalwood, Tonka Bean, Musk' },
];

const actStyle = (opacity: number, translateY: number): React.CSSProperties => ({
  opacity,
  transform: `translate3d(0, ${translateY}px, 0)`,
  pointerEvents: opacity > 0.5 ? 'auto' : 'none',
  visibility: opacity <= 0 ? 'hidden' : 'visible',
});

export function VideoStoryHero() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  // Measure normalized scroll progress inside 300vh container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        const rect = container.getBoundingClientRect();
        const total = container.offsetHeight - window.innerHeight;
        if (total > 0) {
          setProgress(Math.min(Math.max(-rect.top / total, 0), 1));
        }
        rafId = null;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Handle prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const scrollToNext = () => {
    const container = containerRef.current;
    if (!container) return;
    const targetY = container.offsetTop + container.offsetHeight;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  // Interpolate opacity & translation per act (calibrated for generous 300vh travel)
  const act1Opacity = progress < 0.22 ? 1 : Math.max(0, 1 - (progress - 0.22) / 0.16);
  const act1Y = progress < 0.22 ? 0 : -((progress - 0.22) / 0.16) * 16;

  const act2Opacity =
    progress < 0.28
      ? 0
      : progress < 0.44
      ? (progress - 0.28) / 0.16
      : progress < 0.62
      ? 1
      : Math.max(0, 1 - (progress - 0.62) / 0.14);
  const act2Y =
    progress < 0.28
      ? 16
      : progress < 0.44
      ? (1 - (progress - 0.28) / 0.16) * 16
      : progress < 0.62
      ? 0
      : -((progress - 0.62) / 0.14) * 16;

  const act3Opacity = progress < 0.7 ? 0 : Math.min(1, (progress - 0.7) / 0.14);
  const act3Y = progress < 0.7 ? 16 : Math.max(0, (1 - (progress - 0.7) / 0.14) * 16);

  return (
    <section ref={containerRef} className="relative w-full h-[300vh]">
      {/* Pinned Sticky Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-black text-white">
        {/* Background Video with Poster Fallback */}
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          poster="/images/products/sello-cendana-01.jpeg"
          className="absolute inset-0 h-full w-full object-cover z-0 pointer-events-none brightness-[0.72]"
          aria-hidden="true"
        >
          <source src="/videos/hero-story.mp4" type="video/mp4" />
        </video>

        {/* Ambient Dark Scrim */}
        <div className="absolute inset-0 bg-black/45 z-10 pointer-events-none" />

        {/* Storytelling Content Layer */}
        <div className="page-container relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12">

          {/* Grid Stack: All acts occupy identical physical cell, centered vertically */}
          <div className="grid grid-cols-1 w-full max-w-2xl my-auto">
            {/* Act 1 */}
            <div
              className="col-start-1 row-start-1 flex flex-col items-start justify-center transition-opacity duration-150 motion-reduce:transition-none"
              style={actStyle(act1Opacity, act1Y)}
              aria-hidden={act1Opacity <= 0.5}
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
              className="col-start-1 row-start-1 flex flex-col items-start justify-center transition-opacity duration-150 motion-reduce:transition-none"
              style={actStyle(act2Opacity, act2Y)}
              aria-hidden={act2Opacity <= 0.5}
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
              className="col-start-1 row-start-1 flex flex-col items-start justify-center transition-opacity duration-150 motion-reduce:transition-none"
              style={actStyle(act3Opacity, act3Y)}
              aria-hidden={act3Opacity <= 0.5}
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
