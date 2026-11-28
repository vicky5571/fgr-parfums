# Implementation Plan: Per-Product Fragrance Note Display Name Alias

**Date:** 2026-11-28  
**Status:** Complete  
**Spec:** [2026-11-28-per-product-note-display-name-design.md](../specs/2026-11-28-per-product-note-display-name-design.md)  
**Refs:** ADR-0038

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Actual LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261128000003_add_product_note_display_name.sql` | Create | 6 (`.sql`) | Idempotently add nullable `display_name TEXT` on `public.product_notes` |
| `src/types/index.ts` | Modify | 235 LOC | Add `displayName?: string` to SSOT `NoteStory` interface |
| `src/lib/note-story.ts` | Modify | 59 LOC | Export `getDisplayedNoteName()` and update `getNoteStory()` fallback/resolution cleanly |
| `src/lib/note-pyramid-helpers.ts` | Modify | 242 LOC | Preserve trimmed `displayName` inside `canonicalizePyramidPayload()` without blank keys |
| `src/lib/formatters.ts` | Modify | 98 LOC | Extend `matchesProductSearch()` to index `product.noteStories[].displayName` alongside canonical notes |
| `src/lib/note-persistence.ts` | Modify | 100 LOC | Persist `display_name: story?.displayName?.trim() || null` into `public.product_notes` |
| `src/lib/catalog-mapper.ts` | Create | 147 LOC | Hold `PRODUCT_SELECT_FIELDS`, `SupabaseProductRow`, and `mapSupabaseRowToProduct` mapping `display_name` (Strangler extraction keeping `< 250` LOC) |
| `src/lib/catalog.ts` | Modify | 124 LOC | Re-export mapper, add `getFragranceNotesFromProducts()` & `fetchLiveProductBySlug()` |
| `src/app/admin/products/[id]/edit/page.tsx` | Modify | 90 LOC | Add `display_name` in `product_notes(...)` projection query |
| `src/components/admin/form/NoteStoryFields.tsx` | Modify | 87 LOC | Add `"Nama Tampilan Khusus (Opsional)"` input above `Tagline` & `Paragraf`; show canonical hint & custom badge |
| `src/components/product/ProductNotesTable.tsx` | Modify | 75 LOC | Accept `noteStories?: NoteStory[]` & render `getDisplayedNoteName()` labels across Top/Heart/Base |
| `src/components/product/NoteStoryScrollytelling.tsx` | Modify | 200 LOC | Derive & render `step.displayLabel` in scrollytelling nav rail |
| `src/components/product/NoteStoryStage.tsx` | Modify | 31 LOC | Render `story.displayName?.trim() || story.note` inside `<h3>` heading |
| `src/app/products/[slug]/page.tsx` | Modify | 162 LOC | Wire `fetchLiveProductBySlug()` / `fetchLiveProducts()` + pass `noteStories={product.noteStories}` into `<ProductNotesTable />` |
| `src/app/catalog/page.tsx` | Modify | 60 LOC | Wire `await fetchLiveProducts()` + `getFragranceNotesFromProducts(products)` inside `<Suspense>` |
| `tests/note-story.test.ts`, `tests/note-pyramid-helpers.test.ts`, `tests/formatters.test.ts`, `tests/catalog.test.ts`, `tests/notes.test.ts`, `tests/admin-catalog.test.ts` | Modify | +99 LOC across suites | Unit tests for `getDisplayedNoteName`, empty-prose `displayName`, search match, mapper & roundtrip persistence |
| `docs/SESSION_STATE.md`, `CHANGELOG.md` | Modify | — | Log execution completion and triple verification pass |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Database Migration & SSOT Contract
- [x] **1.1 Add Idempotent Migration (`supabase/migrations/20261128000003_add_product_note_display_name.sql`):**
  - Execute `ALTER TABLE public.product_notes ADD COLUMN IF NOT EXISTS display_name TEXT;`.
- [x] **1.2 Extend `NoteStory` SSOT (`src/types/index.ts`, line 51):**
  - Insert `displayName?: string;` cleanly on `NoteStory` while keeping `FragrancePyramid` canonical (`233 -> 235` LOC).
  - **Verification Gate 1:** `npx tsc --noEmit` (`0` errors).

### Phase 2: Pure Resolvers, Dual Search & Test-First Assertions
- [x] **2.1 Display Resolver & Story Fallback (`src/lib/note-story.ts`):**
  - Implement `getDisplayedNoteName(product, note, layer)` and update `getNoteStory()` so `displayName` overrides fallback taglines without breaking strict `assert.deepEqual` tests when `displayName` is absent.
- [x] **2.2 Canonicalization & Catalog Search (`src/lib/note-pyramid-helpers.ts`, `src/lib/formatters.ts`):**
  - Preserve trimmed `displayName` cleanly in `canonicalizePyramidPayload()` (omitting empty values).
  - Match `product.noteStories[].displayName` inside `matchesProductSearch()` alongside `product.notes`.
- [x] **2.3 Add Unit Tests (`tests/note-story.test.ts`, `tests/note-pyramid-helpers.test.ts`, `tests/formatters.test.ts`, `tests/catalog.test.ts`):**
  - **Verification Gate 2:** All assertions pass cleanly (`0` fail).

### Phase 3: Persistence, Live Fetchers, Storefront Views & Admin Input
- [x] **3.1 Persistence & Queries (`note-persistence.ts`, `catalog-mapper.ts`, `catalog.ts`, `admin/products/[id]/edit/page.tsx`):**
  - Persist `display_name: story?.displayName?.trim() || null`.
  - Extract `catalog-mapper.ts` (`147` LOC) holding `PRODUCT_SELECT_FIELDS`, `SupabaseProductRow`, and `mapSupabaseRowToProduct` mapping `item.display_name`, keeping `src/lib/catalog.ts` at `124` LOC (`< 250` LOC).
  - Add `display_name` to `edit/page.tsx` query projection.
- [x] **3.2 Admin Form Card (`src/components/admin/form/NoteStoryFields.tsx`):**
  - Retain `Cerita aroma · {note}` heading with inline `→ {displayName}` preview badge when customized, and prepend `"Nama Tampilan Khusus (Opsional)"` `<input>` above `Tagline` & `Paragraf`.
- [x] **3.3 Storefront Components & Routes (`ProductNotesTable.tsx`, `NoteStoryScrollytelling.tsx`, `NoteStoryStage.tsx`, `products/[slug]/page.tsx`, `catalog/page.tsx`):**
  - Display resolved labels in both Top/Heart/Base pyramid rows and scrollytelling rail/heading; wire `fetchLiveProducts()` / `fetchLiveProductBySlug()` cleanly inside `<Suspense>` boundaries with mock fallback.
  - **Verification Gate 3:** Extended `tests/notes.test.ts` & `tests/admin-catalog.test.ts` and ran `npm run drift:check` (`✅ No drift detected`).

### Phase 4: Full Gate Suite, End-to-End QA & Doc Sync
- [x] **4.1 Run Complete Verification Pipeline:**
  - Executed `npm run drift:check && npm test && npm run build:check` (`84/84` tests pass, `0` build/type errors across `40/40` routes; live Supabase SQL migration execution & browser UI walkthrough pending deployment QA).
- [x] **4.2 Finalize Status & Documentation:**
  - Updated Spec (`Implemented`), Plan (`Complete`), `docs/SESSION_STATE.md`, and `CHANGELOG.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding `250` LOC ceiling on `src/lib/catalog.ts` (`224` LOC) or `note-pyramid-helpers.ts` (`236` LOC) | Deduplicate `PRODUCT_SELECT_FIELDS` inside `catalog.ts` cleanly and limit `canonicalizePyramidPayload` changes to `<= 4` lines; validate at Gate 3 with `npm run drift:check`. |
| Failing `assert.deepEqual(getNoteStory(...), story)` regression in `tests/note-story.test.ts` | Omit `displayName` key completely from returned `NoteStory` objects when empty/absent instead of attaching `displayName: undefined`. |
| Supabase Postgres query error if code ships before migration pushes `display_name` | Execute `20261128000003_add_product_note_display_name.sql` before deploying; offline mock stores and `fetchLive*` error catch fallbacks prevent HTTP 500 crashes locally. |
| Product saved with empty `tagline`/`paragraph` only setting `displayName` | Resolve display labels directly via `getDisplayedNoteName()` in `ProductNotesTable` and decouple `displayName` resolution inside `getNoteStory()` from prose completeness. |
