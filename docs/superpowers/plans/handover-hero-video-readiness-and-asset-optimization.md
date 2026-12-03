# Handover: Hero Video Pre-Buffer Reveal, Readiness-Gated Loop & Asset Optimization

- **Status:** Executed & Verified (`ADR-0063` Complete)
- **Date:** 2026-12-03
- **ADR:** [docs/adr/0063-hero-video-readiness-reveal-and-asset-optimization.md](../../adr/0063-hero-video-readiness-reveal-and-asset-optimization.md)
- **Spec:** [docs/superpowers/specs/2026-12-03-hero-video-readiness-and-asset-optimization-design.md](../specs/2026-12-03-hero-video-readiness-and-asset-optimization-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-03-hero-video-readiness-and-asset-optimization.md](2026-12-03-hero-video-readiness-and-asset-optimization.md)
- **Refs:** ADR-0002, ADR-0006, ADR-0015, ADR-0019, ADR-0023, ADR-0033, ADR-0034, ADR-0044, ADR-0047, ADR-0050, ADR-0051, ADR-0054

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `public/images/hero/video_1.mp4` & `public/images/hero/video_2.mp4` *(Replace in-place)* — Silent video-only FastStart MP4s with dead ~`994 KB` `free` boxes and unused `MPEG-4 AAC` audio removed (`moov` ahead of `mdat`).
2. `src/lib/hero-utils.ts` *(Modify, `109 -> ~140` LOC)* — Pure clip readiness constants & `canCrossfadeToVideo` / `resolveHeroClipAdvance` transition state helper.
3. `src/app/globals.css` *(Modify, `616 -> ~635` LOC)* — Compositor-only `.hero-ambient-poster` keyframe & reduced-motion suppression.
4. `src/components/home/HeroVideoCanvas.tsx` *(Modify, `141 -> ~175` LOC)* — High-priority `hero-poster.webp` backdrop, `onPlaying`-gated `hasStartedPlayback` fade-in, and `resolveHeroClipAdvance`-driven crossfade/self-loop.
5. `tests/hero.test.ts` *(Modify, `249 -> ~310` LOC)* — Unit tests for `canCrossfadeToVideo` / `resolveHeroClipAdvance` plus contract assertions on `HeroVideoCanvas.tsx` and `globals.css`.
6. `docs/SESSION_STATE.md` *(Modify)* — Update verification summary after all gates pass.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/app/layout.tsx`:** Do NOT inject global `<link rel="preload" href="/images/hero/hero-poster.webp">` here; that leaks hero image preloads onto `/catalog`, `/cart`, `/bespoke`, and `/login`. `<Image priority />` inside `HeroVideoCanvas.tsx` limits the preload cleanly to `/`.
- **`src/components/home/VideoStoryHero.tsx` (`176` LOC) & `src/components/home/HeroStoryActs.tsx` (`136` LOC):** Keep `300vh` scroll engine, `prefers-reduced-motion` initial `setIsPlaying(false)`, `AdminQuickEditButton` (`ADR-0054`/`0058`), and `.hero-stage-shell` dock clearances (`ADR-0050`) untouched.
- **`src/app/(storefront)/page.tsx`:** Keep `/` strictly `○` Static (zero `cookies()`, `headers()`, or dynamic session props).
- **`src/components/admin/hero/HeroLivePreview.tsx` & `/admin/hero`:** Hero videos remain static non-CMS assets (`ADR-0047`).
- **`package.json`:** Zero new runtime or build dependencies (`ADR-0002`–`0044`).

---

## 2. Numbered Execution Order

1. Clean `public/images/hero/video_1.mp4` and `public/images/hero/video_2.mp4` into scratch first, verify codecs (`H.264` video-only), dimensions (`1280x720`), duration (`~10s`), and MP4 box layout (`moov` ahead of `mdat`, zero large `free` padding), then replace originals.
2. Add failing unit tests first in `tests/hero.test.ts` for `canCrossfadeToVideo` and `resolveHeroClipAdvance`.
3. Add `canCrossfadeToVideo` and `resolveHeroClipAdvance` to `src/lib/hero-utils.ts` and re-run `node --experimental-strip-types --test tests/hero.test.ts` until green.
4. Add `.hero-ambient-poster` keyframe and reduced-motion rules to `src/app/globals.css`.
5. Update `src/components/home/HeroVideoCanvas.tsx` with priority `<Image>` poster backdrop, `hasStartedPlayback` gate, self-loop fallback, and settle timer cleanup.
6. Add `HeroVideoCanvas.tsx` & `globals.css` regression assertions to `tests/hero.test.ts`, then run `npm run drift:check && npm test && npm run build:check` and update `docs/SESSION_STATE.md`.

---

## 3. Exact Change Instructions

### Step 1 — Clean Hero MP4 Masters (`public/images/hero/video_*.mp4`)

Current verified on-disk metadata:
- `public/images/hero/video_1.mp4`: `4,676,270` bytes, `('ftyp', 24), ('uuid', 6499), ('moov', 6175), ('free', 993833), ('free', 8), ('mdat', 3669731)`, `1280x720`, `10.027s`, codecs `("H.264", "MPEG-4 AAC")`.
- `public/images/hero/video_2.mp4`: `4,448,203` bytes, `('ftyp', 24), ('uuid', 15523), ('moov', 6171), ('free', 993837), ('free', 8), ('mdat', 3432640)`, `1280x720`, `10.027s`, codecs `("H.264", "MPEG-4 AAC")`.

Export silent, video-only FastStart MP4 copies via native macOS `swift` (`AVFoundation` `AVMutableComposition` keeping only `.video` track + `AVAssetExportSession` with `shouldOptimizeForNetworkUse = true` and `AVAssetExportPresetPassthrough`) into a temporary scratch folder, OR run `ffmpeg -i <src> -an -c:v copy -movflags +faststart <out>` if `ffmpeg` is available.

Before overwriting `public/images/hero/video_1.mp4` and `video_2.mp4`, run BOTH checks on the cleaned copies:
```bash
mdls -name kMDItemCodecs -name kMDItemTotalBitRate -name kMDItemDurationSeconds -name kMDItemPixelWidth -name kMDItemPixelHeight <cleaned_1.mp4> <cleaned_2.mp4>
python3 -c "
import struct
for p in ['<cleaned_1.mp4>', '<cleaned_2.mp4>']:
    with open(p, 'rb') as f: data = f.read()
    pos, boxes = 0, []
    while pos < len(data):
        sz = struct.unpack('>I', data[pos:pos+4])[0]
        typ = data[pos+4:pos+8].decode('latin1')
        boxes.append((typ, sz))
        if sz == 0: break
        pos += sz
    print(p, len(data), boxes)
"
```
Confirm: `H.264` only (no `MPEG-4 AAC`), `1280x720`, `~10s`, `moov` appears before `mdat`, no `~994 KB` `free` box, and smaller byte size than originals (`4,676,270` B and `4,448,203` B). Then overwrite `public/images/hero/video_1.mp4` and `video_2.mp4`.

### Step 2 — Pure Readiness Transition Helpers (`src/lib/hero-utils.ts`)

**Current tail snippet (`src/lib/hero-utils.ts:102-109`):**
```ts
export function parseHeroActParam(raw?: string | string[]): HeroActId {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(first);
  if (parsed === 1 || parsed === 2 || parsed === 3) {
    return parsed;
  }
  return 1;
}
```

**Add below line 109 (after writing failing tests in `tests/hero.test.ts`):**
```ts
export const HERO_CROSSFADE_LEAD_SECONDS = 0.9;
export const HERO_SELF_LOOP_LEAD_SECONDS = 0.12;
export const HERO_MIN_READY_STATE = 3; // HTMLMediaElement.HAVE_FUTURE_DATA

export type HeroClipAdvanceDecision = 'none' | 'crossfade' | 'self-loop';

export function canCrossfadeToVideo(standbyReadyState: number | undefined): boolean {
  return typeof standbyReadyState === 'number' && standbyReadyState >= HERO_MIN_READY_STATE;
}

export function resolveHeroClipAdvance(params: {
  isPlaying: boolean;
  isTransitioning: boolean;
  isActive: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  standbyReadyState: number | undefined;
}): HeroClipAdvanceDecision {
  const { isPlaying, isTransitioning, isActive, ended, currentTime, duration, standbyReadyState } = params;
  if (!isPlaying || isTransitioning || !isActive) return 'none';
  if (!Number.isFinite(duration) || duration <= 2) return 'none';

  const remaining = Math.max(0, duration - currentTime);
  if (
    canCrossfadeToVideo(standbyReadyState) &&
    (ended || (currentTime > 1 && remaining <= HERO_CROSSFADE_LEAD_SECONDS))
  ) {
    return 'crossfade';
  }

  if (ended || (currentTime > 1 && remaining <= HERO_SELF_LOOP_LEAD_SECONDS)) {
    return 'self-loop';
  }

  return 'none';
}
```

### Step 3 — Ambient Poster Animation (`src/app/globals.css`)

**Current tail snippet (`src/app/globals.css:611-616`):**
```css
@media (forced-colors: active) {
  .storefront-aurora::before,
  .storefront-aurora-noir::before {
    display: none;
  }
}
```

**Add after line 616:**
```css
@keyframes hero-poster-drift {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .hero-ambient-poster {
    animation: hero-poster-drift 14s ease-in-out infinite;
    will-change: transform;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-ambient-poster {
    animation: none !important;
    transform: none !important;
  }
}
```

### Step 4 — Poster-to-Video Reveal & Readiness Gate (`src/components/home/HeroVideoCanvas.tsx`)

**Current state & helpers (`src/components/home/HeroVideoCanvas.tsx:3-26`):**
```tsx
import React, { useEffect, useRef, useState } from 'react';

const HERO_VIDEO_SOURCES = [
  '/images/hero/video_1.mp4',
  '/images/hero/video_2.mp4',
] as const;

const CROSSFADE_LEAD_SECONDS = 0.9;
const CROSSFADE_DURATION_MS = 1050;

interface HeroVideoCanvasProps {
  isPlaying: boolean;
  onPlaybackChange?: (playing: boolean) => void;
}

export const HeroVideoCanvas = React.memo(function HeroVideoCanvas({ isPlaying, onPlaybackChange }: HeroVideoCanvasProps) {
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([null, null]);
  const isTransitioningRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [outgoingIndex, setOutgoingIndex] = useState<0 | 1 | null>(null);
  const [preloadSecond, setPreloadSecond] = useState(false);
```

**Current transition & JSX (`src/components/home/HeroVideoCanvas.tsx:60-140`):**
```tsx
  const triggerCrossfade = (fromIndex: 0 | 1) => {
    if (!isPlaying || isTransitioningRef.current || fromIndex !== activeIndex) return;
    const nextIndex: 0 | 1 = fromIndex === 0 ? 1 : 0;
    const nextVideo = videoRefs.current[nextIndex];
    if (!nextVideo) return;

    isTransitioningRef.current = true;
    clearSettleTimer();

    try {
      nextVideo.currentTime = 0;
    } catch {
      // Ignore seek error before metadata finishes loading
    }
    nextVideo.play().catch(() => {
      // Keep active video visible if secondary autoplay is interrupted
    });

    setOutgoingIndex(fromIndex);
    setActiveIndex(nextIndex);

    settleTimerRef.current = setTimeout(() => {
      const oldVideo = videoRefs.current[fromIndex];
      if (oldVideo) {
        oldVideo.pause();
      }
      setOutgoingIndex(null);
      isTransitioningRef.current = false;
    }, CROSSFADE_DURATION_MS);
  };

  const handleTimeUpdate = (index: 0 | 1) => {
    const video = videoRefs.current[index];
    if (!video || index !== activeIndex || isTransitioningRef.current) return;
    if (!Number.isFinite(video.duration) || video.duration <= 2) return;

    const remaining = video.duration - video.currentTime;
    if (video.currentTime > 1 && remaining <= CROSSFADE_LEAD_SECONDS) {
      triggerCrossfade(index);
    }
  };

  return (
    <>
      {HERO_VIDEO_SOURCES.map((src, rawIdx) => {
        const idx = rawIdx as 0 | 1;
        const isActive = idx === activeIndex;
        const isOutgoing = idx === outgoingIndex;
        const layerClass = isActive
          ? 'opacity-100 z-[2]'
          : isOutgoing
          ? 'opacity-100 z-[1]'
          : 'opacity-0 z-0';

        return (
          <video
            key={src}
            ref={(el) => {
              videoRefs.current[idx] = el;
            }}
            autoPlay={idx === 0}
            muted
            playsInline
            preload={idx === 0 || preloadSecond ? 'auto' : 'metadata'}
            poster={idx === 0 ? '/images/hero/hero-poster.webp' : undefined}
            onPlaying={() => {
              if (idx === 0 && !preloadSecond) {
                setPreloadSecond(true);
              }
            }}
            onTimeUpdate={() => handleTimeUpdate(idx)}
            onEnded={() => triggerCrossfade(idx)}
            className={`absolute inset-0 h-full w-full object-cover pointer-events-none brightness-[0.72] transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${layerClass}`}
            aria-hidden="true"
          >
            <source src={src} type="video/mp4" />
          </video>
        );
      })}
    </>
  );
```

**Replace with:**
1. Import `Image` from `'next/image'` and `{ canCrossfadeToVideo, resolveHeroClipAdvance }` from `'../../lib/hero-utils.ts'`. Remove unused local `CROSSFADE_LEAD_SECONDS`.
2. Add `const [hasStartedPlayback, setHasStartedPlayback] = useState(false);`.
3. In the `[isPlaying, ...]` pause branch (`!isPlaying`), call `clearSettleTimer()`, reset `isTransitioningRef.current = false`, and pause both video refs.
4. Guard `triggerCrossfade(fromIndex)` cleanly with `if (!canCrossfadeToVideo(nextVideo?.readyState)) return;`.
5. Add `loopActiveClip(index: 0 | 1)` that seeks `video.currentTime = 0` inside a `try/catch` and calls `video.play().catch(() => {})` only when `isPlaying`.
6. Replace `handleTimeUpdate(index)` and `onEnded` with a shared `handleClipProgress(index, ended)` calling `resolveHeroClipAdvance({ isPlaying, isTransitioning: isTransitioningRef.current, isActive: index === activeIndex, ended, currentTime: video.currentTime, duration: video.duration, standbyReadyState: videoRefs.current[index === 0 ? 1 : 0]?.readyState })`, dispatching `'crossfade' -> triggerCrossfade(index)` or `'self-loop' -> loopActiveClip(index)`.
7. Render background poster layer inside the returned Fragment **before** `<video>` elements:
   ```tsx
   <div
     aria-hidden="true"
     className={`pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black ${
       hasStartedPlayback || !isPlaying ? '' : 'hero-ambient-poster'
     }`}
   >
     <Image
       src="/images/hero/hero-poster.webp"
       alt=""
       fill
       priority
       sizes="100vw"
       className="object-cover brightness-[0.72]"
     />
   </div>
   ```
8. Update `layerClass` and `onPlaying` on `<video>`:
   - `const isVisibleActive = isActive && (idx !== 0 || hasStartedPlayback);`
   - `const layerClass = isVisibleActive ? 'opacity-100 z-[2]' : isOutgoing ? 'opacity-100 z-[1]' : 'opacity-0 z-0';`
   - Omit `poster={...}` on `<video>` (now rendered cleanly by the `priority` `<Image>` layer below) or keep `poster={idx === 0 ? '/images/hero/hero-poster.webp' : undefined}` alongside `opacity-0` so native decoder never pops prematurely.
   - Inside `onPlaying`:
     ```tsx
     onPlaying={() => {
       if (idx === 0) {
         if (!hasStartedPlayback) setHasStartedPlayback(true);
         if (!preloadSecond) setPreloadSecond(true);
       }
     }}
     ```
   - Wire `onTimeUpdate={() => handleClipProgress(idx, false)}` and `onEnded={() => handleClipProgress(idx, true)}`.

### Step 5 — Unit & Contract Tests (`tests/hero.test.ts` + Verification Gates)

**Current imports & tail (`tests/hero.test.ts:1-15` & `237-249`):**
```ts
import {
  HERO_FIELD_LIMITS,
  buildDefaultHeroActs,
  parseHeroActParam,
  resolveHeroActCopy,
  sanitizeHeroHref,
} from '../src/lib/hero-utils.ts';
```
```ts
test('parseHeroActParam & editHeroActAria: parse ?act= deep-links safely and localize ARIA copy', () => {
  assert.equal(parseHeroActParam('1'), 1);
  assert.equal(parseHeroActParam('2'), 2);
  assert.equal(parseHeroActParam('3'), 3);
  assert.equal(parseHeroActParam(['3', '1']), 3);

  for (const invalid of [undefined, '', '0', '99', 'invalid', '2.5']) {
    assert.equal(parseHeroActParam(invalid), 1);
  }

  assert.equal(getDictionary('en').home.hero.editHeroActAria(2), 'Edit Hero Act 2 in backoffice');
  assert.equal(getDictionary('id').home.hero.editHeroActAria(2), 'Edit Hero Act 2 di backoffice');
});
```

Add `canCrossfadeToVideo` and `resolveHeroClipAdvance` imports plus tests verifying:
- `canCrossfadeToVideo(undefined | 0 | 1 | 2) === false`; `canCrossfadeToVideo(3 | 4) === true`.
- `resolveHeroClipAdvance` returns `'none'` when `!isPlaying`, `isTransitioning`, `!isActive`, or non-finite/short duration.
- Returns `'self-loop'` at `remaining <= 0.12s` or `ended: true` when `standbyReadyState < 3` (never returning `'self-loop'` prematurely at `remaining = 0.5s`).
- Returns `'crossfade'` at `remaining <= 0.9s` or `ended: true` when `standbyReadyState >= 3`.
- Inspects `HeroVideoCanvas.tsx` and `globals.css` (`fs.readFileSync`) asserting `<Image`, `priority`, `hasStartedPlayback`, `resolveHeroClipAdvance`, `< 250` LOC, zero `type="video/webm"` without disk file, and `.hero-ambient-poster` `prefers-reduced-motion` guard.

---

## 4. Acceptance Criteria Checklist

- [x] `public/images/hero/video_1.mp4` and `video_2.mp4` cleaned (`moov` ahead of `mdat`, zero `~994 KB` `free` box, zero audio track, verified `1280x720` `~10s`).
- [x] Pure readiness helpers in `src/lib/hero-utils.ts` pass TDD unit tests in `tests/hero.test.ts`.
- [x] `HeroVideoCanvas.tsx` renders preloaded `hero-poster.webp` backdrop with ambient drift, fades `video_1` in only on `onPlaying`, self-loops when `video_2.readyState < 3`, and stays `< 250` LOC.
- [x] `npx eslint src/lib/hero-utils.ts src/components/home/HeroVideoCanvas.tsx` exits `0`.
- [x] `npm run drift:check` outputs `✅ No drift detected`.
- [x] `npm test` passes with `0` failures.
- [x] `npm run build:check` passes cleanly with `/` remaining `○` Static.
- [x] `docs/SESSION_STATE.md` updated cleanly after gates pass.



