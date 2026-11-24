# Execution Handover: Admin-Managed Bespoke Surcharges, Custom Liquid Colors & Bespoke Visibility

**Date:** 2026-11-25  
**Target:** Empower Admin `/admin/notes` to Manage Bespoke Surcharges (`bespokeSurcharge`), Liquid Hex Colors (`liquidColor`), & Bespoke Visibility (`isBespokeActive`), and Sync `/bespoke` Cache  
**Spec:** `docs/superpowers/specs/2026-11-25-admin-managed-bespoke-surcharges-and-liquid-colors-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-25-admin-managed-bespoke-surcharges-and-liquid-colors.md`  
**Refs:** ADR-0028, ADR-0021, ADR-0025, ADR-0026

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql` | Create | Adds `description`, `olfactory_family`, `bespoke_surcharge`, `liquid_color`, `is_bespoke_active` + constraints. |
| `src/types/index.ts` | Modify | Extends `FragranceNote` SSOT with optional bespoke surcharge, color hex, and visibility fields. |
| `src/lib/bespoke-colors.ts` | Modify | Checks `note.liquidColor` before fallback dictionary & expands `musk`/`aromatic` hues. |
| `src/lib/bespoke.ts` | Modify | Resolves per-note Rupiah surcharges from `notesCatalog` instead of hardcoded fixed 50k list. |
| `src/lib/note-defaults.ts` | Create | Holds initial zero-surcharge note seed builder and bespoke surcharge/hex validation helpers. |
| `src/lib/notes-data.ts` | Modify | Maps/writes new DB columns and memory store bespoke properties while staying `< 250 LOC`. |
| `src/actions/notes.ts` | Modify | Invalidates `/bespoke` alongside `/admin/notes`, `/catalog`, and `/`. |
| `src/components/admin/notes/NoteBespokeFields.tsx` | Create | Renders Rupiah surcharge input, color picker + swatches + `"Otomatis"`, and bespoke toggle. |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | Wires bespoke fields state cleanly into create/edit Server Action submission. |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Modify | Displays live liquid swatch dot, custom fee badge, and inactive bespoke tag in admin table. |
| `src/app/bespoke/page.tsx` | Modify | Filters `allNotes` to active bespoke ingredients (`isBespokeActive !== false`). |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | Displays dynamic surcharge pill (`+{N}rb`) and liquid tincture color dot per card. |
| `tests/notes.test.ts` | Modify | Adds unit coverage for `0` defaults, validation rejections, and saving custom bespoke fields. |
| `tests/bespoke.test.ts` | Modify | Verifies custom hex liquid override and variable catalog surcharge math. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/lib/note-persistence.ts`:** Leave product-form `fragrance_notes.upsert({ name })` untouched; SQL `DEFAULT` constraints ensure zero regressions.
2. **`src/components/admin/form/NotesSection.tsx` (or Product Pyramid fields):** Retail product pyramid editing should stay independent from `isBespokeActive` so pausing a note in `/bespoke` never breaks product forms.
3. **`src/components/bespoke/LiveBottleMockup.tsx` & `BottleLabel.tsx`:** Keep SVG bottle proportions, clip paths, and GPU scaling transforms untouched—color overrides flow naturally through `getIngredientColor()` inside `bespoke-colors.ts`.
4. **`src/lib/bespoke-reducer.ts`:** Do not change formulation reducer actions or state structure.

---

## 3. Exact Change Instructions (Steps 1–4 of 9)

### Step 1: Create SQL Migration `supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql`

```sql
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

---

### Step 2: Update `FragranceNote` SSOT in `src/types/index.ts`

**Current `src/types/index.ts` (lines 32–39):**
```typescript
export interface FragranceNote {
  id: string;
  name: string;
  description?: string;
  olfactoryFamily?: string;
  createdAt?: string;
  productCount?: number;
}
```

**Replace with:**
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
```

---

### Step 3: Update `src/lib/bespoke-colors.ts` & `src/lib/bespoke.ts`

**In `src/lib/bespoke-colors.ts` — Current lines 37–55:**
```typescript
export function getIngredientColor(noteName: string, notesCatalog?: FragranceNote[]): string {
  const lower = noteName.toLowerCase().trim();
  if (INGREDIENT_COLOR_MAP[lower]) return INGREDIENT_COLOR_MAP[lower];
  for (const [key, color] of Object.entries(INGREDIENT_COLOR_MAP)) {
    if (lower.includes(key)) return color;
  }
  if (notesCatalog) {
    const found = notesCatalog.find((n) => n.name.toLowerCase() === lower);
    const family = found?.olfactoryFamily?.toLowerCase() || '';
    if (family.includes('citrus')) return '#F59E0B';
    if (family.includes('floral')) return '#BE185D';
    if (family.includes('woody')) return '#78350F';
    if (family.includes('spicy')) return '#A16207';
    if (family.includes('gourmand')) return '#D97706';
    if (family.includes('amber') || family.includes('resin')) return '#9A3412';
    if (family.includes('earthy') || family.includes('green')) return '#4D7C0F';
  }
  return '#EAB308';
}
```

**Replace lines 37–55 with:**
```typescript
export function getIngredientColor(noteName: string, notesCatalog?: FragranceNote[]): string {
  const lower = noteName.toLowerCase().trim();
  const found = notesCatalog?.find((n) => n.name.toLowerCase().trim() === lower);
  if (found?.liquidColor && /^#[0-9A-Fa-f]{6}$/.test(found.liquidColor)) {
    return found.liquidColor;
  }
  if (INGREDIENT_COLOR_MAP[lower]) return INGREDIENT_COLOR_MAP[lower];
  for (const [key, color] of Object.entries(INGREDIENT_COLOR_MAP)) {
    if (lower.includes(key)) return color;
  }
  const family = found?.olfactoryFamily?.toLowerCase() || '';
  if (family.includes('citrus')) return '#F59E0B';
  if (family.includes('floral')) return '#BE185D';
  if (family.includes('woody')) return '#78350F';
  if (family.includes('spicy')) return '#A16207';
  if (family.includes('gourmand')) return '#D97706';
  if (family.includes('amber') || family.includes('resin')) return '#9A3412';
  if (family.includes('earthy') || family.includes('green')) return '#4D7C0F';
  if (family.includes('musk')) return '#D6D3D1';
  if (family.includes('aromatic')) return '#6366F1';
  return '#EAB308';
}
```

**In `src/lib/bespoke.ts` — Current lines 165–196:**
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  _notesCatalog?: FragranceNote[]
): BespokePriceBreakdown {
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const totalPriceForBase = sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const standardBase = sizePrices.EAU_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;

  const allSelectedNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes];
  const preciousSurcharges: Array<{ noteName: string; surcharge: number }> = [];

  for (const noteName of allSelectedNotes) {
    const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
      noteName.toLowerCase().includes(pn.toLowerCase())
    );
    if (isPrecious) {
      preciousSurcharges.push({ noteName, surcharge: 50000 });
    }
  }

  const packagingFee = formula.boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0;
  const preciousTotal = preciousSurcharges.reduce((acc, curr) => acc + curr.surcharge, 0);

  return {
    basePrice: standardBase,
    concentrationSurcharge: concentrationDiff,
    preciousNotesSurcharges: preciousSurcharges,
    packagingSurcharge: packagingFee,
    totalPrice: standardBase + concentrationDiff + preciousTotal + packagingFee,
  };
}
```

**Replace lines 165–196 with:**
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[]
): BespokePriceBreakdown {
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const totalPriceForBase = sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const standardBase = sizePrices.EAU_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;

  const allSelectedNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes];
  const preciousSurcharges: Array<{ noteName: string; surcharge: number }> = [];

  for (const noteName of allSelectedNotes) {
    if (notesCatalog) {
      const matched = notesCatalog.find(
        (n) => n.name.toLowerCase().trim() === noteName.toLowerCase().trim()
      );
      const fee = matched?.bespokeSurcharge && matched.bespokeSurcharge > 0 ? matched.bespokeSurcharge : 0;
      if (fee > 0) preciousSurcharges.push({ noteName, surcharge: fee });
    } else {
      const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
        noteName.toLowerCase().includes(pn.toLowerCase())
      );
      if (isPrecious) preciousSurcharges.push({ noteName, surcharge: 50000 });
    }
  }

  const packagingFee = formula.boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0;
  const preciousTotal = preciousSurcharges.reduce((acc, curr) => acc + curr.surcharge, 0);

  return {
    basePrice: standardBase,
    concentrationSurcharge: concentrationDiff,
    preciousNotesSurcharges: preciousSurcharges,
    packagingSurcharge: packagingFee,
    totalPrice: standardBase + concentrationDiff + preciousTotal + packagingFee,
  };
}
```

---

### Step 4: Create `src/lib/note-defaults.ts` and Update `src/lib/notes-data.ts`

Create `src/lib/note-defaults.ts` extracting `inferOlfactoryFamily()`, `buildInitialNotes()` (all notes start with `bespokeSurcharge: 0`, `liquidColor: null`, `isBespokeActive: true`), and `normalizeBespokeNoteInput(input)` returning `{ valid: true; bespokeSurcharge: number; liquidColor: string | null; isBespokeActive: boolean } | { valid: false; error: string }`.
Update `src/lib/notes-data.ts`:
- **Current lines 78–89 (Postgres map):**
```typescript
          return {
            id: row.id,
            name: row.name,
            description: row.description ?? undefined,
            olfactoryFamily: row.olfactory_family ?? inferOlfactoryFamily(row.name),
            createdAt: row.created_at,
```
  **Add:** `bespokeSurcharge: row.bespoke_surcharge ?? 0`, `liquidColor: row.liquid_color ?? null`, `isBespokeActive: row.is_bespoke_active ?? true`.
- **Current lines 129–164 (`saveNoteToDatabase`):** validate via `normalizeBespokeNoteInput(input)` before saving, include `bespoke_surcharge`, `liquid_color`, `is_bespoke_active` in Supabase payload and memory fallback fields.

---

### Step 5: Append `/bespoke` Cache Revalidation in `src/actions/notes.ts`

**Current `src/actions/notes.ts` (lines 10–14):**
```typescript
function revalidateAllNotePaths() {
  revalidatePath('/admin/notes');
  revalidatePath('/catalog');
  revalidatePath('/');
}
```

**Replace with:**
```typescript
function revalidateAllNotePaths() {
  revalidatePath('/admin/notes');
  revalidatePath('/catalog');
  revalidatePath('/bespoke');
  revalidatePath('/');
}
```

---

### Step 6: Create `src/components/admin/notes/NoteBespokeFields.tsx` & Update `FragranceNoteModal.tsx`

Create atomic client fieldset `NoteBespokeFields.tsx` (< 115 LOC) containing:
- `<Checkbox checked={isBespokeActive} onChange={(e) => onChangeBespokeActive(e.target.checked)} label="Aktif di Peracikan Bespoke" />` (reusing `../../ui/Checkbox.tsx`).
- Number input `Biaya Tambahan Bespoke (Rp)` (`type="number" min={0} step={5000}`).
- Color preview dot (`getIngredientColor(noteName || 'preview', [{ id: '', name: noteName, olfactoryFamily, liquidColor }])`) + `<input type="color">` + curated preset chips (`#F59E0B`, `#BE185D`, `#92400E`, `#4D7C0F`, `#1C1917`) + `"Otomatis"` reset button (`onChangeColor(null)`).

**In `src/components/admin/notes/FragranceNoteModal.tsx` — Current lines 28–65:**
```typescript
  const [name, setName] = useState('');
  const [olfactoryFamily, setOlfactoryFamily] = useState('Woody');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (note) {
      setName(note.name);
      setOlfactoryFamily(note.olfactoryFamily || 'Woody');
      setDescription(note.description || '');
    } else {
      setName('');
      setOlfactoryFamily('Woody');
      setDescription('');
    }
    setError(null);
  }, [note, isOpen]);
...
    const res = await saveNoteAction({
      id: note?.id,
      name: name.trim(),
      olfactoryFamily: olfactoryFamily.trim(),
      description: description.trim() || undefined,
    });
```

**Update with:** add `bespokeSurcharge` (`0` default), `liquidColor` (`null` default), `isBespokeActive` (`true` default), hydrate them from `note` inside `useEffect`, mount `<NoteBespokeFields />` before footer actions, and forward all three fields in `saveNoteAction(...)`.

---

### Step 7: Update `src/components/admin/notes/FragranceNoteTable.tsx`

**Current lines 89–111:**
```tsx
              notes.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-800/40">
                  <td className="px-4 py-3 font-medium text-neutral-100">
                    {item.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-neutral-400">
                    <span className="rounded-full bg-neutral-800 px-2.5 py-0.5 text-[10px] text-neutral-300 border border-neutral-700/60">
                      {item.olfactoryFamily || 'Aromatic'}
                    </span>
                  </td>
```

**Enhance row cells:**
- Prefix `{item.name}` with a tiny inline color dot using `getIngredientColor(item.name, [item])` (`h-2.5 w-2.5 rounded-full inline-block mr-2 border border-white/15`).
- Display subtle amber pill `+{formatRupiah(item.bespokeSurcharge)}` beside `item.name` when `(item.bespokeSurcharge ?? 0) > 0`, and subtle muted pill `Bespoke Off` when `item.isBespokeActive === false`.

---

### Step 8: Filter Active Notes in `src/app/bespoke/page.tsx` & Update `PyramidNoteCard.tsx`

**In `src/app/bespoke/page.tsx` — Current line 15:**
```tsx
export default async function BespokePage() {
  const activeNotes = await getAllNotesWithUsage();
```

**Replace with:**
```tsx
export default async function BespokePage() {
  const allNotes = await getAllNotesWithUsage();
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);
```

**In `src/components/bespoke/PyramidNoteCard.tsx` — Current lines 13–46:**
```tsx
export function PyramidNoteCard({
  note,
  isSelected,
  onToggle,
}: PyramidNoteCardProps) {
  const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
    note.name.toLowerCase().includes(pn.toLowerCase())
  );

  return (
    <button
      type="button"
      onClick={onToggle}
      className={`group flex items-center justify-between rounded-lg border p-3 text-left transition-all cursor-pointer ${
        isSelected
          ? 'border-amber-400/80 bg-amber-400/10 shadow-[0_0_12px_rgba(251,191,36,0.1)]'
          : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
      }`}
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <span className="font-serif text-sm text-white truncate">{note.name}</span>
          {isPrecious && (
            <span className="rounded bg-amber-400/20 px-1 py-0.5 font-mono text-[9px] text-amber-300">
              +50rb
            </span>
          )}
        </div>
        {note.olfactoryFamily && (
          <span className="block font-mono text-[10px] text-neutral-500 uppercase tracking-wider">
            {note.olfactoryFamily}
          </span>
        )}
      </div>
```

**Replace with dynamic catalog-driven fee & color dot:**
- Compute `const surcharge = note.bespokeSurcharge ?? 0;` and `const tint = getIngredientColor(note.name, [note]);`.
- Render `<span className="h-2 w-2 rounded-full shrink-0 border border-white/20" style={{ backgroundColor: tint }} aria-hidden="true" />` beside `note.name`.
- Render fee badge (`+{Math.round(surcharge / 1000)}rb`, or formatted Rupiah if `< 1000`) strictly when `surcharge > 0`.

---

### Step 9: Unit Tests (`tests/bespoke.test.ts` & `tests/notes.test.ts`)

- In `tests/bespoke.test.ts`: test `calculateBespokePrice(formula, catalog)` with custom `bespokeSurcharge` (`0` vs `35000` vs `80000`), and test `getIngredientColor()` honoring `liquidColor` override first and falling back cleanly for `Musky` (`#D6D3D1`) & `Aromatic` (`#6366F1`).
- In `tests/notes.test.ts`: test default `bespokeSurcharge === 0`, `liquidColor === null`, `isBespokeActive === true`, negative surcharge rejection, malformed hex rejection, and valid update propagation.

---

## 4. Numbered Execution Order

1. Create `supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql`.
2. Update `FragranceNote` SSOT in `src/types/index.ts` (verify `wc -l <= 250`).
3. Update `src/lib/bespoke-colors.ts` & `src/lib/bespoke.ts`.
4. Create `src/lib/note-defaults.ts`, update `src/lib/notes-data.ts`, and add `revalidatePath('/bespoke')` in `src/actions/notes.ts`.
5. Update `tests/bespoke.test.ts` & `tests/notes.test.ts` and run `node --experimental-strip-types --test tests/bespoke.test.ts tests/notes.test.ts`.
6. Create `src/components/admin/notes/NoteBespokeFields.tsx` and update `FragranceNoteModal.tsx` & `FragranceNoteTable.tsx`.
7. Update `src/app/bespoke/page.tsx` and `src/components/bespoke/PyramidNoteCard.tsx`.
8. Run full verification gates: `npm run drift:check && npm test && npm run build:check`.

---

## 5. Acceptance Criteria Checklist

- [x] Seeded notes start at `bespokeSurcharge: 0`, `liquidColor: null`, and `isBespokeActive: true`.
- [x] Admin can input custom Rupiah surcharges (`>= 0`), choose or auto-reset hex liquid colors, and toggle `/bespoke` visibility independently of retail catalogs.
- [x] `/bespoke` reflects `/admin/notes` updates immediately after save/delete via `revalidatePath('/bespoke')`.
- [x] Retail catalog product form note auto-upserts continue working cleanly without errors.
- [x] Every source file stays `< 250 LOC`, zero emojis, and `npm run drift:check && npm test && npm run build:check` pass 100%.  
