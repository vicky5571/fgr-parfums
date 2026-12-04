# Single Complimentary Bespoke Wooden Box Packaging (`WOODEN_BOX`) Specification

- **Date:** 2026-12-04
- **Status:** Implemented
- **ADR:** [ADR-0064](../../adr/0064-single-wooden-box-bespoke-packaging.md)
- **Refs:** ADR-0025, ADR-0028, ADR-0029, ADR-0041, ADR-0044, ADR-0049, ADR-0059, ADR-0060

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary & UX Flow

Under [ADR-0064](../../adr/0064-single-wooden-box-bespoke-packaging.md), bespoke fragrance orders on `/bespoke` ship exclusively in FGR Parfums' single complimentary **Wooden Box Packaging** (`WOODEN_BOX`, `Rp 0`), showcasing the real artisan box photograph (`public/images/brand/packaging.webp`, converted from `packaging.jpeg` per `ADR-0044`).

### UX Flow
1. **Stage 4 Presentation ([ReviewStep.tsx](../../../src/components/bespoke/ReviewStep.tsx)):**
   - Instead of selectable pricing buttons (`Atelier Rigid Coffret Box` / `Artisan Mahogany Wood Box +Rp 75.000`), Stage 4 renders a single read-only archival card showing:
     - Optimized thumbnail (`next/image`, `src="/images/brand/packaging.webp"`, `aspect-[3/4]` or compact square/portrait preview with `object-cover` and crisp `--line` border, responsive layout down to `320px`).
     - Title: **`Wooden Box Packaging`** (`en` & `id`).
     - Badge: `Included` (`en`) / `Termasuk` (`id`).
     - Short artisanal description matching the green hand-finished wooden box with crimson wax emblem seal.
   - Inside **Transparent Cost Breakdown**, the paid packaging line (`{pricing.packagingSurcharge > 0 && ...}`) is replaced cleanly with a complimentary row:
     `Wooden Box Packaging` -> `Included (Complimentary)` (`en`) / `Termasuk (Gratis)` (`id`), matching the existing complimentary `Atelier Formula Recipe Card` row.
2. **Account Archive (`/account`, [AccountSavedFormulaCard.tsx](../../../src/components/auth/AccountSavedFormulaCard.tsx)):**
   - Displays `Wooden Box Packaging` cleanly in metadata alongside vessel size & concentration (`f.packagingWoodenBox`).
3. **WhatsApp Checkout & Admin Preview ([whatsapp.ts](../../../src/lib/whatsapp.ts), [WhatsAppPreviewPanel.tsx](../../../src/components/admin/settings/WhatsAppPreviewPanel.tsx)):**
   - Bespoke order summary emits `• Kemasan: Wooden Box Packaging` and `totalPrice` excludes any packaging fee (`packagingSurcharge: 0`).

---

## 2. SSOT Types, Validation & State Contracts

### 2.1 SSOT Type (`src/types/index.ts`)
```ts
export type BespokePackaging = 'WOODEN_BOX';
```
- `BespokeFormula['boxPackaging']` and `SavedBespokeFormulaRecord['boxPackaging']` resolve strictly to `'WOODEN_BOX'`.
- `BespokePriceBreakdown['packagingSurcharge']` remains typed as `number` and always equals `0`.

### 2.2 Pure Pricing, Reducer & Validation Contracts
| Module | Change / Contract |
| :--- | :--- |
| `src/lib/bespoke.ts` | `calculateBespokePrice`: set `packagingSurcharge: 0` unconditionally (`totalPrice = standardBase + concentrationDiff + preciousTotal`). |
| `src/lib/bespoke-reducer.ts` | `INITIAL_FORMULA.boxPackaging = 'WOODEN_BOX'`. Remove `{ type: 'SET_PACKAGING'; ... }` action branch or no-op (cleanly removed since `BespokeCoordinator.tsx` removes `handleSelectPackaging`). |
| `src/lib/bespoke-draft-store.ts` | `sanitizeBespokeDraft`: normalize `f.boxPackaging` via `'WOODEN_BOX'` (`boxPackaging: 'WOODEN_BOX'`), silently recovering old `'RIGID_COFFRET'` / `'MAHOGANY_WOOD'` browser `sessionStorage` drafts without resetting user vessel/notes/ratios. |
| `src/lib/account-validation.ts` | `PACKAGINGS: ReadonlyArray<BespokePackaging> = ['WOODEN_BOX']`. `validateSaveBespokeFormulaInput` accepts `'WOODEN_BOX'` strictly and rejects unsupported strings cleanly (`Invalid box packaging selection.`). |
| `src/lib/account-formulas-data.ts` | `mapSavedFormulaRow`: coerce incoming `row.box_packaging` (`'WOODEN_BOX'`, or pre-migration `'RIGID_COFFRET'`/`'MAHOGANY_WOOD'`) deterministically to `'WOODEN_BOX'`. |
| `src/lib/i18n/bespoke-types.ts` & `bespoke.ts` | Replace `rigidTitle`, `rigidDesc`, `mahoganyTitle`, `mahoganyDesc`, `mahoganyItem` with `woodenBoxTitle`, `woodenBoxDesc`, `woodenBoxAlt`, `woodenBoxItem` (keeping `"Wooden Box Packaging"` verbatim in EN & ID; zero empty strings per `ADR-0061`). |
| `src/lib/i18n/auth-types.ts` & `auth-portal.ts` | Replace `packagingRigid`, `packagingMahogany` with `packagingWoodenBox: 'Wooden Box Packaging'` in EN & ID. |

---

## 3. SQL Schema & Idempotent Migration Contract

### 3.1 Baseline & Bootstrap Updates
In both `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` and `supabase/dashboard-bootstrap.sql`:
```sql
box_packaging TEXT NOT NULL DEFAULT 'WOODEN_BOX' CHECK (box_packaging IN ('WOODEN_BOX')),
```

### 3.2 Upgrade Migration (`supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql`)
Safely upgrades databases where `20261203000001` was already applied:
1. Wrapped in `BEGIN; ... COMMIT;`.
2. Checks `to_regclass('public.customer_bespoke_formulas') IS NOT NULL` via a `DO $$ ... END $$;` block.
3. Drops any existing `CHECK` constraint targeting `box_packaging` dynamically (`pg_constraint` lookup on `conrelid = 'public.customer_bespoke_formulas'::regclass AND contype = 'c'` referencing `box_packaging`, avoiding hardcoded autogenerated constraint-name assumptions).
4. Updates existing rows: `UPDATE public.customer_bespoke_formulas SET box_packaging = 'WOODEN_BOX' WHERE box_packaging <> 'WOODEN_BOX';`.
5. Sets `ALTER TABLE public.customer_bespoke_formulas ALTER COLUMN box_packaging SET DEFAULT 'WOODEN_BOX';` and adds explicit named constraint `customer_bespoke_formulas_box_packaging_check CHECK (box_packaging IN ('WOODEN_BOX'))`.

---

## 4. Static Asset Conversion (`ADR-0044`)

- Source file: `public/images/brand/packaging.jpeg` (`1200x1600`, `273 KB`).
- Target file: `public/images/brand/packaging.webp` (`<= 1200px` max width, EXIF auto-oriented, WebP `q=0.82` converted via local one-off `sharp` invocation without adding `sharp` to `package.json`).
- Delete raw `public/images/brand/packaging.jpeg` once `public/images/brand/packaging.webp` is verified valid and smaller.
- Render via `next/image` in `ReviewStep.tsx` with explicit `sizes` and `object-cover` inside a crisp bordered frame matching the atelier parchment/noir surfaces (`bg-[var(--surface)] border border-[var(--line)]`), keeping `BespokeCoordinator.tsx` (`< 240` LOC) and `ReviewStep.tsx` (`< 230` LOC) cleanly below `250` LOC.

---

## 5. Failure & Recovery Modes

| Scenario | Recovery / Guard Behavior |
| :--- | :--- |
| Returning user has stale `sessionStorage` draft (`RIGID_COFFRET` or `MAHOGANY_WOOD`) | `sanitizeBespokeDraft` coerces `boxPackaging` silently to `'WOODEN_BOX'` while preserving all selected notes, vessel, ratios, and active step (`step <= 4`). |
| Existing DB row carries `'RIGID_COFFRET'` or `'MAHOGANY_WOOD'` prior to SQL migration | `mapSavedFormulaRow` maps legacy values to `'WOODEN_BOX'` cleanly (`Rp 0`) without throwing client/server exceptions. |
| Save payload attempts legacy `'MAHOGANY_WOOD'` or `'RIGID_COFFRET'` | `validateSaveBespokeFormulaInput` fails closed cleanly (`'Invalid box packaging selection.'`). |
| User saves a formula before executing `20261204000001` on an older `20261203000001` DB | Postgres rejects `CHECK` -> `saveCustomerFormulaInDb` surfaces actionable error cleanly; migration `20261204000001_wooden_box_bespoke_packaging.sql` resolves it deterministically. |

---

## 6. Non-Goals & Acceptance Criteria

### Non-Goals
- No second box option, paid upgrade toggle, or dynamic admin CRUD table (`YAGNI`).
- No packaging selector controls in `AccountSavedFormulaCard.tsx` (`WOODEN_BOX` displayed cleanly).
- No changes to ready-made product catalog packaging or `/cart` multi-item WhatsApp messages.

### Verification Checklist
- [x] Zero references to `'RIGID_COFFRET'`, `'MAHOGANY_WOOD'`, `mahogany`, `Coffret`, or `+Rp 75.000` remain in `src/`, `tests/`, or SQL definitions (except explicit idempotent migration coercion comment / upgrade SQL `20261204000001`).
- [x] `public/images/brand/packaging.webp` exists and `public/images/brand/packaging.jpeg` is removed.
- [x] `ReviewStep.tsx` renders static `Wooden Box Packaging` showcase card with `packaging.webp` and complimentary breakdown item (`packagingSurcharge === 0`).
- [x] `BespokeCoordinator.tsx`, `ReviewStep.tsx`, `src/types/index.ts`, and all modified files remain `< 250` LOC with zero emojis (`npm run drift:check` passes).
- [x] Full `npm test` (`bespoke.test.ts`, `account-portal.test.ts`, `storefront-navigation-cache.test.ts`, `i18n.test.ts`) and `npm run build:check` pass cleanly (`0` failures, `/` & `/bespoke` remain `○` Static).


