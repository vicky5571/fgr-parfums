# Implementation Plan: Cross-Breakpoint Responsive Parity & Desktop-Identical Mobile Scrollytelling

- **Date:** 2026-12-01
- **Status:** Implemented (`Chrome DevTools Browser QA Pending`)
- **ADR:** [ADR-0049](../../adr/0049-responsive-breakpoint-and-fluid-scale-architecture.md)
- **Spec:** [2026-12-01-responsive-breakpoint-parity-design.md](../specs/2026-12-01-responsive-breakpoint-parity-design.md)
- **Handover:** [handover-responsive-breakpoint-parity.md](handover-responsive-breakpoint-parity.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Current -> Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| `src/app/layout.tsx` | Modify | Export `viewport` (`viewportFit: 'cover'`) cleanly beside `metadata` | `51 -> ~58 LOC` |
| `src/app/globals.css` | Modify | Fluid `clamp()` `.type-*` rules, `.touch-target` (`pointer: coarse`), safe-area helpers, `@media (max-height: 580px)` guards, `--manifesto-travel` parallax variables | `438 -> ~540 (CSS)` |
| `src/components/common/Header.tsx` | Modify | Tighten `md` nav gap, add `.safe-top`, scrollable drawer (`max-h-[calc(100dvh-4rem)] safe-bottom`) | `197 -> ~199 LOC` |
| `src/components/common/AdminNavButton.tsx` | Modify | Move inline top-bar badge to `hidden md:inline-flex` (drawer link intact) | `98 -> ~98 LOC` |
| `src/components/common/LanguageSwitcher.tsx` | Modify | Add `.touch-target` relative wrapper hit zone (`44×44px` on coarse pointer) | `31 -> ~31 LOC` |
| `src/components/common/ThemeSwitcher.tsx` | Modify | Add `.touch-target` relative wrapper hit zone (`44×44px` on coarse pointer) | `81 -> ~81 LOC` |
| `src/components/home/VideoStoryHero.tsx` | Modify | Apply `.hero-stage-shell` + `.type-hero-act1`/`.type-hero-act2` + wrapping Act 3 pyramid rows (`<= 246 LOC`) | `244 -> ~245 LOC` |
| `src/components/home/BrandManifesto.tsx` | Modify | Remove `hidden md:block`/`lg:block` on cards & marginalia; wrap `< lg` top/bottom flow zones (`lg:contents`) + bounded `travelDist` | `213 -> ~219 LOC` |
| `src/components/home/HighlightSlideStage.tsx` | Modify | Apply `.type-page-display`, compact mobile stage height & padding | `135 -> ~135 LOC` |
| `src/components/home/HighlightControls.tsx` | Modify | Shift tabs to `grid-cols-2 lg:grid-cols-4`, add `.touch-target` on prev/next/pause | `136 -> ~136 LOC` |
| `src/components/product/NoteStoryScrollytelling.tsx` | Modify | Remove `!isDesktop` switch for sticky `100dvh` scroll parity + zero CLS; compact `< lg` rail chips | `204 -> ~194 LOC` |
| `src/components/product/NoteStoryStage.tsx` | Modify | Apply `.type-page-display` and compact landscape stage spacing | `30 -> ~30 LOC` |
| `src/components/product/ProductDetailHeader.tsx` | Modify | Add `flex-wrap` on breadcrumb `<nav>`, `.type-page-display` on `h1` | `69 -> ~69 LOC` |
| `src/components/product/ProductNotesTable.tsx` | Modify | Wrap Top/Heart/Base note rows cleanly on `320px` widths | `79 -> ~79 LOC` |
| `src/components/product/ProductDetailClient.tsx` | Modify | Add `.touch-target` on steppers; guard fixed toast with `left-4 right-4 sm:left-auto` + `.safe-bottom` | `155 -> ~156 LOC` |
| `src/components/cart/CartItemList.tsx` | Modify | Add `min-w-0`, wrap action row on `< 640px`, remove fixed `min-w-[90px]` below `sm`, add `.touch-target` | `133 -> ~135 LOC` |
| `src/components/cart/CartView.tsx` | Modify | Refine skeleton padding (`p-6 sm:p-12`) | `79 -> ~79 LOC` |
| `src/components/catalog/HeroSection.tsx` | Modify | Apply `.type-page-display` fluid heading | `70 -> ~70 LOC` |
| `src/components/catalog/CatalogHeroHeader.tsx` | Modify | Apply `.type-section-display` fluid heading | `28 -> ~28 LOC` |
| `src/components/journal/JournalFeedClient.tsx` | Modify | Apply `.type-page-display` fluid heading | `142 -> ~142 LOC` |
| `src/components/journal/JournalArticleClient.tsx` | Modify | Add `flex-wrap` to breadcrumb `<nav>`, `.type-section-display` on `h1` | `127 -> ~127 LOC` |
| `src/components/bespoke/BespokeHeroHeader.tsx` | Modify | Apply `.type-section-display` fluid heading | `33 -> ~33 LOC` |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | Keep active step title visible on `< 640px`, tighten mobile stepper bar padding | `85 -> ~86 LOC` |
| `src/components/bespoke/HarmonizationStep.tsx` | Modify | Shift 3-up preset grid from `sm:grid-cols-3` to `md:grid-cols-3` | `159 -> ~159 LOC` |
| `src/components/auth/ChangePasswordModal.tsx` | Modify | Add `max-h-[90dvh] overflow-y-auto` + `.touch-target` close button | `66 -> ~67 LOC` |
| `src/components/admin/vessels/VesselRenameModal.tsx` | Modify | Add `max-h-[90dvh] overflow-y-auto` + `.touch-target` close button | `191 -> ~192 LOC` |
| `src/components/admin/users/OneTimePasswordModal.tsx` | Modify | Add `max-h-[90dvh] overflow-y-auto` | `113 -> ~114 LOC` |
| `src/components/product/DirectOrderModal.tsx` | Modify | Update `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button | `157 -> ~157 LOC` |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | Update `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button | `225 -> ~225 LOC` |
| `src/components/admin/users/UserFormModal.tsx` | Modify | Update `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button | `186 -> ~186 LOC` |
| `src/app/admin/layout.tsx` | Modify | Wrap admin top header cleanly at `320px`, align `px-4 sm:px-6` container padding | `40 -> ~41 LOC` |
| `src/components/admin/AdminHeaderControls.tsx` | Modify | Add `.touch-target` on utility switchers, tune compact wrap gaps | `68 -> ~69 LOC` |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | Compact mobile tab pill spacing (`px-3 py-1.5 sm:px-4 sm:py-2`) | `47 -> ~47 LOC` |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | Wrap sticky bottom footer cleanly + `.safe-bottom` | `237 -> ~238 LOC` |
| `src/components/ui/Select.tsx` | Modify | Add optional `portalMenu?: boolean` fixed viewport portal + `listboxRef` click-outside check | `193 -> ~232 LOC` |
| `src/components/admin/form/VariantManagerTable.tsx` | Modify | Pass `portalMenu` to `<Select>` + add `tabIndex={0}` `role="region"` table wrapper | `163 -> ~166 LOC` |
| `src/components/admin/CatalogTable.tsx` | Modify | Add `tabIndex={0}` + `role="region"` + accessible aria-label on scroll wrapper | `165 -> ~167 LOC` |
| `src/components/admin/journal/JournalTable.tsx` | Modify | Add `tabIndex={0}` + `role="region"` + accessible aria-label on scroll wrapper | `172 -> ~174 LOC` |
| `src/components/admin/users/UserDirectoryTable.tsx` | Modify | Add `tabIndex={0}` + `role="region"` + accessible aria-label on scroll wrapper | `184 -> ~186 LOC` |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Modify | Add `tabIndex={0}` + `role="region"` + accessible aria-label on scroll wrapper | `209 -> ~211 LOC` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Global Fluid Scale, Touch Target & Parallax Foundation
- [x] Export `viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }` in `src/app/layout.tsx`.
- [x] Add WCAG 1.4.4 fluid `clamp()` typography utilities (`.type-hero-act1`, `.type-hero-act2`, `.type-page-display`, `.type-section-display`) with `overflow-wrap: anywhere` in `src/app/globals.css`.
- [x] Add `@media (pointer: coarse)` `.touch-target` extended hit-box CSS, `.safe-top` / `.safe-bottom` utilities, and `html { scroll-padding-top: 5.5rem }` in `src/app/globals.css`.
- [x] Parameterize `BrandManifesto` corner marginalia vertical travel via `--manifesto-meta-travel` (`12px` `< 1024px` -> `30px` `>= 1024px`) and add `@media (max-height: 580px)` landscape compaction classes (`.hero-stage-shell`, `.story-stage-compact`) in `src/app/globals.css` *(Amended `2026-12-04`: `--manifesto-travel` removed with floating cards)*.
- **Verification Gate 1:** `npm run build:check` (`0` errors) and `npm run drift:check` (`✅ No drift detected`).

### Phase 2: Storefront Chrome & Homepage Scroll Parity
- [x] Update `AdminNavButton.tsx` (`hidden md:inline-flex` inline bar) and `Header.tsx` (`md:gap-5 lg:gap-8` nav spacing, `.safe-top`, scrollable drawer `max-h-[calc(100dvh-4rem)] safe-bottom`).
- [x] Add `.touch-target` on `LanguageSwitcher.tsx` and `ThemeSwitcher.tsx`.
- [x] Update `VideoStoryHero.tsx` with `.hero-stage-shell`, `.type-hero-act1`, `.type-hero-act2`, and wrapping Act 3 pyramid rows (`<= 246 LOC`).
- [x] Update `BrandManifesto.tsx` so `metaLeft` and `metaRight` render inside bounded `hidden md:grid lg:contents` tracks + `metaDist` breakpoint cap *(Amended `2026-12-04`: `card1` & `card2` floating cards and `travelDist` removed per `ADR-0023` amendment)*.
- [x] Update `HighlightSlideStage.tsx` (`.type-page-display`, balanced stage padding/min-height) and `HighlightControls.tsx` (`grid-cols-2 lg:grid-cols-4`, `.touch-target`).
- **Verification Gate 2:** `npm run drift:check` + `npm run build:check` + `/` breakpoint inspection (`320px`, `375px`, `667×375`, `768px`, `1024px`, `1440px`).

### Phase 3: Product Scrollytelling, Commerce, Bespoke & Editorial Routes
- [x] Refactor `NoteStoryScrollytelling.tsx` to remove `!isDesktop` flattening (`staticMode = reducedMotion`), enable `h-[calc(var(--story-steps)*100dvh)]` + `sticky top-0 flex h-[100dvh] items-center pt-16 pb-3 sm:pt-20 lg:py-0`, compact wrapped `< lg` rail index, and universal `[data-story-step]` triggers.
- [x] Update `NoteStoryStage.tsx` (`.type-page-display`, `.story-stage-compact`).
- [x] Update `ProductDetailHeader.tsx` (`flex-wrap` breadcrumb, `.type-page-display`), `ProductNotesTable.tsx` (wrapping note rows), and `ProductDetailClient.tsx` (`.touch-target`, bounded fixed bottom toast `left-4 right-4 sm:left-auto sm:right-6 safe-bottom`).
- [x] Fix `CartItemList.tsx` (`min-w-0`, wrapping mobile action row, `sm:min-w-[90px]`, `.touch-target`) and `CartView.tsx` (`p-6 sm:p-12`).
- [x] Update `BespokeStepperHeader.tsx` (visible active step title `< 640px`) and `HarmonizationStep.tsx` (`md:grid-cols-3`).
- [x] Apply fluid `.type-*` classes to `HeroSection.tsx`, `CatalogHeroHeader.tsx`, `BespokeHeroHeader.tsx`, `JournalFeedClient.tsx`, and `JournalArticleClient.tsx` (`flex-wrap` breadcrumb).
- **Verification Gate 3:** `npm run drift:check` + `npm test` (`0` failures).

### Phase 4: Dialog Safety, `/admin/*` Polish & Final End-to-End Verification
- [x] Apply `max-h-[90dvh] overflow-y-auto` + `.touch-target` close controls across `ChangePasswordModal.tsx`, `VesselRenameModal.tsx`, `OneTimePasswordModal.tsx`, `DirectOrderModal.tsx`, `FragranceNoteModal.tsx`, and `UserFormModal.tsx`.
- [x] Update `src/app/admin/layout.tsx`, `AdminHeaderControls.tsx`, `AdminHeaderTabs.tsx`, and `ProductFormCoordinator.tsx` bottom sticky action bar.
- [x] Add optional `portalMenu?: boolean` with fixed positioning & `listboxRef.current` click-outside handling in `Select.tsx`; wire `portalMenu` + accessible `tabIndex={0}` `role="region"` table wrapper in `VariantManagerTable.tsx`, plus accessible scroll wrappers across `CatalogTable.tsx`, `JournalTable.tsx`, `UserDirectoryTable.tsx`, and `FragranceNoteTable.tsx`.
- [x] Update `docs/SESSION_STATE.md` and `CHANGELOG.md` after verification.
- **Final Verification Gate 4:**
  - `npm run drift:check` -> `✅ No drift detected` (`0` errors, all files `< 250 LOC`).
  - `npm test` -> `0` failures.
  - `npm run build:check` -> `0` errors.
  - Browser / viewport QA at `320×568`, `375×812`, `667×375` landscape, `768×1024`, `1024×768`, and `1440×900` in both Light Atelier & Dark Noir, EN & ID *(Pending `chrome_devtools` MCP connection / manual browser check)*.

---

## 3. Risks, Edge Cases & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **`VideoStoryHero.tsx` (`244` LOC) exceeding `250` LOC** | Keep height/typography overrides inside shared CSS classes in `src/app/globals.css` (`.hero-stage-shell`, `.type-hero-act*`) rather than adding multi-line responsive ternary logic inside TSX. |
| **Desynchronized CSS vs JS parallax bounds (`BrandManifesto`)** | Mirror `< 1024px` CSS `--manifesto-travel: 14px` in the rAF fallback (`window.innerWidth >= 1024 ? sectionHeight * 0.45 : 14`) so Chrome (`view-timeline`) and Safari match symmetrically. |
| **`Select.tsx` portal click dismissal before option selection** | Explicitly check `listboxRef.current?.contains(target)` inside `handleClickOutside` (`Select.tsx:58–62`) and close/reposition on window resize/table scroll. |
| **Header `sticky`/`fixed` overlapping `NoteStoryScrollytelling` top edge** | Reserve `pt-16 pb-3 sm:pt-20 lg:py-0` on the sticky scrollytelling viewport wrapper so `Header` never clips the top border of the sky card while scrolling. |


