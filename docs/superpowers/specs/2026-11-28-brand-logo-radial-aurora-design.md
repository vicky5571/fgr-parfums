# Technical Specification: Brand Logo Radial Aurora Storefront Background

- **Status:** Draft
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0033: Brand Logo Radial Aurora Storefront Background Architecture](../../adr/0033-brand-logo-radial-aurora-background.md)

---

## 1. Executive Summary

This specification defines a pure-CSS atmospheric radial aurora backdrop (`storefront-aurora`) built from the sampled brand colors of `public/images/brand/frg-logo.jpeg`:
- **Vermilion Crimson (`--brand-vermilion`):** `#F02400`
- **Tangerine Ember (`--brand-ember`):** `#F76031`
- **Apricot Coral (`--brand-coral`):** `#FF9C5A`

The architecture introduces adaptive radial washes behind public storefront canvases while:
1. Preserving WCAG `>= 4.5:1` contrast across both Light Atelier (`#FFFFFF` / `--muted: #6B6B6A`) and Dark Noir (`#000000` / `--muted: #A3A3A2`) themes.
2. Eliminating heavy full-screen `filter: blur(...)` compositor penalties (`ADR-0023`).
3. Harmonizing localized ambient glows inside `BrandManifesto.tsx`, `bespoke/page.tsx`, and `EditorialTeasers.tsx` with the brand logo aura while leaving `--accent` (`#1A00AA` / `#8F80FF`) UI controls and per-product `.pcard-glow` (`ADR-0006`) untouched.

---

## 2. State Machine, Theme Transitions & Invariants

### 2.1 Theme & Route Visual States
| Surface State | Trigger / Route Scope | Aura Intensity / Tokens | Guardrails |
| :--- | :--- | :--- | :--- |
| **Light Atelier (`:root`)** | `[data-theme]` != `"dark"` on `.storefront-aurora` routes (`/`, `/catalog`, `/journal`, `/journal/[slug]`, `/products/[slug]`, `/cart`) | Peak core alpha capped at `6.5%` / `5.5%` / `4.5%` (`--aura-alpha-1..3`) over `#FFFFFF` | `--muted` (`#6B6B6A`) contrast stays `>= 4.7:1` even at hottest core (`#FDEFEA`); zero text halo washout |
| **Dark Noir (`[data-theme="dark"]`)** | `[data-theme="dark"]` on `.storefront-aurora` routes | Core alpha elevated to `16%` / `14%` / `11%` over `#000000` | `--muted` (`#A3A3A2`) contrast stays `>= 6.3:1`; zero bloom washout over sticky cards |
| **Forced Dark Atelier (`/bespoke`, `BrandManifesto`)** | Standalone dark canvases regardless of `data-theme` (`bg-neutral-950`, `bg-[#08080B]`) | Explicit dark-alpha mix (`18%` / `14%`) using `--brand-vermilion` / `--brand-ember` / `--brand-coral` | Independent of `:root` light-mode tokens so `Light` theme toggle never bleeds light wash onto `/bespoke` |
| **Hero Media Overlay (`VideoStoryHero`)** | Top `300vh` section on `/` | Opaque black backdrop + video loop covers root aurora naturally (`opacity: 1`) | Zero visual interference with `VideoStoryHero` dark scrim or `dynamicHero` navbar (`ADR-0018`) |
| **Excluded Admin / System Modes** | `/admin/*` & `@media (forced-colors: active)` | Aurora class omitted on `/admin/*`; `background-image: none` under Forced Colors Mode | Zero background noise on backoffice CRUD views; clean Windows High Contrast rendering |

### 2.2 Technical Constraints & Data Contracts (`src/app/globals.css`)
- **Zero `filter: blur()` on root backdrop:** Soft multi-stop radial clouds replace blurred fixed overlays (`transparent` edge stop at `70%`–`74%`, midpoint smoothing stop at `38%`).
- **`in oklab` Color Space Safety:** Color-stop mixing MUST use `color-mix(in oklab, ...)` (never `in oklch` against neutral/transparent channels to avoid Chromium powerless-hue magenta shift).
- **Pre-2024 Graceful Fallback:** Define `--in-oklab: ;` in `:root` and override `--in-oklab: in oklab;` inside `@supports (background: radial-gradient(in oklab, white, black))` (or place `color-mix(in oklab, ...)` solely inside stops with a plain `rgba(...)` gradient fallback ahead of it if needed; wait: since `.pcard-glow` in `globals.css:126` already adopts `color-mix()`, `color-mix(in oklab, ...)` aligns cleanly with existing browser baseline while non-supporting browsers fall back safely to solid `background-color: var(--bg)`).
- **Viewport-Bounded Ellipses (`no-repeat`):** Use explicit responsive clamp lengths (`clamp(360px, 52vw, 760px) clamp(280px, 38vh, 520px)`) rather than `100%`-height percentages so aurora shapes never stretch vertically on long pages (`/` or `/catalog`).

---

## 3. UI & CSS Implementation Specification

### 3.1 CSS Tokens & Aurora Utility (`src/app/globals.css`)
- **Tokens in `:root`:**
  - `--brand-vermilion: #F02400;`
  - `--brand-ember: #F76031;`
  - `--brand-coral: #FF9C5A;`
  - `--aura-alpha-1: 6.5%;`
  - `--aura-alpha-2: 5.5%;`
  - `--aura-alpha-3: 4.5%;`
- **Overrides in `[data-theme="dark"]`:**
  - `--aura-alpha-1: 16%;`
  - `--aura-alpha-2: 14%;`
  - `--aura-alpha-3: 11%;`
- **Utility `.storefront-aurora`:**
  - `background-color: var(--bg);`
  - `background-repeat: no-repeat;`
  - Three overlapping asymmetrical radial ellipses anchored carefully to avoid crowding centered copy:
    1. Top-left near header logo (`10% 8%`): `--brand-vermilion` fading via `color-mix(in oklab, ...)` (`0%` -> `38%` midpoint -> `transparent 72%`).
    2. Upper-right diagonal counterbalance (`88% 28%`): `--brand-coral` warm cloud (`0%` -> `42%` -> `transparent 74%`).
    3. Lower editorial sweep (`20% 78%`): `--brand-ember` soft floor bloom (`0%` -> `40%` -> `transparent 72%`).
- **Utility `.storefront-aurora-noir` (for permanently dark routes like `/bespoke`):**
  - Uses hardcoded dark-balanced stops (`16%` vermilion top-left `#F02400`, `12%` coral right `#FF9C5A`, `14%` ember lower-left `#F76031` over `#0A0A0A`) so Light theme toggle does not apply `#FFFFFF` onto `/bespoke`.
- **Accessibility Media Guard (`src/app/globals.css`):**
  - `@media (forced-colors: active)` resets `.storefront-aurora, .storefront-aurora-noir { background-image: none; }`.

### 3.2 Storefront Shell Integration (Public Routes Only)
Append `storefront-aurora` onto existing root `min-h-screen` wrappers:
- `src/app/page.tsx` (`HomePage`) -> add `storefront-aurora` alongside `bg-[var(--bg)] text-[var(--ink)]`.
- `src/app/catalog/page.tsx` (`CatalogPage`) -> add `storefront-aurora`.
- `src/app/products/[slug]/page.tsx` (`ProductDetailPage`) -> add `storefront-aurora`.
- `src/app/journal/page.tsx` (`JournalFeedPage`) -> add `storefront-aurora`.
- `src/app/journal/[slug]/page.tsx` (`JournalArticlePage`) -> add `storefront-aurora`.
- `src/app/cart/page.tsx` (`CartPage`) -> add `storefront-aurora`.
- `src/app/bespoke/page.tsx` (`BespokePage`) -> add `storefront-aurora-noir` on root wrapper (in addition to updating hero atmospheric glow).

### 3.3 Localized Section Halo Harmonization
- `src/components/home/BrandManifesto.tsx`: Update `.manifesto-glow` inline `radial-gradient` from `var(--accent)` (`20%`) to warm `#F02400` (`16%`) / `#F76031` (`8%`) fading cleanly to `transparent 70%`, matching the logo aurora while retaining amber rings/gold text illumination (`ADR-0023`).
- `src/app/bespoke/page.tsx`: Update top hero radial overlay from amber `rgba(251,191,36,0.12)` to logo ember-coral blend (`color-mix(in oklab, var(--brand-vermilion) 14%, transparent)` -> `color-mix(in oklab, var(--brand-coral) 6%, transparent)` -> `transparent 70%`), keeping active amber step accents intact.
- `src/components/home/EditorialTeasers.tsx`: Replace Bespoke right-panel `bg-[var(--accent)]/[0.04]` wash with subtle warm ember corner gradient (`style={{ background: 'radial-gradient(ellipse 85% 75% at 88% 18%, color-mix(in oklab, var(--brand-ember) 7%, transparent), transparent 72%)' }}`), leaving `--accent` CTA links (`Buka arsip jurnal ↗`, `Pelajari layanan bespoke ↗`) consistent with `--accent`.

---

## 4. Failure Modes & Recovery

| Failure Scenario | System Behavior |
| :--- | :--- |
| Pre-2024 browser lacks `color-mix(in oklab, ...)` support | `background-color: var(--bg)` (or `bg-neutral-950` on `/bespoke`) remains intact as solid clean fallback with zero layout breakage or contrast failure. |
| High-Contrast / Forced Colors mode active | `@media (forced-colors: active)` disables decorative `background-image` aurora cleanly so OS system colors preserve maximum legibility. |
| Long scrollable document stretches radial gradients | Clamp-bounded radii (`clamp(...px, ...vw/vh, ...px)`) prevent aspect stretching regardless of page height. |
| Modal overlays / Sticky header glass blur stacking | Root `background-image` stays purely on surface background canvas; `z-30` header and `z-50` modals stack and blur predictably above content. |

---

## 5. Non-Goals

- Modifying `/admin/*` theme, background, cards, or navigation bar.
- Replacing per-product olfactive hover glow (`.pcard-glow`, `getProductThemeColor`) in `src/lib/formatters.ts` / `ProductCard.tsx`.
- Adding blur filters (`filter: blur(...)`), SVG noise/grain, or JavaScript animation listeners.
- Changing `src/types/` domain interfaces, database tables, or business logic.

---

## 6. Acceptance Criteria & Verification Checklist

- [ ] Brand tokens (`--brand-vermilion`, `--brand-ember`, `--brand-coral`) and theme-adaptive `--aura-alpha-1..3` live in `src/app/globals.css`.
- [ ] All 7 public storefront routes (`/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/cart`, `/bespoke`) render the subtle multi-stop radial aurora behind content without horizontal overflow (`overflow-x: clip` intact).
- [ ] `/admin/*` routes and `.pcard-glow` catalog hover behavior remain unaffected.
- [ ] Light mode peak core tint remains subtle (`<= 6.5%`), maintaining comfortable readability for `--ink` and `--muted` copy across all cards/sections; Dark mode transitions cleanly via `[data-theme="dark"]` with zero FOUC.
- [ ] Every modified file under `src/` stays strictly `< 250 LOC` (`src/app/globals.css` CSS tokens cleanly formatted; React components well under limits) with zero emojis.
- [ ] Verification gates pass after implementation: `npm run drift:check`, `npm test` (0 failures), and `npm run build:check` (`tsc --noEmit && next build`, 0 errors).

