# Implementation Plan: Taxonomy Nomenclature Unification and Full-Stack Gender Refactor

- **Status:** Complete
- **Date:** 2026-11-23
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0024: Taxonomy Nomenclature Unification and Full-Stack Gender Schema Refactor](../../adr/0024-taxonomy-nomenclature-unification-and-gender-schema-refactor.md)
- **Related Spec:** [Taxonomy Nomenclature Unification Specification](../specs/2026-11-23-taxonomy-nomenclature-unification-design.md)

---

## 1. Overview & File Manifest

This plan details the execution steps for refactoring product gender from `category` to `gender` across database, domain models, mappers, actions, and UI components, while reserving the term "Category" strictly for dynamic product collection taxonomy.

### File Manifest & LOC Budget
| File Path | Action | Role | Estimated LOC | Actual LOC | Invariant Limit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `supabase/migrations/20261123_rename_product_category_to_gender.sql` | Create | Transactional DDL migration renaming column `category` to `gender` | ~25 LOC | 17 LOC | < 250 LOC |
| `src/types/index.ts` | Modify | Adds `GENDERS` & `Gender` type, updates `Product.gender`, keeps aliases | ~205 LOC | 204 LOC | < 250 LOC |
| `src/lib/catalog.ts` | Modify | Dual-read relational mapper & updates mock products to `gender: 'UNISEX'` | ~195 LOC | 224 LOC | < 250 LOC |
| `src/actions/catalog.ts` | Modify | Maps form payload `gender` to database upsert | ~95 LOC | 113 LOC | < 250 LOC |
| `src/components/admin/form/BasicInfoFields.tsx` | Modify | Updates label to `"Gender *"`, binds to `product.gender` | ~215 LOC | 222 LOC | < 250 LOC |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | Updates form state initialization & mutations to `gender` | ~198 LOC | 199 LOC | < 250 LOC |
| `tests/catalog.test.ts` | Modify | Updates test assertions inspecting product gender | ~130 LOC | 178 LOC | < 250 LOC |
| `tests/smoke.test.ts` | Modify | Updates smoke test assertions for product domain | ~45 LOC | 20 LOC | < 250 LOC |

---

## 2. Phase 1: Database Migration & SSOT Domain Types

- [x] **Task 1.1:** Create SQL migration `supabase/migrations/20261123_rename_product_category_to_gender.sql`.
- [x] **Task 1.2:** Update `src/types/index.ts`:
  - Export `GENDERS = ['UNISEX', 'MEN', 'WOMEN'] as const;` and `type Gender = (typeof GENDERS)[number];`.
  - Maintain backward-compatible aliases: `export const GENDER_CATEGORIES = GENDERS;` and `export type GenderCategory = Gender;`.
  - Update `Product` interface: `gender: Gender;` and optional `category?: Gender;`.
- [x] **Verification Gate 1:** Run `npx tsc --noEmit` and confirm types compile without errors.

---

## 3. Phase 2: Data Access Layer & Server Actions

- [x] **Task 2.1:** In `src/lib/catalog.ts`:
  - Update `mapSupabaseRowToProduct`: `gender: (row.gender || row.category || 'UNISEX') as Gender`.
  - Update all entries in `INITIAL_PRODUCTS`: `gender: 'UNISEX'` (replacing `category: 'UNISEX'`).
- [x] **Task 2.2:** In `src/actions/catalog.ts`:
  - Parse `gender` from `input` and include in database upsert payload.

---

## 4. Phase 3: Admin Backoffice & Nomenclature Cleanup

- [x] **Task 3.1:** In `src/components/admin/form/BasicInfoFields.tsx`:
  - Update prop: `gender: Gender`.
  - Update Select call: `label="Gender *"`, `value={gender}`, `onChange={(val) => onChange({ gender: val as Gender })}`.
- [x] **Task 3.2:** In `src/components/admin/form/ProductFormCoordinator.tsx`:
  - Initialize state with `gender: initialProduct?.gender || initialProduct?.category || 'UNISEX'`.
- [x] **Task 3.3:** Ensure `FragranceNoteModal.tsx` and `FragranceNoteTable.tsx` consistently use `"Famili Olfaktori"`.

---

## 5. Phase 4: Unit Test Suite & Verification Gates

- [x] **Task 4.1:** Update test files (`tests/catalog.test.ts`, `tests/smoke.test.ts`) to assert `product.gender`.
- [x] **Task 4.2:** Run `npm run drift:check` and confirm 0 violations across all architectural invariants.
- [x] **Task 4.3:** Run `npm test` and verify 0 failures across all 53 test cases.
- [x] **Task 4.4:** Run `npm run build:check` and confirm clean production build.
- [x] **Task 4.5:** Update `docs/SESSION_STATE.md` to reflect completion.
