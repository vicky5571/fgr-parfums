# ADR-0029: Bespoke Vessel Readiness & Admin Management

- **Status:** Accepted
- **Date:** 2026-11-25
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0025, ADR-0028

---

## 1. Context & Business Problem

In `/bespoke`, fragrance ingredients are dynamically governed by Admin master data (`public.fragrance_notes` via `/admin/notes`), whereas **bespoke glass flacon readiness and base pricing** remain completely hardcoded in application source code:

1. **Zero Admin Control Over Glass Bottle Readiness (`VesselStep.tsx` / `bespoke-reducer.ts`):**
   - `VesselStep.tsx` renders static `30ml` (`Travel Flacon`) and `50ml` (`Standard Atelier`) options with no database-backed availability flag, and `INITIAL_FORMULA` (`src/lib/bespoke-reducer.ts`) hardcodes `vesselSize: 50`.
   - When the atelier runs out of blank `30ml` or `50ml` flacons, store operators cannot mark that size out of stock from `/admin`, risking WhatsApp custom-blend orders for unavailable glassware that CS must manually cancel or renegotiate.
2. **Hardcoded Base Pricing (`BASE_PRICES` in `src/lib/bespoke.ts`):**
   - `BASE_PRICES` fixes `30ml` at `Rp 219.000` (EDP) / `Rp 249.000` (Extrait) and `50ml` at `Rp 319.000` (EDP) / `Rp 369.000` (Extrait). Updating glassware/atelier base prices requires a code deploy.
3. **Architectural & Visual Constraints:**
   - `getBottleGeometry(is50ml: boolean)` in `src/lib/bottle-geometry.ts` calibrates SVG layers (`flacon`, cap, liquid polygons) strictly for `30ml` and `50ml` silhouettes; arbitrary custom ml sizes cannot be introduced without bespoke vector artwork.
   - `/bespoke` (`src/app/bespoke/page.tsx`) builds statically at compile time, requiring `revalidatePath('/bespoke')` whenever Admin toggles bottle availability or pricing.
   - `src/types/index.ts` is at 242 LOC against the strict `< 250 LOC` invariant (`scripts/drift-check.ts`). New vessel types must live in a dedicated sub-module and be re-exported cleanly.
   - FGR Parfums operates as a boutique WhatsApp-CS catalog storefront (no online cart payment gateway or numeric warehouse ERP decrementing; bespoke orders already include a 3–7 day cold maceration window, making a `PRE_ORDER` state redundant for empty bottles).

---

## 2. Options Considered

### Option 1: Dedicated `public.bespoke_vessels` Table + `/admin/vessels` Tab (Chosen)
- Create a dedicated PostgreSQL table `public.bespoke_vessels` keyed by canonical `size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50))` storing:
  - `label`, `subtitle`
  - `is_available BOOLEAN NOT NULL DEFAULT true`
  - `price_edp INT NOT NULL CHECK (price_edp >= 0)`
  - `price_extrait INT NOT NULL CHECK (price_extrait >= 0)`
  - `updated_at TIMESTAMPTZ`
- Expose pure dual-mode data access (`src/lib/bespoke-vessels.ts` with Supabase read + offline in-memory fallback) and Server Actions (`src/actions/bespoke-vessels.ts` calling `revalidatePath('/bespoke')` and `revalidatePath('/admin/vessels')`).
- Add a clean fifth Admin tab `"Bejana Bespoke"` (`/admin/vessels`) presenting 2 fixed curated cards (`30ml` & `50ml`) with 1-click Ready/Sedang Habis toggle and editable EDP/Extrait prices.
- Extend `calculateBespokePrice()` with an optional `vesselsCatalog` parameter that falls back to `BASE_PRICES` when omitted.

### Option 2: Generic `public.store_settings` Key-Value JSONB Table
- Store `{ "30": { isAvailable, priceEdp, priceExtrait }, "50": { ... } }` inside a single `JSONB` row in a generic `store_settings` table.
- Avoids creating a vessel-specific table, but loses column-level PostgreSQL type/range constraints (`CHECK (price_edp >= 0)`), invites schema drift inside untyped JSON, and encourages premature feature creep in `/admin` (YAGNI).

### Option 3: Reuse `public.products` + `public.product_variants` as Hidden Master Products
- Create hidden sentinel rows in `products`/`product_variants` (e.g., `slug = '__bespoke_vessels__'`) to reuse `/admin` product toggles.
- Pollutes catalog queries, `/sitemap.xml`, search filters, and product admin tables with fragile sentinel exclusions (`WHERE slug != '__bespoke_vessels__'`) while breaking clear domain boundaries between finished signature fragrances and raw atelier flacons.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Dedicated `bespoke_vessels` Table + `/admin/vessels` (Chosen) | Option 2: Generic `store_settings` JSONB Blob | Option 3: Hidden Dummy `products` / `product_variants` |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** (dedicated `/admin/vessels` tab with 2 clear flacon cards, 1-click Ready/Habis toggle, instant price updates & `/bespoke` revalidation) | Moderate (requires wrapping raw JSON keys into custom forms; prone to ad-hoc setting sprawl) | Low (confuses catalog administrators with phantom hidden products inside fragrance management) |
| **Engineering Cost & `< 250 LOC` Budget** | **Low–Moderate** (clean isolated module `src/lib/bespoke-vessels.ts`, Server Actions, atomic UI tab & card components `< 250 LOC`) | Low initially, grows brittle as settings diversify into typed UI forms | High (requires sentinel filters across `catalog`, search, sitemaps, and admin product queries) |
| **Data Integrity & Performance** | **Strong** (`SMALLINT CHECK (size_ml IN (30, 50))`, non-negative integer price constraints, direct 2-row query, offline memory fallback) | Weak (no Postgres column/range constraints inside untyped `JSONB` payloads) | Poor (couples warehouse catalog deletion/lifecycle with bespoke glassware config) |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Dedicated `public.bespoke_vessels` Table + `/admin/vessels` Admin Tab**.

### 4.1 Postgres DDL & Seed Contract (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`)
- Table `public.bespoke_vessels`:
  - `size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50))`
  - `label TEXT NOT NULL`
  - `subtitle TEXT NOT NULL`
  - `is_available BOOLEAN NOT NULL DEFAULT true`
  - `price_edp INT NOT NULL CHECK (price_edp >= 0)`
  - `price_extrait INT NOT NULL CHECK (price_extrait >= 0)`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
- Seed defaults via `INSERT ... ON CONFLICT (size_ml) DO NOTHING` matching legacy `BASE_PRICES`:
  - `30`: label `30ml`, subtitle `Travel Flacon`, `is_available = true`, `price_edp = 219000`, `price_extrait = 249000`.
  - `50`: label `50ml`, subtitle `Standard Atelier`, `is_available = true`, `price_edp = 319000`, `price_extrait = 369000`.
- Row-Level Security:
  - Public `SELECT` policy `TO anon, authenticated` (`USING (true)`).
  - Admin `INSERT` and `UPDATE` policies `TO authenticated` guarded with `(SELECT auth.uid()) IS NOT NULL`.
  - Use idempotent DDL guards (`CREATE TABLE IF NOT EXISTS`, `DROP POLICY IF EXISTS` / `pg_constraint` checks) per project migration rules.

### 4.2 SSOT, Persistence & Pricing Fallback Contracts
1. **SSOT Re-export (`src/types/bespoke-vessels.ts` + `src/types/index.ts`):** Define `BespokeVesselConfig` and update input types inside `src/types/bespoke-vessels.ts` and re-export from `src/types/index.ts` to keep `src/types/index.ts` strictly `< 250 LOC`.
2. **Dual Data Store (`src/lib/bespoke-vessels.ts`):** Provide `getAllBespokeVessels()` and `updateBespokeVessel()` with Supabase persistence when configured and seamless offline `memoryVesselStore` fallback (seeded with the canonical 30ml/50ml defaults).
3. **Price Resolution (`calculateBespokePrice` in `src/lib/bespoke.ts`):** Accept optional `vesselsCatalog?: BespokeVesselConfig[]`; read `priceEdp` / `priceExtrait` from the matching vessel row when provided, and fall back to `BASE_PRICES` when omitted so existing standalone unit tests remain isolated.
4. **Static Cache Synchronization (`src/actions/bespoke-vessels.ts`):** Validate input schema (`sizeMl` in `30 | 50`, non-negative integer Rupiah prices), persist via `createServerSupabaseClient()` (backed by RLS `(SELECT auth.uid()) IS NOT NULL` + `memoryVesselStore`), and invoke `revalidatePath('/bespoke')` and `revalidatePath('/admin/vessels')`.

### 4.3 Storefront `/bespoke` & Admin `/admin/vessels` Behavior
1. **Dynamic Initial Selection (`resolveInitialVesselSize`):** On `/bespoke` load, prefer `50ml` if `isAvailable`, otherwise fall back to `30ml` if `isAvailable`; never allow a user to step past Stage 1 with an unavailable vessel selected.
2. **Visible-Disabled Out-of-Stock UX (`VesselStep.tsx`):** Keep both `30ml` and `50ml` glass flacon cards rendered so customers still see full atelier sizing and pricing, disabling unavailable cards (`disabled`) with an explicit `"Sedang Habis"` status badge.
3. **All-Out-of-Stock Recovery Guard:** If both `30ml` and `50ml` have `isAvailable === false`, disable `"Lanjut ke Piramida Olfaktori"`, render a clear restock notice, and expose a direct WhatsApp consultation CTA using `generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG, ...)`.
4. **Curated 2-Row Admin Console (`/admin/vessels`):** Add `"Bejana Bespoke"` in `AdminHeaderTabs.tsx` presenting fixed `30ml` and `50ml` controls (1-click Ready / Sedang Habis toggle + EDP & Extrait Rupiah inputs), without arbitrary add/delete size buttons.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Operators can immediately halt orders for exhausted `30ml` or `50ml` glass flacons in one click from `/admin/vessels` without waiting for developer deployments or risking rejected WhatsApp orders.
- Customers retain transparent catalog visibility (seeing both vessel formats, prices, and restock guidance) even during temporary glassware stockouts.
- Atelier EDP/Extrait base pricing becomes editable alongside bottle readiness while preserving complete offline testability via `memoryVesselStore` and `BASE_PRICES` fallback.

### Accepted Negative Consequences / Technical Debt
- Vessel capacities remain database-constrained to `30ml` and `50ml` (`size_ml IN (30, 50)`) because `getBottleGeometry()` only calibrates those two SVG bottle shapes; adding a third bottle size (e.g., `100ml`) in the future will require adding its SVG geometry alongside a migration relaxing the check constraint.
- Packaging boxes (`boxPackaging`) and note availability workflows remain outside this ADR intentionally to avoid scope creep.
