# Handover: Single Complimentary Bespoke Wooden Box Packaging (`WOODEN_BOX`)

- **Status:** Completed (`ADR-0064` Implemented & Verified)
- **Date:** 2026-12-04
- **ADR:** [docs/adr/0064-single-wooden-box-bespoke-packaging.md](../../adr/0064-single-wooden-box-bespoke-packaging.md)
- **Spec:** [docs/superpowers/specs/2026-12-04-single-wooden-box-bespoke-packaging-design.md](../specs/2026-12-04-single-wooden-box-bespoke-packaging-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-04-single-wooden-box-bespoke-packaging.md](2026-12-04-single-wooden-box-bespoke-packaging.md)
- **Refs:** ADR-0025, ADR-0041, ADR-0044, ADR-0049, ADR-0059, ADR-0060, ADR-0064

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `public/images/brand/packaging.jpeg` -> `public/images/brand/packaging.webp` *(Convert & remove `.jpeg`)* — Artisan wooden box photography converted to optimized WebP (`ADR-0044`).
2. `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql`, `supabase/dashboard-bootstrap.sql`, & `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql` *(Modify + Create)* — Set default `'WOODEN_BOX'`, restrict `CHECK` to `('WOODEN_BOX')`, and provide idempotent live-DB upgrade SQL.
3. `src/types/index.ts` *(Modify, `227` LOC)* — Narrow `BespokePackaging` to `'WOODEN_BOX'`.
4. `src/lib/bespoke.ts`, `src/lib/bespoke-reducer.ts`, `src/lib/bespoke-draft-store.ts`, `src/lib/account-validation.ts`, `src/lib/account-formulas-data.ts`, `src/lib/whatsapp.ts` *(Modify)* — Zero out packaging fee (`Rp 0`), remove dual-box state action, coerce legacy drafts/rows safely, enforce `'WOODEN_BOX'` on saves, and update WhatsApp summary text.
5. `src/lib/i18n/bespoke-types.ts`, `src/lib/i18n/bespoke.ts`, `src/lib/i18n/auth-types.ts`, `src/lib/i18n/auth-portal.ts` *(Modify)* — Replace coffret/mahogany strings with `Wooden Box Packaging` copy.
6. `src/components/bespoke/BespokeCoordinator.tsx`, `src/components/bespoke/ReviewStep.tsx`, `src/components/auth/AccountSavedFormulaCard.tsx`, `src/components/admin/settings/WhatsAppPreviewPanel.tsx` *(Modify)* — Render read-only showcase card with `packaging.webp`, remove selector buttons/surcharge branches, and update archive/preview displays.
7. `tests/bespoke.test.ts`, `tests/account-portal.test.ts`, `tests/storefront-navigation-cache.test.ts`, `docs/SESSION_STATE.md` *(Modify)* — Update expectations, add legacy-draft coercion & packaging card tests, and log completion.

### Explicit Do-Not-Touch List (with Reasons)
- **`package.json`:** Do NOT install `sharp` or any runtime/dev package permanently (`ADR-0044` allows one-off CLI/temp usage only if needed, reverting/keeping `package.json` untouched).
- **`src/components/bespoke/BespokeStepperHeader.tsx` & `VesselStep.tsx` / `PyramidStep.tsx` / `HarmonizationStep.tsx`:** Step 4 stays `Archival Review`; packaging has never been a separate numbered step.
- **`src/app/bespoke/page.tsx` & `src/app/(storefront)/bespoke/page.tsx`:** Route static `○` rendering stays untouched; `next/image` inside `'use client'` `ReviewStep.tsx` serves static `/images/brand/packaging.webp` seamlessly.
- **`src/lib/store-settings*.ts` & `/admin/settings` WA templates (`bespokeOrderIntro`, `bespokeOrderClosing`):** Global WA framing config (`ADR-0059`) stays unaffected.

---

## 2. Numbered Execution Order

1. Convert `public/images/brand/packaging.jpeg` to `public/images/brand/packaging.webp` (`<= 1200px` wide, WebP `q=0.82`) and delete `public/images/brand/packaging.jpeg`.
2. Update SQL baseline (`20261203000001`, `dashboard-bootstrap.sql`) and add `20261204000001_wooden_box_bespoke_packaging.sql`.
3. Update `src/types/index.ts` and failing tests first (`tests/bespoke.test.ts`, `tests/account-portal.test.ts`, `tests/storefront-navigation-cache.test.ts`).
4. Update pure logic & persistence (`bespoke.ts`, `bespoke-reducer.ts`, `bespoke-draft-store.ts`, `account-validation.ts`, `account-formulas-data.ts`, `whatsapp.ts`).
5. Update i18n dictionaries (`bespoke-types.ts`, `bespoke.ts`, `auth-types.ts`, `auth-portal.ts`) and UI components (`BespokeCoordinator.tsx`, `ReviewStep.tsx`, `AccountSavedFormulaCard.tsx`, `WhatsAppPreviewPanel.tsx`).
6. Run `npm run drift:check`, full `npm test`, `npx eslint` on edited files, and `npm run build:check`; update `docs/SESSION_STATE.md` and `docs/adr/README.md`.

---

## 3. Exact Change Instructions

### Step 1 — Convert `packaging.jpeg` to `.webp` (`public/images/brand/`)
Current file verified: `public/images/brand/packaging.jpeg` (`1200x1600`, `273K`, JPEG).

Convert using temporary/npx `sharp` (keeping `package.json` & `package-lock.json` untouched per `ADR-0044`):
```bash
# Example via temporary scratch sharp install or sharp-cli (verify package.json untouched afterwards)
node --input-type=module -e "
import sharp from 'sharp';
await sharp('public/images/brand/packaging.jpeg')
  .rotate()
  .resize({ width: 1200, withoutEnlargement: true })
  .webp({ quality: 82 })
  .toFile('public/images/brand/packaging.webp');
"
rm public/images/brand/packaging.jpeg
ls -lh public/images/brand/packaging.webp
```

### Step 2 — SQL Baseline & Idempotent Upgrade Migration

1. **`supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql:20`** and **`supabase/dashboard-bootstrap.sql:356`**
   - **Current snippet:**
     ```sql
       box_packaging TEXT NOT NULL DEFAULT 'RIGID_COFFRET' CHECK (box_packaging IN ('RIGID_COFFRET', 'MAHOGANY_WOOD')),
     ```
   - **Replace with:**
     ```sql
       box_packaging TEXT NOT NULL DEFAULT 'WOODEN_BOX' CHECK (box_packaging IN ('WOODEN_BOX')),
     ```

2. **Create `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql`:**
   ```sql
   -- Cutover saved bespoke box_packaging constraint to single complimentary WOODEN_BOX (ADR-0064)
   BEGIN;

   DO $$
   DECLARE
     rec RECORD;
   BEGIN
     IF to_regclass('public.customer_bespoke_formulas') IS NOT NULL THEN
       FOR rec IN
         SELECT conname
         FROM pg_constraint
         WHERE conrelid = 'public.customer_bespoke_formulas'::regclass
           AND contype = 'c'
           AND pg_get_constraintdef(oid) ILIKE '%box_packaging%'
       LOOP
         EXECUTE format('ALTER TABLE public.customer_bespoke_formulas DROP CONSTRAINT %I', rec.conname);
       END LOOP;

       UPDATE public.customer_bespoke_formulas
       SET box_packaging = 'WOODEN_BOX'
       WHERE box_packaging <> 'WOODEN_BOX';

       ALTER TABLE public.customer_bespoke_formulas
         ALTER COLUMN box_packaging SET DEFAULT 'WOODEN_BOX';

       ALTER TABLE public.customer_bespoke_formulas
         ADD CONSTRAINT customer_bespoke_formulas_box_packaging_check
         CHECK (box_packaging IN ('WOODEN_BOX'));
     END IF;
   END $$;

   COMMIT;
   ```

### Step 3 — SSOT Types, Pure Domain Logic, Validation & WhatsApp

1. **`src/types/index.ts:183`:**
   - **Current:** `export type BespokePackaging = 'RIGID_COFFRET' | 'MAHOGANY_WOOD';`
   - **Replace with:** `export type BespokePackaging = 'WOODEN_BOX';`

2. **`src/lib/bespoke.ts:202`:**
   - **Current:**
     ```ts
       const packagingFee = formula.boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0;
     ```
   - **Replace with:**
     ```ts
       const packagingFee = 0;
     ```

3. **`src/lib/bespoke-reducer.ts:28,40,102-103`:**
   - **Current:**
     ```ts
       | { type: 'ADJUST_RATIO'; tier: 'top' | 'heart' | 'base'; value: number }
       | { type: 'SET_PACKAGING'; packaging: BespokePackaging }
       | { type: 'RESTORE_STATE'; state: BespokeState };
     ```
     ```ts
       ratios: { top: 25, heart: 45, base: 30 },
       boxPackaging: 'RIGID_COFFRET',
     };
     ```
     ```ts
         case 'SET_PACKAGING':
           return { ...state, formula: { ...state.formula, boxPackaging: action.packaging } };
     ```
   - **Changes:** Remove `{ type: 'SET_PACKAGING'; ... }` and unused `BespokePackaging` import; set `boxPackaging: 'WOODEN_BOX'`; remove `case 'SET_PACKAGING':` branch.

4. **`src/lib/bespoke-draft-store.ts:4,17,57-59`:**
   - **Current:**
     ```ts
     const VALID_PACKAGING: BespokePackaging[] = ['RIGID_COFFRET', 'MAHOGANY_WOOD'];
     ```
     ```ts
       const boxPackaging = VALID_PACKAGING.includes(f.boxPackaging as BespokePackaging)
         ? (f.boxPackaging as BespokePackaging)
         : 'RIGID_COFFRET';
     ```
   - **Replace with:** Remove `VALID_PACKAGING` and set `const boxPackaging: BespokePackaging = 'WOODEN_BOX';` (automatically coercing legacy `'RIGID_COFFRET'` / `'MAHOGANY_WOOD'` drafts without losing user notes/ratios).

5. **`src/lib/account-validation.ts:33`:**
   - **Current:** `const PACKAGINGS: ReadonlyArray<BespokePackaging> = ['RIGID_COFFRET', 'MAHOGANY_WOOD'];`
   - **Replace with:** `const PACKAGINGS: ReadonlyArray<BespokePackaging> = ['WOODEN_BOX'];`

6. **`src/lib/account-formulas-data.ts:58`:**
   - **Current:** `boxPackaging: (row.box_packaging as BespokePackaging) || 'RIGID_COFFRET',`
   - **Replace with:** `boxPackaging: 'WOODEN_BOX',` (cleanly normalizing any legacy DB row until `20261204000001` runs; keep `BespokePackaging` import only if used or remove if unused).

7. **`src/lib/whatsapp.ts:167`:**
   - **Current:**
     ```ts
     • Kemasan: ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'Mahogany Wood Box' : 'Atelier Rigid Coffret Box'}
     ```
   - **Replace with:**
     ```ts
     • Kemasan: Wooden Box Packaging
     ```

### Step 4 — Bilingual Dictionaries (`src/lib/i18n/`)

1. **`src/lib/i18n/bespoke-types.ts:90-105` (`BespokeMessages['review']`):**
   - **Current snippet:**
     ```ts
       packagingLabel: string;
       rigidTitle: string;
       includedBadge: string;
       rigidDesc: string;
       mahoganyTitle: string;
       mahoganyDesc: string;
       formulaSummaryTitle: string;
       extraitLabel: string;
       edpLabel: string;
       priceBreakdownTitle: string;
       extraitSurcharge: string;
       preciousNote: (noteName: string) => string;
       mahoganyItem: string;
     ```
   - **Replace with:**
     ```ts
       packagingLabel: string;
       woodenBoxTitle: string;
       includedBadge: string;
       woodenBoxDesc: string;
       woodenBoxAlt: string;
       formulaSummaryTitle: string;
       extraitLabel: string;
       edpLabel: string;
       priceBreakdownTitle: string;
       extraitSurcharge: string;
       preciousNote: (noteName: string) => string;
       woodenBoxItem: string;
     ```

2. **`src/lib/i18n/bespoke.ts:99-114` (`en.review`) & `214-229` (`id.review`):**
   - **Replace `en.review` packaging keys:**
     ```ts
       packagingLabel: 'Archival Box Packaging',
       woodenBoxTitle: 'Wooden Box Packaging',
       includedBadge: 'Included',
       woodenBoxDesc: 'Hand-finished botanical wooden presentation box sealed with the crimson FGR wax emblem.',
       woodenBoxAlt: 'FGR Parfums Wooden Box Packaging with crimson wax seal',
       ...
       woodenBoxItem: 'Wooden Box Packaging',
     ```
   - **Replace `id.review` packaging keys:**
     ```ts
       packagingLabel: 'Kemasan Kotak Arsip',
       woodenBoxTitle: 'Wooden Box Packaging',
       includedBadge: 'Termasuk',
       woodenBoxDesc: 'Kotak kayu berfinishing tangan dengan segel lilin emblem merah khas FGR Atelier.',
       woodenBoxAlt: 'Kemasan Wooden Box Packaging FGR Parfums dengan segel lilin merah',
       ...
       woodenBoxItem: 'Wooden Box Packaging',
     ```

3. **`src/lib/i18n/auth-types.ts:71-72` & `src/lib/i18n/auth-portal.ts:103-104,173-174`:**
   - Replace `packagingRigid` & `packagingMahogany` in `AuthPortalMessages['formulasSection']` with:
     ```ts
       packagingWoodenBox: string;
     ```
   - In both `en` and `id` dictionaries inside `src/lib/i18n/auth-portal.ts`:
     ```ts
       packagingWoodenBox: 'Wooden Box Packaging',
     ```

### Step 5 — UI Components (`BespokeCoordinator.tsx`, `ReviewStep.tsx`, `AccountSavedFormulaCard.tsx`, `WhatsAppPreviewPanel.tsx`)

1. **`src/components/bespoke/BespokeCoordinator.tsx:7,126-129,225-237`:**
   - Remove `BespokePackaging` type import (unused after drop).
   - Delete lines 126–129 (`handleSelectPackaging`).
   - Remove `onSelectPackaging={handleSelectPackaging}` from `<ReviewStep ... />` on line 228.

2. **`src/components/bespoke/ReviewStep.tsx:4-34,67-109,163-173`:**
   - Import `Image` from `'next/image'`. Remove unused `BespokePackaging` import and `onSelectPackaging` from `ReviewStepProps` and props destructuring.
   - Replace the 2-button packaging grid (`lines 67-109`) with a single read-only archival showcase card:
     ```tsx
     {/* Included Archival Packaging */}
     <div className="space-y-2.5">
       <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
         {rv.packagingLabel}
       </span>
       <div className="flex items-center gap-4 rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3.5">
         <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)]">
           <Image
             src="/images/brand/packaging.webp"
             alt={rv.woodenBoxAlt}
             fill
             sizes="64px"
             className="object-cover"
           />
         </div>
         <div className="min-w-0 flex-1 space-y-1">
           <div className="flex flex-wrap items-center justify-between gap-2">
             <span className="font-serif text-sm font-medium text-[var(--ink)]">
               {rv.woodenBoxTitle}
             </span>
             <span className="rounded-full border border-[var(--gold-border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--gold-strong)]">
               {rv.includedBadge}
             </span>
           </div>
           <p className="text-xs leading-relaxed text-[var(--muted)]">
             {rv.woodenBoxDesc}
           </p>
         </div>
       </div>
     </div>
     ```
   - Inside **Price Breakdown**, replace lines 163–168 (`{pricing.packagingSurcharge > 0 && ...}`) with a complimentary row right above `recipeCardItem`:
     ```tsx
     <div className="flex justify-between text-xs text-[var(--muted)]">
       <span>{rv.woodenBoxItem}</span>
       <span className="font-mono text-[var(--muted)]">{rv.recipeCardFree}</span>
     </div>
     ```
   - *(Compliance note: Notice `--gold-strong` on `--bg` and `--gold-soft` per `ADR-0035` contrast rules, and `ReviewStep.tsx` shrinks cleanly to ~`228` LOC `<= 250`.)*

3. **`src/components/auth/AccountSavedFormulaCard.tsx:95`:**
   - **Current:** `{record.boxPackaging === 'MAHOGANY_WOOD' ? f.packagingMahogany : f.packagingRigid}`
   - **Replace with:** `{f.packagingWoodenBox}`

4. **`src/components/admin/settings/WhatsAppPreviewPanel.tsx:65`:**
   - **Current:** `boxPackaging: 'RIGID_COFFRET' as const,`
   - **Replace with:** `boxPackaging: 'WOODEN_BOX' as const,`

### Step 6 — Update Tests (`tests/`)

1. **`tests/bespoke.test.ts:35,41,65-84,130-141,282`:**
   - Update all fixture `boxPackaging` values to `'WOODEN_BOX'`.
   - Update line 65 test (`applies surcharges for precious ingredients and keeps wooden box packaging complimentary at Rp 0`):
     - `boxPackaging: 'WOODEN_BOX'`, `assert.equal(pricing.packagingSurcharge, 0)`, and assert `pricing.totalPrice === 469000` (`319000 + 50000 + 100000`).
   - Add assertion in `generateBespokeOrderText`: `assert.ok(text.includes('Kemasan: Wooden Box Packaging'));`.
2. **`tests/account-portal.test.ts:157,164-165,229`:**
   - Update `boxPackaging` fixtures to `'WOODEN_BOX'`; update line 164–165 expected total to `419000` (`319k + 50k extrait + 50k Oud Kalimantan + 0` Wooden Box Packaging); verify legacy `'MAHOGANY_WOOD'` formula save payload is rejected cleanly by `validateSaveBespokeFormulaInput`.
3. **`tests/storefront-navigation-cache.test.ts:41,56`:**
   - Update input test (`boxPackaging: 'WOODEN_BOX'` -> `'WOODEN_BOX'`) AND assert legacy `'MAHOGANY_WOOD'` / `'RIGID_COFFRET'` drafts coerce safely to `'WOODEN_BOX'` in `sanitizeBespokeDraft` without wiping notes/ratios.

---

## 4. Acceptance Criteria Checklist

- [x] `public/images/brand/packaging.webp` created and `public/images/brand/packaging.jpeg` removed (`package.json` untouched).
- [x] `20261204000001_wooden_box_bespoke_packaging.sql`, updated `20261203000001`, and `dashboard-bootstrap.sql` enforce `WOODEN_BOX`.
- [x] `grep -rnE "RIGID_COFFRET|MAHOGANY_WOOD|Rigid Coffret|Mahogany" src/ tests/` returns `0` matches.
- [x] `npx eslint src/components/bespoke/BespokeCoordinator.tsx src/components/bespoke/ReviewStep.tsx src/components/auth/AccountSavedFormulaCard.tsx src/components/admin/settings/WhatsAppPreviewPanel.tsx` exits `0`.
- [x] `npm run drift:check` passes (`0` drift, every `src/` file `<= 250` LOC, zero emojis).
- [x] `npm test` passes (`0` failures).
- [x] `npm run build:check` exits `0` (`/` and `/bespoke` remain `○` Static).
- [x] `docs/SESSION_STATE.md` and `docs/adr/README.md` (`ADR-0064`) updated after verification passes.



