# Implementation Plan: Numeric Bespoke Vessel Slot ID & Editable Integer `size_ml`

**Date:** 2026-11-29  
**Status:** Complete  
**Spec:** [2026-11-29-bespoke-vessel-slot-id-and-editable-size-ml-design.md](../specs/2026-11-29-bespoke-vessel-slot-id-and-editable-size-ml-design.md)  
**Refs:** ADR-0040 (Extends ADR-0029, Supersedes ADR-0039 in Part)

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Verified LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261129000001_add_bespoke_vessel_slot_id.sql` | Create | 97 LOC | Idempotent migration promoting numeric `id (1 \| 2)` PK and unique editable `size_ml (5..500)` |
| `supabase/seed.sql` | Modify | 156 LOC | Include numeric slot `id` (`1`, `2`) in `bespoke_vessels` seed with `ON CONFLICT (id)` |
| `src/types/index.ts` | Modify | 237 LOC | Add `BespokeVesselId = 1 \| 2`, widen `BespokeVesselSize = number`, add optional `vesselId` on `BespokeFormula` |
| `src/types/bespoke-vessels.ts` | Modify | 22 LOC | Add required `id: BespokeVesselId` on `BespokeVesselConfig` and `BespokeVesselUpdateInput` |
| `src/lib/bespoke-vessel-utils.ts` | Modify | 119 LOC | Key defaults by `id`, validate whole integer `sizeMl` (`5..500`), derive `"${sizeMl}ml"` label |
| `src/lib/bespoke-vessels.ts` | Modify | 176 LOC | Query/sort by `id`, check duplicate `sizeMl` across slots, upsert `onConflict: 'id'` & handle `23505` |
| `src/lib/bespoke.ts` | Modify | 234 LOC | Resolve `calculateBespokePrice` vessel match by `vesselId` with `vesselSize` fallback |
| `src/lib/bespoke-reducer.ts` | Modify | 106 LOC | Hydrate & dispatch `{ type: 'SET_VESSEL', size, vesselId }` |
| `src/components/bespoke/VesselStep.tsx` | Modify | 191 LOC | Key `VESSEL_DESCRIPTIONS` by `id` (`1 \| 2`), select by `vesselId`, dynamic restock copy |
| `src/components/bespoke/LiveBottleMockup.tsx` | Modify | 208 LOC | Derive silhouette via `isLargeBottle` (`id === 2`) and display dynamic `vesselLabel` pill |
| `src/components/bespoke/ReviewStep.tsx` | Modify | 235 LOC | Support optional `vesselLabel` in Stage 4 formula summary badge alongside `vesselDisplayName` |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | 236 LOC | Resolve active slot by `vesselId`/`vesselSize`, plumb `vesselId`, `vesselLabel`, `isLargeBottle` |
| `src/components/admin/vessels/VesselRenameModal.tsx` | Modify | 188 LOC | Replace `"Label Ukuran"` with numeric `"Ukuran Botol (ml)"` (`5..500`), live preview & duplicate check |
| `src/components/admin/vessels/BespokeVesselManager.tsx` | Modify | 228 LOC | Re-key `DraftPrices`, pending/saved state, sort & submits by numeric `vessel.id` |
| `tests/bespoke-vessels.test.ts`, `tests/bespoke.test.ts` | Modify | 162 / 333 LOC | Test slot `id` keys, `5..500` integer validation, duplicate `sizeMl` guard, and resized storefront outputs |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: SQL Migration, SSOT Types, Validation & Persistence
- [x] **1.1 Migration & Seed (`20261129000001_add_bespoke_vessel_slot_id.sql`, `supabase/seed.sql`):**
  - Add idempotent migration mapping legacy `30 -> 1` and `50 -> 2`, switching PK to `id SMALLINT CHECK (id IN (1, 2))`, relaxing `size_ml` to `SMALLINT UNIQUE NOT NULL CHECK (size_ml >= 5 AND size_ml <= 500)`.
  - Update `supabase/seed.sql` bespoke seed statement to target `(id, size_ml, ...)` on `ON CONFLICT (id)`.
- [x] **1.2 SSOT Types (`src/types/index.ts`, `src/types/bespoke-vessels.ts`):**
  - Add `BespokeVesselId = 1 | 2`, widen `BespokeVesselSize = number`, add optional `vesselId?: BespokeVesselId` to `BespokeFormula`, add `id: BespokeVesselId` to vessel config & update input.
- [x] **1.3 Pure Validation & DB Persistence (`src/lib/bespoke-vessel-utils.ts`, `src/lib/bespoke-vessels.ts`):**
  - Validate `id` (`1 | 2`), whole integer `sizeMl` (`5..500`), derived `"${sizeMl}ml"` label when `sizeMl` changes, sibling uniqueness guard (`Ukuran botol X sudah digunakan oleh bejana lain.`), and Postgres `onConflict: 'id'`.

### Phase 2: Pricing, Reducer & Storefront `/bespoke` Sync
- [x] **2.1 Pricing & State (`src/lib/bespoke.ts`, `src/lib/bespoke-reducer.ts`):**
  - Match `vesselsCatalog` by `vesselId` (fallback `vesselSize`), initialize both `vesselId` and `vesselSize`, and support `{ type: 'SET_VESSEL', size, vesselId }`.
- [x] **2.2 Storefront Components (`VesselStep.tsx`, `LiveBottleMockup.tsx`, `ReviewStep.tsx`, `BespokeCoordinator.tsx`):**
  - Key descriptions & SVG silhouette geometry by numeric `id` (`id === 2` for taller flacon), pass live `vesselLabel` to bottle caption and Stage 4 summary badge, and format restock copy dynamically from `vessels`.

### Phase 3: Admin Modal & Manager UI (`/admin/vessels`)
- [x] **3.1 Numeric Modal Input (`src/components/admin/vessels/VesselRenameModal.tsx`):**
  - Replace `"Label Ukuran"` with `"Ukuran Botol (ml)"` (`type="number"`, `min={5}`, `max={500}`, `step={1}`), show slot metadata (`Slot Flacon #id`), and display server validation errors cleanly.
- [x] **3.2 Slot-Keyed Card Manager (`src/components/admin/vessels/BespokeVesselManager.tsx`):**
  - Key `DraftPrices`, sorting, `pendingId`, `savedId`, and submits by `vessel.id` while keeping `< 250 LOC` (`228` LOC).

### Phase 4: Unit Tests, Triple Verification Gates & Docs Sync
- [x] **4.1 Update & Expand Tests (`tests/bespoke-vessels.test.ts`, `tests/bespoke.test.ts`):**
  - Test valid `id: 1 | 2` lookups, integer bounds (`5..500`, reject decimals/`0`/`501`), sibling duplicate rejection, custom size + price preservation, dynamic SVG/pricing resolution, and WhatsApp output.
- [x] **4.2 Verification Gates & Docs Sync:**
  - Execute `npm run drift:check && npm test && npm run build:check`.
  - Mark Spec `Implemented`, Plan `Complete`, and update `CHANGELOG.md` & `docs/SESSION_STATE.md`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Exceeding `250 LOC` ceiling on `types/index.ts` (`235`), `ReviewStep.tsx` (`233`), or `BespokeVesselManager.tsx` (`228`) | Keep type additions to 2 lines and prop plumbing minimal; verify with `npm run drift:check`. |
| Postgres constraint drop failure across environments with varying auto-generated constraint names | Drop legacy `CHECK` constraints dynamically via `pg_constraint` loop in idempotent `DO $$` migration block. |
| Duplicate `sizeMl` collision across concurrent admins or sibling updates | Validate sibling uniqueness before DB upsert AND catch Postgres error `23505` with an actionable Indonesian message. |
