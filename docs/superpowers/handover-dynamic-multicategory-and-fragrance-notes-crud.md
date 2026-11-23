# Execution Handover: Dynamic Multi-Category & Fragrance Notes CRUD

- **Date:** 2026-11-23
- **Status:** Execution-Ready
- **Spec:** docs/superpowers/specs/2026-11-23-dynamic-multicategory-and-fragrance-notes-crud-design.md
- **Plan:** docs/superpowers/plans/2026-11-23-dynamic-multicategory-and-fragrance-notes-crud.md
- **Refs:** ADR-0021

---

## 1. Numbered Execution Order & File Manifest

| Step | Target File Path | Action | LOC Target | Purpose |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `src/types/index.ts` | Edit | ~195 LOC | Add `Category` and update `Product`, `FragranceNote`. |
| **2** | `src/lib/catalog.ts` | Edit | ~240 LOC | Add `MOCK_CATEGORIES`, helpers, and relational mappers. |
| **3** | `src/actions/categories.ts` | Create | ~110 LOC | Category CRUD Server Actions with Deletion Guard. |
| **4** | `src/actions/notes.ts` | Create | ~110 LOC | Fragrance Note CRUD Server Actions with Deletion Guard. |
| **5** | `src/components/admin/AdminHeaderTabs.tsx` | Edit | ~55 LOC | Mount `Kategori` and `Catatan Aroma` navigation tabs. |
| **6** | `src/components/admin/categories/CategoryModal.tsx` | Create | ~115 LOC | Dark atelier modal dialog for Create/Edit Category. |
| **7** | `src/components/admin/categories/CategoryTable.tsx` | Create | ~145 LOC | Interactive table for category list, toggle, delete. |
| **8** | `src/app/admin/categories/page.tsx` | Create | ~60 LOC | Server Component page for `/admin/categories`. |
| **9** | `src/components/admin/notes/FragranceNoteModal.tsx` | Create | ~115 LOC | Dark atelier modal dialog for Create/Edit Note. |
| **10**| `src/components/admin/notes/FragranceNoteTable.tsx` | Create | ~145 LOC | Interactive table for notes list, stats, delete. |
| **11**| `src/app/admin/notes/page.tsx` | Create | ~60 LOC | Server Component page for `/admin/notes`. |
| **12**| `src/components/admin/form/BasicInfoFields.tsx` | Edit | ~140 LOC | Multi-category selection badges in product form. |
| **13**| `src/components/catalog/CategoryFilter.tsx` | Edit | ~110 LOC | Dynamic categories rendering from props. |
| **14**| `src/components/catalog/CatalogViewer.tsx` | Edit | ~145 LOC | Multi-category product filtering integration. |
| **15**| `docs/SESSION_STATE.md` | Edit | ~70 LOC | Session state update upon completed verification. |

---

## 2. Step 1: Types SSOT (`src/types/index.ts`)

### Add `Category` interface (insert around line 15):
```typescript
export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  productCount?: number;
}
```

### Extend `FragranceNote` interface:
```typescript
export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string;
  createdAt?: string;
  productCount?: number;
}
```

### Extend `Product` interface:
```typescript
export interface Product {
  // ... existing fields ...
  category?: GenderCategory; // Legacy single-category fallback
  categories?: Category[];    // N:N dynamic multi-category collection
  // ... remaining fields ...
}
```

---

## 3. Step 2 & 3: Actions & Data Contracts

### 3.1 `src/actions/categories.ts`
Implement Server Actions for Categories:
- `saveCategoryAction(payload)`: Upserts category record and calls `revalidatePath('/admin/categories')`, `revalidatePath('/catalog')`.
- `toggleCategoryActiveAction(id, isActive)`: Flips `isActive` status with revalidation.
- `deleteCategoryAction(id)`: **Deletion Guard**: Checks `product_categories` count. If > 0, returns error: `"Kategori masih digunakan oleh wewangian aktif. Pindahkan relasi sebelum menghapus."`.

### 3.2 `src/actions/notes.ts`
Implement Server Actions for Fragrance Notes:
- `saveNoteAction(payload)`: Upserts master note and calls `revalidatePath('/admin/notes')`, `revalidatePath('/catalog')`.
- `deleteNoteAction(id)`: **Deletion Guard**: Checks `product_notes` count. If > 0, returns error: `"Aroma note masih terhubung dengan piramida wewangian aktif."`.

---

## 4. Step 5 to 14: UI Component Architecture

### 4.1 Admin Header Navigation (`src/components/admin/AdminHeaderTabs.tsx`)
```tsx
// Tabs:
// - /admin (Katalog Wewangian)
// - /admin/categories (Kategori)
// - /admin/notes (Catatan Aroma)
// - /admin/journal (Jurnal & Esai)
```

### 4.2 Category & Note Modals (Dark Atelier Design)
- Semi-transparent backdrop blur (`bg-black/80 backdrop-blur-md`).
- Amber focus rings (`focus:border-amber-500/60 focus:ring-amber-500/10`).
- Clear error banner and validation for required fields (`name`).

### 4.3 Catalog Dynamic Category Integration (`CategoryFilter.tsx`)
```tsx
// Before: const CATEGORIES = [{ key: 'ALL', label: 'Semua Koleksi' }, ...];
// After: Accept prop `categories: Category[]` from parent, map dynamically.
```

---

## 5. Explicit "Do Not Touch" List

| File / Component | Reason to Protect |
| :--- | :--- |
| `src/middleware.ts` | Handles admin auth session guards; do not alter route protections. |
| `src/actions/journal.ts` | Journal articles CRUD; separate domain. |
| `src/components/common/Header.tsx` | Main storefront navbar with dynamic hero observer; separate domain. |
| `src/lib/cart-store.ts` | WhatsApp cart Zustand store; do not alter. |

---

## 6. Verification Checklist & Acceptance Gates

Execute in one combined shell command:
```bash
npm run drift:check && npm test && npm run build:check
```

- [ ] `npm run drift:check`: Passes with 0 drift and all files strictly `< 250 LOC`.
- [ ] `npm test`: Full test suite passes (45/45 tests).
- [ ] `npm run build:check`: TypeScript compilation succeeds (0 errors), Next.js builds clean static/PPR pages.


