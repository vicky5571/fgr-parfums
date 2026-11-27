# Execution Handover: Master-Backed Fragrance Pyramid Picker

- **Date:** 2026-11-27
- **Status:** Ready for Implementation
- **Spec:** [2026-11-27-master-backed-fragrance-pyramid-design.md](specs/2026-11-27-master-backed-fragrance-pyramid-design.md)
- **Plan:** [2026-11-27-master-backed-fragrance-pyramid.md](plans/2026-11-27-master-backed-fragrance-pyramid.md)
- **Refs:** ADR-0031 (plus ADR-0001, ADR-0010, ADR-0021, ADR-0024, ADR-0028)

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/lib/note-pyramid-helpers.ts` | Create | Pure case-insensitive note resolution, dedupe, cross-layer tags, `"Famili Olfaktori"` filter, and usage sorter. |
| `tests/note-pyramid-helpers.test.ts` | Create | Unit test suite covering all pure helper contracts and edge cases. |
| `src/lib/notes-data.ts` | Modify | Exports `ensureMemoryNotesExist()` to keep offline `memoryNotesStore` synced with net-new product notes. |
| `src/lib/note-persistence.ts` | Modify | Resolves existing `public.fragrance_notes` rows case-insensitively before inserting genuinely new names. |
| `src/lib/catalog-mutations.ts` | Modify | Canonicalizes pyramid notes and syncs `memoryNotesStore` inside offline fallback of `saveProductToDatabase()`. |
| `src/actions/catalog.ts` | Modify | Adds `/admin/notes` and `/catalog` to `revalidateAllCatalogPaths()`. |
| `tests/admin-catalog.test.ts` | Modify | Verifies `saveProductToDatabase()` canonicalizes notes and syncs `memoryNotesStore`. |
| `tests/notes.test.ts` | Modify | Verifies `persistProductNotes()` deduplicates case-variants against a mock Supabase client. |
| `src/app/admin/products/new/page.tsx` | Modify | Hydrates unfiltered `availableNotes` via `getAllNotesWithUsage()` alongside categories. |
| `src/app/admin/products/[id]/edit/page.tsx` | Modify | Hydrates `availableNotes` and adds `story_tagline`, `story_paragraph` to `product_notes` Supabase select. |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Modify | Threads optional `availableNotes?: FragranceNoteWithStats[]` into `FragrancePyramidFields`. |
| `src/components/admin/form/MasterNotePalette.tsx` | Create | Decomposed `"Famili Olfaktori"` filter pills, swatch chips, cross-layer indicators, and net-new CTA. |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Modify | Replaces static `POPULAR_SUGGESTIONS` with live search + canonical toggle integration + `<MasterNotePalette />`. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/types/index.ts` (~241 LOC):** Sits near the `< 250 LOC` ceiling; reuse `FragranceNote`, `NoteLayer`, `NoteStory`, `FragrancePyramid`, and `FragranceNoteWithStats` (`src/lib/notes-data.ts`) directly without adding new types.
2. **`supabase/migrations/*`:** Deferred by ADR-0031; do NOT add SQL migrations altering `fragrance_notes.name` constraints or unmigrated `product_categories` tables.
3. **`src/components/admin/notes/FragranceNoteModal.tsx` & `/admin/notes/*`:** Rich metadata editing remains exclusively on `/admin/notes`.
4. **`src/components/bespoke/*` & `/bespoke/*` & `/catalog/*`:** Storefront components remain untouched; `isBespokeActive` MUST NOT filter out retail product picker notes (ADR-0028).
5. **`src/components/admin/form/BasicInfoFields.tsx` & `NoteStoryFields.tsx`:** Already match specs; only reference their existing props cleanly.

---

## 3. Exact Change Instructions

### Step 1: Create `src/lib/note-pyramid-helpers.ts`

Create new file (`< 120` LOC) with pure, client-safe logic:

```typescript
import type { NoteLayer, NoteStory } from '../types/index.ts';
import type { FragranceNoteWithStats } from './notes-data.ts';

export function normalizeNoteKey(name: string): string {
  return name.trim().toLowerCase();
}

export function findExactMasterMatch(
  input: string,
  catalog: FragranceNoteWithStats[]
): FragranceNoteWithStats | undefined {
  const key = normalizeNoteKey(input);
  if (!key) return undefined;
  return catalog.find((n) => normalizeNoteKey(n.name) === key);
}

export function resolveCanonicalNoteName(
  input: string,
  catalog: Array<{ name: string }>
): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const key = trimmed.toLowerCase();
  const match = catalog.find((n) => normalizeNoteKey(n.name) === key);
  return match ? match.name : trimmed;
}

export function hasNoteInLayer(layerNotes: string[], targetName: string): boolean {
  const key = normalizeNoteKey(targetName);
  if (!key) return false;
  return layerNotes.some((n) => normalizeNoteKey(n) === key);
}

export function getCrossLayerUsage(
  noteName: string,
  activeLayer: NoteLayer,
  pyramid: { top: string[]; middle: string[]; base: string[] }
): NoteLayer[] {
  const layers: NoteLayer[] = ['top', 'middle', 'base'];
  return layers.filter(
    (layer) => layer !== activeLayer && hasNoteInLayer(pyramid[layer], noteName)
  );
}

export function extractOlfactoryFamilies(catalog: FragranceNoteWithStats[]): string[] {
  const set = new Set<string>();
  for (const item of catalog) {
    const family = item.olfactoryFamily?.trim() || 'Aromatic';
    set.add(family);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterAndSortMasterNotes(
  catalog: FragranceNoteWithStats[],
  searchQuery: string,
  selectedFamily: string
): FragranceNoteWithStats[] {
  const q = normalizeNoteKey(searchQuery);
  return [...catalog]
    .filter((item) => {
      const family = item.olfactoryFamily?.trim() || 'Aromatic';
      if (selectedFamily !== 'ALL' && family !== selectedFamily) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        family.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const usageDiff = (b.totalUsage ?? 0) - (a.totalUsage ?? 0);
      if (usageDiff !== 0) return usageDiff;
      return a.name.localeCompare(b.name);
    });
}

function dedupeLayer(names: string[], catalog: Array<{ name: string }>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const canonical = resolveCanonicalNoteName(raw, catalog);
    const key = normalizeNoteKey(canonical);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(canonical);
  }
  return result;
}

export function canonicalizePyramidPayload(
  notes: { top: string[]; middle: string[]; base: string[] },
  stories: NoteStory[],
  catalog: Array<{ name: string }>
): {
  notes: { top: string[]; middle: string[]; base: string[] };
  noteStories: NoteStory[];
} {
  const canonicalNotes = {
    top: dedupeLayer(notes.top, catalog),
    middle: dedupeLayer(notes.middle, catalog),
    base: dedupeLayer(notes.base, catalog),
  };

  const storyByKey = new Map<string, NoteStory>();
  for (const story of stories) {
    const canonical = resolveCanonicalNoteName(story.note, catalog);
    const key = `${normalizeNoteKey(canonical)}|${story.layer}`;
    if (!key.startsWith('|') && !storyByKey.has(key)) {
      storyByKey.set(key, { ...story, note: canonical });
    }
  }

  return { notes: canonicalNotes, noteStories: Array.from(storyByKey.values()) };
}
```

### Step 2: Export `ensureMemoryNotesExist()` in `src/lib/notes-data.ts`

**Current `src/lib/notes-data.ts` (lines 18–23):**
```typescript
export let memoryNotesStore: FragranceNote[] = buildInitialNotes();

export function resetMemoryNotes(): void {
  memoryNotesStore = buildInitialNotes();
}
```

**Add right below `resetMemoryNotes()`:**
```typescript
export function ensureMemoryNotesExist(noteNames: string[]): void {
  const existingKeys = new Set(memoryNotesStore.map((n) => n.name.trim().toLowerCase()));
  for (const rawName of noteNames) {
    const trimmed = rawName.trim();
    const key = trimmed.toLowerCase();
    if (!key || existingKeys.has(key)) continue;
    existingKeys.add(key);
    memoryNotesStore.push({
      id: `note-auto-${Date.now()}-${existingKeys.size}`,
      name: trimmed,
      olfactoryFamily: inferOlfactoryFamily(trimmed),
      bespokeSurcharge: 0,
      liquidColor: null,
      isBespokeActive: true,
    });
  }
}
```

### Step 3: Canonical Case-Insensitive Persistence in `src/lib/note-persistence.ts`

**Current `src/lib/note-persistence.ts` (lines 14–67):**
```typescript
export async function persistProductNotes(
  supabase: SupabaseClient,
  productId: string,
  notes: NotePyramid,
  noteStories: NoteStory[]
): Promise<void> {
  const allNotes = [
    ...notes.top.map((name) => ({ name, layer: 'TOP' as const })),
    ...notes.middle.map((name) => ({ name, layer: 'MIDDLE' as const })),
    ...notes.base.map((name) => ({ name, layer: 'BASE' as const })),
  ];

  await supabase.from('product_notes').delete().eq('product_id', productId);
  if (allNotes.length === 0) return;

  const { error: notesErr } = await supabase
    .from('fragrance_notes')
    .upsert(allNotes.map((n) => ({ name: n.name })), {
      onConflict: 'name',
      ignoreDuplicates: true,
    });
  if (notesErr) throw new Error(notesErr.message);

  const { data: noteRows, error: fetchErr } = await supabase
    .from('fragrance_notes')
    .select('id, name')
    .in('name', allNotes.map((n) => n.name));
  if (fetchErr) throw new Error(fetchErr.message);

  const idByName = new Map<string, string>(
    (noteRows ?? []).map((n: { id: string; name: string }) => [n.name, n.id])
  );
  const storyByKey = new Map(
    noteStories.map((s) => [`${s.note.toLowerCase()}|${s.layer}`, s])
  );

  const pivotRows = allNotes
    .map((n) => {
      const story = storyByKey.get(`${n.name.toLowerCase()}|${n.layer.toLowerCase()}`);
      return {
        product_id: productId,
        note_id: idByName.get(n.name),
        note_type: n.layer,
        story_tagline: story?.tagline?.trim() || null,
        story_paragraph: story?.paragraph?.trim() || null,
      };
    })
    .filter((row) => Boolean(row.note_id));

  if (pivotRows.length > 0) {
    const { error: pivotErr } = await supabase.from('product_notes').insert(pivotRows);
    if (pivotErr) throw new Error(pivotErr.message);
  }
}
```

**Replace `persistProductNotes()` implementation (adding `normalizeNoteKey` import from `./note-pyramid-helpers.ts`):**
```typescript
import { normalizeNoteKey } from './note-pyramid-helpers.ts';

export async function persistProductNotes(
  supabase: SupabaseClient,
  productId: string,
  notes: NotePyramid,
  noteStories: NoteStory[]
): Promise<void> {
  const seenLayerKeys = new Set<string>();
  const allNotes = [
    ...notes.top.map((name) => ({ name: name.trim(), layer: 'TOP' as const })),
    ...notes.middle.map((name) => ({ name: name.trim(), layer: 'MIDDLE' as const })),
    ...notes.base.map((name) => ({ name: name.trim(), layer: 'BASE' as const })),
  ].filter((item) => {
    const key = normalizeNoteKey(item.name);
    if (!key) return false;
    const layerKey = `${item.layer}|${key}`;
    if (seenLayerKeys.has(layerKey)) return false;
    seenLayerKeys.add(layerKey);
    return true;
  });

  await supabase.from('product_notes').delete().eq('product_id', productId);
  if (allNotes.length === 0) return;

  const { data: existingRows, error: existingErr } = await supabase
    .from('fragrance_notes')
    .select('id, name');
  if (existingErr) throw new Error(existingErr.message);

  const idByLower = new Map<string, string>(
    (existingRows ?? []).map((n: { id: string; name: string }) => [normalizeNoteKey(n.name), n.id])
  );

  const missingNames: string[] = [];
  const queuedMissing = new Set<string>();
  for (const n of allNotes) {
    const key = normalizeNoteKey(n.name);
    if (!idByLower.has(key) && !queuedMissing.has(key)) {
      queuedMissing.add(key);
      missingNames.push(n.name);
    }
  }

  if (missingNames.length > 0) {
    const { error: notesErr } = await supabase
      .from('fragrance_notes')
      .upsert(missingNames.map((name) => ({ name })), {
        onConflict: 'name',
        ignoreDuplicates: true,
      });
    if (notesErr) throw new Error(notesErr.message);

    const { data: insertedRows, error: fetchErr } = await supabase
      .from('fragrance_notes')
      .select('id, name')
      .in('name', missingNames);
    if (fetchErr) throw new Error(fetchErr.message);

    for (const row of insertedRows ?? []) {
      idByLower.set(normalizeNoteKey(row.name), row.id);
    }
  }

  const storyByKey = new Map(
    noteStories.map((s) => [`${normalizeNoteKey(s.note)}|${s.layer}`, s])
  );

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

  if (pivotRows.length > 0) {
    const { error: pivotErr } = await supabase.from('product_notes').insert(pivotRows);
    if (pivotErr) throw new Error(pivotErr.message);
  }
}
```

### Step 4: Sync Mock Persistence in `src/lib/catalog-mutations.ts`

**Current `src/lib/catalog-mutations.ts` (lines 1–5 & 164–207):**
```typescript
import type { AvailabilityStatus, Gender, GenderCategory, NoteStory, Product } from '../types/index.ts';
import { persistProductNotes } from './note-persistence.ts';
import { MOCK_PRODUCTS } from './mock-data.ts';
import { MOCK_CATEGORIES } from './categories.ts';
...
  // Memory fallback
  const gender = (input.gender || input.category || 'UNISEX') as Gender;
...
    notes: input.notes,
    noteStories: input.noteStories || [],
  };
```

**Update imports and memory fallback block (`< 250 LOC` budget: stays ~238 LOC):**
```typescript
import { ensureMemoryNotesExist, memoryNotesStore } from './notes-data.ts';
import { canonicalizePyramidPayload } from './note-pyramid-helpers.ts';
```
Inside `saveProductToDatabase()` right below `// Memory fallback`:
```typescript
  const canonical = canonicalizePyramidPayload(input.notes, input.noteStories || [], memoryNotesStore);
  ensureMemoryNotesExist([
    ...canonical.notes.top,
    ...canonical.notes.middle,
    ...canonical.notes.base,
  ]);
```
And assign `notes: canonical.notes, noteStories: canonical.noteStories` on `formattedProduct`.

### Step 5: Revalidation Alignment in `src/actions/catalog.ts`

**Current `src/actions/catalog.ts` (lines 15–19):**
```typescript
function revalidateAllCatalogPaths() {
  revalidatePath('/admin');
  revalidatePath('/');
  revalidatePath('/products/[slug]', 'page');
}
```

**Replace with:**
```typescript
function revalidateAllCatalogPaths() {
  revalidatePath('/admin');
  revalidatePath('/admin/notes');
  revalidatePath('/');
  revalidatePath('/catalog');
  revalidatePath('/products/[slug]', 'page');
}
```

### Step 6: Server Hydration & Edit Query Fix (`new/page.tsx` & `[id]/edit/page.tsx`)

**Current `src/app/admin/products/new/page.tsx` (lines 1–8 & 28):**
```tsx
import { getAllCategories } from '../../../../lib/categories.ts';
import { ProductFormCoordinator } from '../../../../components/admin/form/ProductFormCoordinator.tsx';

export default async function NewProductPage() {
  const categories = await getAllCategories();
...
      <ProductFormCoordinator availableCategories={categories} />
```

**Update `src/app/admin/products/new/page.tsx`:**
```tsx
import { getAllCategories } from '../../../../lib/categories.ts';
import { getAllNotesWithUsage } from '../../../../lib/notes-data.ts';
...
export default async function NewProductPage() {
  const [categories, availableNotes] = await Promise.all([
    getAllCategories(),
    getAllNotesWithUsage(),
  ]);
...
      <ProductFormCoordinator availableCategories={categories} availableNotes={availableNotes} />
```

**Current `src/app/admin/products/[id]/edit/page.tsx` (lines 4–5, 19–22, 42–45, 81):**
```tsx
import { getAllCategories } from '../../../../../lib/categories.ts';
...
export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const categories = await getAllCategories();
...
          product_notes(
            note_type,
            fragrance_notes(id, name)
          )
...
      <ProductFormCoordinator initialData={product} availableCategories={categories} />
```

**Update `src/app/admin/products/[id]/edit/page.tsx`:**
```tsx
import { getAllCategories } from '../../../../../lib/categories.ts';
import { getAllNotesWithUsage } from '../../../../../lib/notes-data.ts';
...
export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const [categories, availableNotes] = await Promise.all([
    getAllCategories(),
    getAllNotesWithUsage(),
  ]);
...
          product_notes(
            note_type,
            story_tagline,
            story_paragraph,
            fragrance_notes(id, name)
          )
...
      <ProductFormCoordinator
        initialData={product}
        availableCategories={categories}
        availableNotes={availableNotes}
      />
```

### Step 7: Thread `availableNotes` in `src/components/admin/form/ProductFormCoordinator.tsx`

**Current `src/components/admin/form/ProductFormCoordinator.tsx` (lines 6–18 & 162–169):**
```tsx
import type { Product, Gender, GenderCategory, NoteStory, Category } from '../../../types/index.ts';
...
interface ProductFormCoordinatorProps {
  initialData?: Product;
  availableCategories?: Category[];
}

export function ProductFormCoordinator({ initialData, availableCategories }: ProductFormCoordinatorProps) {
...
      <FragrancePyramidFields
        topNotes={notes.top}
        middleNotes={notes.middle}
        baseNotes={notes.base}
        noteStories={noteStories}
        onChange={setNotes}
        onStoriesChange={setNoteStories}
      />
```

**Update props & forward `availableNotes`:**
```tsx
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
...
interface ProductFormCoordinatorProps {
  initialData?: Product;
  availableCategories?: Category[];
  availableNotes?: FragranceNoteWithStats[];
}

export function ProductFormCoordinator({
  initialData,
  availableCategories,
  availableNotes = [],
}: ProductFormCoordinatorProps) {
...
      <FragrancePyramidFields
        topNotes={notes.top}
        middleNotes={notes.middle}
        baseNotes={notes.base}
        noteStories={noteStories}
        availableNotes={availableNotes}
        onChange={setNotes}
        onStoriesChange={setNoteStories}
      />
```

### Step 8: Create `src/components/admin/form/MasterNotePalette.tsx`

Create focused subcomponent (`< 150` LOC) rendering `"Famili Olfaktori"` filter bar (`ADR-0024`), net-new CTA banner, and toggleable master note chips (`getIngredientColor` from `src/lib/bespoke-colors.ts`, usage counter, cross-layer tags):

```tsx
'use client';

import React, { useMemo } from 'react';
import type { NoteLayer } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import {
  extractOlfactoryFamilies,
  filterAndSortMasterNotes,
  findExactMasterMatch,
  getCrossLayerUsage,
  hasNoteInLayer,
} from '../../../lib/note-pyramid-helpers.ts';

interface MasterNotePaletteProps {
  availableNotes: FragranceNoteWithStats[];
  activeTab: NoteLayer;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  searchQuery: string;
  selectedFamily: string;
  onSelectFamily: (family: string) => void;
  onToggleNote: (canonicalName: string) => void;
  onCreateNote: (rawName: string) => void;
}

const LAYER_SHORT_LABELS: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

export function MasterNotePalette({
  availableNotes,
  activeTab,
  topNotes,
  middleNotes,
  baseNotes,
  searchQuery,
  selectedFamily,
  onSelectFamily,
  onToggleNote,
  onCreateNote,
}: MasterNotePaletteProps) {
  const pyramid = { top: topNotes, middle: middleNotes, base: baseNotes };
  const activeLayerNotes = pyramid[activeTab];
  const families = useMemo(() => extractOlfactoryFamilies(availableNotes), [availableNotes]);
  const visibleNotes = useMemo(
    () => filterAndSortMasterNotes(availableNotes, searchQuery, selectedFamily),
    [availableNotes, searchQuery, selectedFamily]
  );

  const trimmedQuery = searchQuery.trim();
  const canCreateInline =
    trimmedQuery.length > 0 &&
    !findExactMasterMatch(trimmedQuery, availableNotes) &&
    !hasNoteInLayer(activeLayerNotes, trimmedQuery);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-800/80 bg-neutral-950/60 p-3">
      {availableNotes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-neutral-500 mr-1">Famili Olfaktori:</span>
          <button
            type="button"
            onClick={() => onSelectFamily('ALL')}
            className={`rounded-md border px-2 py-0.5 text-[10px] transition cursor-pointer ${
              selectedFamily === 'ALL'
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Semua
          </button>
          {families.map((family) => {
            const active = selectedFamily === family;
            return (
              <button
                key={family}
                type="button"
                onClick={() => onSelectFamily(active ? 'ALL' : family)}
                className={`rounded-md border px-2 py-0.5 text-[10px] transition cursor-pointer ${
                  active
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {family}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-neutral-500">
          Master catatan aroma kosong — ketik nama aroma di atas lalu tekan Enter untuk menambahkan.
        </p>
      )}

      {canCreateInline && (
        <button
          type="button"
          onClick={() => onCreateNote(trimmedQuery)}
          className="flex items-center justify-between rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-left text-xs text-amber-200 hover:bg-amber-500/15 cursor-pointer"
        >
          <span>+ Tambah &quot;{trimmedQuery}&quot; sebagai catatan baru</span>
          <span className="text-[10px] text-amber-400/80">Tersimpan saat produk disimpan</span>
        </button>
      )}

      {availableNotes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
          {visibleNotes.length === 0 ? (
            <span className="text-[11px] text-neutral-500 py-1">
              Tidak ada catatan master yang cocok dengan pencarian/filter.
            </span>
          ) : (
            visibleNotes.map((item) => {
              const isSelected = hasNoteInLayer(activeLayerNotes, item.name);
              const otherLayers = getCrossLayerUsage(item.name, activeTab, pyramid);
              const color = getIngredientColor(item.name, availableNotes);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleNote(item.name)}
                  title={item.olfactoryFamily || 'Aromatic'}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                      : 'border-neutral-800/90 bg-neutral-900/90 text-neutral-300 hover:border-neutral-700 hover:text-neutral-100'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span>{item.name}</span>
                  {(item.totalUsage ?? 0) > 0 && (
                    <span className="text-[10px] text-neutral-500">· {item.totalUsage}</span>
                  )}
                  {otherLayers.length > 0 && (
                    <span className="rounded bg-neutral-800 px-1 py-0.2 text-[9px] text-neutral-400">
                      {otherLayers.map((l) => LAYER_SHORT_LABELS[l]).join('/')}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
```

### Step 9: Refactor `src/components/admin/form/FragrancePyramidFields.tsx`

**Current `src/components/admin/form/FragrancePyramidFields.tsx` (lines 7–67 & 114–169):**
```tsx
interface FragrancePyramidFieldsProps {
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  noteStories: NoteStory[];
  onChange: (notes: { top: string[]; middle: string[]; base: string[] }) => void;
  onStoriesChange: (stories: NoteStory[]) => void;
}

const POPULAR_SUGGESTIONS = [
  'Bergamot', 'Vanilla', 'Rose', 'Oud', 'Sandalwood', 'Cardamom',
  'Cedarwood', 'Iris', 'Amber', 'Musk', 'Patchouli', 'Sea Salt', 'Grapefruit',
];
...
  function addNote(type: NoteLayer, noteName: string) {
    const trimmed = noteName.trim();
    if (!trimmed) return;
    const currentList = type === 'top' ? topNotes : type === 'middle' ? middleNotes : baseNotes;
    if (currentList.includes(trimmed)) return;
...
    setInputVal('');
  }

  function removeNote(type: NoteLayer, noteName: string) {
    onChange({
      top: type === 'top' ? topNotes.filter((n) => n !== noteName) : topNotes,
      middle: type === 'middle' ? middleNotes.filter((n) => n !== noteName) : middleNotes,
      base: type === 'base' ? baseNotes.filter((n) => n !== noteName) : baseNotes,
    });
    onStoriesChange(
      noteStories.filter((s) => !(s.layer === type && s.note === noteName))
    );
  }
...
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-neutral-500 mr-1">Rekomendasi:</span>
        {POPULAR_SUGGESTIONS.map((item) => (
          ...
        ))}
      </div>
```

**Replacement Instructions:**
1. Delete `POPULAR_SUGGESTIONS` and its static button list.
2. Add optional `availableNotes?: FragranceNoteWithStats[]` (`= []`) and `const [selectedFamily, setSelectedFamily] = useState('ALL');`.
3. Update `addNote(type, noteName, keepQuery = false)` to resolve via `resolveCanonicalNoteName(noteName, availableNotes)`, check `hasNoteInLayer(currentList, canonical)` case-insensitively, guard `noteStories` duplicate check cleanly, and clear `inputVal` only when `!keepQuery`.
4. Update `removeNote(type, noteName)` to filter case-insensitively using `normalizeNoteKey` so legacy mixed-case entries toggle cleanly.
5. Add `toggleMasterNote(noteName: string)`: if `hasNoteInLayer(activeList, noteName)` call `removeNote(activeTab, noteName)`, else call `addNote(activeTab, noteName, true)`.
6. Replace the old placeholder with `"Cari master aroma atau ketik catatan baru untuk ${activeTab} note..."`, render `<MasterNotePalette ... />` right below the input bar, and add the `getIngredientColor(note, availableNotes)` dot inside selected active-layer pills.

---

## 4. Numbered Execution Order

1. Create `src/lib/note-pyramid-helpers.ts` and `tests/note-pyramid-helpers.test.ts`; run helper tests.
2. Export `ensureMemoryNotesExist()` in `src/lib/notes-data.ts`.
3. Update `persistProductNotes()` in `src/lib/note-persistence.ts`.
4. Update `saveProductToDatabase()` in `src/lib/catalog-mutations.ts` (verify line count stays `< 250`).
5. Extend `revalidateAllCatalogPaths()` in `src/actions/catalog.ts`.
6. Expand `tests/admin-catalog.test.ts` and `tests/notes.test.ts`; run `node --experimental-strip-types --test tests/admin-catalog.test.ts tests/notes.test.ts`.
7. Update `src/app/admin/products/new/page.tsx` and `src/app/admin/products/[id]/edit/page.tsx`.
8. Thread `availableNotes` in `ProductFormCoordinator.tsx`, create `MasterNotePalette.tsx`, and refactor `FragrancePyramidFields.tsx`.
9. Run verification gates (`npm run drift:check && npm test && npm run build:check`).
10. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 5. Acceptance Criteria Checklist

- [ ] `POPULAR_SUGGESTIONS` removed; Admin Product Form renders master notes from `getAllNotesWithUsage()`.
- [ ] `"Famili Olfaktori"` filter pills (`Semua` + canonical families) and real-time search filter chips accurately.
- [ ] Swatch dots (`getIngredientColor`), usage count badge, and cross-layer indicator (`Top`/`Heart`/`Base`) render cleanly; `isBespokeActive === false` notes remain selectable.
- [ ] Typing `"bergamot"` resolves canonically to `"Bergamot"`; typing net-new notes surfaces inline CTA and persists to DB / `memoryNotesStore` upon saving the product.
- [ ] `src/app/admin/products/[id]/edit/page.tsx` hydrates `story_tagline` and `story_paragraph` cleanly.
- [ ] `src/actions/catalog.ts` revalidates `/admin/notes` and `/catalog`.
- [ ] All `src/` files strictly `< 250 LOC` (`npm run drift:check` -> `✅ No drift detected`).
- [ ] `npm test` (`fail 0`) and `npm run build:check` (`0` errors) pass after final edit.



