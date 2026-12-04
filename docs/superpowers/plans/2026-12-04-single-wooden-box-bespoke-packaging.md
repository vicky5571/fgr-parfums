# Single Complimentary Bespoke Wooden Box Packaging Implementation Plan

- **Date:** 2026-12-04
- **Status:** Completed
- **Spec:** [docs/superpowers/specs/2026-12-04-single-wooden-box-bespoke-packaging-design.md](../specs/2026-12-04-single-wooden-box-bespoke-packaging-design.md)
- **ADR:** [docs/adr/0064-single-wooden-box-bespoke-packaging.md](../../adr/0064-single-wooden-box-bespoke-packaging.md)
- **Handover:** [docs/superpowers/plans/handover-single-wooden-box-bespoke-packaging.md](handover-single-wooden-box-bespoke-packaging.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Phased Implementation Plan

### Phase 1: Static Asset Optimization & SQL Migrations
- [x] Convert `public/images/brand/packaging.jpeg` (`1200x1600`, `273 KB`) to `public/images/brand/packaging.webp` (`q=0.82`, EXIF auto-oriented via one-off local `sharp` without modifying `package.json`) and remove `public/images/brand/packaging.jpeg`.
- [x] Update `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` and `supabase/dashboard-bootstrap.sql` (`DEFAULT 'WOODEN_BOX' CHECK (box_packaging IN ('WOODEN_BOX'))`), and create idempotent follow-up migration `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql`.
- [x] **Verification Gate 1:** Verify `public/images/brand/packaging.webp` renders intact with `ls -lh` (`< 273 KB`), `packaging.jpeg` is gone, and SQL scripts parse cleanly without syntax drift.

### Phase 2: SSOT Types, Pure Domain Logic, Validation & Tests First (TDD)
- [x] Update [tests/bespoke.test.ts](../../../tests/bespoke.test.ts), [tests/account-portal.test.ts](../../../tests/account-portal.test.ts), and [tests/storefront-navigation-cache.test.ts](../../../tests/storefront-navigation-cache.test.ts) first to reflect `boxPackaging: 'WOODEN_BOX'`, `packagingSurcharge === 0`, legacy draft coercion, and rejection of legacy strings in save validation.
- [x] Update `BespokePackaging = 'WOODEN_BOX'` in `src/types/index.ts`.
- [x] Update `calculateBespokePrice` (`packagingSurcharge: 0`), `bespoke-reducer.ts`, `bespoke-draft-store.ts`, `account-validation.ts`, `account-formulas-data.ts`, and `whatsapp.ts` (`• Kemasan: Wooden Box Packaging`).
- [x] **Verification Gate 2:** Run targeted Node tests (`tests/bespoke.test.ts`, `tests/account-portal.test.ts`, `tests/storefront-navigation-cache.test.ts`, `tests/whatsapp.test.ts`) and verify `0` failures.

### Phase 3: Bilingual Dictionaries & UI Presentation Layer
- [x] Update `bespoke-types.ts`, `bespoke.ts`, `auth-types.ts`, and `auth-portal.ts` (`Wooden Box Packaging` in EN & ID, zero empty strings, zero legacy coffret/mahogany keys).
- [x] Remove `handleSelectPackaging` / `onSelectPackaging` from `BespokeCoordinator.tsx` (`239` LOC) and replace selector buttons + conditional surcharge row in `ReviewStep.tsx` (`226` LOC) with a single read-only archival showcase card featuring `<Image src="/images/brand/packaging.webp" ... />` and complimentary breakdown item.
- [x] Update `AccountSavedFormulaCard.tsx` (`f.packagingWoodenBox`) and `WhatsAppPreviewPanel.tsx` (`SAMPLE_FORMULA.boxPackaging: 'WOODEN_BOX'`).
- [x] **Verification Gate 3:** Inspect rendered diff across modified UI files (`npx eslint` on edited TSX/TS files, zero stale `'RIGID_COFFRET'` / `'MAHOGANY_WOOD'` matches via `grep`).

### Phase 4: Full Verification Gates & Session Handoff
- [x] Check `grep -rnE "RIGID_COFFRET|MAHOGANY_WOOD|Rigid Coffret|Mahogany" src/ tests/` returns zero matches (beyond explicit legacy-draft/migration recovery comments if any; zero in active types/tests).
- [x] Run `npm run drift:check && npm test && npm run build:check` (`0` drift, `< 250` LOC across every `src/` file, `0` test failures, `next build` exit `0`, `/` & `/bespoke` `○` Static).
- [x] Update [docs/SESSION_STATE.md](../../SESSION_STATE.md) and mark `ADR-0064` status `Accepted & Implemented` in [docs/adr/README.md](../../adr/README.md).

---

## 2. File Manifest & LOC Estimates

| File Path | Action | Current -> Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `public/images/brand/packaging.webp` | Create (replace `.jpeg`) | Binary (`< 273 KB`) | Optimized portrait WebP photo of wooden box with wax seal |
| `supabase/migrations/20261203000001_customer_profile_and_bespoke_formulas.sql` | Modify | `49` -> `49` | Default `'WOODEN_BOX'` & check constraint for fresh DB setup |
| `supabase/migrations/20261204000001_wooden_box_bespoke_packaging.sql` | Create | `~22` | Idempotent upgrade migration for live DBs |
| `supabase/dashboard-bootstrap.sql` | Modify | `1019` | Sync consolidated bootstrap schema default & check |
| `src/types/index.ts` | Modify | `227` -> `227` | Single `BespokePackaging = 'WOODEN_BOX'` |
| `src/lib/bespoke.ts` | Modify | `234` -> `233` | Force `packagingFee = 0` (`packagingSurcharge: 0`) |
| `src/lib/bespoke-reducer.ts` | Modify | `109` -> `105` | Default `'WOODEN_BOX'`, drop unused `SET_PACKAGING` action |
| `src/lib/bespoke-draft-store.ts` | Modify | `122` -> `120` | Normalize any draft `boxPackaging` cleanly to `'WOODEN_BOX'` |
| `src/lib/account-validation.ts` | Modify | `208` -> `208` | Allow `'WOODEN_BOX'` only in save input validator |
| `src/lib/account-formulas-data.ts` | Modify | `229` -> `229` | Coerce persisted DB rows cleanly to `'WOODEN_BOX'` |
| `src/lib/whatsapp.ts` | Modify | `194` -> `194` | Print `• Kemasan: Wooden Box Packaging` |
| `src/lib/i18n/bespoke-types.ts` & `bespoke.ts` | Modify | `113` / `238` | `woodenBoxTitle/Desc/Alt/Item` & `Included (Complimentary)` copy |
| `src/lib/i18n/auth-types.ts` & `auth-portal.ts` | Modify | `135` / `202` | `packagingWoodenBox` in EN & ID |
| `src/components/bespoke/BespokeCoordinator.tsx` | Modify | `245` -> `~239` | Remove `handleSelectPackaging` & prop pass-through |
| `src/components/bespoke/ReviewStep.tsx` | Modify | `243` -> `~228` | Read-only showcase card with `packaging.webp` & complimentary row |
| `src/components/auth/AccountSavedFormulaCard.tsx` | Modify | `162` -> `162` | Display `f.packagingWoodenBox` cleanly |
| `src/components/admin/settings/WhatsAppPreviewPanel.tsx` | Modify | `148` -> `148` | Sample preview `'WOODEN_BOX'` |
| `tests/{bespoke,account-portal,storefront-navigation-cache}.test.ts` | Modify | — | Align test fixtures & add legacy draft coercion assertion |

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Pre-existing Supabase `customer_bespoke_formulas` rows or constraint block `'WOODEN_BOX'` inserts | `20261204000001_wooden_box_bespoke_packaging.sql` dynamically locates and drops any existing `box_packaging` check constraint, converts rows to `'WOODEN_BOX'`, and re-applies `CHECK (box_packaging IN ('WOODEN_BOX'))`. |
| Returning browsers still holding `boxPackaging: 'MAHOGANY_WOOD'` in `sessionStorage` | `sanitizeBespokeDraft` maps any non-`'WOODEN_BOX'` value directly to `'WOODEN_BOX'` rather than discarding the draft formula. |
| Raw `packaging.jpeg` (`1200x1600`) shipped or accidentally left unused in git | Explicitly convert to `.webp` via temporary one-off `sharp` invocation (`package.json` untouched) and delete `public/images/brand/packaging.jpeg` in Step 1. |

