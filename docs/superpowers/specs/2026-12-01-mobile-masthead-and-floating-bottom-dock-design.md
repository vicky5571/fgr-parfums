# Specification: Restored Mobile Brand Masthead & Persistent Floating Bottom Navigation Dock

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0050](../../adr/0050-mobile-masthead-and-floating-bottom-dock.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary & Locked Scope

This specification locks the UI, CSS, DOM composition, collision clearances, and edge-case recovery contracts for **Option B1** under [ADR-0050](../../adr/0050-mobile-masthead-and-floating-bottom-dock.md): restoring the uncluttered `"FGR PARFUMS"` mobile masthead (`< 768px`) paired with a persistent portrait floating bottom pill navigation dock (`Home`, `Catalog`, `Journal`, `Bespoke`) rendered as a sibling outside `<header>`.

### 1.1 In-Scope Deliverables
1. **Restored Mobile Top Masthead ([Header.tsx](../../../src/components/common/Header.tsx)):**
   - Restore `"FGR PARFUMS"` text visibility across all mobile widths (`320px–767px`), keeping `[Logo] FGR PARFUMS` left and `[ThemeSwitcher] [Bag] [≡]` right in one calm horizontal row (`< 768px`).
   - Keep `LanguageSwitcher` (`EN`/`ID`) hidden from the `< 768px` top row (`hidden md:flex`) and mounted inside the expandable `≡` drawer alongside full labeled text links (`Home`, `Catalog`, `Journal`, `Bespoke`), `AccountNavButton`, `AdminNavButton`, `Shopping Bag`, and optional `Back to Catalog`.
2. **Sibling Floating Bottom Pill Dock (`src/components/common/MobileBottomDock.tsx`):**
   - Replace experimental top-bar [MobileIconNav.tsx](../../../src/components/common/MobileIconNav.tsx) (`78` LOC) with `MobileBottomDock.tsx` (`< 120` LOC), mounted in a React Fragment **outside** `<header>` inside `Header.tsx` (`md:hidden`).
   - Automatically unmount/suppress on `mobileMenuOpen === true`, AND suppress via `@media (max-height: 500px) and (max-width: 767px)` for short landscape & Android virtual keyboard scenarios.
3. **Centralized Bottom-Edge Collisions & Z-Index Clearances:**
   - [src/app/globals.css](../../../src/app/globals.css): Define `.mobile-bottom-dock` visibility/safe-area rules, update `.hero-stage-shell` portrait bottom padding (`< 768px`) so [VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) (`244` LOC) stays untouched while clearing `.hero-footer-bar`, and keep `@media (max-height: 580px)` / `@media (max-height: 500px)` compact landscape rules cleanly aligned.
   - [NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx) (`197` LOC): Add `< 768px` bottom padding (`pb-24 md:pb-4 lg:py-0`) above the dock so [NoteStorySky.tsx](../../../src/components/product/NoteStorySky.tsx) horizon waves & stage copy stay visible.
   - [ProductDetailClient.tsx](../../../src/components/product/ProductDetailClient.tsx) (`155` LOC): Raise mobile toast from `bottom-4` to `bottom-24 md:bottom-6`.
   - [SiteFooter.tsx](../../../src/components/common/SiteFooter.tsx) (`22` LOC): Centralize `< 768px` portrait bottom scroll clearance (`mobile-footer-dock-pad` / `pb-24 md:pb-10`, reverting under `max-height: 500px`), protecting bottom CTAs on `/cart`, `/bespoke`, `/products/[slug]`, `/login`, `/account`, and `/reset-password`.
4. **Workspace Reconciliation (Pairing Approved Mobile Refinements):**
   - Preserve uncommitted approved refinements (`EN/ID` drawer-only `< 768px`, `&#8599;` typographic arrow fix in `AdminNavButton`, `HighlightSlideStage`, `EditorialTeasers`, `.touch-target::after` `-3px` inset in `globals.css`, and `< 768px` mobile floating card removal in [BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx) — amending that mobile viewport clause of `ADR-0049` while keeping `768px+` unchanged).

### 1.2 Explicit Non-Goals
- Desktop navigation bar or responsive grids (`>= 768px` `md+`).
- Backoffice shell ([AdminLayout](../../../src/app/admin/layout.tsx), `/admin/*`).
- Database schemas, RLS policies, SSR auth cookies, `src/types/*` global SSOT additions, new `src/lib/i18n/*` keys, or WhatsApp formatting (`src/lib/whatsapp.ts`).
- Scroll-direction auto-hide listeners (`Option B2`).

---

## 2. State Machine, Visibility Rules & Layer Stack

### 2.1 Dock Visibility State Machine (`< 768px`)

| System State | Condition / Guard | Dock DOM & CSS Result | Backup Route Access |
| :--- | :--- | :--- | :--- |
| **`PORTRAIT_IDLE`** | `viewportWidth < 768px`, `viewportHeight > 500px`, `mobileMenuOpen === false`, route uses `<Header />` | Dock rendered at `z-30`, bottom offset `max(0.75rem, env(safe-area-inset-bottom, 0px))` | Also in `≡` drawer |
| **`DRAWER_OPEN`** | `viewportWidth < 768px` & `mobileMenuOpen === true` | Dock omitted (`!mobileMenuOpen && <MobileBottomDock ... />`) so drawer & dock never compete | Top-right `≡` drawer (open) |
| **`SHORT_OR_KEYBOARD`** | `viewportWidth < 768px` & `viewportHeight <= 500px` | `.mobile-bottom-dock { display: none; }` via `@media (max-height: 500px) and (max-width: 767px)` + `.hero-stage-shell` & `SiteFooter` drop bottom dock padding | Top-right `≡` button |
| **`DESKTOP`** | `viewportWidth >= 768px` (`md+`) | `.mobile-bottom-dock` hidden via Tailwind `md:hidden` | Inline desktop `<nav>` in `<Header>` |
| **`BACKOFFICE`** | Route under `/admin/*` | `<Header />` not mounted by [AdminLayout](../../../src/app/admin/layout.tsx); zero storefront dock | Admin tabs ([AdminHeaderTabs](../../../src/components/admin/AdminHeaderTabs.tsx)) |

### 2.2 Global Stacking (`z-index`) Hierarchy

```text
z-50  Modals & Fixed Alerts   (DirectOrderModal, ChangePasswordModal, ProductDetail Toast, Select Portal)
z-30  Global Navigation Chrome (<header className="sticky|fixed top-0 z-30 backdrop-blur-md"> + ≡ drawer; sibling <MobileBottomDock /> at z-30 only when !mobileMenuOpen)
z-20  Hero & Ticker Sections  (ApothecaryTicker, VideoStoryHero .hero-stage-shell, BrandManifesto cards)
z-0   Page Canvas & Footer    (Storefront sections & SiteFooter)
```

> **Invariant — CSS Containing Block Prevention & Mutual Exclusion:** `<MobileBottomDock />` MUST remain a DOM sibling **outside** `<header>` because `backdrop-blur-md` on `<header>` creates a containing block that would trap `position: fixed; bottom-...` descendants inside the top bar. Using `z-30` ensures `<MobileBottomDock />` never falls behind `z-20` content sections (`ApothecaryTicker` or page sections rendered later in DOM) while sitting cleanly beneath `z-50` modals/toasts and unmounting whenever `mobileMenuOpen === true`.

---

## 3. Data Contracts, Component Specs & CSS Clearances

### 3.1 Component Interface & Styling Contract

#### A. Restored Masthead ([src/components/common/Header.tsx](../../../src/components/common/Header.tsx), target `< 220` LOC)
1. **Top Row (`< 768px`):**
   - Left (`Link href="/"`): Render logo box (`h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 sm:h-9 sm:w-9`) alongside **always-visible** `<span>FGR PARFUMS</span>` (drop `sr-only md:not-sr-only`). Calibrate typography `text-[13px] min-[360px]:text-sm sm:text-xl tracking-[0.14em] min-[360px]:tracking-[0.16em] sm:tracking-[0.2em]` so at `320px` width (`272px` content budget inside `.page-container`), logo + wordmark (~`152px`) + right utility cluster (~`108px`) fit on one line without truncation or horizontal overflow.
   - Right (`< 768px`): Keep `[ThemeSwitcher] [Cart] [≡]` (`LanguageSwitcher`, `AccountNavButton`, `AdminNavButton`, `showBackLink` stay `hidden md:*` inline and render cleanly inside the `≡` drawer).
   - Remove top-bar `<MobileIconNav />` import/slot from inside `<header>`.
2. **Expanded `≡` Drawer (`mobileMenuOpen === true`, `< 768px`):**
   - Retain all items: 4 labeled routes (`Home`, `Catalog`, `Journal`, `Bespoke`), `Language` row (`<LanguageSwitcher />`), `AccountNavButton`, `AdminNavButton`, `Shopping Bag` badge link, and conditional `showBackLink`.
   - Ensure drawer height guard `max-h-[calc(100dvh-4rem)] overflow-y-auto safe-bottom` stays active so every link scrolls cleanly even in landscape `<= 500px` height.
3. **Fragment Sibling Mount:**
   ```tsx
   return (
     <>
       <header ...>...</header>
       {!mobileMenuOpen && <MobileBottomDock links={navLinks} />}
     </>
   );
   ```

#### B. Floating Bottom Dock (`src/components/common/MobileBottomDock.tsx`, target `< 100` LOC)
Replaces experimental [MobileIconNav.tsx](../../../src/components/common/MobileIconNav.tsx) (`MobileIconNav.tsx` deleted on cutover):
```typescript
export interface MobileNavItem {
  label: string;
  href: string;
  active: boolean;
}

interface MobileBottomDockProps {
  links: MobileNavItem[];
}
```
1. **Outer Positioning & Visibility Rules:**
   - Classes: `mobile-bottom-dock fixed left-3 right-3 z-30 mx-auto max-w-[420px] grid grid-cols-4 gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/92 px-2 py-1.5 backdrop-blur-md [box-shadow:var(--panel-shadow)] md:hidden`
   - Inline style or CSS utility anchor: `bottom: max(0.75rem, env(safe-area-inset-bottom, 0px))`
   - `aria-label`: Reuse accessible navigation label (or `t.common.nav.openMenuAria` / localized aria string; existing tests keep passing without new required dictionary keys if passed/fallback cleanly, OR concise `'Mobile primary navigation'` matching existing `aria-label` pattern).
2. **Route Item Tile (`<Link>`):**
   - Four equal grid items (`Home`/`Beranda`, `Catalog`/`Katalog`, `Journal`/`Jurnal`, `Bespoke`/`Bespoke`).
   - Minimum tap target height: `min-h-[48px]` (passes WCAG 2.5.5 `44×44px` natively without overlapping adjacent tabs), `flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`.
   - Active state (`link.active`): `border border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]` + `aria-current="page"`.
   - Inactive state: `border border-transparent text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]`.
   - Icon (`h-4 w-4 shrink-0 stroke-current`, `aria-hidden="true"`) + crisp single-line label: `max-w-full truncate font-mono text-[9px] min-[360px]:text-[10px] uppercase tracking-[0.08em] leading-none`.

### 3.2 CSS & Storefront Bottom-Clearance Contracts

1. **Global CSS ([src/app/globals.css](../../../src/app/globals.css)):**
   - **Dock Height & Short/Keyboard Suppression (`max-height: 500px`):**
     ```css
     .mobile-bottom-dock {
       bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
     }
     .mobile-footer-dock-pad {
       padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
     }
     @media (min-width: 768px) {
       .mobile-footer-dock-pad {
         padding-bottom: 2.5rem;
       }
     }
     @media (max-height: 500px) and (max-width: 767px) {
       .mobile-bottom-dock {
         display: none !important;
       }
       .mobile-footer-dock-pad {
         padding-bottom: max(2rem, env(safe-area-inset-bottom, 0px));
       }
     }
     ```
   - **Hero Bottom Bar Clearance (`.hero-stage-shell` keeps [VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) untouched at `244` LOC):**
     - Portrait `< 768px`: `.hero-stage-shell` reserves `padding-bottom: max(6.25rem, calc(5.25rem + env(safe-area-inset-bottom, 0px)));` so `.hero-footer-bar` (`Scroll to continue ↓` & `Play/Pause Video`) sits comfortably above the docked pill (~`16px` gap above top of pill).
     - Tablet/Desktop `>= 768px`: Restore `padding-bottom: max(3rem, env(safe-area-inset-bottom, 0px));`.
     - Compact/Landscape (`@media (max-height: 580px)`): Existing `.hero-stage-shell` sets `padding-bottom: max(0.75rem, ...)` (and `@media (max-height: 500px)` already hides the dock, preventing any bottom overlap on `320px–500px` height phones).
     - Note subtle portrait overlap zone (`501px–580px` height `< 768px` width): Ensure if viewport is `< 768px` AND `501px <= height <= 580px`, `.hero-stage-shell` retains sufficient dock clearance (`padding-bottom: max(6rem, ...)` unless height `<= 500px` hides dock!) — **IMPORTANT edge-case lock:** `@media (max-height: 500px) and (max-width: 767px)` hides the dock and compresses `padding-bottom: 0.75rem`, whereas `501px–580px` still displays the dock so bottom padding stays clear!
2. **Product Scrollytelling ([src/components/product/NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx)):**
   - Outer sticky wrapper updates `pb-3 sm:pb-4 lg:py-0` -> `pb-24 md:pb-4 lg:py-0` (plus panel stage height slightly capped on mobile `h-[min(74dvh,600px)] sm:h-[min(78dvh,620px)] md:h-[82dvh] lg:h-[85vh]`) so the floating dock rests cleanly below the stage frame without obscuring horizon waves or base-note story copy.
3. **Product Toast ([src/components/product/ProductDetailClient.tsx](../../../src/components/product/ProductDetailClient.tsx)):**
   - Change `fixed bottom-4 left-4 right-4 sm:bottom-6 ...` to `fixed bottom-24 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-md z-50 safe-bottom` (Note: change `sm:` to `md:` because at `640px–767px` the mobile dock is STILL visible! Cleanly catching `640px–767px` toast clearance too!).
4. **Centralized Storefront Footer ([src/components/common/SiteFooter.tsx](../../../src/components/common/SiteFooter.tsx)):**
   - Apply `pt-10 mobile-footer-dock-pad` (replacing static `py-10`) so every storefront route bottom (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`, `/journal/[slug]`, `/cart`, `/login`, `/account`, `/reset-password`) has >= `96px + safe-area` bottom breathing space above copyright text and `/cart` / `/bespoke` WA CTAs. `/admin/*` uses `AdminFooter.tsx` and stays untouched.
5. **Manifesto Mobile Clarity ([src/components/home/BrandManifesto.tsx](../../../src/components/home/BrandManifesto.tsx)):**
   - Retain `hidden ... md:grid lg:contents` on the mobile/tablet floating botanical & apothecary card bands (`L133, L193`), hiding them on `< 768px` while preserving full cards/marginalia on `>= 768px` tablet and desktop (`amends ADR-0049` mobile card visibility only).

---

## 4. Failure, Accessibility & Recovery Matrix

| Failure / Edge Scenario | Expected System Behavior & Recovery |
| :--- | :--- |
| **User opens `≡` hamburger menu while on `/products/[slug]`** | Dock immediately unmounts (`!mobileMenuOpen`); drawer lists active/all links + `EN/ID` + `Account` + `Admin` + `Bag` + `Back to Catalog`. Tapping any link or `×` closes drawer and remounts dock cleanly. |
| **Android soft keyboard opens on `/cart` or `/login` (`<= 500px` viewport height)** | CSS `@media (max-height: 500px) and (max-width: 767px)` immediately hides `.mobile-bottom-dock` (`display: none`) and drops excess footer padding—zero obstruction of email/password/address inputs or WA submit CTA. Closing keyboard restores dock automatically. |
| **Phone rotated into short landscape (`568×320`, `667×375`)** | `max-height: 500px` hides dock; `.hero-stage-shell` compacts top/bottom padding; `≡` button remains accessible in the top right for navigation without vertical squeeze. |
| **Notched iOS Safari / Android gesture bar (`env(safe-area-inset-bottom)`)** | Dock shifts upward cleanly (`bottom: max(0.75rem, env(safe-area-inset-bottom, 0px))`), while `.hero-stage-shell` and `.mobile-footer-dock-pad` include `env(safe-area-inset-bottom)` in `calc(...)`. |
| **`640px–767px` small tablet triggers `"Added to Bag"` toast** | Toast sits at `bottom-24 left-4 right-4` (since `md:` starts at `768px`), guaranteeing zero collision with the still-active `< 768px` dock across `320px–767px`. |
| **`/admin/*` route accessed on mobile** | `<AdminLayout>` renders its own `<header>` and `<AdminFooter />`; no storefront `<Header>` or `<MobileBottomDock>` ever renders. |

---

## 5. Verification & Acceptance Criteria Checklist

- [ ] `npm run drift:check` passes (`✅ No drift detected`; every TS/TSX file `< 250 LOC`, zero emojis).
- [ ] `npm test` passes with `0` failures (plus dedicated unit/markup test or header layout contract tests covering `MobileBottomDock` / nav items).
- [ ] `npm run build:check` compiles all routes with `0` TypeScript / Next.js warnings or errors.
- [ ] Visual/DOM verification across `320×568`, `375×812`, `667×375` (landscape `<= 500px`), `680×800` (`sm`–`< md`), `768×1024` (`md` desktop transition), and `1280×800` in Light & Dark modes and `EN` & `ID`:
  - `FGR PARFUMS` wordmark visible `< 768px` down to `320px` with zero wrap/overflow.
  - Bottom dock visible in portrait `< 768px`, hides on `≡` drawer open & `max-height: 500px`, zero overlap with Hero `Scroll / Play` bar, Scrollytelling waves, Product `"Added to Bag"` toast, Cart/Bespoke WA CTAs, or `SiteFooter`.
  - Desktop (`>= 768px`) and `/admin/*` remain pixel-identical to prior build.

