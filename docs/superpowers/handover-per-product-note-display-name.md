# Execution Handover: Per-Product Fragrance Note Display Name Alias

**Date:** 2026-11-28  
**Target:** Support per-product custom displayed note names (e.g. `Tuberose` $\rightarrow$ `Dark Tuberose` on one perfume) across `product_notes.display_name`, Admin `NoteStoryFields`, `/products/[slug]` (`ProductNotesTable` + `NoteStoryScrollytelling`), `/catalog` search, and live Supabase hydration  
**Spec:** `docs/superpowers/specs/2026-11-28-per-product-note-display-name-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-28-per-product-note-display-name.md`  
**Refs:** ADR-0038

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261128000003_add_product_note_display_name.sql` | Create | Adds idempotent nullable `display_name TEXT` column on `public.product_notes`. |
| `src/types/index.ts` | Modify | Extends SSOT `NoteStory` with optional `displayName?: string` while keeping `FragrancePyramid` canonical. |
| `src/lib/note-story.ts` | Modify | Exports `getDisplayedNoteName()` and updates `getNoteStory()` to use `displayName` even when prose is empty. |
| `src/lib/note-pyramid-helpers.ts` | Modify | Preserves trimmed `displayName` cleanly inside `canonicalizePyramidPayload()`. |
| `src/lib/formatters.ts` | Modify | Extends `matchesProductSearch()` to search `product.noteStories[].displayName` alongside canonical notes. |
| `src/lib/note-persistence.ts` | Modify | Writes `display_name: story?.displayName?.trim() || null` when inserting `public.product_notes`. |
| `src/lib/catalog.ts` | Modify | Shares `PRODUCT_SELECT_FIELDS` projection, maps `display_name`, exports `getFragranceNotesFromProducts()` & `fetchLiveProductBySlug()`. |
| `src/app/admin/products/[id]/edit/page.tsx` | Modify | Adds `display_name` to `product_notes(...)` select query so admin edits preserve custom aliases. |
| `src/components/admin/form/NoteStoryFields.tsx` | Modify | Prepends `"Nama Tampilan Khusus (Opsional)"` input (`Default: ${note}`) and clarifies per-note card header. |
| `src/components/product/ProductNotesTable.tsx` | Modify | Accepts `noteStories?: NoteStory[]` and resolves displayed note labels for Top/Heart/Base pyramid rows. |
| `src/components/product/NoteStoryScrollytelling.tsx` | Modify | Displays `displayName` in the scrollytelling left navigation rail alongside canonical key tracking. |
| `src/components/product/NoteStoryStage.tsx` | Modify | Renders `story.displayName?.trim() || story.note` inside stage `<h3>` heading. |
| `src/app/products/[slug]/page.tsx` | Modify | Wires `fetchLiveProductBySlug()` / `fetchLiveProducts()` and passes `noteStories={product.noteStories}` into `<ProductNotesTable />`. |
| `src/app/catalog/page.tsx` | Modify | Wires `await fetchLiveProducts()` and `getFragranceNotesFromProducts(products)` for live alias search parity. |
| `tests/note-story.test.ts`, `tests/note-pyramid-helpers.test.ts`, `tests/catalog.test.ts`, `tests/admin-catalog.test.ts` | Modify | Adds unit coverage for display resolution, empty-prose fallback, dual search, mapper, & save roundtrips. |

---

## 2. Explicit "Do Not Touch" List

1. **`FragrancePyramid` (`Product.notes.top/middle/base`) canonical string discipline:** Never mutate `Product.notes` values into custom display aliases; `/catalog` filter chips (`FragranceNoteFilter.tsx`), `/admin/notes` counts (`notes-data.ts`), and `persistProductNotes()` deduplication rely strictly on canonical `fragrance_notes.name`.
2. **`src/components/bespoke/**` & `public.fragrance_notes`:** Bespoke formulation remains canonical master ingredient names; do not add product-specific display aliases to master notes.
3. **`src/components/admin/form/ProductFormCoordinator.tsx` (`234` LOC) & `FragrancePyramidFields.tsx` (`243` LOC):** Already wire `noteStories` cleanly into `NoteStoryFields`; zero edits needed there.
4. **`src/lib/whatsapp.ts`, `src/lib/story-sky-colors.ts`:** Out of scope.

---

## 3. Phase 1 & Phase 2 — Exact Current Snippets & Changes (Schema, SSOT, Domain Logic, Search)

### Step 3.1 — Create `supabase/migrations/20261128000003_add_product_note_display_name.sql`
Create new idempotent migration file:
```sql
-- Per-product custom display label override for canonical fragrance notes (ADR-0038).
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS display_name TEXT;

COMMENT ON COLUMN public.product_notes.display_name IS
  'Optional product-specific label rendered in catalog/PDP UI instead of canonical fragrance_notes.name (NULL = canonical).';
```

### Step 3.2 — Update `src/types/index.ts` (Lines 50–55)
**Current:**
```ts
export interface NoteStory {
  note: string;
  layer: NoteLayer;
  tagline: string;
  paragraph: string;
}
```
**Replace with:**
```ts
export interface NoteStory {
  note: string;
  layer: NoteLayer;
  /** Optional product-specific label shown in UI (e.g. "Dark Tuberose"); null/omitted falls back to `note`. */
  displayName?: string;
  tagline: string;
  paragraph: string;
}
```

### Step 3.3 — Update `src/lib/note-story.ts` (Lines 19–35)
**Current:**
```ts
export function getNoteStory(product: Product, note: string, layer: NoteLayer): NoteStory {
  const target = note.trim().toLowerCase();
  const found = product.noteStories?.find(
    (story) => story.layer === layer && story.note.trim().toLowerCase() === target
  );

  if (found && found.tagline.trim() && found.paragraph.trim()) {
    return found;
  }

  return {
    note,
    layer,
    tagline: `${LAYER_LABEL[layer]} · ${note}`,
    paragraph: FALLBACK_PARAGRAPH[layer],
  };
}
```
**Replace with:**
*(Never emit `displayName: undefined` when unset — `tests/note-story.test.ts` asserts `assert.deepEqual(result, story)`.)*
```ts
export function getDisplayedNoteName(
  product: Pick<Product, 'noteStories'>,
  note: string,
  layer: NoteLayer
): string {
  const target = note.trim().toLowerCase();
  const found = product.noteStories?.find(
    (story) => story.layer === layer && story.note.trim().toLowerCase() === target
  );
  const alias = found?.displayName?.trim();
  return alias && alias.length > 0 ? alias : note;
}

export function getNoteStory(product: Product, note: string, layer: NoteLayer): NoteStory {
  const target = note.trim().toLowerCase();
  const found = product.noteStories?.find(
    (story) => story.layer === layer && story.note.trim().toLowerCase() === target
  );
  const customDisplay = found?.displayName?.trim();
  const displayMeta = customDisplay ? { displayName: customDisplay } : {};

  if (found && found.tagline.trim() && found.paragraph.trim()) {
    return { ...found, ...displayMeta };
  }

  return {
    note,
    layer,
    ...displayMeta,
    tagline: `${LAYER_LABEL[layer]} · ${customDisplay || note}`,
    paragraph: FALLBACK_PARAGRAPH[layer],
  };
}
```

### Step 3.4 — Update `src/lib/note-pyramid-helpers.ts` (Lines 124–136)
**Current:**
```ts
  const storyByKey = new Map<string, NoteStory>();
  for (const story of stories) {
    const canonical = resolveCanonicalNoteName(story.note, catalog);
    const noteKey = normalizeNoteKey(canonical);
    if (!noteKey) continue;
    const key = `${noteKey}|${story.layer}`;
    if (!storyByKey.has(key)) {
      storyByKey.set(key, { ...story, note: canonical });
    }
  }

  return { notes: canonicalNotes, noteStories: Array.from(storyByKey.values()) };
```
*(Verify indentation matches lines 124–136 cleanly.)*
**Replace with:**
```ts
  const storyByKey = new Map<string, NoteStory>();
  for (const story of stories) {
    const canonical = resolveCanonicalNoteName(story.note, catalog);
    const noteKey = normalizeNoteKey(canonical);
    if (!noteKey) continue;
    const key = `${noteKey}|${story.layer}`;
    if (!storyByKey.has(key)) {
      const { displayName, ...rest } = story;
      const trimmedDisplay = displayName?.trim();
      storyByKey.set(key, {
        ...rest,
        note: canonical,
        ...(trimmedDisplay ? { displayName: trimmedDisplay } : {}),
      });
    }
  }

  return { notes: canonicalNotes, noteStories: Array.from(storyByKey.values()) };
```

### Step 3.5 — Update `src/lib/formatters.ts` (Lines 71–93 + type import)
Ensure `NoteStory` is added alongside `FragrancePyramid` in the `../types` import at top of file.
**Current (lines 71–93):**
```ts
export function matchesProductSearch(
  product: {
    name: string;
    slug: string;
    tagline?: string | null;
    description: string;
    notes?: FragrancePyramid | null;
  },
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  if (product.name.toLowerCase().includes(q) || product.slug.toLowerCase().includes(q)) return true;
  if (product.tagline?.toLowerCase().includes(q) || product.description.toLowerCase().includes(q)) return true;

  if (product.notes) {
    const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base];
    if (allNotes.some((n) => n.toLowerCase().includes(q))) return true;
  }

  return false;
}
```
**Replace with:**
```ts
export function matchesProductSearch(
  product: {
    name: string;
    slug: string;
    tagline?: string | null;
    description: string;
    notes?: FragrancePyramid | null;
    noteStories?: NoteStory[] | null;
  },
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  if (product.name.toLowerCase().includes(q) || product.slug.toLowerCase().includes(q)) return true;
  if (product.tagline?.toLowerCase().includes(q) || product.description.toLowerCase().includes(q)) return true;

  if (product.notes) {
    const allNotes = [...product.notes.top, ...product.notes.middle, ...product.notes.base];
    if (allNotes.some((n) => n.toLowerCase().includes(q))) return true;
  }

  if (product.noteStories?.some((s) => s.displayName?.toLowerCase().includes(q))) {
    return true;
  }

  return false;
}
```

---

## 4. Phase 3 — Exact Current Snippets & Changes (Persistence, Hydration, UI)

### Step 4.1 — Update `src/lib/note-persistence.ts` (Lines 81–93)
**Current:**
```ts
    const pivotRows = allNotes
      .map((n) => {
        const key = normalizeNoteKey(n.name);
        const story = storyByKey.get(`${key}|${n.layer.toLowerCase()}`);
        return {
          product_id: productId,
          note_id: idByLower.get(key),
          note_type: n.layer,
          story_tagline: story?.tagline?.trim() || null,
          story_paragraph: story?.paragraph?.trim() || null,
        };
      })
      .filter((row) => Boolean(row.note_id));
```
**Replace with:**
```ts
    const pivotRows = allNotes
      .map((n) => {
        const key = normalizeNoteKey(n.name);
        const story = storyByKey.get(`${key}|${n.layer.toLowerCase()}`);
        return {
          product_id: productId,
          note_id: idByLower.get(key),
          note_type: n.layer,
          display_name: story?.displayName?.trim() || null,
          story_tagline: story?.tagline?.trim() || null,
          story_paragraph: story?.paragraph?.trim() || null,
        };
      })
      .filter((row) => Boolean(row.note_id));
```

### Step 4.2 — Update `src/lib/catalog.ts` (Currently 224 LOC; keep strictly `< 250` LOC)
1. **Update `DbProductRow.product_notes` (Lines 94–102):**
   ```ts
     product_notes?: Array<{
       note_type: 'TOP' | 'MIDDLE' | 'BASE';
       display_name: string | null;
       fragrance_notes: {
         id: string;
         name: string;
       } | null;
       story_tagline: string | null;
       story_paragraph: string | null;
     }>;
   ```
2. **Update `storyMap.set(...)` inside `mapDbProductToProduct`:**
   **Current:**
   ```ts
           storyMap.set(`${note.toLowerCase()}|${layer}`, {
             note,
             layer,
             tagline: item.story_tagline ?? '',
             paragraph: item.story_paragraph ?? '',
           });
   ```
   **Replace with:**
   ```ts
           const displayName = item.display_name?.trim();
           storyMap.set(`${note.toLowerCase()}|${layer}`, {
             note,
             layer,
             ...(displayName ? { displayName } : {}),
             tagline: item.story_tagline ?? '',
             paragraph: item.story_paragraph ?? '',
           });
   ```
3. **Share `PRODUCT_SELECT_FIELDS` (replacing lines 198–219), add `fetchLiveProductBySlug`, and export `getFragranceNotesFromProducts`:**
   - Extract `const PRODUCT_SELECT_FIELDS = \`..., product_notes(note_type, display_name, story_tagline, story_paragraph, fragrance_notes(id, name))\`;` at module scope so `fetchLiveProducts()` and `fetchLiveProductBySlug(slug: string)` share one SSOT projection string.
   - Export `getFragranceNotesFromProducts(products: Product[]): string[]` computing unique sorted canonical notes across `products` (`top`, `middle`, `base`) without re-reading static mock `PRODUCTS`.
   - Export `async function fetchLiveProductBySlug(slug: string): Promise<Product | undefined>` mirroring `fetchLiveArticleBySlug` (`src/lib/journal.ts`): return `getProductBySlug(slug)` when Supabase is unconfigured or if `error || !data`, otherwise return `mapDbProductToProduct(data as DbProductRow)`.

### Step 4.3 — Update `src/app/admin/products/[id]/edit/page.tsx` (Lines 42–47)
**Current:**
```tsx
          product_notes(
            note_type,
            story_tagline,
            story_paragraph,
            fragrance_notes(id, name)
          )
```
**Replace with:**
```tsx
          product_notes(
            note_type,
            display_name,
            story_tagline,
            story_paragraph,
            fragrance_notes(id, name)
          )
```
*(The page already passes the row through `mapDbProductToProduct`, which maps `display_name` automatically once Step 4.2 lands.)*

### Step 4.4 — Update `src/components/admin/form/NoteStoryFields.tsx` (Lines 19–56)
**Current:**
```tsx
export function NoteStoryFields({ note, layer, value, onChange }: NoteStoryFieldsProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4">
      <p className="mb-3 font-serif text-sm text-[var(--ink)]">
        Cerita aroma · <span className="text-[var(--gold-strong)]">{note}</span>
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {LAYER_LABEL[layer]}
        </span>
      </p>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Tagline
          </span>
          <input
            type="text"
            value={value?.tagline ?? ''}
            onChange={(e) => onChange({ note, layer, tagline: e.target.value, paragraph: value?.paragraph ?? '' })}
            placeholder="Contoh: Kepala penuh di tengah macet"
            className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Paragraf
          </span>
          <textarea
            value={value?.paragraph ?? ''}
            onChange={(e) => onChange({ note, layer, tagline: value?.tagline ?? '', paragraph: e.target.value })}
            rows={3}
            placeholder="Narasi 2-3 kalimat tentang karakter aroma ini..."
            className="resize-y rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}
```
**Replace with:**
- Define shared updater helper `emitChange = (patch: Partial<NoteStory>) => onChange({ note, layer, tagline: value?.tagline ?? '', paragraph: value?.paragraph ?? '', ...(value?.displayName !== undefined ? { displayName: value.displayName } : {}), ...patch });` so modifying any one input never drops `displayName`, `tagline`, or `paragraph`.
- Prepend `<label>` at top of `<div className="flex flex-col gap-3">`:
  - Label: `Nama Tampilan Khusus (Opsional)`
  - Input: `type="text"`, `value={value?.displayName ?? ''}`, `onChange={(e) => emitChange({ displayName: e.target.value })}`, `placeholder={\`Default: \${note}\`}`, matching Light/Dark semantic classes `rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none`.
- Update header `<p>` to show `note` (master) and, when `value?.displayName?.trim()` differs from `note`, append `→ {value.displayName.trim()}` badge in `text-[var(--ink)]`.

### Step 4.5 — Update `src/components/product/ProductNotesTable.tsx` (Lines 5–38)
Import `NoteStory` from `../../types/index.ts` and `getDisplayedNoteName` from `../../lib/note-story.ts`.
**Current:**
```tsx
interface ProductNotesTableProps {
  notes?: FragrancePyramid;
  longevity?: string;
  sillage?: string;
}

export function ProductNotesTable({ notes, longevity, sillage }: ProductNotesTableProps) {
  if (!notes) return null;

  const rows = [
    { label: 'Top', values: notes.top },
    { label: 'Heart', values: notes.middle },
    { label: 'Base', values: notes.base },
  ].filter((row) => Array.isArray(row.values) && row.values.length > 0);
```
and line 36:
```tsx
{row.values.join(', ')}
```
**Replace with:**
- Add `noteStories?: NoteStory[];` to `ProductNotesTableProps`.
- Tag each row with `layer: 'top' | 'middle' | 'base' as const`.
- Render `{row.values.map((note) => getDisplayedNoteName({ noteStories }, note, row.layer)).join(', ')}`.

### Step 4.6 — Update `src/components/product/NoteStoryScrollytelling.tsx` (Lines 14–40 & 124–138)
Import `getDisplayedNoteName` from `../../lib/note-story.ts`.
**Current:**
```tsx
interface StoryStep {
  story: NoteStory;
  layer: NoteLayer;
  note: string;
}
```
```tsx
      for (const note of product.notes[layer]) {
        result.push({
          story: getNoteStory(product, note, layer),
          layer,
          note,
        });
      }
```
and line 136:
```tsx
{step.note}
```
**Replace with:**
- Add `displayLabel: string;` to `StoryStep`.
- Populate `displayLabel: getDisplayedNoteName(product, note, layer),` in the `result.push(...)` loop while leaving canonical `note` untouched as React key and lookup key.
- Replace `{step.note}` at line 136 with `{step.displayLabel}`.

### Step 4.7 — Update `src/components/product/NoteStoryStage.tsx` (Lines 20–22)
**Current:**
```tsx
      <h3 className="mt-3 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">
        {story.note}
      </h3>
```
**Replace with:**
```tsx
      <h3 className="mt-3 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">
        {story.displayName?.trim() || story.note}
      </h3>
```

### Step 4.8 — Update `src/app/products/[slug]/page.tsx` (Lines 5, 16–35, 57–60, 125–129)
1. Replace `import { getAllProducts, getProductBySlug } from '../../../lib/catalog.ts';` with `import { fetchLiveProducts, fetchLiveProductBySlug } from '../../../lib/catalog.ts';`.
2. In `generateMetadata`: `const product = await fetchLiveProductBySlug(slug);`.
3. In `generateStaticParams`: `const products = await fetchLiveProducts();`.
4. In `ProductDetailContent`: `const product = await fetchLiveProductBySlug(slug);`.
5. Pass `noteStories={product.noteStories}` into `<ProductNotesTable notes={product.notes} noteStories={product.noteStories} longevity={product.longevity} sillage={product.sillage} />`.

### Step 4.9 — Update `src/app/catalog/page.tsx` (Lines 3 & 13–15)
**Current:**
```tsx
import { getAllProducts, getAllFragranceNotes } from '../../lib/catalog.ts';
```
```tsx
export default function CatalogPage() {
  const products = getAllProducts();
  const notes = getAllFragranceNotes();
```
**Replace with:**
```tsx
import { fetchLiveProducts, getFragranceNotesFromProducts } from '../../lib/catalog.ts';
```
```tsx
export default async function CatalogPage() {
  const products = await fetchLiveProducts();
  const notes = getFragranceNotesFromProducts(products);
```
*(Verify `<Suspense>` boundary / Next.js 16 build compatibility during `npm run build:check`.)*

---

## 5. Numbered Execution Order & Phase 4 Verification Tests

Execute strictly in dependency order:

1. **Migration:** Create `supabase/migrations/20261128000003_add_product_note_display_name.sql` and apply via Supabase CLI / SQL editor (`npm run build:check` doesn't catch SQL syntax).
2. **SSOT Types:** Edit `src/types/index.ts` (`NoteStory.displayName?: string`).
3. **Domain Pure Helpers:**
   - Edit `src/lib/note-story.ts` (`getDisplayedNoteName` + `getNoteStory` alias preservation without injecting `displayName: undefined`).
   - Edit `src/lib/note-pyramid-helpers.ts` (`canonicalizePyramidPayload` trimmed `displayName`).
   - Edit `src/lib/formatters.ts` (`matchesProductSearch` matches `noteStories[].displayName`).
4. **Phase 1–2 Unit Tests:** Run `node --test tests/note-story.test.ts tests/note-pyramid-helpers.test.ts` and add assertions covering:
   - `getDisplayedNoteName()` returns `displayName` when set/trimmed and canonical `note` when omitted/blank; works when same note name appears on two different layers with different aliases.
   - `getNoteStory()` preserves `displayName` when `tagline`/`paragraph` are blank, and preserves `assert.deepEqual(result, story)` when `displayName` is unset.
   - `canonicalizePyramidPayload()` trims non-empty `displayName` and strips blank/whitespace `displayName`.
   - `matchesProductSearch()` matches `"Dark Tuberose"` AND canonical `"Tuberose"`, while blank query / unrelated query behaves identically.
5. **Persistence & Catalog Mapper:**
   - Edit `src/lib/note-persistence.ts` (`display_name`).
   - Edit `src/lib/catalog.ts` (`DbProductRow`, `mapDbProductToProduct`, shared `PRODUCT_SELECT_FIELDS`, `fetchLiveProductBySlug`, `getFragranceNotesFromProducts`; confirm `wc -l src/lib/catalog.ts` `< 250`).
   - Edit `src/app/admin/products/[id]/edit/page.tsx` (`display_name` in `product_notes` select).
6. **Admin & Storefront UI Wiring:**
   - Edit `src/components/admin/form/NoteStoryFields.tsx` (`Nama Tampilan Khusus (Opsional)` field + `emitChange` sibling-field preservation + card preview).
   - Edit `src/components/product/ProductNotesTable.tsx`, `src/components/product/NoteStoryScrollytelling.tsx`, and `src/components/product/NoteStoryStage.tsx`.
   - Edit `src/app/products/[slug]/page.tsx` (`fetchLiveProductBySlug`, `fetchLiveProducts`, `noteStories={product.noteStories}`) and `src/app/catalog/page.tsx` (`async`, `fetchLiveProducts`, `getFragranceNotesFromProducts`).
7. **Phase 3–4 Unit Tests (`tests/catalog.test.ts`, `tests/admin-catalog.test.ts`):**
   - `mapDbProductToProduct()` maps `product_notes.display_name` into `product.noteStories[].displayName` (trimmed; omitted when `null`/whitespace) while keeping `product.notes` canonical.
   - `persistProductNotes()` payload includes `display_name: 'Dark Tuberose'` or `null` when empty; roundtrip update/clear resets `display_name` to `null`.
8. **Final Non-Negotiable Verification Gates:**
   - `npm run drift:check` (`✅ No drift detected` — check every modified file `< 250` LOC)
   - `npm test` (`0` failures)
   - `npm run build:check` (`0` TypeScript / Next.js build / PPR Suspense errors)
   - Live browser / admin QA: set custom display name (`Tuberose` -> `Dark Tuberose`), reload `/admin/products/[id]/edit`, inspect `/products/[slug]` (Notes Table + Story Scrollytelling left rail + stage heading, both with and without custom story text), search `"Dark Tuberose"` and `"Tuberose"` on `/catalog`, and check Light + Dark theme contrast in admin `NoteStoryFields`.

---

## 6. Acceptance Criteria Checklist

- [ ] SQL migration `supabase/migrations/20261128000003_add_product_note_display_name.sql` adds nullable `display_name TEXT` on `public.product_notes` idempotently.
- [ ] `Product.notes` (`FragrancePyramid`) stores strictly canonical note names; `FragranceNoteFilter` chips & `/bespoke` remain strictly canonical.
- [ ] `NoteStory.displayName?: string` is typed in `src/types/index.ts` and omitted (never set to `undefined` key) when blank/unset.
- [ ] Admin edit form (`NoteStoryFields.tsx` + `/admin/products/[id]/edit`) saves, reloads, edits, and clears `Nama Tampilan Khusus (Opsional)` cleanly without disturbing `tagline` or `paragraph`.
- [ ] Storefront PDP (`/products/[slug]`) renders custom display labels in `ProductNotesTable` (`Top`/`Heart`/`Base`) AND `NoteStoryScrollytelling` (left rail + `NoteStoryStage` `<h3>`), even when story `tagline` & `paragraph` are blank.
- [ ] `/catalog` search (`matchesProductSearch`) matches both `"Dark Tuberose"` and `"Tuberose"`, while note chip filtering uses canonical `"Tuberose"`.
- [ ] `/catalog` and `/products/[slug]` reflect live Supabase-saved aliases (`fetchLiveProducts` / `fetchLiveProductBySlug`) with mock fallback intact.
- [ ] All modified files remain `< 250` LOC and pass `npm run drift:check`, `npm test`, and `npm run build:check` with zero errors.
