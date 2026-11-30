# Technical Specification: Per-Product Fragrance Note Display Name Alias (`displayName`)

- **Status:** Implemented
- **Date:** 2026-11-28
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0038: Per-Product Fragrance Note Display Name Alias on `product_notes`](../../adr/0038-per-product-note-display-name-alias.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary

Under [ADR-0038](../../adr/0038-per-product-note-display-name-alias.md), FGR Parfums adds per-product custom note display labels (for example displaying canonical `Tuberose` and `Animalik` as **`Dark Tuberose`** and **`Woody Animalik`** specifically for *"Imperial Wedding Solo"*) without duplicating rows in `public.fragrance_notes` or breaking canonical catalog filtering:

1. **Pivot Schema & SSOT Extension (`supabase/migrations/`, `src/types/index.ts`):** Adds nullable `display_name TEXT` on `public.product_notes` (`NULL` = use canonical master name) and optional `displayName?: string` on `NoteStory`, keeping `Product.notes` (`FragrancePyramid`) strictly canonical.
2. **Decoupled Display Resolver (`src/lib/note-story.ts`):** Introduces `getDisplayedNoteName()` and updates `getNoteStory()` so custom display aliases apply even when `tagline` and `paragraph` are omitted, without changing default fallback contracts (`tests/note-story.test.ts`).
3. **Storefront UI, Dual Search & Live Fetch Sync:** Renders custom display names in [ProductNotesTable.tsx](../../../src/components/product/ProductNotesTable.tsx), [NoteStoryScrollytelling.tsx](../../../src/components/product/NoteStoryScrollytelling.tsx), and [NoteStoryStage.tsx](../../../src/components/product/NoteStoryStage.tsx); extends `matchesProductSearch()` ([formatters.ts](../../../src/lib/formatters.ts)) to match both canonical notes and custom aliases while keeping `FragranceNoteFilter` chips canonical; wires `fetchLiveProducts()` / `fetchLiveProductBySlug()` onto `/catalog` and `/products/[slug]` so Supabase-persisted aliases reflect on the storefront alongside in-memory mock fallback.
4. **Admin Editing UX ([NoteStoryFields.tsx](../../../src/components/admin/form/NoteStoryFields.tsx)):** Places `Nama Tampilan Khusus (Opsional)` (`placeholder="Default: ${note}"`) at the top of each selected note's card without adding a single line to [ProductFormCoordinator.tsx](../../../src/components/admin/form/ProductFormCoordinator.tsx) (`234` LOC) or [FragrancePyramidFields.tsx](../../../src/components/admin/form/FragrancePyramidFields.tsx) (`243` LOC).

---

## 2. Database Schema, SSOT & Pure Logic Contracts

### 2.1 Postgres Migration (`supabase/migrations/20261128000003_add_product_note_display_name.sql`)
```sql
-- Idempotent column addition on product_notes pivot for optional product-scoped display aliases (ADR-0038).
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS display_name TEXT;
```
- **Invariants:** Nullable; whitespace-trimmed before write (`display_name = story?.displayName?.trim() || null`); automatically cascades on pyramid removal alongside `story_tagline` & `story_paragraph` (`ADR-0001`, `ADR-0010`); inherits existing RLS policies on `public.product_notes`.

### 2.2 SSOT Domain Contract (`src/types/index.ts`, lines 50–56)
```typescript
export interface NoteStory {
  note: string;
  displayName?: string;
  layer: NoteLayer;
  tagline: string;
  paragraph: string;
}
```
- `Product.notes` (`FragrancePyramid`: `{ top: string[]; middle: string[]; base: string[] }`) remains strictly **canonical** master note names everywhere across persistence, `/admin/notes` counts, and `/catalog` chips.

### 2.3 Pure Helper Signatures
1. **`src/lib/note-story.ts`:**
   ```typescript
   export function getDisplayedNoteName(
     product: Pick<Product, 'noteStories'>,
     note: string,
     layer: NoteLayer
   ): string
   ```
   - Matches `(story.layer === layer && story.note.trim().toLowerCase() === note.trim().toLowerCase())`.
   - Returns `found?.displayName?.trim() || note`.
   - **`getNoteStory(product: Product, note: string, layer: NoteLayer): NoteStory`:**
     - Resolves `customDisplay = found?.displayName?.trim() || undefined` independently of story prose.
     - If `found && found.tagline.trim() && found.paragraph.trim()` $\rightarrow$ returns `customDisplay ? { ...found, displayName: customDisplay } : found` (never attaches `displayName: undefined` key so existing `assert.deepEqual` tests stay intact).
     - Otherwise (missing or incomplete `tagline`/`paragraph`) $\rightarrow$ returns `{ note, ...(customDisplay ? { displayName: customDisplay } : {}), layer, tagline: `${LAYER_LABEL[layer]} · ${customDisplay || note}`, paragraph: FALLBACK_PARAGRAPH[layer] }`.
2. **`src/lib/note-pyramid-helpers.ts` (`canonicalizePyramidPayload`):**
   - When normalizing `stories`, trims `story.displayName?.trim()`; preserves `displayName` on the object only when non-empty (or omits if empty) so memory-mode saves drop cleared aliases cleanly.
3. **`src/lib/formatters.ts` (`matchesProductSearch`):**
   - Extends signature type cleanly (`product` also accepts optional `noteStories?: NoteStory[]`), checking:
     - `product.notes` (`top`/`middle`/`base`) OR
     - `product.noteStories?.some((s) => Boolean(s.displayName?.trim()) && s.displayName!.toLowerCase().includes(q))`
4. **`src/lib/catalog.ts` & `src/lib/catalog-mapper.ts` (`fetchLiveProductBySlug`, `getFragranceNotesFromProducts`, mapper):**
   - Extract shared `PRODUCT_SELECT_FIELDS`, `SupabaseProductRow`, and `mapSupabaseRowToProduct` cleanly into `src/lib/catalog-mapper.ts` (`147` LOC, re-exported by `src/lib/catalog.ts` at `124` LOC) so every source module stays strictly `< 250` LOC.
   - `mapSupabaseRowToProduct`: sets `displayName: item.display_name.trim()` inside `storyMap` **only** when `item.display_name?.trim()` is non-empty (preserving `key = "${note.toLowerCase()}|${layer}"` on canonical `fragrance_notes.name`).
   - Add `getFragranceNotesFromProducts(products: Product[]): string[]` and `fetchLiveProductBySlug(slug: string): Promise<Product | undefined>` (queries Supabase `.eq('slug', slug).eq('is_active', true).maybeSingle()`, falling back to `getProductBySlug(slug)` when offline or Supabase unconfigured/empty).

---

## 3. Admin UX, Persistence & Storefront Integration Contracts

### 3.1 Persistence & Admin Edit Query
- **`src/lib/note-persistence.ts` (`persistProductNotes`, lines 81–92):**
  Add `display_name: story?.displayName?.trim() || null` to each `pivotRows` object alongside `story_tagline` and `story_paragraph`.
- **`src/app/admin/products/[id]/edit/page.tsx` (lines 42–53):**
  Add `display_name` inside the `product_notes(...)` select clause (`note_type, display_name, story_tagline, story_paragraph, fragrance_notes(id, name)`), preventing silent wipe of saved display aliases during unrelated product edits.

### 3.2 Admin Form Card UX (`src/components/admin/form/NoteStoryFields.tsx`)
- Keep prop signature unchanged: `{ note, layer, value, onChange }`, preserving `FragrancePyramidFields.tsx` (`243` LOC) and `ProductFormCoordinator.tsx` (`234` LOC) with **zero added lines**.
- **Card Header (`lines 22–27`):** Retain `Cerita aroma · <span className="text-[var(--gold-strong)]">{note}</span>` and append an inline alias preview badge (`→ {value.displayName.trim()}`) when a custom alias differs from `note`.
- **First Input (`Nama Tampilan Khusus (Opsional)`):**
  - Placed directly above `Tagline` & `Paragraf`.
  - Props: `type="text"`, `maxLength={80}`, `placeholder={`Default: ${note}`}`, `value={value?.displayName ?? ''}`.
  - `onChange`: preserves `note`, `layer`, `tagline: value?.tagline ?? ''`, `paragraph: value?.paragraph ?? ''`, setting `displayName: e.target.value` (trimmed at persistence/canonicalization boundaries).
  - Theme styling uses existing semantic tokens (`border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)]`).

### 3.3 Storefront Product Pyramid Table & Scrollytelling
- **`src/components/product/ProductNotesTable.tsx`:**
  - Extend props:
    ```typescript
    interface ProductNotesTableProps {
      notes?: FragrancePyramid;
      noteStories?: NoteStory[];
      longevity?: string;
      sillage?: string;
    }
    ```
  - Resolve display labels per row layer (`Top` $\rightarrow$ `'top'`, `Heart` $\rightarrow$ `'middle'`, `Base` $\rightarrow$ `'base'`):
    `row.values.map((note) => getDisplayedNoteName({ noteStories }, note, row.layer)).join(', ')`.
- **`src/components/product/NoteStoryScrollytelling.tsx`:**
  - Each `StoryStep` stores `displayName: story.displayName?.trim() || note` (derived directly from `getNoteStory(product, note, layer)`).
  - Left navigation rail renders `{step.displayName}` while React key remains `${step.layer}-${step.note}` (canonical invariant).
- **`src/components/product/NoteStoryStage.tsx` (lines 20–22):**
  - Renders `{story.displayName?.trim() || story.note}` in the `<h3>` stage heading.

### 3.4 Storefront Routes & Catalog Search (`src/app/products/[slug]/page.tsx`, `src/app/catalog/page.tsx`)
- **`src/app/products/[slug]/page.tsx`:**
  - Switch `generateMetadata`, `generateStaticParams`, and `ProductDetailContent` from mock-only `getProductBySlug` / `getAllProducts` to async `await fetchLiveProductBySlug(slug)` and `await fetchLiveProducts()` (mirroring `/journal/[slug]/page.tsx`), and pass `noteStories={product.noteStories}` into `<ProductNotesTable />`.
- **`src/app/catalog/page.tsx`:**
  - Switch `CatalogPage` to `async` calling `const products = await fetchLiveProducts()` and `const notes = getFragranceNotesFromProducts(products)`, passing live products into `<CatalogViewer />` while keeping `FragranceNoteFilter` chips strictly canonical (`Tuberose`, `Animalik`) and `/catalog` search (`matchesProductSearch`) indexing both canonical notes and custom display aliases (`"Dark Tuberose"`).

---

## 4. Failure & Recovery Modes

| Failure / Edge Scenario | Exact System & Operational Behavior |
| :--- | :--- |
| **Admin enters `Nama Tampilan Khusus` only, leaving `Tagline` & `Paragraf` empty** | `getDisplayedNoteName()` returns `displayName` for `ProductNotesTable` (`TOP — Dark Tuberose`) and `getNoteStory()` uses `displayName` in both `NoteStoryStage` title and Indonesian fallback `tagline` (`"Heart · Dark Tuberose"`). Partial-story test (empty `paragraph` without `displayName`) still resolves cleanly to canonical `"Heart · Iris"`. |
| **Admin clears `Nama Tampilan Khusus` back to blank/whitespace** | `canonicalizePyramidPayload()` & `persistProductNotes()` trim and store `null` (`displayName` omitted), immediately reverting storefront displays back to canonical `fragrance_notes.name` (`"Tuberose"`). |
| **Duplicate canonical master note across layers (`Top` + `Base`)** | Keyed strictly by `(note, layer)` inside `product_notes`; assigning `"Aged Bergamot"` on Base leaves Top displaying `"Bergamot"` cleanly. |
| **Master note removed from pyramid pill list** | `removeNote` in `FragrancePyramidFields` removes matching `(note, layer)` from `noteStories`, and `persistProductNotes` deletes the `product_notes` pivot row cleanly (zero orphaned aliases). |
| **Supabase offline or migration `display_name` not yet pushed** | Local in-memory `MOCK_PRODUCTS` continues saving/rendering `displayName`; in Supabase read helpers (`fetchLiveProducts` / `fetchLiveProductBySlug`), error catch falls back cleanly to `getAllProducts()` / `getProductBySlug()` with zero 500 pages. |
| **Customer filters `/catalog` vs searches `"Dark Tuberose"`** | Clicking `Tuberose` chip filters via canonical `product.notes` (`Imperial Wedding Solo` still matches); typing `"Dark Tuberose"` in `CatalogSearchBar` matches via `matchesProductSearch()` inspecting `noteStories[].displayName`. |

---

## 5. Non-Goals

- Adding product-specific aliases inside `/catalog` `FragranceNoteFilter` pills, `/bespoke` customization cards, `/admin/notes` usage statistics, or `getProductThemeColor`.
- Altering WhatsApp message generators (`src/lib/whatsapp.ts`).

---

## 6. Acceptance Criteria & Verification Checklist

- [x] Migration `supabase/migrations/20261128000003_add_product_note_display_name.sql` cleanly adds idempotent `display_name TEXT` on `public.product_notes`. _(Migration file created; apply SQL against target Supabase DB during deployment)_
- [ ] Setting `"Dark Tuberose"` on canonical `"Tuberose"` for one product displays `"Dark Tuberose"` on that SKU's `/products/[slug]` `ProductNotesTable` (`TOP/HEART/BASE` rows) **and** `NoteStoryScrollytelling` rail + stage heading, even when `tagline`/`paragraph` are empty, while other SKUs still show `"Tuberose"`. _(Code wired & pure helpers tested; live browser walkthrough pending)_
- [x] Admin edit roundtrips (`/admin/products/[id]/edit`) preserve canonical `"Tuberose"` inside the pyramid picker without auto-creating `"Dark Tuberose"` inside `public.fragrance_notes`. _(Verified via `admin-catalog.test.ts` & `notes.test.ts` + query update)_
- [ ] `/catalog` keeps canonical filter chips (`Tuberose`, `Animalik`) while `CatalogSearchBar` matches `"Dark Tuberose"`. _(Unit-tested via `formatters.test.ts` & `catalog.test.ts`; live browser QA pending)_
- [x] `/products/[slug]` & `/catalog` read live Supabase products (`fetchLiveProductBySlug` / `fetchLiveProducts`) cleanly with mock fallback and `revalidateAllCatalogPaths()` updates.
- [x] Every source file stays `< 250` LOC (`ProductFormCoordinator.tsx` `234`, `FragrancePyramidFields.tsx` `243`, `src/lib/catalog.ts` `124`, `src/lib/catalog-mapper.ts` `147`, `src/types/index.ts` `235`).
- [x] Verification gates pass after final implementation:
  - `npm run drift:check` (`✅ No drift detected`)
  - `npm test` (`84/84` pass, `fail 0`, covering `note-story`, `note-pyramid-helpers`, `formatters`, `catalog`, `notes`, and `admin-catalog` assertions)
  - `npm run build:check` (`tsc --noEmit && next build`, `0` errors, `40/40` routes)

