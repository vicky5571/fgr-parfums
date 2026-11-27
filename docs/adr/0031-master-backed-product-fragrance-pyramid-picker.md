# ADR-0031: Master-Backed Product Fragrance Pyramid Picker

- **Status:** Accepted
- **Date:** 2026-11-27
- **Deciders:** Product Owner, Senior Engineer (Architecture Pair)
- **Refs:** ADR-0001, ADR-0010, ADR-0021, ADR-0024, ADR-0028, ADR-0030

---

## 1. Context & Business Problem

In the Admin Product Form (`src/components/admin/form/ProductFormCoordinator.tsx`, `199` LOC), section **2. Piramida Aroma (Fragrance Notes)** (`src/components/admin/form/FragrancePyramidFields.tsx`, `186` LOC) still operates on a static, hardcoded array of 13 string chips (`POPULAR_SUGGESTIONS`: `Bergamot`, `Vanilla`, `Rose`, `Oud`, `Sandalwood`, `Cardamom`, `Cedarwood`, `Iris`, `Amber`, `Musk`, `Patchouli`, `Sea Salt`, `Grapefruit`) plus free-text input.

Meanwhile, the platform already maintains a structured **Master Fragrance Notes** directory (`public.fragrance_notes`, hydrated via `getAllNotesWithUsage()` in `src/lib/notes-data.ts` and administered at `/admin/notes` per ADR-0021 and ADR-0028), storing canonical `name`, `olfactoryFamily` ("Famili Olfaktori" per ADR-0024), `description`, `liquidColor`, `isBespokeActive`, and live `productCount` / usage statistics.

Five concrete technical and operational gaps stem from keeping the product note picker disconnected from Master Data:

1. **Zero Master Discovery & Broken Category Parity:** Admin product pages (`src/app/admin/products/new/page.tsx`, `src/app/admin/products/[id]/edit/page.tsx`) fetch `getAllCategories()` for `BasicInfoFields.tsx`, yet never pass `getAllNotesWithUsage()` down into the form. Operators creating retail SKUs cannot see existing master notes, olfactory families, usage counts, or visual swatches (`getIngredientColor()`), nor click-to-toggle master notes already curated in `/admin/notes`.
2. **Casing Drift & Duplicate Master Records:** `FragrancePyramidFields.tsx` checks `currentList.includes(trimmed)` (case-sensitive), and `persistProductNotes()` (`src/lib/note-persistence.ts`) performs case-sensitive `upsert(..., { onConflict: 'name' })` and `.in('name', ...)` against `fragrance_notes.name TEXT UNIQUE`. Typing `"bergamot"` when `"Bergamot"` already exists creates a second fragmented master row, splitting product usage counts and breaking `olfactoryFamily` / `/catalog` filter alignment.
3. **Offline / Mock Store Desync:** In offline/mock fallback mode, `saveProductToDatabase()` (`src/lib/catalog-mutations.ts`) mutates products without inserting newly entered note names into `memoryNotesStore` (`src/lib/notes-data.ts`), causing `/admin/notes` to miss newly introduced ingredients during local operation.
4. **Silent Edit-Form Data Loss & Cache Staleness:**
   - `src/app/admin/products/[id]/edit/page.tsx` queries `product_notes(note_type, fragrance_notes(id, name))` without selecting `story_tagline`, `story_paragraph`, or product `categories` (unlike `src/lib/catalog.ts`), risking silent loss of `NoteStory` copy (`ADR-0010`) and category assignments when saving an existing SKU under Supabase.
   - `revalidateAllCatalogPaths()` (`src/actions/catalog.ts`) revalidates `/admin`, `/`, and `/products/[slug]`, omitting `/admin/notes` and `/catalog` even though product saves alter note usage counts and catalog filters.
5. **Strict LOC & Domain Separation Constraints:** `ProductFormCoordinator.tsx` (`199` LOC), `FragrancePyramidFields.tsx` (`186` LOC), and `src/types/index.ts` (`~241` LOC) all sit close to the mandatory `< 250 LOC` architectural ceiling. Additionally, per **ADR-0028**, retail product forms must remain independent of `isBespokeActive` so notes disabled for custom bespoke blending remain fully selectable on retail catalog SKUs.

---

## 2. Options Considered

### Option 1: Live Master Search + Famili Olfaktori Filterable Toggle Palette + Canonical Case-Insensitive Auto-Upsert (Chosen)
- Server-hydrate `availableNotes: FragranceNoteWithStats[]` unfiltered by `isBespokeActive` via `getAllNotesWithUsage()` in both `new/page.tsx` and `[id]/edit/page.tsx`, passing it through `ProductFormCoordinator` into decomposed picker subcomponents (`< 250 LOC`).
- Replace the 13 static `POPULAR_SUGGESTIONS` chips with a searchable, `"Famili Olfaktori"`-filterable Master Note Palette showing color swatches (`getIngredientColor`), family metadata, and active layer toggle state.
- Normalize newly typed inputs case-insensitively against `availableNotes` in UI and in `persistProductNotes()` (`note-persistence.ts`) before upserting genuinely net-new notes; sync `memoryNotesStore` in `catalog-mutations.ts`; patch `[id]/edit/page.tsx` query parity and `actions/catalog.ts` path revalidation.
- **Pros:** Combines one-click master selection, zero dead-ends for rapid new-SKU entry (unknown notes still auto-register safely with `note-defaults.ts` inference), instant canonical deduplication, and minimal friction without modal switching.
- **Cons:** Allows accidental typo-note creation if an operator ignores live matches and hits Enter; relies on clean client + server canonicalization logic to avoid race duplicates.

### Option 2: Strict Closed Dropdown (Master-Only Selection, No Inline New-Note Creation)
- Restrict `FragrancePyramidFields` strictly to choosing from `availableNotes`; operators needing a new note must open `/admin/notes` in another tab, create the note, and reload the product form.
- **Pros:** Guarantees 100% curated master metadata (`description`, explicit `olfactoryFamily`) before any note links to a product and removes `fragrance_notes` insert logic from `persistProductNotes()`.
- **Cons:** Introduces high operational friction when cataloging new seasonal releases with unfamiliar botanicals; risks unsaved form state loss if operators navigate away mid-draft.

### Option 3: Modal Inline Creator (Rich Master-Note Form Triggered Inside Product Form)
- Keep master picker plus open an inline dialog mirroring `FragranceNoteModal.tsx` whenever an operator clicks `"+ Buat Catatan Master Baru"` to capture `olfactoryFamily`, `description`, and `liquidColor` immediately via `saveNoteAction`.
- **Pros:** Captures rich master metadata upfront without leaving the product page.
- **Cons:** Duplicates or couples `/admin/notes` modal CRUD flows inside the product form, slows fast product entry for admins who want to assign a note now and enrich copy later, and increases state synchronization surface across modals and RSC cache.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Live Master Palette + Canonical Auto-Upsert (Chosen) | Option 2: Strict Closed Master Picker | Option 3: Embedded Inline Master-Note Modal |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High:** Zero tab-switching during rapid SKU entry; existing master notes surface immediately by name & `"Famili Olfaktori"`, while rare new ingredients still save safely and remain enrichable later in `/admin/notes`. | **Low:** Forces tab switching mid-product creation; high risk of losing unsaved form inputs or stalling urgent catalog launches. | **Medium:** Keeps operator on-page, but interrupts pyramid editing flow with extra required modal fields (`description`, `liquidColor`). |
| **Engineering Cost & `< 250 LOC` Compliance** | **Balanced:** Clean Strangler split (master-note picker subcomponent + pure canonicalization helper); reuses `getAllNotesWithUsage()`, `getIngredientColor()`, and `inferOlfactoryFamily()` without touching `src/types/index.ts`. | **Low initially, fragile operationally:** Smaller UI change, but demands empty-state cross-tab UX and still leaves edit-query / cache-revalidation bugs unfixed unless patched separately. | **High:** Couples `FragranceNoteModal` / `saveNoteAction` client mutation state with `ProductFormCoordinator`, enlarging client bundles and partial-failure rollback states. |
| **Data Integrity & Performance** | **High:** Eliminates casing duplicates (`"bergamot"` -> `"Bergamot"`) both in UI state and DB persistence (`persistProductNotes`), aligns `memoryNotesStore`, preserves `NoteStory` & `categories` on edit, and avoids bespoke coupling (`ADR-0028`). | **Highest strictness, high friction:** Zero auto-created stubs, but blocks valid retail launch if master record wasn't pre-seeded. | **Medium-High:** Rich metadata on creation, yet risks orphaned master notes created before product form submission is saved or cancelled. |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Live Master Search + Famili Olfaktori Filterable Toggle Palette + Canonical Case-Insensitive Auto-Upsert**.

The following architectural contracts are mandatory across subsequent Spec, Plan, and Implementation work:

1. **Server Hydration Without Bespoke Filtering (`ADR-0028` Invariant):**
   - `src/app/admin/products/new/page.tsx` and `src/app/admin/products/[id]/edit/page.tsx` MUST fetch `getAllNotesWithUsage()` alongside `getAllCategories()` and pass `availableNotes?: FragranceNoteWithStats[]` (optional with `[]` fallback to preserve unit test and caller backward compatibility) through `ProductFormCoordinator`.
   - `availableNotes` MUST include all master notes regardless of `isBespokeActive` (both `true` and `false` remain selectable on retail SKUs; non-bespoke notes may carry a subtle neutral indicator matching `/admin/notes` without blocking selection).
2. **Edit Page Query Parity (`src/app/admin/products/[id]/edit/page.tsx`):**
   - Align the Supabase `products` select query in `[id]/edit/page.tsx` with `src/lib/catalog.ts` so `product_notes(note_type, story_tagline, story_paragraph, fragrance_notes(id, name))` and product `categories` (`product_categories` / mapped `categories`) are hydrated cleanly—eliminating silent overwrite of `noteStories` or category links during product edits.
3. **Strangler Pattern & `< 250 LOC` Discipline:**
   - Extract UI filtering, family chips (`"Famili Olfaktori"` per ADR-0024), swatch rendering (`getIngredientColor`), and clickable master pills into a dedicated subcomponent rather than inflating `FragrancePyramidFields.tsx` (`186` LOC) or `ProductFormCoordinator.tsx` (`199` LOC).
   - Extract pure case-insensitive note resolution, deduplication, and family-grouping logic into a reusable, testable helper module (`src/lib/`), keeping `src/types/index.ts` (`~241` LOC) unmodified or strictly `< 250 LOC`.
4. **Canonical Case-Insensitive Persistence (`note-persistence.ts` & `catalog-mutations.ts`):**
   - **UI resolution:** Matching user input against `availableNotes` (`name.trim().toLowerCase()`) resolves to the master note's canonical casing (e.g., `"bergamot"` -> `"Bergamot"`) before updating `top`/`middle`/`base` state.
   - **Database resolution (`persistProductNotes`):** Before inserting, resolve requested note names case-insensitively against existing `public.fragrance_notes` rows so pre-existing records with different casing are reused rather than duplicated into `fragrance_notes.name TEXT UNIQUE`; only genuinely unseen notes are inserted using safe defaults (`{ name }` + DB/helper defaults).
   - **Offline/mock parity (`saveProductToDatabase`):** Ensure newly created product notes not yet present in `memoryNotesStore` are registered in-memory with `inferOlfactoryFamily()` defaults so `/admin/notes` immediately reflects them.
5. **Revalidation Alignment (`src/actions/catalog.ts`):**
   - Extend `revalidateAllCatalogPaths()` to also revalidate `/admin/notes` and `/catalog` whenever products are created, updated, or deleted.

---

## 5. Failure Modes & Operational Resilience

- **Empty Master Fetch / Offline Degradation:** If Supabase is unavailable or `getAllNotesWithUsage()` returns fallback/empty records, `FragrancePyramidFields` continues accepting typed entries cleanly via the same input bar (`availableNotes = []` safe default), preventing admin SKU workflows from blocking.
- **Database Race Condition on Concurrent Auto-Upsert:** If two admins simultaneously save new products referencing the same unseen note (e.g., `"Saffron"` and `"saffron"`), case-insensitive query lookup followed by `{ onConflict: 'name', ignoreDuplicates: true }` prevents fatal unique-constraint failures for identical casings; if a residual distinct-casing race slips through, `/admin/notes` continues displaying both rows cleanly with usage counts and non-destructive merge/cleanup remains manual in Admin.
- **Note Story Preservation on Rename / Dedupe:** Because `NoteStory` keys by `(note, layer)` inside `product_notes`, canonicalizing casing before attaching to `top`/`middle`/`base` prevents orphaned or unlinked `story_tagline` / `story_paragraph` records. Fixing `[id]/edit/page.tsx` hydration preserves existing stories on unrelated edits.

---

## 6. Consequences & Accepted Technical Debt

### Positive
- Eliminates the stale 13-item hardcoded `POPULAR_SUGGESTIONS` list in favor of live database/mock master data from `/admin/notes`.
- Closes silent Supabase edit bugs in `[id]/edit/page.tsx` (`story_tagline`, `story_paragraph`, `categories`) and cache staleness on `/admin/notes` and `/catalog`.
- Prevents casual casing duplicates in `fragrance_notes` while keeping SKU entry fast and single-screen.

### Accepted Technical Debt & Negative Consequences
- **No Database Functional Unique Index in This Change:** `fragrance_notes.name` stays `TEXT UNIQUE` (case-sensitive in PostgreSQL) rather than adding a destructive SQL migration defining `UNIQUE (lower(trim(name)))` right now, because legacy/seeded data would first require conflict deduplication. Case-insensitivity is therefore enforced in application/persistence code until a future migration dedupes existing rows.
- **Minimal Metadata on Auto-Created Notes:** Net-new notes typed inline inside the product form are inserted with `name` and inferred `olfactoryFamily` / swatch defaults (`note-defaults.ts`); admins still visit `/admin/notes` afterward to write bespoke descriptions or fine-tune `liquidColor` / `bespokeSurcharge` if desired.



