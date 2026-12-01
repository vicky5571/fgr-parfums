# ADR-0050: Restored Mobile Brand Masthead & Persistent Floating Bottom Navigation Dock

- **Status:** Accepted (`Checkpoint 1` Approved — Option B1 Selected)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0003, ADR-0007, ADR-0014, ADR-0015, ADR-0018, ADR-0019, ADR-0025, ADR-0034, ADR-0041, ADR-0045, ADR-0048, ADR-0049

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Following implementation of `ADR-0049` (responsive breakpoints and fluid scale) and visual storefront testing on mobile (`< 768px`), primary storefront route switching (`/`, `/catalog`, `/journal`, `/bespoke`) exposed two competing UX failures:

1. **Hamburger-Only Route Discoverability Risk:** Placing `Home`, `Catalog`, `Journal`, and `Bespoke` exclusively inside the top-right expandable hamburger menu (`≡`) adds interaction friction between discovery routes and risks visitors missing `/catalog`, `/journal`, or `/bespoke` altogether if they never expand the menu—while keeping the expandable drawer remains strategically desirable for future-proof utility growth (`EN/ID` switcher, `Account`, `Admin Backoffice`, `Shopping Bag` summary, and full labeled text links).
2. **Single-Row Top Bar Crowding (`MobileIconNav.tsx` Experiment):** Moving the four navigation links into the `< 768px` top row as unlabeled icon buttons (`MobileIconNav.tsx`, currently experimental in the workspace alongside `sr-only md:not-sr-only` on the brand wordmark) packs 8 interactive elements into one horizontal row (`[Logo] [4 Nav Icons] [Theme] [Bag] [≡]`), hides the house identity (`"FGR PARFUMS"`), drops route text labels, and leaves cramped horizontal breathing room on `320px–375px` viewports.

After evaluating interactive mobile prototypes (`Options A, B, and C`), the user selected **Option B (Restored Clean Brand Masthead at Top + Floating Bottom Navigation Pill Dock `< 768px`)**. However, introducing a persistent `position: fixed; bottom` surface across `FGR Parfums` raises concrete architectural challenges verified in the live codebase:
- **CSS Containing-Block Trap ([Header.tsx:37](../../src/components/common/Header.tsx#L37)):** `<header>` applies `backdrop-blur-md`; in CSS, `backdrop-filter` establishes a containing block for `position: fixed` descendants, trapping any nested bottom dock inside the top navbar unless rendered as a sibling element outside `<header>`.
- **`100dvh` Pinned Stage & Fixed Overlay Collisions:**
  - [VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx) (`244` LOC—within `6` lines of the strict `< 250 LOC` limit) pins its `.hero-footer-bar` (`Scroll to continue ↓` & `Play/Pause Video`) inside `.hero-stage-shell` at the bottom of `100dvh`.
  - [NoteStoryScrollytelling.tsx](../../src/components/product/NoteStoryScrollytelling.tsx) (`197` LOC) pins its full-height twilight sky canvas (`NoteStorySky.tsx`) at `100dvh` (`pb-3 sm:pb-4`).
  - [ProductDetailClient.tsx:145](../../src/components/product/ProductDetailClient.tsx#L145) renders a `fixed bottom-4 left-4 right-4 ... z-50 safe-bottom` `"Added to Bag"` toast that directly intersects a bottom dock.
  - Storefront routes such as `/cart` (`CartSummaryCard` WhatsApp CTA), `/bespoke` (`ReviewStep` CTA), `/products/[slug]`, `/login`, `/account`, and `/reset-password` omit large bottom padding above `<SiteFooter />`.
- **Short Landscape & Android Virtual Keyboard Compression ([globals.css:232-275](../../src/app/globals.css#L232-L275)):** On short landscape phones (`<= 500px` height) or when an Android software keyboard shrinks `100dvh` during form entry (`/cart`, `/login`, `/bespoke`), stacking a top masthead (~`56px`) and fixed bottom dock (~`68px`) leaves insufficient center height or floats the dock directly above the keyboard over active inputs.

---

## 2. Options Considered

With UX direction **Option B** locked, three architectural execution strategies were evaluated and prototyped (`Checkpoint 1`):

### Option B1 (Chosen): Persistent Portrait Dock as `<Header />` Sibling + Auto-Suppression on Drawer Open & Short Landscape (`max-height: 500px`)
- **Mount & Containing-Block Safety:** Render `<MobileBottomDock />` (`md:hidden`) in a React Fragment **beside** `<header>` (never inside `<header>`) inside [Header.tsx](../../src/components/common/Header.tsx). This mounts the dock across all `10` storefront routes with **zero** page-file edits while excluding `/admin/*` ([AdminLayout](../../src/app/admin/layout.tsx)) completely.
- **Lifecycle Suppression:** Unmount/hide the dock while `mobileMenuOpen === true` (preventing double navigation competition against drawer items), and hide via CSS `@media (max-height: 500px) and (max-width: 767px)` so short landscape screens and Android soft-keyboard shrink states retain full usable vertical canvas (with the `≡` drawer as seamless backup).
- **Centralized Clearance & Tight `< 250 LOC` Compliance:** Add mobile bottom clearance in CSS via `.hero-stage-shell` inside [src/app/globals.css](../../src/app/globals.css) (keeping `VideoStoryHero.tsx` untouched at `244` LOC), inside [SiteFooter.tsx](../../src/components/common/SiteFooter.tsx) (`22` LOC) for all storefront route bottoms, inside [NoteStoryScrollytelling.tsx](../../src/components/product/NoteStoryScrollytelling.tsx), and raise [ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx) toast (`bottom-24 md:bottom-6`).
- **Pros:** Zero scroll listeners (`ADR-0018` amendment alignment), zero route-page churn, zero `VideoStoryHero.tsx` LOC risk, clean drawer & keyboard ergonomics.
- **Cons / Risks:** Dock stays anchored on normal portrait downward reading (~`68px` height), and landscape smartphone users access routes via top `≡` menu instead of a bottom dock.

### Option B2: Scroll-Direction Auto-Hide Dock (`rAF` Scroll Listener)
- Track vertical scroll direction across `window.scroll` on `< 768px`, hiding the floating pill during downward scroll and revealing it on upward scroll or at `y = 0`.
- **Pros:** Reclaims ~`68px` vertical reading space while scrolling down long `/journal/[slug]` articles or `/catalog` grids.
- **Cons / Risks:** Re-introduces a global scroll listener on all storefront routes, risks jitter during iOS inertial bounce or scrollytelling sections, hides primary navigation when users first reach the bottom of long pages unless they scroll slightly upward, and still crowds landscape screens before first downward scroll.

### Option B3: Always-Visible Dock Everywhere (`< 768px`) + Per-Page `<main>` Padding
- Keep the dock pinned identically below `768px` regardless of viewport height, keyboard state, or drawer visibility, adjusting `<main>` bottom padding manually in each storefront `page.tsx`.
- **Pros:** Single unconditional CSS visibility rule.
- **Cons / Risks:** Top header + bottom dock double-squeeze short landscape phones (~`120–124px` chrome), dock rises directly over form inputs on Android when the virtual keyboard opens on `/cart` or `/login`, visually competes with opened `≡` drawer items, and touches `10` route files unnecessarily instead of centralizing footer clearance.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option B1: Persistent Portrait Sibling + Auto-Suppress Landscape/Drawer **(Chosen)** | Option B2: Scroll-Direction Auto-Hide | Option B3: Always Visible + Per-Page Padding |
| :--- | :--- | :--- | :--- |
| **Business & Thumb UX** | **Highest** — Instant 1-tap thumb switch on all portrait screens, clean `≡` backup in landscape/drawer | Good reading clearance, inconsistent dock availability at page bottom | High portrait accessibility, broken ergonomics in landscape & Android keyboard |
| **Engineering Cost & `< 250 LOC` Compliance** | **Cleanest** — Zero scroll listeners; centralizes bottom clearance in `globals.css` + `SiteFooter` (`22` LOC) + keeps `VideoStoryHero.tsx` (`244` LOC) untouched | Higher JS listener complexity + coupling to drawer/focus | Touches `10` route files unnecessarily |
| **Runtime Stability & Layer Safety** | **Optimal** — Fragment sibling bypasses `<header>` `backdrop-blur` trap; `z-30` dock cleanly above `z-20` page sections & unmounted when `≡` drawer opens (`< z-50` modals) | Potential scroll/inertial jitter | Collides with drawer, modals/toasts, and Android virtual keyboard |

---

## 4. Decision & Architectural Contracts

We adopt **Option B1: Restored Mobile Brand Masthead + Persistent Portrait Floating Bottom Dock (Auto-Suppressed on Drawer Open & Short Landscape `max-height: 500px`)**.

1. **Restored Calm Top Masthead ([Header.tsx](../../src/components/common/Header.tsx)):**
   - Restore `"FGR PARFUMS"` brand wordmark visibility on all `< 768px` screens cleanly beside the house logo mark (`320px+`), removing top-bar `MobileIconNav` crowding so `< md` shows only `[Logo] FGR PARFUMS ... [Theme] [Bag] [≡]`.
   - Keep `LanguageSwitcher` (`EN`/`ID`), full labeled text links (`Home`, `Catalog`, `Journal`, `Bespoke`), `AccountNavButton`, `AdminNavButton`, `Shopping Bag` summary, and optional `Back to Catalog` inside the expandable `≡` drawer (`< md`). Desktop navigation (`>= 768px`) remains completely unchanged.
2. **Sibling Floating Bottom Dock Component (`src/components/common/<DockComponent>.tsx`):**
   - Replace/migrate the temporary `78`-LOC `MobileIconNav.tsx` into a dedicated `md:hidden` floating pill dock rendered inside a React Fragment **sibling** outside `<header>` inside `Header.tsx` (avoiding `<header>`'s `backdrop-blur-md` containing-block trap and excluding `/admin/*` automatically).
   - Unmount/hide cleanly when `mobileMenuOpen === true`, AND apply CSS suppression `@media (max-height: 500px) and (max-width: 767px) { display: none; }` so short landscape screens and Android soft-keyboard shrink states keep unobstructed height while `≡` handles navigation.
   - Use restrained Atelier floating pill chrome (`rounded-2xl`, frosted `var(--surface)` / `var(--bg)`, `--line` hairline border, `safe-bottom` clearance token, active route `--gold-strong` on `--gold-soft`, crisp `lucide`-equivalent inline SVGs + concise uppercase `font-mono` labels, zero emojis, `< 120 LOC`).
3. **Zero-Listener Centralized Bottom Clearance (`< 768px`):**
   - **Homepage Hero (`VideoStoryHero.tsx` `244` LOC untouched):** Update `.hero-stage-shell` in [src/app/globals.css](../../src/app/globals.css) to reserve clearance above the dock on `< 768px` portrait while returning to compact clearance on `@media (max-height: 580px)` / `@media (max-height: 500px)` and `>= 768px`.
   - **Product Scrollytelling ([NoteStoryScrollytelling.tsx](../../src/components/product/NoteStoryScrollytelling.tsx)):** Reserve dock clearance at `< 768px` portrait bottom padding so `NoteStorySky` waves and stage copy stay unobstructed.
   - **Floating Toasts ([ProductDetailClient.tsx](../../src/components/product/ProductDetailClient.tsx)):** Lift mobile bottom offset (`bottom-24 md:bottom-6`) cleanly above the dock.
   - **All Storefront Footers ([SiteFooter.tsx](../../src/components/common/SiteFooter.tsx)):** Centralize bottom clearance (`pb-24 md:pb-10`) on `< 768px` portrait (reverting when `@media (max-height: 500px)` suppresses the dock), guaranteeing `/cart`, `/bespoke`, `/products/[slug]`, `/login`, `/account`, and `/reset-password` scroll cleanly clear of bottom CTAs without per-page `<main>` edits.
4. **Strict Stacking (`z-index`) Contract:**
   - Modals, Toasts & Portaled Dropdowns (`z-50`: `DirectOrderModal`, `ChangePasswordModal`, `ProductDetail` toast, `Select`) > Top Masthead, Expanded `≡` Drawer & Floating Bottom Dock (`z-30`, mutually exclusive via `!mobileMenuOpen`) > Page Sections & Hero Overlay (`<= z-20`: `ApothecaryTicker`, `VideoStoryHero`, `BrandManifesto`).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates top-bar icon crowding while giving portrait mobile visitors 1-tap labeled navigation (`Home`, `Catalog`, `Journal`, `Bespoke`) across every storefront route.
- Keeps `"FGR PARFUMS"` brand authority prominent at the top AND preserves the expandable `≡` drawer for secondary controls and future features (`Account`, `Language`, `Admin`).
- Preserves `< 250 LOC` file budgets (`VideoStoryHero.tsx` `244` LOC untouched, `Header.tsx < 220` LOC), zero third-party packages, zero `/admin/*` bleed, and zero scroll listener overhead.

### Accepted Negative Consequences / Technical Debt
- **Landscape / Soft-Keyboard Switch to `≡` Drawer:** At viewport height `<= 500px` below `768px`, visitors rely on the top-right `≡` menu instead of a pinned bottom dock to protect content height and form visibility.
- **Persistent Footer Padding on Storefront Routes:** Adding mobile dock clearance inside `SiteFooter.tsx` leaves slightly taller footer bottom padding on portrait phones (~`96px` vs `40px`), keeping bottom scroll space clean behind the floating pill.
- **Fixed Item Cap (`<= 4–5` Top-Level Links):** The floating pill assumes `4` top-level storefront tabs (`Home`, `Catalog`, `Journal`, `Bespoke` in concise EN/ID strings); adding more links later must place them inside the `≡` drawer rather than crowding the bottom pill.

