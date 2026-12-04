# ADR-0064: Single Complimentary Bespoke Wooden Box Packaging (`WOODEN_BOX`)

- **Status:** Accepted & Implemented
- **Date:** 2026-12-04
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0025, ADR-0028, ADR-0029, ADR-0041, ADR-0044, ADR-0049, ADR-0059, ADR-0060

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

Under `ADR-0025` and `ADR-0060`, `/bespoke` Stage 4 ([ReviewStep.tsx](../../src/components/bespoke/ReviewStep.tsx)) currently requires buyers to pick between two archival box tiers: **Atelier Rigid Coffret Box** (`RIGID_COFFRET`, `Rp 0`) and **Artisan Mahogany Wood Box** (`MAHOGANY_WOOD`, `+Rp 75.000`). In actual physical atelier operations ([business-context.md](../business-context.md)), FGR Parfums fulfills all bespoke fragrance orders exclusively using a single bespoke **Wooden Box Packaging** presentation (`public/images/brand/packaging.jpeg`, `1200x1600`, forest-green painted wooden box sealed with red wax emblem) included at **`Rp 0`** with no tier upgrade charge.

Keeping two fictional packaging tiers creates concrete business and technical problems:
1. **Checkout & CS Fulfillment Mismatch:** Buyers can select `Atelier Rigid Coffret Box` or pay `+Rp 75.000` for `Artisan Mahogany Wood Box`, forcing WhatsApp CS (`src/lib/whatsapp.ts`) to manually clarify pricing and packaging expectations on orders.
2. **Schema & State Coupling (`ADR-0060`):** `'RIGID_COFFRET' | 'MAHOGANY_WOOD'` spans `src/types/index.ts`, `bespoke-reducer.ts`, `bespoke-draft-store.ts`, `bespoke.ts`, `account-validation.ts`, `account-formulas-data.ts`, `AccountSavedFormulaCard.tsx`, `WhatsAppPreviewPanel.tsx`, i18n dictionaries, and the SQL `CHECK` constraint on `public.customer_bespoke_formulas` (`supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql`).
3. **Unoptimized Raw Asset & Code Ceilings:** `public/images/brand/packaging.jpeg` (`273 KB` JPEG) bypasses the `.webp` static standard (`ADR-0044`), while `BespokeCoordinator.tsx` (`245` LOC) and `ReviewStep.tsx` (`243` LOC) sit tightly against the strict `< 250` LOC invariant (`scripts/drift-check.ts`).

---

## 2. Options Considered

### Option 1 (Chosen): Hard Cutover to Single Complimentary `WOODEN_BOX` Contract (`Rp 0`) + Read-Only `.webp` Showcase Card + Idempotent DB Cutover
- **Domain & Pricing Cutover:** Replace `BespokePackaging = 'RIGID_COFFRET' | 'MAHOGANY_WOOD'` with `BespokePackaging = 'WOODEN_BOX'` in `src/types/index.ts`, set `packagingSurcharge` deterministically to `0` (`src/lib/bespoke.ts`), emit `Wooden Box Packaging` cleanly across Stage 4, `/account`, WhatsApp CS templates, and `/admin/settings` preview, and convert `public/images/brand/packaging.jpeg` into `/images/brand/packaging.webp` (`ADR-0044`, deleting raw `.jpeg`).
- **Read-Only UI & Cleanup (`YAGNI`):** Replace clickable 2-option selector buttons in `ReviewStep.tsx` with a single read-only archival showcase card featuring `/images/brand/packaging.webp`, `"Wooden Box Packaging"` heading, brief craftsmanship description, and `Included` / `Termasuk` badge; remove dead `SET_PACKAGING` handler wiring from `BespokeCoordinator.tsx` (`245 -> ~239` LOC) & `ReviewStepProps`.
- **Safe Boundary Normalization & SQL Sync:** Accept `'WOODEN_BOX'` exclusively in types and form validation (`validateSaveBespokeFormulaInput`), normalize any pre-cutover `sessionStorage` drafts or legacy DB rows seamlessly to `'WOODEN_BOX'` in `sanitizeBespokeDraft` / `mapSavedFormulaRow`, update `20261203000001_customer_profile_and_bespoke_formulas.sql` & `dashboard-bootstrap.sql`, and ship an idempotent SQL migration (`20261204000001_wooden_box_bespoke_packaging.sql`) altering live constraints cleanly without breaking already-provisioned tables.

### Option 2: Display-Only Rename of `RIGID_COFFRET` (Retain Dual Enum & Mahogany Dead Code)
- Hide the `MAHOGANY_WOOD` button in `ReviewStep.tsx` and rename `RIGID_COFFRET` labels to `"Wooden Box Packaging"` while leaving `'RIGID_COFFRET' | 'MAHOGANY_WOOD'`, `+75000` surcharge logic, `SET_PACKAGING`, and DB constraints unchanged.
- *Pros:* Zero SQL changes, smallest initial code diff.
- *Cons / Risks:* Leaves misleading domain identifiers (`RIGID_COFFRET`), dead `+Rp 75.000` pricing code, and dual i18n keys forever—explicitly rejected by user ("doesnt need to keep old things").

### Option 3: Dynamic Backoffice CRUD Packaging Table (`bespoke_packagings`)
- Introduce a Postgres `bespoke_packagings` table and `/admin/packaging` CRUD page for single-row editable packaging management.
- *Pros:* Future extensibility if multiple gift box tiers return later.
- *Cons / Risks:* Severe over-engineering (`YAGNI`) for 1 fixed complimentary box (`+5` tables/routes/RLS/cache tags for zero current multi-tier requirement).

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Single `WOODEN_BOX` (`Rp 0`) + `.webp` Card + Idempotent SQL **(Chosen)** | Option 2: Display-Only Rename | Option 3: DB CRUD Table `bespoke_packagings` |
| :--- | :--- | :--- | :--- |
| **Business & Operational Accuracy** | **Exact** — Single `Wooden Box Packaging`, `Rp 0`, real box photography, aligned WhatsApp CS output | Partial — Codebase identifiers & pricing retain dead tiers | Excessive for 1 static option |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — Deletes multi-option handlers, reducing `BespokeCoordinator.tsx` (`245 -> ~239`) & `ReviewStep.tsx` (`243 -> ~225`) | Leaves dead branches across 10+ files | High schema, RLS, cache & UI overhead |
| **Data Integrity & Deployment Safety** | **High** — Idempotent SQL migration upgrades existing Supabase instances cleanly; `sessionStorage` drafts never drop formulas | Fragile if stale state reaches `MAHOGANY_WOOD` | Complex migration for 1 static item |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Hard Cutover to Single Complimentary `WOODEN_BOX` Contract (`Rp 0`) + Read-Only `.webp` Showcase Card + Idempotent DB Cutover**.

1. **SSOT Domain Contract (`src/types/index.ts`, `src/lib/bespoke*.ts`):**
   - Set `export type BespokePackaging = 'WOODEN_BOX';` in [src/types/index.ts](../../src/types/index.ts).
   - Set `INITIAL_FORMULA.boxPackaging = 'WOODEN_BOX'` in `bespoke-reducer.ts`, keep `packagingSurcharge: 0` in `calculateBespokePrice` (`src/lib/bespoke.ts`), and strip unused `SET_PACKAGING` state mutation wiring from `BespokeCoordinator.tsx` and `ReviewStepProps`.
   - In `sanitizeBespokeDraft` (`bespoke-draft-store.ts`) and `mapSavedFormulaRow` (`account-formulas-data.ts`), coerce any legacy persisted value (`'RIGID_COFFRET' | 'MAHOGANY_WOOD'` or unknown string) cleanly to `'WOODEN_BOX'` while preserving the user's vessel/notes/ratios intact. Strict API payload validation (`validateSaveBespokeFormulaInput` in `account-validation.ts`) enforces `boxPackaging === 'WOODEN_BOX'`.
2. **Stage 4 Read-Only Packaging Card & `.webp` Static Asset (`public/images/brand/packaging.webp`, `ReviewStep.tsx`):**
   - Convert `public/images/brand/packaging.jpeg` (`1200x1600`, `273 KB`) to optimized `public/images/brand/packaging.webp` (`<= 1200px` wide, `q=0.82`, EXIF orientation intact per `ADR-0044`) and delete the unoptimized `.jpeg` source.
   - Replace clickable packaging option buttons in `ReviewStep.tsx` with a single read-only card showcasing `/images/brand/packaging.webp` (`next/image`), `"Wooden Box Packaging"` title, brief description, and `Included` / `Termasuk` badge, plus a complimentary line in the breakdown (`Rp 0` included).
3. **Bilingual EN/ID Nomenclature & WhatsApp Template (`src/lib/i18n/bespoke*.ts`, `src/lib/i18n/auth*.ts`, `src/lib/whatsapp.ts`):**
   - Use **`"Wooden Box Packaging"`** consistently in EN, ID, `AccountSavedFormulaCard.tsx`, and WhatsApp bespoke messages (`• Kemasan: Wooden Box Packaging`), keeping zero legacy `Rigid Coffret` / `Mahogany Wood` copy and zero emojis (`scripts/drift-check.ts`).
4. **PostgreSQL & Migration Alignment (`supabase/`):**
   - Update `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` and `supabase/dashboard-bootstrap.sql` to `DEFAULT 'WOODEN_BOX' CHECK (box_packaging IN ('WOODEN_BOX'))`.
   - Ship idempotent follow-up migration `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql` that safely upgrades already-provisioned databases (`DROP CONSTRAINT IF EXISTS`, update any legacy `'RIGID_COFFRET'` / `'MAHOGANY_WOOD'` rows to `'WOODEN_BOX'`, `SET DEFAULT 'WOODEN_BOX'`, re-add `CHECK (box_packaging IN ('WOODEN_BOX'))`).

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Aligns bespoke checkout UX, pricing (`Rp 0`), real packaging photography, account archive, and WhatsApp CS order summaries 100% with physical fulfillment.
- Simplifies code paths cleanly across UI, types, pricing, i18n, and tests while freeing LOC headroom inside `BespokeCoordinator.tsx` (`245 -> ~239`) and `ReviewStep.tsx` (`243 -> ~225`).

### Accepted Negative Consequences & Technical Debt
- **Single-Option Static Constraint:** Adding a second paid gift-box tier later will require extending `BespokePackaging`, re-introducing a selector UI, and adding a SQL constraint migration (`DO`/`ALTER TABLE`); consciously deferred under YAGNI.
- **SQL Migration Execution Prerequisite:** Operators running a pre-existing `public.customer_bespoke_formulas` table from `20261203000001` must run `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql` in Supabase SQL Editor so inserts with `'WOODEN_BOX'` satisfy the Postgres `CHECK` constraint.


