# Journal Articles Supabase PostgreSQL & Integrated Admin CRUD Implementation Plan

- **Date:** 2026-11-22
- **Status:** Complete (Implemented & Verified)
- **Spec:** `docs/superpowers/specs/2026-11-22-journal-articles-supabase-crud-design.md`
- **ADR:** `docs/adr/0016-journal-articles-supabase-crud-architecture.md`

---

## 1. Executive Roadmap & Phased Implementation Tasks

### Phase 1: Database Migration, Schema, & SSOT Types
- [x] Task 1.1: Create SQL migration `supabase/migrations/20261122000001_create_journal_schema.sql`:
  - Table `public.journal_articles` with all required columns and constraints.
  - Search indexes on `slug`, `is_published`, `category`, and `published_at`.
  - Automatic `updated_at` trigger.
  - RLS policies: public read for `is_published = true`, admin read/write for authenticated role.
- [x] Task 1.2: Update SSOT types in `src/types/index.ts`:
  - Update `JournalArticle` with optional `isPublished?: boolean`.
  - Add `JournalArticleRow` for database mapping.
- [x] Task 1.3: Add unit tests in `tests/journal.test.ts` for content parsing, formatting, and row mapping.

---

### Phase 2: Data Access Layer & Public View Resilience
- [x] Task 2.1: Implement pure helpers in `src/lib/journal.ts`:
  - `parseArticleContent(rawText: string): string[]`
  - `formatArticleContentToRaw(paragraphs: string[]): string`
  - `mapSupabaseRowToJournalArticle(row: Record<string, unknown>): JournalArticle`
- [x] Task 2.2: Add Supabase query functions with fallback:
  - `getAllArticles(): Promise<JournalArticle[]> | JournalArticle[]`
  - `getArticleBySlug(slug: string): Promise<JournalArticle | undefined>`
- [x] Task 2.3: Implement mutation functions for admin:
  - `saveArticleToDatabase(article: Partial<JournalArticle>): Promise<{ success: boolean; data?: JournalArticle; error?: string }>`
  - `deleteArticleFromDatabase(id: string): Promise<{ success: boolean; error?: string }>`
- [x] Task 2.4: Verify public views (`/journal`, `/journal/[slug]`, `EditorialTeasers`) handle live data and fallback cleanly.

---

### Phase 3: Admin Navigation & Journal Table View
- [x] Task 3.1: Create `src/components/admin/AdminHeaderTabs.tsx` (< 50 LOC) with tabs for `Katalog` and `Jurnal`.
- [x] Task 3.2: Integrate `AdminHeaderTabs` into `src/app/admin/page.tsx`.
- [x] Task 3.3: Create `src/components/admin/journal/JournalTable.tsx` (< 180 LOC):
  - Table of articles with cover preview, title, category badge, date, and `PUBLISHED`/`DRAFT` status toggle.
  - Delete article confirmation dialog.
- [x] Task 3.4: Create page `src/app/admin/journal/page.tsx` (< 80 LOC).

---

### Phase 4: Admin Article Form & Supabase Storage Integration
- [x] Task 4.1: Create atomic subcomponents under `src/components/admin/journal/`:
  - `JournalBasicInfoFields.tsx` (< 120 LOC): Title, auto-slug generator, subtitle, category select, author, reading time.
  - `JournalContentEditorFields.tsx` (< 120 LOC): Excerpt, `"Naskah Narasi Artikel"` / `"Article Body Copy"` textarea with curated atelier narrative prompt placeholder (no mechanical "paragraf" mentions; standardized from `"Naskah Narasi Esai"` in `6b6abd6`), real-time counter, related product selector.
- [x] Task 4.2: Create form coordinator `src/components/admin/journal/JournalFormCoordinator.tsx` (< 190 LOC):
  - Manages form state, validation, cover image upload to Supabase Storage, and save mutations.
  - Implements explicit `isSaving` state paired with native `pageshow` (`event.persisted`) lifecycle observer to prevent bfcache button deadlock on browser back navigation.
- [x] Task 4.3: Create pages:
  - `src/app/admin/journal/new/page.tsx` (< 50 LOC)
  - `src/app/admin/journal/[id]/edit/page.tsx` (< 70 LOC)

---

### Phase 5: Verification & Documentation Handoff
- [x] Task 5.1: Execute `npm run drift:check` (verify all files < 250 LOC and zero emojis).
- [x] Task 5.2: Execute `npm test` (all unit & integration tests passing).
- [x] Task 5.3: Execute `npm run build:check` (verify Next.js static prerendering succeeds).
- [x] Task 5.4: Produce `docs/superpowers/handover-journal-articles-supabase-crud.md`.
- [x] Task 5.5: Update `docs/SESSION_STATE.md`.

---

## 2. File Manifest with LOC Estimates

| File Path | Action | Estimated LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261122000001_create_journal_schema.sql` | Create | ~60 LOC | PostgreSQL schema, RLS policies, trigger |
| `src/types/index.ts` | Modify | ~15 LOC | SSOT types for `JournalArticle` and `JournalArticleRow` |
| `src/lib/journal.ts` | Modify | ~120 LOC | Pure parsing, Supabase data access, admin mutations |
| `tests/journal.test.ts` | Create | ~90 LOC | Unit tests for parser, formatter, and row mapper |
| `src/components/admin/AdminHeaderTabs.tsx` | Create | ~45 LOC | Shared admin navigation tabs (Catalog vs Journal) |
| `src/app/admin/page.tsx` | Modify | ~55 LOC | Mount `AdminHeaderTabs` |
| `src/app/admin/journal/page.tsx` | Create | ~75 LOC | Journal admin dashboard page with Supabase SSR |
| `src/components/admin/journal/JournalTable.tsx` | Create | ~160 LOC | Article management table, publish toggle, delete dialog |
| `src/app/admin/journal/new/page.tsx` | Create | ~40 LOC | New article page wrapping coordinator |
| `src/app/admin/journal/[id]/edit/page.tsx` | Create | ~65 LOC | Edit article page with data fetch |
| `src/components/admin/journal/JournalFormCoordinator.tsx` | Create | ~180 LOC | Form state, validation, storage upload, submit |
| `src/components/admin/journal/JournalBasicInfoFields.tsx` | Create | ~110 LOC | Title, slug, subtitle, category, author, reading time |
| `src/components/admin/journal/JournalContentEditorFields.tsx` | Create | ~120 LOC | Excerpt, multiline textarea, related products picker |

---

## 3. Risks & Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| Supabase local unconfigured in dev | High | Keep `MOCK_JOURNAL_ARTICLES` as resilient fallback in `src/lib/journal.ts`; never throw uncaught error on read. |
| Duplicate slug constraint violation | Medium | Client-side slugify helper with pre-submit check; handle Postgres error 23505 with clear inline UI message. |
| God file invariant violation (> 250 LOC) | High | Form is strictly decomposed into 3 atomic slices (`BasicInfo`, `ContentEditor`, `FormCoordinator`). |
| Drop-cap styling broken on custom content | Low | Enforce double newline (`\n\n`) parsing so first paragraph consistently receives CSS `first-letter:` drop-cap styling. |
| Button stuck on "Menyimpan..." after browser back | Medium | Manage submission lifecycle via React 19 `useTransition` and ensure state is idle prior to navigation. |

---

## 4. Verification Checkpoints

1. Verify `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
2. Verify `npm test` passes with all tests green (including new `journal.test.ts`).
3. Verify `npm run build:check` succeeds with clean static pre-rendering.
4. Verify `/admin/journal` tab switching and table rendering.
5. Verify `/admin/journal/new` and `[id]/edit` form validations and submission.


