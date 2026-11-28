# Implementation Plan: Gender-Only Catalog Taxonomy & Full Removal of Product Categories

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** [2026-11-28-gender-only-taxonomy-and-category-purge-design.md](../specs/2026-11-28-gender-only-taxonomy-and-category-purge-design.md)  
**Refs:** ADR-0037 (Supersedes ADR-0021 in part; refines ADR-0024 & ADR-0020)

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Actual LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261128000002_drop_legacy_product_categories.sql` | Create | 7 `.sql` | Idempotent `DROP TABLE IF EXISTS public.product_categories, public.categories CASCADE` |
| `src/types/index.ts` | Modify | 233 LOC | Remove `Category` interface and `Product.categories` while preserving `GENDERS`, `Gender`, and minimal compatibility alias |
| `src/lib/catalog.ts` | Modify | 224 LOC | Remove `getAllCategories` / `MOCK_CATEGORIES` re-exports; update `filterProducts(gender?, note?)` |
| `src/lib/catalog-mutations.ts` | Modify | 225 LOC | Remove `MOCK_CATEGORIES`, `categorySlugs`, `product_categories` pivot writes, and `categories` mock assignment |
| `src/components/catalog/GenderFilter.tsx` | Create | 94 LOC | Canonical gender tab bar (`Semua Gender | Unisex | Pria | Wanita`) with gliding active underline |
| `src/components/catalog/CategoryFilter.tsx` | Delete | 0 LOC | Replaced cleanly by `GenderFilter.tsx` |
| `src/components/catalog/CatalogViewer.tsx` | Modify | 132 LOC | Remove `categories` prop; use `selectedGender` + `(product.gender \|\| product.category)`; update eyebrow to `Etalase` |
| `src/app/catalog/page.tsx` | Modify | 56 LOC | Remove `getAllCategories()` call and `categories` prop; update title & hero copy |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | 40 LOC | Remove `Kategori` link tab |
| `src/components/admin/CatalogTable.tsx` | Modify | 167 LOC | Rename `Kategori` column & search to `Gender`; display formatted gender label (`Unisex` / `Pria` / `Wanita`) |
| `src/app/admin/products/new/page.tsx` | Modify | 31 LOC | Remove `getAllCategories()` call & `availableCategories` prop |
| `src/app/admin/products/[id]/edit/page.tsx` | Modify | 89 LOC | Remove `getAllCategories()` call & `availableCategories` prop |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | 234 LOC | Remove `Category`, `availableCategories`, and `categorySlugs` state/props |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | 177 LOC | Remove `Kategori Koleksi` multi-pill section & coupling logic; retain single `Gender *` `<Select>` |
| `src/app/admin/categories/page.tsx`, `CategoryTable.tsx`, `CategoryModal.tsx`, `src/actions/categories.ts`, `src/lib/categories.ts`, `tests/categories.test.ts` | Delete | 0 LOC | Remove entire dead Product Categories CRUD route, actions, store, and tests |
| `CHANGELOG.md`, `docs/SESSION_STATE.md`, Spec & Plan docs | Modify | — | Sync status `Implemented` / `Complete` and verify gates |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Database Migration, SSOT Types & Data/Mutation Layer (`4` files)
- [x] **1.1 SQL Drop Migration (`supabase/migrations/20261128000002_drop_legacy_product_categories.sql`):**
  - Drop `public.product_categories` and `public.categories` safely with `IF EXISTS ... CASCADE`.
- [x] **1.2 SSOT & Data Layer Cleanup (`src/types/index.ts`, `src/lib/catalog.ts`, `src/lib/catalog-mutations.ts`):**
  - Remove `Category` and `Product.categories` from `src/types/index.ts`.
  - Remove `getAllCategories` / `MOCK_CATEGORIES` imports/re-exports from `src/lib/catalog.ts` & `src/lib/catalog-mutations.ts`.
  - Refactor `filterProducts(gender?, note?)` and strip `categorySlugs` + `product_categories` writes.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/catalog.test.ts tests/admin-catalog.test.ts tests/smoke.test.ts` passed (`12/12`, `fail 0`).

### Phase 2: Storefront `/catalog` Gender Filter Refactor (`4` files)
- [x] **2.1 Create `GenderFilter.tsx` & Retire `CategoryFilter.tsx`:**
  - Build `GenderFilter.tsx` (`94` LOC) mapped directly to `GENDERS` (`Semua Gender | Unisex | Pria | Wanita`), preserving smooth sliding underline and accessible `aria-pressed` semantics.
- [x] **2.2 Update `CatalogViewer.tsx` & `src/app/catalog/page.tsx`:**
  - Strip `categories` / `getAllCategories()`, change eyebrow `"Koleksi"` $\rightarrow$ `"Etalase"`, filter purely via `(product.gender || product.category)?.toUpperCase() === selectedGender`, and reset `selectedGender` on empty state clear.

### Phase 3: Admin Unification & Dead Category CRUD Removal (`12` files)
- [x] **3.1 Clean Product Form & Routes (`ProductFormCoordinator.tsx`, `BasicInfoFields.tsx`, `products/new`, `products/[id]/edit`):**
  - Remove `availableCategories`, `categorySlugs`, and the `Kategori Koleksi` UI block while leaving `Gender *` `<Select>` intact.
- [x] **3.2 Clean Admin Nav & Table (`AdminHeaderTabs.tsx`, `CatalogTable.tsx`):**
  - Remove `"Kategori"` tab and switch `"Kategori"` table column/search/pill to `"Gender"`.
- [x] **3.3 Delete Dead Category CRUD Stack:**
  - Remove `src/app/admin/categories/page.tsx`, `CategoryTable.tsx`, `CategoryModal.tsx`, `src/actions/categories.ts`, `src/lib/categories.ts`, and `tests/categories.test.ts`.
  - **Verification Gate 3:** Regenerated `.next/types` and verified `tsc --noEmit` (`0` errors).

### Phase 4: Verification Gates & Documentation Sync
- [x] **4.1 Clean Cache, Orphan Scan & Triple Verification Gates:**
  - Verified zero residual category taxonomy references via `rg`, and ran `npm run drift:check`, `npm test` (`81/81`, `fail 0`), and `npm run build:check` (`40/40` routes).
- [x] **4.2 Update Documentation:**
  - Marked Spec `Implemented`, Plan `Complete`, and updated `CHANGELOG.md` + `docs/SESSION_STATE.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Dangling imports cause `tsc --noEmit` failure mid-cleanup | Delete `lib/categories.ts`, `actions/categories.ts`, and `/admin/categories` only after removing all imports in `src/lib/`, `/catalog`, and `/admin/products/*`. |
| Stale Next.js types or chunks in `.next/dev` after route/component deletion | Delete `.next/dev` (`rm -rf .next/dev`) prior to `build:check` and dev server checks. |
| Breaking `tests/smoke.test.ts` or `tests/catalog.test.ts` compatibility aliases | Preserve `GENDER_CATEGORIES` / optional `Product.category?: Gender` read-compat alias on `Product` while cleanly removing all `Category` / `categories` taxonomy artifacts. |
