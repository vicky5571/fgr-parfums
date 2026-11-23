# Technical Specification: Taxonomy Nomenclature Unification and Full-Stack Gender Refactor

- **Status:** Draft
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0024: Taxonomy Nomenclature Unification and Full-Stack Gender Schema Refactor](../../adr/0024-taxonomy-nomenclature-unification-and-gender-schema-refactor.md)

---

## 1. Executive Summary

This specification defines the end-to-end engineering contracts for disambiguating taxonomy nomenclature across the entire FRG Parfume stack.

By refactoring the historical product column `category` to `gender` in the database, SSOT types, data mappers, server actions, and backoffice forms, the system permanently eliminates semantic overloading:
1. **"Category"** refers exclusively to dynamic product collection taxonomies (`Category` interface, `product.categories`, and `/admin/categories`).
2. **"Gender"** refers to the wearer classification (`UNISEX`, `MEN`, `WOMEN`).
3. **"Famili Olfaktori"** refers to olfactory fragrance groupings (Citrus, Woody, Floral, Oriental, etc.).

---

## 2. Database Schema & DDL Migration Contract

File: `supabase/migrations/20261123_rename_product_category_to_gender.sql`

```sql
-- Transactional column rename and constraint update
BEGIN;

-- 1. Rename column
ALTER TABLE public.products
  RENAME COLUMN category TO gender;

-- 2. Drop existing check constraint if named products_category_check
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_category_check;

-- 3. Add clean gender check constraint
ALTER TABLE public.products
  ADD CONSTRAINT products_gender_check
  CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN'));

-- 4. Comment documenting SSOT
COMMENT ON COLUMN public.products.gender IS 'Wearer gender spectrum: UNISEX, MEN, WOMEN. Aligned with ADR-0024.';

COMMIT;
```

---

## 3. SSOT Domain Types Contract (`src/types/index.ts`)

```typescript
// Gender Enum and Types
export const GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type Gender = (typeof GENDERS)[number];

// Backward-compatibility aliases during transition
export const GENDER_CATEGORIES = GENDERS;
export type GenderCategory = Gender;

// Product Domain Entity
export interface Product {
  id: string;
  slug: string;
  name: string;
  gender: Gender; // Replaces category
  tagline: string;
  description: string;
  notes: FragrancePyramid;
  startingPrice: number;
  overallStatus: AvailabilityStatus;
  variants: ProductVariant[];
  images: ProductImage[];
  isFeatured?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  category?: Gender; // Temporary optional alias for backward compatibility
  categories?: Category[]; // SSOT dynamic collection taxonomy
}
```

---

## 4. Data Access Layer & Mapper Contracts (`src/lib/catalog.ts`)

### 4.1 Relational Row Mapper
The relational mapper tolerates both column names during the transition:
```typescript
gender: (row.gender || row.category || 'UNISEX') as Gender,
```

### 4.2 In-Memory Mock Products
All mock entries in `INITIAL_PRODUCTS` are updated:
```typescript
gender: 'UNISEX', // Formerly category: 'UNISEX'
```

---

## 5. Admin Backoffice Contracts

1. **`BasicInfoFields.tsx`:**
   - Props interface: receives `gender: Gender`.
   - Select component: `label="Gender *"`, `value={gender}`, `onChange={(val) => onChange({ gender: val as Gender })}`.
2. **`ProductFormCoordinator.tsx`:**
   - State initialization: `gender: initialProduct?.gender || initialProduct?.category || 'UNISEX'`.
3. **`FragranceNoteModal.tsx` & `FragranceNoteTable.tsx`:**
   - Field label strictly uses `"Famili Olfaktori"`.

---

## 6. Acceptance Criteria

- [ ] Database migration script `supabase/migrations/20261123_rename_product_category_to_gender.sql` is created.
- [ ] `Product.gender` is the primary domain field in `src/types/index.ts`.
- [ ] Word "Kategori" exists strictly for dynamic collection taxonomy (`Category`, `categories?: Category[]`).
- [ ] Admin product form renders `"Gender *"` label with options: Unisex, Pria (Men), Wanita (Women).
- [ ] All 53 unit tests pass without regressions.
- [ ] All modified files remain strictly `< 250 LOC`. Zero emojis.

---

## 7. Verification Checklist

1. `npm run drift:check` passes with 0 drift and all files `< 250 LOC`.
2. `npm test` passes 100% (53/53 tests pass).
3. `npm run build:check` compiles cleanly without TypeScript or Next.js build errors.
