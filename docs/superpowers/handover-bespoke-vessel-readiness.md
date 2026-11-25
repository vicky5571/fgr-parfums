# Execution Handover: Bespoke Vessel Readiness & Admin Management

**Date:** 2026-11-25  
**Target:** Enable Admin `/admin/vessels` Management of `30ml`/`50ml` Bespoke Bottle Readiness & Base Prices, Syncing `/bespoke` Cache & Out-of-Stock Guards  
**Spec:** `docs/superpowers/specs/2026-11-25-bespoke-vessel-readiness-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-25-bespoke-vessel-readiness.md`  
**Refs:** ADR-0029

---

## 1. Exact File Paths & One-Line Purpose

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261125000002_create_bespoke_vessels.sql` | Create | Creates `public.bespoke_vessels` (`30` & `50` ml), RLS policies, trigger, and initial seed. |
| `supabase/seed.sql` | Modify | Mirrors idempotent `30ml`/`50ml` seed for local Supabase CLI resets. |
| `src/types/bespoke-vessels.ts` | Create | Defines `BespokeVesselConfig` & `BespokeVesselUpdateInput` SSOT interfaces. |
| `src/types/index.ts` | Modify | Adds 1-line re-export of vessel types while keeping file strictly `< 250 LOC`. |
| `src/lib/bespoke-vessels.ts` | Create | Implements defaults, validators, readiness helpers, Supabase query/upsert, and `memoryVesselStore`. |
| `src/lib/bespoke.ts` | Modify | Reads `vesselsCatalog` base EDP/Extrait prices in `calculateBespokePrice` with `BASE_PRICES` fallback. |
| `src/lib/bespoke-reducer.ts` | Modify | Exports `createInitialBespokeState(vessels?)` to prefer `50ml` or fall back to `30ml`. |
| `tests/bespoke-vessels.test.ts` | Create | Unit-tests vessel validation, readiness resolution, pricing, and offline store mutations. |
| `tests/bespoke.test.ts` | Modify | Adds pricing test verifying `vesselsCatalog` overrides `BASE_PRICES`. |
| `src/actions/bespoke-vessels.ts` | Create | Server Action `updateBespokeVesselAction` invalidating `/admin/vessels` and `/bespoke`. |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | Appends `"Bejana Bespoke"` (`/admin/vessels`) fifth navigation tab. |
| `src/components/admin/vessels/BespokeVesselManager.tsx` | Create | Fixed 2-card console with 1-click Ready/Sedang Habis toggle + EDP/Extrait price saves. |
| `src/app/admin/vessels/page.tsx` | Create | Server route `/admin/vessels` passing initial vessels to `BespokeVesselManager`. |
| `src/app/bespoke/page.tsx` | Modify | Fetches `getAllBespokeVessels()` alongside `getAllNotesWithUsage()` via `Promise.all`. |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | Uses `createInitialBespokeState(vessels)` and threads `vessels` into pricing and `VesselStep`. |
| `src/components/bespoke/VesselStep.tsx` | Modify | Renders dynamic prices, disabled `"Sedang Habis"` cards, and all-out-of-stock WA inquiry CTA. |

---

## 2. Explicit "Do Not Touch" List

1. **`src/lib/bottle-geometry.ts`:** `getBottleGeometry(is50ml)` SVG proportions are strictly calibrated for `30` and `50` ml silhouettes—never modify geometry constants or introduce arbitrary ml sizes here.
2. **`src/components/bespoke/LiveBottleMockup.tsx` & `BottleLabel.tsx`:** Visual SVG rendering already adapts cleanly from `formula.vesselSize`.
3. **`src/lib/whatsapp.ts`:** `generateBespokeInquiryUrl(config, payload)` already supports `payload.occasion`; reuse it directly for restock inquiries without altering WhatsApp formatting contracts.
4. **`src/components/bespoke/PyramidStep.tsx`, `HarmonizationStep.tsx`, `InscriptionStep.tsx`, `ReviewStep.tsx`:** Keep untouched; base pricing automatically propagates through `calculateBespokePrice`.
5. **`src/lib/notes-data.ts` & `/admin/notes`:** Note stock/readiness stays untouched and decoupled from vessel readiness.

---

## 3. Exact Change Instructions (Steps 1–5 of 10)

### Step 1: Create `supabase/migrations/20261125000002_create_bespoke_vessels.sql` & Update `supabase/seed.sql`

Create `supabase/migrations/20261125000002_create_bespoke_vessels.sql`:
```sql
-- Dedicated Bespoke Glass Vessel Availability & Base Pricing (ADR-0029)
BEGIN;

CREATE TABLE IF NOT EXISTS public.bespoke_vessels (
  size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50)),
  label TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  price_edp INT NOT NULL CHECK (price_edp >= 0),
  price_extrait INT NOT NULL CHECK (price_extrait >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_bespoke_vessels_updated_at ON public.bespoke_vessels;
CREATE TRIGGER trg_bespoke_vessels_updated_at
  BEFORE UPDATE ON public.bespoke_vessels
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.bespoke_vessels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Public can read bespoke_vessels"
  ON public.bespoke_vessels FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can insert bespoke_vessels"
  ON public.bespoke_vessels FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins can update bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can update bespoke_vessels"
  ON public.bespoke_vessels FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

INSERT INTO public.bespoke_vessels (size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (size_ml) DO NOTHING;

COMMIT;
```

Append to the end of `supabase/seed.sql`:
```sql
-- 6. Seed Default Bespoke Vessels
INSERT INTO public.bespoke_vessels (size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (size_ml) DO NOTHING;
```

---

### Step 2: Create `src/types/bespoke-vessels.ts` & Re-export in `src/types/index.ts`

Create `src/types/bespoke-vessels.ts`:
```typescript
import type { BespokeVesselSize } from './index.ts';

export interface BespokeVesselConfig {
  sizeMl: BespokeVesselSize;
  label: string;
  subtitle: string;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  updatedAt?: string;
}

export interface BespokeVesselUpdateInput {
  sizeMl: BespokeVesselSize;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
}
```

**Current `src/types/index.ts` (line 242):**
```typescript
export type { RecipientDetails, RecipientValidationErrors, RecipientValidationResult } from './checkout.ts';
```

**Append line 243:**
```typescript
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
```

---

### Step 3: Create `src/lib/bespoke-vessels.ts`

Create `src/lib/bespoke-vessels.ts` following `src/lib/categories.ts` dual-persistence conventions (`isSupabaseConfigured` check before dynamic `await import('./supabase/server.ts')`, updating Supabase first so errors never corrupt `memoryVesselStore`):
```typescript
import type {
  BespokeVesselConfig,
  BespokeVesselSize,
  BespokeVesselUpdateInput,
} from '../types/index.ts';

interface RawVesselRow {
  size_ml: number;
  label: string;
  subtitle: string;
  is_available: boolean;
  price_edp: number;
  price_extrait: number;
  updated_at?: string;
}

export const DEFAULT_BESPOKE_VESSELS: BespokeVesselConfig[] = [
  {
    sizeMl: 30,
    label: '30ml',
    subtitle: 'Travel Flacon',
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
  },
  {
    sizeMl: 50,
    label: '50ml',
    subtitle: 'Standard Atelier',
    isAvailable: true,
    priceEdp: 319000,
    priceExtrait: 369000,
  },
];

function cloneDefaultVessels(): BespokeVesselConfig[] {
  return DEFAULT_BESPOKE_VESSELS.map((v) => ({ ...v }));
}

export let memoryVesselStore: BespokeVesselConfig[] = cloneDefaultVessels();

export function resetMemoryVessels(): void {
  memoryVesselStore = cloneDefaultVessels();
}

export function normalizeVesselInput(input: BespokeVesselUpdateInput):
  | { valid: true; sizeMl: BespokeVesselSize; isAvailable: boolean; priceEdp: number; priceExtrait: number }
  | { valid: false; error: string } {
  if (input.sizeMl !== 30 && input.sizeMl !== 50) {
    return { valid: false, error: 'Ukuran bejana harus 30ml atau 50ml.' };
  }
  const priceEdp = Number(input.priceEdp);
  const priceExtrait = Number(input.priceExtrait);
  if (!Number.isFinite(priceEdp) || priceEdp < 0 || !Number.isFinite(priceExtrait) || priceExtrait < 0) {
    return { valid: false, error: 'Harga bejana tidak boleh negatif atau tidak valid.' };
  }
  return {
    valid: true,
    sizeMl: input.sizeMl,
    isAvailable: Boolean(input.isAvailable),
    priceEdp: Math.round(priceEdp),
    priceExtrait: Math.round(priceExtrait),
  };
}

export function resolveInitialVesselSize(vessels: BespokeVesselConfig[]): BespokeVesselSize {
  const v50 = vessels.find((v) => v.sizeMl === 50 && v.isAvailable);
  if (v50) return 50;
  const v30 = vessels.find((v) => v.sizeMl === 30 && v.isAvailable);
  if (v30) return 30;
  return 50;
}

export function hasAvailableVessel(vessels: BespokeVesselConfig[]): boolean {
  return vessels.some((v) => v.isAvailable);
}

function mapRowToVessel(row: RawVesselRow): BespokeVesselConfig {
  const sizeMl: BespokeVesselSize = row.size_ml === 30 ? 30 : 50;
  const fallback = DEFAULT_BESPOKE_VESSELS.find((d) => d.sizeMl === sizeMl) ?? DEFAULT_BESPOKE_VESSELS[1];
  return {
    sizeMl,
    label: row.label || fallback.label,
    subtitle: row.subtitle || fallback.subtitle,
    isAvailable: row.is_available !== false,
    priceEdp: Number.isFinite(row.price_edp) ? row.price_edp : fallback.priceEdp,
    priceExtrait: Number.isFinite(row.price_extrait) ? row.price_extrait : fallback.priceExtrait,
    updatedAt: row.updated_at,
  };
}

export async function getAllBespokeVessels(): Promise<BespokeVesselConfig[]> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('bespoke_vessels')
        .select('*')
        .order('size_ml', { ascending: true });
      if (!error && data && data.length > 0) {
        return (data as RawVesselRow[]).map(mapRowToVessel);
      }
    } catch {
      // Fall through to memory fallback
    }
  }
  return memoryVesselStore.map((v) => ({ ...v })).sort((a, b) => a.sizeMl - b.sizeMl);
}

export async function updateBespokeVesselInDatabase(
  input: BespokeVesselUpdateInput
): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }> {
  const normalized = normalizeVesselInput(input);
  if (!normalized.valid) return { success: false, error: normalized.error };

  const defaults = DEFAULT_BESPOKE_VESSELS.find((d) => d.sizeMl === normalized.sizeMl)!;
  const existing = memoryVesselStore.find((v) => v.sizeMl === normalized.sizeMl) ?? defaults;

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const payload = {
        size_ml: normalized.sizeMl,
        label: existing.label,
        subtitle: existing.subtitle,
        is_available: normalized.isAvailable,
        price_edp: normalized.priceEdp,
        price_extrait: normalized.priceExtrait,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from('bespoke_vessels')
        .upsert(payload, { onConflict: 'size_ml' })
        .select('*')
        .single();
      if (error || !data) {
        return { success: false, error: error?.message || 'Gagal memperbarui bejana.' };
      }
      const mapped = mapRowToVessel(data as RawVesselRow);
      memoryVesselStore = memoryVesselStore.map((v) => (v.sizeMl === mapped.sizeMl ? mapped : v));
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database error' };
    }
  }

  const updated: BespokeVesselConfig = {
    ...existing,
    isAvailable: normalized.isAvailable,
    priceEdp: normalized.priceEdp,
    priceExtrait: normalized.priceExtrait,
    updatedAt: new Date().toISOString(),
  };
  memoryVesselStore = memoryVesselStore.map((v) => (v.sizeMl === updated.sizeMl ? updated : v));
  return { success: true, data: updated };
}
```

---

### Step 4: Extend `calculateBespokePrice()` in `src/lib/bespoke.ts`

**Current `src/lib/bespoke.ts` (lines 1–6):**
```typescript
import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  FragranceNote,
} from '../types/index.ts';
```

**Add `BespokeVesselConfig` to the import:**
```typescript
import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  BespokeVesselConfig,
  FragranceNote,
} from '../types/index.ts';
```

**Current `src/lib/bespoke.ts` (lines 165–173):**
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[]
): BespokePriceBreakdown {
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const totalPriceForBase = sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const standardBase = sizePrices.EAU_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;
```

**Replace with dynamic `vesselsCatalog` lookup (preserving `BASE_PRICES` fallback):**
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[],
  vesselsCatalog?: BespokeVesselConfig[]
): BespokePriceBreakdown {
  const matchedVessel = vesselsCatalog?.find((v) => v.sizeMl === formula.vesselSize);
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const standardBase = matchedVessel ? matchedVessel.priceEdp : sizePrices.EAU_DE_PARFUM;
  const totalPriceForBase = matchedVessel
    ? formula.concentration === 'EAU_DE_PARFUM'
      ? matchedVessel.priceEdp
      : matchedVessel.priceExtrait
    : sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;
```

---

### Step 5: Export `createInitialBespokeState` in `src/lib/bespoke-reducer.ts`

**Current `src/lib/bespoke-reducer.ts` (lines 1–9):**
```typescript
import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokeFormula,
  BespokePackaging,
  BespokeVesselSize,
} from '../types/index.ts';
import { ACCORD_PRESETS, rebalanceAccordRatios } from './bespoke.ts';
```

**Add `BespokeVesselConfig` import + `resolveInitialVesselSize` import, and append `createInitialBespokeState` after `INITIAL_FORMULA` (lines 29–40):**
```typescript
export function createInitialBespokeState(vessels?: BespokeVesselConfig[]): BespokeState {
  const vesselSize = vessels ? resolveInitialVesselSize(vessels) : INITIAL_FORMULA.vesselSize;
  return {
    step: 1,
    maxReachedStep: 1,
    formula: {
      ...INITIAL_FORMULA,
      vesselSize,
    },
  };
}
```

---

### Step 6: Create `src/actions/bespoke-vessels.ts` & Update `AdminHeaderTabs.tsx`

Create `src/actions/bespoke-vessels.ts`:
```typescript
'use server';

import { revalidatePath } from 'next/cache';
import type { BespokeVesselConfig, BespokeVesselUpdateInput } from '../types/index.ts';
import { updateBespokeVesselInDatabase } from '../lib/bespoke-vessels.ts';

export async function updateBespokeVesselAction(
  input: BespokeVesselUpdateInput
): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }> {
  try {
    const res = await updateBespokeVesselInDatabase(input);
    if (res.success) {
      revalidatePath('/admin/vessels');
      revalidatePath('/bespoke');
    }
    return res;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error';
    return { success: false, error: msg };
  }
}
```

**Current `src/components/admin/AdminHeaderTabs.tsx` (lines 10–21):**
```tsx
  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isCategories = pathname.startsWith('/admin/categories');
  const isNotes = pathname.startsWith('/admin/notes');
  const isJournal = pathname.startsWith('/admin/journal');

  const tabs = [
    { href: '/admin', label: 'Katalog Wewangian', active: isCatalog },
    { href: '/admin/categories', label: 'Kategori', active: isCategories },
    { href: '/admin/notes', label: 'Catatan Aroma', active: isNotes },
    { href: '/admin/journal', label: 'Jurnal & Esai', active: isJournal },
  ];
```

**Add fifth tab `"Bejana Bespoke"` (`/admin/vessels`):**
```tsx
  const isCatalog =
    pathname === '/admin' || pathname.startsWith('/admin/products');
  const isCategories = pathname.startsWith('/admin/categories');
  const isNotes = pathname.startsWith('/admin/notes');
  const isVessels = pathname.startsWith('/admin/vessels');
  const isJournal = pathname.startsWith('/admin/journal');

  const tabs = [
    { href: '/admin', label: 'Katalog Wewangian', active: isCatalog },
    { href: '/admin/categories', label: 'Kategori', active: isCategories },
    { href: '/admin/notes', label: 'Catatan Aroma', active: isNotes },
    { href: '/admin/vessels', label: 'Bejana Bespoke', active: isVessels },
    { href: '/admin/journal', label: 'Jurnal & Esai', active: isJournal },
  ];
```

---

### Step 7: Create `/admin/vessels` Route & `BespokeVesselManager.tsx`

Create `src/app/admin/vessels/page.tsx` mirroring `src/app/admin/notes/page.tsx`:
- Calls `const vessels = await getAllBespokeVessels();`
- Renders `<AdminHeaderTabs />`, heading (`Manajemen Bejana Bespoke`), subtitle explaining glassware availability and base atelier pricing, and `<BespokeVesselManager initialVessels={vessels} />`.

Create `src/components/admin/vessels/BespokeVesselManager.tsx` (`'use client'`, keep `< 250 LOC`):
- Maintains local `vessels` state, per-size `draftPrices: Record<30 | 50, { edp: string; extrait: string }>`, pending ID (`pendingSize`), saved confirmation ID (`savedSize`), and `errorBanner`.
- **1-Click Readiness Toggle:** Calls `updateBespokeVesselAction({ sizeMl: vessel.sizeMl, isAvailable: !vessel.isAvailable, priceEdp: vessel.priceEdp, priceExtrait: vessel.priceExtrait })`, updating UI cleanly on success + calling `router.refresh()`. Renders emerald pill (`Ready`) vs neutral/rose pill (`Sedang Habis`).
- **EDP & Extrait Inputs + `"Simpan Harga"`:** Controlled numeric inputs (`min={0}`, `step={5000}`) displaying formatted Rupiah preview (`formatRupiah`) and non-blocking hint if `Number(extrait) < Number(edp)`. Submitting calls `updateBespokeVesselAction` with current `vessel.isAvailable` and parsed integer prices.

---

### Step 8: Wire `vessels` into `/bespoke`, `BespokeCoordinator.tsx`, & `VesselStep.tsx`

**Current `src/app/bespoke/page.tsx` (lines 14–17 & 48):**
```tsx
export default async function BespokePage() {
  const allNotes = await getAllNotesWithUsage();
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);
...
        <BespokeCoordinator activeNotes={activeNotes} />
```

**Replace with parallel fetch and prop wiring:**
```tsx
export default async function BespokePage() {
  const [allNotes, vessels] = await Promise.all([
    getAllNotesWithUsage(),
    getAllBespokeVessels(),
  ]);
  const activeNotes = allNotes.filter((n) => n.isBespokeActive !== false);
...
        <BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />
```

**Current `src/components/bespoke/BespokeCoordinator.tsx` (lines 24–45 & 91–101):**
```tsx
interface BespokeCoordinatorProps {
  activeNotes: FragranceNote[];
}

export function BespokeCoordinator({ activeNotes }: BespokeCoordinatorProps) {
  const [state, dispatch] = useReducer(bespokeReducer, {
    step: 1,
    maxReachedStep: 1,
    formula: INITIAL_FORMULA,
  });
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const { recipient, setField } = useRecipientDetails();

  const pricing = calculateBespokePrice(state.formula, activeNotes);
  const whatsAppOrderUrl = generateBespokeOrderUrl(
    state.formula,
    pricing,
    DEFAULT_STORE_CONFIG,
    recipient
  );
  const whatsAppInquiryUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG);
...
              {state.step === 1 && (
                <VesselStep
                  vesselSize={state.formula.vesselSize}
                  concentration={state.formula.concentration}
                  onSelectVessel={(size) => dispatch({ type: 'SET_VESSEL', size })}
                  onSelectConcentration={(concentration) =>
                    dispatch({ type: 'SET_CONCENTRATION', concentration })
                  }
                  onNext={() => dispatch({ type: 'NEXT_STEP' })}
                />
              )}
```

**Replace with:**
- Optional `vessels?: BespokeVesselConfig[]` defaulting to `DEFAULT_BESPOKE_VESSELS`.
- Initialize reducer via `useReducer(bespokeReducer, vessels, createInitialBespokeState)`.
- Compute `const pricing = calculateBespokePrice(state.formula, activeNotes, vessels);`.
- Compute `const whatsAppRestockUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG, { occasion: 'Tanya Estimasi Restok Botol Bespoke (30ml / 50ml)' });`.
- Pass `vessels={vessels}` and `whatsAppRestockUrl={whatsAppRestockUrl}` to `<VesselStep />`.

**In `src/components/bespoke/VesselStep.tsx` (replacing static lines 8–82 & 128–137):**
- Accept `vessels: BespokeVesselConfig[]` and `whatsAppRestockUrl: string`.
- Map descriptions from `VESSEL_DESCRIPTIONS: Record<30 | 50, string>` keeping existing luxury copy (`30ml`: *"Format ringkas ideal untuk mobilitas tinggi, rotasi aroma, dan eksplorasi profil personal."*; `50ml`: *"Format definitif dengan kehadiran siluet kokoh, proporsi ideal untuk koleksi meja rias utama."*).
- Render cards via `[...vessels].sort((a, b) => a.sizeMl - b.sizeMl).map(...)`:
  - Show `formatRupiah(concentration === 'EAU_DE_PARFUM' ? vessel.priceEdp : vessel.priceExtrait)` when ready, or subtle `"Sedang Habis"` pill (`disabled={!vessel.isAvailable}`, muted opacity & cursor `not-allowed`) when out of stock.
- Check `const anyVesselReady = hasAvailableVessel(vessels);`.
  - When `!anyVesselReady`: render calm atelier restock notice, disable `"Lanjut ke Piramida Olfaktori"` (`disabled`), and show `"Tanya Estimasi Restok via WhatsApp"` `<a href={whatsAppRestockUrl} target="_blank" rel="noopener noreferrer">`.

---

### Step 9: Write Unit Tests (`tests/bespoke-vessels.test.ts` & `tests/bespoke.test.ts`)

- Create `tests/bespoke-vessels.test.ts`:
  - `getAllBespokeVessels()` returns default `30ml` (219k/249k) and `50ml` (319k/369k), both available.
  - `normalizeVesselInput()` rejects invalid sizes (`100`) and negative/NaN prices (`-5000`), accepts `0` and integer Rupiah amounts.
  - `resolveInitialVesselSize()` prefers `50` when both ready, switches to `30` when `50` is unavailable and `30` is ready, and returns `50` with `hasAvailableVessel() === false` when both are unavailable.
  - `updateBespokeVesselInDatabase()` mutates offline `memoryVesselStore` cleanly and `resetMemoryVessels()` restores defaults.
- Append test in `tests/bespoke.test.ts` verifying `calculateBespokePrice(formula, [], customVessels)` uses `customVessels` `priceEdp`/`priceExtrait` over `BASE_PRICES`.

---

### Step 10: Update Session Docs (`docs/SESSION_STATE.md` & `CHANGELOG.md`)

- Record ADR-0029 files and verification results inside `docs/SESSION_STATE.md` and `CHANGELOG.md`.

---

## 4. Numbered Execution Order

1. Create `supabase/migrations/20261125000002_create_bespoke_vessels.sql` and append seed to `supabase/seed.sql`.
2. Create `src/types/bespoke-vessels.ts` and add 1-line re-export in `src/types/index.ts`.
3. Create `src/lib/bespoke-vessels.ts`, extend `calculateBespokePrice` in `src/lib/bespoke.ts`, and export `createInitialBespokeState` in `src/lib/bespoke-reducer.ts`.
4. Add `tests/bespoke-vessels.test.ts` + update `tests/bespoke.test.ts`; run `node --experimental-strip-types --test tests/bespoke-vessels.test.ts tests/bespoke.test.ts`.
5. Create `src/actions/bespoke-vessels.ts`, add `"Bejana Bespoke"` to `src/components/admin/AdminHeaderTabs.tsx`, create `BespokeVesselManager.tsx` and `src/app/admin/vessels/page.tsx`.
6. Update `src/app/bespoke/page.tsx`, `BespokeCoordinator.tsx`, and `VesselStep.tsx`.
7. Update `docs/SESSION_STATE.md` and `CHANGELOG.md`.
8. Run final verification gates: `npm run drift:check && npm test && npm run build:check`.

---

## 5. Acceptance Criteria Checklist

- [x] `public.bespoke_vessels` enforces `size_ml IN (30, 50)`, non-negative EDP/Extrait prices, `anon` read, and `(SELECT auth.uid()) IS NOT NULL` admin writes.
- [x] Admin `/admin/vessels` allows 1-click Ready / `Sedang Habis` toggling and editing EDP/Extrait base prices without touching catalog products.
- [x] Admin mutations invoke `revalidatePath('/bespoke')` and `revalidatePath('/admin/vessels')`.
- [x] `/bespoke` auto-selects an available bottle on load, keeps out-of-stock sizes visible-but-disabled (`"Sedang Habis"`), and disables Stage 1 progression with a WhatsApp restock link when both sizes are exhausted.
- [x] All files under `src/` remain strictly `< 250 LOC`, zero emojis, and `npm run drift:check && npm test && npm run build:check` pass 100%.
