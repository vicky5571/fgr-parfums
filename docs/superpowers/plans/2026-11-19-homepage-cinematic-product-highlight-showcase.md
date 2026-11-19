# Implementation Plan: Homepage Cinematic Product Highlight Showcase

- **Date:** 2026-11-19
- **Status:** Approved
- **Refs:** ADR-0009, Spec-2026-11-19-homepage-cinematic-product-highlight-showcase-design.md

---

## 1. Phased Tasks & Checklists

### Phase 1: SSOT Domain Types & Highlight Story Curation
- [ ] Add `ProductHighlightStory` interface to `src/types/index.ts`.
- [ ] Add `HIGHLIGHT_STORIES` array with 4 curated chapters in `src/lib/mock-data.ts`.
- [ ] Add `getHighlightStories()` query helper in `src/lib/catalog.ts`.
- [ ] Add unit test in `tests/catalog.test.ts` verifying highlight query returns 4 stories.
- [ ] Verification gate: `npm test` (0 failures).

### Phase 2: Slide Stage Component (`HighlightSlideStage.tsx`)
- [ ] Create `src/components/home/HighlightSlideStage.tsx`:
  - 2-column split layout (Left: Chapter narrative, accords, price, dual buttons; Right: Hero bottle with chromatic ambient background).
  - Smooth opacity and transform transitions.
  - Verification: LOC < 120 lines.

### Phase 3: Control Track & Progress Stepper (`HighlightControls.tsx`)
- [ ] Create `src/components/home/HighlightControls.tsx`:
  - 4 thumbnail tabs with chapter badge, title, and animated progress line.
  - SVG navigation buttons: Pause/Play toggle, Prev, Next.
  - Verification: LOC < 110 lines.

### Phase 4: Showcase Coordinator & Homepage Integration
- [ ] Create `src/components/home/ProductHighlightShowcase.tsx`:
  - Section header (`HIGHLIGHT PRODUK`, `Temukan ingatanmu.`).
  - 6000ms autoplay timer with pause on hover/focus.
  - Verification: LOC < 120 lines.
- [ ] Update `src/app/page.tsx`:
  - Replace static 4-card grid with `<ProductHighlightShowcase />`.
  - Maintain wide CTA button to `/catalog`.
- [ ] Verification gate: `npm run build:check`.

### Phase 5: Verification Gates & Session Handoff
- [ ] Run `npm run drift:check` (0 drift, all files < 250 LOC, zero emojis).
- [ ] Run `npm test` (0 test failures).
- [ ] Run `npm run build:check` (clean Turbopack prerender).
- [ ] Update `docs/SESSION_STATE.md` and commit to git.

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

