# Implementation Plan: Brand Manifesto Parallax

- **Status:** Implemented & Verified
- **Date:** 2026-11-21
- **Refs:** ADR-0013, Spec `docs/superpowers/specs/2026-11-21-brand-manifesto-parallax-design.md`

---

## 1. Execution Phases

### Phase 1: Component Construction (`src/components/home/BrandManifesto.tsx`)
- [x] Create 3-tier visual canvas: Layer 1 (ambient radial glow), Layer 2 (celestial orbit rings SVG), Layer 3 (noise grain filter).
- [x] Implement passive scroll listener throttled with `window.requestAnimationFrame`.
- [x] Wire `IntersectionObserver` to gate animation calculations strictly when the section is in viewport.
- [x] Integrate `prefers-reduced-motion` detection via `window.matchMedia` to disable transforms automatically.
- [x] Add dynamic scroll progress hairline indicator.
- **Gate:** Type check & LOC check (< 200 LOC).

### Phase 2: Integration on Homepage (`src/app/page.tsx`)
- [x] Mount `<BrandManifesto />` on the homepage between `<ProductHighlightShowcase />` and `<EditorialTeasers />`.
- [x] Remove legacy static manifesto copy.
- **Gate:** `npm run build:check` passing.

### Phase 3: Verification
- [x] `npm run drift:check` → No drift detected.
- [x] `npm test` → 40/40 tests pass.
- [x] `npm run build:check` → 30/30 pages prerender successfully.
- [x] Verify zero emoji invariant in all touched files.

---

## 2. File Manifest

| File | Action | LOC |
| :--- | :--- | :--- |
| `src/components/home/BrandManifesto.tsx` | new | 159 |
| `src/app/page.tsx` | edit | 52 |

---

## 3. Verification Checklist

- [x] Parallax drift executes smoothly without frame drops.
- [x] `IntersectionObserver` disconnects on unmount.
- [x] Zero external animation dependencies installed.
- [x] Zero emojis in typography or SVG elements.
- [x] File length strictly < 250 LOC.

