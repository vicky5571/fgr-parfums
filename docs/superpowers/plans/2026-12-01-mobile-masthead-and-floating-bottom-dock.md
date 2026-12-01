# Implementation Plan: Restored Mobile Brand Masthead & Persistent Floating Bottom Navigation Dock

- **Date:** 2026-12-01
- **Status:** Ready for Execution (`Checkpoint 3` Approved — Planning-Only Session)
- **ADR:** [ADR-0050](../../adr/0050-mobile-masthead-and-floating-bottom-dock.md)
- **Spec:** [2026-12-01-mobile-masthead-and-floating-bottom-dock-design.md](../specs/2026-12-01-mobile-masthead-and-floating-bottom-dock-design.md)
- **Handover:** [handover-mobile-masthead-and-floating-bottom-dock.md](handover-mobile-masthead-and-floating-bottom-dock.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Current -> Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| [src/app/globals.css](../../../src/app/globals.css) | Modify | Add `.mobile-bottom-dock` & `.mobile-footer-dock-pad` utilities, `@media (max-height: 500px) and (max-width: 767px)` dock/footer suppression, and portrait `.hero-stage-shell` dock clearance (`VideoStoryHero.tsx` untouched) | `585 -> ~612 (CSS)` |
| `src/components/common/MobileBottomDock.tsx` | Create | Dedicated `< 768px` floating bottom pill navigation dock (`Home`, `Catalog`, `Journal`, `Bespoke`, `48px` tap cells, `--gold-strong` on `--gold-soft` active indicator, zero emojis) | `New -> ~85 LOC` |
| [src/components/common/Header.tsx](../../../src/components/common/Header.tsx) | Modify | Restore `< 768px` `"FGR PARFUMS"` wordmark, drop `<MobileIconNav />` from inside `<header>`, render `{!mobileMenuOpen && <MobileBottomDock links={navLinks} />}` as Fragment sibling outside `<header>` | `203 -> ~200 LOC` |
| [src/components/common/MobileIconNav.tsx](../../../src/components/common/MobileIconNav.tsx) | Delete | Remove superseded top-bar icon experiment cleanly | `78 -> Deleted` |
| [src/components/common/SiteFooter.tsx](../../../src/components/common/SiteFooter.tsx) | Modify | Apply `pt-10 mobile-footer-dock-pad` so all `10` storefront routes clear the floating dock while keeping `/admin/*` `AdminFooter` isolated | `22 -> ~22 LOC` |
| [src/components/product/NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx) | Modify | Reserve `< 768px` portrait dock clearance (`pb-24 md:pb-4 lg:py-0`) and slightly trim mobile sticky panel height (`h-[min(74dvh,600px)] sm:h-[min(78dvh,620px)] md:h-[82dvh] lg:h-[85vh]`) | `197 -> ~197 LOC` |
| [src/components/product/ProductDetailClient.tsx](../../../src/components/product/ProductDetailClient.tsx) | Modify | Lift mobile `"Added to Bag"` toast cleanly above dock across `320px–767px` (`bottom-24 left-4 right-4 md:bottom-6 ...`) | `155 -> ~155 LOC` |
| `tests/mobile-nav.test.ts` | Create | Pure TS static contract & source-marker test suite (`node --experimental-strip-types`) verifying Fragment sibling boundary, drawer exclusion, dock rules, clearances, and `< 250 LOC` limits | `New -> ~65 LOC` |

> **Preserved Uncommitted Workspace Refinements:** [BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx) (`219` LOC, `< 768px` floating card hiding), [AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) (`&#8599;`), [HighlightSlideStage.tsx](../../../src/components/home/HighlightSlideStage.tsx) (`&#8599;`), [EditorialTeasers.tsx](../../../src/components/home/EditorialTeasers.tsx) (`&#8599;`), and `EN/ID` drawer-only placement + `.touch-target::after` `-3px` MUST be preserved untouched and committed cleanly alongside this implementation.

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Global CSS Dock Positioning & Clearances (`src/app/globals.css`)
- [x] Update `.hero-stage-shell` in `src/app/globals.css` (`< 768px` portrait `padding-bottom` above dock; `md+` `3rem`), ensuring `501px–580px` compact phones keep dock clearance until `@media (max-height: 500px) and (max-width: 767px)` hides the dock and compresses vertical padding.
- [x] Add `.mobile-bottom-dock`, `.mobile-footer-dock-pad`, and `@media (max-height: 500px) and (max-width: 767px)` suppression rules.
- **Verification Gate:** `npm run build:check` compiles `globals.css` cleanly without selector or specificity warnings.

### Phase 2: Restored Top Masthead & Sibling Bottom Dock Cutover (`MobileBottomDock.tsx`, `Header.tsx`, Delete `MobileIconNav.tsx`)
- [x] Create `src/components/common/MobileBottomDock.tsx` (`< 100` LOC) with explicit `MobileNavItem` contract, inline SVGs (`aria-hidden="true"`), `min-h-[48px]` touch tiles, `max-w-full truncate`, and `--gold-strong` on `--gold-soft` active styling.
- [x] Refactor `src/components/common/Header.tsx`: restore `"FGR PARFUMS"` wordmark visibility `< 768px` (`text-[13px] min-[360px]:text-sm sm:text-xl`), remove top-bar `<MobileIconNav />`, wrap `<header>` and `{!mobileMenuOpen && <MobileBottomDock links={navLinks} />}` in a React Fragment (`<>...</>`).
- [x] Delete unused `src/components/common/MobileIconNav.tsx`.
- **Verification Gate:** `npm run drift:check` + `npm run build:check` confirm zero missing imports, `< 250 LOC`, and zero emojis.

### Phase 3: Storefront Clearances, Tests & Final Quality Gates (`SiteFooter.tsx`, `NoteStoryScrollytelling.tsx`, `ProductDetailClient.tsx`, `tests/`)
- [x] Update `src/components/common/SiteFooter.tsx` (`py-10` -> `pt-10 mobile-footer-dock-pad`).
- [x] Update `src/components/product/NoteStoryScrollytelling.tsx` panel mobile height & outer sticky `pb-24 md:pb-4 lg:py-0`.
- [x] Update `src/components/product/ProductDetailClient.tsx` toast offset from `bottom-4 ... sm:bottom-6` to `bottom-24 ... md:bottom-6`.
- [x] Author `tests/mobile-nav.test.ts` validating `Header.tsx` Fragment sibling boundary, `!mobileMenuOpen` guard, `z-30`, restored wordmark, `globals.css` `max-height: 500px` suppression & `.hero-stage-shell`, `SiteFooter`, `NoteStoryScrollytelling`, and `ProductDetailClient` `md:bottom-6`.
- [x] Run final verification gates:
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (`fail 0`)
  - `npm run build:check` (`tsc --noEmit` + `next build` clean)

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| `backdrop-blur-md` on `<header>` traps `position: fixed` bottom dock | Render `<MobileBottomDock />` as a React Fragment **sibling** outside `<header>` inside `Header.tsx`; guard explicitly in `tests/mobile-nav.test.ts`. |
| `z-20` dock slips under later `z-20` DOM siblings (`ApothecaryTicker`) | Pin dock at `z-30` (matching `<header>` global nav chrome, unmounted when drawer is open, cleanly beneath `z-50` modals/toasts). |
| `501px–580px` height phones show dock while `.hero-stage-shell` compacts to `0.75rem` | Align Hero dock removal & `0.75rem` padding strictly with `@media (max-height: 500px) and (max-width: 767px)` so `501px+` retains dock padding cleanly. |
| `sm:` vs `md:` mismatch for `"Added to Bag"` toast on `640px–767px` | Change toast reset to `md:bottom-6` (`768px+`), matching dock's `md:hidden` breakpoint identically. |
| Destructive git commands wipe approved uncommitted fixes (`BrandManifesto`, `&#8599;`) | Handover explicitly forbids broad `git reset`/`checkout`; keep approved uncommitted edits intact. |

