# ADR-0063: Non-Blocking Hero Poster-to-Video Reveal, Readiness-Gated Dual-Video Loop & Asset Optimization

- **Status:** Accepted & Implemented (Option 1 Selected)
- **Date:** 2026-12-03
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0006, ADR-0015, ADR-0019, ADR-0023, ADR-0033, ADR-0034, ADR-0041, ADR-0044, ADR-0047, ADR-0049, ADR-0050, ADR-0051, ADR-0054

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

The FGR Parfums homepage (`src/app/(storefront)/page.tsx`) opens directly with the `300vh` / `100dvh` scrollytelling stage ([VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx), `176` LOC) backed by dual stacked `<video>` layers ([HeroVideoCanvas.tsx](../../src/components/home/HeroVideoCanvas.tsx), `141` LOC) alternating [video_1.mp4](../../public/images/hero/video_1.mp4) and [video_2.mp4](../../public/images/hero/video_2.mp4). An asset, container, and state-transition audit uncovered three concrete UX and reliability failures on real mobile networks:

1. **Frozen-Player Startup Impression (`hero-poster.webp` & `video_1` Buffering):**
   - [video_1.mp4](../../public/images/hero/video_1.mp4) is `4,676,270` bytes (`1280x720`, `10.027s`, ~`2,935` kbps). While initial buffer chunks download (`~1.5–7s` on typical mobile 4G/3G connections), `hero-poster.webp` (`45,296` bytes, extracted from `t=0` of clip 1) sits completely motionless behind an already-opaque `<video>` element (`opacity-100`) without preload hinting or ambient polish—causing visitors to perceive a stalled or frozen video player until playback begins (or indefinitely when mobile Low Power Mode / Data Saver blocks autoplay).
2. **Unbuffered `video_2` Blackout / Freeze Bug (`HeroVideoCanvas.tsx` lines 60–99):**
   - `HeroVideoCanvas.tsx` defers `preloadSecond` until clip 1 fires `onPlaying`, gives `video_2` no `poster`, and triggers `triggerCrossfade(fromIndex)` `0.9s` before clip 1 ends (`onTimeUpdate` / `onEnded`) **without checking `nextVideo.readyState >= 3` (`HAVE_FUTURE_DATA`)**. When `video_1` (`10s`) finishes before `video_2` (`4,448,203` bytes) finishes buffering, `HeroVideoCanvas` fades `video_1` out onto an unbuffered or blank frame.
3. **Wasted Container Padding & Silent Audio Overhead (`~2 MB` Combined Bloat):**
   - MP4 box inspection shows both files carry `ftyp + uuid + moov + free (~994 KB dead padding) + mdat` and embed an unused **MPEG-4 AAC** audio stream even though both `<video>` tags are permanently `muted`. Total hero video payload reaches `9,124,473` bytes (`~8.70 MiB`), forcing sequential streamers to cross nearly `1 MB` of padding per clip before reaching media data.

### Operational & Architectural Constraints
- **Zero Scroll-Lock / Permanent Curtain Traps:** Locking scrolling or obscuring hero typography behind a fullscreen splash overlay risks permanently trapping users under iOS Low Power Mode, Android Data Saver, slow 3G/4G stalls, or `prefers-reduced-motion: reduce` (`VideoStoryHero.tsx` intentionally sets `isPlaying = false` on mount), while degrading LCP and `position: sticky` behavior (`overflow-x: clip` invariant per `ADR-0006` & `ADR-0023`).
- **Static Homepage (`○`) & Invariant Compliance:** `src/app/(storefront)/page.tsx` must stay `○` Static (`ADR-0019`, `ADR-0051`) and intentionally dark-staged (`ADR-0034`); `HeroVideoCanvas.tsx`, `VideoStoryHero.tsx`, and [HeroStoryActs.tsx](../../src/components/home/HeroStoryActs.tsx) (`136` LOC) must remain `< 250` LOC, zero external runtime npm packages, zero emojis (`scripts/drift-check.ts`), and `tests/i18n.test.ts`-compliant (no empty `''` dictionary entries per `ADR-0061`).

---

## 2. Options Considered

### Option 1 (Chosen): Non-Blocking Poster-to-Video Reveal + Readiness-Gated Dual-Video Loop (`readyState >= 3`) + Asset Optimization
- **Non-Blocking LCP & Ambient Poster Reveal:** Keep `/` 100% scrollable and clickable from frame 0 (`page.tsx` `○` Static). Elevate `hero-poster.webp` via an explicit compositor-only background poster layer underneath `<video>` (`z-0`, gently pulsing/scaling under `motion-reduce:animate-none` + optional subtle `"Atelier reel"` loading pill until `video_1` starts), and hold `<video idx={0}>` at `opacity-0` until `onPlaying` fires so the stage smoothly crossfades from curated poster art to live motion with zero "frozen frame" pop.
- **Readiness-Gated Crossfade & Active Self-Loop Fallback:** Gate `triggerCrossfade(fromIndex)` cleanly on `nextVideo.readyState >= 3` (`HAVE_FUTURE_DATA`) while respecting manual pause (`isPlaying`) and offscreen suspension (`isHeroInView`). When clip 1 reaches its end and clip 2 is still buffering (`readyState < 3`), clip 1 restarts seamlessly at `currentTime = 0` (`loop` fallback without fading out), switching cleanly to clip 2 on the next cycle (and symmetrically gating clip 2 -> clip 1).
- **MP4 Container & Codec Cleanup:** Strip the ~`994 KB` dead `free` padding box and unused AAC audio tracks from `video_1.mp4` and `video_2.mp4` (plus optionally encode tuned web H.264 / `.webm` fallback sources without adding `package.json` runtime dependencies) so clip 1 buffers substantially faster on cellular networks.

### Option 2: Capped Entry Curtain Overlay (`<= 2.5s` Hard Timeout + Escape Guards) + Readiness-Gated Loop + Asset Optimization
- Cover the viewport with a fixed editorial loading curtain that locks scroll until `video_1` reaches `canplay` / `playing`, **mandating** a `2.5s` max timeout fallback, immediate bypass on `prefers-reduced-motion: reduce`, autoplay rejection (`play()` catch), and BFCache restores (`pageshow` `persisted`), plus a manual **Skip** button — alongside Option 1's `video_2` loop gate and MP4 optimization.
- *Pros:* Hides the poster-to-video transition entirely on fast/normal networks.
- *Cons / Risks:* Delays mobile interaction and LCP up to `2.5s`, raises bounce risk on slow connections, introduces `z-30`/`z-50` layering & scroll-lock risk against `#mobile-nav-drawer` (`ADR-0050`), and adds reveal/BFCache complexity.

### Option 3: Readiness-Gated Dual-Video Loop & `onPlaying` Reveal Only (Leave Current `9.12 MB` MP4 Files Untouched)
- Modify only `HeroVideoCanvas.tsx` to gate crossfades on `readyState >= 3` and fade `video_1` in on `onPlaying`, keeping `video_1.mp4` (`4.68 MB`) and `video_2.mp4` (`4.45 MB`) with their `~994 KB` `free` boxes and AAC audio untouched.
- *Pros:* Smallest implementation footprint; zero external CLI media processing steps.
- *Cons / Risks:* Leaves ~`2 MB` of dead container bytes and unneeded audio on every initial `/` load, keeping slow-network buffering delays high.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Non-Blocking Reveal + `readyState` Loop + Asset Cleanup **(Chosen)** | Option 2: Capped Curtain (`<= 2.5s`) + Escapes + Loop | Option 3: Client `readyState` Gate Only |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **Highest** — `0ms` catalog access & zero scroll-lockout risk on Low Power / Data Saver / 3G | Moderate — Up to `2.5s` entry delay increases mobile bounce; relies on timeout/skip escapes | High — No lockout risk, weaker slow-network perceived wait |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — Scoped cleanly in `HeroVideoCanvas.tsx` (< 180 LOC), optional helper/layout hint, & repeatable media check; 0 npm deps | Higher — Needs scroll-lock restoration, BFCache guard (`pageshow`), Skip CTA EN/ID i18n, & drawer layering QA | **Lowest** — `< 40` LOC inside `HeroVideoCanvas.tsx` |
| **Data Integrity & Performance** | **Optimal** — Fastest LCP; strips ~`2 MB` dead MP4 padding/audio; eliminates `video_2` blank/frozen cut forever | Weakest LCP (deferred reveal); still improves post-curtain playback | Fixes `video_2` blackout; keeps `~9.12 MB` unoptimized video transfer |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Non-Blocking Poster-to-Video Reveal + Readiness-Gated Dual-Video Loop (`readyState >= 3`) + Asset Optimization**.

1. **Zero Scroll-Lock & Immediate LCP Contract (`src/app/(storefront)/page.tsx`, `src/components/home/HeroVideoCanvas.tsx`):**
   - Homepage `/` renders immediately interactive at `0ms` without blocking scroll, header navigation (`z-30`), or `MobileBottomDock` (`ADR-0050`), preserving `○` Static SSR output (`ADR-0019`) and sticky stage geometry (`ADR-0006`, `ADR-0015`).
   - `hero-poster.webp` is painted cleanly as the resilient ambient stage backdrop (`opacity-100` under a compositor-safe subtle zoom/breath + reduced-motion static guard), while `<video idx={0}>` fades in smoothly (`opacity-0 -> opacity-100`) **only after `onPlaying` fires**, preventing a static `t=0` video freeze before playback starts.
   - An unobtrusive, non-blocking buffering pill/indicator may signal background reel loading while clip 1 prepares, auto-hiding permanently once playback begins or when autoplay is paused/declined (`prefers-reduced-motion`, Low Power Mode, Data Saver).
2. **Symmetric Readiness-Gated Crossfade & Loop Contract (`HeroVideoCanvas.tsx`):**
   - Extract a pure readiness helper (e.g. `canCrossfadeToVideo(video)` checking `readyState >= 3` / `HAVE_FUTURE_DATA`) testable under `node --test`.
   - `triggerCrossfade(fromIndex)` **only** advances to `nextIndex` when `canCrossfadeToVideo(nextVideo)` holds.
   - When `activeVideo` reaches end-of-clip (lead window or `onEnded`) and the standby video is **not** ready (`readyState < 3`), `activeVideo` seamlessly loops (`currentTime = 0` + `play()` when `isPlaying && isHeroInView`) without fading out or switching onto a blank frame. Once the standby video finishes buffering, the subsequent cycle crossfades as designed.
   - `video_2` (`idx === 1`) begins `preload="auto"` once `video_1` starts playing (`onPlaying`), protecting first-load bandwidth contention while warming clip 2 in the background.
3. **Hero Video Asset Hygiene (`public/images/hero/`):**
   - Keep `video_1.mp4` and `video_2.mp4` (`muted`, `playsInline`) sanitized: remove the unused `MPEG-4 AAC` audio track and strip dead `free` padding boxes (`moov` ahead of `mdat`, FastStart preserved) with optional compact H.264 / dual-`<source>` `.webm` delivery without adding runtime npm packages to `package.json` (`ADR-0044`).
4. **Budget, Motion & Contrast Invariants:**
   - Every modified module stays `< 250` LOC (`HeroVideoCanvas.tsx`, `VideoStoryHero.tsx`, `HeroStoryActs.tsx`) with zero emojis and strict `prefers-reduced-motion: reduce` safety (`ADR-0023`, `scripts/drift-check.ts`).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates frozen-video startup artifacts (`onPlaying`-gated fade over ambient poster) and permanently prevents blank/stalled `video_2` crossfades on poor networks.
- Preserves fast LCP, instant buyer navigation to `/catalog`, and immunity to mobile Low Power Mode / Data Saver / `prefers-reduced-motion` traps.
- Removes `~2 MB` of wasted container/audio overhead across the two hero clips with zero added runtime bundle size.

### Accepted Negative Consequences & Technical Debt
- **Poster First Paint on Slow 3G/4G:** Visitors on congested mobile connections briefly see the ambient poster stage alongside full Act 1 typography before moving video crossfades in (~1–3s+ depending on connection speed and final compressed file size).
- **Offline Build Tooling for `.webm` / Re-Encoding:** `ffmpeg` is not installed in the base macOS shell audited (`avconvert` is present); container box stripping works cleanly via standard tooling/Python without npm bloat, whereas optional VP9/AV1 `.webm` generation requires running `ffmpeg` once externally at asset-authoring time if pursued.
- **No Adaptive ABR Streaming (HLS/DASH):** Hero stays simple progressive MP4 (with optional `.webm` fallback) under YAGNI (`ADR-0015`); adding multiple adaptive bitrates later would only be justified if hero duration or resolution grows significantly beyond `720p / 10s`.



