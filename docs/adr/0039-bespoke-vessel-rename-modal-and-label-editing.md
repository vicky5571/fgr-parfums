# ADR-0039: Bespoke Vessel Separate Label & Subtitle Editing via Rename Modal

- **Status:** Accepted
- **Date:** 2026-11-28
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0025, ADR-0029, ADR-0035, ADR-0036

---

## 1. Context & Business Problem

Under `ADR-0029`, `/admin/vessels` (`BespokeVesselManager.tsx`) renders two fixed curated cards (`30ml Travel Flacon` and `50ml Standard Atelier`) with controls for Ready/Out-of-Stock availability and EDP/Extrait Rupiah pricing. Although `public.bespoke_vessels` already stores dedicated `label TEXT NOT NULL` and `subtitle TEXT NOT NULL` columns, operators currently have no UI or persistence pathway to rename those display labels:

1. `BespokeVesselUpdateInput` (`src/types/bespoke-vessels.ts`) only accepts `{ sizeMl, isAvailable, priceEdp, priceExtrait }`.
2. `updateBespokeVesselInDatabase()` (`src/lib/bespoke-vessels.ts`) ignores incoming name changes and always rewrites `existing.label` and `existing.subtitle`.
3. Adding inline dual text editors and action buttons directly inside `BespokeVesselManager.tsx` (`225` LOC) risks visual crowding in the 2-column card header and pushing the coordinator close to the `< 250` LOC invariant (`scripts/drift-check.ts`).
4. Meanwhile, `ReviewStep.tsx` line `135` hardcodes `"Bejana {formula.vesselSize}ml Standard"` instead of honoring the vessel's live configured name.

---

## 2. Options Considered

### Option 1: Single Inline Full-Title Text Input
- Toggle `"30ml Travel Flacon"` into a single inline `<input>` inside the card header.
- **Pros:** Compact DOM edit with 1 field.
- **Cons:** Conflates `label` (`30ml`) and `subtitle` (`Travel Flacon`) columns, forcing fragile string splitting or clearing `subtitle` alongside inline card header wrapping.

### Option 2: Lock Volume Prefix (`30ml` / `50ml`) & Edit Subtitle Inline Only
- Keep `30ml`/`50ml` read-only and allow editing only `subtitle`.
- **Pros:** Prevents mismatch between bottle capacity text and SVG geometry.
- **Cons:** Prevents curators from reformatting `"30ml"` (e.g., `"30 ml Travel"`, `"Petit 30ml"`) when customizing boutique naming.

### Option 3: Dedicated Two-Field Pop-up Modal Triggered by Pencil Icon (Chosen)
- Render a clean accessible SVG pencil button beside `{vessel.label} {vessel.subtitle}` in `BespokeVesselManager.tsx`.
- Clicking the pencil opens a lightweight modal dialog (`VesselRenameModal.tsx`, portaled to `document.body` cleanly with Light/Dark CSS variables) exposing **separate `Label` and `Subtitle` inputs** alongside a live heading preview (`"{label} {subtitle}"`).
- Submitting persists `{ sizeMl, label, subtitle, isAvailable, priceEdp, priceExtrait }` immediately via `updateBespokeVesselAction()` and revalidates `/admin/vessels` + `/bespoke`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Single Combined Input | Option 2: Locked Prefix Subtitle-Only | Option 3: Two-Field Pop-Up Modal (Chosen) |
| :--- | :--- | :--- | :--- |
| **Database Alignment (`bespoke_vessels`)** | Poor (forces 1 string onto 2 SQL columns) | Partial (`label` uneditable) | **Exact 1:1 mapping (`label` + `subtitle`) with zero schema migration** |
| **Card Header Layout & Mobile UX** | Crowded inline inputs beside `Ready` pill | Moderate inline clutter | **Clean** — Card header only adds a single compact pencil icon button |
| **Code Modularity (`< 250 LOC`)** | Inflates `BespokeVesselManager.tsx` (`225` LOC) | Moderate growth inside coordinator | **Clean Strangler extraction** (`VesselRenameModal.tsx` keeps coordinator `< 245` LOC) |

---

## 4. Decision & Architectural Contracts

We adopt **Option 3: Separate `label` & `subtitle` Pop-up Modal Triggered by Pencil Icon**:
1. **Zero Database Migration Required:** Reuses existing `label TEXT NOT NULL` and `subtitle TEXT NOT NULL` columns in `public.bespoke_vessels` (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`).
2. **Backward-Compatible Update Input (`src/types/bespoke-vessels.ts` & `src/lib/bespoke-vessel-utils.ts`):**
   - Extend `BespokeVesselUpdateInput` with optional `label?: string` and `subtitle?: string`.
   - When `label` or `subtitle` is provided, `normalizeVesselInput()` trims whitespace and enforces non-empty/length guardrails; when omitted (e.g. toggling Ready status or clicking `"Simpan Harga"`), `updateBespokeVesselInDatabase()` preserves existing stored `label`/`subtitle`.
3. **Extracted Modal Dialog (`src/components/admin/vessels/VesselRenameModal.tsx`):**
   - Portaled cleanly to `document.body`, matching `FragranceNoteModal.tsx` Light/Dark semantic tokens (`--surface`, `--bg`, `--control-line`, `--panel-shadow`, `--gold`), `Escape` dismissal, validation error display, and instant close on save.
4. **End-to-End Bespoke Storefront Consistency:**
   - `/bespoke` Stage 1 (`VesselStep.tsx`), Stage 4 (`ReviewStep.tsx`), and WhatsApp order formatting reflect the vessel's live configured `{label} {subtitle}`.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Operators gain full autonomy to customize both capacity labels (`"30 ml"` vs `"30ml"`) and tier names (`"Travel Flacon"`, `"Standard Atelier"`) without crowding the vessel pricing cards.
- Zero SQL migration or breaking changes to existing `updateBespokeVesselAction` callers.

### Accepted Negative Consequences
- Keeping physical `size_ml` (`30 | 50`) fixed means operators remain responsible for ensuring custom text still matches the `30ml`/`50ml` bottle glass shown in `LiveBottleMockup` (mitigated visually by showing `"Kapasitas Flacon (30ml)"` / `"(50ml)"` context inside the rename modal).
