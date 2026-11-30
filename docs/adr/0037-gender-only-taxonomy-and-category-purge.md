# ADR-0037: Gender-Only Catalog Taxonomy & Full Removal of Product Categories

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0020, ADR-0021 (Superseded in part), ADR-0024, ADR-0032

---

## 1. Context & Business Problem

Under `ADR-0021` and `ADR-0024`, FGR Parfums maintained two parallel classification systems on products:
1. **`product.gender` (`UNISEX | MEN | WOMEN`):** Single wearer classification stored on `public.products.gender`, displayed on product cards, product detail pages, and journal links, and edited via `Gender *` dropdown in `BasicInfoFields.tsx`.
2. **`product.categories[]` (`categories` + `product_categories` pivot):** Many-to-many dynamic collection taxonomy managed under `/admin/categories`, edited via `Kategori Koleksi` pills in `BasicInfoFields.tsx`, and powering tabs on `/catalog`.

In practice, FGR Parfums operates strictly with Gender classification (`Unisex`, `Pria`, `Wanita`) and has no merchandising collections (`Koleksi`). Having both fields created severe operational UX friction:
- Default `MOCK_CATEGORIES` (`Unisex`, `Pria`, `Wanita`) duplicated the `Gender *` dropdown directly beneath it in `/admin/products/new` and `/admin/products/[id]/edit`.
- Selecting a `Kategori Koleksi` pill one-way mutated `Gender`, whereas changing `Gender` did not synchronize `Kategori Koleksi`.
- Live product read queries (`catalog.ts`, `/admin/page.tsx`, `/admin/products/[id]/edit/page.tsx`) omitted `product_categories` joins, resetting edit form chips to `[gender.toLowerCase()]` on load while `/catalog` filtered against `(product.category || product.categories)`.

The business owner explicitly chose to permanently eliminate `Kategori Koleksi` (`public.categories` & `public.product_categories`) across UI, backend, domain types, and PostgreSQL, unifying product classification strictly around `Gender` (`UNISEX | MEN | WOMEN`).

---

## 2. Options Considered

### Option 1: App-Layer Category Removal Only (Keep PostgreSQL Tables Dormant)
- Remove `/admin/categories`, `Kategori Koleksi` pills, and switch `/catalog` filter to `gender`, but leave `public.categories` and `public.product_categories` untouched in Supabase SQL.
- **Pros:** Non-destructive database posture; trivially reversible if collections return later.
- **Cons:** Leaves unused tables, foreign keys, and legacy schema surface in PostgreSQL diverging from the codebase.

### Option 2: Full Hard Removal Across Codebase & Database (Chosen)
- Execute end-to-end cleanup across UI, Server Actions, libraries, domain types, unit tests, and PostgreSQL:
  - Run an idempotent Supabase migration (`DROP TABLE IF EXISTS public.product_categories CASCADE; DROP TABLE IF EXISTS public.categories CASCADE;`).
  - Remove `/admin/categories`, `CategoryTable.tsx`, `CategoryModal.tsx`, `src/actions/categories.ts`, `src/lib/categories.ts`, and `tests/categories.test.ts`.
  - Remove `Kategori` tab from `AdminHeaderTabs.tsx` and strip `Kategori Koleksi` (`categorySlugs`, `availableCategories`) from `BasicInfoFields.tsx`, `ProductFormCoordinator.tsx`, and product pages.
  - Refactor `/catalog` (`CatalogViewer.tsx`, `GenderFilter.tsx` / `CategoryFilter.tsx`, `src/app/catalog/page.tsx`, `filterProducts()` in `src/lib/catalog.ts`) and `CatalogTable.tsx` to classify and filter exclusively by `product.gender` (`UNISEX | MEN | WOMEN`).

### Option 3: UI-Only Switch (Hide Admin Tab & Pills, Keep Category Code Dormant)
- Hide `Kategori` nav tab and form pills while retaining `/admin/categories`, `src/lib/categories.ts`, and `tests/categories.test.ts`.
- **Pros:** Avoids deleting tested code.
- **Cons:** Leaves unreachable ghost routes and dead modules in the production bundle.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: App Cleanup Only | Option 2: Full Stack + DB Purge (Chosen) | Option 3: UI-Only Switch |
| :--- | :--- | :--- | :--- |
| **Business & UX Clarity** | High (clean UI) | **Maximum — 100% single source of truth from DB to UI** | Moderate (ghost route persists) |
| **Engineering & Maintenance Burden** | Low (app clean, DB dormant) | **Zero ongoing drift or unused taxonomy code/tables** | Poor (dead code & tests linger) |
| **Data Integrity & Reversibility** | Highest (DB preserved) | **Irreversible `DROP TABLE` (explicitly accepted by owner)** | Highest (code + DB preserved) |

---

## 4. Decision & Architectural Contracts

We adopt **Option 2: Full Hard Removal Across Codebase & Database (`DROP TABLE`)**:
1. **Single Taxonomy Invariant:** `GENDERS = ['UNISEX', 'MEN', 'WOMEN']` (`product.gender`) is the sole product-level classification across Storefront (`/catalog`, product cards, detail pages), Backoffice (`/admin` table & forms), and Supabase PostgreSQL.
2. **Scoped Deletion Boundary:** Removal strictly targets **product collections (`categories` / `product_categories`)**. Unrelated domain taxonomies—editorial `JournalCategory` (`PROVENANCE`, `OLFACTIVE_GUIDE`, `RITUAL`, `CRAFT`) and pyramid `NoteCategoryCode` (`ALL`, `TOP`, `HEART`, `BASE`)—remain completely untouched.
3. **Database Migration Hygiene:** SQL cleanup uses `DROP TABLE IF EXISTS ... CASCADE` so both fresh database resets and previously provisioned Supabase instances converge cleanly without errors.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Permanently eliminates UI duplication between `Kategori Koleksi` and `Gender *` in product administration and prevents filter mismatch on `/catalog`.
- Removes unused Server Actions, modal/table components, pivot writes, and dormant SQL tables, simplifying maintenance and keeping files well below `< 250 LOC`.

### Accepted Negative Consequences
- Executing `20261128000002_drop_legacy_product_categories.sql` permanently deletes any rows stored in `public.categories` and `public.product_categories`.
- If curated seasonal collections (*Limited Edition*, *Discovery Set*) are ever desired in the future, a brand-new additive migration and UI slice must be authored from scratch.
