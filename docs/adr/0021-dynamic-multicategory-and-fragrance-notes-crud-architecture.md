# ADR 0021: Dynamic Multi-Category & Fragrance Notes CRUD Architecture

- **Status:** Superseded in part by ADR-0037 (2026-11-28) — Product Categories CRUD and `product_categories` pivot removed in favor of Gender-only classification; Master Fragrance Notes CRUD & `product_notes` remain Accepted
- **Date:** 2026-11-23
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0003, ADR-0007, ADR-0016, ADR-0019, ADR-0020

---

## 1. Context & Business Problem

In FRG Parfume, the catalog showcases bespoke artisan perfumes with olfactive notes and marketing categories. 
Currently:
1. **Hardcoded Category Enum**: Product categories are constrained to a fixed database enum and TypeScript union (`UNISEX`, `MEN`, `WOMEN`). Store curators cannot add seasonal, collection-based, or format-based categories (e.g. "Discovery Set", "Artisanal Ouds", "Extrait de Parfum", "Limited Edition") from the admin dashboard without altering database schema constraints and application source code.
2. **Missing Master Notes Management**: While a normalized `public.fragrance_notes` table exists in PostgreSQL (`ADR-0001`), there is no dedicated management interface (CRUD) in the admin backoffice. Curators must re-type note names manually as free-text strings on product forms, leading to potential typos, inconsistent naming (e.g. "Bergamot" vs "bergamotte"), and inability to update or reorganize notes centrally.
3. **Rigid Single-Category Restriction**: Modern fragrance merchandising requires flexible classification where a single product can belong to multiple categories simultaneously (e.g. a perfume can be both "Unisex" and "Discovery Set").

The system requires full CRUD autonomy in the backoffice for both Categories (with multi-category assignment) and Fragrance Notes, with deletion safeguards and zero performance degradation on the public storefront.

---

## 2. Options Considered

### Option 1: Unified Taxonomy Hub with Single-Category (1:N)
Consolidate Category and Note management into a single `/admin/taxonomies` tab with 1:N category relationship on products.
- *Trade-offs*: Simple database schema, but prevents a product from belonging to multiple categories (e.g. cannot be tagged as both "Unisex" and "Best Seller").

### Option 2 (Selected): Multi-Category Many-to-Many (N:N Pivot) + Dedicated Top-Level Admin Tabs
- **Database Architecture**:
  - `public.categories` master table with `slug`, `name`, `description`, `display_order`, `is_active`.
  - `public.product_categories` pivot table (`product_id`, `category_id`) enabling N:N category assignment.
  - `public.fragrance_notes` master table (`id`, `name`, `description`, `olfactory_family`) with `public.product_notes` pivot.
- **Admin Navigation**: Dedicated top-level tabs in `AdminHeaderTabs.tsx`:
  - `Katalog Wewangian` (`/admin`)
  - `Kategori` (`/admin/categories`)
  - `Catatan Aroma` (`/admin/notes`)
  - `Jurnal & Esai` (`/admin/journal`)
- **Product Form**: Multi-select category pills and master-note autocomplete in `ProductFormCoordinator.tsx`.

### Option 3: In-Form Tagging Only (No Dedicated Master Management)
Allow typing new categories and notes directly inside the product form with auto-upsert into pivot tables.
- *Trade-offs*: Avoids dedicated CRUD pages, but gives curators zero central control over editing note typos, reorganizing category display orders, or viewing cross-catalog usage stats.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Unified 1:N | Option 2: N:N Pivot + Dedicated Tabs [WINNER] | Option 3: In-Form Tagging Only |
| :--- | :--- | :--- | :--- |
| **Catalog Tagging Flexibility** | Limited (1 Category/Product) | **Maximum (Multi-Category N:N)** | High (Ad-hoc) |
| **Curator Autonomy & Visibility** | Moderate (Nested under hub) | **High (Direct 1-click access per domain)**| Low (No central management) |
| **Data Integrity & Typo Control** | High | **High (Master table + Deletion Guard)** | Poor (Frequent typos) |
| **Query Complexity** | Low | **Balanced (Standard PostgREST nested query)**| Moderate |
| **Public Storefront SSG / PPR** | 100% Preserved | **100% Preserved (Cached SSG + Revalidate)**| 100% Preserved |

---

## 4. Decision: Option 2 — Multi-Category Many-to-Many & Dedicated Admin Tabs

We adopt Option 2. Both Categories and Fragrance Notes become first-class domain entities with full backoffice CRUD interfaces, backed by normalized PostgreSQL relational tables in Supabase.

### 4.1 Relational Schema Contracts

1. **`public.categories` Table**:
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `slug TEXT UNIQUE NOT NULL`
   - `name TEXT NOT NULL`
   - `description TEXT`
   - `display_order INT NOT NULL DEFAULT 0`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`

2. **`public.product_categories` Pivot Table**:
   - `product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE`
   - `category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT`
   - `PRIMARY KEY (product_id, category_id)`

3. **`public.fragrance_notes` Table (Extended)**:
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `name TEXT UNIQUE NOT NULL`
   - `description TEXT`
   - `olfactory_family TEXT` (e.g. Woody, Floral, Oriental, Fresh, Gourmand)
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`

4. **`public.product_notes` Pivot Table (ADR-0001)**:
   - `product_id UUID REFERENCES public.products(id) ON DELETE CASCADE`
   - `note_id UUID REFERENCES public.fragrance_notes(id) ON DELETE RESTRICT`
   - `note_type TEXT CHECK (note_type IN ('TOP', 'MIDDLE', 'BASE'))`
   - `story_tagline TEXT`, `story_paragraph TEXT`
   - `PRIMARY KEY (product_id, note_id, note_type)`

### 4.2 Deletion Safeguards (Integrity Guard Contract)
- **Constraint Rule**: Foreign keys from pivot tables to master tables use `ON DELETE RESTRICT`.
- **UI Guard**: Server Actions (`deleteCategoryAction`, `deleteNoteAction`) count active product references before deletion. If references exist (> 0), the action rejects with a clear human-readable error explaining which products still depend on this entity, preventing broken catalog links.
- **Soft Deactivation**: Categories support `is_active = false` to hide them from the public storefront without severing historical product associations.

### 4.3 Backward Compatibility & SSOT Invariants
- `src/types/index.ts` remains the Single Source of Truth:
  - Add `Category` interface.
  - Update `Product` to include `categories: Category[]` (with legacy fallback to primary category).
  - All components strictly respect the `< 250 LOC` file size invariant.
  - Revalidation calls (`revalidatePath('/catalog')`, `revalidatePath('/')`, `revalidatePath('/admin')`) ensure instant public reflection upon save.

---

## 5. Failure & Edge-Case Behavior

| Failure Mode | System Behavior |
| :--- | :--- |
| Deleting Category currently in use by active products | Server action aborts; UI displays alert: *"Kategori masih terhubung dengan X produk. Pindahkan produk terlebih dahulu."* |
| Renaming Fragrance Note | Update query mutates master note record; all linked products and pyramid views update immediately. |
| Duplicate Slug Creation | Slugs are auto-generated via `slugify()` with conflict check; notifies curator if slug is already taken. |
| Supabase offline / Local Mock mode | Seamless fallback to `MOCK_CATEGORIES` and `MOCK_FRAGRANCE_NOTES` in memory without 500 errors. |

---

## 6. Consequences

### Positive
- Curators have 100% autonomy to create seasonal marketing categories and standardize perfume pyramid notes.
- Perfumes can be merchandised across multiple collections simultaneously.
- Public storefront filters (`CategoryFilter.tsx` and `FragranceNoteFilter.tsx`) automatically reflect curated master data.

### Accepted Trade-Offs / Debt
- Migration required to backfill existing products' `category` string column into `public.categories` and `public.product_categories`.
- Nested queries in `lib/catalog.ts` will fetch both categories and notes via PostgREST relations.


