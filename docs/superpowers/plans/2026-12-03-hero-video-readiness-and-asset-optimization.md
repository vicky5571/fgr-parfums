# Hero Video Pre-Buffer Reveal, Readiness-Gated Loop & Asset Optimization Implementation Plan

- **Date:** 2026-12-03
- **Status:** Executed & Verified (`ADR-0063` Complete)
- **Spec:** [docs/superpowers/specs/2026-12-03-hero-video-readiness-and-asset-optimization-design.md](../specs/2026-12-03-hero-video-readiness-and-asset-optimization-design.md)
- **ADR:** [docs/adr/0063-hero-video-readiness-reveal-and-asset-optimization.md](../../adr/0063-hero-video-readiness-reveal-and-asset-optimization.md)
- **Handover:** [docs/superpowers/plans/handover-hero-video-readiness-and-asset-optimization.md](handover-hero-video-readiness-and-asset-optimization.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Phased Implementation Plan

### Phase 1: Hero MP4 Container & Audio Track Cleanup
- [x] Back up original `public/images/hero/video_1.mp4` (`4,676,270` B) and `video_2.mp4` (`4,448,203` B) into scratch before exporting cleaned silent MP4 outputs (`moov` ahead of `mdat`, zero audio track, zero ~`994 KB` `free` box padding) using native macOS `swift` (`AVFoundation` `AVMutableComposition` video-only track + `AVAssetExportSession` with `shouldOptimizeForNetworkUse = true`) or `ffmpeg -an -c:v copy -movflags +faststart`.
- [x] **Verification Gate 1:** Run `mdls` + Python MP4 atom offset inspection on both output files to confirm `1280x720`, `~10.0s`, single `H.264` video codec (no `MPEG-4 AAC`), `moov` before `mdat`, `0` large `free` padding boxes, and reduced byte count before replacing `public/images/hero/video_*.mp4`.

### Phase 2: Pure Readiness Decision Helper + TDD
- [x] Add failing unit tests in [tests/hero.test.ts](../../../tests/hero.test.ts) covering `canCrossfadeToVideo`, `resolveHeroClipAdvance` (`'none'`, `'crossfade'`, `'self-loop'`), lead thresholds (`0.9s` vs `0.12s`), `onEnded`, `!isPlaying`, and `isTransitioning`.
- [x] Implement `HERO_CROSSFADE_LEAD_SECONDS`, `HERO_SELF_LOOP_LEAD_SECONDS`, `HERO_MIN_READY_STATE`, `canCrossfadeToVideo`, and `resolveHeroClipAdvance` in [src/lib/hero-utils.ts](../../../src/lib/hero-utils.ts).
- [x] **Verification Gate 2:** Run `node --experimental-strip-types --test tests/hero.test.ts` and verify all pure transition test cases pass (`0` failures).

### Phase 3: Ambient Poster Layer & Readiness-Gated Dual-Video Canvas
- [x] Add compositor-only `@keyframes hero-poster-drift` and `.hero-ambient-poster` inside `@media (prefers-reduced-motion: no-preference)` (and explicit `animation: none` under `prefers-reduced-motion: reduce`) in [src/app/globals.css](../../../src/app/globals.css).
- [x] Update [src/components/home/HeroVideoCanvas.tsx](../../../src/components/home/HeroVideoCanvas.tsx):
  - Render `<Image src="/images/hero/hero-poster.webp" alt="" fill priority sizes="100vw" aria-hidden="true" ... />` at `z-0` inside `.hero-ambient-poster` wrapper cleanly behind `<video>` layers.
  - Track `hasStartedPlayback` state (`false` initially -> `true` on clip 1 `onPlaying`), keeping `<video idx={0}>` at `opacity-0` until frames are actively playing.
  - Replace unchecked `triggerCrossfade` calls inside `handleTimeUpdate` and `onEnded` with `resolveHeroClipAdvance(...)`, adding `loopActiveClip` (`currentTime = 0`, guarded `play()`) when `decision === 'self-loop'` (`standby.readyState < 3`).
  - Cancel pending settle timers cleanly when paused (`!isPlaying`) or unmounted, and never auto-start while `!isPlaying`.
- [x] **Verification Gate 3:** Inspect [HeroVideoCanvas.tsx](../../../src/components/home/HeroVideoCanvas.tsx) and [globals.css](../../../src/app/globals.css) to confirm `HeroVideoCanvas.tsx < 250` LOC, zero runtime dependencies, zero `.webm` 404 sources, and preserved pointer-events / z-index layers.

### Phase 4: Contract Tests, Session Handoff & Final Verification
- [x] Extend [tests/hero.test.ts](../../../tests/hero.test.ts) with contract assertions verifying `HeroVideoCanvas.tsx` uses `<Image ... priority`, `onPlaying`-gated `hasStartedPlayback`, `resolveHeroClipAdvance`, `< 250` LOC, zero `.webm` 404 `<source>`, and `globals.css` `.hero-ambient-poster` reduced-motion guard.
- [x] **Verification Gate 4:** Run `npm run drift:check`, full `npm test`, and `npm run build:check` (`tsc --noEmit && next build`), verifying `/` stays `○` Static, then update [docs/SESSION_STATE.md](../../SESSION_STATE.md).

---

## 2. File Manifest & LOC Estimates

| File Path | Action | Current LOC -> Est. LOC | Purpose |
| :--- | :--- | :--- | :--- |
| `public/images/hero/video_1.mp4` | Replace (in-place) | Binary (`4.68 MB` -> reduced) | Remove dead `free` box & silent audio track (`moov` ahead of `mdat`) |
| `public/images/hero/video_2.mp4` | Replace (in-place) | Binary (`4.45 MB` -> reduced) | Remove dead `free` box & silent audio track (`moov` ahead of `mdat`) |
| `src/lib/hero-utils.ts` | Modify | `109` -> `~140` LOC | Export pure readiness constants & `resolveHeroClipAdvance` / `canCrossfadeToVideo` |
| `src/app/globals.css` | Modify | `616` -> `~635` LOC | Add compositor `.hero-ambient-poster` micro-zoom & reduced-motion guard |
| `src/components/home/HeroVideoCanvas.tsx` | Modify | `141` -> `~175` LOC | Priority ambient poster backdrop, `onPlaying` fade-in, `readyState >= 3` gate & loop |
| `tests/hero.test.ts` | Modify | `249` -> `~310` LOC | Unit + contract regression tests for readiness gating & poster reveal |
| `docs/SESSION_STATE.md` | Modify | — | Synchronize verification results after gates pass |

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Rewriting MP4 containers shifts byte offsets and breaks seeking (`stco`/`co64`) | Never slice raw MP4 bytes naively without an offset-aware muxer (`AVAssetExportSession` or `ffmpeg -c:v copy -movflags +faststart`); verify both `mdls` metadata and atom order (`moov` before `mdat`) before replacing `public/images/hero/*.mp4`. |
| Ambient poster or `<video>` z-index blocks `HeroStoryActs` CTAs or `AdminQuickEditButton` | Keep `pointer-events-none` on poster wrapper and `<video>`, strictly maintaining poster (`z-0`) < outgoing (`z-[1]`) < incoming (`z-[2]`) < scrim (`z-10`) < acts (`z-20`). |
| `loopActiveClip()` fights manual `Pause` or `prefers-reduced-motion` | `resolveHeroClipAdvance` returns `'none'` whenever `!isPlaying`; `VideoStoryHero.tsx` pauses `isPlaying` offscreen (`!isHeroInView`) and on reduced-motion. |

