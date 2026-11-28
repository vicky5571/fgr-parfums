# Technical Specification: Numeric Bespoke Vessel Slot ID & Editable Integer `size_ml`

- **Status:** Implemented
- **Date:** 2026-11-29
- **Author:** Antigravity AI
- **Related ADR:** [ADR-0040: Numeric Bespoke Vessel Slot ID & Editable Integer `size_ml`](../../adr/0040-bespoke-vessel-slot-id-and-editable-size-ml.md)
- **Extends / Supersedes in Part:** [ADR-0029](./2026-11-25-bespoke-vessel-readiness-design.md), [ADR-0039](./2026-11-28-bespoke-vessel-rename-modal-design.md)

---

## 1. Executive Summary

Promote an immutable numeric slot primary key (`id: 1 | 2`) on `public.bespoke_vessels` so store admins on `/admin/vessels` can edit the actual integer bottle volume (`Ukuran Botol (ml)`) alongside `"Nama / Subjudul Bejana"` without corrupting database constraints, bottle SVG silhouettes, or open `/bespoke` sessions:

1. **PostgreSQL Slot ID Migration (`public.bespoke_vessels`):** Converts table PK to `id SMALLINT PRIMARY KEY CHECK (id IN (1, 2))` (`1` = compact flacon slot, `2` = standard atelier flacon slot), transforms `size_ml` into an editable `SMALLINT UNIQUE NOT NULL CHECK (size_ml >= 5 AND size_ml <= 500)`, preserves live row prices/subtitles/availability, and aligns `supabase/seed.sql`.
2. **SSOT & Persistence Re-Keying:** Introduces `BespokeVesselId = 1 | 2`, adds integer range (`5..500`) + duplicate-size guards, auto-derives `label = "${sizeMl}ml"`, keys admin state and upserts on `id` (`onConflict: 'id'`), and resolves compact vs. standard SVG silhouettes via slot `id`.
3. **Zero Stale `30ml`/`50ml` UI Copy:** Updates `VesselRenameModal.tsx`, `BespokeVesselManager.tsx`, `VesselStep.tsx`, `LiveBottleMockup.tsx`, `ReviewStep.tsx`, and `BespokeCoordinator.tsx` so custom volumes (e.g., `35ml`, `60ml`) propagate uniformly across Admin, live SVG caption, formula summary badge, itemized price breakdown, restock prompts, and WhatsApp order payloads.

---

## 2. Architecture, Schema & Pure Logic Contracts

### 2.1 Database Migration (`supabase/migrations/20261129000001_add_bespoke_vessel_slot_id.sql`) & Seed

1. Add nullable `id SMALLINT` column if absent on `public.bespoke_vessels`.
2. Backfill existing rows cleanly without losing prices/names:
   - Row with `size_ml = 30` (or smallest existing `size_ml`) maps to `id = 1`; row with `size_ml = 50` (or second row) maps to `id = 2`.
3. Wrap constraint migration idempotently inside `DO $$ ... END $$;`:
   - Drop legacy primary key on `size_ml` (`bespoke_vessels_pkey`) if PK is currently on `size_ml`.
   - Drop legacy `CHECK (size_ml IN (30, 50))` constraint dynamically via `pg_constraint` inspection.
   - Set `id` `NOT NULL`, apply `CHECK (id IN (1, 2))` and `PRIMARY KEY (id)`.
   - Apply `UNIQUE (size_ml)` and `CHECK (size_ml >= 5 AND size_ml <= 500)`.
4. Preserve RLS policies (`Public can read bespoke_vessels`, `Admins can insert bespoke_vessels`, `Admins can update bespoke_vessels`) and `trg_bespoke_vessels_updated_at`.
5. Update `supabase/seed.sql` to `INSERT INTO public.bespoke_vessels (id, size_ml, label, subtitle, is_available, price_edp, price_extrait) VALUES (1, 30, ...), (2, 50, ...) ON CONFLICT (id) DO NOTHING`.

### 2.2 SSOT Domain Contracts (`src/types/bespoke-vessels.ts` & `src/types/index.ts`)

```typescript
// src/types/index.ts
export type BespokeVesselId = 1 | 2;
export type BespokeVesselSize = number; // Whole integer volume in ml (5..500)

export interface BespokeFormula {
  vesselId?: BespokeVesselId;
  vesselSize: BespokeVesselSize;
  // ...remaining formula fields unchanged
}

// src/types/bespoke-vessels.ts
export interface BespokeVesselConfig {
  id: BespokeVesselId;
  sizeMl: BespokeVesselSize;
  label: string;
  subtitle: string;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  updatedAt?: string;
}

export interface BespokeVesselUpdateInput {
  id: BespokeVesselId;
  sizeMl?: number;
  isAvailable: boolean;
  priceEdp: number;
  priceExtrait: number;
  label?: string;
  subtitle?: string;
}
```

*(Type size impact: stays cleanly well under `250` LOC on both `src/types/index.ts` and `src/types/bespoke-vessels.ts`.)*

### 2.3 Validation, Uniqueness & Persistence (`bespoke-vessel-utils.ts`, `bespoke-vessels.ts`)

- `DEFAULT_BESPOKE_VESSELS` contains `{ id: 1, sizeMl: 30, label: '30ml', subtitle: 'Travel Flacon', ... }` and `{ id: 2, sizeMl: 50, label: '50ml', subtitle: 'Standard Atelier', ... }`.
- **`normalizeVesselInput(input)` Rules:**
  - `input.id` MUST be `1` or `2`; otherwise `{ valid: false, error: 'Slot bejana tidak valid (harus 1 atau 2).' }`.
  - `priceEdp` / `priceExtrait` must be finite numbers `>= 0`.
  - When `input.sizeMl !== undefined`: must satisfy `Number.isInteger(sizeMl) && sizeMl >= 5 && sizeMl <= 500`; otherwise `{ valid: false, error: 'Ukuran botol harus bilangan bulat antara 5 ml hingga 500 ml.' }`.
  - Auto-sync rule: when normalized `sizeMl` is provided and `input.label === undefined`, `label` derives cleanly as `` `${sizeMl}ml` `` (or if `input.label` is explicitly supplied alongside, validate `1..30` trimmed chars).
  - When `input.subtitle !== undefined`: validate `1..60` trimmed chars.
- **`updateBespokeVesselInDatabase(input)` State & Uniqueness Guards:**
  - Look up target row by `normalized.id` (`memoryVesselStore` or Supabase `bespoke_vessels` ordered by `id`).
  - Resolve `nextSizeMl = normalized.sizeMl ?? existing.sizeMl`, `nextLabel = normalized.label ?? (normalized.sizeMl !== undefined ? `${normalized.sizeMl}ml` : existing.label)`, `nextSubtitle = normalized.subtitle ?? existing.subtitle`.
  - Check sibling conflict BEFORE mutation: if another vessel (`v.id !== normalized.id`) already has `v.sizeMl === nextSizeMl`, return `{ success: false, error: \`Ukuran botol \${nextSizeMl}ml sudah digunakan oleh bejana lain.\` }`.
  - Supabase path queries existing rows (`SELECT id, size_ml ...`) or handles Postgres `23505` unique violation gracefully with the same Indonesian error, then `upsert(..., { onConflict: 'id' })` returning the mapped row.
  - Omitting `sizeMl` / `label` / `subtitle` during availability toggle or `"Simpan Harga"` updates preserves existing bottle size, label, and subtitle cleanly.

### 2.4 Pricing, Reducer & Initial Selection (`bespoke.ts`, `bespoke-reducer.ts`, `bespoke-vessel-utils.ts`)

- `resolveInitialVessel(vessels)`: prefers slot `2` if `isAvailable`, otherwise slot `1` if `isAvailable`, else fallback slot `2`. `resolveInitialVesselSize(vessels)` returns `resolveInitialVessel(vessels).sizeMl`.
- `createInitialBespokeState(vessels?)` initializes both `formula.vesselId` (`resolveInitialVessel(vessels).id`) and `formula.vesselSize` (`resolveInitialVessel(vessels).sizeMl`).
- `BespokeAction` `'SET_VESSEL'` carries `{ type: 'SET_VESSEL'; size: BespokeVesselSize; vesselId?: BespokeVesselId }`.
- `calculateBespokePrice(formula, notesCatalog?, vesselsCatalog?)` matches vessel by `formula.vesselId !== undefined ? v.id === formula.vesselId : v.sizeMl === formula.vesselSize`, falling back cleanly to `BASE_PRICES[formula.vesselSize] || BASE_PRICES[50]` when `vesselsCatalog` is omitted.

---

## 3. UI & Storefront Synchronization Contracts

### 3.1 Admin Modal & Card Manager (`VesselRenameModal.tsx`, `BespokeVesselManager.tsx`)

1. **`BespokeVesselManager.tsx`:**
   - Sorts rendered cards strictly by `a.id - b.id`, keys `draftPrices`, `pendingId`, `savedId`, and React `key={vessel.id}` by numeric slot ID.
   - `"Simpan Harga"` and `"Ready" / "Sedang Habis"` toggle send `{ id: vessel.id, isAvailable, priceEdp, priceExtrait }` without mutating `sizeMl` / `label` / `subtitle`.
   - Pencil button `aria-label`: `` `Ubah ukuran dan nama bejana ${vessel.label}` ``.
2. **`VesselRenameModal.tsx`:**
   - Modal header badge displays `` `Slot Flacon #${vessel.id} &bull; Saat Ini ${vessel.sizeMl}ml` ``, heading `"Ubah Ukuran & Nama Bejana"`.
   - Input 1: `Ukuran Botol (ml) *` (`id="vessel-size-ml"`, `type="number"`, `min={5}`, `max={500}`, `step={1}`, whole integer validation in JS before submit).
   - Input 2: `Nama / Subjudul Bejana *` (`id="vessel-subtitle"`, `type="text"`, `maxLength={60}`).
   - Live Preview renders `` `${previewSize}ml ${subtitle.trim() || '...'}` `` (matching what `/bespoke` will render).
   - Submit sends `{ id: vessel.id, sizeMl: parsedSize, label: `${parsedSize}ml`, subtitle: trimmedSubtitle, isAvailable: vessel.isAvailable, priceEdp: vessel.priceEdp, priceExtrait: vessel.priceExtrait }`, closes modal cleanly on `success`, and revalidates `/admin/vessels` & `/bespoke`.

### 3.2 Storefront `/bespoke` & WhatsApp Serialization

- **`VesselStep.tsx`:**
  - Keys `VESSEL_DESCRIPTIONS: Record<BespokeVesselId, string>` by `1` (compact format copy) and `2` (standard atelier copy).
  - Determines card selection using `(v) => (vesselId ? v.id === vesselId : v.sizeMl === vesselSize)`.
  - Calls `onSelectVessel(vessel.sizeMl, vessel.id)` when clicked.
  - All-out-of-stock notice renders dynamic list of configured vessel labels (e.g., `` `${sortedVessels.map((v) => v.label).join(' & ')}` ``) instead of hardcoded `30ml & 50ml`.
- **`LiveBottleMockup.tsx`:**
  - Accepts optional `isLargeBottle?: boolean` and `vesselLabel?: string`.
  - Geometry resolves `const isLarge = isLargeBottle ?? (formula.vesselId !== undefined ? formula.vesselId === 2 : formula.vesselSize >= 50);` so slot `2` always draws the standard atelier silhouette even if resized to `60ml` or `100ml`.
  - Caption pill & `aria-label` display `vesselLabel?.trim() || `${formula.vesselSize}ml``.
- **`ReviewStep.tsx` & `BespokeCoordinator.tsx` & `whatsapp.ts`:**
  - `BespokeCoordinator` resolves active vessel by `vesselId` (fallback `vesselSize`), derives `selectedVesselLabel = match?.label || `${state.formula.vesselSize}ml``, `selectedVesselDisplayName = match ? formatVesselDisplayName(match) : selectedVesselLabel`, and `isLargeBottle = match ? match.id === 2 : state.formula.vesselSize >= 50`.
  - Restock WhatsApp prompt passes dynamic labels (`vessels.map((v) => v.label).join(' / ')`).
  - `ReviewStep.tsx` renders `{vesselLabel || `${formula.vesselSize}ml`} | {concLabel}` inside the Stage 4 summary header badge alongside `{vesselDisplayName || ...}` under itemized pricing.

---

## 4. Failure & Edge-Case Matrix

| Scenario | Guard & User-Visible Behavior |
| :--- | :--- |
| Decimal (`35.5`), zero (`0`), negative, or `> 500` in `"Ukuran Botol (ml)"` | Modal JS check + `normalizeVesselInput()` block submit and show inline error (`"Ukuran botol harus bilangan bulat antara 5 ml hingga 500 ml."`). |
| Entering a `sizeMl` already held by the sibling slot | `updateBespokeVesselInDatabase()` (plus Postgres `UNIQUE (size_ml)` error `23505` handler) returns inline error (`"Ukuran botol 50ml sudah digunakan oleh bejana lain."`) while keeping modal open. |
| Operator clicks `"Simpan Harga"` or `"Ready / Sedang Habis"` toggle after resizing `1 -> 35ml` | Action sends `id: 1` without overriding `sizeMl`/`label`/`subtitle`; `35ml` remains intact. |
| All source files modularized strictly `< 250 LOC` | Checked after final edit via `npm run drift:check`. |

---

## 5. Non-Goals

- Supporting `> 2` curated bespoke bottle slots or deleting slots `1` / `2`.
- Modifying retail catalog `public.product_variants` or adding per-ml dynamic SVG scaling factors.
- Swapping two vessel slots' sizes in a single atomic transaction (operator assigns a spare integer to one slot first, then updates the second).

---

## 6. Acceptance Criteria Checklist

- [ ] SQL migration `20261129000001_add_bespoke_vessel_slot_id.sql` converts `public.bespoke_vessels` cleanly (`id PRIMARY KEY`, `size_ml UNIQUE CHECK (5..500)`) preserving existing row prices and subtitles *(authored in migration file; awaiting execution on remote Supabase database)*.
- [x] Editing `"Ukuran Botol (ml)"` (`30 -> 35`) on `/admin/vessels` persists `size_ml = 35` & `label = "35ml"` in DB/memory store and blocks duplicate numbers cleanly *(implemented in `VesselRenameModal.tsx` & `bespoke-vessels.ts`; verified by unit tests in `tests/bespoke-vessels.test.ts`)*.
- [x] All `/bespoke` surfaces (`VesselStep` card & out-of-stock banner, `LiveBottleMockup` SVG silhouette & caption pill, `ReviewStep` badge & price line) and WhatsApp summary text derive values cleanly from configured vessel `sizeMl` / `label` *(implemented and compiled cleanly; awaiting browser visual check after DB migration)*.
- [x] Resizing slot `2` (`50ml -> 60ml`) retains the larger standard bottle SVG silhouette (`getBottleGeometry(true)` via `id === 2`).
- [x] Price edits and availability toggles preserve custom `sizeMl`, `label`, and `subtitle` *(verified by unit tests)*.
- [x] `npm run drift:check`, `npm test` (`84/84`), and `npm run build:check` (`40/40` routes) pass with `0` errors and every TS/TSX file strictly `< 250 LOC`.
