# Implementation Plan: Master-Backed Fragrance Pyramid Picker

- **Date:** 2026-11-27
- **Status:** Complete
- **Spec:** [2026-11-27-master-backed-fragrance-pyramid-design.md](../specs/2026-11-27-master-backed-fragrance-pyramid-design.md)
- **ADR:** [ADR-0031: Master-Backed Product Fragrance Pyramid Picker](../../adr/0031-master-backed-product-fragrance-pyramid-picker.md)

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `src/lib/note-pyramid-helpers.ts` | Create | ~95 LOC | Pure note canonicalization, layer dedupe, cross-layer badges, `"Famili Olfaktori"` filter & usage sorting |
| `tests/note-pyramid-helpers.test.ts` | Create | ~110 LOC | Unit tests for all pure helpers and edge cases |
| `src/lib/notes-data.ts` | Modify | ~224 LOC | Export `ensureMemoryNotesExist()` to sync unseen notes into `memoryNotesStore` |
| `src/lib/note-persistence.ts` | Modify | ~82 LOC | Case-insensitive lookup against `public.fragrance_notes` prior to inserting missing note names |
| `src/lib/catalog-mutations.ts` | Modify | ~238 LOC | Canonicalize mock `notes`/`noteStories` and invoke `ensureMemoryNotesExist()` on save |
| `src/actions/catalog.ts` | Modify | ~115 LOC | Extend `revalidateAllCatalogPaths()` with `/admin/notes` and `/catalog` |
| `tests/admin-catalog.test.ts` | Modify | ~130 LOC | Verify `saveProductToDatabase()` canonicalizes notes & populates `memoryNotesStore` |
| `tests/notes.test.ts` | Modify | ~145 LOC | Verify `persistProductNotes()` reuses case-variant master notes via mocked Supabase client |
| `src/app/admin/products/new/page.tsx` | Modify | ~34 LOC | Hydrate `availableNotes` (`getAllNotesWithUsage()`) alongside `availableCategories` |
| `src/app/admin/products/[id]/edit/page.tsx` | Modify | ~88 LOC | Hydrate `availableNotes` and fix `product_notes` select (`story_tagline`, `story_paragraph`) |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | ~203 LOC | Accept & pass optional `availableNotes?: FragranceNoteWithStats[]` into `FragrancePyramidFields` |
| `src/components/admin/form/MasterNotePalette.tsx` | Create | ~125 LOC | Extracted palette UI: `"Famili Olfaktori"` pills, swatches, usage badges, cross-layer tags, net-new CTA |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Modify | ~185 LOC | Remove `POPULAR_SUGGESTIONS`, wire unified search/canonical add + `<MasterNotePalette />` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Pure Note Pyramid Helpers & Unit Tests
- [x] **1.1 Create `src/lib/note-pyramid-helpers.ts`:**
  - Export `normalizeNoteKey`, `findExactMasterMatch`, `resolveCanonicalNoteName`, `hasNoteInLayer`, `getCrossLayerUsage`, `extractOlfactoryFamilies`, `filterAndSortMasterNotes`, `canonicalizePyramidPayload`.
  - Keep strictly client-safe (no `next/*` or server imports), reusing SSOT types from `src/types/index.ts` and `FragranceNoteWithStats` from `src/lib/notes-data.ts`.
- [x] **1.2 Create `tests/note-pyramid-helpers.test.ts`:**
  - Verify canonical casing recovery (`"bergamot"` -> `"Bergamot"`), per-layer dedupe preserving first occurrence order, cross-layer usage badges, `"Famili Olfaktori"` extraction/filtering (`'ALL'` + substring query across name/family), and usage descending -> A–Z sort tie-break.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/note-pyramid-helpers.test.ts`.

### Phase 2: Persistence, Offline Sync & Cache Revalidation
- [x] **2.1 Export `ensureMemoryNotesExist()` in `src/lib/notes-data.ts`:**
  - Normalize names trimmed, check `memoryNotesStore` case-insensitively, append unseen notes with `inferOlfactoryFamily(name)`, `bespokeSurcharge: 0`, `liquidColor: null`, `isBespokeActive: true`.
- [x] **2.2 Upgrade `persistProductNotes()` in `src/lib/note-persistence.ts`:**
  - Dedupe per `(layer, normalizeNoteKey(name))` cleanly before DB round-trip.
  - Fetch `id, name` from `fragrance_notes`, map by `normalizeNoteKey(name)`, only upsert truly missing lowercase keys with `{ name }` (`onConflict: 'name', ignoreDuplicates: true`), re-select inserted `id, name`, then link pivot rows + case-insensitive `NoteStory` lookup.
- [x] **2.3 Sync mock writes in `src/lib/catalog-mutations.ts`:**
  - In `saveProductToDatabase()` memory fallback branch, run `canonicalizePyramidPayload(input.notes, input.noteStories || [], memoryNotesStore)` and call `ensureMemoryNotesExist(...)`.
- [x] **2.4 Extend revalidation in `src/actions/catalog.ts`:**
  - Add `revalidatePath('/admin/notes')` and `revalidatePath('/catalog')` to `revalidateAllCatalogPaths()`.
- [x] **2.5 Extend tests (`tests/admin-catalog.test.ts`, `tests/notes.test.ts`):**
  - Test offline `saveProductToDatabase()` registers net-new notes in `memoryNotesStore` (`resetMemoryNotes()` before/after cleanly) and canonicalizes mixed-case note entries.
  - Test `persistProductNotes()` against a lightweight fake Supabase client verifying zero duplicate inserts when `'bergamot'` matches existing `'Bergamot'`, while unseen `'Yuzu'` is inserted once and linked cleanly with `NoteStory`.
  - **Verification Gate 2:** `node --experimental-strip-types --test tests/admin-catalog.test.ts tests/notes.test.ts && npm run drift:check`.

### Phase 3: Server Hydration & Edit Query Parity
- [x] **3.1 Hydrate `availableNotes` in `src/app/admin/products/new/page.tsx`:**
  - Fetch `getAllNotesWithUsage()` alongside `getAllCategories()` via `Promise.all` without `isBespokeActive` filtering (`ADR-0028`).
  - Pass `availableNotes={availableNotes}` into `<ProductFormCoordinator />`.
- [x] **3.2 Hydrate `availableNotes` & Fix `product_notes` Select in `src/app/admin/products/[id]/edit/page.tsx`:**
  - Fetch `getAllNotesWithUsage()` alongside `getAllCategories()` via `Promise.all`.
  - Add `story_tagline` and `story_paragraph` to the `product_notes(...)` Supabase select clause matching `src/lib/catalog.ts` (`fetchLiveProducts`).
  - Pass `availableNotes={availableNotes}` into `<ProductFormCoordinator />`.
  - **Verification Gate 3:** `npx tsc --noEmit`.

### Phase 4: Strangler UI Picker Decomposition (`< 250 LOC`)
- [x] **4.1 Thread `availableNotes` in `src/components/admin/form/ProductFormCoordinator.tsx`:**
  - Accept optional `availableNotes?: FragranceNoteWithStats[]` and pass it down to `<FragrancePyramidFields />`.
- [x] **4.2 Create `src/components/admin/form/MasterNotePalette.tsx`:**
  - Implement `"Famili Olfaktori"` filter pills (`Semua` + derived families), net-new inline CTA banner (`+ Tambah "<trimmed>" sebagai catatan baru`), master note chips with `getIngredientColor` dots, selection toggle feedback, usage counter (`· N`), and cross-layer indicator pills (`Top`/`Heart`/`Base`).
- [x] **4.3 Refactor `src/components/admin/form/FragrancePyramidFields.tsx`:**
  - Remove hardcoded `POPULAR_SUGGESTIONS`.
  - Wire unified search/create input bar with canonical case-insensitive resolution (`resolveCanonicalNoteName`), active-layer toggle preserving `inputVal` on multi-pick, color dots on active selected pills, and `<MasterNotePalette />`.
  - **Verification Gate 4:** `npm run drift:check && npm run build:check`.

### Phase 5: Final Verification & Docs Sync
- [x] **5.1 Run All Non-Negotiable Gates:**
  - Execute `npm run drift:check && npm test && npm run build:check` (`0` failures, `0` errors).
- [x] **5.2 Sync Operational Tracking:**
  - Update `docs/SESSION_STATE.md` and `CHANGELOG.md` referencing `ADR-0031` and this plan.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **`src/lib/catalog-mutations.ts` (`231` LOC) nears `< 250` LOC guard** | Keep edits inside `catalog-mutations.ts` tightly scoped (~6–8 net lines importing `canonicalizePyramidPayload` + `ensureMemoryNotesExist`), verified immediately by `npm run drift:check`. |
| **PostgREST `or(ilike)` fails on master note names containing commas/parens** | `persistProductNotes()` reads `id, name` via plain `.select('id, name')` and matches in memory via `normalizeNoteKey()`, eliminating filter-syntax escaping bugs. |
| **Unmigrated `product_categories` query breaking `[id]/edit/page.tsx`** | Keep query parity strictly aligned with `src/lib/catalog.ts` (`product_notes(..., story_tagline, story_paragraph)`) — zero speculative unmigrated table joins. |
| **Broken callers or tests constructing `<FragrancePyramidFields />` or `<ProductFormCoordinator />` without `availableNotes`** | Make `availableNotes` optional (`availableNotes = []`) across component props so existing tests/renders remain backward-compatible and resilient offline. |
| **Cross-layer `NoteStory` collision when canonicalizing names** | `canonicalizePyramidPayload()` maps every `(note, layer)` story via normalized `${normalizeNoteKey(note)}|${layer}` so layer stories remain cleanly separated across layers. |


