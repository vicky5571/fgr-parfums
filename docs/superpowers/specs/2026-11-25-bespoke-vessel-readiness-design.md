# Technical Specification: Bespoke Vessel Readiness & Admin Management

- **Status:** Approved
- **Date:** 2026-11-25
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0029: Bespoke Vessel Readiness & Admin Management](../../adr/0029-bespoke-vessel-readiness-and-admin-management.md)

---

## 1. Executive Summary

This specification replaces hardcoded `/bespoke` flacon pricing and implicit infinite bottle readiness (`30ml` and `50ml`) with an operator-managed persistence layer (`public.bespoke_vessels`) and dedicated Admin Console tab (`/admin/vessels`):

1. **Binary Readiness Control (`isAvailable: boolean`):** Operators toggle `30ml` (`Travel Flacon`) and `50ml` (`Standard Atelier`) between **Ready** and **Sedang Habis** in 1 click without touching retail product inventory or deploying code.
2. **Dynamic Base Pricing (`priceEdp`, `priceExtrait`):** Operators configure Rupiah base prices (`INT >= 0`) per vessel size and concentration from `/admin/vessels`, backed by `BASE_PRICES` fallback when `vesselsCatalog` is omitted in standalone unit tests.
3. **Storefront Continuity & Out-of-Stock Guards (`/bespoke`):**
   - Keeps both `30ml` and `50ml` flacon cards visible, disabling unavailable sizes with a `"Sedang Habis"` badge.
   - Auto-selects the first available vessel on page load (`50ml` preferred, `30ml` fallback).
   - Disables advancing past Stage 1 and surfaces a `"Tanya Estimasi Restok via WhatsApp"` CTA whenever both bottle sizes are exhausted.

---

## 2. Database Schema, RLS & Seed (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`)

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

**Schema Guardrails:**
- Primary key `size_ml SMALLINT CHECK (size_ml IN (30, 50))` aligns strictly with `BespokeVesselSize` and SVG calibrations in `getBottleGeometry(is50ml)` (`src/lib/bottle-geometry.ts`).
- Admin DELETE policy is intentionally omitted so curated glass formats cannot be accidentally erased; availability is strictly managed via `is_available`.
- `supabase/seed.sql` may mirror the same idempotent `ON CONFLICT (size_ml) DO NOTHING` seed for local CLI resets.
- Optional reuse of existing `public.update_updated_at_column()` trigger keeps `updated_at` synchronized automatically on PostgreSQL updates.

---

## 3. SSOT Contracts & Pure Logic (`src/types/`, `src/lib/`)

### 3.1 Domain Types (`src/types/bespoke-vessels.ts` + `src/types/index.ts`)
Keep `src/types/index.ts` strictly `< 250 LOC` (currently 242 LOC) by placing vessel models in `src/types/bespoke-vessels.ts` and re-exporting from `src/types/index.ts`:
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
And in `src/types/index.ts`:
```typescript
export type { BespokeVesselConfig, BespokeVesselUpdateInput } from './bespoke-vessels.ts';
```

### 3.2 Pure Vessel Utilities & Persistence (`src/lib/bespoke-vessels.ts`)
- **`DEFAULT_BESPOKE_VESSELS: BespokeVesselConfig[]`:**
  - `{ sizeMl: 30, label: '30ml', subtitle: 'Travel Flacon', isAvailable: true, priceEdp: 219000, priceExtrait: 249000 }`
  - `{ sizeMl: 50, label: '50ml', subtitle: 'Standard Atelier', isAvailable: true, priceEdp: 319000, priceExtrait: 369000 }`
- **`normalizeVesselInput(input: BespokeVesselUpdateInput):` Pure Validator**
  - Rejects `sizeMl !== 30 && sizeMl !== 50` with `{ valid: false, error: 'Ukuran bejana harus 30ml atau 50ml.' }`.
  - Coerces numeric Rupiah prices with `Math.round(Number(...))`; rejects non-finite or `< 0` values with `{ valid: false, error: 'Harga bejana tidak boleh negatif atau tidak valid.' }`.
  - Coerces `isAvailable` strictly via `Boolean(input.isAvailable)`.
- **`resolveInitialVesselSize(vessels: BespokeVesselConfig[]): BespokeVesselSize`:**
  - Checks if `50ml` exists and `isAvailable === true` $\rightarrow$ returns `50`.
  - Otherwise checks if `30ml` exists and `isAvailable === true` $\rightarrow$ returns `30`.
  - When neither is available (all-out-of-stock state) $\rightarrow$ returns `50` as inert state anchor while UI disables progression.
- **`hasAvailableVessel(vessels: BespokeVesselConfig[]): boolean`:**
  - Returns `vessels.some((v) => v.isAvailable)`.
- **`getAllBespokeVessels(): Promise<BespokeVesselConfig[]>`:**
  - Queries Supabase `bespoke_vessels` ordered ascending by `size_ml` when env vars exist.
  - On Supabase error or empty table (`data.length === 0`), returns deep copy of `memoryVesselStore` (initialized from `DEFAULT_BESPOKE_VESSELS`) so SSR never crashes.
- **`updateBespokeVesselInDatabase(input: BespokeVesselUpdateInput)`:**
  - Validates via `normalizeVesselInput()`, updates `memoryVesselStore` immediately, and if Supabase is configured runs `upsert` (`onConflict: 'size_ml'`) preserving existing `label` & `subtitle`.

### 3.3 Pricing Contract Extension (`src/lib/bespoke.ts`)
```typescript
export function calculateBespokePrice(
  formula: BespokeFormula,
  notesCatalog?: FragranceNote[],
  vesselsCatalog?: BespokeVesselConfig[]
): BespokePriceBreakdown;
```
- When `vesselsCatalog` is supplied and contains a vessel matching `formula.vesselSize`, read `standardBase = matchedVessel.priceEdp` and `totalPriceForBase = formula.concentration === 'EAU_DE_PARFUM' ? matchedVessel.priceEdp : matchedVessel.priceExtrait`.
- Otherwise, fall back cleanly to `BASE_PRICES[formula.vesselSize] || BASE_PRICES[50]` so standalone unit tests omitting `vesselsCatalog` continue passing unchanged.

### 3.4 Reducer Initialization (`src/lib/bespoke-reducer.ts`)
- Export helper `createInitialBespokeState(vessels?: BespokeVesselConfig[]): BespokeState`:
  ```typescript
  export function createInitialBespokeState(vessels?: BespokeVesselConfig[]): BespokeState {
    const vesselSize = vessels ? resolveInitialVesselSize(vessels) : INITIAL_FORMULA.vesselSize;
    return {
      step: 1,
      maxReachedStep: 1,
      formula: { ...INITIAL_FORMULA, vesselSize },
    };
  }
  ```

---

## 4. State Machine, Server Actions & Cache Contracts

### 4.1 Stage 1 Progression Guard
| State (`vessels`) | Initial `formula.vesselSize` | Card Click Behavior | `"Lanjut ke Piramida Olfaktori"` |
| :--- | :--- | :--- | :--- |
| `50ml Ready, 30ml Ready` | `50` | Both selectable | Enabled |
| `50ml Habis, 30ml Ready` | `30` | `50ml` disabled (`Sedang Habis`); `30ml` selectable | Enabled |
| `50ml Ready, 30ml Habis` | `50` | `30ml` disabled (`Sedang Habis`); `50ml` selectable | Enabled |
| `50ml Habis, 30ml Habis` | `50` (inert) | Both disabled (`Sedang Habis`) | **Disabled** + restock CTA |

### 4.2 Server Actions (`src/actions/bespoke-vessels.ts`)
- `updateBespokeVesselAction(input: BespokeVesselUpdateInput): Promise<{ success: boolean; data?: BespokeVesselConfig; error?: string }>`
- Calls `updateBespokeVesselInDatabase(input)`.
- On success, executes:
  ```typescript
  revalidatePath('/admin/vessels');
  revalidatePath('/bespoke');
  ```
- Returns `{ success: false, error }` cleanly without throwing raw exceptions to client components.

### 4.3 WhatsApp Inquiry Payload (`src/lib/whatsapp.ts` & `src/types/index.ts`)
- Reuse existing `generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG, { occasion: 'Tanya Estimasi Restok Botol Bespoke (30ml / 50ml)' })` — zero interface churn required in `src/types/index.ts` or `src/lib/whatsapp.ts`.

---

## 5. UI Component & Routing Contracts

### 5.1 Admin Navigation (`src/components/admin/AdminHeaderTabs.tsx`)
- Append fifth tab entry:
  ```typescript
  const isVessels = pathname.startsWith('/admin/vessels');
  // ...
  { href: '/admin/vessels', label: 'Bejana Bespoke', active: isVessels },
  ```

### 5.2 Admin Page & Client Console (`src/app/admin/vessels/page.tsx` + `src/components/admin/vessels/BespokeVesselManager.tsx`)
- Server page awaits `getAllBespokeVessels()` and renders `<AdminHeaderTabs />` + `<BespokeVesselManager initialVessels={vessels} />`.
- **Layout:** Two curated cards (`30ml Travel Flacon` and `50ml Standard Atelier`), zero Add/Delete buttons:
  - **1-Click Status Toggle Button:** Displays `Ready` (emerald pill) or `Sedang Habis` (rose/amber pill). Clicking calls `updateBespokeVesselAction` immediately with the current row's persisted EDP/Extrait prices and flipped `isAvailable` flag, disabling the toggle while pending and reverting cleanly on failure with inline error banner.
  - **EDP & Extrait Rupiah Inputs + `"Simpan Harga"` Button:** Controlled numeric inputs (`min={0}`, `step={5000}`). If `Number(priceExtrait) < Number(priceEdp)`, display a subtle non-blocking inline warning (`"Harga Extrait biasanya >= EDP"`). Clicking `"Simpan Harga"` calls `updateBespokeVesselAction` with current `isAvailable` + new prices, showing transient `"Tersimpan"` confirmation.

### 5.3 Storefront `/bespoke` (`src/app/bespoke/page.tsx`, `BespokeCoordinator.tsx`, `VesselStep.tsx`)
- `BespokePage` loads `Promise.all([getAllNotesWithUsage(), getAllBespokeVessels()])` and passes `vessels` prop to `<BespokeCoordinator activeNotes={activeNotes} vessels={vessels} />` (optional `vessels?: BespokeVesselConfig[]` fallback to `DEFAULT_BESPOKE_VESSELS` inside coordinator for unit/story resilience).
- `BespokeCoordinator` initializes `useReducer(bespokeReducer, vessels, createInitialBespokeState)` and passes `vessels` into both `calculateBespokePrice(state.formula, activeNotes, vessels)` and `<VesselStep />`.
- `VesselStep.tsx` renders dynamically from sorted `vessels` (`30ml`, `50ml`):
  - Price display reads `concentration === 'EAU_DE_PARFUM' ? vessel.priceEdp : vessel.priceExtrait`.
  - When `!vessel.isAvailable`: `<button disabled aria-disabled="true">` with muted border/opacity and `"Sedang Habis"` status pill (`bg-neutral-800 text-neutral-400 border-neutral-700`).
  - When `!hasAvailableVessel(vessels)`: render clear restock banner explaining empty glassware inventory, disable `"Lanjut ke Piramida Olfaktori"`, and show direct WhatsApp inquiry anchor `"Tanya Estimasi Restok via WhatsApp"` using `whatsAppRestockUrl`.

---

## 6. Failure & Recovery Modes

| Scenario / Failure Mode | Exact System Behavior |
| :--- | :--- |
| Both `30ml` and `50ml` marked `"Sedang Habis"` | `/bespoke` blocks Stage 1 progression (`disabled` primary CTA), explains glassware restock, and provides 1-click WhatsApp restock inquiry link. |
| `50ml` marked `"Sedang Habis"` while `30ml` is `Ready` | `createInitialBespokeState(vessels)` automatically starts `formula.vesselSize` at `30`, preventing customer from landing on a disabled default bottle. |
| Customer opens `/bespoke` while `50ml` is ready, then Admin turns `50ml` off before checkout | Revalidated static HTML serves updated readiness on reload; ongoing Stage 1 guard prevents advancing once state reflects out-of-stock, and CS confirms inventory on WhatsApp submission. |
| Admin submits negative or NaN Rupiah price | `normalizeVesselInput()` rejects synchronously before DB write (`{ success: false, error }`); UI retains form input and shows inline validation error. |
| Admin toggles status while unauthenticated or DB error | Supabase RLS/network returns error before `memoryVesselStore` mutates; UI reverts optimistic visual state (if any) and alerts operator. |
| Fresh DB before migration applied or offline local dev | `getAllBespokeVessels()` catches missing table / connection failure cleanly and returns deep-cloned `DEFAULT_BESPOKE_VESSELS` (`30ml`: 219k/249k, `50ml`: 319k/369k). |

---

## 7. Strangler File Budget (`< 250 LOC`) & Acceptance Criteria

| File | Current LOC | Planned Change | Est. Final LOC |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261125000002_create_bespoke_vessels.sql` | *New* | `bespoke_vessels` DDL, RLS, idempotent 30ml/50ml seed | ~45 LOC |
| `supabase/seed.sql` | Existing | Mirror idempotent 30ml/50ml vessel seed | +6 LOC |
| `src/types/bespoke-vessels.ts` | *New* | `BespokeVesselConfig` & `BespokeVesselUpdateInput` SSOT | ~20 LOC |
| `src/types/index.ts` | 242 LOC | 1-line re-export from `./bespoke-vessels.ts` | 243 LOC |
| `src/lib/bespoke-vessels.ts` | *New* | Dual Supabase/memory store, `normalizeVesselInput`, `resolveInitialVesselSize` | ~140 LOC |
| `src/lib/bespoke.ts` | 224 LOC | Optional `vesselsCatalog` param in `calculateBespokePrice` | ~234 LOC |
| `src/lib/bespoke-reducer.ts` | 90 LOC | `createInitialBespokeState(vessels?)` helper | ~100 LOC |
| `src/actions/bespoke-vessels.ts` | *New* | `updateBespokeVesselAction` + `/bespoke` & `/admin/vessels` revalidation | ~30 LOC |
| `src/components/admin/AdminHeaderTabs.tsx` | 40 LOC | Add 5th tab `"Bejana Bespoke"` (`/admin/vessels`) | ~44 LOC |
| `src/components/admin/vessels/BespokeVesselManager.tsx` | *New* | 2-card Admin toggle + EDP/Extrait price editor | ~175 LOC |
| `src/app/admin/vessels/page.tsx` | *New* | Server route `/admin/vessels` | ~30 LOC |
| `src/app/bespoke/page.tsx` | 58 LOC | Fetch `getAllBespokeVessels()` alongside notes | ~62 LOC |
| `src/components/bespoke/BespokeCoordinator.tsx` | 165 LOC | Pass `vessels` to initializer, pricing, and `VesselStep` | ~180 LOC |
| `src/components/bespoke/VesselStep.tsx` | 140 LOC | Render dynamic vessels, `"Sedang Habis"` state, all-out-of-stock guard | ~165 LOC |
| `tests/bespoke-vessels.test.ts` | *New* | Unit tests for normalization, fallback, initial selection, readiness & pricing | ~120 LOC |

### Acceptance Criteria
- [x] `bespoke_vessels` SQL migration enforces `size_ml IN (30, 50)`, non-negative EDP/Extrait prices, `anon` read, and `(SELECT auth.uid()) IS NOT NULL` admin insert/update.
- [x] Admin can toggle `30ml` / `50ml` Ready vs `Sedang Habis` in 1 click and update EDP/Extrait Rupiah base prices at `/admin/vessels`.
- [x] Saving vessel state/price in `/admin/vessels` calls `revalidatePath('/bespoke')`, immediately reflected on `/bespoke`.
- [x] `/bespoke` keeps out-of-stock flacon cards visible-but-disabled (`"Sedang Habis"`), auto-selects the available flacon on load, and disables Stage 1 progression + shows WhatsApp restock link when both sizes are unavailable.
- [x] `npm run drift:check`, `npm test`, and `npm run build:check` pass with 0 errors and every `src/` file `< 250 LOC`.
