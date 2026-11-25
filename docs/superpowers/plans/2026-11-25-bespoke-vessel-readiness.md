# Implementation Plan: Bespoke Vessel Readiness & Admin Management

**Date:** 2026-11-25  
**Status:** Implemented & Verified  
**Spec:** `docs/superpowers/specs/2026-11-25-bespoke-vessel-readiness-design.md`  
**Refs:** ADR-0029

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261125000002_create_bespoke_vessels.sql` | Create | ~45 LOC | DDL for `public.bespoke_vessels`, RLS policies, trigger, and 30ml/50ml seed |
| `supabase/seed.sql` | Modify | +6 LOC | Mirror idempotent 30ml/50ml bespoke vessel seed for CLI database resets |
| `src/types/bespoke-vessels.ts` | Create | ~20 LOC | `BespokeVesselConfig` & `BespokeVesselUpdateInput` SSOT interfaces |
| `src/types/index.ts` | Modify | 243 LOC | Re-export vessel types cleanly (staying strictly `< 250 LOC`) |
| `src/lib/bespoke-vessels.ts` | Create | ~140 LOC | `DEFAULT_BESPOKE_VESSELS`, validation, fallback resolver, Supabase + memory store |
| `src/lib/bespoke.ts` | Modify | ~234 LOC | Extend `calculateBespokePrice()` with optional `vesselsCatalog` parameter |
| `src/lib/bespoke-reducer.ts` | Modify | ~100 LOC | Export `createInitialBespokeState(vessels?)` initializer |
| `tests/bespoke-vessels.test.ts` | Create | ~120 LOC | Unit tests for defaults, validation, fallback resolution, mutation & pricing |
| `tests/bespoke.test.ts` | Modify | +15 LOC | Unit tests covering custom vessel pricing + fallback behavior |
| `src/actions/bespoke-vessels.ts` | Create | ~30 LOC | `updateBespokeVesselAction` with `revalidatePath('/admin/vessels')` & `'/bespoke'` |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | ~44 LOC | Append 5th navigation tab `"Bejana Bespoke"` (`/admin/vessels`) |
| `src/components/admin/vessels/BespokeVesselManager.tsx` | Create | ~175 LOC | Fixed 2-card UI with 1-click Ready/Habis toggle + EDP/Extrait Rupiah inputs |
| `src/app/admin/vessels/page.tsx` | Create | ~30 LOC | Server Component route `/admin/vessels` loading `getAllBespokeVessels()` |
| `src/app/bespoke/page.tsx` | Modify | ~62 LOC | Fetch vessels in `Promise.all` alongside notes and pass to `BespokeCoordinator` |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | ~180 LOC | Initialize reducer dynamically and thread `vessels` into pricing & `VesselStep` |
| `src/components/bespoke/VesselStep.tsx` | Modify | ~165 LOC | Dynamic prices, disabled `"Sedang Habis"` cards, all-out-of-stock guard + WA CTA |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Database Schema, SSOT Types & Pure Vessel/Pricing Logic (Test-First)
- [x] **1.1 Postgres Migration (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`) & `supabase/seed.sql`:**
  - Create `public.bespoke_vessels` (`size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50))`, `label`, `subtitle`, `is_available`, `price_edp >= 0`, `price_extrait >= 0`, `updated_at`), RLS (`anon` SELECT, `(SELECT auth.uid()) IS NOT NULL` INSERT/UPDATE), `update_updated_at_column()` trigger, and idempotent 30ml/50ml seed.
- [x] **1.2 SSOT Types (`src/types/bespoke-vessels.ts`, `src/types/index.ts`):**
  - Define `BespokeVesselConfig` & `BespokeVesselUpdateInput`; append 1-line type re-export to `src/types/index.ts`.
- [x] **1.3 Pure Vessel Store & Pricing Helpers (`src/lib/bespoke-vessels.ts`, `src/lib/bespoke.ts`, `src/lib/bespoke-reducer.ts`):**
  - Implement `DEFAULT_BESPOKE_VESSELS`, `normalizeVesselInput`, `resolveInitialVesselSize` (50ml preferred $\rightarrow$ 30ml fallback), `hasAvailableVessel`, `getAllBespokeVessels`, `updateBespokeVesselInDatabase`, `resetMemoryVessels` (for tests).
  - Update `calculateBespokePrice(formula, notesCatalog?, vesselsCatalog?)` and export `createInitialBespokeState(vessels?)`.
- [x] **1.4 Unit Tests (`tests/bespoke-vessels.test.ts`, `tests/bespoke.test.ts`):**
  - Test validation rejections (bad size, negative price, NaN), initial size resolution across all 4 readiness combinations, pricing lookup vs `BASE_PRICES` fallback, and memory mutation isolation.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/bespoke-vessels.test.ts tests/bespoke.test.ts && npm run drift:check`.

### Phase 2: Server Actions & Admin Console (`/admin/vessels`)
- [x] **2.1 Server Action (`src/actions/bespoke-vessels.ts`):**
  - Wrap `updateBespokeVesselInDatabase`, call `revalidatePath('/admin/vessels')` and `revalidatePath('/bespoke')`, and return `{ success, data, error }`.
- [x] **2.2 Admin Navigation (`src/components/admin/AdminHeaderTabs.tsx`):**
  - Add `/admin/vessels` (`"Bejana Bespoke"`) active state detection & tab link.
- [x] **2.3 Admin Vessel Console (`src/components/admin/vessels/BespokeVesselManager.tsx`, `src/app/admin/vessels/page.tsx`):**
  - Build Server page + Client 2-card UI with 1-click Ready / `Sedang Habis` toggle button, editable EDP/Extrait Rupiah inputs (`min={0} step={5000}`), `"Simpan Harga"` button, pending states, and error banner recovery.
  - **Verification Gate 2:** `npx tsc --noEmit && npm run drift:check`.

### Phase 3: Storefront `/bespoke` Wiring, Documentation & Full Verification
- [x] **3.1 Storefront Loader (`src/app/bespoke/page.tsx`):**
  - Load `getAllNotesWithUsage()` and `getAllBespokeVessels()` via `Promise.all` and pass `vessels` prop to `<BespokeCoordinator />`.
- [x] **3.2 Bespoke Coordinator & Stage 1 (`BespokeCoordinator.tsx`, `VesselStep.tsx`):**
  - Switch `BespokeCoordinator` initializer to `useReducer(bespokeReducer, vessels, createInitialBespokeState)`.
  - Thread `vessels` into `calculateBespokePrice` and `VesselStep`.
  - Render dynamic prices, `"Sedang Habis"` disabled button state, and all-out-of-stock banner + disabled Next CTA + `"Tanya Estimasi Restok via WhatsApp"` link (`generateBespokeInquiryUrl`).
- [x] **3.3 Docs Sync (`docs/SESSION_STATE.md`, `CHANGELOG.md`):**
  - Record completed ADR-0029 implementation and verification outputs.
  - **Verification Gate 3:** `npm run drift:check && npm test && npm run build:check`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Standalone `node --test` fails if `supabase/server.ts` (`next/headers`) is imported eagerly | Keep `await import('./supabase/server.ts')` inside `if (isSupabaseConfigured)` branches in `src/lib/bespoke-vessels.ts`, mirroring `src/lib/categories.ts`. |
| Code deploys before `20261125000002_create_bespoke_vessels.sql` executes in Supabase | `getAllBespokeVessels()` catches missing-table / empty-row reads cleanly and returns deep-cloned `DEFAULT_BESPOKE_VESSELS` so `/bespoke` never crashes. |
| Failed admin DB update pollutes server-side `memoryVesselStore` cache | Persist to Supabase **first** when configured; only update `memoryVesselStore` after Supabase succeeds (or when running offline without Supabase). |
| `src/types/index.ts` breaches `MAX_LOC = 250` invariant | Define interfaces in `src/types/bespoke-vessels.ts` and add only a 1-line `export type` statement in `src/types/index.ts`. |
