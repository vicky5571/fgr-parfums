# Technical Specification: Brand Logo Radial Aurora Storefront Background

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0033: Brand Logo Radial Aurora Storefront Background Architecture](../../adr/0033-brand-logo-radial-aurora-background.md)

---

## 1. Executive Summary

This specification defines a pure-CSS atmospheric radial aurora backdrop (`storefront-aurora`) built from the sampled brand colors of `public/images/brand/frg-logo.jpeg`:
- **Vermilion Crimson (`--brand-vermilion`):** `#F02400`
- **Tangerine Ember (`--brand-ember`):** `#F76031`
- **Apricot Coral (`--brand-coral`):** `#FF9C5A`

The architecture introduces adaptive radial washes via a GPU-composited `::before` backdrop behind public storefront canvases while:
1. Preserving WCAG `>= 4.5:1` contrast across both Light Atelier (`#FFFFFF` / `--muted: #6B6B6A`) and Dark Noir (`#000000` / `--muted: #A3A3A2`) themes.
2. Eliminating heavy blur & scroll-repaint bottlenecks (`filter: blur()`, `background-attachment: fixed`, overlapping `backdrop-blur-md` cards, and SVG `drop-shadow` filters per `ADR-0023`).
3. Harmonizing localized ambient glows inside `bespoke/page.tsx` and `EditorialTeasers.tsx` with the brand logo aura while preserving `BrandManifesto.tsx`'s signature `--accent` (`#1A00AA` / `#8F80FF`) halo unchanged and upgrading `.pcard-glow` (`ADR-0006`) to a zero-blur multi-stop `radial-gradient()`.

---

## 2. State Machine, Theme Transitions & Invariants

### 2.1 Theme & Route Visual States
| Surface State | Trigger / Route Scope | Aura Intensity / Tokens | Guardrails |
| :--- | :--- | :--- | :--- |
| **Light Atelier (`:root`)** | `[data-theme]` != `"dark"` on `.storefront-aurora` routes (`/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/cart`) | Peak core alpha capped at `9%` / `7%` / `6%` (`--aura-alpha-1..3`) over `#FFFFFF` | `--muted` (`#6B6B6A`) contrast stays `>= 4.6:1` even at hottest core (`~#FDEBE8`); zero text halo washout |
| **Dark Noir (`[data-theme="dark"]`)** | `[data-theme="dark"]` on `.storefront-aurora` routes | Core alpha elevated to `24%` / `18%` / `15%` (`--aura-alpha-1..3`) over `#000000` | `--muted` (`#A3A3A2`) contrast stays `>= 5.8:1`; gentle gradient falloff (`42%` mid-stop -> `74%` transparent) |
| **Forced Dark Atelier (`/bespoke`)** | Standalone dark canvas (`.storefront-aurora-noir` over `bg-neutral-950`, transparent hero `<section>`) | Explicit dark-alpha mix (`24%` vermilion / `18%` coral / `15%` ember) | Independent of `:root` light-mode tokens; panels use opaque-tinted `bg-neutral-950/88–90` without `backdrop-blur-md` |
| **Manifesto Showcase (`BrandManifesto`)** | Standalone dark section (`bg-[#08080B]`) on `/` | Unchanged `--accent` (`20%`) `in srgb` center halo + `.manifesto-section` offscreen containment | Preserves original indigo glow & gold text contrast verbatim |
| **Hero Media Overlay (`VideoStoryHero`)** | Top `300vh` section on `/` | Opaque black backdrop + dual-video loop covers root aurora naturally (`opacity: 1`) | Scroll progress uses direct DOM refs (`rAF` + `IntersectionObserver`); off-screen `HeroVideoCanvas` pauses automatically |
| **Excluded Admin / System Modes** | `/admin/*` & `@media (forced-colors: active)` | Aurora class omitted on `/admin/*`; `display: none` on `.storefront-aurora::before, .storefront-aurora-noir::before` | Zero background noise on backoffice CRUD views; clean Windows High Contrast rendering |

### 2.2 Technical Constraints & Data Contracts (`src/app/globals.css`)
- **Zero `filter: blur()` on root backdrop:** Soft multi-stop radial clouds replace blurred fixed overlays (`transparent` edge stop at `70%`–`74%`, midpoint smoothing stop at `38%`).
- **`in oklab` Color Space Safety:** Color-stop mixing MUST use `color-mix(in oklab, ...)` (never `in oklch` against neutral/transparent channels to avoid Chromium powerless-hue magenta shift).
- **Pre-2024 Graceful Fallback:** Define `--in-oklab: ;` in `:root` and override `--in-oklab: in oklab;` inside `@supports (background: radial-gradient(in oklab, white, black))` (or place `color-mix(in oklab, ...)` solely inside stops with a plain `rgba(...)` gradient fallback ahead of it if needed; wait: since `.pcard-glow` in `globals.css:126` already adopts `color-mix()`, `color-mix(in oklab, ...)` aligns cleanly with existing browser baseline while non-supporting browsers fall back safely to solid `background-color: var(--bg)`).
- **Viewport-Bounded Ellipses (`no-repeat`):** Use explicit responsive clamp lengths (`clamp(360px, 52vw, 760px) clamp(280px, 38vh, 520px)`) rather than `100%`-height percentages so aurora shapes never stretch vertically on long pages (`/` or `/catalog`).

---

## 3. UI & CSS Implementation Specification

### 3.1 CSS Tokens, GPU Compositor Layer & Per-Page Coordinate Presets (`src/app/globals.css`)
- **Tokens in `:root`:**
  - `--brand-vermilion: #F02400;`
  - `--brand-ember: #F76031;`
  - `--brand-coral: #FF9C5A;`
  - `--aura-alpha-1: 9%;`
  - `--aura-alpha-2: 7%;`
  - `--aura-alpha-3: 6%;`
- **Overrides in `[data-theme="dark"]`:**
  - `--aura-alpha-1: 24%;`
  - `--aura-alpha-2: 18%;`
  - `--aura-alpha-3: 15%;`
- **GPU-Composited Fixed Pseudo-Layer (`.storefront-aurora, .storefront-aurora-noir`):**
  - Wrapper sets `position: relative; isolation: isolate;` (while Tailwind `bg-[var(--bg)]` / `bg-neutral-950` owns `background-color`).
  - Pseudo-element `::before` uses `content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background-repeat: no-repeat; transform: translateZ(0); will-change: transform;` so scrolling remains zero-repaint across tall pages without `background-attachment: fixed`.
  - `.storefront-aurora::before` reads overridable tokens `var(--aura-{1..3}-{w,h,x,y}, <default>)` across three asymmetric `in oklab` radial stops (`0%` -> `42%` mid-stop -> `74–75%` transparent).
- **Per-Page Coordinate & Size Presets:**

| Route | Wrapper Classes | Orb 1 (Vermilion) | Orb 2 (Coral) | Orb 3 (Ember) |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `.storefront-aurora` (defaults) | `32% 16%` (`480–960px` × `360–660px`) | `82% 40%` (`420–840px` × `340–620px`) | `45% 86%` (`460–900px` × `340–600px`) |
| `/catalog` | `.storefront-aurora .storefront-aurora-catalog` | `74% 14%` (`520–1040px` × `340–600px`) | `14% 52%` (`440–860px` × `380–680px`) | `78% 88%` (`400–780px` × `320–560px`) |
| `/products/[slug]` | `.storefront-aurora .storefront-aurora-product` | `26% 26%` (`420–780px` × `420–740px`) | `76% 22%` (`380–720px` × `300–540px`) | `62% 82%` (`460–880px` × `320–560px`) |
| `/journal` | `.storefront-aurora .storefront-aurora-journal` | `20% 22%` (`460–900px` × `340–620px`) | `85% 62%` (`440–860px` × `360–640px`) | `35% 90%` (`380–740px` × `280–520px`) |
| `/journal/[slug]` | `.storefront-aurora .storefront-aurora-article` | `50% 18%` (`520–1000px` × `320–560px`) | `18% 58%` (`360–700px` × `340–620px`) | `80% 80%` (`380–720px` × `320–560px`) |
| `/cart` | `.storefront-aurora .storefront-aurora-cart` | `68% 24%` (`440–840px` × `340–600px`) | `22% 48%` (`380–720px` × `320–560px`) | `55% 88%` (`400–780px` × `280–480px`) |
| `/bespoke` | `.storefront-aurora-noir` | `64% 18%` (`500–940px` × `380–680px`) | `18% 54%` (`400–800px` × `360–640px`) | `74% 84%` (`440–860px` × `320–580px`) |

- **Accessibility Media Guard (`src/app/globals.css`):**
  - `@media (forced-colors: active)` hides `.storefront-aurora::before, .storefront-aurora-noir::before { display: none; }`.

### 3.2 Storefront Shell Integration (Public Routes Only)
Append `.storefront-aurora` + route preset class onto existing root `min-h-screen` wrappers:
- `src/app/page.tsx` (`HomePage`) -> `storefront-aurora`
- `src/app/catalog/page.tsx` (`CatalogPage`) -> `storefront-aurora storefront-aurora-catalog`
- `src/app/products/[slug]/page.tsx` (`ProductDetailPage`) -> `storefront-aurora storefront-aurora-product`
- `src/app/journal/page.tsx` (`JournalFeedPage`) -> `storefront-aurora storefront-aurora-journal`
- `src/app/journal/[slug]/page.tsx` (`JournalArticlePage`) -> `storefront-aurora storefront-aurora-article`
- `src/app/cart/page.tsx` (`CartPage`) -> `storefront-aurora storefront-aurora-cart`
- `src/app/bespoke/page.tsx` (`BespokePage`) -> `storefront-aurora-noir` on root wrapper, with transparent hero `<section>` (omitting redundant opaque `bg-neutral-950`) so `.storefront-aurora-noir::before` shows beneath the hero cleanly.

### 3.3 Localized Section Halos & Runtime Performance Hardening
- `src/components/home/BrandManifesto.tsx` & `.manifesto-section`: Preserved unchanged with its original `--accent` (`20%`) glow and `content-visibility: auto; contain-intrinsic-block-size: auto 85vh` (`ADR-0023`).
- `src/app/bespoke/page.tsx`: Updated top hero radial overlay from amber `rgba(251,191,36,0.12)` to logo ember-coral blend (`color-mix(in oklab, var(--brand-vermilion) 14%, transparent)` -> `color-mix(in oklab, var(--brand-coral) 6%, transparent)` -> `transparent 70%`).
- `src/components/home/EditorialTeasers.tsx`: Replaced Bespoke right-panel `bg-[var(--accent)]/[0.04]` wash with subtle warm ember corner gradient (`radial-gradient(ellipse 85% 75% at 88% 18%, color-mix(in oklab, var(--brand-ember) 7%, transparent), transparent 72%)`).
- `.pcard-glow` (`src/app/globals.css`): Replaced `filter: blur(28px)` with a soft multi-stop `radial-gradient()` (`48%`, `22%`, `6%`, `transparent`).
- Homepage Scroll (`src/components/home/VideoStoryHero.tsx`, `HeroVideoCanvas.tsx`): Eliminated per-frame `setState` during `300vh` scroll using direct DOM refs (`act1Ref`–`act3Ref`) in `rAF`, wrapped `HeroVideoCanvas` in `React.memo`, and paused video playback automatically when scrolled off-screen via `IntersectionObserver`.
- `/bespoke` Compositing & Memoization (`BespokeCoordinator.tsx`, `BespokeStepperHeader.tsx`, `LiveBottleMockup.tsx`, `PyramidNoteCard.tsx`): Removed overlapping `backdrop-blur-md` panels, replaced `blur-3xl` + root SVG `drop-shadow-2xl` + `<feDropShadow>` in `LiveBottleMockup.tsx` with a zero-blur `radial-gradient()` glow and scoped SVG transitions, wrapped `LiveBottleMockup`/`BespokeStepperHeader`/`PyramidNoteCard` in `React.memo`, and memoized `pricing`/URL computations and dispatch callbacks (`useMemo`/`useCallback`).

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

- [x] Brand tokens (`--brand-vermilion`, `--brand-ember`, `--brand-coral`) and theme-adaptive `--aura-alpha-1..3` live in `src/app/globals.css`.
- [x] All 7 public storefront routes (`/`, `/catalog`, `/products/[slug]`, `/journal`, `/journal/[slug]`, `/cart`, `/bespoke`) render distinct coordinate/size radial aurora presets via the GPU-composited `::before` backdrop without horizontal overflow (`overflow-x: clip` intact).
- [x] `/admin/*` routes and `BrandManifesto.tsx` (`--accent` 20% halo) remain unaffected, and `.pcard-glow` renders smoothly with zero `filter: blur()`.
- [x] Light mode peak core tint remains subtle (`<= 9%`, `~#FDEBE8` -> `>= 4.6:1` against `--muted`), maintaining comfortable readability for `--ink` and `--muted`; Dark mode transitions cleanly via `[data-theme="dark"]` with zero FOUC.
- [x] Every modified TSX file under `src/` stays strictly `< 250 LOC` with zero emojis, and homepage + `/bespoke` scroll/render paths avoid `filter: blur()`, overlapping `backdrop-blur-md`, and redundant re-renders.
- [x] Verification gates pass after implementation: `npm run drift:check`, `npm test` (85/85 pass, 0 failures), and `npm run build:check` (`tsc --noEmit && next build`, 41/41 routes, 0 errors).

