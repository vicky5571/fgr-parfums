# Implementation Plan: Brand Logo Radial Aurora Storefront Background

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** `docs/superpowers/specs/2026-11-28-brand-logo-radial-aurora-design.md`  
**Refs:** ADR-0033

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Actual LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/app/globals.css` | Modify | 388 LOC (`.css`, exempt from 250 JS LOC cap) | Brand tokens (`--brand-vermilion`, `--brand-ember`, `--brand-coral`), `--aura-alpha-1..3` (`9%/7%/6%` light, `24%/18%/15%` dark), GPU-composited `.storefront-aurora::before` / `.storefront-aurora-noir::before`, 5 route presets, zero-blur `.pcard-glow`, and `forced-colors` rule |
| `src/app/page.tsx` | Modify | 49 LOC | Attach `storefront-aurora` on public HomePage root wrapper |
| `src/app/catalog/page.tsx` | Modify | 57 LOC | Attach `storefront-aurora storefront-aurora-catalog` on CatalogPage wrapper |
| `src/app/products/[slug]/page.tsx` | Modify | 161 LOC | Attach `storefront-aurora storefront-aurora-product` on ProductDetailPage wrapper |
| `src/app/journal/page.tsx` | Modify | 152 LOC | Attach `storefront-aurora storefront-aurora-journal` on JournalFeedPage wrapper |
| `src/app/journal/[slug]/page.tsx` | Modify | 166 LOC | Attach `storefront-aurora storefront-aurora-article` on JournalArticlePage wrapper |
| `src/app/cart/page.tsx` | Modify | 27 LOC | Attach `storefront-aurora storefront-aurora-cart` on CartPage wrapper |
| `src/app/bespoke/page.tsx` | Modify | 62 LOC | Attach `storefront-aurora-noir`, transparent hero section, and brand ember/coral hero glow |
| `src/components/home/BrandManifesto.tsx` | Kept Original | 210 LOC | Preserve original `--accent` (`20%`) center glow unchanged per user feedback |
| `src/components/home/EditorialTeasers.tsx` | Modify | 81 LOC | Replace Bespoke column wash with soft brand ember radial corner highlight |
| `src/components/home/VideoStoryHero.tsx` | Modify | 242 LOC | Replace scroll `setState` with direct DOM refs & pause off-screen hero video |
| `src/components/home/HeroVideoCanvas.tsx` | Modify | 141 LOC | Wrap in `React.memo` for scroll/playback stability |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | 197 LOC | Remove `backdrop-blur-md`; memoize pricing, WhatsApp URLs, and step handlers |
| `src/components/bespoke/BespokeStepperHeader.tsx` | Modify | 82 LOC | Remove `backdrop-blur-md`; wrap in `React.memo` |
| `src/components/bespoke/LiveBottleMockup.tsx` | Modify | 203 LOC | Replace `blur-3xl`, root `drop-shadow-2xl`, and `<feDropShadow>` with radial gradient + memoization |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | 80 LOC | Wrap in `React.memo` and scope `transition-colors` |
| `docs/SESSION_STATE.md` | Modify | — | Log completion & verification evidence at session handoff |
| `CHANGELOG.md` | Modify | — | Record UI atmosphere & scroll performance updates referencing ADR-0033 |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Brand Aurora CSS Tokens, GPU Layer & Per-Page Coordinates
- [x] **1.1 Define Brand & Intensity Variables (`src/app/globals.css`):**
  - Add `--brand-vermilion: #F02400`, `--brand-ember: #F76031`, `--brand-coral: #FF9C5A`, and light-mode `--aura-alpha-1: 9%`, `--aura-alpha-2: 7%`, `--aura-alpha-3: 6%` inside `:root`.
  - Add `[data-theme="dark"]` intensity overrides (`--aura-alpha-1: 24%`, `--aura-alpha-2: 18%`, `--aura-alpha-3: 15%`).
- [x] **1.2 Add GPU-Composited Fixed Pseudo-Layer, Per-Page Presets & Forced Colors Rule (`src/app/globals.css`):**
  - Mount radial gradients onto `.storefront-aurora::before` and `.storefront-aurora-noir::before` (`position: fixed; inset: 0; z-index: -1; pointer-events: none; transform: translateZ(0); will-change: transform;` inside `isolation: isolate` wrapper) parameterized by `--aura-{1..3}-{w,h,x,y}`.
  - Add `.storefront-aurora-{catalog,product,journal,article,cart}` presets and `@media (forced-colors: active)` `display: none` reset.
  - **Verification Gate 1:** Visually confirm valid CSS token syntax; run `npx tsc --noEmit`.

### Phase 2: Storefront Page Shell Attachment (7 Routes)
- [x] **2.1 Apply `.storefront-aurora` + Page Coordinate Presets to Theme-Adaptive Pages:**
  - `src/app/page.tsx` (`storefront-aurora`), `catalog/page.tsx` (`storefront-aurora-catalog`), `products/[slug]/page.tsx` (`storefront-aurora-product`), `journal/page.tsx` (`storefront-aurora-journal`), `journal/[slug]/page.tsx` (`storefront-aurora-article`), `cart/page.tsx` (`storefront-aurora-cart`).
- [x] **2.2 Apply `.storefront-aurora-noir` to Fixed-Dark `/bespoke`:**
  - `src/app/bespoke/page.tsx` (including transparent hero section overlay).
  - **Verification Gate 2:** `npm run drift:check` (`✅ No drift detected` & every `.tsx` strictly `< 250 LOC`).

### Phase 3: Localized Glows & Storefront Scroll/Render Performance Hardening
- [x] **3.1 Preserve `src/components/home/BrandManifesto.tsx` & `.manifesto-section`:**
  - Keep original `--accent` (`20%`) `glowRef` halo and `content-visibility: auto` containment unchanged.
- [x] **3.2 Harmonize `src/app/bespoke/page.tsx` & `src/components/home/EditorialTeasers.tsx`:**
  - Update `/bespoke` hero overlay to `--brand-vermilion` / `--brand-coral` and replace `EditorialTeasers` `bg-[var(--accent)]/[0.04]` with `--brand-ember` radial corner glow.
- [x] **3.3 Optimize Homepage & `/bespoke` Runtime Performance (`ADR-0023`):**
  - Replace `.pcard-glow` `filter: blur(28px)` with soft multi-stop `radial-gradient()`.
  - Refactor `VideoStoryHero.tsx` to update acts via direct DOM refs (`rAF` + `IntersectionObserver`) with `React.memo` on `HeroVideoCanvas.tsx` and off-screen pause.
  - Remove `backdrop-blur-md` panels on `/bespoke`, replace `blur-3xl` / SVG filters in `LiveBottleMockup.tsx`, and memoize `BespokeCoordinator.tsx`, `BespokeStepperHeader.tsx`, and `PyramidNoteCard.tsx`.

### Phase 4: Full Verification & Session Documentation
- [x] **4.1 Full Verification Suite:**
  - Run `npm run drift:check && npm test && npm run build:check`.
  - Confirm `85/85` test pass (`0` failures), `tsc --noEmit` & `next build` compile cleanly (`41/41` routes).
- [x] **4.2 Update `docs/SESSION_STATE.md`, `CHANGELOG.md`, ADR-0033, Spec & Plan.**

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Light mode muted text (`#6B6B6A`) contrast dips below 4.5:1 | Cap Light Mode peak core alpha strictly at `9%` (`~#FDEBE8` worst-case core over `#FFFFFF` stays `>= 4.6:1` against `#6B6B6A`). |
| `background-attachment: fixed` triggers per-frame scroll repaints | Render radial gradients on a GPU-composited `position: fixed; z-index: -1; transform: translateZ(0)` `::before` layer inside `isolation: isolate`, eliminating scroll-time repaints. |
| Overlapping blur passes on `/bespoke` & homepage stall scroll FPS | Eliminate `filter: blur()` on `.storefront-aurora*`, `.pcard-glow`, and `LiveBottleMockup`, and strip stacked `backdrop-blur-md` panels on `/bespoke`. |
| Vertical stretching on long pages (`/`, `/catalog`, `/journal`) | Anchor gradients in viewport coordinates (`position: fixed`) with `clamp(...px, ...vw/vh, ...px)` elliptical bounds and dedicated per-page presets. |
