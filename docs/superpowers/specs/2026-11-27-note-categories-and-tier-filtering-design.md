# Technical Specification: Normalized Note Categories Lookup Table & Tier-Scoped Note Availability

- **Status:** Approved
- **Date:** 2026-11-27
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0032: Normalized Note Categories Lookup Table & Tier-Scoped Note Availability](../../adr/0032-note-categories-table-and-tier-filtering.md)

---

## 1. Executive Summary

This specification adds a fixed relational **Note Category** classification (`All`, `Top`, `Heart`, `Base`) backed by `public.note_categories` and referenced by `public.fragrance_notes.note_category_code` (`DEFAULT 'ALL'`).

Key behaviors:
1. **Relational Lookup Without Admin CRUD (`public.note_categories`):** Seeds 4 canonical options (`ALL`, `TOP`, `HEART`, `BASE`) read-only via RLS (`SELECT` only), linked by foreign key + index on `public.fragrance_notes`.
2. **Existing & Auto-Created Default = `'ALL'`:** Existing master notes and product-form inline `{ name }` upserts (`persistProductNotes()`) default safely to `'ALL'` so zero existing formulas or picker items vanish unexpectedly.
3. **Dual Enforcement Across Storefront & Admin:** Filters available options per active pyramid tab (`Top`, `Heart`, `Base`) on **both** `/bespoke` (`PyramidStep.tsx`) and `/admin/products` (`FragrancePyramidFields.tsx` / `MasterNotePalette.tsx`), while preventing duplicate cross-tier creation errors and keeping historical selected product notes removable.

---

## 2. Database Schema, FK Index, RLS & Seed (`supabase/migrations/20261127000001_create_note_categories.sql`)

```sql
-- Normalized Note Categories Lookup Table & Tier Foreign Key (ADR-0032)
BEGIN;

CREATE TABLE IF NOT EXISTS public.note_categories (
  code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE')),
  label TEXT NOT NULL,
  display_order SMALLINT NOT NULL DEFAULT 0
);

ALTER TABLE public.note_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read note_categories" ON public.note_categories;
CREATE POLICY "Public can read note_categories"
  ON public.note_categories FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.fragrance_notes
  ADD COLUMN IF NOT EXISTS note_category_code TEXT NOT NULL DEFAULT 'ALL';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_note_category_fk'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_note_category_fk
      FOREIGN KEY (note_category_code)
      REFERENCES public.note_categories(code)
      ON UPDATE CASCADE
      ON DELETE RESTRICT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_fragrance_notes_note_category_code
  ON public.fragrance_notes(note_category_code);

COMMIT;
```

**Schema Guardrails:**
- Natural semantic PKs (`ALL`, `TOP`, `HEART`, `BASE`) satisfy PostgreSQL FK integrity while enabling `DEFAULT 'ALL'` directly on `fragrance_notes` for `persistProductNotes()` `{ name }` auto-upserts without SQL triggers or magic UUID constants.
- Read-only `SELECT` policy (`TO anon, authenticated`) locks down table writes since categories are non-CRUD.
- `idx_fragrance_notes_note_category_code` prevents sequential scans on joins/FK validation per Postgres best practices.
- `supabase/seed.sql` mirrors the idempotent `INSERT ... ON CONFLICT (code) DO NOTHING` seed for CLI resets.

---

## 3. SSOT & Pure Tier Filtering Logic (`src/types/`, `src/lib/`)

### 3.1 SSOT Submodule (`src/types/note-categories.ts` + `src/types/index.ts`)
Keep `src/types/index.ts` (`241` LOC) strictly `< 250 LOC` by defining category contracts in `src/types/note-categories.ts`:
```typescript
export const NOTE_CATEGORY_CODES = ['ALL', 'TOP', 'HEART', 'BASE'] as const;
export type NoteCategoryCode = (typeof NOTE_CATEGORY_CODES)[number];

export interface NoteCategory {
  code: NoteCategoryCode;
  label: string;
  displayOrder: number;
}
```
In `src/types/index.ts`:
- Add `noteCategory?: NoteCategoryCode;` inside `FragranceNote` (line 36+).
- Append `export { NOTE_CATEGORY_CODES } from './note-categories.ts';` and `export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';` (total `~244` LOC `< 250`).

### 3.2 Pure Category Utilities & Data Loader (`src/lib/note-categories.ts` & `src/lib/note-defaults.ts`)
1. **`DEFAULT_NOTE_CATEGORIES: NoteCategory[]`** in `src/lib/note-categories.ts`:
   `ALL ('All', 0)`, `TOP ('Top', 1)`, `HEART ('Heart', 2)`, `BASE ('Base', 3)`.
2. **`getAllNoteCategories(): Promise<NoteCategory[]>`** in `src/lib/note-categories.ts`:
   Queries `supabase.from('note_categories').select('*').order('display_order', { ascending: true })` via dynamic `import('./supabase/server.ts')` when env vars exist; falls back seamlessly to `DEFAULT_NOTE_CATEGORIES`.
3. **Pure Layer Mapping & Filtering (`isNoteAllowedInTier`, `filterNotesByTier`, `normalizeNoteCategoryCode` in `src/lib/note-defaults.ts`):**
   ```typescript
   export type AnyPyramidTier = 'top' | 'heart' | 'middle' | 'base';

   export function mapTierToCategoryCode(tier: AnyPyramidTier): NoteCategoryCode {
     if (tier === 'top') return 'TOP';
     if (tier === 'base') return 'BASE';
     return 'HEART';
   }

   export function isNoteAllowedInTier(
     note: Pick<FragranceNote, 'noteCategory'>,
     tier: AnyPyramidTier
   ): boolean {
     const code = note.noteCategory ?? 'ALL';
     return code === 'ALL' || code === mapTierToCategoryCode(tier);
   }

   export function filterNotesByTier<T extends Pick<FragranceNote, 'noteCategory'>>(
     notes: T[],
     tier: AnyPyramidTier
   ): T[] {
     return notes.filter((note) => isNoteAllowedInTier(note, tier));
   }
   ```
4. **Validation & Persistence (`src/lib/note-defaults.ts` & `src/lib/notes-data.ts`):**
   - Extend `RawNoteRow` with `note_category_code?: string | null;`.
   - Update `mapSupabaseRowToNote()` & `buildInitialNotes()` to default missing values to `'ALL'`.
   - Extend `normalizeBespokeNoteInput()` to validate `input.noteCategory` against `NOTE_CATEGORY_CODES` (reject invalid strings cleanly with `{ valid: false, error: 'Kategori posisi aroma harus All, Top, Heart, atau Base.' }`; default omitted new notes to `'ALL'`, preserved on existing edits).
   - Update `saveNoteToDatabase()` & `ensureMemoryNotesExist()` in `src/lib/notes-data.ts` so both Supabase payloads (`note_category_code`) and `memoryNotesStore` rows carry `noteCategory` cleanly (`'ALL'` default).

---

## 4. UI & Component Filtering Contracts (`src/components/`, `src/app/`)

### 4.1 Admin Notes Console (`/admin/notes`)
1. **`src/app/admin/notes/page.tsx` & `FragranceNoteTable.tsx`:**
   - Load `[notes, noteCategories] = await Promise.all([getAllNotesWithUsage(), getAllNoteCategories()])` and pass `noteCategories` to `FragranceNoteTable` / `FragranceNoteModal` (defaulting to `DEFAULT_NOTE_CATEGORIES` when omitted by standalone callers such as `ProductFormCoordinator`).
   - Display a concise category badge per row inside `"Nama Aroma"` (`All` / `Top` / `Heart` / `Base`) and condition `"Penggunaan di Piramida"` on `noteCategory` via `formatPyramidUsageSummary()`: renders `(T:X · H:Y · B:Z)` when `'ALL'`, single-tier `(T:X)` / `(H:Y)` / `(B:Z)` when restricted (appending `· +N lain` only if historical off-tier usage exists), with full breakdown tooltip (`Top: X · Heart: Y · Base: Z`), keeping `FragranceNoteTable.tsx` `< 190 LOC`.
2. **`src/components/admin/notes/FragranceNoteModal.tsx`:**
   - Track `const [noteCategory, setNoteCategory] = useState<NoteCategoryCode>('ALL');` initialized from `note?.noteCategory ?? 'ALL'` (or `'ALL'` for new notes).
   - Render an accessible `<Select label="Kategori Posisi Aroma" ... />` directly below `"Famili Olfaktori"` populated from `noteCategories.map(c => ({ value: c.code, label: c.label }))` (`All`, `Top`, `Heart`, `Base`).
   - Pass `noteCategory` inside `saveNoteAction({ ..., noteCategory })`, maintaining `FragranceNoteModal.tsx` strictly `< 230 LOC`.

### 4.2 Admin Product Form (`/admin/products/new` & `/admin/products/[id]/edit`)
1. **`FragrancePyramidFields.tsx` (`< 245 LOC`):**
   - Compute `const tierNotes = filterNotesByTier(availableNotes, activeTab);`.
   - Pass `tierNotes` into `resolveEnterMasterMatch(tierNotes, inputVal, selectedFamily, activeNotes)` so pressing Enter never selects an out-of-tier master ingredient.
   - Pass BOTH `availableNotes={tierNotes}` AND `allMasterNotes={availableNotes}` to `<MasterNotePalette />`.
   - Leave the active selected pills list (`activeNotes.map(...)`) unfiltered so historically saved product pyramids remain visible and removable via `[×]` even if Admin later narrows a note's tier.
2. **`MasterNotePalette.tsx` (`< 205 LOC`):**
   - Renders selectable master chips strictly from `availableNotes` (`tierNotes`).
   - Uses `allMasterNotes` inside `canCreateInline` check: if `findExactMasterMatch(trimmedQuery, allMasterNotes)` matches an ingredient on *another* tier (e.g., `"Oud"` restricted to `BASE` while viewing `Top`), suppress the `"Tambah sebagai catatan baru"` button (avoiding duplicate-name DB errors) and show a crisp hint: `"Catatan \"Oud\" hanya tersedia pada kategori Base — ubah di Master Catatan Aroma bila ingin dipakai di layer ini."`.
3. **`ProductFormCoordinator.tsx` (`< 245 LOC`):**
   - In `handleMasterNoteCreated(saved)`: guard attachment with `if (isNoteAllowedInTier(saved, layer))` so if Admin creates a `BASE`-only note while opening the inline modal from the `Top` tab, it registers cleanly in `mergedNotes` without corrupting the incompatible `Top` array.

### 4.3 Storefront `/bespoke` (`src/components/bespoke/PyramidStep.tsx`)
- Compute `const eligibleNotes = filterNotesByTier(activeNotes, activeTab);`.
- Render `<PyramidNoteCard />` grid from `eligibleNotes` rather than raw `activeNotes`.
- If `eligibleNotes.length === 0`, render a clear empty-tier card notice (`"Belum ada bahan aroma aktif untuk tingkatan ${TIER_CONFIG[activeTab].title}."`), while preserving the `"Pilih Min. 1 ..."` button guard so incomplete formulas cannot proceed.

---

## 5. Failure & Recovery Modes

| Scenario / Failure Mode | Exact System Behavior |
| :--- | :--- |
| Fresh Supabase DB prior to applying migration `20261127000001` | `getAllNoteCategories()` catches query error cleanly and falls back to `DEFAULT_NOTE_CATEGORIES`; `mapSupabaseRowToNote()` defaults `noteCategory` to `'ALL'`, keeping `/admin/notes`, `/admin/products`, and `/bespoke` operational. |
| Corrupted / invalid `noteCategory` submitted to `saveNoteToDatabase` | `normalizeBespokeNoteInput()` rejects before database write with `{ success: false, error: 'Kategori posisi aroma harus All, Top, Heart, atau Base.' }`. |
| Product Form auto-upserts new `{ name }` in `persistProductNotes()` | Postgres `DEFAULT 'ALL'` and `ensureMemoryNotesExist()` (`noteCategory: 'ALL'`) insert cleanly without touching `note-persistence.ts`. |
| Operator searches `"Oud"` (classified `BASE`) inside Product Form `Top` tab | Master chip is hidden on `Top`; inline `"Tambah"` button suppresses duplicate creation and informs operator that `"Oud"` belongs to `Base`. |
| Admin sets all notes of one tier to `isBespokeActive: false` or another tier | `/bespoke` `PyramidStep.tsx` shows clean empty-tier message instead of broken empty grid and keeps progression disabled until `>= 1` note is selectable/selected per tier. |
| Retail SKU already contains `"Cardamom"` in `Top` before Admin marks it `Heart`-only | Historical retail SKU keeps `"Cardamom"` visible in `FragrancePyramidFields` active chips so curators can keep or remove `[×]` cleanly without silent data deletion. |

---

## 6. Strangler File Budget (`< 250 LOC`) & Acceptance Criteria

| File | Current LOC | Planned Change | Est. Final LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261127000001_create_note_categories.sql` | *New* | `note_categories` table + RLS + 4-row seed + `fragrance_notes` FK + index | ~48 LOC |
| `supabase/seed.sql` | Existing | Mirror 4-row `note_categories` idempotent seed | +8 LOC |
| `src/types/note-categories.ts` | *New* | `NOTE_CATEGORY_CODES`, `NoteCategoryCode`, `NoteCategory` | ~18 LOC |
| `src/types/index.ts` | 241 LOC | Add `noteCategory?: NoteCategoryCode` + re-export from `./note-categories.ts` | ~244 LOC |
| `src/lib/note-categories.ts` | *New* | `DEFAULT_NOTE_CATEGORIES` + `getAllNoteCategories()` | ~45 LOC |
| `src/lib/note-defaults.ts` | 111 LOC | Add `filterNotesByTier`, `isNoteAllowedInTier`, `normalizeBespokeNoteInput` validation | ~150 LOC |
| `src/lib/notes-data.ts` | 227 LOC | Map/persist `note_category_code` + `noteCategory` in Supabase/memory store | ~236 LOC |
| `src/app/admin/notes/page.tsx` | 31 LOC | Fetch `getAllNoteCategories()` in parallel with notes | ~36 LOC |
| `src/components/admin/notes/FragranceNoteModal.tsx` | 201 LOC | Add `Kategori Posisi Aroma` `<Select>` (`All / Top / Heart / Base`) | ~216 LOC |
| `src/components/admin/notes/FragranceNoteTable.tsx` | 167 LOC | Display `All / Top / Heart / Base` badge per master note | ~182 LOC |
| `src/components/admin/form/FragrancePyramidFields.tsx` | 233 LOC | Filter `tierNotes` via `filterNotesByTier` + pass `allMasterNotes` | ~241 LOC |
| `src/components/admin/form/MasterNotePalette.tsx` | 180 LOC | Guard duplicate inline creation across tiers via `allMasterNotes` hint | ~200 LOC |
| `src/components/admin/form/ProductFormCoordinator.tsx` | 240 LOC | Guard `handleMasterNoteCreated` with `isNoteAllowedInTier()` | ~243 LOC |
| `src/components/bespoke/PyramidStep.tsx` | 223 LOC | Filter displayed notes via `filterNotesByTier()` + empty-tier message | ~238 LOC |
| `tests/notes.test.ts` & `tests/bespoke.test.ts` | 109 / 284 LOC | Cover `'ALL'` default, validation rejection, category fetch, and tier filtering | +50 LOC |

### Acceptance Criteria
- [ ] `public.note_categories` exists with `(ALL, All)`, `(TOP, Top)`, `(HEART, Heart)`, `(BASE, Base)`, read-only RLS, and zero CRUD UI/actions.
- [ ] `public.fragrance_notes.note_category_code` enforces FK integrity with `DEFAULT 'ALL'` and explicit B-tree index `idx_fragrance_notes_note_category_code`.
- [ ] Existing seeded/auto-created notes default cleanly to `'ALL'` (`All`).
- [ ] Admin can view and edit a note's tier category (`All`, `Top`, `Heart`, `Base`) at `/admin/notes`, with `/bespoke` invalidated immediately on save.
- [ ] Both `/bespoke` (`PyramidStep.tsx`) and `/admin/products` (`MasterNotePalette.tsx` / `FragrancePyramidFields.tsx`) filter selectable notes by active tab (`Top` / `Heart` / `Base` + `All`) cleanly without breaking historical SKUs or allowing duplicate cross-tier inserts.
- [ ] `npm run drift:check`, `npm test`, and `npm run build:check` pass cleanly and every `src/` file remains strictly `< 250 LOC`.
