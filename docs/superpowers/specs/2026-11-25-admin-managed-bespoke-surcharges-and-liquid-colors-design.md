# Technical Specification: Admin-Managed Bespoke Surcharges, Custom Liquid Colors & Bespoke Visibility on Master Fragrance Notes

- **Status:** Approved
- **Date:** 2026-11-25
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0028: Admin-Managed Bespoke Surcharges & Custom Liquid Colors on Master Fragrance Notes](../../adr/0028-admin-managed-bespoke-surcharges-and-liquid-colors.md)

---

## 1. Executive Summary

This specification extends **Master Catatan Aroma** (`/admin/notes` and `public.fragrance_notes`) to manage three bespoke formulation attributes per master ingredient:
1. **`bespokeSurcharge`** (`INT NOT NULL DEFAULT 0`): Flexible non-negative IDR surcharge per ingredient (starting at `0` for all initial seeded notes).
2. **`liquidColor`** (`TEXT NULL`): Optional `#RRGGBB` liquid hex override in the live SVG bottle, falling back automatically to curated presets (`INGREDIENT_COLOR_MAP`) and olfactory family defaults (`Citrus`, `Floral`, `Woody`, `Spicy`, `Gourmand`, `Amber / Resin`, `Earthy / Green`, `Musky`, `Aromatic`).
3. **`isBespokeActive`** (`BOOLEAN NOT NULL DEFAULT true`): Independent visibility toggle controlling whether a master note appears inside `/bespoke` without removing it from retail catalog products (`/catalog`, `/products/[slug]`).

All mutations in `/admin/notes` invalidate `/bespoke` via `revalidatePath('/bespoke')`. All source files remain strictly `< 250 LOC` with zero new runtime dependencies.

---

## 2. Database Schema & SQL Migration (`supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql`)

```sql
-- Extend master fragrance_notes with description/olfactory_family parity + bespoke fields (ADR-0028)
BEGIN;

ALTER TABLE public.fragrance_notes
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS olfactory_family TEXT,
  ADD COLUMN IF NOT EXISTS bespoke_surcharge INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS liquid_color TEXT,
  ADD COLUMN IF NOT EXISTS is_bespoke_active BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_bespoke_surcharge_check'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_bespoke_surcharge_check
      CHECK (bespoke_surcharge >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_liquid_color_check'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_liquid_color_check
      CHECK (liquid_color IS NULL OR liquid_color ~ '^#[0-9A-Fa-f]{6}$');
  END IF;
END $$;

COMMIT;
```

**Postgres & Upsert Guards:**
- Constant `DEFAULT 0` and `DEFAULT true` ensure zero table rewrite locks and allow `persistProductNotes()` (`src/lib/note-persistence.ts`) to continue calling `upsert({ name })` safely when saving retail catalog products.
- Existing RLS policies (`TO anon, authenticated` SELECT; `TO authenticated` ALL) remain unchanged.

---

## 3. SSOT Contracts & Pure Logic (`src/types/`, `src/lib/`)

### 3.1 Domain Model Extension (`src/types/index.ts`)
Extend `FragranceNote` (keep `src/types/index.ts` $\le 250$ LOC — extract if needed alongside `src/types/checkout.ts`):
```typescript
export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string;
  bespokeSurcharge?: number;    // Non-negative IDR integer, default 0
  liquidColor?: string | null;  // Optional #RRGGBB hex; null/undefined = auto
  isBespokeActive?: boolean;    // Visibility in /bespoke, default true
  createdAt?: string;
  productCount?: number;
}
```

### 3.2 Normalization & Validation Rules (`src/lib/notes-data.ts`)
| Field | Input Sanitization | Validation Rule / Rejection | Storage Default |
| :--- | :--- | :--- | :--- |
| `bespokeSurcharge` | `Math.round(Number(val))` when provided | Must be finite integer `>= 0`; negative values return `{ success: false, error: 'Biaya tambahan bespoke tidak boleh negatif.' }` | `0` |
| `liquidColor` | `val.trim()` ; empty string `""` coerced to `null` | When non-null, must match `/^#[0-9A-Fa-f]{6}$/`; otherwise return `{ success: false, error: 'Format warna cairan harus berupa kode hex #RRGGBB.' }` | `null` |
| `isBespokeActive` | Boolean cast (`input.isBespokeActive ?? true`) | Strict boolean | `true` |

Initial seeded notes (`buildInitialNotes()`) initialize every catalog note with `bespokeSurcharge: 0`, `liquidColor: null`, and `isBespokeActive: true`.

### 3.3 Dynamic Surcharge Resolution (`src/lib/bespoke.ts`)
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[]
): BespokePriceBreakdown;
```
- When `notesCatalog` is provided (including `[]`): matches each selected note (`[...topNotes, ...heartNotes, ...baseNotes]`) case-insensitively against `notesCatalog`. For any matched note with `(found.bespokeSurcharge ?? 0) > 0`, pushes `{ noteName, surcharge: found.bespokeSurcharge! }`. Unmatched or `0`-surcharge notes incur `0`.
- When `notesCatalog` is `undefined`: retains legacy `PRECIOUS_NOTE_NAMES` (`50000`) fallback solely for catalog-less unit invocation backward compatibility.

### 3.4 Dynamic Liquid Color Resolution (`src/lib/bespoke-colors.ts`)
```typescript
export function getIngredientColor(
  noteName: string,
  notesCatalog?: FragranceNote[]
): string;
```
Deterministic precedence:
1. **Explicit Master Override:** If `notesCatalog` contains matching `note.name` (case-insensitive) and `note.liquidColor` matches `/^#[0-9A-Fa-f]{6}$/`, return `note.liquidColor`.
2. **Curated Dictionary:** Look up exact / substring match inside `INGREDIENT_COLOR_MAP`.
3. **Olfactory Family Fallback:** Inspect `found.olfactoryFamily.toLowerCase()`:
   - `citrus` $\rightarrow$ `#F59E0B`
   - `floral` $\rightarrow$ `#BE185D`
   - `woody` $\rightarrow$ `#78350F`
   - `spicy` $\rightarrow$ `#A16207`
   - `gourmand` $\rightarrow$ `#D97706`
   - `amber` / `resin` $\rightarrow$ `#9A3412`
   - `earthy` / `green` $\rightarrow$ `#4D7C0F`
   - `musk` $\rightarrow$ `#D6D3D1`
   - `aromatic` $\rightarrow$ `#6366F1`
4. **Global Safe Fallback:** `#EAB308`.

---

## 4. Routing, Filtering & Revalidation Contracts

1. **Bespoke Active Note Filtering (`src/app/bespoke/page.tsx`):**
   ```typescript
   const allNotes = await getAllNotesWithUsage();
   const activeNotes = allNotes.filter((note) => note.isBespokeActive !== false);
   ```
   - `getAllNotesWithUsage()` returns ALL notes so `/admin/notes` still lists hidden/paused notes for management and re-activation.
   - `/bespoke` receives only notes where `isBespokeActive !== false`.
2. **Retail Catalog Uncoupled:** Retail product cards (`/catalog`, `/products/[slug]`) and `/admin/products/*` note selectors remain unaffected by `isBespokeActive` (hiding a rare or experimental note from `/bespoke` never breaks existing retail perfume pyramids).
3. **Cache Revalidation (`src/actions/notes.ts`):**
   ```typescript
   function revalidateAllNotePaths() {
     revalidatePath('/admin/notes');
     revalidatePath('/catalog');
     revalidatePath('/bespoke');
     revalidatePath('/');
   }
   ```

---

## 5. Admin & Storefront UI State Contracts

### 5.1 Admin Modal (`src/components/admin/notes/FragranceNoteModal.tsx` + `NoteBespokeFields.tsx`)
To keep `FragranceNoteModal.tsx` modular and cleanly under 250 LOC, bespoke controls live in a focused slice `NoteBespokeFields.tsx`:
- **Visibility Checkbox (`Checkbox` UI primitive):** `"Aktif di Peracikan Bespoke"` (`isBespokeActive`, default `true` for new notes).
- **Flexible Surcharge Input (`type="number"`):** `Biaya Tambahan Bespoke (Rp)` with `min={0}`, `step={5000}`, `placeholder="0"`. Formats preview helper (e.g., `Rp 0 (Termasuk)` vs `+Rp 50.000 per formula`).
- **Liquid Color Control:**
  - Shows visual swatch preview combining resolved effective color (`liquidColor || getIngredientColor(name, [{ name, olfactoryFamily }])`).
  - Native `<input type="color">` synced to hex value, 5 quick curated atelier chips (`#F59E0B`, `#BE185D`, `#92400E`, `#4D7C0F`, `#1C1917`), plus an `"Otomatis"` reset button setting `liquidColor = null`.

### 5.2 Admin Table (`src/components/admin/notes/FragranceNoteTable.tsx`)
- Renders a subtle circular swatch dot (`getIngredientColor(item.name, [item])`) beside each note name in `"Nama Aroma"`.
- Displays a `"Bespoke"` status badge or fee pill (e.g., `+Rp 50.000` in amber; `Nonaktif Bespoke` in muted neutral when `isBespokeActive === false`).

### 5.3 Bespoke Note Card (`src/components/bespoke/PyramidNoteCard.tsx`)
- Replaces static `PRECIOUS_NOTE_NAMES` check with:
  ```typescript
  const surcharge = note.bespokeSurcharge ?? 0;
  const liquidTint = getIngredientColor(note.name, [note]);
  ```
- Displays tiny color swatch dot (`style={{ backgroundColor: liquidTint }}`) next to the olfactory family or title so customers preview the ingredient's tincture hue before clicking, and displays `+{Math.round(surcharge / 1000)}rb` (or formatted fee) strictly when `surcharge > 0`.

---

## 6. Failure & Recovery Modes

| Scenario / Failure Mode | Exact System Behavior |
| :--- | :--- |
| Admin sets `bespokeSurcharge < 0` or submits corrupted value | `saveNoteToDatabase()` rejects with `{ success: false, error: 'Biaya tambahan bespoke tidak boleh negatif.' }` and preserves modal form inputs so admin can correct immediately. |
| Admin provides malformed `liquidColor` (not `#RRGGBB`) | Normalized if blank (`"" -> null`); rejected cleanly with `{ success: false, error: 'Format warna cairan harus berupa kode hex #RRGGBB.' }` before hitting Postgres constraint errors. |
| Product Form auto-upserts a new fragrance note with `{ name }` only | Database defaults (`bespoke_surcharge = 0`, `liquid_color = NULL`, `is_bespoke_active = true`) succeed without errors; bespoke bottle falls back seamlessly via `getIngredientColor()`. |
| Admin disables `isBespokeActive` on a note still used by retail products | Allowed cleanly—only `/bespoke` excludes it while retail catalog pyramids keep full relational integrity. |
| Memory fallback CRUD updates `bespokeSurcharge`, `liquidColor`, or `isBespokeActive` | `saveNoteToDatabase` updates those properties in `memoryNotesStore` alongside `name`/`olfactoryFamily`/`description`, immediately reflected across SSR/revalidation without Postgres dependency. |
| Supabase table missing migration columns temporarily | Query fallback catches Supabase error cleanly and falls back to `memoryNotesStore` rather than crashing SSR on `/bespoke` or `/admin/notes`. |

---

## 7. Strangler File Budget (`< 250 LOC`) & Acceptance Criteria

| File | Current LOC | Planned Change | Est. Final LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql` | *New* | Schema migration + named `CHECK` constraints | ~35 LOC |
| `src/types/index.ts` | 239 LOC | Add 3 fields on `FragranceNote` (stay `<= 244 LOC`) | ~244 LOC |
| `src/lib/note-defaults.ts` | *New* | Extracted validation, normalization, `buildInitialNotes` seed builder | ~80 LOC |
| `src/lib/notes-data.ts` | 213 LOC | Map new Postgres columns, consume `note-defaults.ts` helpers | ~195 LOC |
| `src/actions/notes.ts` | 41 LOC | Append `revalidatePath('/bespoke')` | ~43 LOC |
| `src/lib/bespoke-colors.ts` | 101 LOC | Check `liquidColor` override first + add `musk`/`aromatic` fallbacks | ~112 LOC |
| `src/lib/bespoke.ts` | 218 LOC | Read `bespokeSurcharge` dynamically from `notesCatalog` | ~224 LOC |
| `src/components/admin/notes/NoteBespokeFields.tsx` | *New* | Modular surcharge, color picker, & bespoke toggle fieldset | ~110 LOC |
| `src/components/admin/notes/FragranceNoteModal.tsx` | 155 LOC | Integrate `NoteBespokeFields` + state submission | ~180 LOC |
| `src/components/admin/notes/FragranceNoteTable.tsx` | 147 LOC | Render swatch dot, surcharge pill & active bespoke badge | ~170 LOC |
| `src/components/bespoke/PyramidNoteCard.tsx` | 71 LOC | Render dynamic surcharge badge + tint swatch dot | ~80 LOC |
| `src/app/bespoke/page.tsx` | 57 LOC | Filter `note.isBespokeActive !== false` before coordinator | ~59 LOC |

### Acceptance Criteria
- [x] All seeded notes default to `bespokeSurcharge: 0`, `liquidColor: null`, and `isBespokeActive: true`.
- [x] Admin can set arbitrary Rupiah surcharges (`0`, `25000`, `75000`), pick `#RRGGBB` hex colors or reset to automatic, and toggle `isBespokeActive` inside `/admin/notes`.
- [x] Saving/deleting notes in `/admin/notes` triggers `revalidatePath('/bespoke')`, immediately updating selectable ingredients, surcharge badges, prices, and bottle layer colors on `/bespoke`.
- [x] Custom `liquidColor` overrides `INGREDIENT_COLOR_MAP` on live SVG liquid layers, while `null` gracefully inherits curated presets and `olfactoryFamily` hues (including `Musky` & `Aromatic`).
- [x] `npm run drift:check`, full `npm test` (including new `tests/notes.test.ts` & `tests/bespoke.test.ts` cases), and `npm run build:check` pass with 0 errors.
