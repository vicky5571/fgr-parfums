# Technical Specification: Dynamic Multi-Category & Fragrance Notes CRUD

- **Date:** 2026-11-23
- **Status:** Draft
- **Refs:** ADR-0001, ADR-0003, ADR-0007, ADR-0016, ADR-0019, ADR-0020, ADR-0021

---

## 1. Executive Summary & System Architecture

This technical specification details the schema contracts, domain interfaces, Server Actions, administrative dialogs, and public catalog integrations required to provide full CRUD management for both **Categories** (with N:N multi-category assignment to products) and **Fragrance Notes** (with centralized master note editing and cascading renames).

### 1.1 Architecture & Flow Diagram

```
+-------------------------------------------------------------------------------------------------------+
|                                  DATABASE ENTITY RELATIONS (POSTGRESQL)                                |
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|   +-----------------------+              +-------------------------+             +-----------------+  |
|   |   public.categories   | <----------  | public.product_categories| ---------> | public.products |  |
|   |  - id (UUID, PK)      |   (RESTRICT) | - product_id (FK, PK)   |  (CASCADE)  | - id (UUID, PK) |  |
|   |  - slug (TEXT, UNIQUE)|              | - category_id (FK, PK)  |             | - name, slug    |  |
|   |  - name, description  |              +-------------------------+             | - description   |  |
|   |  - display_order      |                                                      +-----------------+  |
|   |  - is_active          |                                                               |           |
|   +-----------------------+                                                               | (CASCADE) |
|                                                                                           v           |
|   +-----------------------+              +-------------------------+             +-----------------+  |
|   | public.fragrance_notes| <----------  |   public.product_notes  | <-----------| product_notes   |  |
|   |  - id (UUID, PK)      |   (RESTRICT) | - product_id (FK)       |             | (Pivot)         |  |
|   |  - name (TEXT, UNIQUE)|              | - note_id (FK)          |             +-----------------+  |
|   |  - olfactory_family   |              | - note_type (TOP/MID/BAS)|                                 |
|   |  - description        |              | - story_tagline, story  |                                 |
|   +-----------------------+              +-------------------------+                                 |
+-------------------------------------------------------------------------------------------------------+
```

---

## 2. SSOT Domain Types (`src/types/index.ts`)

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

export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string; // e.g. "Woody", "Floral", "Oriental", "Fresh", "Gourmand"
  createdAt?: string;
  productCount?: number;
}

// Product interface updated with multi-category support:
export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description: string;
  category?: GenderCategory; // Legacy single-category fallback
  categories?: Category[];    // N:N dynamic multi-category collection
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  variants?: ProductVariant[];
  images?: ProductImage[];
  notes?: FragrancePyramid;
  noteStories?: NoteStory[];
}
```

---

## 3. Database DDL & Migration Script

```sql
-- 1. Master Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexing
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_display_order ON public.categories(display_order);

-- 2. Pivot Table: product_categories (N:N)
CREATE TABLE IF NOT EXISTS public.product_categories (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  PRIMARY KEY (product_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_product_categories_cat_id ON public.product_categories(category_id);

-- 3. Extend fragrance_notes Table
ALTER TABLE public.fragrance_notes 
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS olfactory_family TEXT;

-- 4. Initial Seed for Existing Categories (Backfill)
INSERT INTO public.categories (slug, name, description, display_order, is_active)
VALUES 
  ('unisex', 'Unisex', 'Formula wewangian universal untuk segala karakter.', 1, true),
  ('men', 'Pria', 'Wewangian maskulin dengan karakter kayu, rempah, dan aroma tanah.', 2, true),
  ('women', 'Wanita', 'Wewangian feminin berkarakter bunga anggun dan aroma manis memikat.', 3, true)
ON CONFLICT (slug) DO NOTHING;

-- Backfill existing products into product_categories pivot:
INSERT INTO public.product_categories (product_id, category_id)
SELECT p.id, c.id
FROM public.products p
JOIN public.categories c ON LOWER(p.category) = c.slug
ON CONFLICT DO NOTHING;
```

---

## 4. Server Actions & API Contracts

### 4.1 Categories Actions (`src/actions/categories.ts`)
1. `saveCategoryAction(payload: Partial<Category>): Promise<{ success: boolean; data?: Category; error?: string }>`
   - Validates `name` and auto-slugifies if slug is omitted.
   - Upserts into `public.categories` (or memory fallback when Supabase unconfigured).
   - Calls `revalidatePath('/admin/categories')`, `revalidatePath('/catalog')`, `revalidatePath('/')`.
2. `toggleCategoryActiveAction(id: string, isActive: boolean): Promise<{ success: boolean; error?: string }>`
   - Flips `is_active` status.
3. `deleteCategoryAction(id: string): Promise<{ success: boolean; error?: string }>`
   - **Deletion Guard Check**: Queries `product_categories` count for `category_id = id`.
   - If count > 0, returns `{ success: false, error: 'Kategori terhubung dengan X wewangian aktif. Pindahkan relasi sebelum menghapus.' }`.
   - If count == 0, executes delete.

### 4.2 Fragrance Notes Actions (`src/actions/notes.ts`)
1. `saveNoteAction(payload: Partial<FragranceNote>): Promise<{ success: boolean; data?: FragranceNote; error?: string }>`
   - Validates unique name.
   - Upserts into `public.fragrance_notes` (or memory fallback).
   - Revalidates `/admin/notes`, `/catalog`, `/`.
2. `deleteNoteAction(id: string): Promise<{ success: boolean; error?: string }>`
   - **Deletion Guard Check**: Queries `product_notes` count for `note_id = id`.
   - If count > 0, rejects with informative error message.
   - If count == 0, deletes record.

---

## 5. Admin UI Components (< 250 LOC per file)

### 5.1 Admin Navigation (`src/components/admin/AdminHeaderTabs.tsx`)
Updated with responsive scrolling/wrap:
- `Katalog Wewangian` (`/admin`)
- `Kategori` (`/admin/categories`)
- `Catatan Aroma` (`/admin/notes`)
- `Jurnal & Esai` (`/admin/journal`)

### 5.2 Categories Management (`/admin/categories`)
- `CategoryTable.tsx` (< 160 LOC): Table with columns: Name & Description, Slug, Display Order, Active Status badge/toggle, Linked Products count, Action buttons (Edit modal trigger, Delete).
- `CategoryModal.tsx` (< 120 LOC): Responsive dark atelier modal dialog for Create / Edit.

### 5.3 Notes Management (`/admin/notes`)
- `FragranceNoteTable.tsx` (< 160 LOC): Table with columns: Note Name, Olfactory Family badge, Total Mentions (Top / Heart / Base counts), Edit trigger, Delete.
- `FragranceNoteModal.tsx` (< 120 LOC): Responsive modal dialog for Create / Edit.

---

## 6. Public Catalog Integration (`/catalog`)

1. `CategoryFilter.tsx`:
   - Receives dynamic `categories: Category[]` as prop from Server Component `src/app/catalog/page.tsx`.
   - Prepends `{ key: 'ALL', label: 'Semua Koleksi' }`.
   - Maintains the smooth sliding underline active indicator.
2. `CatalogViewer.tsx`:
   - Filters products where `selectedCategory === 'ALL' || product.categories?.some(c => c.slug === selectedCategory) || product.category === selectedCategory`.

---

## 7. Acceptance Criteria

- [ ] `public.categories` and `public.product_categories` tables defined and integrated with Supabase/fallback.
- [ ] Admin header displays 4 clean navigation tabs without overflow on mobile/tablet.
- [ ] `/admin/categories` provides full list, create, edit, toggle active, and delete with deletion guard.
- [ ] `/admin/notes` provides full list, create, edit with cascading rename, and delete with deletion guard.
- [ ] `ProductFormCoordinator.tsx` allows multi-category selection and master note selection.
- [ ] Public `/catalog` renders dynamic categories and filters products accurately.
- [ ] Zero emoji invariant respected across all components and toast alerts.
- [ ] All new and modified files remain strictly `< 250 LOC`.
- [ ] `npm run drift:check` passes with zero drift.
- [ ] `npm test` passes with 100% pass rate.
- [ ] `npm run build:check` compiles cleanly.



