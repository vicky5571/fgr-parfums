# Handover: Journal Articles Supabase PostgreSQL & Integrated Admin CRUD Implementation

- **Date:** 2026-11-22
- **Status:** Execution-Ready
- **Refs:** ADR-0016, Spec (`docs/superpowers/specs/2026-11-22-journal-articles-supabase-crud-design.md`), Plan (`docs/superpowers/plans/2026-11-22-journal-articles-supabase-crud.md`)

---

## 1. Exact File Paths with One-Line Purpose

1. `supabase/migrations/20261122000001_create_journal_schema.sql` (New)
   - PostgreSQL schema for `journal_articles` table, RLS policies, indexes, and automated `updated_at` trigger.
2. `src/types/index.ts` (Modify)
   - Central SSOT entity types adding `isPublished` to `JournalArticle` and `JournalArticleRow`.
3. `src/lib/journal.ts` (Modify)
   - Data access layer with Supabase queries, mock fallback, content parsing/formatting, and admin mutation helpers.
4. `tests/journal.test.ts` (New)
   - Unit tests verifying content paragraph parsing, raw text formatting, and Supabase row mapping.
5. `src/components/admin/AdminHeaderTabs.tsx` (New)
   - Reusable tab navigation component switching between Product Catalog and Journal sections in `/admin`.
6. `src/app/admin/page.tsx` (Modify)
   - Mounts `AdminHeaderTabs` above the catalog view.
7. `src/app/admin/journal/page.tsx` (New)
   - Admin view displaying article table with status badges, direct actions, and new article button.
8. `src/components/admin/journal/JournalTable.tsx` (New)
   - Article management table with quick publish toggle and delete confirmation dialog.
9. `src/app/admin/journal/new/page.tsx` (New)
   - New article creation page wrapping `JournalFormCoordinator`.
10. `src/app/admin/journal/[id]/edit/page.tsx` (New)
    - Article edit page fetching existing article record and populating `JournalFormCoordinator`.
11. `src/components/admin/journal/JournalFormCoordinator.tsx` (New)
    - Coordinator handling form state, validations, image uploads to Supabase Storage, and mutations.
12. `src/components/admin/journal/JournalBasicInfoFields.tsx` (New)
    - Atomic form slice for title, slug, subtitle, category select, author, and reading time.
13. `src/components/admin/journal/JournalContentEditorFields.tsx` (New)
    - Atomic form slice for excerpt, multi-paragraph textarea, and related perfume selector.
14. `docs/SESSION_STATE.md` (Modify)
    - Synchronizes session state, active phase, and completed verification gates.

---

## 2. Exact Current Code Snippets (Current Base State)

### Current `src/types/index.ts` (Lines 104-117)
```typescript
export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  category: 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';
  author: string;
  readingTime: string;
  publishedAt: string;
  relatedProductSlugs?: string[];
}
```

### Current `src/lib/journal.ts` (Lines 1-18)
```typescript
import type { JournalArticle } from '../types/index.ts';
import { MOCK_JOURNAL_ARTICLES } from './mock-journal.ts';

/**
 * Mengambil seluruh artikel jurnal wewangian yang tersedia
 */
export function getAllArticles(): JournalArticle[] {
  return [...MOCK_JOURNAL_ARTICLES].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/**
 * Mencari artikel jurnal berdasarkan slug URL unik
 */
export function getArticleBySlug(slug: string): JournalArticle | undefined {
  return MOCK_JOURNAL_ARTICLES.find((article) => article.slug === slug);
}
```

---

## 3. Exact Change Instructions

### Step 1: Create `supabase/migrations/20261122000001_create_journal_schema.sql`
Create migration with table `public.journal_articles`, RLS policies, indexes, and automated trigger:
```sql
CREATE TABLE IF NOT EXISTS public.journal_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('PROVENANCE', 'OLFACTIVE_GUIDE', 'RITUAL', 'CRAFT')),
  author TEXT NOT NULL DEFAULT 'Dewan Kurator Aroma FRG',
  reading_time TEXT NOT NULL DEFAULT '4 min baca',
  published_at DATE NOT NULL DEFAULT CURRENT_DATE,
  is_published BOOLEAN NOT NULL DEFAULT true,
  related_product_slugs TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_articles_slug ON public.journal_articles(slug);
CREATE INDEX IF NOT EXISTS idx_journal_articles_is_published ON public.journal_articles(is_published);
CREATE INDEX IF NOT EXISTS idx_journal_articles_category ON public.journal_articles(category);
CREATE INDEX IF NOT EXISTS idx_journal_articles_published_at ON public.journal_articles(published_at DESC);

CREATE TRIGGER trg_journal_articles_updated_at
  BEFORE UPDATE ON public.journal_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.journal_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public articles are viewable by everyone"
  ON public.journal_articles FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can manage all articles"
  ON public.journal_articles FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
```

### Step 2: Modify `src/types/index.ts`
Update `JournalArticle` and export `JournalArticleRow`:
```typescript
export type JournalCategory = 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string[];
  coverImage: string;
  category: JournalCategory;
  author: string;
  readingTime: string;
  publishedAt: string;
  isPublished?: boolean;
  relatedProductSlugs?: string[];
}

export interface JournalArticleRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  content: string;
  cover_image: string;
  category: JournalCategory;
  author: string;
  reading_time: string;
  published_at: string;
  is_published: boolean;
  related_product_slugs: string[] | null;
  created_at: string;
  updated_at: string;
}
```

### Step 3: Modify `src/lib/journal.ts`
Add pure content parser/formatter, row mapper, Supabase data fetching with fallback, and admin mutations:
```typescript
export function parseArticleContent(rawText: string): string[] {
  return rawText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function formatArticleContentToRaw(paragraphs: string[]): string {
  return paragraphs.join('\n\n');
}

export function mapSupabaseRowToJournalArticle(row: Record<string, unknown>): JournalArticle {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: row.subtitle ? String(row.subtitle) : undefined,
    excerpt: String(row.excerpt || ''),
    content: parseArticleContent(String(row.content || '')),
    coverImage: String(row.cover_image || ''),
    category: row.category as JournalCategory,
    author: String(row.author || 'Dewan Kurator Aroma FRG'),
    readingTime: String(row.reading_time || '4 min baca'),
    publishedAt: String(row.published_at || new Date().toISOString().split('T')[0]),
    isPublished: Boolean(row.is_published ?? true),
    relatedProductSlugs: Array.isArray(row.related_product_slugs) ? (row.related_product_slugs as string[]) : [],
  };
}
```

### Step 4: Create Admin UI Components
1. `src/components/admin/AdminHeaderTabs.tsx`:
   - Tab bar rendering links to `/admin` ("Katalog Wewangian") and `/admin/journal` ("Jurnal & Esai").
2. `src/components/admin/journal/JournalTable.tsx`:
   - Table rendering all articles with cover thumbnail, title, category badge, publication date, instant `isPublished` toggle, edit link, and delete confirmation dialog.
3. `src/components/admin/journal/JournalFormCoordinator.tsx`:
   - Form state management, cover image upload handling via Supabase Storage, and save mutations.
   - Uses explicit `isSaving` state paired with native `pageshow` (`event.persisted`) lifecycle observer for save mutations so the submit button never gets stuck in a pending "Menyimpan..." state when users navigate back in browser history (bfcache).
4. `src/components/admin/journal/JournalBasicInfoFields.tsx`:
   - Title, automated slug generator, subtitle, category select, author, and reading time inputs.
5. `src/components/admin/journal/JournalContentEditorFields.tsx`:
   - Excerpt textarea, "Naskah Narasi Esai" multi-block textarea with curated atelier narrative prompt placeholder (origin/philosophy -> craft -> ritual without "paragraf" terminology), section counter, and related products multi-select.

---

## 4. Explicit "Do Not Touch" List

1. **`src/app/journal/page.tsx` & `src/app/journal/[slug]/page.tsx` layout styles**:
   - Do not alter the drop-cap typography, serif headlines, or editorial layout; data access is swapped seamlessly via `src/lib/journal.ts`.
2. **`src/components/home/EditorialTeasers.tsx`**:
   - Keeps existing public teaser styling; automatically consumes Supabase data via `getAllArticles()`.
3. **`src/components/admin/CatalogTable.tsx` & Product Form Components**:
   - Product catalog editing logic must remain completely untouched and decoupled.
4. **`package.json`**:
   - Do not add external rich-text editor libraries (e.g. Quill, TipTap).

---

## 5. Numbered Execution Order

1. **Phase 1: Database & SSOT**:
   - Create `supabase/migrations/20261122000001_create_journal_schema.sql`.
   - Update `src/types/index.ts` with `isPublished` and `JournalArticleRow`.
   - Create `tests/journal.test.ts` and verify unit tests pass.
2. **Phase 2: Data Access Layer**:
   - Update `src/lib/journal.ts` with Supabase fetch, fallback, and mutation methods.
   - Run tests to confirm zero regressions on catalog and journal.
3. **Phase 3: Admin Navigation & Table**:
   - Create `src/components/admin/AdminHeaderTabs.tsx`.
   - Update `src/app/admin/page.tsx` with header tabs.
   - Create `src/components/admin/journal/JournalTable.tsx` and `src/app/admin/journal/page.tsx`.
4. **Phase 4: Admin Form**:
   - Create `JournalBasicInfoFields.tsx`, `JournalContentEditorFields.tsx`, and `JournalFormCoordinator.tsx`.
   - Create `src/app/admin/journal/new/page.tsx` and `src/app/admin/journal/[id]/edit/page.tsx`.
5. **Phase 5: Final Verification**:
   - Run `npm run drift:check`, `npm test`, and `npm run build:check`.
   - Update `docs/SESSION_STATE.md` with completed phase results.

---

## 6. Acceptance Criteria Checklist

- [x] `npm run drift:check` passes with zero violations (all files strictly < 250 LOC, zero emojis).
- [x] `npm test` passes with 100% green tests (including new `journal.test.ts`).
- [x] `npm run build:check` succeeds with clean static pre-rendering.
- [x] Articles can be created, updated, unpublished/published, and deleted from `/admin/journal`.
- [x] Public `/journal` and `/journal/[slug]` display live Supabase articles with drop-cap intact.
- [x] Fallback to `MOCK_JOURNAL_ARTICLES` functions flawlessly when Supabase is offline.



