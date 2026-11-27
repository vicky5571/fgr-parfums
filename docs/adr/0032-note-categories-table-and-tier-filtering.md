# ADR-0032: Normalized Note Categories Lookup Table & Tier-Scoped Note Availability

- **Status:** Accepted
- **Date:** 2026-11-27
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0021, ADR-0024, ADR-0025, ADR-0028, ADR-0031

---

## 1. Context & Business Problem

In `/bespoke` Stage 02 (`src/components/bespoke/PyramidStep.tsx`), the same unfiltered `activeNotes` catalog array is currently rendered across all three pyramid tabs (`Top Notes`, `Heart Notes`, and `Base Notes`). Consequently:

1. **Unrestricted Volatility Combinations:** Highly volatile top-note ingredients (e.g., *Bergamot*) can be selected as Base Notes, while heavy fixative woods/resins (e.g., *Oud*, *Sandalwood*) can be selected as Top Notes, contradicting real perfumery formulation discipline and client atelier rules.
2. **Missing Tier-Restriction Domain Data:** `public.fragrance_notes` (`ADR-0021`, `ADR-0028`) records `olfactory_family`, `bespoke_surcharge`, `liquid_color`, and `is_bespoke_active`, but stores no structural rule defining which pyramid tier(s) (`All`, `Top`, `Heart`, `Base`) an ingredient is permitted to occupy.
3. **Architectural & Operational Constraints:**
   - The four tier options (`All`, `Top`, `Heart`, `Base`) are fixed by domain rules — **no Admin CRUD route/table management** is wanted for note categories themselves.
   - `persistProductNotes()` (`src/lib/note-persistence.ts`) auto-upserts unseen master notes during retail product saves using `{ name }` only; database constraints must never break `{ name }` upserts.
   - All files under `src/` must remain strictly `< 250 LOC` (`src/types/index.ts` is currently `241` LOC; `FragranceNoteModal.tsx` is `201` LOC; `PyramidStep.tsx` is `223` LOC).
   - Retail product pyramids (`product_notes` / `ADR-0031`) and `/admin/notes` workflows must continue functioning safely offline via `memoryNotesStore` fallback.

---

## 2. Options Considered

### Option 1: Inline `CHECK`-Constrained Column on `public.fragrance_notes`
- Add `note_position TEXT NOT NULL DEFAULT 'ALL' CHECK (note_position IN ('ALL', 'TOP', 'HEART', 'BASE'))` directly on `public.fragrance_notes` with zero lookup table.
- **Pros:** Minimal schema DDL, zero extra RLS policies or FK indexes.
- **Cons:** Keeps the fixed domain list implicit inside constraint strings rather than exposed as a relational lookup entity inspectable via SQL / PostgREST.

### Option 2: Array Column `allowed_tiers TEXT[]` on `public.fragrance_notes`
- Store an array subset of `['TOP', 'HEART', 'BASE']` directly on each row to allow pairs like `Top + Heart`.
- **Pros:** Supports dual-tier combinations (e.g. `Top + Heart`) without a pivot table.
- **Cons:** Adds array validation and multi-checkbox UI complexity when client specification states fixed single selections: `All`, `Top`, `Heart`, `Base`.

### Option 3: Dedicated `public.note_categories` Lookup Table (Seeded, No CRUD UI) + Foreign Key (Chosen)
- Create a normalized PostgreSQL reference table `public.note_categories` keyed cleanly by semantic code (`code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE'))`, `label TEXT NOT NULL`, `display_order SMALLINT NOT NULL DEFAULT 0`), pre-seeded idempotently with `(ALL, All, 0)`, `(TOP, Top, 1)`, `(HEART, Heart, 2)`, `(BASE, Base, 3)`.
- Link `public.fragrance_notes.note_category_code TEXT NOT NULL DEFAULT 'ALL' REFERENCES public.note_categories(code) ON UPDATE CASCADE ON DELETE RESTRICT`, backed by an explicit FK index (`idx_fragrance_notes_note_category_code`).
- Keep `public.note_categories` read-only from the UI/Admin side (`TO anon, authenticated` SELECT policy only, zero CRUD interface), while Admins assign `noteCategory` per note inside `/admin/notes`.
- **Pros:** Explicit relational integrity enforced at the database layer via foreign keys, clean `DEFAULT 'ALL'` compatibility for `{ name }` upserts without magic UUIDs, readable DB values (`TOP`/`HEART`/`BASE`/`ALL`), and ready for Supabase inspection/querying without exposing an extra CRUD admin screen.
- **Cons:** Slightly heavier migration footprint (one additional lookup table + RLS + FK index) for a fixed 4-row enum.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Inline `CHECK` Column | Option 2: `TEXT[]` Allowed Tiers | Option 3: `note_categories` Table + FK (Chosen) |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | High (single-column save, zero extra lookup) | Moderate (requires multi-tier array toggle UI) | **High** (fixed 4-row lookup table; 1-field `<Select>` in `/admin/notes`; zero Admin CRUD UI needed) |
| **Engineering Cost & `< 250 LOC` Budget** | Lowest | Moderate | **Low–Moderate** (1 small migration + `src/types/note-categories.ts` re-export keeps every file `< 250 LOC`) |
| **Data Integrity & Performance** | Strong (`CHECK` constraint) | Moderate (PostgreSQL array containment check) | **Strongest Relational** (`REFERENCES public.note_categories(code)` + FK index + `DEFAULT 'ALL'` upsert safety) |

---

## 4. Decision & Architectural Contracts

We adopt **Option 3: Dedicated `public.note_categories` Lookup Table (Seeded, No CRUD UI) + Foreign Key on `public.fragrance_notes`**.

### 4.1 Postgres DDL, FK Indexing & RLS (`supabase/migrations/20261127000001_create_note_categories.sql`)
1. **Lookup Table `public.note_categories`:**
   - `code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE'))`
   - `label TEXT NOT NULL`
   - `display_order SMALLINT NOT NULL DEFAULT 0`
   - Pre-seeded idempotently via `INSERT ... ON CONFLICT (code) DO NOTHING`:
     `('ALL', 'All', 0)`, `('TOP', 'Top', 1)`, `('HEART', 'Heart', 2)`, `('BASE', 'Base', 3)`.
   - Row-Level Security enabled with read-only public policy (`FOR SELECT TO anon, authenticated USING (true)`). No Admin write/CRUD UI or action mutations exposed.
2. **Foreign Key on `public.fragrance_notes`:**
   - `ALTER TABLE public.fragrance_notes ADD COLUMN IF NOT EXISTS note_category_code TEXT NOT NULL DEFAULT 'ALL'`
   - Named idempotent FK constraint (`pg_constraint` guard): `REFERENCES public.note_categories(code) ON UPDATE CASCADE ON DELETE RESTRICT`.
   - Explicit FK index (`CREATE INDEX IF NOT EXISTS idx_fragrance_notes_note_category_code ON public.fragrance_notes(note_category_code)`), preventing sequential scans on relational joins and updates.
   - Because `DEFAULT 'ALL'` lives on the column, existing `{ name }` upserts inside `persistProductNotes()` (`src/lib/note-persistence.ts`) continue succeeding with zero modification.

### 4.2 SSOT & Pure Tier Filtering (`src/types/note-categories.ts` + `src/types/index.ts`)
- Define `NOTE_CATEGORY_CODES = ['ALL', 'TOP', 'HEART', 'BASE'] as const`, `NoteCategoryCode`, `NoteCategory`, and `NOTE_CATEGORY_OPTIONS` inside `src/types/note-categories.ts` (re-exported via `src/types/index.ts`) so `src/types/index.ts` stays safely `< 250 LOC`.
- Add `noteCategory?: NoteCategoryCode` on `FragranceNote` (defaulting cleanly to `'ALL'` when omitted in mocks or legacy callers).
- Export pure deterministic helper `filterNotesByTier(notes: FragranceNote[], tier: 'top' | 'heart' | 'base'): FragranceNote[]` matching notes where `(note.noteCategory ?? 'ALL') === 'ALL'` or matches the normalized tier code (`TOP`, `HEART`, `BASE`).

### 4.3 Dual Data Access, Revalidation & Resilience
- `src/lib/note-defaults.ts` and `src/lib/notes-data.ts` validate `noteCategory` against `'ALL' | 'TOP' | 'HEART' | 'BASE'`, map `note_category_code` $\leftrightarrow$ `noteCategory`, and store it in `memoryNotesStore` cleanly for offline mode.
- `getAllNoteCategories()` reads `public.note_categories` (falling back seamlessly to `NOTE_CATEGORY_OPTIONS` offline) without exposing mutations.
- `src/actions/notes.ts` (`revalidateAllNotePaths()`) continues revalidating `/admin/notes`, `/catalog`, `/bespoke`, and `/`.
- `/bespoke` (`PyramidStep.tsx`) guards against empty filtered tier tabs (`0` notes available for `Top`, `Heart`, or `Base`) by displaying an informative availability notice rather than silently stalling checkout.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Enforces client-approved `All`, `Top`, `Heart`, and `Base` availability cleanly at both PostgreSQL FK level and UI tier filtering.
- Natural code primary keys (`ALL`, `TOP`, `HEART`, `BASE`) preserve effortless `DEFAULT 'ALL'` upserts from retail product forms (`ADR-0031`) without trigger complexity or opaque UUID constants.
- Preserves existing `Famili Olfaktori` nomenclature (`ADR-0024`) by keeping olfactory character separated from pyramid layer eligibility.

### Accepted Negative Consequences / Technical Debt
- Maintaining a 4-row static lookup table (`public.note_categories`) adds minor migration and RLS schema surface solely to house fixed values (`All`, `Top`, `Heart`, `Base`) — intentional trade-off accepted for explicit relational normalization.
- Because each note selects one of `ALL`, `TOP`, `HEART`, or `BASE`, notes usable in *exactly two* tiers (e.g., `Top + Heart` excluding `Base`) default to `'ALL'` unless a future M:N pivot migration (`fragrance_note_allowed_tiers`) is introduced.
