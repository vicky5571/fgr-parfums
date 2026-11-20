# Implementation Plan: Homepage Cinematic Product Highlight Showcase

- **Date:** 2026-11-19 (Updated 2026-11-21)
- **Status:** Implemented & Verified
- **Refs:** ADR-0009, Spec `docs/superpowers/specs/2026-11-19-homepage-cinematic-product-highlight-showcase-design.md`

---

## 1. Phased Tasks & Checklists

### Phase 1: SSOT Domain Types & Highlight Story Curation
- [x] Add `ProductHighlightStory` interface to `src/types/index.ts`.
- [x] Add `HIGHLIGHT_STORIES` array with 4 curated chapters in `src/lib/mock-data.ts`.
- [x] Add `getHighlightStories()` query helper in `src/lib/catalog.ts`.
- [x] Add unit test in `tests/catalog.test.ts` verifying highlight query returns 4 stories.
- [x] Verification gate: `npm test` (0 failures).

### Phase 2: Slide Stage Component (`HighlightSlideStage.tsx`)
- [x] Create `src/components/home/HighlightSlideStage.tsx`:
  - 2-column split layout (Left: Chapter narrative, accords, price, dual buttons; Right: Hero bottle with chromatic ambient background).
  - Smooth opacity and transform transitions.
  - Verification: LOC < 130 lines.

### Phase 3: Control Track & Progress Stepper (`HighlightControls.tsx`)
- [x] Create `src/components/home/HighlightControls.tsx`:
  - 4 thumbnail tabs with chapter badge, title, and animated progress line.
  - SVG navigation buttons: Pause/Play toggle, Prev, Next.
  - Verification: LOC < 130 lines.

### Phase 4: Showcase Coordinator & Homepage Integration
- [x] Create `src/components/home/ProductHighlightShowcase.tsx`:
  - 6000ms autoplay timer with pause on hover/focus.
  - Verification: LOC < 120 lines (99 LOC).
- [x] Update `src/app/page.tsx`:
  - Replace static 4-card grid with `<ProductHighlightShowcase />`.
  - Maintain wide CTA button to `/catalog`.
- [x] Verification gate: `npm run build:check`.

### Phase 5: Post-Implementation Refinement & Boundary Correction (2026-11-21)
- [x] Visual restyle to Rhen Atelier continuous dark canvas hero without standalone header box (`cd8f2f6`).
- [x] Replace pill tabs with flat 56px thumbnail cards with ambient accent progress bars.
- [x] Move `onMouseEnter`/`onMouseLeave` boundary from outer `<section>` to inner content container inside `page-container` to eliminate false pause on empty gutters.
- [x] Implement dynamic state-driven styling for play/pause toggle button in `HighlightControls.tsx` (amber accent when paused, neutral outline when playing).

### Phase 6: Verification Gates & Session Handoff
- [x] Run `npm run drift:check` (0 drift, all files < 250 LOC, zero emojis).
- [x] Run `npm test` (0 test failures, 40/40 tests).
- [x] Run `npm run build:check` (clean Turbopack prerender, 30/30 pages).
- [x] Update `docs/SESSION_STATE.md` and commit to git.

---

## 2. File Manifest & LOC Estimates

| File Path | Responsibility | Estimated LOC | Invariant Limit |
| :--- | :--- | :--- | :--- |
| `src/types/index.ts` | Add `ProductHighlightStory` interface | +18 LOC (~155 LOC total) | < 250 LOC |
| `src/lib/mock-data.ts` | Curated `HIGHLIGHT_STORIES` data | +70 LOC (~250 LOC total) | < 250 LOC |
| `src/lib/catalog.ts` | Query helper `getHighlightStories()` | +10 LOC (~90 LOC total) | < 250 LOC |
| `src/components/home/HighlightSlideStage.tsx` | 2-column split stage renderer | ~110 LOC | < 250 LOC |
| `src/components/home/HighlightControls.tsx` | Tabs, progress bars & controls | ~95 LOC | < 250 LOC |
| `src/components/home/ProductHighlightShowcase.tsx` | Main coordinator & autoplay state | ~105 LOC | < 250 LOC |
| `src/app/page.tsx` | Integrate showcase in place of grid | -20 / +10 LOC (~130 LOC total) | < 250 LOC |
| `tests/catalog.test.ts` | Unit tests for highlight stories query | +15 LOC (~130 LOC total) | < 250 LOC |

---

## 3. Strict Invariants
- Zero emojis anywhere in codebase (`scripts/drift-check.ts`).
- All files strictly < 250 LOC.
- Autoplay interval properly cleared on unmount.
- 0 hydration mismatches or horizontal overflow leaks.

