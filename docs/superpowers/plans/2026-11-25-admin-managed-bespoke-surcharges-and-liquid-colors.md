# Implementation Plan: Admin-Managed Bespoke Surcharges, Custom Liquid Colors & Bespoke Visibility

**Date:** 2026-11-25  
**Status:** Implemented & Verified  
**Spec:** `docs/superpowers/specs/2026-11-25-admin-managed-bespoke-surcharges-and-liquid-colors-design.md`  
**Refs:** ADR-0028, ADR-0021, ADR-0025, ADR-0026

---

## 1. File Manifest & Complexity Budget (< 250 LOC Guard)

| File Path | Action | Est. LOC | Responsibility |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql` | Create | ~35 LOC | Additive `fragrance_notes` columns + idempotent `CHECK` constraints |
| `src/types/index.ts` | Modify | ~242 LOC | Extend `FragranceNote` with `bespokeSurcharge`, `liquidColor`, `isBespokeActive` |
| `src/lib/bespoke-colors.ts` | Modify | ~112 LOC | Prioritize `liquidColor` override; add `musk` & `aromatic` family fallbacks |
| `src/lib/bespoke.ts` | Modify | ~224 LOC | Dynamic `bespokeSurcharge` resolution from `notesCatalog` |
| `src/lib/note-defaults.ts` | Create | ~85 LOC | Extracted seed builder (`0` initial surcharge) + surcharge/hex validators |
| `src/lib/notes-data.ts` | Modify | ~195 LOC | Map & persist `bespoke_surcharge`, `liquid_color`, `is_bespoke_active` cleanly |
| `src/actions/notes.ts` | Modify | ~43 LOC | Append `revalidatePath('/bespoke')` in `revalidateAllNotePaths` |
| `src/components/admin/notes/NoteBespokeFields.tsx` | Create | ~110 LOC | Modular surcharge Rupiah input, color picker + swatches + `"Otomatis"`, bespoke toggle |
| `src/components/admin/notes/FragranceNoteModal.tsx` | Modify | ~182 LOC | Compose `NoteBespokeFields` into Admin create/edit form |
| `src/components/admin/notes/FragranceNoteTable.tsx` | Modify | ~172 LOC | Render color swatch dot, dynamic surcharge badge, and bespoke visibility pill |
| `src/app/bespoke/page.tsx` | Modify | ~59 LOC | Filter `isBespokeActive !== false` before rendering `BespokeCoordinator` |
| `src/components/bespoke/PyramidNoteCard.tsx` | Modify | ~80 LOC | Dynamic `+{N}rb` surcharge badge and ingredient liquid swatch dot |
| `tests/notes.test.ts` | Modify | ~115 LOC | Unit tests for new defaults (`0`), validation guards, & custom hex updates |
| `tests/bespoke.test.ts` | Modify | ~275 LOC | Unit tests for dynamic surcharge summing & explicit `liquidColor` override |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: SQL Migration, SSOT Extension & Pure Calculation Logic (Test-First)
- [x] **1.1 Postgres Migration (`supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql`):**
  - Idempotent `ADD COLUMN IF NOT EXISTS` (`description`, `olfactory_family`, `bespoke_surcharge INT NOT NULL DEFAULT 0`, `liquid_color TEXT`, `is_bespoke_active BOOLEAN NOT NULL DEFAULT true`) + `DO $$ ... pg_constraint` checks.
- [x] **1.2 SSOT Domain Model (`src/types/index.ts`):**
  - Extend `FragranceNote` cleanly while verifying `< 250 LOC` (or split `Bespoke*` into `src/types/bespoke.ts` if combined with ADR-0027 exceeds 248 LOC).
- [x] **1.3 Pure Color & Surcharge Engines (`src/lib/bespoke-colors.ts`, `src/lib/bespoke.ts`):**
  - Prioritize `note.liquidColor` in `getIngredientColor()` + add `musk` (`#D6D3D1`) & `aromatic` (`#6366F1`).
  - Resolve `bespokeSurcharge` directly from `notesCatalog` in `calculateBespokePrice()` (retaining legacy `PRECIOUS_NOTE_NAMES` fallback only when `notesCatalog === undefined`).
- [x] **1.4 Unit Tests (`tests/bespoke.test.ts`):** Verify custom hex overrides, `musk`/`aromatic` fallbacks, arbitrary Rupiah surcharge summing, and `0` default pricing when catalog passed.
  - **Verification Gate 1:** `node --experimental-strip-types --test tests/bespoke.test.ts && npm run drift:check`.

### Phase 2: Notes Data Layer, Validators & Cache Revalidation
- [x] **2.1 Helper Extraction (`src/lib/note-defaults.ts`):**
  - Extract `buildInitialNotes()` (`bespokeSurcharge: 0`, `liquidColor: null`, `isBespokeActive: true`), `normalizeNoteBespokeFields()` (enforcing `bespokeSurcharge >= 0` & `^#[0-9A-Fa-f]{6}$` | `null`), and `inferOlfactoryFamily()`.
- [x] **2.2 Persistence & Mapper (`src/lib/notes-data.ts`):**
  - Read & upsert `bespoke_surcharge`, `liquid_color`, `is_bespoke_active` in Supabase query/mutations and `memoryNotesStore`.
- [x] **2.3 Revalidation (`src/actions/notes.ts`) & Tests (`tests/notes.test.ts`):**
  - Add `revalidatePath('/bespoke')` in `revalidateAllNotePaths()`.
  - Add unit tests confirming defaults (`0` surcharge, `null` color, `true` active), validation rejection on negative surcharge / bad hex, and persistence updates.
  - **Verification Gate 2:** `node --experimental-strip-types --test tests/notes.test.ts && npm run drift:check`.

### Phase 3: Admin UI (`/admin/notes`) & Bespoke Storefront Integration (`/bespoke`)
- [x] **3.1 Admin Bespoke Fieldset (`src/components/admin/notes/NoteBespokeFields.tsx` & `FragranceNoteModal.tsx`):**
  - Build modular fieldset with flexible IDR number input (`min={0} step={5000}`), native `<input type="color">` + atelier preset swatches + `"Otomatis"` reset, and `<Checkbox label="Aktif di Peracikan Bespoke" />`.
- [x] **3.2 Admin Table (`src/components/admin/notes/FragranceNoteTable.tsx`):**
  - Add tincture color dot beside note name and fee/status indicator (`+Rp ...` / `Nonaktif Bespoke`).
- [x] **3.3 Storefront Filtering & Card Display (`src/app/bespoke/page.tsx`, `PyramidNoteCard.tsx`):**
  - Filter `activeNotes` by `isBespokeActive !== false`.
  - Render dynamic `+Nrb` badge and liquid swatch dot on `PyramidNoteCard.tsx`.
  - **Verification Gate 3:** `npm run drift:check && npm test && npm run build:check`.

---

## 3. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| `<input type="color">` defaults empty values to `#000000` causing unintended dark overrides | Track `liquidColor: string \| null` separately in React state; color picker only writes hex on explicit change or preset click, while `"Otomatis"` sets `null`. |
| Product Form auto-upsert (`note-persistence.ts`) omits new fields | Postgres defaults (`0`, `NULL`, `true`) guarantee `{ name }` upserts succeed cleanly without altering `note-persistence.ts`. |
| `src/types/index.ts` (239 LOC) exceeding 250 LOC when paired with ADR-0027 | Re-export domain slices cleanly (keep `index.ts <= 245 LOC` or split bespoke types into `src/types/bespoke.ts`). |  
