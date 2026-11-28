# ADR-0040: Numeric Bespoke Vessel Slot ID & Editable Integer `size_ml`

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0025, ADR-0029 (Extended), ADR-0039 (Superseded in Part)

---

## 1. Context & Business Problem

Under `ADR-0029` and `ADR-0039`, `public.bespoke_vessels` treats `size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50))` as an immutable primary key while exposing `"Label Ukuran"` (`label TEXT`) in `VesselRenameModal.tsx`. In operational practice, when the boutique switches blank bottle capacities (e.g., replacing `30ml` glass flacons with `35ml` or resizing `50ml` to `60ml`), label-only editing causes two structural mismatches:

1. **Divergent Source of Truth:** Supabase continues storing `size_ml = 30` even after an admin changes display copy to `"35ml"`, creating audit confusion between raw DB rows and displayed volume.
2. **Hardcoded `30` / `50` Assumptions Across UI & SVG Logic:**
   - [LiveBottleMockup.tsx](../../src/components/bespoke/LiveBottleMockup.tsx) switches bottle geometry via `formula.vesselSize === 50` and renders `{formula.vesselSize}ml` directly below the SVG, while [ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx) renders `{formula.vesselSize}ml | {concLabel}` in the formula summary header badge.
   - [VesselStep.tsx](../../src/components/bespoke/VesselStep.tsx) maps tier copy strictly via `VESSEL_DESCRIPTIONS[30 | 50]`.
   - Changing `size_ml` directly while keeping it as the table PK prevents safe upserts (`onConflict`), breaks concurrent customer sessions holding old capacity keys, and breaks `=== 50` SVG silhouette scaling if `50ml` changes to e.g. `60ml`.

---

## 2. Options Considered

### Option 1: Numeric Slot Primary Key (`id`: `1 | 2`) + Editable Unique Integer `size_ml` (Chosen)
- Promote an explicit numeric slot identifier `id SMALLINT PRIMARY KEY CHECK (id IN (1, 2))` (`1` = compact/travel flacon slot, `2` = standard/atelier flacon slot) and change `size_ml` to `SMALLINT UNIQUE NOT NULL CHECK (size_ml >= 5 AND size_ml <= 500)`.
- Replace `"Label Ukuran"` in `VesselRenameModal.tsx` with a whole-number `"Ukuran Botol (ml)"` input (`sizeMl`), auto-deriving `label = "${sizeMl}ml"`, while keeping `"Nama / Subjudul Bejana"` editable.
- Bind SVG silhouette selection (`1` -> compact flacon geometry, `2` -> standard atelier geometry), card descriptions (`VESSEL_DESCRIPTIONS[id]`), and admin `DraftPrices` keying strictly to numeric `id` (`1 | 2`).

### Option 2: Mutate `size_ml` Primary Key In-Place Without `id` Column
- Drop `CHECK (size_ml IN (30, 50))`, retain `size_ml` as table PK, and run explicit `UPDATE ... WHERE size_ml = oldSizeMl`.
- Avoids adding a new `id` column, but makes upserts (`onConflict`) error-prone on PK changes, forces client/server state keys to shift under active customer sessions, and relies on fragile size-comparison heuristics to guess compact vs. large SVG bottle geometry.

### Option 3: Keep Immutable `size_ml IN (30, 50)` + Display-Only Sync (No SQL Migration)
- Keep `size_ml` frozen at `30 | 50` in Postgres, convert `"Label Ukuran"` to numeric input updating `label` only, and update `LiveBottleMockup` / `ReviewStep` / `VesselStep` to read `vessel.label`.
- Requires zero SQL migration, but intentionally leaves stale integers (`30` / `50`) in `public.bespoke_vessels.size_ml`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Numeric Slot `id (1 \| 2)` + Editable `size_ml` (Chosen) | Option 2: In-Place PK Mutation (`size_ml`) | Option 3: Display-Only Label Sync |
| :--- | :--- | :--- | :--- |
| **Database Integrity & Auditability** | **Optimal** — Numeric PK (`1 \| 2`), natural `ORDER BY id`, true editable `size_ml` with `UNIQUE` & `BETWEEN 5 AND 500` bounds | Fragile — Mutating PK breaks idempotent upsert & concurrent tab consistency | Stale `size_ml` (`30`/`50`) vs displayed ml |
| **Visual Silhouette Stability (`getBottleGeometry`)** | **Deterministic** — `id === 2` always renders large silhouette regardless of ml number (`50ml -> 60ml`) | Heuristic sorting breaks edge cases | Deterministic |
| **Migration & Code Refactor Cost** | **Moderate** — 1 idempotent SQL migration + keying vessel state by numeric `id: 1 \| 2` | Moderate schema + brittle key diffing | **Lowest** — Zero SQL change |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Numeric Slot Primary Key (`id`: `1 | 2`) + Editable Unique Integer `size_ml`**:

1. **Idempotent Postgres Schema Migration (`public.bespoke_vessels`):**
   - Add `id SMALLINT` backfilled cleanly from legacy slots (`30 -> 1`, `50 -> 2`), switch primary key from `size_ml` to `id PRIMARY KEY CHECK (id IN (1, 2))`, drop `CHECK (size_ml IN (30, 50))`, and enforce `size_ml SMALLINT UNIQUE NOT NULL CHECK (size_ml >= 5 AND size_ml <= 500)`.
   - Update `supabase/seed.sql` to seed `(id, size_ml, ...)` using `ON CONFLICT (id) DO NOTHING` while preserving existing RLS policies.
2. **SSOT Domain Extension (`src/types/bespoke-vessels.ts` & `src/types/index.ts`):**
   - Introduce `export type BespokeVesselId = 1 | 2;`, widen `BespokeVesselSize = number` (positive integer ml) for backward-compatible formulas/tests, add optional `vesselId?: BespokeVesselId` on `BespokeFormula`, and key `BespokeVesselConfig` / `BespokeVesselUpdateInput` by `id: BespokeVesselId` alongside `sizeMl: number`.
3. **Whole-Number Input & Full Storefront Synchronization:**
   - Modal input `"Ukuran Botol (ml)"` accepts integer `5..500`, checks uniqueness against the other vessel slot (`UNIQUE (size_ml)` parity in both client/memory store and Supabase), and writes normalized `sizeMl` plus derived `label = "${sizeMl}ml"`.
   - `LiveBottleMockup`, `VesselStep`, `ReviewStep`, `BespokeCoordinator`, `BespokeVesselManager`, and `generateBespokeOrderText` derive capacity text directly from the configured vessel (`sizeMl` / `label`) and determine compact vs. standard SVG silhouettes from numeric `vesselId === 2` (falling back cleanly to `vesselSize >= 50` when omitted).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates mismatch between PostgreSQL `size_ml` and storefront capacity labels (`35ml`, `60ml`, etc.) with clean numeric primary keys (`1`, `2`).
- Prevents duplicate bottle sizes (`UNIQUE (size_ml)`), invalid volumes (`5..500` bounds), and SVG bottle shrinking regressions when resizing slot `2`.

### Accepted Negative Consequences / Technical Debt
- Extending curated bespoke slots beyond two glass silhouettes in the future will require relaxing `CHECK (id IN (1, 2))` and adding corresponding SVG geometry definitions in `bottle-geometry.ts`.
- Any existing bespoke formula tests passing `{ vesselSize: 30 | 50 }` without `vesselsCatalog` rely on legacy `BASE_PRICES` fallback unless `vesselsCatalog` is supplied (preserved for test isolation).
