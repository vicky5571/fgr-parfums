# Handover: Taxonomy Nomenclature Unification and Full-Stack Gender Refactor

- **Status:** Execution Ready
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0024: Taxonomy Nomenclature Unification and Full-Stack Gender Schema Refactor](../../adr/0024-taxonomy-nomenclature-unification-and-gender-schema-refactor.md)
- **Related Spec:** [Taxonomy Nomenclature Unification Specification](../specs/2026-11-23-taxonomy-nomenclature-unification-design.md)
- **Related Plan:** [Taxonomy Nomenclature Unification Plan](../plans/2026-11-23-taxonomy-nomenclature-unification.md)

---

## 1. File Manifest & "Do Not Touch" Directives

### 1.1 Affected Files
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261123_rename_product_category_to_gender.sql` | Create | DDL column rename with check constraint |
| `src/types/index.ts` | Modify | Introduces `Gender`, updates `Product.gender`, keeps aliases |
| `src/lib/catalog.ts` | Modify | Dual-read relational mapper & updates mock products |
| `src/actions/products.ts` | Modify | Maps form `gender` key in server action |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | Changes label to `"Gender *"` and binds `gender` |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | Binds initial state and mutations to `gender` |
| `tests/catalog.test.ts` | Modify | Updates test assertions from `category` to `gender` |
| `tests/smoke.test.ts` | Modify | Updates smoke test assertions |

### 1.2 "Do Not Touch" Invariants
- **Do NOT modify `JournalArticle.category`:** Journal categories represent editorial rubrics (`craftsmanship`, `editorial`, etc.) and must remain untouched.
- **Do NOT drop existing check constraints without adding new ones:** Guarantee valid gender values (`'UNISEX'`, `'MEN'`, `'WOMEN'`).
- **Do NOT remove `categories?: Category[]`:** The word "category" is exclusively reserved for this dynamic collection relationship.
- **Do NOT exceed 250 LOC:** All modified files must satisfy `< 250 LOC`. Zero emojis.

---

## 2. Step-by-Step Execution Order

### Step 1: Create Database Migration
File: `supabase/migrations/20261123_rename_product_category_to_gender.sql`
```sql
BEGIN;
ALTER TABLE public.products RENAME COLUMN category TO gender;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE public.products ADD CONSTRAINT products_gender_check CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN'));
COMMENT ON COLUMN public.products.gender IS 'Wearer gender spectrum: UNISEX, MEN, WOMEN. Aligned with ADR-0024.';
COMMIT;
```

### Step 2: Update `src/types/index.ts`
```typescript
// Replace lines 10-11:
export const GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_CATEGORIES = GENDERS;
export type GenderCategory = Gender;

// In interface Product:
export interface Product {
  // ...
  gender: Gender;
  category?: Gender; // Transition alias
  categories?: Category[]; // SSOT dynamic collection categories
}
```

### Step 3: Update `src/lib/catalog.ts`
1. In `mapSupabaseRowToProduct`:
```typescript
gender: (row.gender || row.category || 'UNISEX') as Gender,
```
2. In `INITIAL_PRODUCTS`: replace `category: 'UNISEX'` with `gender: 'UNISEX'` across all mock items.

### Step 4: Update `src/actions/products.ts`
In `saveProductAction`:
```typescript
gender: (formData.get('gender') as Gender) || 'UNISEX',
```

### Step 5: Update `BasicInfoFields.tsx` & `ProductFormCoordinator.tsx`
1. In `BasicInfoFields.tsx`:
```tsx
<Select
  label="Gender *"
  value={gender}
  onChange={(val) => onChange({ gender: val as Gender })}
  options={GENDER_OPTIONS}
/>
```
2. In `ProductFormCoordinator.tsx`:
```tsx
gender: initialProduct?.gender || initialProduct?.category || 'UNISEX',
```

### Step 6: Update Tests (`tests/catalog.test.ts`, `tests/smoke.test.ts`)
Update assertions checking product gender to verify `product.gender`.

---

## 3. Acceptance Criteria & Verification

Execute verification commands:

```bash
npm run drift:check       # Must output: No drift detected. All architectural invariants satisfied.
npm test                  # Must output: 53 tests pass, 0 fail.
npm run build:check       # Must output: Successfully compiled all routes.
```

- [ ] Database migration script exists and is syntactically valid.
- [ ] `Product.gender` is the primary domain field in `src/types/index.ts`.
- [ ] Word "Kategori" exists strictly for dynamic collection taxonomy (`Category`, `categories?: Category[]`).
- [ ] Admin product form displays `"Gender *"` label.
- [ ] All 53 unit tests pass without regressions.
- [ ] All modified files strictly satisfy `< 250 LOC`. Zero emojis.
