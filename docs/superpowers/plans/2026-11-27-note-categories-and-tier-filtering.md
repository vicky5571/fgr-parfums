# Implementation Plan: Normalized Note Categories Lookup Table & Tier-Scoped Note Availability

**Date:** 2026-11-27  
**Status:** Ready for Implementation  
**Spec:** `docs/superpowers/specs/2026-11-27-note-categories-and-tier-filtering-design.md`  
**Refs:** ADR-0032

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261127000001_create_note_categories.sql` | Create | ~48 LOC | Create `note_categories` lookup table, RLS, 4-row seed, FK on `fragrance_notes`, and FK index |
| `supabase/seed.sql` | Modify | +8 LOC | Mirror idempotent 4-row `note_categories` seed for CLI resets |
| `src/types/note-categories.ts` | Create | ~18 LOC | `NOTE_CATEGORY_CODES`, `NoteCategoryCode`, `NoteCategory` SSOT contracts |
| `src/types/index.ts` | Modify | ~244 LOC | Add `noteCategory?: NoteCategoryCode` on `FragranceNote` + re-export category types |
| `src/lib/note-categories.ts` | Create | ~45 LOC | `DEFAULT_NOTE_CATEGORIES` + `getAllNoteCategories()` dual fetcher |
| `src/lib/note-defaults.ts` | Modify | ~150 LOC | Add `mapTierToCategoryCode`, `isNoteAllowedInTier`, `filterNotesByTier`, & validator rules |
| `src/lib/notes-data.ts` | Modify | ~236 LOC | Map/persist `note_category_code` & `noteCategory` across Supabase and memory stores |
| `tests/notes.test.ts` | Modify | ~140 LOC | Test `'ALL'` default, invalid category rejection, roundtrip save, & `getAllNoteCategories` |
| `tests/bespoke.test.ts` | Modify | ~310 LOC | Test `filterNotesByTier` and `isNoteAllowedInTier` across all pyramid layers |
| `src/app/admin/notes/page.tsx` | Modify | ~36 LOC | Load `getAllNoteCategories()` alongside `getAllNotesWithUsage()` |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | ~216 LOC | Add `"Kategori Posisi Aroma"` `<Select>` (`All`, `Top`, `Heart`, `Base`) |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Modify | ~182 LOC | Render `All` / `Top` / `Heart` / `Base` pill badge per master note row |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Modify | ~241 LOC | Filter tier notes + Enter target via `filterNotesByTier` while passing `allMasterNotes` |
| `src/components/admin/form/MasterNotePalette.tsx` | Modify | ~200 LOC | Block duplicate cross-tier creation and show clear tier restriction hint |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | ~243 LOC | Guard `handleMasterNoteCreated` with `isNoteAllowedInTier()` |
| `src/components/bespoke/PyramidStep.tsx` | Modify | ~238 LOC | Filter bespoke note cards by active tab + render clean empty-tier message |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Database Migration, SSOT Submodule, Pure Filtering & Unit Tests (Test-First)
- [ ] **1.1 Postgres Migration & Seed (`supabase/migrations/20261127000001_create_note_categories.sql`, `supabase/seed.sql`):**
  - Create `public.note_categories` (`code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE'))`, `label`, `display_order`), read-only RLS, 4-row idempotent seed, `fragrance_notes.note_category_code TEXT NOT NULL DEFAULT 'ALL'` FK with `pg_constraint` guard, and `idx_fragrance_notes_note_category_code`.
- [ ] **1.2 SSOT Types (`src/types/note-categories.ts`, `src/types/index.ts`):**
  - Define `NOTE_CATEGORY_CODES`, `NoteCategoryCode`, `NoteCategory`, extend `FragranceNote`, and re-export via `src/types/index.ts` (`< 250 LOC`).
- [ ] **1.3 Pure Tier Utilities & Persistence (`src/lib/note-categories.ts`, `src/lib/note-defaults.ts`, `src/lib/notes-data.ts`):**
  - Add `DEFAULT_NOTE_CATEGORIES` & `getAllNoteCategories()`.
  - Add `mapTierToCategoryCode`, `isNoteAllowedInTier`, `filterNotesByTier`, and `noteCategory` validation in `normalizeBespokeNoteInput()`.
  - Map and write `note_category_code` / `noteCategory` in `notes-data.ts` (`ensureMemoryNotesExist`, `saveNoteToDatabase`, `mapSupabaseRowToNote`, `buildInitialNotes`).
- [ ] **1.4 Unit Tests (`tests/notes.test.ts`, `tests/bespoke.test.ts`):**
  - Cover `'ALL'` default on new/seeded/auto-created notes, invalid category rejection, preservation on partial edits, and tier filtering across `top`, `heart`/`middle`, `base`.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/notes.test.ts tests/bespoke.test.ts && npm run drift:check`.

### Phase 2: Admin Backoffice (`/admin/notes` Config & `/admin/products` Picker Filtering)
- [ ] **2.1 Admin Notes Console (`src/app/admin/notes/page.tsx`, `FragranceNoteModal.tsx`, `FragranceNoteTable.tsx`):**
  - Fetch `getAllNoteCategories()` in `AdminNotesPage`, pass to `FragranceNoteTable` & `FragranceNoteModal`.
  - Add `"Kategori Posisi Aroma"` `<Select>` directly beneath `"Famili Olfaktori"` inside `FragranceNoteModal` and render tier pill badge inside `FragranceNoteTable`.
- [ ] **2.2 Product Form Pyramid Picker (`FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, `ProductFormCoordinator.tsx`):**
  - Filter `tierNotes = filterNotesByTier(availableNotes, activeTab)` inside `FragrancePyramidFields`, pass `tierNotes` to `resolveEnterMasterMatch` and `availableNotes={tierNotes}` + `allMasterNotes={availableNotes}` to `MasterNotePalette`.
  - Update `MasterNotePalette` `canCreateInline` + message when exact match exists on another tier.
  - Guard `ProductFormCoordinator.handleMasterNoteCreated` with `isNoteAllowedInTier(saved, layer)`.
  - **Verification Gate 2:** `npx tsc --noEmit && npm run drift:check`.

### Phase 3: Storefront `/bespoke` Filtering, Docs Sync & Full Gates
- [ ] **3.1 Storefront Pyramid Filtering (`src/components/bespoke/PyramidStep.tsx`):**
  - Compute `eligibleNotes = filterNotesByTier(activeNotes, activeTab)` and render empty-tier availability card if `eligibleNotes.length === 0`.
- [ ] **3.2 Session Docs (`docs/SESSION_STATE.md`, `CHANGELOG.md`):**
  - Record completed ADR-0032 deliverables and verification outputs.
  - **Verification Gate 3:** `npm run drift:check && npm test && npm run build:check`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Tight `< 250 LOC` limits on `types/index.ts` (241), `ProductFormCoordinator` (240), `FragrancePyramidFields` (233), `notes-data` (227) | Extract `types/note-categories.ts`, `lib/note-categories.ts`, and place pure helpers in `note-defaults.ts` instead of `note-pyramid-helpers.ts` (236). |
| Searching `"Oud"` (`BASE`) on Product Form `Top` tab attempts duplicate note insert | Pass `allMasterNotes` to `MasterNotePalette` to suppress `"Tambah catatan baru"` when canonical name exists under a different tier. |
| Narrowing tier category deletes saved retail SKU pyramid entries | Keep selected note pills in `FragrancePyramidFields` rendered from saved `topNotes`/`middleNotes`/`baseNotes` unfiltered so legacy SKUs stay editable. |
| Empty filtered bespoke tab leaves customer stuck without explanation | Display explicit notice card inside `PyramidStep.tsx` while keeping `min 1 note per tier` invariant safe. |
