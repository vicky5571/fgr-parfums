# ADR-0049: Hybrid Fluid Scale, CSS-Driven Responsive Breakpoints & Touch Adaptation

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 Selected)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0004, ADR-0009, ADR-0012, ADR-0015, ADR-0019, ADR-0023, ADR-0025, ADR-0033, ADR-0034, ADR-0035, ADR-0036, ADR-0041, ADR-0047, ADR-0048

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Under `ADR-0004`, FGR Parfums established the `.page-container` fluid-edge canvas (`max-width: 1360px`, breakpoint gutters `24px -> sm: 40px -> lg: 64px` in `src/app/globals.css`). Over subsequent feature releases (`ADR-0009`–`ADR-0047`), individual pages and controls relied on discrete Tailwind utility jumps (`text-5xl sm:text-7xl lg:text-8xl`), fixed dynamic heights (`h-[100dvh] overflow-hidden`), desktop-default React media state (`useState(true)`), and single-row flex headers calibrated primarily on desktop screens.

A cross-breakpoint audit (`320px–375px` small phones, `640px` `sm`, `768px–1023px` `md` tablets, `1024px+` desktop, and short-height landscape mobile viewports) reveals five concrete layout, usability, and operational issues impacting buyer conversion and staff workflows:

1. **Navigation & Action Row Crowding (`< 640px` and `768px–1023px`):**
   - In [src/components/common/Header.tsx](../../src/components/common/Header.tsx), while [AccountNavButton.tsx](../../src/components/common/AccountNavButton.tsx) hides its inline pill below `768px` (`hidden md:inline-flex`), [AdminNavButton.tsx](../../src/components/common/AdminNavButton.tsx) renders an inline `ADMIN ↗` pill at all viewport widths alongside the brand wordmark, [LanguageSwitcher.tsx](../../src/components/common/LanguageSwitcher.tsx) (`32px` height), [ThemeSwitcher.tsx](../../src/components/common/ThemeSwitcher.tsx) (`32×32px`), Cart (`44×44px`), and Menu toggle—crowding narrow `< 375px` viewports and leaving coarse-pointer switchers below `44×44px`. At `768px` (`md`), all four links (`gap-8`), especially longer Indonesian labels (`ADR-0041`), share tight single-row horizontal space with the full utility cluster.
   - In [src/components/cart/CartItemList.tsx](../../src/components/cart/CartItemList.tsx), the mobile action row (`flex items-center justify-between gap-6`) places quantity stepper + `min-w-[90px]` subtotal + remove button inside a `224px` usable inner width at `320px`, causing horizontal overflow/clipping.
2. **Short/Narrow Viewport Hero Clipping (`VideoStoryHero.tsx`) & Discrete Font Steps:**
   - [src/components/home/VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx) (`244` LOC) pins three editable bilingual acts (`ADR-0047`, titles up to 65 chars) inside `sticky top-0 h-[100dvh] w-full overflow-hidden` (`pt-20`), using `text-5xl`/`text-6xl` base display sizes and stacked pyramid/dual-CTA content that risk vertical clipping on `320px` width or landscape phones (`~375–430px` height).
   - Several secondary route titles ([HeroSection.tsx](../../src/components/catalog/HeroSection.tsx), [ProductDetailHeader.tsx](../../src/components/product/ProductDetailHeader.tsx), [NoteStoryStage.tsx](../../src/components/product/NoteStoryStage.tsx), [JournalFeedClient.tsx](../../src/components/journal/JournalFeedClient.tsx), [HighlightSlideStage.tsx](../../src/components/home/HighlightSlideStage.tsx)) jump directly from large `text-5xl` base styles without smooth `clamp()` bounds, alongside [ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx) placing `fixed bottom-6 right-6` toast notifications without a left-edge gutter guard on `320px`.
3. **Tablet (`md`: `768px–1023px`) & Mobile (`< 768px`) Spatial Collisions & Feature Parity Gaps:**
   - [src/components/home/BrandManifesto.tsx](../../src/components/home/BrandManifesto.tsx) hides floating artifact cards (`hidden md:block`) below `768px` and hides both boutique coordinate badges (`hidden lg:block`) below `1024px`—stripping mobile/tablet users of foreground scroll parallax artifacts—while at `768px–1023px` (`md`) those floating cards crowd/overlap the centered `max-w-3xl` blockquote.
   - [src/components/home/HighlightControls.tsx](../../src/components/home/HighlightControls.tsx) switches directly from 2 to 4 columns at `640px` (`sm:grid-cols-4`), squeezing a `56×56px` thumbnail beside truncated titles into narrow `< 60px` text tracks.
   - [src/components/bespoke/HarmonizationStep.tsx](../../src/components/bespoke/HarmonizationStep.tsx) uses `sm:grid-cols-3` inside a single column on `< lg`, while [BespokeStepperHeader.tsx](../../src/components/bespoke/BespokeStepperHeader.tsx) hides step titles completely below `640px` (`hidden sm:inline`), obscuring active step labels on mobile.
4. **Missing Scroll Scrollytelling Parity & Hydration CLS on `< 1024px` (`NoteStoryScrollytelling.tsx`):**
   - [src/components/product/NoteStoryScrollytelling.tsx](../../src/components/product/NoteStoryScrollytelling.tsx) initializes `useState(true)` for `isDesktop` and switches `staticMode = reducedMotion || !isDesktop` below `1024px`, flattening the sticky orbital sun/sky scrollytelling (`NoteStorySky`) into static stacked cards on phones and tablets while creating an initial SSR-to-mobile height shift (CLS).
5. **Backoffice `/admin/*` Mobile Framing & Unconstrained Dialog Heights:**
   - [src/app/admin/layout.tsx](../../src/app/admin/layout.tsx), [AdminHeaderControls.tsx](../../src/components/admin/AdminHeaderControls.tsx), and [AdminHeaderTabs.tsx](../../src/components/admin/AdminHeaderTabs.tsx) wrap controls and tabs awkwardly on `< 768px`, while wide operational tables (`CatalogTable.tsx`, `JournalTable.tsx`, `UserDirectoryTable.tsx`, `FragranceNoteTable.tsx`, `VariantManagerTable.tsx`) sit between `163–209` LOC (close to the strict `< 250` LOC invariant). Additionally, several dialogs (`ChangePasswordModal.tsx`, `VesselRenameModal.tsx`, `OneTimePasswordModal.tsx`) omit `max-h-[90dvh] overflow-y-auto` bounds, risking clipped buttons on short mobile screens.

### Architectural & Operational Constraints
- **Zero File-Budget Drift (`scripts/drift-check.ts`):** Every TS/TSX file—especially `VideoStoryHero.tsx` (`244` LOC), `BespokeCoordinator.tsx` (`239` LOC), `ProductFormCoordinator.tsx` (`237` LOC), `HeroEditorClient.tsx` (`230` LOC), `BrandManifesto.tsx` (`213` LOC), and `FragranceNoteTable.tsx` (`209` LOC)—MUST remain `< 250` LOC with zero emojis.
- **No Heavy UI/Animation Dependencies & WCAG Compliance:** Preserve zero-dep CSS/native architecture (`ADR-0023`), WCAG `4.5:1` / `3.0:1` theme contrast tokens (`ADR-0034`/`0035`/`0036`), and WCAG 1.4.4 200% zoom support (`max <= 2.5 * min` in `clamp()` display rules).
- **Pre-Render / Caching Integrity:** Avoid layout shifts between Next.js `cacheComponents: true` SSR output and client mount on responsive splits.

---

## 2. Options Considered

### Option 1 (Chosen): Hybrid Semantic Fluid Scale + Targeted Breakpoint & CSS Responsive Refactors
- **Shared CSS Fluid Type & Touch Tokens (`src/app/globals.css`):** Introduce reusable semantic fluid display classes/tokens (`clamp()` combining `rem + vw` capped at `max <= 2.5 * min` per WCAG 1.4.4 zoom rules), safe-area edge helpers (`env(safe-area-inset-*)`), and `@media (pointer: coarse)` extended hit targets (`>= 44×44px` via pseudo-element or min-size guards on header utility buttons without altering visual icon proportion).
- **Zero-CLS Mobile Scroll Parity & Feature Preservation:**
  - Preserve **full sticky scrollytelling scrolling on all viewport sizes** (`VideoStoryHero.tsx` `300vh` 3-act pinned stage, `NoteStoryScrollytelling.tsx` sticky sun-arc/palette progression with `[data-story-step]` active across `320px–1360px+`, eliminating the `!isDesktop` flattening branch so static layout only applies under `prefers-reduced-motion`, removing hydration CLS at the source).
  - Keep **all foreground parallax elements** in `BrandManifesto.tsx` (`card1`, `card2`, `metaLeft`, `metaRight`, watermark, astrolabe rings, 3-line kinetic illumination) rendered with scroll motion across every breakpoint—arranged into collision-free top/bottom parallax zones below `lg` and wide corner zones at `lg+` so nothing gets hidden or overlaps text.
  - Retain 100% of navigation, account/admin quick-access, modal actions (`max-h-[90dvh] overflow-y-auto` added across all dialogs), Cart actions (`CartItemList.tsx`), `ProductDetailClient.tsx` toasts, `HighlightControls.tsx` thumbnails, and `BespokeStepperHeader.tsx` step labels.
- **Pragmatic Admin Mobile Support (Zero Column/Action Loss):** Refine `AdminLayout`, `AdminHeaderControls.tsx`, and `AdminHeaderTabs.tsx` so every admin button and tab stays accessible on phones/tablets without overflowing, and keep every column and action button rendered inside native semantic `<table>` elements wrapped in keyboard-accessible (`tabIndex={0}`, `role="region"`) `overflow-x-auto` containers (with dropdown clipping protection inside `VariantManagerTable.tsx`).
- **Pros:** Addresses both root architectural causes (fluid scaling, CLS, touch sizing, safe-area alignment) and every storefront layout bug; preserves existing `< 250 LOC` file splits and high-velocity desktop aesthetic without inflating admin table complexity.
- **Cons / Risks:** Requires multi-breakpoint visual verification (`320px`, `375px`, `640px`, `768px`, `1024px`, `1280px+`, plus short landscape phones) so `clamp()` curves match desktop hero stature cleanly; mobile admin backoffice workflows still use horizontal scrolling on wide tables.

### Option 2: Surgical Hotspot-Only Fixes (Conservative Quick Patch)
- Patch isolated Tailwind classes at known breakage points (`CartItemList` gap/wrap, hiding `AdminNavButton` inline on `< md`, moving `BrandManifesto` cards to `xl:block`, bumping `HighlightControls` to `lg:grid-cols-4`, shrinking base hero `text-4xl`), leaving JS `isDesktop` CLS, CSS `clamp()` scale, coarse touch hit-areas, safe-area padding, and admin headers untouched.
- **Pros:** Smallest diff, fastest implementation, lowest blast radius on desktop visual ratios.
- **Cons / Risks:** Fails to address SSR-to-mobile hydration layout shifts on product pages, retains rigid discrete type jumps on admin-editable hero headlines (`ADR-0047`), and omits coarse-pointer `44px` usability improvements.

### Option 3: Container-Query Component & Admin Card-Table Overhaul (Comprehensive)
- Everything in Option 1, *plus* converting all storefront grid components to named CSS `@container` queries and refactoring all 5 admin data tables (`CatalogTable.tsx`, `JournalTable.tsx`, `UserDirectoryTable.tsx`, `FragranceNoteTable.tsx`, `VariantManagerTable.tsx` — `893` LOC combined) into responsive stacked mobile cards `< 600px`.
- **Pros:** Maximizes smartphone comfort across backoffice CRUD tables without side-scrolling and decouples card grids from viewport widths.
- **Cons / Risks:** High refactor surface (`< 250 LOC` limits already tight at `209` LOC in `FragranceNoteTable.tsx` and `184` LOC in `UserDirectoryTable.tsx`, forcing subcomponent extractions or fragile EN/ID `::before` pseudo-element tables) on low-frequency phone admin workflows; unnecessary `@container` rewrite across full-width `.page-container` page sections.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Hybrid Fluid Scale + Targeted CSS Refactors **(Chosen)** | Option 2: Surgical Hotspot-Only Patches | Option 3: Container-Query + Admin Card-Table Overhaul |
| :--- | :--- | :--- | :--- |
| **Business & Operational Impact** | **High** — Covers 100% of revenue-driving buyer flows (`320px–1360px+` + landscape) cleanly with practical admin header/scroll upgrades | Moderate — Fixes worst storefront glitches, leaves mobile polish uneven | Highest backoffice mobile comfort, disproportionate ROI vs desktop-heavy admin workflows |
| **Engineering Cost & `< 250 LOC` Safety** | **Balanced** — Shared tokens in `globals.css` shrink utility clutter and keep `230–244` LOC coordinators compliant | **Lowest** | **Highest risk/cost** — Requires splitting 5 admin tables (`163–209` LOC) & duplicating desktop/mobile row structures or fragile pseudo-labels |
| **Core Web Vitals, Accessibility & Parity** | **Strong** — Eliminates `< 1024px` scrollytelling CLS, satisfies WCAG 1.4.4 (`<= 2.5x` `clamp`) & 2.5.5 (`44px` touch targets), respects notch insets | Weak on hydration CLS, zoom/fluid scale, and coarse touch targets | Strong technically, high QA permutation count across 30+ components |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Hybrid Semantic Fluid Scale + Targeted Breakpoint & CSS Responsive Refactors**.

1. **Fluid Typography Scale & Touch/Safe-Area Foundations (`src/app/globals.css`, `src/app/layout.tsx`):**
   - Define semantic display typography tokens/utilities using `clamp(minRem, baseRem + fluidVw, maxRem)` anchored to the `>= 1024px`–`1360px` desktop scale while constraining every curve to `max <= 2.5 * min` (preserving 200% browser zoom compliance per WCAG 1.4.4).
   - Provide a coarse-pointer hit-target rule (`@media (pointer: coarse)`) ensuring compact header/stepper controls expand hit zones cleanly to `>= 44×44px` via pseudo-element or block sizing without enlarging icon silhouettes awkwardly or colliding horizontally.
   - Standardize viewport/safe-area inset tokens (`env(safe-area-inset-*)`) for fixed bars (`Header`, mobile drawers, bottom toasts, sticky admin footer actions) cleanly alongside `ADR-0004` `.page-container` gutters.
2. **Storefront Full-Feature & Desktop-Parity Scrolling Normalization:**
   - **Header (`Header.tsx`, `AdminNavButton.tsx`):** Move inline `AdminNavButton` badge to `hidden md:inline-flex` (matching `AccountNavButton`) while preserving 1-tap `Admin Backoffice` navigation inside the mobile drawer (`isMobileDrawer`) so `320px` bars stay uncluttered with zero lost features; tune `md` (`768px–1023px`) navigation gap/padding for bilingual `EN`/`ID` label variance.
   - **Homepage Scroll & Feature Parity (`VideoStoryHero.tsx`, `BrandManifesto.tsx`, `HighlightSlideStage.tsx`, `HighlightControls.tsx`):** Preserve sticky `100dvh` 3-act scrollytelling across **all viewports including portrait and short landscape phones** via fluid `clamp()` scaling and compact height media queries (never flattening `VideoStoryHero` into unpinned blocks); keep **all foreground parallax artifacts (`card1`, `card2`, `metaLeft`, `metaRight`)** active across mobile, tablet, and desktop via bounded `< lg` flow-parallax tracks and collision-free `lg+` outer corner offsets; decouple `HighlightControls` 4-column thumbnail grid above compact `< lg` widths.
   - **Commerce & Product Scrollytelling Parity (`/catalog`, `/products/[slug]`, `/cart`, `/bespoke`, `/journal`):**
     - Enable sticky `100dvh` sky/sun-arc scrollytelling across **all viewports (`320px–1360px+`)** in `NoteStoryScrollytelling.tsx` (removing `!isDesktop` flattening so mobile scrolls identically to desktop, keeping static stacked panels solely for `prefers-reduced-motion`, eliminating `< 1024px` hydration CLS).
     - Reflow `CartItemList.tsx` mobile action row (`min-w-0`, tighter spacing/wrapping) and constrain `ProductDetailClient.tsx` toast positioning (`left-4 sm:left-auto`) cleanly down to narrow phone widths.
     - Keep active step titles visible cleanly on mobile inside `BespokeStepperHeader.tsx` and balance `HarmonizationStep.tsx` preset columns at `md:grid-cols-3`.
3. **Admin Header, Tabs, Modals & Full-Feature Tables (`/admin/*`):**
   - Refine `AdminLayout`, `AdminHeaderControls.tsx`, and `AdminHeaderTabs.tsx` so zero tabs or utility buttons vanish or clip awkwardly on `< 768px` (adding explicit `max-h-[90dvh] overflow-y-auto` scroll safety across `ChangePasswordModal.tsx`, `VesselRenameModal.tsx`, and `OneTimePasswordModal.tsx`).
   - Keep **100% of table columns and action buttons** rendered inside native semantic `<table>` elements wrapped in keyboard-accessible (`tabIndex={0}`, `role="region"`) `overflow-x-auto` containers across all 5 admin tables (`163–209` LOC), protecting inline `<Select>` menus (`VariantManagerTable.tsx`) from horizontal-scroll clipping while staying `< 250 LOC`.
4. **Granular Scope Governance (`Checkpoint 2` Companion Spec):**
   - Exact width floor (`320px`), compact landscape typography scaling rules, `< lg` parallax travel caps, `< lg` scrollytelling rail layout, and admin scroll wrappers are locked in the companion Specification at **Checkpoint 2**.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Delivers true feature and scrolling parity across mobile, tablet, and desktop (`VideoStoryHero`, `BrandManifesto` artifact parallax, `NoteStoryScrollytelling` orbital sky, `/bespoke`, `/cart`, `/admin/*` tables & modals) with zero hidden frontend/backend functionality.
- Eliminates `< 1024px` scrollytelling SSR-to-client CLS while keeping `VideoStoryHero.tsx` (`244` LOC), `BespokeCoordinator.tsx` (`239` LOC), `ProductFormCoordinator.tsx` (`237` LOC), `HeroEditorClient.tsx` (`230` LOC), and all admin tables (`163–209` LOC) strictly `< 250` LOC without third-party dependencies.

### Accepted Negative Consequences / Technical Debt
- **Horizontal Table Scrolling on Smartphones:** Retaining full semantic `<table>` columns (`CatalogTable`, `JournalTable`, `UserDirectoryTable`, `FragranceNoteTable`, `VariantManagerTable`) guarantees zero hidden backend features and respects `< 250 LOC` limits, meaning narrow smartphone admins scroll horizontally across wide tables rather than viewing vertical cards.
- **Selective Grid Responsive Syntax:** Core route sections continue using Tailwind responsive grids (`sm:`/`lg:`/`xl:`) rather than named `@container` queries, assuming full-width `.page-container` / `max-w-7xl` parent geometry; future embeddable sidebar widgets will require explicit container-query wrappers.



