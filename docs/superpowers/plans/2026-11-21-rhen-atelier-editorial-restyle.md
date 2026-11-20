# Implementation Plan: Rhen Atelier Editorial Restyle across Public Routes

- **Status:** Implemented & Verified
- **Date:** 2026-11-21
- **Refs:** ADR-0012, Spec `docs/superpowers/specs/2026-11-21-rhen-atelier-editorial-restyle-design.md`

---

## 1. Scope & Execution Phases

### Phase 1: Product Detail Page Restyle (`/products/[slug]`)
- [x] Eliminate gallery outer card container in `src/components/product/ProductGallery.tsx`.
- [x] Scale product title up to serif 7xl/8xl and implement inline `ProductNotesTable.tsx`.
- [x] Wrap `params` reading inside `<Suspense fallback={<ProductDetailSkeleton />}>` in `src/app/products/[slug]/page.tsx`.
- [x] Retain dual WhatsApp CTA actions in `src/components/product/ProductDetailClient.tsx`.
- **Gate:** `npm run build:check` passing.

### Phase 2: Catalog Page Filter Restyle (`/catalog`)
- [x] Remove outer filter card wrapper in `src/components/catalog/CatalogViewer.tsx`.
- [x] Convert category pills into minimal mono tabs in `src/components/catalog/CategoryFilter.tsx`.
- [x] Replace horizontal scroller with flex-wrapping tag list and disclosure toggle in `src/components/catalog/FragranceNoteFilter.tsx`.
- **Gate:** `npm run build:check` passing.

### Phase 3: Bespoke Page Restyle (`/bespoke`)
- [x] Add atmospheric radial glow and editorial headline in `src/app/bespoke/page.tsx`.
- [x] Transform bespoke creation process into unboxed numbered vertical timeline with 1px hairline.
- [x] Unify WhatsApp consultation action button with `↗`.
- **Gate:** `npm run build:check` passing.

### Phase 4: Journal Pages Restyle (`/journal`)
- [x] Correct invalid `.svg` cover image paths to real `.jpeg` assets in `src/lib/mock-journal.ts`.
- [x] Implement pure `formatArticleDate()` helper in `src/lib/journal.ts`.
- [x] Restyle archive spread with full-bleed featured cover and hairline-separated historical list in `src/app/journal/page.tsx` and `src/app/journal/[slug]/page.tsx`.
- **Gate:** `npm test` & `npm run build:check` passing.

---

## 2. File Manifest

| File | Action | LOC |
| :--- | :--- | :--- |
| `src/app/products/[slug]/page.tsx` | edit | 162 |
| `src/components/product/ProductGallery.tsx` | edit | 78 |
| `src/components/product/ProductNotesTable.tsx` | edit | 72 |
| `src/components/catalog/CatalogViewer.tsx` | edit | 148 |
| `src/components/catalog/CategoryFilter.tsx` | edit | 44 |
| `src/components/catalog/FragranceNoteFilter.tsx` | edit | 75 |
| `src/app/bespoke/page.tsx` | edit | 182 |
| `src/lib/mock-journal.ts` | edit | 108 |
| `src/lib/journal.ts` | edit | 48 |
| `src/app/journal/page.tsx` | edit | 138 |
| `src/app/journal/[slug]/page.tsx` | edit | 158 |

---

## 3. Verification Checklist

- [x] `npm run drift:check` → No drift detected.
- [x] `npm test` → 40/40 tests pass.
- [x] `npm run build:check` → 30/30 pages prerender successfully.
- [x] Zero emojis in touched files.
- [x] All touched files strictly < 250 LOC.

