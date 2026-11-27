# Execution Handover: Normalized Note Categories Lookup Table & Tier-Scoped Note Availability

**Date:** 2026-11-27  
**Target:** Add `public.note_categories` (`All / Top / Heart / Base`), Enforce FK on `public.fragrance_notes` (`DEFAULT 'ALL'`), Manage in `/admin/notes`, and Filter Tier Options Across `/bespoke` & `/admin/products`  
**Spec:** `docs/superpowers/specs/2026-11-27-note-categories-and-tier-filtering-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-27-note-categories-and-tier-filtering.md`  
**Refs:** ADR-0032

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261127000001_create_note_categories.sql` | Create | Creates `public.note_categories` (`ALL`, `TOP`, `HEART`, `BASE`), read-only RLS, FK & index on `fragrance_notes`. |
| `supabase/seed.sql` | Modify | Mirrors idempotent 4-row `note_categories` seed for CLI resets. |
| `src/types/note-categories.ts` | Create | Defines `NOTE_CATEGORY_CODES`, `NoteCategoryCode`, and `NoteCategory`. |
| `src/types/index.ts` | Modify | Adds `noteCategory?: NoteCategoryCode` on `FragranceNote` and re-exports category types (`< 250 LOC`). |
| `src/lib/note-categories.ts` | Create | Provides `DEFAULT_NOTE_CATEGORIES` and dual-mode `getAllNoteCategories()`. |
| `src/lib/note-defaults.ts` | Modify | Adds `mapTierToCategoryCode`, `isNoteAllowedInTier`, `filterNotesByTier`, and `noteCategory` validation. |
| `src/lib/notes-data.ts` | Modify | Reads/writes `note_category_code` and `noteCategory` in Supabase and offline `memoryNotesStore`. |
| `src/app/admin/notes/page.tsx` | Modify | Loads `getAllNoteCategories()` alongside `getAllNotesWithUsage()` for `/admin/notes`. |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | Adds `"Kategori Posisi Aroma"` `<Select>` (`All`, `Top`, `Heart`, `Base`). |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Modify | Displays `All` / `Top` / `Heart` / `Base` tier badge per master note row. |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Modify | Filters `availableNotes` per active layer via `filterNotesByTier` while passing `allMasterNotes`. |
| `src/components/admin/form/MasterNotePalette.tsx` | Modify | Suppresses duplicate cross-tier note creation and shows clear tier hint via `allMasterNotes`. |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | Guards inline newly created note attachment with `isNoteAllowedInTier()`. |
| `src/components/bespoke/PyramidStep.tsx` | Modify | Filters `/bespoke` selectable cards per active tab via `filterNotesByTier()` + empty-tier message. |
| `tests/notes.test.ts` & `tests/bespoke.test.ts` | Modify | Tests `'ALL'` default, validation rejection, category fetch, and tier filtering across layers. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/lib/note-persistence.ts`:** Leave retail `fragrance_notes.upsert({ name })` unchanged; Postgres `DEFAULT 'ALL'` handles DB insertion safely.
2. **Admin CRUD Tabs (`AdminHeaderTabs.tsx` / `/admin/categories`):** Do NOT add a CRUD management page for `note_categories` — options are fixed (`All`, `Top`, `Heart`, `Base`).
3. **`src/lib/note-pyramid-helpers.ts` (`236` LOC):** Do NOT add tier helpers here (too close to the `250 LOC` ceiling); house them in `note-defaults.ts` / `note-categories.ts`.
4. **Olfactory Families (`COMMON_FAMILIES` / `"Famili Olfaktori"`):** Keep olfactory family character decoupled from pyramid tier eligibility per ADR-0024.

---

## 3. Exact Change Instructions (Steps 1–4 of 9)

### Step 1: Create SQL Migration `supabase/migrations/20261127000001_create_note_categories.sql` & Update `supabase/seed.sql`

Create `supabase/migrations/20261127000001_create_note_categories.sql`:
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

Mirror idempotently in `supabase/seed.sql`:
```sql
-- Seed Fixed Note Categories
INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;
```

---

### Step 2: Create `src/types/note-categories.ts` & Extend `src/types/index.ts`

Create `src/types/note-categories.ts`:
```typescript
export const NOTE_CATEGORY_CODES = ['ALL', 'TOP', 'HEART', 'BASE'] as const;
export type NoteCategoryCode = (typeof NOTE_CATEGORY_CODES)[number];

export interface NoteCategory {
  code: NoteCategoryCode;
  label: string;
  displayOrder: number;
}

export const DEFAULT_NOTE_CATEGORIES: NoteCategory[] = [
  { code: 'ALL', label: 'All', displayOrder: 0 },
  { code: 'TOP', label: 'Top', displayOrder: 1 },
  { code: 'HEART', label: 'Heart', displayOrder: 2 },
  { code: 'BASE', label: 'Base', displayOrder: 3 },
];
```

**Current `src/types/index.ts` (lines 32–42 & 240–241):**
```typescript
export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string;
  bespokeSurcharge?: number;
  liquidColor?: string | null;
  isBespokeActive?: boolean;
  createdAt?: string;
  productCount?: number;
}
...
export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
```

**Update `FragranceNote` and add re-exports (import `NoteCategoryCode` at top or use inline import type cleanly keeping `< 250 LOC`):**
- Add `import type { NoteCategoryCode } from './note-categories.ts';` at top and add `noteCategory?: NoteCategoryCode;` inside `FragranceNote`.
- Append at bottom of `src/types/index.ts`:
```typescript
export { NOTE_CATEGORY_CODES, DEFAULT_NOTE_CATEGORIES } from './note-categories.ts';
export type { NoteCategoryCode, NoteCategory } from './note-categories.ts';
```

---

### Step 3: Create `src/lib/note-categories.ts` & Update `src/lib/note-defaults.ts`

Create `src/lib/note-categories.ts` (server-side loader; Client Components import `DEFAULT_NOTE_CATEGORIES` safely from `src/types/index.ts`):
```typescript
import {
  DEFAULT_NOTE_CATEGORIES,
  type NoteCategory,
  type NoteCategoryCode,
} from '../types/index.ts';

export { DEFAULT_NOTE_CATEGORIES };

export async function getAllNoteCategories(): Promise<NoteCategory[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('note_categories')
        .select('code, label, display_order')
        .order('display_order', { ascending: true });
      if (!error && data && data.length > 0) {
        return data.map((row: { code: string; label: string; display_order: number }) => ({
          code: row.code as NoteCategoryCode,
          label: row.label,
          displayOrder: row.display_order,
        }));
      }
    } catch {
      // Fall through to seeded defaults
    }
  }
  return DEFAULT_NOTE_CATEGORIES.map((c) => ({ ...c }));
}
```

**In `src/lib/note-defaults.ts` (currently 111 LOC):**
1. Add `NOTE_CATEGORY_CODES`, `NoteCategoryCode` to imports from `'../types/index.ts'`.
2. Add `note_category_code?: string | null;` to `RawNoteRow`.
3. Add `noteCategory: 'ALL'` in `buildInitialNotes()` and `noteCategory: normalizeRawCategory(row.note_category_code)` in `mapSupabaseRowToNote()` (defaulting unknown/null values safely to `'ALL'`).
4. Extend `NormalizedNoteBespokeResult` to include `noteCategory: NoteCategoryCode` and validate inside `normalizeBespokeNoteInput()`:
   ```typescript
   const rawCategory = 'noteCategory' in input ? input.noteCategory : (existing?.noteCategory ?? 'ALL');
   let noteCategory: NoteCategoryCode = 'ALL';
   if (rawCategory !== undefined && rawCategory !== null) {
     const upper = String(rawCategory).trim().toUpperCase();
     if (!NOTE_CATEGORY_CODES.includes(upper as NoteCategoryCode)) {
       return { valid: false, error: 'Kategori posisi aroma harus All, Top, Heart, atau Base.' };
     }
     noteCategory = upper as NoteCategoryCode;
   }
   ```
5. Append pure tier helpers (`AnyPyramidTier`, `mapTierToCategoryCode`, `isNoteAllowedInTier`, `filterNotesByTier`, and `formatNoteCategoryLabel`):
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

   export function formatNoteCategoryLabel(code?: NoteCategoryCode | null): string {
     if (code === 'TOP') return 'Top';
     if (code === 'HEART') return 'Heart';
     if (code === 'BASE') return 'Base';
     return 'All';
   }
   ```

---

### Step 4: Update `src/lib/notes-data.ts`

- In `ensureMemoryNotesExist()` (lines 34–41): include `noteCategory: 'ALL'` when auto-registering unseen notes.
- In `saveNoteToDatabase()` (lines 132–176):
  - Supabase payload: `if (!input.id || 'noteCategory' in input) payload.note_category_code = normalized.noteCategory;`
  - Existing memory record update: `existingInMemory.noteCategory = normalized.noteCategory;`
  - New memory record push: `noteCategory: normalized.noteCategory,`

---

### Step 5: Update `/admin/notes` (`page.tsx`, `FragranceNoteTable.tsx`, `FragranceNoteModal.tsx`)

1. **`src/app/admin/notes/page.tsx`:**
   Replace `const notes = await getAllNotesWithUsage();` with:
   ```tsx
   const [notes, noteCategories] = await Promise.all([
     getAllNotesWithUsage(),
     getAllNoteCategories(),
   ]);
   ```
   Pass `<FragranceNoteTable initialNotes={notes} noteCategories={noteCategories} />`.

2. **`src/components/admin/notes/FragranceNoteTable.tsx`:**
   - Accept optional `noteCategories?: NoteCategory[]` (`DEFAULT_NOTE_CATEGORIES` fallback), forward `noteCategories={noteCategories}` to `<FragranceNoteModal />`.
   - Inside the `"Nama Aroma"` cell (`flex-wrap items-center gap-2`), render a clean tier badge (`formatNoteCategoryLabel(item.noteCategory)`):
     ```tsx
     <span className="rounded bg-neutral-800/90 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300 border border-neutral-700">
       {formatNoteCategoryLabel(item.noteCategory)}
     </span>
     ```

3. **`src/components/admin/notes/FragranceNoteModal.tsx`:**
   - Accept optional `noteCategories?: NoteCategory[]` defaulting to `DEFAULT_NOTE_CATEGORIES` (re-exported cleanly from `../../../types/index.ts`).
   - Add `const [noteCategory, setNoteCategory] = useState<NoteCategoryCode>('ALL');`.
   - In `useEffect`: initialize `setNoteCategory(note.noteCategory ?? 'ALL')` when editing, and `setNoteCategory('ALL')` when creating new notes.
   - Inside `<form>`, directly below `<Select label="Famili Olfaktori" ... />`, render:
     ```tsx
     <Select
       label="Kategori Posisi Aroma"
       value={noteCategory}
       onChange={(val) => setNoteCategory(val as NoteCategoryCode)}
       options={noteCategories.map((c) => ({ value: c.code, label: c.label }))}
     />
     ```
   - Include `noteCategory` inside `saveNoteAction({ ..., noteCategory })`.

---

### Step 6: Update Admin Product Form Picker (`FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, `ProductFormCoordinator.tsx`)

1. **`src/components/admin/form/FragrancePyramidFields.tsx` (currently `233` LOC — keep `< 250`):**
   - Import `filterNotesByTier` from `../../../lib/note-defaults.ts`.
   - Compute `const tierNotes = filterNotesByTier(availableNotes, activeTab);`.
   - Update line 114: `const enterTarget = resolveEnterMasterMatch(tierNotes, inputVal, selectedFamily, activeNotes);`.
   - Update `<MasterNotePalette />` props (lines 178–190):
     `availableNotes={tierNotes}` and pass `allMasterNotes={availableNotes}`.
   - Keep lines 194–215 (`activeNotes.map(...)`) untouched so historically saved product notes remain removable.

2. **`src/components/admin/form/MasterNotePalette.tsx` (currently `180` LOC):**
   - Add optional `allMasterNotes?: FragranceNoteWithStats[]` (defaults to `availableNotes`).
   - Compute `const exactAnyTier = findExactMasterMatch(trimmedQuery, allMasterNotes);`.
   - Update `canCreateInline` (lines 74–77):
     ```typescript
     const canCreateInline =
       hasSearch &&
       !exactAnyTier &&
       !hasNoteInLayer(activeLayerNotes, trimmedQuery);
     ```
   - When `hasSearch && exactAnyTier && !findExactMasterMatch(trimmedQuery, availableNotes)`, render a subtle helper message advising the admin that `"${exactAnyTier.name}"` is restricted to `formatNoteCategoryLabel(exactAnyTier.noteCategory)` rather than allowing a duplicate insert.

3. **`src/components/admin/form/ProductFormCoordinator.tsx` (currently `240` LOC — keep additions minimal):**
   - Import `isNoteAllowedInTier` from `../../../lib/note-defaults.ts`.
   - Inside `handleMasterNoteCreated(saved)` (lines 164–176), wrap `setNotes` and `setNoteStories` updates with `if (!isNoteAllowedInTier(saved, layer)) return;` after `setCreatedNotes(...)`.

---

### Step 7: Update Storefront `/bespoke` (`src/components/bespoke/PyramidStep.tsx`)

**Current `src/components/bespoke/PyramidStep.tsx` (lines 181–195):**
```tsx
      {/* Notes Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 max-h-72 overflow-y-auto pr-1">
        {activeNotes.map((note) => {
          const isSelected = selectedMap[activeTab].includes(note.name);

          return (
            <PyramidNoteCard
              key={note.id || note.name}
              note={note}
              isSelected={isSelected}
              onToggle={() => onToggleNote(activeTab, note.name)}
            />
          );
        })}
      </div>
```

**Replace with `filterNotesByTier` and empty-tier safeguard (`eligibleNotes = filterNotesByTier(activeNotes, activeTab)`):**
- Import `filterNotesByTier` from `'../../lib/note-defaults.ts'`.
- If `eligibleNotes.length === 0`, render a clean `rounded-lg border border-neutral-800 bg-neutral-950/60 p-6 text-center text-xs text-neutral-400` notice explaining no active notes are currently available for `${TIER_CONFIG[activeTab].title}`; otherwise render the grid from `eligibleNotes`.

---

### Step 8: Add Unit Tests (`tests/notes.test.ts` & `tests/bespoke.test.ts`)

1. **`tests/notes.test.ts`:**
   - Extend line 80 default assertion to include `n.noteCategory === 'ALL'`.
   - Verify `getAllNoteCategories()` returns 4 ordered options (`All`, `Top`, `Heart`, `Base`).
   - Verify `saveNoteToDatabase()` rejects invalid `noteCategory` values (`'INVALID'`), saves `'BASE'` / `'TOP'` cleanly, preserves `noteCategory` on partial rename edits, and `ensureMemoryNotesExist(['Yuzu'])` defaults to `'ALL'`.
2. **`tests/bespoke.test.ts`:**
   - Verify `filterNotesByTier()` returns `ALL + TOP` on `'top'`, `ALL + HEART` on `'heart'` and `'middle'`, `ALL + BASE` on `'base'`, and treats omitted `noteCategory` as `'ALL'`.

---

### Step 9: Update `docs/SESSION_STATE.md` & `CHANGELOG.md`

Document ADR-0032 deliverables, file LOC counts, and verification outputs inside `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 4. Numbered Execution Order

1. Create `supabase/migrations/20261127000001_create_note_categories.sql` and update `supabase/seed.sql`.
2. Create `src/types/note-categories.ts` and extend `src/types/index.ts`.
3. Create `src/lib/note-categories.ts`, extend `src/lib/note-defaults.ts`, and update `src/lib/notes-data.ts`.
4. Add unit tests in `tests/notes.test.ts` & `tests/bespoke.test.ts`; verify with `node --experimental-strip-types --test tests/notes.test.ts tests/bespoke.test.ts && npm run drift:check`.
5. Update `src/app/admin/notes/page.tsx`, `FragranceNoteTable.tsx`, and `FragranceNoteModal.tsx`.
6. Update `FragrancePyramidFields.tsx`, `MasterNotePalette.tsx`, and `ProductFormCoordinator.tsx`.
7. Update `src/components/bespoke/PyramidStep.tsx`.
8. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.
9. Run final verification gates: `npm run drift:check && npm test && npm run build:check`.

---

## 5. Acceptance Criteria Checklist

- [ ] `public.note_categories` seeded with `('ALL', 'All')`, `('TOP', 'Top')`, `('HEART', 'Heart')`, `('BASE', 'Base')`, read-only RLS, zero CRUD UI/actions.
- [ ] `public.fragrance_notes.note_category_code` enforces FK integrity with `DEFAULT 'ALL'` and B-tree index `idx_fragrance_notes_note_category_code`.
- [ ] Existing seeded and product auto-upserted notes default to `'ALL'`.
- [ ] `/admin/notes` allows setting `All`, `Top`, `Heart`, or `Base` per master note and displays category badges cleanly.
- [ ] Both `/bespoke` (`PyramidStep.tsx`) and `/admin/products` (`FragrancePyramidFields.tsx` / `MasterNotePalette.tsx`) filter selectable notes per active tab while keeping historical SKU notes safe and preventing duplicate cross-tier creation.
- [ ] Every source file remains strictly `< 250 LOC`, zero emojis, and `npm run drift:check && npm test && npm run build:check` pass 100%.
