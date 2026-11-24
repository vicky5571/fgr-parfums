# ADR-0028: Admin-Managed Bespoke Surcharges & Custom Liquid Colors on Master Fragrance Notes

- **Status:** Accepted
- **Date:** 2026-11-25
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0021, ADR-0025, ADR-0026

---

## 1. Context & Business Problem

In ADR-0025 and ADR-0026, `/bespoke` fetches selectable master ingredients dynamically from `getAllNotesWithUsage()` (`/admin/notes` / `public.fragrance_notes`). However, two operational behaviors remain hardcoded in application source files:

1. **Hardcoded Surcharges (`PRECIOUS_NOTE_NAMES` in `src/lib/bespoke.ts`):**
   - `calculateBespokePrice()` and `PyramidNoteCard.tsx` check against four static strings (`'Oud Kalimantan'`, `'Pure Damask Rose'`, `'Cendana Kupang'`, `'Nilam Tua'`) and hardcode `surcharge = 50000` (`+50rb` badge).
   - Meanwhile, the actual seeded master notes in `src/lib/mock-data.ts` and `supabase/seed.sql` are named `'Oud'`, `'Damask Rose'`, `'Patchouli'`, and `'Taif Rose'`. Because none of these contain the longer hardcoded strings, **no seeded note currently triggers any precious surcharge or badge**, and store admins cannot configure bespoke pricing per ingredient from `/admin/notes`.
2. **Code-Only Liquid Colors (`INGREDIENT_COLOR_MAP` in `src/lib/bespoke-colors.ts`):**
   - Visual liquid hues for bespoke bottle layers depend exclusively on hardcoded name substrings and olfactory family fallbacks. Admins cannot specify or tune the liquid hex tint of a new master note from `/admin/notes`, and two existing `COMMON_FAMILIES` (`Musky`, `Aromatic`) currently fall back to generic amber gold instead of dedicated tones.
3. **Cache Invalidation & Schema Sync Gaps:**
   - `src/actions/notes.ts` (`revalidateAllNotePaths()`) revalidates `/admin/notes`, `/catalog`, and `/`, omitting `/bespoke`.
   - `supabase/migrations/20261116000001_create_catalog_schema.sql` only creates `id`, `name`, `created_at` on `public.fragrance_notes`, missing explicit DDL columns for `description` and `olfactory_family` already expected by `src/lib/notes-data.ts`.

**Technical Constraints:**
- `src/lib/note-persistence.ts` auto-upserts master notes using only `{ name }` during catalog product saves—new columns must never fail `NOT NULL` upserts.
- Every file under `src/` must remain strictly `< 250 LOC` (`scripts/drift-check.ts`), including `src/types/index.ts` (currently 239 LOC), `src/lib/notes-data.ts` (213 LOC), `FragranceNoteModal.tsx` (155 LOC), and `src/lib/bespoke.ts` (218 LOC).
- Maintain zero external runtime dependencies and full compatibility with offline in-memory fallback.

---

## 2. Options Considered

### Option 1: Additive Columns on `public.fragrance_notes` + Curated Fallback Chain (Chosen)
- Extend `public.fragrance_notes` cleanly using idempotent `ADD COLUMN IF NOT EXISTS` statements with safe defaults:
  - `description TEXT` and `olfactory_family TEXT` (closing the ADR-0021 SQL migration gap).
  - `bespoke_surcharge INT NOT NULL DEFAULT 0 CHECK (bespoke_surcharge >= 0)`.
  - `liquid_color TEXT NULL CHECK (liquid_color IS NULL OR liquid_color ~ '^#[0-9A-Fa-f]{6}$')`.
  - Optionally `is_bespoke_active BOOLEAN NOT NULL DEFAULT true`.
- Resolve bespoke surcharge directly from `note.bespokeSurcharge` (looked up via `notesCatalog` already passed to `calculateBespokePrice()` and `PyramidNoteCard`), removing fixed `+50rb` / hardcoded list dependency once catalog is present.
- Resolve liquid color via deterministic fallback chain: `note.liquidColor` (explicit admin override) $\rightarrow$ `INGREDIENT_COLOR_MAP` (seeded tinctures) $\rightarrow$ `olfactoryFamily` fallback (extended to cover `Musky` & `Aromatic`) $\rightarrow$ `#EAB308`.
- Add `revalidatePath('/bespoke')` inside `src/actions/notes.ts`.

### Option 2: Separate `public.bespoke_note_settings` 1:1 Table
- Keep bespoke surcharges and hex colors in a satellite table referencing `public.fragrance_notes(id)` via foreign key, joining on every `/bespoke` and `/admin/notes` query.
- Avoids touching catalog schema, but forces additional SQL joins, extra RLS policies, and dual in-memory stores for 2–3 scalar attributes (high cognitive/LOC cost violating YAGNI).

### Option 3: Mandatory Schema Columns Without Fallback Logic
- Require explicit hex color & surcharge columns everywhere and strip `INGREDIENT_COLOR_MAP` / fallback lookups cleanly.
- Eliminates code color tables, but creates brittle saves when `persistProductNotes()` creates simple catalog notes (`{ name }`), risking unstyled default hues unless hardcoded defaults are maintained anyway.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Additive Columns + Fallback Chain (Chosen) | Option 2: Separate `bespoke_note_settings` Table | Option 3: Mandatory Columns / No Fallback |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** (1-step admin edits in `/admin/notes`; instant rollback via `NULL` override / `0` surcharge; safe product auto-upserts) | Moderate (requires syncing two tables & memory stores on note delete/rename) | Low (breaks product-form quick note auto-upsert unless defaults duplicated in JS) |
| **Engineering Cost & `< 250 LOC` Budget** | **Low** (zero new joins/RLS policies; additive SSOT + modal edits stay well under `< 250 LOC`) | High (adds persistence mapper, join query, RLS script, dual state management) | Moderate |
| **Data Integrity & Performance** | **Strong** (`CHECK` constraints on `bespoke_surcharge >= 0` & `#RRGGBB` format; zero extra join latency on `fragrance_notes` reads) | Extra join per read | Risk of dull unstyled hues when admins omit optional hex override |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Additive Columns on `public.fragrance_notes` + Curated Fallback Chain**.

### 4.1 Postgres DDL Evolution (`supabase/migrations/20261125000001_extend_fragrance_notes_bespoke_fields.sql`)
- Uses `ADD COLUMN IF NOT EXISTS` in a fast metadata-only migration (no table rewrite in Postgres 11+ when defaults are constant), preserving existing RLS policies (`TO anon` read, `TO authenticated` admin write) on `public.fragrance_notes`.
- Enforces non-negative integer IDR pricing (`INT NOT NULL DEFAULT 0 CHECK (bespoke_surcharge >= 0)`) and optional `#RRGGBB` hex constraint (`TEXT CHECK (liquid_color IS NULL OR liquid_color ~ '^#[0-9A-Fa-f]{6}$')`).

### 4.2 Deterministic Resolution Rules
1. **Surcharge Resolution (`calculateBespokePrice`):** When `notesCatalog` is provided, look up matching note by case-insensitive `name` and read `note.bespokeSurcharge ?? 0`; fall back to legacy `PRECIOUS_NOTE_NAMES` only when `notesCatalog` is omitted (preserving standalone unit-test isolation).
2. **Color Resolution (`getIngredientColor`):** `explicit note.liquidColor` (`#RRGGBB`) $\rightarrow$ `INGREDIENT_COLOR_MAP` curated match $\rightarrow$ `olfactoryFamily` fallback (covering `Citrus`, `Floral`, `Woody`, `Spicy`, `Gourmand`, `Amber / Resin`, `Earthy / Green`, `Musky`, `Aromatic`) $\rightarrow$ `#EAB308`.
3. **Cache Synchronization (`src/actions/notes.ts`):** `revalidateAllNotePaths()` appends `revalidatePath('/bespoke')` alongside `/admin/notes`, `/catalog`, and `/`.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Admins gain autonomous control over rare ingredient surcharges (any Rupiah amount, not locked to `50000`) and liquid tint hex colors directly from `/admin/notes`.
- Closes two silent bugs discovered during audit: hardcoded names not matching seeded notes (`Oud` / `Damask Rose`), and missing `/bespoke` cache revalidation after note mutations.
- Catalog product forms (`persistProductNotes`) continue upserting simple `{ name }` notes cleanly with safe database defaults.

### Accepted Negative Consequences / Technical Debt
- Maintaining `INGREDIENT_COLOR_MAP` alongside DB `liquid_color` keeps curated baseline tinctures in TypeScript until every master note explicitly stores a hex in Postgres.
- Moving bespoke columns onto `fragrance_notes` ties catalog note management and bespoke pricing in one table rather than decoupling them—acceptable at current atelier scale and easy to split later if multi-warehouse pricing emerges.
