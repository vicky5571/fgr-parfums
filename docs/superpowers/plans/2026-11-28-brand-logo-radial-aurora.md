# Implementation Plan: Brand Logo Radial Aurora Storefront Background

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** `docs/superpowers/specs/2026-11-28-brand-logo-radial-aurora-design.md`  
**Refs:** ADR-0033

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/app/globals.css` | Modify | ~315 LOC (`.css`, exempt from 250 JS LOC cap) | Add brand aurora tokens (`--brand-vermilion`, `--brand-ember`, `--brand-coral`), theme opacities (`--aura-alpha-1..3`), `.storefront-aurora`, `.storefront-aurora-noir`, and `forced-colors` rule |
| `src/app/page.tsx` | Modify | 49 LOC | Attach `storefront-aurora` on public HomePage root wrapper |
| `src/app/catalog/page.tsx` | Modify | 57 LOC | Attach `storefront-aurora` on public CatalogPage root wrapper |
| `src/app/products/[slug]/page.tsx` | Modify | 161 LOC | Attach `storefront-aurora` on public ProductDetailPage root wrapper |
| `src/app/journal/page.tsx` | Modify | 152 LOC | Attach `storefront-aurora` on public JournalFeedPage root wrapper |
| `src/app/journal/[slug]/page.tsx` | Modify | 166 LOC | Attach `storefront-aurora` on public JournalArticlePage root wrapper |
| `src/app/cart/page.tsx` | Modify | 27 LOC | Attach `storefront-aurora` on public CartPage root wrapper |
| `src/app/bespoke/page.tsx` | Modify | 62 LOC | Attach `storefront-aurora-noir` on root wrapper & update hero radial highlight to brand palette |
| `src/components/home/BrandManifesto.tsx` | Modify | 210 LOC | Harmonize `.manifesto-glow` radial accent from `--accent` to brand vermilion/ember |
| `src/components/home/EditorialTeasers.tsx` | Modify | 75 LOC | Replace Bespoke column `bg-[var(--accent)]/[0.04]` tint with soft brand ember radial highlight |
| `docs/SESSION_STATE.md` | Modify | — | Log completion & verification evidence at session handoff |
| `CHANGELOG.md` | Modify | — | Record UI atmosphere update referencing ADR-0033 |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Brand Aurora CSS Tokens & Utilities
- [x] **1.1 Define Brand & Intensity Variables (`src/app/globals.css`):**
  - Add `--brand-vermilion: #F02400`, `--brand-ember: #F76031`, `--brand-coral: #FF9C5A`, and light-mode `--aura-alpha-1: 6.5%`, `--aura-alpha-2: 5.5%`, `--aura-alpha-3: 4.5%` inside `:root`.
  - Add `[data-theme="dark"]` intensity overrides (`--aura-alpha-1: 16%`, `--aura-alpha-2: 14%`, `--aura-alpha-3: 11%`).
- [x] **1.2 Add Radial Utilities & Forced Colors Rule (`src/app/globals.css`):**
  - Add `.storefront-aurora` and `.storefront-aurora-noir` using `background-image` + `background-repeat: no-repeat` with `clamp()` bounded radii and `color-mix(in oklab, ...)` stops.
  - Add `@media (forced-colors: active)` rule resetting `background-image: none` for both classes.
  - **Verification Gate 1:** Visually confirm valid CSS token syntax; run `npx tsc --noEmit`.

### Phase 2: Storefront Page Shell Attachment (7 Routes)
- [x] **2.1 Apply `.storefront-aurora` to Theme-Adaptive Pages:**
  - `src/app/page.tsx`, `src/app/catalog/page.tsx`, `src/app/products/[slug]/page.tsx`, `src/app/journal/page.tsx`, `src/app/journal/[slug]/page.tsx`, `src/app/cart/page.tsx`.
- [x] **2.2 Apply `.storefront-aurora-noir` to Fixed-Dark `/bespoke`:**
  - `src/app/bespoke/page.tsx`.
  - **Verification Gate 2:** `npm run drift:check` (`✅ No drift detected` & every `.tsx` strictly `< 250 LOC`).

### Phase 3: Localized Section Glow Harmonization
- [x] **3.1 Harmonize `src/components/home/BrandManifesto.tsx`:**
  - Replace `color-mix(in srgb, var(--accent) 20%, transparent)` on `glowRef` with warm logo vermilion/ember stops.
- [x] **3.2 Harmonize `src/app/bespoke/page.tsx` Hero Overlay:**
  - Replace amber `rgba(251,191,36,0.12)` with `var(--brand-vermilion)` / `var(--brand-coral)` radial light.
- [x] **3.3 Harmonize `src/components/home/EditorialTeasers.tsx` Bespoke Panel:**
  - Replace `bg-[var(--accent)]/[0.04]` wash with asymmetric subtle radial highlight tinted with `var(--brand-ember)`.
  - **Verification Gate 3:** Inspect rendered routes in both Light Mode and Dark Mode if running dev server; check readability & zero clipping.

### Phase 4: Full Verification & Session Documentation
- [x] **4.1 Full Verification Suite:**
  - Run `npm run drift:check && npm test && npm run build:check`.
  - Confirm `85/85` test pass (`0` failures), `tsc --noEmit` & `next build` compile cleanly (`41/41` routes).
- [x] **4.2 Update `docs/SESSION_STATE.md` & `CHANGELOG.md`.**

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Light mode muted text (`#6B6B6A`) contrast dips below 4.5:1 | Cap Light Mode peak core alpha strictly at `6.5%` (`~#FDEFEA` worst-case core over `#FFFFFF` gives `4.76:1` against `#6B6B6A`). |
| Tailwind `bg-[var(--bg)]` / `bg-neutral-950` overrides custom background utility | Restrict `.storefront-aurora*` strictly to `background-image` + `background-repeat: no-repeat` so `bg-*` owns `background-color` without conflict. |
| Mobile Safari scroll FPS drop from full-page blur layers | Strictly forbid `filter: blur()` on root backdrop classes (`ADR-0023`); rely purely on multi-stop `radial-gradient()` gradients. |
| Vertical stretching on long pages (`/`, `/catalog`) | Define gradient ellipse radii using `clamp(...px, ...vw/vh, ...px)` rather than percentage height. |
