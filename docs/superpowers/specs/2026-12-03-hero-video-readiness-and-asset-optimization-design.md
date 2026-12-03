# Hero Video Pre-Buffer Reveal, Readiness-Gated Loop & Asset Optimization Specification

- **Date:** 2026-12-03
- **Status:** Implemented & Verified (`ADR-0063` Complete)
- **ADR:** [ADR-0063](../../adr/0063-hero-video-readiness-reveal-and-asset-optimization.md)
- **Refs:** ADR-0015, ADR-0019, ADR-0023, ADR-0033, ADR-0034, ADR-0044, ADR-0047, ADR-0049, ADR-0050, ADR-0051, ADR-0054

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary & UX Flow

This specification locks down the client state machine, pure readiness helpers, ambient poster layer, and `.mp4` container invariants for [HeroVideoCanvas.tsx](../../../src/components/home/HeroVideoCanvas.tsx) and `public/images/hero/` under [ADR-0063](../../adr/0063-hero-video-readiness-reveal-and-asset-optimization.md).

### UX Flow (First Visit, Slow Network & Clip Switching)
1. **Instant Non-Blocking Paint (`t = 0ms`):**
   - Homepage `/` (`src/app/(storefront)/page.tsx`, `○` Static) mounts [VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) (`176` LOC), `<HeroStoryActs />` (`Act 1`), header chrome (`z-30`), and `<MobileBottomDock />` immediately scrollable and clickable with zero splash screen blocking the viewport.
   - Underneath the `<video>` layers, a dedicated high-priority `next/image` backdrop renders `/images/hero/hero-poster.webp` (`priority`, `sizes="100vw"`, `aria-hidden="true"`, matching the dark scrim contrast aesthetic) with a subtle GPU-composited ambient micro-scale animation (`@media (prefers-reduced-motion: no-preference)`), ensuring the hero never looks like a frozen video player while buffering.
2. **Clip 1 Buffering -> Live Reveal:**
   - `<video idx={0}>` (`/images/hero/video_1.mp4`) initializes at `opacity-0` (`pointer-events-none`) instead of snapping opaque before frame playback starts.
   - As soon as clip 1 emits `onPlaying`, `hasStartedPlayback` becomes `true` and `preloadSecond` becomes `true`: clip 1 crossfades smoothly (`opacity-0 -> opacity-100`, `700ms–1000ms` easing) over the ambient poster layer, and clip 2 begins `preload="auto"` in the background.
3. **Readiness-Gated Clip 1 <-> Clip 2 Transition:**
   - Before initiating any crossfade at `remaining <= 0.9s` (`onTimeUpdate`) or `onEnded`, `HeroVideoCanvas.tsx` verifies the target standby clip passes `canCrossfadeToVideo(nextVideo)` (`readyState >= 3` / `HAVE_FUTURE_DATA`) and playback is active (`isPlaying`).
   - If clip 2 is **not** ready yet (`readyState < 3`), clip 1 does **not** fade out onto a blank screen — instead it resets `currentTime = 0` and loops cleanly (`loopClipWithoutFade`) until clip 2 buffers cleanly on a subsequent cycle. Once clip 2 reaches `readyState >= 3`, alternating crossfades run cleanly in both directions (`0 -> 1 -> 0`).

---

## 2. State Machine & Transitions

### 2.1 Video Layer State Machine (`HeroVideoCanvas.tsx`)

| State / Signal | Meaning | Transition Trigger | Guard Condition | Next State |
| :--- | :--- | :--- | :--- | :--- |
| `BUFFERING_INITIAL` (`hasStartedPlayback = false`) | Poster visible with subtle ambient zoom; both videos `opacity-0` | Clip 1 fires `onPlaying` | Component mounted; `isPlaying === true` | `PLAYING_CLIP_0` (`hasStartedPlayback = true`, `preloadSecond = true`) |
| `PLAYING_CLIP_0` (`activeIndex = 0`) | Clip 1 visible (`opacity-100 z-[2]`); Clip 2 preloading (`opacity-0 z-0`) | `remaining <= 0.9s` (`timeupdate`) OR `ended` | `isPlaying && !isTransitioning && standby.readyState >= 3` | `CROSSFADING` (`0 -> 1`, `1050ms` settle timer) |
| `PLAYING_CLIP_0` (`activeIndex = 0`) | Clip 1 reaches loop point while Clip 2 is still buffering | `remaining <= 0.08s` OR `ended` | `isPlaying && !isTransitioning && standby.readyState < 3` | `PLAYING_CLIP_0` (seek `currentTime = 0`, keep opaque, continue playing) |
| `CROSSFADING` (`outgoingIndex !== null`) | Outgoing clip stays visible at `z-[1]` while incoming clip fades `z-[2] opacity-100` | `1050ms` timer completes | Still mounted; `!isTransitioning` lock released after settle | `PLAYING_CLIP_1` / `PLAYING_CLIP_0` (`outgoingIndex = null`, old clip paused) |
| `PAUSED` (`isPlaying = false`) | User paused, off-screen (`!isHeroInView`), or `prefers-reduced-motion` | `useEffect([isPlaying])` | Always cancels settle timer & pauses both `<video>` refs | Hold `z-[2]` clip (or ambient poster if `!hasStartedPlayback`) |

### 2.2 Guard Conditions & Invalid State Rejection
- **Single Transition Lock (`isTransitioningRef`):** Prevents double-triggering between `onTimeUpdate` (`0.9s` lead) and `onEnded` during the same clip end. Cancelled deterministically if `isPlaying` flips to `false` or unmount occurs.
- **No Unbuffered Switching:** Switching `activeIndex` is strictly forbidden when `nextVideo.readyState < 3`. Note that when waiting for an unbuffered standby clip during `onTimeUpdate`, **do not restart early at `0.9s` remaining** (Wait until `remaining <= 0.12s` or `onEnded` so clip 1 finishes playing its final frames smoothly instead of visibly truncating the last 0.9s!).
- **Manual Pause Authority:** Buffering events (`onCanPlay`, `onCanPlayThrough`, `onLoadedData`) on clip 2 MUST NEVER call `video.play()` directly while `isPlaying === false`.

---

## 3. Data & Architectural Contracts

### 3.1 Pure Video Transition Logic (`src/lib/hero-utils.ts`)
Zero external dependencies; strictly pure TypeScript so `node --test` verifies every branch directly:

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
}): HeroClipAdvanceDecision;
```

**Contract:**
1. Return `'none'` whenever `!isPlaying || isTransitioning || !isActive || !Number.isFinite(duration) || duration <= 2`.
2. Compute `remaining = Math.max(0, duration - currentTime)`.
3. If `canCrossfadeToVideo(standbyReadyState)` is `true` and (`ended` or (`currentTime > 1 && remaining <= HERO_CROSSFADE_LEAD_SECONDS`)), return `'crossfade'`.
4. Otherwise, if `ended` or (`currentTime > 1 && remaining <= HERO_SELF_LOOP_LEAD_SECONDS`), return `'self-loop'`.
5. Otherwise return `'none'`.

### 3.2 Ambient Poster Backdrop & Layer Contracts (`HeroVideoCanvas.tsx`, `src/app/globals.css`)
- **Poster Layer (`z-0`, bottom-most inside sticky dark stage):**
  - Renders `<Image src="/images/hero/hero-poster.webp" alt="" fill priority sizes="100vw" aria-hidden="true" ... />` cleanly behind `<video>` elements with `brightness-[0.72]` and `.hero-ambient-poster` GPU-composited scale animation (`@keyframes hero-poster-drift` `1.0 -> 1.05 -> 1.0`, `14s ease-in-out infinite`) gated strictly inside `@media (prefers-reduced-motion: no-preference)`.
  - Emits `<link rel="preload" as="image" ... fetchpriority="high">` exclusively on routes mounting `<VideoStoryHero />` (`/`), preserving clean `layout.tsx` across all secondary routes.
  - Because `hasStartedPlayback` removes `.hero-ambient-poster` motion once live video (`opacity-100`) sits smoothly on top, idle GPU animation pauses cleanly once video owns the stage.
- **Dual Video Stack (`z-[1]` / `z-[2]`):**
  - `poster` attribute on `<video>` tags may be omitted (or kept on `idx === 0` fallback) while `<Image>` owns initial paint without browser poster pop.
  - `<video idx={0}>` stays `opacity-0 pointer-events-none` until `hasStartedPlayback === true`, then fades in via existing `transition-opacity duration-1000 ease-in-out motion-reduce:transition-none` (`layerClass`).
  - `hasStartedPlayback` flips `true` inside `onPlaying` for `idx === 0` alongside `setPreloadSecond(true)`.
  - **Z-Index Budget (`ADR-0050`):** Backdrop poster (`z-0`) < outgoing/active videos (`z-[1]` / `z-[2]`) < ambient scrim (`z-10`) < hero narrative (`HeroStoryActs`, `z-20`) < fixed Header & `MobileBottomDock` (`z-30`).

### 3.3 Video Container & Encoding Invariants (`public/images/hero/`)
- Both `video_1.mp4` and `video_2.mp4` must satisfy:
  1. `moov` box positioned before `mdat` (FastStart progressive streaming).
  2. Zero `free` padding boxes (`0` bytes dead box overhead before `mdat`, reclaiming `~1.98 MB` across both files).
  3. Zero audio stream (`muted` hero videos must carry video track only, removing silent `MPEG-4 AAC` payload).
  4. Identical aspect/dimension safety (`1280x720`, H.264, `~10s`) playable cleanly across iOS Safari, Android Chrome, Desktop Safari, Chrome, and Firefox without adding any `.webm` `<source>` unless `.webm` files exist on disk.

---

## 4. Failure & Recovery Modes

| Failure Scenario | Detection Mechanism | Exact Recovery Behavior |
| :--- | :--- | :--- |
| **`video_1` slow to buffer (3G/4G mobile)** | `hasStartedPlayback === false` until `onPlaying` | User sees preloaded ambient `hero-poster.webp` + full readable `Act 1` copy immediately (`0ms`), scrolling & CTA taps remain 100% unlocked; `video_1` fades in softly once frames flow. |
| **Autoplay blocked (iOS Low Power / Data Saver)** | `video.play()` Promise rejection -> `onPlaybackChange(false)` | `hasStartedPlayback` remains `false`; static `hero-poster.webp` stays cleanly visible; bottom-right control switches to `Play video` (`▶`) so tapping manually starts playback cleanly. |
| **`prefers-reduced-motion: reduce` enabled** | `window.matchMedia('(prefers-reduced-motion: reduce)').matches` | `isPlaying` mounts `false`, CSS stops `.hero-ambient-poster` keyframe (`animation: none`), and static high-contrast poster serves the dark hero cleanly. |
| **`video_2` still buffering when `video_1` ends** | `resolveHeroClipAdvance` sees `standby.readyState < 3` | Returns `'self-loop'` at `remaining <= 0.12s` or `onEnded`; `video_1` seeks `currentTime = 0` and plays smoothly without crossfade blackout until `video_2` finishes buffering. |
| **Clip 1 or Clip 2 network 404 / decoder error** | `<video>` `onError` (`readyState === 0`) | Active clip stays hidden/poster fallback remains opaque (`opacity-100 z-0`); `readyState < 3` permanently blocks crossfade onto the failed standby slot. |
| **Rapid user Pause or offscreen scroll mid-fade** | `useEffect([isPlaying])` (`isPlaying && isHeroInView`) | `clearSettleTimer()` cancels pending crossfade cleanup, resets `isTransitioningRef.current = false`, pauses both refs cleanly, and keeps current visual frame stable. |

---

## 5. Non-Goals

1. **No Fullscreen Blocking Overlay / Scroll Lock:** Never block vertical scrolling or hide Hero Act 1 headlines behind an overlay waiting for video load.
2. **No Runtime Library Additions:** Zero npm dependencies added to `package.json`.
3. **No Dynamic Video CMS Uploads (`/admin/hero`):** Hero media paths stay static (`ADR-0047`) so `/` stays `○` Static.
4. **No Breaking Responsive/Scrollytelling Refactors:** `VideoStoryHero.tsx` `300vh` scroll math, `HeroStoryActs.tsx`, `.hero-stage-shell` dock padding (`ADR-0050`), and `HeroLivePreview.tsx` remain functionally unchanged.
5. **No Unbacked `<source type="video/webm">` Tags:** Only emit `<source>` elements for media files actually committed in `public/images/hero/`.

---

## 6. Acceptance Criteria & Verification Checklist

- [x] `src/lib/hero-utils.ts` stays `< 250` LOC and exports `canCrossfadeToVideo` & `resolveHeroClipAdvance` with 100% deterministic unit test coverage (`none`, `crossfade`, `self-loop` at lead window & `ended`, `!isPlaying`, `isTransitioning`).
- [x] `HeroVideoCanvas.tsx` stays `< 250` LOC, preloads `/images/hero/hero-poster.webp` via `priority` background `<Image>` cleanly on `/`, reveals `video_1` smoothly only after `onPlaying`, and keeps `video_1` looping cleanly while `video_2.readyState < 3`.
- [x] `src/app/globals.css` gates `.hero-ambient-poster` behind `@media (prefers-reduced-motion: no-preference)` and sets `animation: none` under `prefers-reduced-motion: reduce`.
- [x] `public/images/hero/video_1.mp4` and `video_2.mp4` contain `moov` before `mdat`, `0` dead `free` boxes, and zero audio track (`mdls` / MP4 atom inspection verified).
- [x] `src/app/(storefront)/page.tsx` stays `○` Static in `npm run build:check`.
- [x] `npm run drift:check` -> `0` drift; `npm test` -> all tests pass (`0` failures); `npm run build:check` -> exit `0`.



