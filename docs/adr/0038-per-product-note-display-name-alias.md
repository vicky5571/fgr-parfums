# ADR-0038: Per-Product Fragrance Note Display Name Alias on `product_notes`

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0010, ADR-0020, ADR-0024, ADR-0028, ADR-0031, ADR-0032, ADR-0037

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

FRG Parfume normalizes fragrance ingredients cleanly inside global master data (`public.fragrance_notes`, `ADR-0001`, `ADR-0021`, `ADR-0031`, `ADR-0032`) so `/admin/notes` tracks accurate product usage counts, `/bespoke` serves curated raw tinctures (`isBespokeActive`), and `/catalog` note filter chips stay uncluttered.

However, signature artisanal perfumes occasionally pair poetic or bespoke blend-specific labels with standard master ingredients. For instance, *"Imperial Wedding Solo"* uses canonical notes `Tuberose` and `Animalik`, yet on its product detail page should display **`Dark Tuberose`** and **`Woody Animalik`** in **both**:
1. The Fragrance Pyramid table ([`ProductNotesTable.tsx`](../../src/components/product/ProductNotesTable.tsx)) immediately beneath the scent description (`Top / Heart / Base`), and
2. The Note Storytelling scrollytelling panel ([`NoteStoryScrollytelling.tsx`](../../src/components/product/NoteStoryScrollytelling.tsx) rail + [`NoteStoryStage.tsx`](../../src/components/product/NoteStoryStage.tsx) heading & fallback copy).

Introducing custom note labels without an explicit pivot-scoped alias creates four concrete architectural hazards:
- **Master Catalog Fragmentation:** Creating net-new `fragrance_notes` rows (`"Dark Tuberose"`) splits product counts, pollutes `/bespoke` (unless manually deactivated), and breaks canonical `/catalog` note filtering (`"Tuberose"`).
- **Roundtrip Data Corruption:** Replacing `product.notes` strings at read time would cause `[id]/edit/page.tsx` + `persistProductNotes()` to treat `"Dark Tuberose"` as an unseen master ingredient on save.
- **Partial Story Override Disconnect:** [note-story.ts](../../src/lib/note-story.ts) currently discards `NoteStory` entries unless both `tagline` and `paragraph` are non-empty; overriding only `displayName` would silently revert to the canonical note name unless decoupled cleanly.
- **Search Discoverability & LOC Ceiling:** Customers seeing `"Dark Tuberose"` on `/products/[slug]` must also find the perfume via `CatalogSearchBar` (`matchesProductSearch`), while `ProductFormCoordinator.tsx` (`242` LOC) and `FragrancePyramidFields.tsx` (`236` LOC) must stay strictly beneath `250` LOC.

---

## 2. Options Considered

### Option 1: Additive `displayName` on `NoteStory` / `public.product_notes.display_name` + Pure Display Resolver (Chosen)
- Keep `Product.notes` (`FragrancePyramid`: `{ top, middle, base }`) strictly **canonical** (`Tuberose`, `Animalik`) across catalog filters, `/admin/notes` usage tracking, color derivation (`getProductThemeColor`), and admin pyramid hydration.
- Add nullable `display_name TEXT` on `public.product_notes` via additive migration and optional `displayName?: string` on `NoteStory` in `src/types/index.ts`.
- Add pure helpers (`getDisplayedNoteName(product, canonicalNote, layer)`) inside `src/lib/note-story.ts` consumed cleanly by:
  - [`ProductNotesTable.tsx`](../../src/components/product/ProductNotesTable.tsx) (Top / Heart / Base table rows)
  - [`NoteStoryScrollytelling.tsx`](../../src/components/product/NoteStoryScrollytelling.tsx) + [`NoteStoryStage.tsx`](../../src/components/product/NoteStoryStage.tsx) (navigation rail, stage title, and generic fallback tagline)
  - [`matchesProductSearch()`](../../src/lib/formatters.ts) (`/catalog` instant search matching canonical notes **and** custom display names)
- Place `"Nama Tampilan Khusus (Opsional)"` cleanly inside [`NoteStoryFields.tsx`](../../src/components/admin/form/NoteStoryFields.tsx) (above `Tagline` and `Paragraf`) with fallback hint `Default: <canonicalNote>`.

### Option 2: Separate `noteAliases` State Prop & Dedicated UI Section in `FragrancePyramidFields.tsx`
- Keep `NoteStory` limited strictly to `tagline`/`paragraph`, define a new `ProductNoteAlias` entity on `Product`, and render a second per-note customization loop inside `FragrancePyramidFields.tsx`.
- **Pros:** Separates display overrides from story fields in TypeScript naming.
- **Cons:** Duplicates the exact `(note, layer)` loop already handled by `NoteStoryFields`, blows past `< 250 LOC` on `FragrancePyramidFields.tsx` (`236` LOC) and `ProductFormCoordinator.tsx` (`242` LOC), and doubles synchronization logic across `canonicalizePyramidPayload` and `persistProductNotes`.

### Option 3: Overwrite `product.notes` Strings with `display_name` at Read Time
- Replace `notes.top/middle/base` array elements in `mapSupabaseRowToProduct()` with `display_name || fragrance_notes.name`.
- **Pros:** Zero changes needed inside `ProductNotesTable` or `NoteStoryScrollytelling`.
- **Cons:** Breaks `/catalog` canonical note filtering (`getAllFragranceNotes`, `CatalogViewer`), breaks in-memory usage counts (`notes-data.ts`), and causes edit-form roundtrips (`[id]/edit/page.tsx` $\rightarrow$ `persistProductNotes`) to submit `"Dark Tuberose"` as a duplicate net-new master ingredient in `public.fragrance_notes`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Extend `NoteStory` & `product_notes.display_name` + Resolver (Chosen) | Option 2: Separate `noteAliases` UI & Array | Option 3: Overwrite `Product.notes` at Read Time |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** — Canonical inventory, catalog filters, & usage counts remain pure while SKUs gain editorial naming | Moderate — Forces two separate per-note sections in Admin for one database row | **Broken** — Saving an edited product leaks custom display aliases into `fragrance_notes` |
| **Engineering Cost & `< 250 LOC` Budget** | **Lowest** — Extends `56`-LOC `NoteStoryFields.tsx`; **0 lines added** to `242`-LOC coordinator | **Exceeds LOC budget** — Pushes `236`/`242`-LOC form modules past `250` LOC | Low upfront, severe maintenance risk |
| **Data Integrity & Storefront Sync** | **Strong** — `(product, note, layer)` pivot cascade; partial stories keep `displayName`; `/catalog` search indexes both | Moderate — Dual arrays tracking the same pivot key risk state desync | Poor — Fractures string identity between catalog & master table |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Additive `displayName` on `NoteStory` / `public.product_notes.display_name` + Pure Display Resolver**.

1. **Database Migration (`public.product_notes`):**
   - Execute additive idempotent DDL:
     ```sql
     ALTER TABLE public.product_notes
       ADD COLUMN IF NOT EXISTS display_name TEXT;
     ```
   - Empty or whitespace-only inputs persist as `NULL`, preserving existing rows cleanly with zero backfill needed and inheriting pivot RLS policies.
2. **SSOT Contract (`src/types/index.ts`):**
   - Extend `NoteStory` with `displayName?: string;` cleanly (`src/types/index.ts` remains `< 236` LOC).
   - `Product.notes` (`FragrancePyramid`: `{ top, middle, base }`) MUST ALWAYS hold **canonical** `fragrance_notes.name` strings.
3. **Pure Resolution & Fallback Separation (`src/lib/note-story.ts`):**
   - Add pure helper `getDisplayedNoteName(product, note, layer): string` returning `story.displayName.trim()` if present (matching `(note, layer)` case-insensitively), else canonical `note`.
   - `getNoteStory()` MUST apply `displayName` to scrollytelling titles and Indonesian fallback copy (`"${LAYER_LABEL[layer]} · ${displayLabel}"`) **independently** of whether `tagline`/`paragraph` are filled—while preserving exact backward-compatible return shape (never injecting `displayName: undefined`) when unset.
4. **Storefront Rendering & Dual Search Index:**
   - **Pyramid Summary (`ProductNotesTable.tsx`):** Accepts `noteStories?: NoteStory[]` alongside `notes` and renders `getDisplayedNoteName({ noteStories }, note, layer)` for each Top/Heart/Base row.
   - **Scrollytelling (`NoteStoryScrollytelling.tsx`, `NoteStoryStage.tsx`):** Left navigation rail displays `step.story.displayName?.trim() || step.note`; stage heading displays `story.displayName?.trim() || story.note`.
   - **Search vs Filter (`CatalogViewer.tsx`, `matchesProductSearch()`):** `FragranceNoteFilter` chips remain strictly canonical (`Tuberose`, `Animalik`); `matchesProductSearch()` searches both canonical `product.notes` **and** `noteStories[].displayName`.
   - **Bespoke Isolation:** `/bespoke` continues displaying canonical master names (`fragrance_notes.name`).
5. **Persistence & Edit Roundtrip Fidelity:**
   - Update `persistProductNotes()`, `canonicalizePyramidPayload()`, `mapSupabaseRowToProduct()`, and `src/app/admin/products/[id]/edit/page.tsx` to carry `display_name` / `displayName` cleanly on both Supabase and `MOCK_PRODUCTS` memory fallback.
   - Update `NoteStoryFields.tsx` (`56` LOC) with `"Nama Tampilan Khusus (Opsional)"` placed cleanly above `Tagline` & `Paragraf`, preserving `< 250 LOC` on every coordinator file.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Preserves normalized master fragrance data (`ADR-0001`, `ADR-0031`), `/catalog` filter clarity, and `/bespoke` raw ingredient names while unlocking brand storytelling customization per SKU (`"Dark Tuberose"`, `"Woody Animalik"`).
- Keeps `ProductFormCoordinator.tsx` (`242` LOC) and `FragrancePyramidFields.tsx` (`236` LOC) completely unchanged in line count (`< 250 LOC`).

### Accepted Negative Consequences / Technical Debt
- Naming `NoteStory` inside `src/types/index.ts` now carries `displayName` alongside `tagline`/`paragraph` (`per-product note customization` rather than purely story prose) — consciously accepted to avoid duplicating `(note, layer)` arrays and blowing past `250 LOC` limits.
- **Note on Live Storefront Sync:** If admins edit products against live Supabase in production while `/catalog` or `/products/[slug]` still invoke mock-only `getAllProducts()` / `getProductBySlug()`, live DB edits on `product_notes` will only surface on the storefront when `fetchLiveProducts()` / live lookup is wired (addressed explicitly at Spec Checkpoint 2!).

