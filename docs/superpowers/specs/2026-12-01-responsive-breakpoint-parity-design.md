# Specification: Cross-Breakpoint Responsive Parity & Desktop-Identical Mobile Scrollytelling

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0049](../../adr/0049-responsive-breakpoint-and-fluid-scale-architecture.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary & Locked Scope

This specification locks the cross-breakpoint responsive architecture under [ADR-0049](../../adr/0049-responsive-breakpoint-and-fluid-scale-architecture.md) across all public storefront routes (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/journal/[slug]`, `/cart`, `/login`, `/account`, `/reset-password`) and administrative backoffice routes (`/admin/*`).

### 1.1 Governing Mandates (`Checkpoint 2` Approved)
1. **Zero Feature Loss (Frontend & Backend):** Every interactive action, navigation path, parallax card, marginalia element, table column, inline control, and modal button available on desktop MUST remain accessible cleanly on mobile and tablet viewports without `hidden` feature truncation.
2. **Desktop-Identical Scrolling Experience on Mobile:** Sticky scroll-driven animations and scrollytelling sections ([VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx), [NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx), and [BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx)) remain pinned/animated identically across `320px–1360px+` (falling back to static markup solely when `prefers-reduced-motion: reduce` is enabled).
3. **`320px` Floor (`WCAG 1.4.10 Reflow`):** No route produces unintended horizontal document scrolling down to `320px` CSS width (`html, body { overflow-x: clip }`), while multi-column backoffice data tables scroll intentionally inside accessible containers (`tabIndex={0}`, `role="region"`).
4. **Invariants Preserved:** Strict `< 250 LOC` per TS/TSX file ([drift-check.ts](../../../scripts/drift-check.ts)), zero emojis, `ADR-0034`/`0035`/`0036` WCAG theme tokens, `ADR-0041` bilingual EN/ID fit, zero new dependencies, and desktop (`>= 1280px`) aesthetic parity.

### 1.2 Explicit Non-Goals
- Database schema, RLS, Server Actions, domain types (`src/types/*`), or dictionary copy rewrites.
- Morphing the 5 `/admin/*` semantic `<table>` components into stacked `< 600px` mobile cards (`Option 3`).
- Rewriting standard `.page-container` page grids into named CSS `@container` queries.

---

## 2. Breakpoint Matrix & Global CSS Foundation

### 2.1 Audited Viewport Matrix

| Breakpoint Tier | Width / Height Band | Primary Layout & Risk Profile | Required System Contract |
| :--- | :--- | :--- | :--- |
| **Compact Phone (`xs`)** | `320px – 374px` | Crowded top bars, fixed `min-w` action rows (`CartItemList`), long breadcrumb wrap, overflowing hero/product titles | Fluid `clamp()` scales down cleanly; wrap/stack action controls; coarse `>= 44px` hit zones |
| **Standard Phone (`mobile`)** | `375px – 639px` | Hidden desktop scrollytelling (`NoteStoryScrollytelling`), hidden parallax cards (`BrandManifesto`), missing Bespoke step name | Full sticky scrollytelling + bounded parallax cards + visible active Bespoke step title |
| **Small Tablet (`sm`)** | `640px – 767px` | Premature `sm:grid-cols-4` (`HighlightControls`) and `sm:grid-cols-3` (`HarmonizationStep`) squeezing text tracks | Shift 4-col thumbnail strip to `lg:grid-cols-4` (`2×2` `< lg`); shift 3-up presets to `md:grid-cols-3` |
| **Tablet (`md`)** | `768px – 1023px` | `BrandManifesto` floating card overlap on `max-w-3xl` quote; tight single-row `Header` links at `768px`; flattened Note Story | `< lg` bounded top/bottom manifesto flow strips + compact parallax; tightened `md:gap-5 lg:gap-8` header nav |
| **Desktop (`lg` – `2xl`)** | `1024px – 1536px+` | `.page-container` `max-width: 1360px` (`64px` horizontal edge gutters per `ADR-0004`) | Preserves calibrated desktop visual hierarchy verbatim |
| **Short Landscape Viewport** | `height <= 580px` | Unscrollable modals (`ChangePasswordModal`, `VesselRenameModal`, `OneTimePasswordModal`), vertical clipping inside `100dvh` sticky hero/story stages | Compact vertical margins/spacing inside `@media (max-height: 580px)` + `max-h-[90dvh] overflow-y-auto` on all dialogs |

### 2.2 Global Fluid Type, Touch Target & Safe-Area Contracts (`src/app/globals.css`, `src/app/layout.tsx`)

1. **Viewport Fit (`src/app/layout.tsx`):** Export Next.js `viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }` cleanly alongside existing `metadata` so notched iOS/Android webviews expose `env(safe-area-inset-*)`.
2. **Fluid Display Utilities (`src/app/globals.css`):** Define semantic CSS custom rules/utilities obeying WCAG 1.4.4 (`max <= 2.5 * min` so `200%` text zoom still scales cleanly):
   - `.type-hero-act1`: `font-size: clamp(2.25rem, 1.4rem + 4.2vw, 5.625rem)` (scales cleanly `~36px` at `320px` -> `90px`/`96px` at desktop, keeping `max / min <= 2.5`). Wait — verify ratio: `5.625 / 2.25 = 2.50` exact! (Matches desktop `~6rem` at `lg:text-8xl` visual stature cleanly while keeping `2.25rem` crisp at `320px`!)
   - `.type-hero-act2`: `font-size: clamp(2.75rem, 1.6rem + 5.2vw, 6.875rem)` (`44px` at `320px` -> `110px` max, `6.875 / 2.75 = 2.50` exact, cleanly below Act 2 desktop height bounds!).
   - `.type-page-display`: `font-size: clamp(2rem, 1.35rem + 3vw, 4.75rem)` (`32px` at `320px` -> `76px` max, `4.75 / 2 = 2.375 <= 2.50`) for [HeroSection.tsx](../../../src/components/catalog/HeroSection.tsx), [ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx), [NoteStoryStage.tsx](../../../src/components/product/NoteStoryStage.tsx), [JournalFeedClient.tsx](../../../src/components/journal/JournalFeedClient.tsx), [HighlightSlideStage.tsx](../../../src/components/home/HighlightSlideStage.tsx).
   - `.type-section-display`: `font-size: clamp(1.75rem, 1.25rem + 2.2vw, 3.75rem)` (`28px` at `320px` -> `60px` max, `3.75 / 1.75 = 2.14 <= 2.50`) for [CatalogHeroHeader.tsx](../../../src/components/catalog/CatalogHeroHeader.tsx), [BespokeHeroHeader.tsx](../../../src/components/bespoke/BespokeHeroHeader.tsx), [JournalArticleClient.tsx](../../../src/components/journal/JournalArticleClient.tsx).
   - Add `overflow-wrap: anywhere;` (`word-break` safe wrap without slicing short words needlessly) on display headings (`h1`, `h2`, `h3`) so unusually long single fragrance/note strings cannot push horizontally past `320px`.
3. **Coarse-Pointer Touch Target Rule (`@media (pointer: coarse)` in `src/app/globals.css`):**
   - Apply a `.touch-target` utility (expanded invisible hit box via `::after { content: ""; position: absolute; inset: -6px; }` on small `32px` pill/icon triggers like [LanguageSwitcher.tsx](../../../src/components/common/LanguageSwitcher.tsx), [ThemeSwitcher.tsx](../../../src/components/common/ThemeSwitcher.tsx), `HighlightControls` prev/next/pause, modal close buttons, and stepper `-`/`+`) only under `@media (pointer: coarse)` so mouse/desktop visual spacing remains crisp while finger taps get `>= 44×44px` (`WCAG 2.5.5`).
   - Add `.safe-top`, `.safe-bottom`, and `.safe-toast` padding utilities reading `env(safe-area-inset-*)` and apply `scroll-padding-top: 5.5rem` on `html` (`WCAG 2.4.11` so keyboard focus never scrolls under fixed/sticky headers).
4. **Short Landscape Height Guard (`@media (max-height: 580px)` in `src/app/globals.css`):**
   - Expose helper class rules used by [VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) and [NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx) to compress vertical top/bottom chrome spacing and clamp hero font sizes when vertical height drops below `580px` (while retaining sticky pinned scrolling!).

---

## 3. Storefront Layout & Scroll-Parity Contracts (Part 1: Chrome & Homepage)

### 3.1 Global Navigation ([Header.tsx](../../../src/components/common/Header.tsx), [AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx), [LanguageSwitcher.tsx](../../../src/components/common/LanguageSwitcher.tsx), [ThemeSwitcher.tsx](../../../src/components/common/ThemeSwitcher.tsx))
1. **Inline vs Drawer Feature Symmetry:**
   - [AdminNavButton.tsx](../../../src/components/common/AdminNavButton.tsx) updates its non-drawer inline badge (`line 91`) to include `hidden md:inline-flex`, matching [AccountNavButton.tsx](../../../src/components/common/AccountNavButton.tsx). Mobile (`< 768px`) admins retain 1-tap `Admin Backoffice` navigation cleanly inside the slide-down drawer (`isMobileDrawer`, already mounted in `Header.tsx:173`), eliminating `320px–375px` bar overflow with zero lost features.
2. **Tablet (`md`) & Mobile (`< sm`) Header Spacing (`Header.tsx`):**
   - Adjust desktop `<nav>` gap (`md:flex items-center md:gap-5 lg:gap-8`) so longer Indonesian nav strings (`Beranda`, `Katalog`, `Jurnal`, `Bespoke`) + wordmark + utility cluster never collide at `768px`.
   - Apply `.touch-target` (`relative`) to [LanguageSwitcher.tsx](../../../src/components/common/LanguageSwitcher.tsx) and [ThemeSwitcher.tsx](../../../src/components/common/ThemeSwitcher.tsx), add `overflow-y-auto max-h-[calc(100dvh-4rem)] safe-bottom` to the mobile drawer (`Header.tsx:153`) so all drawer actions remain reachable even on short landscape viewports, and apply `.safe-top` / `padding-inline` compatibility to the header bar (`<header>` `Header.tsx:33`).

### 3.2 Homepage Scrollytelling Hero ([VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx))
1. **Pinned `300vh` Choreography Preserved on All Viewports:**
   - Retain `h-[300vh]` container (`line 130`), `sticky top-0 h-[100dvh] w-full overflow-hidden` pinned stage (`line 132`), dual-video `HeroVideoCanvas`, scroll/pause bottom controls, and `col-start-1 row-start-1` Act transitions across all breakpoints—never unpinning hero on mobile.
2. **Narrow Portrait & Short Landscape Compression (`< 250 LOC` Preserved):**
   - Replace static display sizes on Acts 1–3 (`lines 149, 172, 195`) with `.type-hero-act1`, `.type-hero-act2`, and `.type-hero-act1 max-w-[16ch]` (`line 195`).
   - Add a `.hero-stage-shell` CSS helper class (defined in `globals.css` with `@media (max-height: 580px)` rules reducing `padding-top`, Act spacing, and Act 3 CTA margin + tightening `InteractiveHoverButton` height subtly on short screens) so keeping `VideoStoryHero.tsx` `< 250 LOC` (`currently 244 LOC`, targeting `<= 244 LOC`) requires zero JSX sprawl.
   - Ensure Act 3 pyramid rows (`line 198-204`) allow `flex-wrap justify-between gap-x-4 gap-y-0.5` so admin-edited note rows (`ADR-0047`, up to 48 chars) wrap cleanly at `320px` instead of colliding horizontally.

### 3.3 Brand Manifesto Kinetic Parallax ([BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx))
1. **Zero Hidden Elements Across Mobile & Tablet:**
   - Remove `hidden md:block` (`lines 130, 145`) from `card1Ref` (*Santalum Album*) & `card2Ref` (*Batch #01 / 72-Hour Aging*) and remove `hidden lg:block` (`lines 160, 167`) from `metaLeftRef` & `metaRightRef`. All 4 cards/badges + ambient watermark + orbital astrolabe + 3-line kinetic quote + scroll progress bar render and animate across every screen width (`320px` through `1360px+`).
2. **Collision-Free Responsive Positioning & Bounded Scroll Parallax (`globals.css` + `BrandManifesto.tsx`):**
   - Below `lg` (`< 1024px`), place `card1Ref` + `metaRightRef` inside an upper padded wrapper row (`grid grid-cols-[1fr_auto] items-start gap-3 mb-8 lg:contents`) and `card2Ref` + `metaLeftRef` inside a lower wrapper row (`grid grid-cols-[auto_1fr] items-end gap-3 mt-10 lg:contents`) inside the flow, while switching them cleanly at `lg:` back to `lg:absolute` corners (`lg:left-8 xl:left-14 lg:top-14`, etc.). Tighten desktop quote width to `lg:max-w-xl xl:max-w-2xl` so floating cards on `1024px–1279px` keep clear margin around quote text.
   - Bind scroll travel distance cleanly per breakpoint so bounded `< lg` parallax never drifts over the quote:
     - CSS `view-timeline` (`src/app/globals.css`): introduce `--manifesto-travel: 14px;` at `< 1024px` vs `@media (min-width: 1024px) { .manifesto-section { --manifesto-travel: 38vh; } }` inside `@keyframes manifesto-card-down` (`0 -> var(--manifesto-travel)`) / `up` (`0 -> calc(var(--manifesto-travel) * -1)`), plus `translate3d` horizontal counter-drift or compact `±14px` motion for `< lg`.
     - rAF fallback (`BrandManifesto.tsx:48`): set `const travelDist = window.innerWidth >= 1024 ? sectionHeight * 0.45 : 14;` (plus reset `--manifesto-meta` bounds proportionally). Keeps parallax motion active on mobile/tablet scroll with zero text overlap (`BrandManifesto.tsx` stays `<= 230` LOC).

### 3.4 Highlight Showcase ([HighlightSlideStage.tsx](../../../src/components/home/HighlightSlideStage.tsx), [HighlightControls.tsx](../../../src/components/home/HighlightControls.tsx))
1. [HighlightSlideStage.tsx](../../../src/components/home/HighlightSlideStage.tsx): Use `.type-page-display` on `h3` (`line 46`), refine narrative padding (`px-6 py-10 sm:px-10 sm:py-12 lg:px-14 xl:px-20`), and reduce mobile image box height to `min-h-[280px] sm:min-h-[340px] lg:min-h-full` so the slide fits comfortably inside mobile screens.
2. [HighlightControls.tsx](../../../src/components/home/HighlightControls.tsx): Switch chapter selector grid from `grid-cols-2 sm:grid-cols-4` to `grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5`, keeping all 4 chapters selectable without squishing titles at `640px`, and add `.touch-target` to pause/prev/next buttons.

---

## 4. Storefront Contracts (Part 2: Scrollytelling, Commerce, Bespoke & Editorial)

### 4.1 Product Note Scrollytelling Mobile Parity ([NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx), [NoteStoryStage.tsx](../../../src/components/product/NoteStoryStage.tsx))
1. **Desktop-Identical Pinned Scrollytelling on All Viewports:**
   - Remove JS viewport width branching (`isDesktop` state + `(min-width: 1024px)` listener on `lines 53–70`). Compute `const staticMode = reducedMotion;` ONLY so **SSR and client render identical DOM across every screen size (0px hydration CLS)** and phones/tablets receive the exact same sticky orbital sun/sky transitions (`NoteStorySky` + `getSkyPalette`) as desktop.
   - Scroll track (`line 187`): apply `h-[calc(var(--story-steps)*100dvh)]` universally (removing `lg:`).
   - Pinned stage (`line 190`): apply `sticky top-0 flex h-[100dvh] items-center pt-16 pb-3 sm:pt-20 sm:pb-4 lg:py-0` so sticky [Header.tsx](../../../src/components/common/Header.tsx) never occludes the upper panel border.
   - Observer step markers (`line 197`): change from `hidden h-screen w-px lg:block` to `block h-[100dvh] w-px` (`style={{ top: `${i * 100}dvh` }}`) so `IntersectionObserver` triggers active notes consistently on touch scroll.
2. **No-Clip Mobile & Tablet Inner Panel Grid (`renderPanel`, `renderRail`, `NoteStoryStage`):**
   - Outer panel (`line 157`): `h-[min(78dvh,640px)] sm:h-[82dvh] lg:h-[85vh] overflow-hidden rounded-2xl`.
   - Inner grid (`line 161`): `grid h-full min-h-[400px] grid-cols-1 grid-rows-[auto_1fr] lg:min-h-[520px] lg:grid-cols-12 lg:grid-rows-none`.
   - Rail (`lines 122–147`): below `lg`, format the note list as a compact wrapped row (`mt-4 flex flex-wrap gap-x-4 gap-y-1.5 lg:mt-8 lg:flex-col lg:gap-3`) with tighter padding (`px-5 pt-5 pb-2 sm:px-8 sm:pt-7 lg:col-span-4 lg:px-12 lg:py-10`) so a 5–6 note perfume never overflows `renderStage` below it.
   - Stage ([NoteStoryStage.tsx](../../../src/components/product/NoteStoryStage.tsx)): switch `h3` (`line 19`) to `.type-page-display leading-none`, apply `px-5 pb-16 sm:px-8 sm:pb-20 lg:col-span-8 lg:px-16 lg:pb-0` on the container (`line 163`), and add `.story-stage-compact` height media-query tightening (`max-height: 580px`) so sky silhouette + text fit cleanly on landscape phones.

### 4.2 Product Detail, Catalog, Cart & Journal
1. **[ProductDetailHeader.tsx](../../../src/components/product/ProductDetailHeader.tsx):** Add `flex-wrap` to breadcrumb `<nav>` (`line 19`); replace static `h1` size (`line 54`) with `.type-page-display`.
2. **[ProductNotesTable.tsx](../../../src/components/product/ProductNotesTable.tsx):** Update note row (`line 36`) to `flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1` (`text-right` -> `sm:text-right` on wide value strings if wrapped) so narrow `320px` displays remain clean.
3. **[ProductDetailClient.tsx](../../../src/components/product/ProductDetailClient.tsx):** Add `.touch-target` to stepper buttons (`lines 86, 98`); guard toast container (`line 145`) with `fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 safe-bottom z-50`.
4. **[CartItemList.tsx](../../../src/components/cart/CartItemList.tsx) & [CartView.tsx](../../../src/components/cart/CartView.tsx):**
   - `CartItemList`: add `min-w-0` on product metadata column (`lines 36, 53`); relax mobile action bar (`line 79`) to `flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap sm:justify-end sm:gap-6` and line total container (`line 104`) from fixed `min-w-[90px]` to `min-w-0 sm:min-w-[90px] text-right`, plus `.touch-target` on stepper/remove buttons.
   - `CartView`: tighten skeleton padding (`line 26`) to `p-6 sm:p-12`.
5. **Catalog & Journal Headers:** Apply `.type-page-display` on [HeroSection.tsx](../../../src/components/catalog/HeroSection.tsx) (`line 19`) and [JournalFeedClient.tsx](../../../src/components/journal/JournalFeedClient.tsx) (`line 34`); apply `.type-section-display` on [CatalogHeroHeader.tsx](../../../src/components/catalog/CatalogHeroHeader.tsx) (`line 19`), [BespokeHeroHeader.tsx](../../../src/components/bespoke/BespokeHeroHeader.tsx) (`line 24`), and [JournalArticleClient.tsx](../../../src/components/journal/JournalArticleClient.tsx) (`line 41`, adding `flex-wrap` to breadcrumb `line 28`).

### 4.3 Bespoke Configurator ([BespokeStepperHeader.tsx](../../../src/components/bespoke/BespokeStepperHeader.tsx), [HarmonizationStep.tsx](../../../src/components/bespoke/HarmonizationStep.tsx))
1. **[BespokeStepperHeader.tsx](../../../src/components/bespoke/BespokeStepperHeader.tsx):** Reveal active step label at mobile widths (`className={isActive ? 'inline truncate max-w-[11ch] sm:max-w-none' : 'hidden sm:inline'}`) with compact horizontal padding (`px-3 sm:px-6`) so `< 640px` buyers always see which stage (`Vessel`, `Notes`, `Harmony`, `Review`) they are in without wrapping onto 2 rows.
2. **[HarmonizationStep.tsx](../../../src/components/bespoke/HarmonizationStep.tsx):** Change preset grid (`line 49`) from `grid-cols-1 gap-3 sm:grid-cols-3` to `grid-cols-1 gap-3 md:grid-cols-3`, preventing overly skinny preset cards at `640px–767px`.

---

## 5. Modals & Backoffice `/admin/*` Contracts (Zero Feature Loss)

### 5.1 Dialog Viewport Safety & Touch Targets
- Upgrade all dialog scroll bounds to dynamic viewport height `max-h-[90dvh] overflow-y-auto`:
  - Already bounded (update `90vh` -> `90dvh`): [DirectOrderModal.tsx](../../../src/components/product/DirectOrderModal.tsx) (`line 80`), [FragranceNoteModal.tsx](../../../src/components/admin/notes/FragranceNoteModal.tsx) (`line 125`), [UserFormModal.tsx](../../../src/components/admin/users/UserFormModal.tsx) (`line 118`).
  - Newly bounded (fixes short-screen action cutoff): [ChangePasswordModal.tsx](../../../src/components/auth/ChangePasswordModal.tsx) (`line 38`), [VesselRenameModal.tsx](../../../src/components/admin/vessels/VesselRenameModal.tsx) (`line 93`), [OneTimePasswordModal.tsx](../../../src/components/admin/users/OneTimePasswordModal.tsx) (`line 51`).
- Apply `.touch-target` on modal close (`X`) buttons without expanding icon styling visually on desktop.

### 5.2 Admin Shell, Tabs & Sticky Form Footer
1. **[src/app/admin/layout.tsx](../../../src/app/admin/layout.tsx):** Allow header row (`line 18`) to wrap cleanly (`flex-wrap gap-3 px-4 py-3 sm:px-6 sm:py-4`) so `FGR BACKOFFICE` (`whitespace-nowrap shrink-0`) and `AdminHeaderControls` never clip at `320px`; align main container padding `px-4 sm:px-6 py-6 sm:py-8`.
2. **[AdminHeaderControls.tsx](../../../src/components/admin/AdminHeaderControls.tsx):** Add `.touch-target` to `LanguageSwitcher` / `ThemeSwitcher`; keep action buttons (`View Public Store`, `Change Password`, `Sign Out`) comfortably wrapped (`gap-2 sm:gap-3`).
3. **[AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx):** Retain all 6 visible navigation links simultaneously via tight responsive pill sizing (`px-3 py-1.5 sm:px-4 sm:py-2`) so every backend section stays 1-tap visible without scrolling offscreen.
4. **[ProductFormCoordinator.tsx](../../../src/components/admin/form/ProductFormCoordinator.tsx):** Update sticky bottom action bar (`line 211`) to `flex-wrap gap-3 p-3 sm:p-4 safe-bottom` keeping Save/Cancel buttons well proportioned down to `320px`.

### 5.3 Full-Column Scrollable Tables & Variant `<Select>` Clipping Guard
1. **Accessible Table Regions (All 5 Tables):** Wrap existing `overflow-x-auto` containers on [CatalogTable.tsx](../../../src/components/admin/CatalogTable.tsx), [JournalTable.tsx](../../../src/components/admin/journal/JournalTable.tsx), [UserDirectoryTable.tsx](../../../src/components/admin/users/UserDirectoryTable.tsx), [FragranceNoteTable.tsx](../../../src/components/admin/notes/FragranceNoteTable.tsx), and [VariantManagerTable.tsx](../../../src/components/admin/form/VariantManagerTable.tsx) with `tabIndex={0}` and `role="region"` + accessible aria-label (`aria-label` via table prop/existing i18n header context or static semantic label) so keyboard users and horizontal touch swipes traverse every desktop column cleanly (`0` hidden columns/buttons).
2. **Preventing Dropdown Clipping ([Select.tsx](../../../src/components/ui/Select.tsx) + [VariantManagerTable.tsx](../../../src/components/admin/form/VariantManagerTable.tsx)):**
   - Inside `<div className="overflow-x-auto">` (`VariantManagerTable.tsx:78`), CSS forces computed `overflow-y: auto`, which can clip `VariantManagerTable`'s `Select` listbox (`line 128`).
   - Add an optional `portalMenu?: boolean` prop to [Select.tsx](../../../src/components/ui/Select.tsx) (keeping `Select.tsx` strictly `< 240 LOC`, defaulting `false` so non-table callers stay untouched): when `portalMenu` is `true`, mount `<ul role="listbox">` in `document.body` via `createPortal`, positioned via `triggerRef.current.getBoundingClientRect()` (`position: fixed`, synchronized cleanly on open/scroll/resize), and extend `handleClickOutside` (`lines 58–62`) to ignore clicks inside `listboxRef.current` so portaled option selection completes before dismissal. Pass `portalMenu` from `VariantManagerTable.tsx:128`.

---

## 6. Failure Modes, Accessibility & Invariant Guardrails

| Failure Mode / Edge Case | Guard Condition & Expected Recovery Behavior |
| :--- | :--- |
| **`NoteStoryScrollytelling` hydration vs resize** | Removing desktop-assumed `isDesktop` state (`useState(true)`) guarantees identical SSR & initial mobile DOM (`staticMode = reducedMotion`); sticky orbital scrollytelling renders cleanly across all widths without post-hydration height jumps. |
| **Animated `<ul role="listbox">` scrolled horizontally offscreen inside `VariantManagerTable`** | Updating or closing `portalMenu` rect coordinates on horizontal/vertical scroll (`scroll` capture listener or resize/close on scroll) prevents detached floating dropdowns if user drags the table while menu is open. |
| **Coarse-pointer `.touch-target` overlap in tight header (`320px`)** | Keep `.touch-target::after` inset modest (`inset: -6px` on `h-8 w-8` = `44×44px`) and preserve `gap-2` (`8px`) on right utility buttons in `Header.tsx` & `AdminHeaderControls.tsx` so extended hit zones do not capture clicks from sibling controls. |
| **Long EN/ID campaign text in `VideoStoryHero` on `320px` or `667×375` landscape** | `overflow-wrap: anywhere` on fluid `.type-hero-act*` + `@media (max-height: 580px)` compact padding prevents bottom scroll/pause bar or dual CTA clipping while preserving all `maxLength` character caps (`ADR-0047`). |
| **`< 250 LOC` Drift Cap (`scripts/drift-check.ts`)** | `VideoStoryHero.tsx` (`244` LOC), `ProductFormCoordinator.tsx` (`237` LOC), `BrandManifesto.tsx` (`213` LOC), and `Select.tsx` (`193` LOC -> `~230` LOC) replace Tailwind class stacks cleanly with shared `globals.css` utilities and minimal JSX adjustments so zero files exceed `250` LOC. |

---

## 7. Verification & Acceptance Criteria

Implementation is complete ONLY when all gates pass cleanly after final edits:

1. **Automated Verification Gates (`AGENTS.md` Mandatory):**
   - `npm run drift:check` -> `✅ No drift detected` (`< 250 LOC`, zero emojis across all touched files).
   - `npm test` -> `0` failures.
   - `npm run build:check` -> `0` TypeScript / Next.js compilation errors.
2. **Cross-Breakpoint Functional & Visual QA (Light & Dark Themes, `EN` & `ID`):**
   - **`320×568` & `375×812` Portrait Mobile:** `0px` horizontal document overflow (`scrollWidth <= innerWidth`), uncluttered `Header` with drawer navigation, pinned `VideoStoryHero` Acts 1–3 clear of top/bottom chrome, all 4 parallax elements in `BrandManifesto` non-overlapping, pinned scrolling `NoteStoryScrollytelling` active across all product notes, unclipped `CartItemList` stepper/subtotal row, visible active Bespoke step title, scrollable dialogs, and usable `/admin/*` header + tabs + accessible horizontal table scroll.
   - **`640×960` (`sm`) & `768×1024` (`md`) Tablet:** Clean `2×2` `HighlightControls` thumbnails, uncrowded `Header` (`EN`/`ID`), non-overlapping `BrandManifesto` bounded parallax, clean `md:grid-cols-3` `HarmonizationStep`.
   - **`667×375` & `844×390` Landscape Phone (`max-height: 580px`):** `VideoStoryHero` and `NoteStoryScrollytelling` remain pinned scrollytelling stages with readable copy & reachable buttons; all modals scroll cleanly via `max-h-[90dvh]`.
   - **`1280×800` & `1440×900` Desktop:** Zero unintended regression vs existing desktop atelier visual layout and `.page-container` (`1360px`) frame; WCAG `200%` browser text zoom keeps display headings readable without horizontal overflow.




