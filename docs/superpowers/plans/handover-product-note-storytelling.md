# Handover: Product Note Storytelling Section

- **Status:** Execution-ready — no production code written yet
- **Date:** 2026-11-20
- **Refs:** ADR-0010 · Spec `2026-11-20-product-note-storytelling-design.md` · Plan `2026-11-20-product-note-storytelling.md`

---

## 1. File Map (exact paths)

| Path | Purpose |
| :--- | :--- |
| `src/types/index.ts` | SSOT — tambah `NoteLayer`, `NoteStory`, `Product.noteStories` |
| `supabase/migrations/20261120000001_add_product_note_stories.sql` | Tambah 2 kolom nullable di `product_notes` |
| `src/lib/catalog.ts` | Row type + mapper + nested select untuk story columns |
| `src/lib/mock-data.ts` | Seed `noteStories` untuk 6 produk |
| `src/lib/note-story.ts` | Pure `getNoteStory` + fallback generik |
| `src/lib/product-story-colors.ts` | Palet per step dari `getProductThemeColor()` |
| `src/lib/catalog-mutations.ts` | Payload admin & upsert story columns |
| `src/components/admin/form/NoteStoryFields.tsx` | Textarea tagline/paragraf per note (baru) |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Sinkronkan state story dengan tambah/hapus note |
| `src/components/admin/form/ProductFormCoordinator.tsx` | State & payload `noteStories` |
| `src/components/product/NoteStoryStage.tsx` | Presentasional step (baru) |
| `src/components/product/NoteStoryScrollytelling.tsx` | Coordinator sticky + observer (baru) |
| `src/app/products/[slug]/page.tsx` | Mount section di bawah checkout |
| `tests/catalog.test.ts` · `tests/note-story.test.ts` | Unit test mapper & helper |

---

## 2. Do NOT touch (with reasons)

| Path | Reason |
| :--- | :--- |
| `src/components/product/ProductNotesTable.tsx` | User eksplisit: jangan ganti section notes yang ada. |
| `src/components/product/ProductDetailClient.tsx` | Checkout & toast sudah disetujui; tidak ada perubahan di sini. |
| `src/components/product/WhatsAppOrderButton.tsx` | Alur checkout WA adalah channel utama (business-context). |
| `src/components/home/*` | Di luar scope; sudah direview terpisah. |
| `src/lib/formatters.ts` | `getProductThemeColor()` dipakai apa adanya; jangan ubah mapping warnanya. |
| `supabase/migrations/20261116000001_create_catalog_schema.sql` | Migrasi lama jangan diubah — buat file migrasi baru. |
| RLS policies | Kolom baru mewarisi policy pivot yang sudah ada. |
| `src/lib/cart-store.ts` | Cart sudah final. |

---

## 3. Exact current snippets & required changes

### 3.1 `src/types/index.ts` (lines 29–33, 58–75)

Current:
```typescript
export interface FragrancePyramid {
  top: string[];
  middle: string[];
  base: string[];
}
```
```typescript
export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description: string;
  category: GenderCategory;
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Normalized relations
  variants?: ProductVariant[];
  images?: ProductImage[];
  notes?: FragrancePyramid;
}
```

Change — add after `FragrancePyramid`, do **not** modify it:
```typescript
export type NoteLayer = 'top' | 'middle' | 'base';

export interface NoteStory {
  note: string;
  layer: NoteLayer;
  tagline: string;
  paragraph: string;
}
```
Add to `Product`:
```typescript
  noteStories?: NoteStory[];
```

---

### 3.2 `supabase/migrations/20261120000001_add_product_note_stories.sql` (new)

```sql
-- Adds editorial storytelling copy to the existing product_notes pivot.
-- Nullable: existing rows stay valid without backfill.
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS story_tagline TEXT,
  ADD COLUMN IF NOT EXISTS story_paragraph TEXT;
```

---

### 3.3 `src/lib/catalog.ts` (lines 88–94, 100–111, 133–149)

Current row shape:
```typescript
  product_notes?: Array<{
    note_type: 'TOP' | 'MIDDLE' | 'BASE';
    fragrance_notes: {
      id: string;
      name: string;
    } | null;
  }>;
```
Add two fields inside `product_notes[]`:
```typescript
    story_tagline: string | null;
    story_paragraph: string | null;
```

Current mapper notes loop:
```typescript
  const notes: FragrancePyramid = { top: [], middle: [], base: [] };

  if (row.product_notes) {
    for (const item of row.product_notes) {
      if (item.fragrance_notes?.name) {
        if (item.note_type === 'TOP') notes.top.push(item.fragrance_notes.name);
        else if (item.note_type === 'MIDDLE') notes.middle.push(item.fragrance_notes.name);
        else if (item.note_type === 'BASE') notes.base.push(item.fragrance_notes.name);
      }
    }
  }
```
After this block, build `noteStories` in the **same loop** (push into an array ordered top → middle → base by iterating the finished `notes` object and looking up matching pivot rows). Keep `notes` untouched.

Current return object ends with:
```typescript
    variants,
    images,
    notes,
  };
```
Add `noteStories` there.

---

### 3.4 `src/lib/catalog-mutations.ts` (lines 15–19)

Current:
```typescript
  notes: {
    top: string[];
    middle: string[];
    base: string[];
  };
```
Add directly below:
```typescript
  noteStories: NoteStory[];
```
Import `NoteStory` from `../types/index.ts`. At line ~179 (`notes: input.notes,`) add `noteStories: input.noteStories,` and write the two columns when upserting pivot rows.

---

### 3.5 `src/components/admin/form/FragrancePyramidFields.tsx` (lines 5–10, 26–46)

Current props:
```typescript
interface FragrancePyramidFieldsProps {
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  onChange: (notes: { top: string[]; middle: string[]; base: string[] }) => void;
}
```
Current mutation handlers:
```typescript
  function addNote(type: 'top' | 'middle' | 'base', noteName: string) {
    const trimmed = noteName.trim();
    if (!trimmed) return;
    const currentList = type === 'top' ? topNotes : type === 'middle' ? middleNotes : baseNotes;
    if (currentList.includes(trimmed)) return;

    onChange({
      top: type === 'top' ? [...topNotes, trimmed] : topNotes,
      middle: type === 'middle' ? [...middleNotes, trimmed] : middleNotes,
      base: type === 'base' ? [...baseNotes, trimmed] : baseNotes,
    });
    setInputVal('');
  }

  function removeNote(type: 'top' | 'middle' | 'base', noteName: string) {
    onChange({
      top: type === 'top' ? topNotes.filter((n) => n !== noteName) : topNotes,
      middle: type === 'middle' ? middleNotes.filter((n) => n !== noteName) : middleNotes,
      base: type === 'base' ? baseNotes.filter((n) => n !== noteName) : baseNotes,
    });
  }
```

Change:
- Extend props with `noteStories: NoteStory[]` and `onStoriesChange: (stories: NoteStory[]) => void`.
- In `addNote`: append a blank story `{ note: trimmed, layer: type, tagline: '', paragraph: '' }`.
- In `removeNote`: filter out the matching story (`note === noteName && layer === type`).
- Create `src/components/admin/form/NoteStoryFields.tsx` containing the textarea UI; render it under the active note list.
- If this file exceeds 250 LOC after edits, move both handlers into a small hook rather than growing further.

---

### 3.6 `src/components/admin/form/ProductFormCoordinator.tsx` (lines 34–38, 103–109)

Current state:
```typescript
  const [notes, setNotes] = useState({
    top: initialData?.notes?.top || [],
    middle: initialData?.notes?.middle || [],
    base: initialData?.notes?.base || [],
  });
```
Add below:
```typescript
  const [noteStories, setNoteStories] = useState<NoteStory[]>(
    initialData?.noteStories || []
  );
```

Current payload:
```typescript
      const payload = {
        id: initialData?.id,
        ...basicInfo,
        notes,
        variants,
        images,
      };
```
Add `noteStories,` and pass the two new props into `<FragrancePyramidFields>`.

---

### 3.7 `src/app/products/[slug]/page.tsx` (after line 95, before line 107)

Current end of grid:
```tsx
        </div>
      </main>
```
Change to:
```tsx
        </div>

        <NoteStoryScrollytelling product={product} />
      </main>
```
Import at top:
```tsx
import { NoteStoryScrollytelling } from '../../../components/product/NoteStoryScrollytelling.tsx';
```
Do **not** modify the existing `<ProductNotesTable ... />` call.

---

## 4. Numbered Execution Order

1. **Types first** — edit `src/types/index.ts`. Run `npm run build:check` immediately; nothing else will compile until this exists.
2. **Migration file** — create the SQL file. No runtime effect in mock mode, but required for Supabase parity.
3. **Mapper** — edit `src/lib/catalog.ts` row type, nested select, and `mapSupabaseRowToProduct`.
4. **Mock seed** — add `noteStories` to `src/lib/mock-data.ts` (leave at least one product partially empty to exercise fallback).
5. **Mapper test** — extend `tests/catalog.test.ts`. Gate: `npm test`.
6. **Pure helpers** — create `src/lib/note-story.ts` and `src/lib/product-story-colors.ts`; add `tests/note-story.test.ts`. Gate: `npm test`.
7. **Admin payload** — edit `src/lib/catalog-mutations.ts`.
8. **Admin UI** — create `NoteStoryFields.tsx`, edit `FragrancePyramidFields.tsx`, edit `ProductFormCoordinator.tsx`. Gate: `npm run build:check`.
9. **UI stage** — create `NoteStoryStage.tsx` first (presentational, no state).
10. **UI coordinator** — create `NoteStoryScrollytelling.tsx`; mount in `src/app/products/[slug]/page.tsx`. Gate: `npm run build:check` + runtime HTML.
11. **Final gates** — `npm run drift:check`, `npm test`, `npm run build:check`.
12. **Handoff** — update `docs/SESSION_STATE.md` with what was done, files touched, and the Supabase prerequisite.

### Rollback note
Because no commit has been made for this feature, rollback = `git checkout --` on the modified files and delete the new ones. No DB rollback needed in mock mode; in Supabase, drop the two added columns with `ALTER TABLE ... DROP COLUMN IF EXISTS`.

---

## 5. Acceptance Criteria Checklist

- [ ] `NoteStory`, `NoteLayer`, and `Product.noteStories` exist in SSOT
- [ ] Migration adds nullable `story_tagline` / `story_paragraph` to `product_notes`
- [ ] Mapper emits `noteStories` ordered Top → Heart → Base
- [ ] `getNoteStory` returns custom story when present, generic fallback otherwise
- [ ] Storytelling section renders below checkout; `ProductNotesTable` still present
- [ ] Sticky panel + active-step switching works on desktop
- [ ] Orb moves and background transitions per step
- [ ] Reduced-motion and mobile render static stacked steps
- [ ] Admin can fill tagline/paragraph; removing a note removes its story
- [ ] Text contrast ≥ 4.5:1 on every palette step
- [ ] `npm run drift:check` → ✅ No drift detected
- [ ] `npm test` → pass 33+, fail 0
- [ ] `npm run build:check` → 0 errors
- [ ] Runtime HTML contains both the new section and the old notes table

---
