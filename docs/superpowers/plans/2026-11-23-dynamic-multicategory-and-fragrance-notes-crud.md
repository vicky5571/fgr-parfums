# Implementation Plan: Dynamic Multi-Category & Fragrance Notes CRUD

- **Date:** 2026-11-23
- **Status:** Complete (Implemented & Verified)
- **Spec:** docs/superpowers/specs/2026-11-23-dynamic-multicategory-and-fragrance-notes-crud-design.md
- **Refs:** ADR-0021

---

## 1. Overview & File Manifest

This plan outlines the atomic, verifiable steps to implement full backoffice CRUD management for dynamic categories and fragrance notes, with multi-category product assignment and deletion guards.

| Target File | Action | LOC Target | Purpose |
| :--- | :---: | :---: | :--- |
| `src/types/index.ts` | Edit | ~195 LOC | SSOT domain models: `Category`, `FragranceNote`, multi-category `Product`. |
| `src/lib/catalog.ts` | Edit | ~240 LOC | Data layer helpers: category/note fetchers, mock fallbacks, relational mappings. |
| `src/actions/categories.ts` | Create | ~110 LOC | Server Actions for Category CRUD with Deletion Guard and revalidation. |
| `src/actions/notes.ts` | Create | ~110 LOC | Server Actions for Note CRUD with Deletion Guard and revalidation. |
| `src/components/admin/AdminHeaderTabs.tsx` | Edit | ~60 LOC | Adds responsive `Kategori` and `Catatan Aroma` navigation tabs. |
| `src/app/admin/categories/page.tsx` | Create | ~60 LOC | Server Component page fetching categories and rendering coordinator. |
| `src/components/admin/categories/CategoryTable.tsx` | Create | ~150 LOC | Category list table with active toggle, linked count, edit, delete. |
| `src/components/admin/categories/CategoryModal.tsx` | Create | ~110 LOC | Responsive modal dialog for creating and editing categories. |
| `src/app/admin/notes/page.tsx` | Create | ~60 LOC | Server Component page fetching notes and rendering coordinator. |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Create | ~150 LOC | Notes list table with olfactory family, usage counts, edit, delete. |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Create | ~110 LOC | Responsive modal dialog for creating and editing fragrance notes. |
| `src/components/admin/form/BasicInfoFields.tsx` | Edit | ~140 LOC | Replaces single dropdown with multi-category badge selector. |
| `src/components/catalog/CategoryFilter.tsx` | Edit | ~110 LOC | Dynamically renders categories from props instead of hardcoded array. |
| `src/components/catalog/CatalogViewer.tsx` | Edit | ~140 LOC | Multi-category filtering logic integration. |

---

## 2. Phased Execution Tasks

### Phase 1: Domain SSOT Types & Server Actions Layer
- [x] Task 1.1: Update `src/types/index.ts`:
  - Add `Category` interface.
  - Extend `Product` with optional `categories?: Category[]`.
  - Extend `FragranceNote` with optional `description?: string` and `olfactoryFamily?: string`.
- [x] Task 1.2: Update `src/lib/catalog.ts`:
  - Add `MOCK_CATEGORIES` initial seed (Unisex, Pria, Wanita).
  - Add `getAllCategories()`, `getCategoryBySlug()`, `getAllNotesWithUsage()`.
  - Update `mapSupabaseRowToProduct` to map `product_categories`.
- [x] Task 1.3: Create `src/actions/categories.ts`:
  - `saveCategoryAction`, `toggleCategoryActiveAction`, `deleteCategoryAction` (with Deletion Guard).
- [x] Task 1.4: Create `src/actions/notes.ts`:
  - `saveNoteAction`, `deleteNoteAction` (with Deletion Guard and cascading rename).

### Phase 2: Admin Backoffice CRUD UI
- [x] Task 2.1: Update `src/components/admin/AdminHeaderTabs.tsx` to include `Kategori` and `Catatan Aroma`.
- [x] Task 2.2: Implement `/admin/categories`:
  - Create `src/components/admin/categories/CategoryModal.tsx`.
  - Create `src/components/admin/categories/CategoryTable.tsx`.
  - Create `src/app/admin/categories/page.tsx`.
- [x] Task 2.3: Implement `/admin/notes`:
  - Create `src/components/admin/notes/FragranceNoteModal.tsx`.
  - Create `src/components/admin/notes/FragranceNoteTable.tsx`.
  - Create `src/app/admin/notes/page.tsx`.

### Phase 3: Product Form & Public Catalog Integration
- [x] Task 3.1: Update `src/components/admin/form/BasicInfoFields.tsx` to allow multi-category selection.
- [x] Task 3.2: Update `src/components/admin/form/ProductFormCoordinator.tsx` to save category IDs/slugs.
- [x] Task 3.3: Update `src/components/catalog/CategoryFilter.tsx` to accept dynamic `Category[]` prop.
- [x] Task 3.4: Update `src/components/catalog/CatalogViewer.tsx` and `src/app/catalog/page.tsx` to pass categories and filter across `product.categories`.

### Phase 4: Verification & Handover
- [x] Task 4.1: Execute `npm run drift:check` — verify zero drift and all files strictly `< 250 LOC`.
- [x] Task 4.2: Execute `npm test` — verify all unit tests pass.
- [x] Task 4.3: Execute `npm run build:check` — verify TypeScript and static/PPR build pass cleanly.
- [x] Task 4.4: Author execution-ready handover document `docs/superpowers/handover-dynamic-multicategory-and-fragrance-notes-crud.md`.

