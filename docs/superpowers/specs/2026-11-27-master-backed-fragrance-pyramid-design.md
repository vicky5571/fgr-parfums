# Technical Specification: Master-Backed Fragrance Pyramid Picker

- **Status:** Approved
- **Date:** 2026-11-27
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0031: Master-Backed Product Fragrance Pyramid Picker](../../adr/0031-master-backed-product-fragrance-pyramid-picker.md)

---

## 1. Executive Summary

This specification defines the upgrade of Section **2. Piramida Aroma (Fragrance Notes)** in the Admin Product Form (`src/components/admin/form/FragrancePyramidFields.tsx`) from a static 13-string list (`POPULAR_SUGGESTIONS`) to a live **Master-Backed Fragrance Pyramid Picker** driven by `public.fragrance_notes` (`getAllNotesWithUsage()`).

Core architectural deliverables:
1. **Unfiltered Master Hydration (`ADR-0028` Compliant):** Hydrate `availableNotes: FragranceNoteWithStats[]` via `getAllNotesWithUsage()` in both `src/app/admin/products/new/page.tsx` and `src/app/admin/products/[id]/edit/page.tsx`, passing it through `ProductFormCoordinator` without filtering out `isBespokeActive === false` records.
2. **Strangler UI Decomposition (`< 250 LOC`):** Extract the searchable, `"Famili Olfaktori"`-filterable Master Note Palette into a focused subcomponent (`MasterNotePalette.tsx`) and pure lookup/canonicalization logic into `src/lib/note-pyramid-helpers.ts`.
3. **Canonical Case-Insensitive Integrity:** Normalize case-insensitively on both client state and Supabase persistence (`persistProductNotes`), sync net-new notes into `memoryNotesStore` during mock saves (`saveProductToDatabase`), fix `[id]/edit/page.tsx` `NoteStory` & category hydration parity, and extend `revalidateAllCatalogPaths()` to cover `/admin/notes` and `/catalog`.

---

## 2. State Machine, UX Flow & Guard Conditions

### 2.1 Component State Model

| State Key | Type | Initial Value | Owner | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `activeTab` | `NoteLayer` (`'top' \| 'middle' \| 'base'`) | `'top'` | `FragrancePyramidFields` | Selects active pyramid layer being edited |
| `inputVal` | `string` | `''` | `FragrancePyramidFields` | Unified search filter & custom note entry string |
| `selectedFamily` | `string` (`'ALL'` or family name) | `'ALL'` | `FragrancePyramidFields` (passed to `MasterNotePalette`) | Filters palette by `"Famili Olfaktori"` (`ADR-0024`) |

### 2.2 State Transitions & Guard Rules

1. **Layer Switching (`onClick` tab button):**
   - Sets `activeTab` to `'top' | 'middle' | 'base'`.
   - Preserves `selectedFamily` and `inputVal` so an operator browsing e.g. `Citrus` or searching `"cedar"` can assign notes rapidly across layers without re-typing.
2. **Search Input Change (`onChange`):**
   - Updates `inputVal` synchronously.
   - Live-filters master palette items case-insensitively across `note.name` and `note.olfactoryFamily`.
   - Does **not** mutate `notes` or `noteStories`.
3. **Famili Olfaktori Filter Toggle (`onSelectFamily(family)`):**
   - Clicking `'Semua'` resets `selectedFamily = 'ALL'`.
   - Clicking a non-`'ALL'` family pill sets `selectedFamily = family`; clicking the currently active family pill toggles back to `'ALL'`.
4. **Master Palette Chip Toggle (`onToggleMasterNote(masterName)`):**
   - Checks active layer containment **case-insensitively**: `hasNoteInLayer(currentLayerNotes, masterName)`.
   - **If present in active layer:** calls `removeNote(activeTab, matchedExistingName)` -> removes note from `notes[activeTab]` and filters out matching `(note, layer)` entry in `noteStories`. Does **not** alter `inputVal` or `selectedFamily` so consecutive multi-pick remains uninterrupted.
   - **If absent in active layer:** adds `masterName` (master's canonical casing) to `notes[activeTab]`, appends blank `NoteStory` `{ note: masterName, layer: activeTab, tagline: '', paragraph: '' }` if absent, and keeps `inputVal` intact so operators can click multiple filtered search results in sequence.
5. **Text Confirm (`Enter` key or `+ Pilih` button) — Strict Non-Creation Rule & Pill Indicator:**
   - Guard: Ignore if `inputVal.trim() === ''` or IME composing (`isComposing || keyCode === 229`).
   - Calls `resolveEnterMasterMatch(availableNotes, inputVal, selectedFamily, activeLayerNotes)`:
     1. Exact case-insensitive master match (`findExactMasterMatch`) -> eligible only if not yet selected in `activeLayerNotes`.
     2. Else first unselected direct substring match in `filterAndSortMasterNotes(...)`.
     3. Else first unselected fuzzy typo match in `findFuzzyMasterMatches(...)` (Restricted Damerau-Levenshtein: query length `4–6` max distance `1`, length `7+` max distance `2`, checked across full name and space/punctuation tokens).
   - **Visual Keycap Cue:** When `searchQuery` is non-empty, whichever unselected chip matches `enterTargetId` renders an inline Enter keycap SVG icon (`CornerDownLeft` arrow, zero-emoji compliant, plus `<span className="sr-only">(tekan Enter untuk memilih)</span>`) so operators see unambiguously which pill pressing `Enter` will add.
   - **Never creates net-new notes on `Enter` under any condition:** If `resolveEnterMasterMatch` returns `undefined` (e.g., `"Yuzu"` or already-selected match), pressing `Enter` performs no mutation. Net-new notes can ONLY be created via clicking `+ Tambah "<trimmed>" sebagai catatan baru`, which opens the shared `FragranceNoteModal` (`src/components/admin/notes/FragranceNoteModal.tsx`) pre-filled with `initialName` and immediately syncs the newly saved master note into local picker state and the active pyramid layer.
6. **Palette Grouping & Three-Tier Chip Hierarchy (`MasterNotePalette.tsx` & `MasterNoteChip.tsx`):**
   - **Moved Below Grouping:** Selected notes for `activeTab` render cleanly in a dedicated `"Sudah dipilih di layer ini:"` row below the unselected options strip (and below any `"Mungkin Anda maksud:"` suggestions), keeping top candidate pills unobstructed.
   - **Chosen (`isSelected`):** High-contrast amber badge (`border-amber-400/80 bg-amber-500/25 font-semibold shadow-sm`).
   - **Enter Target (`!isSelected && isEnterTarget`):** 50%-reduced subtle active wash (`border-amber-400/25 bg-amber-500/[0.06]`) plus inline Enter keycap badge.
   - **Other Unselected Options (`!isSelected && !isEnterTarget`):** Standard neutral dark pill styling (`border-neutral-800/90 bg-neutral-900/90`) with zero active amber highlight clutter.
6. **Cross-Layer Behaviour (Approved Default):**
   - Same note ingredient IS permitted in multiple layers (e.g. `Bergamot` in both `Top` and `Base` accords).
   - Master chips already used in one of the *other* two layers display a compact muted layer badge (e.g., `Top`, `Heart`, `Base`) while remaining clickable for the active layer.
7. **Inline Create CTA Visibility Guard:**
   - Render interactive create banner `+ Tambah "<trimmed>" sebagai catatan baru` above/within the palette area **only when**:
     1. `inputVal.trim().length > 0`, AND
     2. `findExactMasterMatch(inputVal, availableNotes) === undefined`, AND
     3. `!hasNoteInLayer(currentLayerNotes, inputVal.trim())`.
8. **Empty / Offline Master Fallback Guard:**
   - If `availableNotes.length === 0`, hide the `"Famili Olfaktori"` filter bar cleanly and render muted helper text noting free-text entry remains active, ensuring forms never lock up if Master Data is empty.

---

## 3. Data Contracts, SSOT Boundaries & Pure Logic Signatures

### 3.1 SSOT Types (`src/types/index.ts` & `src/lib/notes-data.ts`)
- **Zero bloat in `src/types/index.ts` (`~241` LOC `< 250 LOC`):** Reuse existing `FragranceNote`, `NoteLayer`, `NoteStory`, and `FragrancePyramid` from `src/types/index.ts`, plus `FragranceNoteWithStats` exported by `src/lib/notes-data.ts`.
- Do NOT add duplicate inline note interfaces inside React components.
- Note usage & family metadata read by the picker use `FragranceNoteWithStats` (`id`, `name`, `olfactoryFamily?`, `liquidColor?`, `isBespokeActive?`, `productCount?`, `totalUsage`).

### 3.2 Pure Logic Module (`src/lib/note-pyramid-helpers.ts`)
Create a dedicated client-safe pure module (`< 120` LOC) housing all canonicalization, filtering, sorting, and layer inspection helpers:

```typescript
import type { NoteLayer, NoteStory } from '../types/index.ts';
import type { FragranceNoteWithStats } from './notes-data.ts';

export function normalizeNoteKey(name: string): string;

export function findExactMasterMatch(
  input: string,
  catalog: FragranceNoteWithStats[]
): FragranceNoteWithStats | undefined;

export function resolveCanonicalNoteName(
  input: string,
  catalog: FragranceNoteWithStats[]
): string;

export function hasNoteInLayer(layerNotes: string[], targetName: string): boolean;

export function getCrossLayerUsage(
  noteName: string,
  activeLayer: NoteLayer,
  pyramid: { top: string[]; middle: string[]; base: string[] }
): NoteLayer[];

export function extractOlfactoryFamilies(catalog: FragranceNoteWithStats[]): string[];

export function filterAndSortMasterNotes(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string
): FragranceNoteWithStats[];

export function damerauLevenshteinDistance(a: string, b: string): number;

export function findFuzzyMasterMatches(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string,
  excludeIds?: Set<string>
): FragranceNoteWithStats[];

export function resolveEnterMasterMatch(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string,
  activeLayerNotes?: string[]
): FragranceNoteWithStats | undefined;

export function canonicalizePyramidPayload(
  notes: { top: string[]; middle: string[]; base: string[] },
  stories: NoteStory[],
  catalog: Array<{ name: string }>
): {
  notes: { top: string[]; middle: string[]; base: string[] };
  noteStories: NoteStory[];
};
```

#### Behavioral Contracts for Pure Helpers:
- `normalizeNoteKey(name)`: Returns `name.trim().toLowerCase()`.
- `resolveCanonicalNoteName(input, catalog)`: Trims `input`; returns matching `catalogEntry.name` if `normalizeNoteKey` matches, else trimmed `input`.
- `extractOlfactoryFamilies(catalog)`: Collects distinct trimmed non-empty `olfactoryFamily` strings sorted alphabetically (`localeCompare`). Falls back to `'Aromatic'` only when a note lacks `olfactoryFamily`? No: treats undefined `olfactoryFamily` cleanly without inventing fake pill groups if none exist, or groups missing values as `'Aromatic'` consistently with `note-defaults.ts`.
- `filterAndSortMasterNotes(catalog, searchQuery, selectedFamily)`:
  - Matches `selectedFamily === 'ALL'` OR `(note.olfactoryFamily || 'Aromatic') === selectedFamily`.
  - Matches `searchQuery.trim() === ''` OR `note.name` or `note.olfactoryFamily` contains `searchQuery.trim().toLowerCase()`.
  - Sorts by `totalUsage` descending, then `name.localeCompare` ascending (so signature house notes always surface at the top).
- `canonicalizePyramidPayload(notes, stories, catalog)`:
  - Resolves every entry in `top`, `middle`, `base` against `catalog`, removes case-insensitive duplicates within each individual layer while preserving insertion order, and remaps `NoteStory.note` strings to the canonicalized name cleanly.

---

## 4. UI Presentation, Server Hydration & Persistence Contracts

### 4.1 Server Pages Hydration & Edit Query Fix
1. **`src/app/admin/products/new/page.tsx`:**
   - Fetch `const [categories, availableNotes] = await Promise.all([getAllCategories(), getAllNotesWithUsage()]);`
   - Pass `<ProductFormCoordinator availableCategories={categories} availableNotes={availableNotes} />`.
2. **`src/app/admin/products/[id]/edit/page.tsx`:**
   - Fetch `categories` and `availableNotes` in parallel via `Promise.all([getAllCategories(), getAllNotesWithUsage()])`.
   - Fix the Supabase `.from('products').select(...)` note selection (lines 42–45) to match `src/lib/catalog.ts` (`fetchLiveProducts`) verbatim:
     ```ts
     product_notes(
       note_type,
       story_tagline,
       story_paragraph,
       fragrance_notes(id, name)
     )
     ```
     *(Verified: `supabase/migrations/` does not define a `product_categories` migration table; matching `fetchLiveProducts()` restores `story_tagline` & `story_paragraph` safely without querying unmigrated tables.)*
   - Pass `<ProductFormCoordinator initialData={product} availableCategories={categories} availableNotes={availableNotes} />`.
3. **`src/components/admin/form/ProductFormCoordinator.tsx` (`199` LOC `< 250`):**
   - Extend props: `availableNotes?: FragranceNoteWithStats[]` (optional with `[]` default for caller/test resilience).
   - Forward `availableNotes={availableNotes}` to `<FragrancePyramidFields />`.

### 4.2 Decomposed UI Components (`< 250 LOC` Each)
1. **`src/components/admin/form/MasterNotePalette.tsx` (New Subcomponent, `< 150` LOC):**
   - Props: `{ availableNotes, activeTab, topNotes, middleNotes, baseNotes, searchQuery, selectedFamily, onSelectFamily, onToggleNote, onCreateNote }`
   - UI Rules:
     - **Famili Olfaktori Filter Bar (`ADR-0024`):** Label `"Famili Olfaktori:"`, pill `"Semua"` (`'ALL'`) + one pill per extracted family. Active pill uses amber highlight (`border-amber-500/40 bg-amber-500/15 text-amber-300`).
     - **Net-New Inline CTA:** When no exact case-insensitive master match exists for non-empty `searchQuery.trim()`, renders button: `+ Tambah "<trimmed>" sebagai catatan baru (tersimpan saat produk disimpan)`.
     - **Master Note Chips:** Each chip renders:
       - `8px` circular color swatch inline `style={{ backgroundColor: getIngredientColor(note.name, availableNotes) }}`
       - Canonical `note.name`
       - Selected state styling when present on `activeTab` (amber highlight + checkmark / toggle feel)
       - Compact metadata: `(note.totalUsage ?? 0) > 0` subtle usage counter (e.g., `· 2`) and cross-layer indicator badges (`Top`, `Heart`, `Base`) if active on other layers.
       - Uniform appearance regardless of `isBespokeActive` (`ADR-0028`).
2. **`src/components/admin/form/FragrancePyramidFields.tsx` (Refactored, `< 180` LOC):**
   - Props add optional `availableNotes?: FragranceNoteWithStats[]` (default `[]`).
   - Deletes `POPULAR_SUGGESTIONS` static array completely.
   - Selected notes in active layer also render a color dot (`getIngredientColor`) matching the master palette for visual continuity, alongside existing `&times;` remove button and `<NoteStoryFields />`.

### 4.3 Persistence, Offline Sync & Revalidation Contracts
1. **Supabase Canonical Persistence (`src/lib/note-persistence.ts`):**
   - Inside `persistProductNotes(supabase, productId, notes, noteStories)`:
     1. Clear existing pivot rows: `await supabase.from('product_notes').delete().eq('product_id', productId);`
     2. Collect per-layer entries and deduplicate **case-insensitively per layer** (ignoring whitespace-only strings). Return early if empty.
     3. Query existing master notes: `await supabase.from('fragrance_notes').select('id, name')` -> build `existingByLower` Map keyed by `name.trim().toLowerCase()`.
     4. Compute distinct `missingNames` (preserving the first trimmed spelling of each unseen lowercase key).
     5. If `missingNames.length > 0`, run `.from('fragrance_notes').upsert(missingNames.map((name) => ({ name })), { onConflict: 'name', ignoreDuplicates: true })`, then `.from('fragrance_notes').select('id, name').in('name', missingNames)` and populate `existingByLower`.
     6. Resolve every pivot row `note_id` via `existingByLower.get(normalizeNoteKey(n.name))?.id` and match `NoteStory` case-insensitively by `${normalizeNoteKey(n.name)}|${n.layer.toLowerCase()}` before inserting into `product_notes`.
   - Preserve `{ name }` minimal insert payload so PostgreSQL defaults from `20261125000001_extend_fragrance_notes_bespoke_fields.sql` remain intact (`ADR-0028`).
2. **Offline / Memory Sync (`src/lib/notes-data.ts` & `src/lib/catalog-mutations.ts`):**
   - Export `ensureMemoryNotesExist(noteNames: string[]): void` from `src/lib/notes-data.ts` which checks `memoryNotesStore` case-insensitively and appends net-new notes with `inferOlfactoryFamily(trimmed)`, `description: undefined`, `bespokeSurcharge: 0`, `liquidColor: null`, `isBespokeActive: true`.
   - Inside `saveProductToDatabase()` (`src/lib/catalog-mutations.ts`):
     - Canonicalize `input.notes` and `input.noteStories` against `memoryNotesStore` when running in memory mode, invoke `ensureMemoryNotesExist([...allNoteNames])`, and store canonical notes on `formattedProduct`.
3. **Cache Revalidation (`src/actions/catalog.ts`):**
   - Update `revalidateAllCatalogPaths()` to:
     ```ts
     function revalidateAllCatalogPaths() {
       revalidatePath('/admin');
       revalidatePath('/admin/notes');
       revalidatePath('/');
       revalidatePath('/catalog');
       revalidatePath('/products/[slug]', 'page');
     }
     ```

---

## 5. Failure & Recovery Modes

| Failure Scenario | Root Cause | System Behavior & Recovery |
| :--- | :--- | :--- |
| **`getAllNotesWithUsage()` fails or returns `[]` offline** | Supabase unavailable / unseeded database | `getAllNotesWithUsage()` falls back seamlessly to `memoryNotesStore`; if still empty (`availableNotes = []`), `MasterNotePalette` hides family filters and keeps free-text input operational. |
| **Admin types existing note in different casing (e.g., `"bergamot"` instead of `"Bergamot"`)** | Keyboard entry without clicking chip | UI `resolveCanonicalNoteName()` maps `"bergamot"` -> `"Bergamot"` before appending to state; backend `persistProductNotes()` also checks existing `fragrance_notes` case-insensitively before inserting, preventing duplicate rows. |
| **Duplicate note typed twice in same layer** | Rapid clicks or Enter after chip toggle | `hasNoteInLayer()` blocks duplicate insertion case-insensitively; if triggered via Enter/`+ Tambah`, clears `inputVal` safely without altering `noteStories`. |
| **Concurrent save of unseen note name across two admin sessions** | Parallel writes for same net-new note | Exact-case concurrent insert handled cleanly via `{ onConflict: 'name', ignoreDuplicates: true }` before re-selecting `id, name`. Residual mixed-case race duplicates remain inspectable/cleanable in `/admin/notes`. |
| **Editing existing product drops `NoteStory` copy in Supabase** | Previously omitted `story_tagline, story_paragraph` in `[id]/edit/page.tsx` | Restoring query parity with `catalog.ts` hydrates `noteStories` cleanly before form mount. |
| **Abandoning product draft after typing net-new note** | Admin navigates away without submitting | Unseen note lived only in client form state; zero orphaned stub records pollute `public.fragrance_notes` or `memoryNotesStore`. |

---

## 6. Acceptance Criteria & Verification Checklist

### Functional & UX Criteria
1. Opening `/admin/products/new` and `/admin/products/[id]/edit` renders the **Master Note Palette** populated from Master Fragrance Notes (`/admin/notes`), ordered by usage descending then A–Z, with zero `POPULAR_SUGGESTIONS` hardcoded strings remaining.
2. Each master note chip shows its color swatch (`getIngredientColor`), canonical name, usage count badge (when `> 0`), and toggles active selection on the active pyramid layer (`Top`, `Heart`, `Base`). Already-selected chips are grouped into a `"Sudah dipilih di layer ini:"` row below the unselected options strip (`border-amber-400/80 bg-amber-500/25`), the `Enter`-target pill renders a subtle 50%-reduced amber highlight (`border-amber-400/25 bg-amber-500/[0.06]`) plus inline Enter keycap SVG, and all other recommended options stay neutral (`border-neutral-800/90 bg-neutral-900/90`).
3. Selecting `"Famili Olfaktori"` pills (including `"Semua"`) and/or typing in the search bar filters visible master chips in real time across `name` and `olfactoryFamily`. Typo queries (e.g., `"tubeerose"` for `"Tuberose"`, `"peper"` for `"Pink Pepper"`) surface fuzzy suggestions under `"Mungkin Anda maksud:"` using Damerau-Levenshtein tolerance (`length 4–6: <= 1`, `length >= 7: <= 2`).
4. Notes with `isBespokeActive === false` appear in the palette cleanly and remain fully selectable on retail products (`ADR-0028`).
5. Typing `"bergamot"` or `"tubeerose"` + `Enter` selects `"Bergamot"` / `"Tuberose"` cleanly. Pressing `Enter` on an unseen name like `"Yuzu"` does **not** create a new note; clicking `+ Tambah "Yuzu" sebagai catatan baru` opens the shared `FragranceNoteModal` pre-filled with `"Yuzu"`, saves directly to `fragrance_notes` via `saveNoteAction`, syncs the new note into the palette immediately, and adds it to the active pyramid layer.
6. Selecting a note already placed on another layer displays a compact cross-layer indicator (`Top` / `Heart` / `Base`) without blocking selection.
7. Editing a Supabase-backed product preserves existing `NoteStory` `tagline` & `paragraph` values (`[id]/edit/page.tsx` fix).
8. Saving or deleting a product revalidates `/admin/notes` and `/catalog` cleanly (`src/actions/catalog.ts`).

### Engineering & Architectural Verification
- Unit tests (`tests/note-pyramid-helpers.test.ts` + extensions to `tests/admin-catalog.test.ts` and `tests/notes.test.ts`) verify:
  - Case-insensitive canonical resolution, layer dedupe, cross-layer badges, `"Famili Olfaktori"` extraction & filtering, usage sorting.
  - `persistProductNotes()` mock Supabase client test: existing `"Bergamot"` reused when product submits `"bergamot"`; genuinely net-new `"Yuzu"` inserted once cleanly.
  - `saveProductToDatabase()` offline sync inserts unseen product note into `memoryNotesStore` safely and re-hydrates canonical casing.
- Every modified/created file under `src/` obeys `< 250 LOC` (`npm run drift:check` passes).
- Full test suite (`npm test`) and production build check (`npm run build:check`) pass with 0 failures/errors.

---

## 7. Non-Goals (Out of Scope)

- SQL migration adding a functional unique index `UNIQUE (lower(trim(name)))` or automated deduplication script on existing `fragrance_notes` rows.
- Rich inline modal creation (`description`, `bespokeSurcharge`, `liquidColor` pickers) inside the product form (remains exclusively on `/admin/notes`).
- Storefront `/catalog`, `/bespoke`, or `/products/[slug]` visual changes.
- Adding new columns or types to `src/types/index.ts`.



