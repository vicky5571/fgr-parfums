# Handover: Full-Bleed Video Scrollytelling Hero Implementation

- **Date:** 2026-11-21
- **Status:** Execution-Ready
- **Refs:** ADR-0015, Spec (`docs/superpowers/specs/2026-11-21-full-bleed-video-scrollytelling-hero-design.md`), Plan (`docs/superpowers/plans/2026-11-21-full-bleed-video-scrollytelling-hero.md`)

---

## 1. Exact File Paths with One-Line Purpose

1. `src/components/home/VideoStoryHero.tsx` (Implemented)
   - Full-bleed 300vh scroll container, zero-lag sticky 100dvh pinned stage, video element, playback pause/play controls, vertically centered 3-act narrative crossfade via CSS Grid stacking.
2. `src/components/common/Header.tsx` (Modified)
   - Added `isFixed?: boolean` to support out-of-flow fixed navbar positioning on homepage.
3. `src/app/page.tsx` (Modified)
   - Homepage coordinator mounting `<Header isFixed />`, `<VideoStoryHero />`, and repositioned `<ApothecaryTicker />`.
4. `docs/SESSION_STATE.md` (Modified)
   - Tracks session status, active phase, and completed verification gates.

---

## 2. Exact Current Code Snippets (Current Base State)

### Current `src/app/page.tsx` (Lines 1-28)
```tsx
import React from 'react';
import { getAllProducts, getHighlightStories } from '../lib/catalog.ts';
import { getAllArticles } from '../lib/journal.ts';
import { Header } from '../components/common/Header.tsx';
import { ApothecaryTicker } from '../components/common/ApothecaryTicker.tsx';
import { HeroSection } from '../components/catalog/HeroSection.tsx';
import { ProductHighlightShowcase } from '../components/home/ProductHighlightShowcase.tsx';
import { BrandManifesto } from '../components/home/BrandManifesto.tsx';
import { InteractiveHoverButton } from '../components/ui/InteractiveHoverButton.tsx';
import { EditorialTeasers } from '../components/home/EditorialTeasers.tsx';

export default function HomePage() {
  const allProducts = getAllProducts();
  const highlightStories = getHighlightStories();
  const latestArticle = getAllArticles()[0];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Full-Bleed Solivagant Hero */}
        <HeroSection />

        {/* Cinematic Product Highlight Showcase (Rhen Atelier Mirroring) */}
        <ProductHighlightShowcase stories={highlightStories} />
```

---

## 3. Exact Change Instructions

### Step 1: Create `src/components/home/VideoStoryHero.tsx`

Create `src/components/home/VideoStoryHero.tsx` (~170 LOC) with this exact codebase-grounded implementation:

```tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';

interface ActContent {
  act: number;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  description?: string;
}

const ACT_CONTENTS: ActContent[] = [
  {
    act: 1,
    title: 'Wangi yang menyimpan ingatan.',
    description:
      'FGR Parfums meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.',
  },
  {
    act: 2,
    eyebrow: 'Memory Line 01',
    title: 'After Sunrise',
    subtitle: 'Eau de Parfum, 50 ml',
    description:
      'Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.',
  },
  {
    act: 3,
    title: 'Dari citrus dingin sampai musk.',
  },
];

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
        const totalScrollable = container.offsetHeight - window.innerHeight;
        if (totalScrollable > 0) {
          const currentScroll = -rect.top;
          const rawProgress = currentScroll / totalScrollable;
          setProgress(Math.min(Math.max(rawProgress, 0), 1));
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
    const targetY = container.offsetTop + (container.offsetHeight - window.innerHeight) * 0.35;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  // Opacity & translation calculations per act (calibrated for 240vh)
  const act1Opacity = progress < 0.08 ? 1 : Math.max(0, 1 - (progress - 0.08) / 0.14);
  const act1TranslateY = progress < 0.08 ? 0 : -((progress - 0.08) / 0.14) * 16;

  const act2Opacity =
    progress < 0.22
      ? 0
      : progress < 0.32
      ? (progress - 0.22) / 0.10
      : progress < 0.55
      ? 1
      : Math.max(0, 1 - (progress - 0.55) / 0.10);
  const act2TranslateY =
    progress < 0.22
      ? 16
      : progress < 0.32
      ? (1 - (progress - 0.22) / 0.10) * 16
      : progress < 0.55
      ? 0
      : -((progress - 0.55) / 0.10) * 16;

  const act3Opacity = progress < 0.65 ? 0 : Math.min(1, (progress - 0.65) / 0.10);
  const act3TranslateY = progress < 0.65 ? 16 : Math.max(0, (1 - (progress - 0.65) / 0.10) * 16);

  return (
    <section ref={containerRef} className="relative w-full h-[240vh] -mt-[65px] pt-[65px]">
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

        {/* Storytelling Frame Layer */}
        <div className="page-container relative z-20 h-full flex flex-col justify-between py-12 sm:py-16">
          <div className="h-6" />

          {/* Act 1 */}
          <div
            className="flex flex-col items-start max-w-2xl transition-opacity duration-150 motion-reduce:transition-none"
            style={{
              opacity: act1Opacity,
              transform: `translate3d(0, ${act1TranslateY}px, 0)`,
              pointerEvents: act1Opacity > 0.5 ? 'auto' : 'none',
              display: act1Opacity <= 0 ? 'none' : 'flex',
            }}
          >
            <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight">
              {ACT_CONTENTS[0].title}
            </h1>
            <p className="mt-6 font-sans text-base sm:text-lg text-white/80 max-w-lg leading-relaxed font-light">
              {ACT_CONTENTS[0].description}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <InteractiveHoverButton href="/catalog" variant="amber">
                Kenali Koleksi
              </InteractiveHoverButton>
              <Link
                href="/journal"
                className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white hover:bg-white/10 transition"
              >
                Baca Cerita Wewangian
              </Link>
            </div>
          </div>

          {/* Act 2 */}
          <div
            className="flex flex-col items-start max-w-2xl transition-opacity duration-150 motion-reduce:transition-none"
            style={{
              opacity: act2Opacity,
              transform: `translate3d(0, ${act2TranslateY}px, 0)`,
              pointerEvents: act2Opacity > 0.5 ? 'auto' : 'none',
              display: act2Opacity <= 0 ? 'none' : 'flex',
            }}
          >
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60 mb-2">
              {ACT_CONTENTS[1].eyebrow}
            </span>
            <h2 className="font-serif text-6xl sm:text-8xl lg:text-9xl font-normal leading-[1.02] tracking-tight">
              {ACT_CONTENTS[1].title}
            </h2>
            <span className="mt-2 font-mono text-xs uppercase tracking-widest text-white/70">
              {ACT_CONTENTS[1].subtitle}
            </span>
            <p className="mt-6 font-sans text-base sm:text-lg text-white/80 max-w-md leading-relaxed font-light">
              {ACT_CONTENTS[1].description}
            </p>
          </div>

          {/* Act 3 */}
          <div
            className="flex flex-col items-start max-w-2xl transition-opacity duration-150 motion-reduce:transition-none"
            style={{
              opacity: act3Opacity,
              transform: `translate3d(0, ${act3TranslateY}px, 0)`,
              pointerEvents: act3Opacity > 0.5 ? 'auto' : 'none',
              display: act3Opacity <= 0 ? 'none' : 'flex',
            }}
          >
            <h2 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.08] tracking-tight max-w-[14ch]">
              {ACT_CONTENTS[2].title}
            </h2>

            {/* Inline Notes Breakdown */}
            <div className="mt-8 w-full max-w-sm flex flex-col font-mono text-xs tracking-wider">
              <div className="flex justify-between py-2 border-b border-white/15">
                <span className="text-white/50 uppercase">Top</span>
                <span className="text-white/90">Frosted Citrus, Bergamot</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/15">
                <span className="text-white/50 uppercase">Heart</span>
                <span className="text-white/90">White Floral, Rose Petal</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/15">
                <span className="text-white/50 uppercase">Base</span>
                <span className="text-white/90">Sandalwood, Tonka Bean, Musk</span>
              </div>
            </div>

            <div className="mt-10">
              <InteractiveHoverButton href="/catalog" variant="amber">
                Lihat Perjalanan Wanginya
              </InteractiveHoverButton>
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
```

---

### Step 2: Modify `src/app/page.tsx`

In `src/app/page.tsx`:
1. Change import:
```tsx
// Delete:
import { HeroSection } from '../components/catalog/HeroSection.tsx';
// Add:
import { VideoStoryHero } from '../components/home/VideoStoryHero.tsx';
```
2. Replace component mount:
```tsx
// Delete:
{/* Full-Bleed Solivagant Hero */}
<HeroSection />

// Add:
{/* Full-Bleed Video Scrollytelling Hero */}
<VideoStoryHero />
```

---

## 4. Explicit "Do Not Touch" List

1. **`src/components/home/ProductHighlightShowcase.tsx`**: Do not remove or modify; this collection showcase sits directly below the video scrollytelling hero as the multi-chapter fragrance explorer.
2. **`src/components/common/Header.tsx`**: Do not alter header styles, links, or navigation state; it must remain `bg-[var(--bg)]/90 backdrop-blur-md`.
3. **`src/types/index.ts` SSOT**: Do not add or mutate domain entities or database interfaces for this presentational hero.
4. **Third-Party Package Manifest (`package.json`)**: Do not install external animation or video libraries (`framer-motion`, `gsap`, `video.js`).

---

## 5. Numbered Execution Order

1. Create `src/components/home/VideoStoryHero.tsx` using the code specified in Section 3, Step 1.
2. Edit `src/app/page.tsx` as instructed in Section 3, Step 2.
3. Place real `.mp4` video in `public/videos/hero-story.mp4` when ready (until then, the poster image fallback renders seamlessly).
4. Run verification commands in sequence:
   ```bash
   npm run drift:check
   npm test
   npm run build:check
   ```
5. Update `docs/SESSION_STATE.md` with active phase completion and commit.

---

## 6. Acceptance Criteria Checklist

- [ ] `npm run drift:check` passes with zero violations (all files strictly < 250 LOC, zero emojis).
- [ ] `npm test` passes with 40/40 tests.
- [ ] `npm run build:check` succeeds with 30/30 static pages.
- [ ] Act 1, Act 2, and Act 3 smoothly transition as user scrolls down the `240vh` track with zero initial lag.
- [ ] Play/pause button in bottom-right reliably toggles playback state.
- [ ] High-resolution poster fallback displays cleanly when physical video file is absent.
- [ ] `prefers-reduced-motion` suppresses transitions and pauses video.



