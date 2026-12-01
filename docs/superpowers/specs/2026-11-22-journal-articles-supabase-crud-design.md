# Journal Articles Supabase PostgreSQL & Integrated Admin CRUD Specification

- **Date:** 2026-11-22
- **Status:** Approved
- **Refs:** ADR-0016, ADR-0001, ADR-0002, ADR-0007, ADR-0012, ADR-0015

---

## 1. Executive Summary & Goals

This specification defines the complete end-to-end architecture, database schema, state transitions, and admin UI contracts for the **Fragrance Journal CRUD Subsystem** (`/journal` and `/admin/journal`).

### Objectives
1. **Curatorial Autonomy**: Enable brand curators to create, edit, publish, and delete fragrance essays directly from the admin dashboard without writing code or redeploying the application.
2. **Architectural Symmetry**: Mirror the proven database, RLS, and fallback patterns established in the Catalog subsystem (`ADR-0001`).
3. **Resilient Offline/Local Fallback**: Public routes (`/journal`, `/journal/[slug]`, and `EditorialTeasers`) query Supabase when connected, falling back seamlessly to `MOCK_JOURNAL_ARTICLES` in development environments or during connection outages.
4. **Strict System Invariants**: Zero external WYSIWYG dependencies, zero emojis, full TypeScript strictness with SSOT types in `src/types/index.ts`, and all files strictly `< 250 LOC`.

---

## 2. State Machine & Lifecycle Transitions

### 2.1 Article Publication Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft : Admin creates article (isPublished=false)
    Draft --> Published : Admin toggles publish switch
    Draft --> Draft : Admin edits content/metadata
    Published --> Draft : Admin unpublishes / archives
    Published --> Published : Admin updates live content
    Draft --> [*] : Admin deletes article
    Published --> [*] : Admin deletes article
```

### 2.2 Guard Conditions & Access Policies
- `isPublished: false (DRAFT)`: Visible ONLY to authenticated administrators via Supabase Auth session. Public endpoint `/journal/[slug]` returns HTTP 404 (via `notFound()`).
- `isPublished: true (PUBLISHED)`: Publicly queryable via PostgreSQL RLS `USING (is_published = true)`. Rendered on `/journal` index and indexed in `generateStaticParams()`.
- Slug Immutability Guard: Slugs are automatically slugified from `title` upon creation. In edit mode, slug is editable with duplicate conflict validation before commit.

### 2.3 Form Submission Lifecycle & bfcache Resilience
- `isSaving` state is managed via explicit `useState(false)` paired with a native `pageshow` observer:
  - Form submit sets `setIsSaving(true)` while server action executes.
  - While server action executes, submit button shows `"Menyimpan..."` and is disabled.
  - Upon server action resolution, `setIsSaving(false)` is dispatched before `router.push('/admin/journal')`.
  - When user navigates back via browser history (bfcache restoration where `event.persisted === true`), the `pageshow` listener immediately resets `isSaving` to `false`, guaranteeing the button never freezes in a pending state.

---

## 3. Data Contracts & Database Schema

### 3.1 SSOT Domain Entity (`src/types/index.ts`)
```typescript
export type JournalCategory = 'PROVENANCE' | 'OLFACTIVE_GUIDE' | 'RITUAL' | 'CRAFT';

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  content: string[]; // Parsed paragraphs
  coverImage: string;
  category: JournalCategory;
  author: string;
  readingTime: string;
  publishedAt: string; // ISO date string YYYY-MM-DD
  isPublished?: boolean;
  relatedProductSlugs?: string[];
}
```

### 3.2 Supabase PostgreSQL Migration (`supabase/migrations/20261122000001_create_journal_schema.sql`)
```sql
CREATE TABLE IF NOT EXISTS public.journal_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL, -- Raw paragraphs separated by \n\n
  cover_image TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('PROVENANCE', 'OLFACTIVE_GUIDE', 'RITUAL', 'CRAFT')),
  author TEXT NOT NULL DEFAULT 'Dewan Kurator Aroma FGR',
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

### 3.3 Pure Mapping & Parsing Functions (`src/lib/journal.ts`)
```typescript
export function parseArticleContent(rawText: string): string[] {
  return rawText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function formatArticleContentToRaw(paragraphs: string[]): string {
  return paragraphs.join('\n\n');
}

export function mapSupabaseRowToJournalArticle(row: Record<string, unknown>): JournalArticle;
```

---

## 4. UI Component Architecture & Routing

### 4.1 Route Map
- `/admin` (Redirect or Tab 1: Product Catalog)
- `/admin/journal` (Tab 2: Journal Article Table & Quick Actions)
- `/admin/journal/new` (Create Article Form)
- `/admin/journal/[id]/edit` (Edit Article Form)

### 4.2 Component Manifest & LOC Budget (< 250 LOC)
```
src/
  ├── components/admin/
  │     ├── AdminHeaderTabs.tsx (~45 LOC) -> Shared tab switcher (Katalog vs Jurnal)
  │     └── journal/
  │           ├── JournalTable.tsx (~160 LOC) -> Article list, status toggles, delete dialog
  │           ├── JournalFormCoordinator.tsx (~180 LOC) -> Form state, submit, and error handling
  │           ├── JournalBasicInfoFields.tsx (~110 LOC) -> Title, slug, subtitle, category, author
  │           └── JournalContentEditorFields.tsx (~120 LOC) -> Excerpt, "Naskah Narasi Artikel" textarea with atelier narrative prompts, and related products
```

### 4.3 Editorial Input UX Contract (`JournalContentEditorFields.tsx`)
- **Field Label:** `"Naskah Narasi Artikel *"` (updated from `"Naskah Narasi Esai *"` in `6b6abd6` to unify `Journal`/`Article` nomenclature).
- **Companion Helper:** `"Pisahkan tiap bagian narasi dengan baris kosong ganda (tekan Enter dua kali). Bagian pembuka akan otomatis mendapatkan styling drop-cap editorial."`
- **Atelier Narrative Placeholder:** Guides natural structural storytelling without mentioning the word "paragraf":
  1. *Block 1 (Origin):* `"Mulai naskah dengan latar belakang, filosofi, atau asal-usul bahan mentah..."`
  2. *Block 2 (Craft):* `"Lanjutkan dengan kisah proses peracikan, nuansa aroma, dan karakter emosional..."`
  3. *Block 3 (Ritual):* `"Tutup dengan refleksi seni ritual pemakaian atau jejak kesan yang abadi..."`

---

## 5. Failure Modes & Edge-Case Handling

| Failure Scenario | Detection Mechanism | System Behavior |
| :--- | :--- | :--- |
| Supabase offline / misconfigured | Client try-catch block | Graceful fallback to `MOCK_JOURNAL_ARTICLES`; UI displays dev banner if unconfigured. |
| Duplicate slug on insert | Postgres unique violation (code 23505) | Form intercepts error; displays user-friendly message: "Slug sudah digunakan, gunakan variasi lain." |
| Image upload failure / timeout | Supabase storage error | Preserves text inputs in form state; flags upload field with retry button. |
| Non-admin visits draft URL | RLS policy rejection | Public query returns empty array/null; Next.js renders clean 404 page. |
| Browser back navigation after save | bfcache state restoration | Native `pageshow` listener detects BFCache restore (`event.persisted === true`) and resets `isSaving` to `false`; button returns to idle "Simpan Perubahan" state. |

---

## 6. Non-Goals

1. **No External Rich-Text Bundles**: Exclude heavy WYSIWYG packages (Quill, TinyMCE, TipTap) to protect bundle size and zero-drift invariants.
2. **No Public Reader Comments**: Editorial is strictly a 1-way brand communication medium.
3. **No Multi-Tier Editorial Roles**: Single authenticated admin role applies to all store managers.

---

## 7. Verification Checklist & Acceptance Criteria

- [ ] Database migration applies cleanly via Supabase CLI / SQL Editor.
- [ ] RLS policies block anonymous queries from retrieving unreleased draft articles.
- [ ] `getAllArticles()` returns Supabase rows when configured, and `MOCK_JOURNAL_ARTICLES` when unconfigured.
- [ ] Admin can create, edit, toggle publication status, and delete articles from `/admin/journal`.
- [ ] Drop-cap styling and paragraphs render correctly at `/journal/[slug]`.
- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with zero regressions.
- [ ] `npm run build:check` succeeds with clean static pre-rendering.



