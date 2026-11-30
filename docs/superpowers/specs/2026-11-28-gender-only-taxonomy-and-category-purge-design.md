# Spec: Gender-Only Catalog Taxonomy & Full Removal of Product Categories

- **Status:** Implemented
- **Date:** 2026-11-28
- **ADR:** [ADR-0037: Gender-Only Catalog Taxonomy & Full Removal of Product Categories](../../adr/0037-gender-only-taxonomy-and-category-purge.md)
- **Supersedes in Part:** [2026-11-23-dynamic-multicategory-and-fragrance-notes-crud-design.md](./2026-11-23-dynamic-multicategory-and-fragrance-notes-crud-design.md) (Product Categories sections only)

---

## 1. Executive Summary

Remove the redundant `"Kategori Koleksi"` (`categories` / `product_categories`) taxonomy across the database, SSOT types, admin backoffice, and public storefront so `product.gender` (`UNISEX | MEN | WOMEN`) serves as the single unambiguous classification for perfumes:
1. Drop `public.product_categories` and `public.categories` via an idempotent SQL migration (`DROP TABLE IF EXISTS ... CASCADE`).
2. Delete the `/admin/categories` route, `CategoryTable`, `CategoryModal`, `src/actions/categories.ts`, `src/lib/categories.ts`, and `tests/categories.test.ts`, and remove the `"Kategori"` tab from `AdminHeaderTabs.tsx`.
3. Remove `Kategori Koleksi` pills (`categorySlugs` / `availableCategories`) from the product form (`BasicInfoFields.tsx`, `ProductFormCoordinator.tsx`, `products/new`, `products/[id]/edit`), leaving **`Gender *`** as the single source of truth, and rename `CatalogTable.tsx`'s `"Kategori"` column to `"Gender"`.
4. Convert `/catalog` (`CatalogPage`, `CatalogViewer.tsx`, `CategoryFilter.tsx` $\rightarrow$ `GenderFilter.tsx`, `filterProducts()`) to filter strictly by `product.gender` (`Semua Gender | Unisex | Pria | Wanita`).

---

## 2. Database Migration (`supabase/migrations/20261128000002_drop_legacy_product_categories.sql`)

```sql
-- Drop legacy multi-category product taxonomy tables (ADR-0037)
DROP TABLE IF EXISTS public.product_categories CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
```

- **Guard & Recovery:** Using `IF EXISTS ... CASCADE` guarantees the migration succeeds cleanly on both fresh local databases (where `categories` was never created in `supabase/migrations/`) and live Supabase instances where manual setup or earlier drafts created those tables. Foreign keys, indexes, triggers, and RLS policies on those tables are cleanly dropped without touching `public.products`, `public.fragrance_notes`, `public.note_categories`, or `public.journal_articles`.

---

## 3. SSOT Types & Data Contracts (`src/types/index.ts`, `src/lib/`)

### 3.1 SSOT Schema (`src/types/index.ts`)
- **Retain:**
  - `export const GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;`
  - `export type Gender = (typeof GENDERS)[number];`
  - Minimal transition compatibility aliases (`GENDER_CATEGORIES`, `GenderCategory`, optional `Product.category?: Gender`) required by legacy row-mapper assertions in `tests/smoke.test.ts`, `tests/catalog.test.ts`, and `tests/admin-catalog.test.ts`.
- **Remove:**
  - `export interface Category { ... }`
  - `categories?: Category[];` on `Product`.

### 3.2 Pure Read & Write Contracts
1. **`src/lib/catalog.ts`:**
   - Remove re-exports `getAllCategories, MOCK_CATEGORIES`.
   - `filterProducts(gender?: string, note?: string): Product[]`:
     - Replace `product.category !== category` with:
       `const productGender = product.gender || product.category;`
       `if (gender && gender !== 'ALL' && productGender !== gender) return false;`
   - Retain `row.gender || row.category || 'UNISEX'` compatibility mapping inside `mapSupabaseRowToProduct`.
2. **`src/lib/catalog-mutations.ts` & `src/actions/catalog.ts`:**
   - Remove `MOCK_CATEGORIES` import and `categorySlugs?: string[]` from `AdminProductInput`.
   - Remove the `supabase.from('product_categories')` delete/insert block and `matchedCategories` / `categories` assignment in `saveProductToDatabase`.
   - Keep writing `gender` directly to `public.products`.
3. **Deleted Category Modules & Revalidation (`revalidateAllCatalogPaths` stays free of `/admin/categories`):**
   - Delete `src/lib/categories.ts`, `src/actions/categories.ts`, and `tests/categories.test.ts`.

---

## 4. UI & UX Specification

### 4.1 Public Catalog (`/catalog`)
- **`src/app/catalog/page.tsx`:**
  - Metadata title: `'Katalog Wewangian — FGR Parfums'`.
  - Hero badge copy: `'Haute Parfumerie · Katalog Wewangian'`.
  - Remove `getAllCategories()` import and call; render `<CatalogViewer initialProducts={products} notes={notes} />`.
- **`src/components/catalog/GenderFilter.tsx` (replacing `CategoryFilter.tsx`):**
  - Props:
    ```typescript
    interface GenderFilterProps {
      selectedGender: string;
      onSelectGender: (gender: string) => void;
    }
    ```
  - Static canonical tabs aligned strictly to `GENDERS` SSOT:
    - `{ key: 'ALL', label: 'Semua Gender' }`
    - `{ key: 'UNISEX', label: 'Unisex' }`
    - `{ key: 'MEN', label: 'Pria' }`
    - `{ key: 'WOMEN', label: 'Wanita' }`
  - Preserve the exact active underline sliding indicator (`indicatorStyle` transform/width animation), `motion-reduce:transition-none`, `aria-pressed`, and semantic theme variables (`--line`, `--ink`, `--muted`, `--accent`).
- **`src/components/catalog/CatalogViewer.tsx`:**
  - Replace `categories?: Category[]` prop with no category prop; state becomes `selectedGender` (`'ALL'` default).
  - Update eyebrow label above `Katalog Wewangian` from `'Koleksi'` $\rightarrow$ **`'Etalase'`**.
  - Filter predicate:
    ```typescript
    if (selectedGender !== 'ALL') {
      const productGender = (product.gender || product.category || 'UNISEX').toUpperCase();
      if (productGender !== selectedGender) return false;
    }
    ```
  - Reset button resets `searchQuery = ''`, `selectedGender = 'ALL'`, `selectedNote = 'ALL'`.

### 4.2 Admin Backoffice (`/admin`)
- **`src/components/admin/AdminHeaderTabs.tsx`:** Remove `isCategories` and `{ href: '/admin/categories', label: 'Kategori', active: isCategories }`.
- **Deleted Admin Category UI:** Delete `src/app/admin/categories/page.tsx`, `src/components/admin/categories/CategoryTable.tsx`, and `src/components/admin/categories/CategoryModal.tsx`.
- **`src/components/admin/CatalogTable.tsx`:**
  - Search placeholder: `'Cari parfum atau gender...'`.
  - Table column header: `'Gender'` (replacing `'Kategori'`).
  - Search & pill badge use formatted `p.gender || p.category || 'UNISEX'` (`UNISEX` $\rightarrow$ `'Unisex'`, `MEN` $\rightarrow$ `'Pria'`, `WOMEN` $\rightarrow$ `'Wanita'`), searchable by both English enum (`men`, `women`, `unisex`) and Indonesian label (`pria`, `wanita`, `unisex`).
- **`src/app/admin/products/new/page.tsx` & `src/app/admin/products/[id]/edit/page.tsx`:** Remove `getAllCategories()` import/fetch and `availableCategories` prop.
- **`src/components/admin/form/ProductFormCoordinator.tsx` & `src/components/admin/form/BasicInfoFields.tsx`:**
  - Drop `Category`, `availableCategories`, `categorySlugs`, and the `Kategori Koleksi` button block completely.
  - Retain the single `Gender *` `<Select>` (`UNISEX` / `MEN` / `WOMEN`) updating `{ gender: val as Gender, category: val as Gender }`.

---

## 5. Failure Modes & Non-Goals

| Scenario / Boundary | System Behavior |
| :--- | :--- |
| Running migration on Supabase where `categories` never existed | `DROP TABLE IF EXISTS ... CASCADE` is a no-op with exit `0`. |
| Legacy bookmarks to `/admin/categories` | Route is removed cleanly (`404` Next.js default) since Option 2 permanently retires product categories. |
| Journal Categories (`PROVENANCE`, etc.) or Note Categories (`ALL`, `TOP`, `HEART`, `BASE`) | **Non-Goal / Untouched** — separate domain tables and components remain unchanged. |
| Product card/detail metadata display | **Unchanged** — `ProductCard.tsx`, `/products/[slug]`, and `/journal/[slug]` already read `product.gender \|\| product.category`. |

---

## 6. Acceptance Criteria & Verification Checklist

- [x] `supabase/migrations/20261128000002_drop_legacy_product_categories.sql` drops `product_categories` and `categories` cleanly with `IF EXISTS ... CASCADE`.
- [x] Zero references remain across `src/` to `CategoryFilter`, `CategoryTable`, `CategoryModal`, `/admin/categories`, `actions/categories`, `lib/categories`, `MOCK_CATEGORIES`, `categorySlugs`, or `product_categories`.
- [x] `AdminHeaderTabs.tsx` displays only `Katalog Wewangian`, `Catatan Aroma`, `Bejana Bespoke`, `Jurnal & Esai`.
- [x] Admin product form (`/admin/products/new`, `/admin/products/[id]/edit`) renders only **`Gender *`** without `Kategori Koleksi` pills.
- [x] Public `/catalog` renders `Etalase` eyebrow and **`Semua Gender | Unisex | Pria | Wanita`** tabs filtering strictly on `product.gender`.
- [x] Verification gates pass after final edits:
  - `npm run drift:check` (`✅ No drift detected`, all files `< 250 LOC`)
  - `npm test` (`fail 0`, `81/81` pass)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors, `40/40` routes)
