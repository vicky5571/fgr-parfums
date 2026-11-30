# ADR 0024: Taxonomy Nomenclature Unification and Full-Stack Gender Schema Refactor

- **Status:** Accepted
- **Date:** 2026-11-23
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0021, ADR-0022

---

## 1. Context & Business Problem

Across FGR Parfums, the term *"Kategori"* (Category) historically suffered from severe semantic overloading, referring simultaneously to three completely unrelated concepts:
1. **Product Gender Classification:** Unisex, Pria (Men), Wanita (Women) was labeled as `"Kategori Gender"` in the UI and stored as `category` on `public.products` (ADR-0001).
2. **Olfactory Note Groupings:** Fragrance families (Citrus, Woody, Floral, Oriental, etc.) were colloquially referred to as `"Kategori Aroma"`.
3. **Dynamic Storefront Taxonomy:** Collection tags (e.g. *Koleksi Nusantara, Extrait de Parfum, Signature Series*) managed in `/admin/categories` (ADR-0021) as `Category` and `product.categories`.

This ambiguity caused operational confusion for backoffice store administrators and violated the Single Source of Truth (SSOT) domain modeling principles. In luxury perfumery, *"Category"* should exclusively describe storefront product collections and taxonomy, while the wearer spectrum is universally termed *"Gender"*, and aroma groupings are strictly *"Olfactory Families"* (*Famille Olfactive*).

The business requirement is to execute a full-stack unification so that **"Category" exists in only one concept across the entire stack**, while gender classification is cleanly migrated to `gender` from the database layer to the UI.

---

## 2. Options Considered

### Option 1: Surface-Layer UI & Label Disambiguation Only
Change UI labels (`"Kategori Gender"` -> `"Gender"`) while leaving the underlying Supabase database column named `category`.
- Low technical risk with zero database schema migrations.
- Leaves cognitive dissonance in the codebase: developers must remember that `product.category` means gender, while `product.categories` means collection categories. Violates clean SSOT.

### Option 2: Full-Stack Renaming & Database Column Migration (Chosen)
Execute an end-to-end refactoring across all layers of the stack:
- **Database Schema:** Rename column `category` to `gender` in `public.products` via SQL migration.
- **SSOT Domain Models (`src/types/index.ts`):** Update `Product.category` -> `Product.gender: Gender`, define `export type Gender = 'UNISEX' | 'MEN' | 'WOMEN'`.
- **Data Access & Mappers (`src/lib/`):** Update relational mapping (`row.gender`), memory mock data, and catalog filters.
- **Server Actions & Forms:** Update payload keys in `src/actions/products.ts` and form binding in `BasicInfoFields.tsx`.
- **Aroma Families:** Standardize all note labels to `"Famili Olfaktori"` without any "kategori" references.

### Option 3: Composite Nomenclature
Retain the word "Kategori" with compound prefixes everywhere (e.g. "Kategori Produk", "Kategori Gender", "Kategori Aroma").
- Rejected by stakeholder: does not fulfill the requirement to reserve the term "Kategori" exclusively for one domain concept.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: UI-Only Disambiguation | Option 2: Full-Stack Database Refactor (Chosen) | Option 3: Composite Nomenclature |
| :--- | :--- | :--- | :--- |
| **Cognitive Simplicity** | Poor (code uses `category` for gender and `categories` for taxonomy) | **Ideal (100% clean SSOT across entire architecture)** | Moderate (still verbose and ambiguous) |
| **Perfumery Industry Standards** | Moderate | **Maximum alignment with Haute Parfumerie conventions** | Poor |
| **Implementation Risk** | Near Zero | Low-to-Moderate (requires DDL column rename and test suite update) | Near Zero |
| **Database Migration Required** | No | **Yes (`ALTER TABLE public.products RENAME COLUMN category TO gender;`)** | No |
| **Long-Term Maintainability** | Technical debt accepted | **Zero technical debt, eliminates semantic overloading permanently** | High maintenance burden |

---

## 4. Decision & Architectural Contracts

We adopt **Option 2: Full-Stack Renaming & Database Column Migration**.

### 4.1 Single Source of Truth (`src/types/index.ts`)
```typescript
export const GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type Gender = (typeof GENDERS)[number];

// Backward-compatible alias for existing imports
export type GenderCategory = Gender;
export const GENDER_CATEGORIES = GENDERS;

export interface Product {
  id: string;
  slug: string;
  name: string;
  gender: Gender; // Formerly category
  tagline: string;
  description: string;
  // ...
  categories?: Category[]; // The ONLY field carrying the word 'category'
}
```

### 4.2 Database DDL Contract (`supabase/migrations/20261123_rename_product_category_to_gender.sql`)
```sql
-- Safe transactional migration
BEGIN;

ALTER TABLE public.products
  RENAME COLUMN category TO gender;

-- Update or recreate check constraint if exists
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_category_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_gender_check
  CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN'));

COMMIT;
```

---

## 5. Failure Modes & Operational Resilience

1. **In-Flight Reads During Migration:**
   - Supabase column rename executes with an exclusive table lock for `< 10ms`.
   - Data access mappers in `src/lib/catalog.ts` will support dual-reading (`row.gender || row.category`) during the deployment window to guarantee zero downtime.
2. **Mock Data & In-Memory Fallback:**
   - `src/lib/catalog.ts` mock products must all be updated from `category:` to `gender:`.
3. **Form State Synchronization:**
   - Admin `ProductFormCoordinator` and `BasicInfoFields` must bind directly to `product.gender`.

---

## 6. Consequences & Technical Debt Accepted

### Positive
- Resolves semantic ambiguity permanently across the entire codebase, documentation, and user interfaces.
- The term **"Category"** now holds an unambiguous 1:1 definition in the domain model: dynamic product taxonomy managed in `/admin/categories`.
- Full alignment with Haute Parfumerie luxury nomenclature.

### Accepted Cost
- Requires executing a database migration script on Supabase.
- Requires updating existing unit test assertions that inspect `product.category`.
